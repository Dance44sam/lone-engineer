// Lone Engineer server: keeps a multiplayer world open under one fixed code. Start it with start.js.
// Players connect straight to this program with WebRTC, so no router settings are needed.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),readline=require('readline');
const {PeerConnection,cleanup}=require('node-datachannel');
const updater=require('./update.js');
const PROTOCOL=3,PREFIX='lone-engineer-',MAX_IDS=15,DATA=process.env.LE_DATA||path.join(__dirname,'data'),FILE=path.join(DATA,'server.json');
const now=()=>performance.now()/1000;
const clean=(s,n)=>String(s??'').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,n);
const cleanName=s=>clean(String(s??'').replace(/[<>&"'`]/g,''),16)||'Engineer';

// ---- Settings
const letters='ABCDEFGHJKMNPQRSTUVWXYZ23456789',newCode=()=>[...crypto.randomBytes(6)].map(n=>letters[n%letters.length]).join('');
const cfg={code:newCode(),token:crypto.randomBytes(12).toString('hex'),name:'Lone Engineer server',mode:'sand',max:8,autoUpdate:true,welcome:'',clock:0,solar:60};
try{Object.assign(cfg,JSON.parse(fs.readFileSync(FILE,'utf8')))}catch(e){if(e.code!='ENOENT'){console.error('Could not read '+FILE+': '+e.message+'\nFix or remove that file, then start again.');process.exit(2)}}
cfg.max=Math.max(1,Math.min(MAX_IDS,cfg.max|0||8));cfg.mode=cfg.mode=='camp'?'camp':'sand';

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
 ['auto-update','autoUpdate','on or off. Installs new versions when nobody is playing.',v=>({on:true,off:false})[v.toLowerCase()],v=>v?'on':'off','on or off']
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
 const text='# Settings for the Lone Engineer server.\n# Change the words after the = sign, save the file, then type reload in the server window or restart the server.\n# Lines that start with # are notes. Delete this file to get a fresh one with the settings in use.\n'+SETTINGS.map(s=>'\n# '+s[2]+'\n'+s[0]+' = '+s[4](cfg[s[1]])+'\n').join('');
 fs.mkdirSync(path.dirname(CONFIG),{recursive:true});fs.writeFileSync(CONFIG,text.replace(/\n/g,process.platform=='win32'?'\r\n':'\n'))
}
// Commands change one line and leave the rest of the file as it was.
function setConfig(key){
 const s=SETTINGS.find(s=>s[1]==key),line=s[0]+' = '+s[4](cfg[key]);save();
 try{if(!fs.existsSync(CONFIG))return newConfig();let text=fs.readFileSync(CONFIG,'utf8'),found=false;const nl=text.includes('\r\n')?'\r\n':'\n';
  text=text.split(/\r?\n/).map(l=>{if(l.replace(/^\uFEFF/,'').split('=')[0].trim().toLowerCase()!=s[0])return l;found=true;return line}).join(nl);if(!found)text=text.replace(/\s*$/,nl)+line+nl;fs.writeFileSync(CONFIG,text)}
 catch(e){log('Could not write server-config.txt: '+e.message,31)}
}
const configNotes=[];
try{if(fs.existsSync(CONFIG)){const {got,wrong}=readConfig();Object.assign(cfg,got);configNotes.push(...wrong)}else newConfig()}
catch(e){console.error('Could not use '+CONFIG+': '+e.message);process.exit(2)}
function reload(){
 if(!fs.existsSync(CONFIG)){newConfig();return log('Made a new server-config.txt with the settings in use')}
 const {got,wrong}=readConfig();for(const w of wrong)log('server-config.txt, '+w,33);const changed=[];
 for(const s of SETTINGS){const k=s[1];if(!(k in got)||got[k]===cfg[k])continue;
  if(players.size&&(k=='mode'||k=='code')){log('The '+s[0]+' can’t change while people are playing. Type reload again when it is empty',33);continue}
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

// ---- Players
const players=new Map(),links=new Set();
function send(l,m){try{if(l.dc&&l.dc.isOpen()&&!((m.t=='p'||m.k=='m')&&l.dc.bufferedAmount()>60000))l.dc.sendMessageBinary(Buffer.from(JSON.stringify(m)))}catch(e){}}
const all=(m,except)=>{for(const [id,l] of players)if(id!==except)send(l,m)};
function drop(l,why){
 if(l.gone)return;l.gone=true;links.delete(l);clearTimeout(l.quiet);
 if(l.id&&players.get(l.id)===l){players.delete(l.id);all({t:'left',id:l.id});log(l.name+' left'+(why?' ('+why+')':'')+' · '+players.size+' playing',33)}
 setTimeout(()=>{try{l.pc.close()}catch(e){}},200)
}
function refuse(l,why){send(l,{t:'no',why});setTimeout(()=>drop(l),1500)}
function position(m){
 const vec=(a,max)=>Array.isArray(a)&&a.length==3&&a.every(n=>Number.isFinite(n)&&Math.abs(n)<=max);
 return Number.isFinite(m.ts)&&vec(m.g,2e6)&&vec(m.f,2)&&vec(m.v,1e5)&&[0,1,2,3,4].includes(m.k)?{t:'p',ts:m.ts,b:m.b==1?1:0,k:m.k,g:m.g,f:m.f,v:m.v}:null
}
function receive(l,raw){
 if(l.gone||raw.length>16000)return;let m;try{m=JSON.parse(Buffer.from(raw).toString('utf8'))}catch(e){return}
 if(!m||typeof m!='object')return;const t=now();l.heard=t;
 // A normal game sends up to about 40 messages a second.
 if(t-l.windowAt>5){l.windowAt=t;l.count=0}if(++l.count>500){if(l.count==501)drop(l,'sent too much');return}
 if(m.__peerData&&m.__peerData.type=='close'){drop(l);return}
 if(!l.id){
  if(m.t!='hello'||l.refused)return;clearTimeout(l.quiet);
  if(m.v!==PROTOCOL){l.refused=true;return refuse(l,m.v>PROTOCOL?'This server is older than your game. Ask its owner to update it':'Your game is older than this server. Get the newest version')}
  if(players.size>=cfg.max){l.refused=true;return refuse(l,'That server is full')}
  let id=1;while(players.has(id))id++;l.id=id;l.name=cleanName(m.name);l.since=t;
  send(l,{t:'welcome',id,mode:cfg.mode,server:cfg.name,spawn:null,clock:clock(),solar:solar(),players:[...players.values()].map(p=>({id:p.id,name:p.name}))});
  players.set(id,l);all({t:'join',id,name:l.name},id);log(l.name+' joined · '+players.size+' playing',32);return
 }
 if(m.t=='p'){const p=position(m);if(p){if(!l.at&&cfg.welcome)send(l,{t:'chat',id:0,text:cfg.welcome});l.at=p;all({...p,id:l.id},l.id)}}
 else if(m.t=='chat'){l.chats=l.chats.filter(c=>t-c<4);if(l.chats.length>=6)return;l.chats.push(t);const text=clean(m.text,200);if(text){all({t:'chat',id:l.id,text},l.id);log(paint(36,l.name+': ')+text)}}
 // Team play: ships, docking, gifts. Passed on as they are, and checked by the game that receives them.
 else if(m.t=='x'){if(m.to==null)all({...m,id:l.id},l.id);else if(m.to!==l.id){const p=players.get(m.to);if(p)send(p,{...m,id:l.id})}}
 else if(m.t=='bye')drop(l)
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

function quit(code){
 if(stopping)return;stopping=true;try{save()}catch(e){log('Could not save: '+e.message,31)}all({t:'bye'});log(code==75?'Restarting':'Server closed');
 setTimeout(()=>{for(const l of links)try{l.pc.close()}catch(e){}try{ws&&ws.close()}catch(e){}if(rl)rl.close();setTimeout(()=>{try{cleanup()}catch(e){}process.exit(code)},150)},400)
}
process.on('SIGINT',()=>quit(0));process.on('SIGTERM',()=>quit(0));process.on('SIGHUP',()=>quit(0));
rl=readline.createInterface({input:process.stdin,output:process.stdin.isTTY?process.stdout:undefined,prompt:'> ',completer:l=>[Object.keys(COMMANDS).filter(k=>k.startsWith(l)),l]});
rl.on('line',l=>{command(l);if(!stopping&&process.stdin.isTTY)rl.prompt()});rl.on('SIGINT',()=>quit(0));
save();log('Version '+updater.info().version+' · connecting…');for(const w of configNotes)log('server-config.txt, '+w,33);listen();
if(process.send)setTimeout(()=>process.send&&process.connected&&process.send('healthy'),3000);
