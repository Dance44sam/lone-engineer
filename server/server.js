// Pickaxe to Orbit server: keeps a multiplayer world open under one fixed code. Start it with start.js.
// Players connect straight to this program with WebRTC, so no router settings are needed.
const fs=require('fs'),path=require('path'),zlib=require('zlib'),crypto=require('crypto'),readline=require('readline');
const {PeerConnection,cleanup}=require('node-datachannel');
const updater=require('./update.js');
const PROTOCOL=14,PREFIX='lone-engineer-',MAX_IDS=15,DATA=process.env.LE_DATA||path.join(__dirname,'data'),FILE=path.join(DATA,'server.json');
const now=()=>performance.now()/1000;
const clean=(s,n)=>String(s??'').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,n);
const cleanName=s=>clean(String(s??'').replace(/[<>&"'`]/g,''),16)||'Engineer';

// ---- Settings
const letters='ABCDEFGHJKMNPQRSTUVWXYZ23456789',newCode=()=>[...crypto.randomBytes(6)].map(n=>letters[n%letters.length]).join('');
const cfg={code:newCode(),token:crypto.randomBytes(12).toString('hex'),name:'Pickaxe to Orbit server',mode:'sand',max:8,autoUpdate:true,welcome:'',saves:true,copies:5,sid:crypto.randomBytes(8).toString('hex'),clock:0,solar:60};
try{Object.assign(cfg,JSON.parse(fs.readFileSync(FILE,'utf8')))}catch(e){if(e.code!='ENOENT'){console.error('Could not read '+FILE+': '+e.message+'\nFix or remove that file, then start again.');process.exit(2)}}
cfg.max=Math.max(1,Math.min(MAX_IDS,cfg.max|0||8));cfg.mode=cfg.mode=='camp'?'camp':'sand';cfg.saves=cfg.saves!==false;cfg.copies=Number.isInteger(cfg.copies)?Math.max(0,Math.min(50,cfg.copies)):5;

// ---- server-config.txt, for people to edit. It wins over server.json, which holds the clock and a copy of the settings.
const CONFIG=process.env.LE_DATA?path.join(DATA,'server-config.txt'):path.join(__dirname,'..','server-config.txt');
const serverName=s=>clean(String(s??'').replace(/[<>&"'`]/g,''),32);
// Each setting: [name in the file, where it is kept, explanation, read (undefined when wrong), write, what is allowed]
const SETTINGS=[
 ['name','name','The name players see. Up to 32 characters.',v=>serverName(v)||undefined,v=>v,'some text'],
 ['welcome-message','welcome','Shown in the chat to each player who joins. Leave empty for none.',v=>clean(v,200),v=>v,'some text'],
 ['mode','mode','sandbox (everything unlocked) or campaign (start from scratch).',v=>({sandbox:'sand',campaign:'camp'})[v.toLowerCase()],v=>v=='camp'?'campaign':'sandbox','sandbox or campaign'],
 ['max-players','max','How many can play at once, from 1 to '+MAX_IDS+'.',v=>/^\d+$/.test(v)&&+v>=1&&+v<=MAX_IDS?+v:undefined,String,'a number from 1 to '+MAX_IDS],
 ['code','code','The code friends join with: exactly 6 letters (A-Z) and numbers. Pick one that is hard to guess.',v=>/^[A-Z0-9]{6}$/i.test(v)?v.toUpperCase():undefined,v=>v,'6 letters and numbers'],
 ['auto-update','autoUpdate','on or off. Installs new versions when nobody is playing.',v=>({on:true,off:false})[v.toLowerCase()],v=>v?'on':'off','on or off'],
 ['server-saves','saves','on or off. Keeps each player’s progress on this computer, in server/data/players. When off, it stays in their browsers.',v=>({on:true,off:false})[v.toLowerCase()],v=>v?'on':'off','on or off'],
 ['older-copies','copies','How many older copies to keep of each player’s progress, from 0 to 50. A new one is made about once an hour.',v=>/^\d+$/.test(v)&&+v<=50?+v:undefined,String,'a number from 0 to 50']
];
function readConfig(){
 const text=fs.readFileSync(CONFIG,'utf8').replace(/^\uFEFF/,''),got={},wrong=[];
 text.split(/\r?\n/).forEach((line,i)=>{
  if(!line.trim()||line.trim()[0]=='#')return;const k=line.indexOf('='),name=(k<0?line:line.slice(0,k)).trim().toLowerCase(),s=SETTINGS.find(s=>s[0]==name);
  if(k<0||!s){wrong.push('line '+(i+1)+': there is no setting called "'+clean(name,30)+'"');return}
  const v=s[3](line.slice(k+1).trim());if(v===undefined)wrong.push('line '+(i+1)+': '+name+' has to be '+s[5]+'. Using '+(s[4](cfg[s[1]])||'nothing')+' instead');else got[s[1]]=v
 });return {got,wrong}
}
function newConfig(){
 const text='# Settings for the Pickaxe to Orbit server.\n# Change the words after the = sign, save the file, then type reload in the server window or restart the server.\n# Lines that start with # are notes. Delete this file to get a fresh one with the settings in use.\n'+SETTINGS.map(s=>'\n# '+s[2]+'\n'+s[0]+' = '+s[4](cfg[s[1]])+'\n').join('');
 fs.mkdirSync(path.dirname(CONFIG),{recursive:true});fs.writeFileSync(CONFIG,text.replace(/\n/g,process.platform=='win32'?'\r\n':'\n'))
}
// Commands change one line and leave the rest of the file as it was.
function setConfig(key){
 const s=SETTINGS.find(s=>s[1]==key),line=s[0]+' = '+s[4](cfg[key]);save();
 try{if(!fs.existsSync(CONFIG))return newConfig();let text=fs.readFileSync(CONFIG,'utf8'),found=false;const nl=text.includes('\r\n')?'\r\n':'\n';
  text=text.split(/\r?\n/).map(l=>{if(l.replace(/^\uFEFF/,'').split('=')[0].trim().toLowerCase()!=s[0])return l;found=true;return line}).join(nl);if(!found)text=text.replace(/\s*$/,nl)+line+nl;fs.writeFileSync(CONFIG,text)}
 catch(e){log('Could not write server-config.txt: '+e.message,31)}
}
// Settings that came with an update are added to the end of a file that is already there.
function addNewSettings(){
 const text=fs.readFileSync(CONFIG,'utf8'),nl=text.includes('\r\n')?'\r\n':'\n',has=text.replace(/^\uFEFF/,'').split(/\r?\n/).map(l=>l.split('=')[0].trim().toLowerCase()),add=SETTINGS.filter(s=>['saves','copies'].includes(s[1])&&!has.includes(s[0]));
 if(add.length)fs.appendFileSync(CONFIG,(/\n$/.test(text)||!text?'':nl)+add.map(s=>nl+'# '+s[2]+nl+s[0]+' = '+s[4](cfg[s[1]])+nl).join(''))
}
const configNotes=[];
try{if(fs.existsSync(CONFIG)){const {got,wrong}=readConfig();Object.assign(cfg,got);configNotes.push(...wrong);addNewSettings()}else newConfig()}
catch(e){console.error('Could not use '+CONFIG+': '+e.message);process.exit(2)}
function reload(){
 if(!fs.existsSync(CONFIG)){newConfig();return log('Made a new server-config.txt with the settings in use')}
 const {got,wrong}=readConfig();for(const w of wrong)log('server-config.txt, '+w,33);const changed=[];
 for(const s of SETTINGS){const k=s[1];if(!(k in got)||got[k]===cfg[k])continue;
  if(players.size&&(k=='mode'||k=='code'||k=='saves')){log('The '+s[0]+' can’t change while people are playing. Type reload again when it is empty',33);continue}
  cfg[k]=got[k];changed.push(s[0]);if(k=='code')reopen()}
 save();log(changed.length?'Changed: '+changed.join(', '):'Nothing to change')
}
const clock0=cfg.clock,solar0=cfg.solar,t0=now(),clock=()=>clock0+now()-t0,solar=()=>solar0+now()-t0;
function save(){fs.mkdirSync(DATA,{recursive:true});const tmp=FILE+'.tmp';fs.writeFileSync(tmp,JSON.stringify({...cfg,clock:clock(),solar:solar()},null,1));fs.renameSync(tmp,FILE)}

// ---- Screen
const colour=process.stdout.isTTY&&!process.env.NO_COLOR,paint=(n,s)=>colour?`\x1b[${n}m${s}\x1b[0m`:s;
let rl=null;
function log(text,n){const line=paint(90,new Date().toTimeString().slice(0,8))+' '+(n?paint(n,text):text);if(rl&&process.stdout.isTTY){readline.cursorTo(process.stdout,0);readline.clearLine(process.stdout,0);console.log(line);rl.prompt(true)}else console.log(line)}
const span=s=>s<60?Math.floor(s)+' s':s<3600?Math.floor(s/60)+' min':Math.floor(s/3600)+' h '+Math.floor(s%3600/60)+' min';

// ---- Progress. Each player has a folder named after a scrambled form of their player key, so the keys themselves are never stored.
// Content mods: .json files in the server-mods folder next to the settings. Players get them when they join.
const MODS=path.join(path.dirname(CONFIG),'server-mods');
function modPieces(){
 const L=[];try{for(const f of fs.readdirSync(MODS).filter(f=>/\.json$/i.test(f)).sort().slice(0,20))try{const t=fs.readFileSync(path.join(MODS,f),'utf8').replace(/^\uFEFF/,'');if(t.length>12e4)throw new Error('the file is too big');L.push(JSON.parse(t))}catch(e){log('Skipped the mod '+f+': '+e.message)}}catch(e){}
 const s=JSON.stringify(L),out=[];if(!L.length)return out;if(s.length>24e4){log('The mods are too big together, so none were sent');return out}for(let i=0;i<s.length;i+=7000)out.push(s.slice(i,i+7000));return out
}
const SAVES=path.join(DATA,'players'),PIECE=9000,MAX_PIECES=200,MAX_WORLD=12e6,MAX_FOLDERS=500,COPY_EVERY=(+process.env.LE_COPY_EVERY||3600)*1000;
const sha=s=>crypto.createHash('sha256').update(s).digest('hex'),idOf=key=>sha('lone-engineer '+key).slice(0,24),folder=id=>path.join(SAVES,id);
const newKey=()=>[...crypto.randomBytes(20)].map(n=>letters[n%letters.length]).join(''),showKey=k=>k.match(/.{4}/g).join('-');
const good=w=>!!w&&typeof w=='object'&&!Array.isArray(w)&&!!w.inv&&typeof w.inv=='object',revOf=w=>sha(JSON.stringify(w)).slice(0,16);
const stamp=()=>new Date().toISOString().slice(0,19).replace(/:/g,'-'),stampTime=f=>Date.parse(f.replace(/^.*?(\d{4}-\d\d-\d\d)T(\d\d)-(\d\d)-(\d\d).*$/,'$1T$2:$3:$4Z'));
// Written to a side file first, so a power cut can never leave half a save.
function writeSafe(file,text){
 const tmp=file+'.tmp',h=fs.openSync(tmp,'w');try{fs.writeFileSync(h,text);fs.fsyncSync(h)}finally{fs.closeSync(h)}
 // Virus scanners can hold a file for a moment on Windows.
 for(let n=0;;n++)try{return fs.renameSync(tmp,file)}catch(e){if(n==5||!['EPERM','EACCES','EBUSY'].includes(e.code))throw e;Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,40)}
}
function copiesOf(id,mode){try{return fs.readdirSync(path.join(folder(id),'copies')).filter(f=>/^(sand|camp)-\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d\.json$/.test(f)&&f.startsWith(mode)).sort().reverse()}catch(e){return []}}
function makeCopy(id,mode){const dir=path.join(folder(id),'copies');fs.mkdirSync(dir,{recursive:true});fs.copyFileSync(path.join(folder(id),mode+'.json'),path.join(dir,mode+'-'+stamp()+'.json'))}
function loadWorld(id,mode){
 const file=path.join(folder(id),mode+'.json');if(!fs.existsSync(file))return {world:null,rev:''};
 const read=f=>{const text=fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'');try{const w=JSON.parse(text);return good(w)?w:null}catch(e){return null}},w=read(file);if(w)return {world:w,rev:revOf(w)};
 for(const c of copiesOf(id,mode)){const w=read(path.join(folder(id),'copies',c));if(!w)continue;
  fs.renameSync(file,path.join(folder(id),mode+'-damaged-'+stamp()+'.json'));writeSafe(file,JSON.stringify(w));log('A save was damaged, so an older copy from '+new Date(stampTime(c)).toLocaleString()+' is used. The damaged file is kept next to it',33);return {world:w,rev:revOf(w),lost:true}}
 throw new Error('the save in '+file+' is damaged and there is no older copy')
}
function storeWorld(id,mode,w){
 const file=path.join(folder(id),mode+'.json');fs.mkdirSync(folder(id),{recursive:true});
 if(cfg.copies&&fs.existsSync(file)){const last=copiesOf(id,mode)[0];if(!last||Date.now()-stampTime(last)>=COPY_EVERY)makeCopy(id,mode);for(const f of copiesOf(id,mode).slice(cfg.copies))fs.rmSync(path.join(folder(id),'copies',f))}
 writeSafe(file,JSON.stringify(w));return revOf(w)
}
const infoOf=id=>{try{return JSON.parse(fs.readFileSync(path.join(folder(id),'player.json'),'utf8'))||{}}catch(e){return {}}};
function seen(id,name){try{const o=infoOf(id),t=new Date().toISOString();fs.mkdirSync(folder(id),{recursive:true});writeSafe(path.join(folder(id),'player.json'),JSON.stringify({name,first:o.first||t,last:t},null,1))}catch(e){log('Could not write in the players folder: '+e.message,31)}}
function people(){let L=[];try{L=fs.readdirSync(SAVES).filter(f=>/^[0-9a-f]{24}$/.test(f))}catch(e){}return L.map(id=>{const o=infoOf(id);return {id,name:cleanName(o.name),last:Date.parse(o.last)||0}}).sort((a,b)=>b.last-a.last)}
function findSaved(q){
 const L=people(),hit=L.filter(p=>/^[0-9a-f]{6,24}$/i.test(q)&&p.id.startsWith(q.toLowerCase())),named=hit.length?hit:L.filter(p=>p.name.toLowerCase()==q.toLowerCase());
 if(named.length!=1){log(named.length?'Several players are called that. Use the number from the saves list instead':'No saved player called '+(q||'that')+'. Type saves for the list');return null}
 if([...players.values()].some(p=>p.pid==named[0].id)){log(named[0].name+' is playing right now. Try again when they have left',33);return null}return named[0]
}
// Asks games to send their newest progress, and waits a few seconds at most.
async function askSave(L){L=L.filter(l=>l.pid&&!l.gone);if(!L.length)return;const t=now();for(const l of L){l.savedAt=0;send(l,{t:'savenow'})}while(now()-t<3.5&&L.some(l=>!l.gone&&!l.savedAt))await new Promise(r=>setTimeout(r,40))}
function upload(l,m){
 if(!l.pid||!Number.isInteger(m.n)||!Number.isInteger(m.of)||m.of<1||m.of>MAX_PIECES||typeof m.s!='string'||m.s.length>PIECE/3*4)return;
 if(m.i===0)l.up={n:m.n,of:m.of,z:m.z===1,parts:[]};const u=l.up;if(!u||u.n!==m.n||u.of!==m.of||m.i!==u.parts.length){l.up=null;return}
 u.parts.push(Buffer.from(m.s,'base64'));if(u.parts.length<u.of)return;l.up=null;let w=null;
 try{let b=Buffer.concat(u.parts);if(u.z)b=zlib.gunzipSync(b,{maxOutputLength:MAX_WORLD});w=JSON.parse(b.toString('utf8'))}catch(e){}
 if(!good(w))return send(l,{t:'saved',n:u.n,ok:false});
 try{send(l,{t:'saved',n:u.n,ok:true,rev:storeWorld(l.pid,l.mode,w)});l.saveFailed=false}
 catch(e){if(!l.saveFailed)log('Could not save the progress of '+l.name+': '+e.message,31);l.saveFailed=true;send(l,{t:'saved',n:u.n,ok:false})}
}

// ---- Players
const players=new Map(),links=new Set();
// Movement and clock answers use a second lane where lost messages are skipped, when the player's game has one.
const quick=m=>m.t=='p'||m.t=='x'&&m.k=='m'&&!m.l||m.t=='clock'&&m.at!=null;
function send(l,m){try{if(l.fast&&l.fast.isOpen()&&quick(m)){if(l.fast.bufferedAmount()<60000)l.fast.sendMessage(JSON.stringify(m));return}if(l.dc&&l.dc.isOpen()&&!((m.t=='p'||m.k=='m')&&l.dc.bufferedAmount()>60000))l.dc.sendMessageBinary(Buffer.from(JSON.stringify(m)))}catch(e){}}
const all=(m,except)=>{for(const [id,l] of players)if(id!==except)send(l,m)};
function drop(l,why){
 if(l.gone)return;l.gone=true;links.delete(l);clearTimeout(l.quiet);
 if(l.id&&players.get(l.id)===l){players.delete(l.id);if(l.pid)seen(l.pid,l.name);all({t:'left',id:l.id});log(l.name+' left'+(why?' ('+why+')':'')+' · '+players.size+' playing',33)}
 setTimeout(()=>{try{l.pc.close()}catch(e){}},200)
}
function refuse(l,why){send(l,{t:'no',why});setTimeout(()=>drop(l),1500)}
function position(m){
 const vec=(a,max)=>Array.isArray(a)&&a.length==3&&a.every(n=>Number.isFinite(n)&&Math.abs(n)<=max);
 return Number.isFinite(m.ts)&&vec(m.g,1e8)&&vec(m.f,2)&&vec(m.v,1e5)&&[0,1,2,3,4,5].includes(m.k)?{t:'p',ts:m.ts,b:Number.isInteger(m.b)&&m.b>0&&m.b<100?m.b:0,k:m.k,g:m.g,f:m.f,v:m.v,...(Array.isArray(m.m)&&m.m.length<=60&&m.m.length%5==0&&m.m.every((n,i)=>Number.isFinite(n)&&Math.abs(n)<=1e8&&(i%5!=1||n===0||n===1))?{m:m.m}:{})}:null
}
function receive(l,raw){
 if(l.gone||raw.length>16000)return;let m;try{m=JSON.parse(Buffer.from(raw).toString('utf8'))}catch(e){return}
 if(!m||typeof m!='object')return;const t=now();l.heard=t;
 // A normal game sends up to about 40 messages a second.
 if(t-l.windowAt>5){l.windowAt=t;l.count=0}if(++l.count>500){if(l.count==501)drop(l,'sent too much');return}
 if(m.__peerData&&m.__peerData.type=='close'){drop(l);return}
 if(!l.id){
  if(m.t!='hello'||l.refused||l.busy)return;clearTimeout(l.quiet);
  if(m.v!==PROTOCOL){l.refused=true;return refuse(l,m.v>PROTOCOL?'This server is older than your game. Ask its owner to update it':'Your game is older than this server. Get the newest version')}
  l.busy=true;admit(l,m).catch(e=>{log('Could not let '+cleanName(m.name)+' in: '+e.message,31);l.refused=true;refuse(l,'The server could not open your saved progress. Ask its owner for help')}).finally(()=>l.busy=false);return
 }
 if(m.t=='p'){const p=position(m);if(p){if(!l.at&&cfg.welcome)send(l,{t:'chat',id:0,text:cfg.welcome});l.at=p;all({...p,id:l.id},l.id)}}
 else if(m.t=='chat'){l.chats=l.chats.filter(c=>t-c<4);if(l.chats.length>=6)return;l.chats.push(t);const text=clean(m.text,200);if(text){all({t:'chat',id:l.id,text},l.id);log(paint(36,l.name+': ')+text)}}
 // Team play: ships, docking, gifts. Passed on as they are, and checked by the game that receives them.
 else if(m.t=='x'){if(m.to==null)all({...m,id:l.id},l.id);else if(m.to!==l.id){const p=players.get(m.to);if(p)send(p,{...m,id:l.id})}}
 else if(m.t=='hb'){if(Number.isFinite(m.at))send(l,{t:'clock',clock:clock(),solar:solar(),at:m.at})}
 else if(m.t=='sv')upload(l,m);
 else if(m.t=='saveok')l.savedAt=t;
 else if(m.t=='bye')drop(l)
}
async function admit(l,m){
 const no=why=>{l.refused=true;refuse(l,why)};let pid='',key='';
 if(cfg.saves){
  const given=typeof m.key=='string'&&/^[A-Z0-9]{20}$/.test(m.key)?idOf(m.key):'';
  if(given&&fs.existsSync(folder(given)))pid=given;
  else if(m.fresh===1){key=newKey();pid=idOf(key)}
  else{l.quiet=setTimeout(()=>drop(l),150000);return send(l,{t:'who',sid:cfg.sid,server:cfg.name,unknown:m.key!=null})}
  // The same player on another device or in another window: that one saves and stops.
  for(let old;old=[...players.values()].find(p=>p.pid===pid);){if(now()-old.heard<6)await askSave([old]);if(!old.gone){send(old,{t:'bye',moved:1});drop(old,'moved to another window or device')}}
 }
 if(l.gone||stopping)return;
 if(players.size>=cfg.max)return no('That server is full');
 if(key&&people().length>=MAX_FOLDERS)return no('That server has no room for new players');
 const name=cleanName(m.name);let save=null;
 if(pid){
  const {world,rev,lost}=loadWorld(pid,cfg.mode);seen(pid,name);save={sid:cfg.sid,rev,lost:!!lost,z:0};if(key)save.key=key;
  if(world){let b=Buffer.from(JSON.stringify(world));if(m.z===1){b=zlib.gzipSync(b);save.z=1}for(let i=0;i*PIECE<b.length;i++)send(l,{t:'w',s:b.subarray(i*PIECE,(i+1)*PIECE).toString('base64')})}
 }
 let id=1;while(players.has(id))id++;l.id=id;l.name=name;l.since=l.heard=now();l.pid=pid;l.mode=cfg.mode;
 if(m.fast===1)try{l.fast=l.pc.createDataChannel('fast',{negotiated:true,id:10,unordered:true,maxRetransmits:0});l.fast.onMessage(raw=>receive(l,raw));l.fast.onError(()=>{})}catch(e){l.fast=null}
 for(const s of modPieces())send(l,{t:'m',s});
 send(l,{t:'welcome',fast:l.fast?1:0,id,mode:cfg.mode,server:cfg.name,spawn:null,save,clock:clock(),solar:solar(),players:[...players.values()].map(p=>({id:p.id,name:p.name}))});
 players.set(id,l);all({t:'join',id,name},id);log(name+' joined'+(key?' for the first time':'')+' · '+players.size+' playing',32)
}

// ---- Being found by code: speaks to the same free service the game uses.
let ws=null,wsOpen=false,retry=1,stopping=false,announced=false;
const HOST=process.env.LE_BROKER||'wss://0.peerjs.com/peerjs';
const signal=m=>{if(ws&&ws.readyState==1)ws.send(JSON.stringify(m))};
function listen(){
 if(stopping)return;let taken=false;const s=ws=new WebSocket(HOST+'?'+new URLSearchParams({key:'peerjs',id:PREFIX+cfg.code,token:cfg.token,version:'1.5.5'}));
 s.onmessage=e=>{
  let m;try{m=JSON.parse(e.data)}catch(_){return}
  if(m.type=='OPEN'){wsOpen=true;retry=1;if(announced)log('Players can find the server again',32);else{announced=true;banner()}}
  else if(m.type=='ID-TAKEN'){taken=true;log('The code '+cfg.code+' is in use, maybe by another copy of this server. Trying again soon',31)}
  else if(m.type=='ERROR'||m.type=='INVALID-KEY')log('Connection service: '+clean(m.payload&&m.payload.msg||m.type,120),31);
  else if(m.type=='OFFER')offer(m);
  else if(m.type=='CANDIDATE'){for(const l of links)if(l.peer===m.src&&l.cid===m.payload?.connectionId){const c=m.payload.candidate;if(c&&typeof c.candidate=='string'&&c.candidate)try{l.pc.addRemoteCandidate(c.candidate,String(c.sdpMid??'0'))}catch(_){}}}
 };
 s.onerror=()=>{};
 s.onclose=()=>{if(ws!==s)return;if(wsOpen&&!stopping)log('Lost the connection service. Players already here can keep playing. Reconnecting…',33);else if(!announced&&!taken&&retry==1)log('Cannot reach the connection service. Check the internet. Trying again…',31);wsOpen=false;setTimeout(listen,(taken?15:retry)*1000);retry=Math.min(60,retry*2)}
}
setInterval(()=>signal({type:'HEARTBEAT'}),5000);
function reopen(){announced=false;const old=ws;ws=null;wsOpen=false;try{old&&old.close()}catch(e){}listen()}
function offer(m){
 const o=m.payload,cid=o&&o.connectionId;if(!o||typeof cid!='string'||!o.sdp||typeof o.sdp.sdp!='string'||o.type!='data')return;
 if(links.size>=cfg.max+12)return;
 let pc;try{pc=new PeerConnection('player',{iceServers:['stun:stun.l.google.com:19302']})}catch(e){log('Could not open a connection: '+e.message,31);return}
 const l={peer:m.src,cid,pc,dc:null,id:0,name:'',heard:now(),windowAt:now(),count:0,chats:[]};links.add(l);l.quiet=setTimeout(()=>drop(l),30000);
 pc.onLocalDescription((sdp,type)=>signal({type:'ANSWER',dst:m.src,payload:{sdp:{sdp,type},type:'data',connectionId:cid,browser:'node'}}));
 pc.onLocalCandidate((candidate,mid)=>signal({type:'CANDIDATE',dst:m.src,payload:{candidate:{candidate,sdpMid:mid,sdpMLineIndex:0},type:'data',connectionId:cid}}));
 pc.onStateChange(s=>{if(['failed','closed'].includes(s))drop(l,s=='failed'?'connection lost':'')});
 pc.onDataChannel(dc=>{l.dc=dc;dc.onMessage(raw=>receive(l,raw));dc.onClosed(()=>drop(l));dc.onError(()=>drop(l))});
 try{pc.setRemoteDescription(o.sdp.sdp,'offer')}catch(e){drop(l)}
}
setInterval(()=>{all({t:'clock',clock:clock(),solar:solar()});for(const l of [...players.values()])if(now()-l.heard>20)drop(l,'no answer')},2000);
setInterval(()=>{try{save()}catch(e){log('Could not save: '+e.message,31)}},30000);

// ---- Commands
const page=()=>{const u=updater.info().play;return u?u+'#join='+cfg.code:''};
function banner(){log(paint(1,cfg.name)+' is open · '+(cfg.mode=='camp'?'campaign':'sandbox')+' · up to '+cfg.max+' players');log('Code: '+paint('1;33',cfg.code)+(page()?'  or send this link: '+paint(4,page()):''));log('Type help for commands')}
const find=q=>[...players.values()].find(p=>String(p.id)==q)||[...players.values()].find(p=>p.name.toLowerCase()==q.toLowerCase());
const empty=what=>{if(!players.size)return true;log('Can’t '+what+' while people are playing',33);return false};
const COMMANDS={
 help:['','Show this list',()=>{for(const [k,[a,t]] of Object.entries(COMMANDS))log('  '+paint(1,(k+' '+a).padEnd(24))+t)}],
 status:['','Code, link and how things are going',()=>{banner();log('Version '+updater.info().version+' · running for '+span(now()-t0)+' · '+players.size+' playing · automatic updates '+(cfg.autoUpdate?'on':'off')+(wsOpen?'':' · NOT reachable for new players right now'))}],
 players:['','Who is playing',()=>{if(!players.size)return log('Nobody is playing');for(const p of players.values())log('  '+p.id+'  '+p.name.padEnd(17)+span(now()-p.since).padEnd(12)+(p.at?['walking','in a ship','in a plane','in a boat','on a spacewalk'][p.at.k]+(p.at.b?' · Moon':' · Earth'):''))}],
 say:['<message>','Write in everyone’s chat',a=>{const text=clean(a,200);if(!text)return log('Write a message after say');all({t:'chat',id:0,text});log(paint(35,'Server: ')+text)}],
 kick:['<name or number>','Disconnect a player',a=>{const p=find(a);if(!p)return log('No player called '+(a||'that'));refuse(p,'');send(p,{t:'bye'});setTimeout(()=>drop(p,'kicked'),300)}],
 name:['<new name>','Rename the server',a=>{if(!a)return log('The name is '+cfg.name);cfg.name=serverName(a)||cfg.name;setConfig('name');log('Renamed to '+cfg.name)}],
 mode:['sandbox|campaign','Change the kind of world',a=>{const m={sandbox:'sand',campaign:'camp'}[a];if(!m)return log('Write mode sandbox or mode campaign');if(empty('change the mode')){cfg.mode=m;setConfig('mode');log('New players will join a '+a)}}],
 max:['<1-15>','How many can play at once',a=>{const n=+a;if(!Number.isInteger(n)||n<1||n>MAX_IDS)return log('Write a number from 1 to '+MAX_IDS);cfg.max=n;setConfig('max');log('Up to '+n+' players')}],
 newcode:['','Get a new code. The old one stops working',()=>{if(!empty('change the code'))return;cfg.code=newCode();setConfig('code');reopen()}],
 autoupdate:['on|off','Update by itself when nobody is playing',a=>{if(['on','off'].includes(a)){cfg.autoUpdate=a=='on';setConfig('autoUpdate')}log('Automatic updates are '+(cfg.autoUpdate?'on':'off'))}],
 welcome:['<message>','Greet players who join. Write welcome off for none',a=>{if(a){cfg.welcome=a.toLowerCase()=='off'?'':clean(a,200);setConfig('welcome')}log(cfg.welcome?'Welcome message: '+cfg.welcome:'No welcome message')}],
 reload:['','Use the changes you made in server-config.txt',reload],
 saves:['','Players whose progress is kept here',()=>{const L=people();if(!L.length)return log('No saved progress yet');for(const p of L)log('  '+p.id.slice(0,6)+'  '+p.name.padEnd(17)+(p.last?new Date(p.last).toLocaleString():''))}],
 restore:['<player> [number]','Go back to an older copy of someone’s progress',a=>{
  const n=(a.match(/\s(\d{1,2})$/)||[])[1],p=findSaved(n?a.replace(/\s\d{1,2}$/,''):a);if(!p)return;const L=copiesOf(p.id,cfg.mode);if(!L.length)return log('There are no older copies for '+p.name);
  if(!n){L.forEach((f,i)=>log('  '+(i+1)+'  '+new Date(stampTime(f)).toLocaleString()));return log('Write restore '+a+' and a number from this list')}
  const f=L[n-1];if(!f)return log('There is no copy number '+n);const w=JSON.parse(fs.readFileSync(path.join(folder(p.id),'copies',f),'utf8'));if(!good(w))return log('That copy is damaged. Try another',31);
  if(fs.existsSync(path.join(folder(p.id),cfg.mode+'.json')))makeCopy(p.id,cfg.mode);writeSafe(path.join(folder(p.id),cfg.mode+'.json'),JSON.stringify(w));log(p.name+' is back to '+new Date(stampTime(f)).toLocaleString()+'. What they had is now the newest copy',32)}],
 newkey:['<player>','Give a player who lost theirs a new key',a=>{const p=findSaved(a);if(!p)return;const k=newKey();fs.renameSync(folder(p.id),folder(idOf(k)));log('New player key for '+p.name+': '+paint('1;33',showKey(k))+'  Send it only to them. The old key no longer works')}],
 update:['','Look for a new version and install it now',()=>checkUpdate(true)],
 stop:['','Close the server',()=>quit(0)]
};
function command(line){line=line.trim();if(!line)return;const [k]=line.split(/\s+/,1),c=Object.hasOwn(COMMANDS,k.toLowerCase())&&COMMANDS[k.toLowerCase()];if(!c)return log('Unknown command. Type help for the list');try{const r=c[2](line.slice(k.length).trim());if(r&&r.catch)r.catch(e=>log(e.message,31))}catch(e){log(e.message,31)}}

// ---- Updates. The launcher swaps the files in after this program ends.
let busy=false,waiting='';
async function checkUpdate(byHand){
 if(busy||stopping)return;busy=true;
 try{
  const v=await updater.download();
  if(!v){if(byHand)log(updater.info().source?'You have the newest version, '+updater.info().version:'Updates are not set up yet');return}
  if(players.size&&!byHand){if(waiting!=v){waiting=v;log('Version '+v+' is ready. It installs when nobody is playing, or type update to do it now',36)}return}
  log('Installing version '+v+' and restarting…',36);all({t:'chat',id:0,text:'The server is updating. Join again in a moment with the same code'});setTimeout(()=>quit(75),players.size?1500:100)
 }catch(e){if(byHand)log('Could not update: '+e.message,31)}finally{busy=false}
}
if(!process.argv.includes('--no-update')){setTimeout(()=>cfg.autoUpdate&&checkUpdate(),4000);setInterval(()=>cfg.autoUpdate&&checkUpdate(),+process.env.LE_UPDATE_EVERY||600000)}

async function quit(code){
 if(stopping)return;stopping=true;if([...players.values()].some(l=>l.pid)){log('Saving everyone’s progress…');await askSave([...players.values()])}try{save()}catch(e){log('Could not save: '+e.message,31)}all({t:'bye'});log(code==75?'Restarting':'Server closed');
 setTimeout(()=>{for(const l of links)try{l.pc.close()}catch(e){}try{ws&&ws.close()}catch(e){}if(rl)rl.close();setTimeout(()=>{try{cleanup()}catch(e){}process.exit(code)},150)},400)
}
process.on('SIGINT',()=>quit(0));process.on('SIGTERM',()=>quit(0));process.on('SIGHUP',()=>quit(0));
rl=readline.createInterface({input:process.stdin,output:process.stdin.isTTY?process.stdout:undefined,prompt:'> ',completer:l=>[Object.keys(COMMANDS).filter(k=>k.startsWith(l)),l]});
rl.on('line',l=>{command(l);if(!stopping&&process.stdin.isTTY)rl.prompt()});rl.on('SIGINT',()=>quit(0));
save();log('Version '+updater.info().version+' · connecting…');for(const w of configNotes)log('server-config.txt, '+w,33);listen();
if(process.send)setTimeout(()=>process.send&&process.connected&&process.send('healthy'),3000);
