// ---- Multiplayer connection. One player hosts, friends join with a code, and the host passes messages on.
const Net={on:false,host:false,code:'',name:'',id:0,peer:null,links:new Map(),up:null,players:new Map(),game:null,chatOpen:false,t0:0,clock:0,solar:0,mode:'sand',spawn:null,lost:false,server:'',
 // Worlds hosted from the menu. The first one of each kind keeps the save it always had.
 // solo: the hosted world is one you also play alone, with the same save.
 wid:'',solo:false,worldName:'',cleanWid:w=>typeof w=='string'&&/^[a-z0-9]{8}$/.test(w)?w:'',
 worldKey:(mode,id)=>'lone_mp'+(id?'_w'+id:'')+(mode=='sand'?'_sb':''),
 worlds(){let L=[];try{L=JSON.parse(localStorage.le_worlds||'[]')}catch(e){}L=(Array.isArray(L)?L:[]).filter(w=>w&&(w.id===''||Net.cleanWid(w.id))&&(w.mode=='sand'||w.mode=='camp')).map(w=>({id:w.id,mode:w.mode,name:Net.cleanText(w.name).slice(0,24)||'World',time:Number(w.time)||0,joined:!!w.joined}));
  for(const mode of ['camp','sand'])try{if(localStorage[Net.worldKey(mode,'')]&&!L.some(w=>w.id===''&&w.mode==mode))L.push({id:'',mode,name:mode=='sand'?'Sandbox':'Campaign',time:0,joined:false})}catch(e){}
  return L.sort((a,b)=>b.time-a.time)},
 keepWorlds(L){try{localStorage.le_worlds=JSON.stringify(L)}catch(e){}},
 noteWorld(w){const L=Net.worlds().filter(o=>o.id!==w.id||o.mode!==w.mode);L.push({...w,time:Date.now()});Net.keepWorlds(L)},
 newWorld(mode){const L=Net.worlds(),mine=L.filter(w=>!w.joined),free=!L.some(w=>w.id===''&&w.mode==mode),base=mode=='sand'?'Sandbox':'Campaign';let n=1,name=base;while(mine.some(w=>w.name==name))name=base+' '+(++n);
  return {id:free?'':[...crypto.getRandomValues(new Uint8Array(8))].map(x=>'abcdefghijklmnopqrstuvwxyz0123456789'[x%36]).join(''),mode,name,joined:false}},
 // Friends' progress is kept under the world's id. The first two solo worlds have none, so they get one that stays in their save.
 soloWid(w){if(w.id)return w.id;let id='';try{id=Net.cleanWid(JSON.parse(localStorage[Solo.key(w.mode,w.id)]).wid)}catch(e){}return id||Solo.fresh(w.mode,'').id},
 dropWorld(w){const k=Net.worldKey(w.mode,w.id);try{localStorage.removeItem(k);for(const end of ['_revert','_good','_quick','_quick2'])localStorage.removeItem(k+end)}catch(e){}Net.keepWorlds(Net.worlds().filter(o=>o.id!==w.id||o.mode!==w.mode))},
 VERSION:16,mods:[],slot:'',key:'',world:null,rev:'',saveNo:0,lastUp:0,early:[],MAX:4,PREFIX:'lone-engineer-',
 now:()=>performance.now()/1000,
 cleanName:s=>String(s??'').replace(/[<>&"'`\u0000-\u001f\u007f]/g,'').trim().slice(0,16)||'Engineer',
 cleanText:s=>String(s??'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,200),
 // Everything that arrives from another player is checked before it is used.
 cleanPos(m){
  const vec=(a,max)=>Array.isArray(a)&&a.length==3&&a.every(n=>Number.isFinite(n)&&Math.abs(n)<=max);
  if(!Number.isFinite(m.ts)||!vec(m.g,1e8)||!vec(m.f,2)||!vec(m.v,1e5)||![0,1,2,3,4,5].includes(m.k))return null;
  return {t:'p',ts:m.ts,b:Number.isInteger(m.b)&&m.b>0&&m.b<100?m.b:0,k:m.k,g:m.g,f:m.f,v:m.v,...(Array.isArray(m.m)&&m.m.length<=60&&m.m.length%5==0&&m.m.every((n,i)=>Number.isFinite(n)&&Math.abs(n)<=1e8&&(i%5!=1||n===0||n===1))?{m:m.m}:{})}
 },
 goodId:n=>Number.isInteger(n)&&n>=0&&n<16,
 time(){return Net.clock+Net.now()-Net.t0},
 sun(){return Net.solar+Net.now()-Net.t0},
 // Movement and clock questions go through a second, quick lane when the other side has one. There a lost message is skipped, so it never holds up the newer ones.
 quick:m=>m.t=='p'||m.t=='x'&&m.k=='m'&&!m.l||(m.t=='hb'||m.t=='clock')&&m.at!=null,
 post(link,m){try{
  if(!link||!link.open)return;const f=link.fast;if(f&&f.readyState=='open'&&Net.quick(m)){if(f.bufferedAmount<60000)f.send(JSON.stringify(m));return}
  if(!((m.t=='p'||m.k=='m')&&link.dataChannel&&link.dataChannel.bufferedAmount>60000))link.send(m)}catch(e){}},
 openFast(link,take){try{
  const f=link.peerConnection.createDataChannel('fast',{negotiated:true,id:10,ordered:false,maxRetransmits:0});f.binaryType='arraybuffer';
  f.onmessage=e=>{let m;try{const s=typeof e.data=='string'?e.data:new TextDecoder().decode(e.data);if(s.length>16000)return;m=JSON.parse(s)}catch(_){return}if(m&&typeof m=='object'&&Net.quick(m))take(m)};link.fast=f}catch(e){}},
 // A guest asks the host for the time. The answer with the shortest way there and back is the most exact one.
 pings:[],
 ping(){if(Net.up)Net.post(Net.up,{t:'hb',at:+Net.now().toFixed(4)})},
 pong(m){
  const now=Net.now(),trip=now-m.at;if(!(trip>=0&&trip<10))return;const L=Net.pings;L.push({trip,clock:m.clock+trip/2-now,solar:m.solar+trip/2-now});if(L.length>12)L.shift();
  const b=L.reduce((a,c)=>c.trip<=a.trip?c:a),err=b.clock+now-Net.time(),es=b.solar+now-Net.sun(),k=L.length<6||Math.abs(err)>.4?1:.25;Net.clock+=err*k;Net.solar+=es*k
 },
 // Guests talk to the host. The host talks to everyone.
 send(m,except){if(Net.host)for(const [id,l] of Net.links){if(id!==except)Net.post(l,m)}else Net.post(Net.up,m)},
 // ---- Progress kept on a server. The browser holds a copy too, used only when it carries on from exactly what the server has.
 // Keys are remembered by the code they belong to, and are never sent to any other game.
 keys(){try{const k=JSON.parse(localStorage.le_keys||'{}');return k&&typeof k=='object'?k:{}}catch(e){return {}}},
 cleanKey:s=>String(s??'').toUpperCase().replace(/[^A-Z0-9]/g,''),
 showKey:()=>Net.key.replace(/(.{4})(?=.)/g,'$1-'),
 ask:async()=>false,
 async pack(text){
  let b=new TextEncoder().encode(text),z=0;if(window.CompressionStream){b=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());z=1}
  const parts=[];for(let i=0;i<b.length;i+=9000)parts.push(btoa(String.fromCharCode(...b.subarray(i,i+9000))));return {z,parts}
 },
 async unpack(parts,z){
  let b=new Blob(parts.map(s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))));if(!z)return b.text();
  const r=b.stream().pipeThrough(new DecompressionStream('gzip')).getReader(),out=[];let n=0;for(;;){const {done,value}=await r.read();if(done)break;if((n+=value.length)>12e6)throw new Error('too big');out.push(value)}return new Blob(out).text()
 },
 // Someone else's computer sent this, so nothing in it may turn into page code.
 cleanWorld(v,depth=0){
  if(typeof v=='string')return v.replace(/[<>&"'\x60]/g,'');if(v===null||typeof v!='object')return v;if(depth>40)return null;
  if(Array.isArray(v))return v.map(x=>Net.cleanWorld(x,depth+1));const o={};for(const [k,x] of Object.entries(v))if(!/[<>&"'\x60]/.test(k)&&!['__proto__','constructor','prototype'].includes(k))o[k]=Net.cleanWorld(x,depth+1);return o
 },
 async openWorld(save,parts,used){
  let world='';if(parts.length)try{const w=Net.cleanWorld(JSON.parse(await Net.unpack(parts,save.z)));if(!w||!w.inv||typeof w.inv!='object')throw 0;world=JSON.stringify(w)}catch(e){throw new Error('The server sent progress that could not be read. Ask its owner for help')}
  const all=Net.keys(),key=Net.cleanKey(save.key||used.key),old=Object.values(all).find(e=>e&&e.key===key),e={key,sid:String(save.sid),slot:old&&/^\w{6,30}$/.test(old.slot)?old.slot:[...crypto.getRandomValues(new Uint8Array(8))].map(n=>n.toString(36)).join('')};
  all[Net.code]=e;try{localStorage.le_keys=JSON.stringify(all)}catch(e){}
  Net.first=!!save.key;Net.key=key;Net.slot=e.slot;Net.rev=typeof save.rev=='string'?save.rev:'';const K='lone_srv_'+e.slot+(Net.mode=='sand'?'_sb':'');let mine,from;try{mine=localStorage[K];from=localStorage[K+'_rev']}catch(e){}
  if(mine&&(save.lost||from===Net.rev))try{JSON.parse(mine);Net.world=mine;return}catch(e){}
  Net.world=Net.stored=world;try{if(world)localStorage[K]=world;else localStorage.removeItem(K);localStorage[K+'_rev']=Net.rev}catch(e){}
 },
 keep(K,text){
  if(Net.moved)return;Net.world=text;Net.K=K;Net.kept=false;
  try{localStorage[K]=text;localStorage[K+'_rev']=Net.rev;Net.kept=true}catch(e){try{localStorage.removeItem(K+'_rev')}catch(e){}}
 },
 // Sends the newest progress. Answers true once the server has written it down.
 flush(){
  const go=async()=>{
   if(!Net.slot||Net.lost||Net.moved||!Net.world)return false;const text=Net.world;if(text===Net.stored)return true;Net.lastUp=Net.now();
   const {z,parts}=await Net.pack(text);if(parts.length>200)return false;const n=++Net.saveNo,done=new Promise(r=>{Net.ack={n,r};setTimeout(()=>r(false),10000)});
   parts.forEach((s,i)=>Net.post(Net.up,{t:'sv',n,i,of:parts.length,z,s}));const ok=await done;if(ok)Net.stored=text;
   if(!ok&&!Net.lost&&!Net.warned&&Net.game)Net.game.note('The server could not save your progress just now. It is kept in this browser');Net.warned=!ok;return ok
  };return Net.sending=(Net.sending||Promise.resolve()).then(go).catch(e=>{console.warn('saving:',e);return false})
 },
 // Team play messages: to one friend, or to everyone.
 x(k,data,to){if(!Net.on||Net.lost)return;const m={...data,t:'x',k,id:Net.id};if(to==null)Net.send(m);else{m.to=to;if(Net.host)Net.post(Net.links.get(to),m);else Net.post(Net.up,m)}},
 gotX(id,m){if(typeof m.k!='string')return;if(Net.game)try{Net.game.x(id,m)}catch(e){console.warn('multiplayer message:',e)}else if(m.k!='m'&&Net.early.length<600)Net.early.push([id,m])},
 clockMessage:()=>({t:'clock',clock:Net.time(),solar:Net.sun()}),
 add(id,name){const p={id,name,snaps:[],off:Infinity,heard:Net.now()};Net.players.set(id,p);return p},
 gotPos(id,m){
  const p=Net.players.get(id);if(!p)return;const now=Net.now(),d=now-m.ts;p.heard=now;p.off=Number.isFinite(p.off)&&Math.abs(d-p.off)<5?Math.min(p.off+.0005,d):d;const L=p.snaps,last=L[L.length-1];if(last&&m.ts<=last.ts)return;
  // How late friends are drawn: just enough that the next position is nearly always here in time.
  const need=last?now-p.off-last.ts:0;p.lag=Math.max(.08,Math.min(.4,Math.max(need<1?need+.012:0,(p.lag||.13)-.0012)));
  L.push(m);if(L.length>30)L.shift()},
 drop(id,why){const p=Net.players.get(id);if(!p)return;Net.players.delete(id);if(Net.game)Net.game.left(p,why)},
 library(){
  if(window.Peer)return Promise.resolve();
  return new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.5/peerjs.min.js';s.integrity='sha384-x0YgkOr/3UOZP2CRDxGW9e0Q+2Qjyr3uJrm4xU32Y7ZCNAo7Cc7bjhrZMi/dwczu';s.crossOrigin='anonymous';
   s.onload=()=>ok();s.onerror=()=>{s.remove();no(new Error('Could not load the multiplayer part. Check your internet connection'))};document.head.appendChild(s)})
 },
 explain(e){
  return {'peer-unavailable':'No game found with that code. Check it, and make sure your friend is still hosting','browser-incompatible':'This browser does not support multiplayer','network':'Lost contact with the connection service. Check your internet','server-error':'The connection service is not answering. Try again in a moment','socket-error':'The connection service is not answering. Try again in a moment','webrtc':'Your networks would not connect to each other'}[e&&e.type]||(e&&e.message)||'Something went wrong with the connection'
 },
 close(){try{Net.peer&&Net.peer.destroy()}catch(e){}Net.peer=null;Net.up=null;Net.links.clear();Net.players.clear()},
 // Keeps the code usable for new friends after a short internet drop.
 keepListed(peer){peer.on('disconnected',()=>{if(Net.peer===peer&&!peer.destroyed)setTimeout(()=>{try{if(Net.peer===peer&&!peer.destroyed&&peer.disconnected)peer.reconnect()}catch(e){}},3000)})},
 async startHost(mode,begin){
  await Net.library();Net.mode=mode;
  const letters='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  for(let attempt=0;attempt<4;attempt++){
   const code=[...crypto.getRandomValues(new Uint8Array(6))].map(n=>letters[n%letters.length]).join('');
   const peer=new Peer(Net.PREFIX+code);
   try{await new Promise((ok,no)=>{const late=setTimeout(()=>no(new Error('The connection service is not answering. Try again in a moment')),15000);peer.once('open',()=>{clearTimeout(late);ok()});peer.once('error',e=>{clearTimeout(late);no(e)})})}
   catch(e){peer.destroy();if(e.type=='unavailable-id')continue;throw new Error(Net.explain(e))}
   Net.peer=peer;Net.host=true;Net.code=code;Net.id=0;Net.on=true;Net.keepListed(peer);
   peer.on('error',e=>console.warn('multiplayer:',e.type||e));
   peer.on('connection',Net.welcome);begin(mode);return
  }
  throw new Error('Could not get a code. Try again')
 },
 welcome(link){
  let id=null,chats=[];
  const refuse=why=>{Net.post(link,{t:'no',why});setTimeout(()=>link.close(),1500)};
  const quiet=setTimeout(()=>{if(id==null)link.close()},15000);
  const take=m=>{
   if(!m||typeof m!='object')return;
   if(id==null){
    if(m.t!='hello')return;
    if(m.v!==Net.VERSION)return refuse('You have different versions of the game. Use the same file as your friend');
    id=[1,2,3].find(n=>!Net.links.has(n))??null;if(id==null||Net.links.size>=Net.MAX-1){id=null;return refuse('That game is full')}
    clearTimeout(quiet);if(m.fast===1)Net.openFast(link,take);const name=Net.cleanName(m.name);
    for(const s of Mods.pack())Net.post(link,{t:'m',s});
    Net.post(link,{...Net.clockMessage(),t:'welcome',fast:1,id,mode:Net.mode,wid:Net.wid,wname:Net.worldName,spawn:Net.game?Net.game.spawn():null,players:[{id:0,name:Net.name},...[...Net.players.values()].map(p=>({id:p.id,name:p.name}))]});
    Net.links.set(id,link);const p=Net.add(id,name);Net.send({t:'join',id,name},id);if(Net.game)Net.game.joined(p);return
   }
   const p=Net.players.get(id);if(!p)return;p.heard=Net.now();
   if(m.t=='p'){const c=Net.cleanPos(m);if(c){Net.gotPos(id,c);Net.send({...c,id},id)}}
   else if(m.t=='chat'){const now=Net.now();chats=chats.filter(t=>now-t<4);if(chats.length>=6)return;chats.push(now);const text=Net.cleanText(m.text);if(text){Net.send({t:'chat',id,text},id);if(Net.game)Net.game.chat(p.id,p.name,text)}}
   else if(m.t=='x'){if(m.to==null){Net.send({...m,id},id);Net.gotX(id,m)}else if(m.to===0)Net.gotX(id,m);else if(m.to!==id)Net.post(Net.links.get(m.to),{...m,id})}
   else if(m.t=='hb'){if(Number.isFinite(m.at))Net.post(link,{...Net.clockMessage(),at:m.at})}
   else if(m.t=='bye')gone()
  };link.on('data',take);
  const gone=()=>{clearTimeout(quiet);if(id==null||Net.links.get(id)!==link)return;Net.links.delete(id);Net.send({t:'left',id});Net.drop(id)};
  link.gone=gone;link.on('close',gone);link.on('error',gone)
 },
 async join(code,begin,typed=''){
  await Net.library();code=code.toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!=6)throw new Error('The code has 6 letters and numbers');
  typed=Net.cleanKey(typed);if(typed&&typed.length!=20)throw new Error('A player key has 20 letters and numbers');
  const known=Net.keys()[code];let used={key:typed||known&&Net.cleanKey(known.key)||''};
  if(typed&&known&&known.key!==typed&&!await Net.ask('This browser already has progress on this server, with another player key. If you switch, you need that other key to get back to it.','Switch','Cancel'))throw new Error('Nothing was changed');
  const peer=new Peer();Net.peer=peer;Net.host=false;Net.code=code;
  try{await new Promise((ok,no)=>{
   let late;const wait=()=>{clearTimeout(late);late=setTimeout(()=>no(new Error('Could not connect. Some school, work and mobile networks block this. Try another network')),25000)},fail=e=>{clearTimeout(late);no(e)},parts=[],modText=[];wait();
   let missed=0,again=()=>{};peer.on('error',e=>{if(Net.on)console.warn('multiplayer:',e.type||e);else if(e.type=='peer-unavailable'&&!missed++)setTimeout(again,2000);else if(e.type=='disconnected'||e.type=='network'&&missed)return;else fail(new Error(Net.explain(e)))});
   peer.once('open',()=>{
    let link=null,tries=0;
    const hello=more=>{wait();link.send({t:'hello',v:Net.VERSION,fast:1,name:Net.name,z:window.DecompressionStream?1:0,...more})};
    // The server keeps progress and wants to know who this is.
    const who=async m=>{
     if(typed)return fail(new Error('This server does not know that player key. Check it, or leave it empty to start fresh'));clearTimeout(late);const name=Net.cleanText(m.server).slice(0,32);
     if(m.unknown){used={};return await Net.ask('This server does not have your progress any more. If its owner gave you a new player key, cancel and type it in.','Start fresh','Cancel')?hello({fresh:1}):fail(new Error('Nothing was changed'))}
     const same=Object.values(Net.keys()).find(e=>e&&e.sid===m.sid&&e.key);
     if(same&&await Net.ask('This looks like '+name+' with a new code. Only use your progress here if the owner told you the code changed.','Use my progress','Start fresh')){used={key:Net.cleanKey(same.key)};return hello(used)}
     hello({fresh:1})
    };
    const take=m=>{
     if(!m||typeof m!='object')return;Net.heardHost=Net.now();
     if(!Net.on){
      if(m.t=='no')return fail(new Error(Net.cleanText(m.why)));
      if(m.t=='who')return void who(m).catch(fail);
      if(m.t=='w'){if(typeof m.s=='string'&&m.s.length<=12000&&parts.length<1200)parts.push(m.s);return}
      if(m.t=='m'){if(typeof m.s=='string'&&m.s.length<=9000&&modText.length<40)modText.push(m.s);return}
      if(m.t!='welcome'||!Number.isFinite(m.clock)||!Number.isFinite(m.solar))return;
      Net.id=m.id;Net.mods=Mods.unpack(modText);Net.mode=m.mode=='camp'?'camp':'sand';Net.wid=m.save?'':Net.cleanWid(m.wid);Net.worldName=Net.cleanText(m.wname).slice(0,24);Net.spawn=m.spawn;Net.server=m.server?Net.cleanText(m.server).slice(0,32):'';Net.id=Number.isInteger(m.id)&&m.id>0&&m.id<16?m.id:1;Net.clock=m.clock;Net.solar=m.solar;Net.t0=Net.now();
      Net.pings=[];if(m.fast===1)Net.openFast(link,take);for(let i=1;i<9;i++)setTimeout(Net.ping,i*180);
      for(const p of Array.isArray(m.players)?m.players.slice(0,16):[])if(p&&Net.goodId(p.id)&&p.id!==Net.id)Net.add(p.id,Net.cleanName(p.name));
      Net.on=true;Net.heardHost=Net.now();
      (async()=>{if(m.save&&typeof m.save=='object')await Net.openWorld(m.save,parts,used);if(Net.lost)throw new Error('The game closed the connection')})().then(()=>{clearTimeout(late);ok()},e=>{Net.on=Net.lost=false;fail(e)});return
     }
     if(m.t=='clock'&&Number.isFinite(m.clock)&&Number.isFinite(m.solar)){if(Number.isFinite(m.at))return Net.pong(m);if(Net.pings.length)return;const err=m.clock-Net.time();if(Math.abs(err)>.4){Net.clock=m.clock;Net.solar=m.solar;Net.t0=Net.now()}else{Net.clock+=err*.2;Net.solar+=(m.solar-Net.sun())*.2}}
     else if(m.t=='p'){const c=Net.cleanPos(m);if(c)Net.gotPos(m.id??0,c)}
     else if(m.t=='join'&&m.id!==0&&Net.goodId(m.id)&&m.id!==Net.id){const p=Net.add(m.id,Net.cleanName(m.name));if(Net.game)Net.game.joined(p)}
     else if(m.t=='x'){if(Net.players.has(m.id))Net.gotX(m.id,m)}
     else if(m.t=='left')Net.drop(m.id);
     else if(m.t=='chat'){const p=Net.players.get(m.id)||(Net.server&&m.id===0?{id:0,name:'Server'}:null),text=Net.cleanText(m.text);if(p&&text&&Net.game)Net.game.chat(p.id,p.name,text)}
     else if(m.t=='saved'){const a=Net.ack;if(a&&a.n===m.n){Net.ack=null;if(m.ok===true&&typeof m.rev=='string'){Net.rev=m.rev;if(Net.kept)try{localStorage[Net.K+'_rev']=m.rev}catch(e){}a.r(true)}else a.r(false)}}
     else if(m.t=='savenow'){if(Net.game)Net.game.save();Net.flush().then(()=>Net.post(Net.up,{t:'saveok'}))}
     else if(m.t=='bye'){if(m.moved===1&&Net.slot)Net.moved=true;Net.hostGone()}
    };
    // An answer can get lost on the way, for instance when two friends join at the same moment. Then the game asks again, and the first link that opens is used.
    const dial=()=>{
     if(link||Net.on||Net.peer!==peer||peer.destroyed)return;if(peer.disconnected){try{peer.reconnect()}catch(e){}setTimeout(dial,1500);return}
     const l=peer.connect(Net.PREFIX+code,{reliable:true,serialization:'json'});if(!l)return;
     l.on('open',()=>{if(link)return l.close();link=Net.up=l;hello(used.key?used:{})});l.on('data',m=>{if(l===link)take(m)});
     l.on('close',()=>{if(l!==link)return;if(Net.on)Net.hostGone();else fail(new Error('The game closed the connection'))});
     if(++tries<4)setTimeout(dial,4000+Math.random()*1500)
    };again=dial;dial()
   })
  })}catch(e){Net.close();throw e}
  begin(Net.mode)
 },
 hostGone(){if(Net.lost||Net.host)return;Net.lost=true;Net.players.clear();if(Net.game)Net.game.alone();try{Net.peer&&Net.peer.destroy()}catch(e){}},
 // Runs on a timer, not with the picture, so a hidden window stays in the game.
 pulse(){
  if(!Net.on||Net.lost)return;const now=Net.now();
  if(Net.host){Net.send(Net.clockMessage());for(const [id,l] of [...Net.links]){const p=Net.players.get(id);if(p&&now-p.heard>20){l.gone();try{l.close()}catch(e){}}}}
  else{Net.send({t:'hb'});Net.ping();if(Net.slot&&Net.game&&now-Net.lastUp>15&&Net.world)Net.flush();if(now-(Net.heardHost||now)>20)Net.hostGone()}
 }
};
setInterval(Net.pulse,2000);
// Switching away from the game is often followed by closing it.
document.addEventListener('visibilitychange',()=>{if(document.hidden&&Net.slot&&Net.game&&!Net.lost){Net.game.save();Net.flush()}});
addEventListener('pagehide',()=>{if(Net.on){Net.send({t:'bye'});Net.close()}});
