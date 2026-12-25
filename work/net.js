// ---- Multiplayer connection. One player hosts, friends join with a code, and the host passes messages on.
const Net={on:false,host:false,code:'',name:'',id:0,peer:null,links:new Map(),up:null,players:new Map(),game:null,chatOpen:false,t0:0,clock:0,solar:0,mode:'sand',spawn:null,lost:false,server:'',
 VERSION:3,early:[],MAX:4,PREFIX:'lone-engineer-',
 now:()=>performance.now()/1000,
 cleanName:s=>String(s??'').replace(/[<>&"'`\u0000-\u001f\u007f]/g,'').trim().slice(0,16)||'Engineer',
 cleanText:s=>String(s??'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,200),
 // Everything that arrives from another player is checked before it is used.
 cleanPos(m){
  const vec=(a,max)=>Array.isArray(a)&&a.length==3&&a.every(n=>Number.isFinite(n)&&Math.abs(n)<=max);
  if(!Number.isFinite(m.ts)||!vec(m.g,2e6)||!vec(m.f,2)||!vec(m.v,1e5)||![0,1,2,3,4].includes(m.k))return null;
  return {t:'p',ts:m.ts,b:m.b==1?1:0,k:m.k,g:m.g,f:m.f,v:m.v}
 },
 goodId:n=>Number.isInteger(n)&&n>=0&&n<16,
 time(){return Net.clock+Net.now()-Net.t0},
 sun(){return Net.solar+Net.now()-Net.t0},
 post(link,m){try{if(link&&link.open&&!((m.t=='p'||m.k=='m')&&link.dataChannel&&link.dataChannel.bufferedAmount>60000))link.send(m)}catch(e){}},
 // Guests talk to the host. The host talks to everyone.
 send(m,except){if(Net.host)for(const [id,l] of Net.links){if(id!==except)Net.post(l,m)}else Net.post(Net.up,m)},
 // Team play messages: to one friend, or to everyone.
 x(k,data,to){if(!Net.on||Net.lost)return;const m={...data,t:'x',k,id:Net.id};if(to==null)Net.send(m);else{m.to=to;if(Net.host)Net.post(Net.links.get(to),m);else Net.post(Net.up,m)}},
 gotX(id,m){if(typeof m.k!='string')return;if(Net.game)try{Net.game.x(id,m)}catch(e){console.warn('multiplayer message:',e)}else if(m.k!='m'&&Net.early.length<600)Net.early.push([id,m])},
 clockMessage:()=>({t:'clock',clock:Net.time(),solar:Net.sun()}),
 add(id,name){const p={id,name,snaps:[],off:Infinity,heard:Net.now()};Net.players.set(id,p);return p},
 gotPos(id,m){const p=Net.players.get(id);if(!p)return;const d=Net.now()-m.ts;p.heard=Net.now();p.off=Number.isFinite(p.off)&&Math.abs(d-p.off)<5?Math.min(p.off+.0005,d):d;const L=p.snaps;if(L.length&&m.ts<=L[L.length-1].ts)return;L.push(m);if(L.length>30)L.shift()},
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
  link.on('data',m=>{
   if(!m||typeof m!='object')return;
   if(id==null){
    if(m.t!='hello')return;
    if(m.v!==Net.VERSION)return refuse('You have different versions of the game. Use the same file as your friend');
    id=[1,2,3].find(n=>!Net.links.has(n))??null;if(id==null||Net.links.size>=Net.MAX-1){id=null;return refuse('That game is full')}
    clearTimeout(quiet);const name=Net.cleanName(m.name);
    Net.post(link,{...Net.clockMessage(),t:'welcome',id,mode:Net.mode,spawn:Net.game?Net.game.spawn():null,players:[{id:0,name:Net.name},...[...Net.players.values()].map(p=>({id:p.id,name:p.name}))]});
    Net.links.set(id,link);const p=Net.add(id,name);Net.send({t:'join',id,name},id);if(Net.game)Net.game.joined(p);return
   }
   const p=Net.players.get(id);if(!p)return;p.heard=Net.now();
   if(m.t=='p'){const c=Net.cleanPos(m);if(c){Net.gotPos(id,c);Net.send({...c,id},id)}}
   else if(m.t=='chat'){const now=Net.now();chats=chats.filter(t=>now-t<4);if(chats.length>=6)return;chats.push(now);const text=Net.cleanText(m.text);if(text){Net.send({t:'chat',id,text},id);if(Net.game)Net.game.chat(p.id,p.name,text)}}
   else if(m.t=='x'){if(m.to==null){Net.send({...m,id},id);Net.gotX(id,m)}else if(m.to===0)Net.gotX(id,m);else if(m.to!==id)Net.post(Net.links.get(m.to),{...m,id})}
   else if(m.t=='bye')gone()
  });
  const gone=()=>{clearTimeout(quiet);if(id==null||Net.links.get(id)!==link)return;Net.links.delete(id);Net.send({t:'left',id});Net.drop(id)};
  link.gone=gone;link.on('close',gone);link.on('error',gone)
 },
 async join(code,begin){
  await Net.library();code=code.toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!=6)throw new Error('The code has 6 letters and numbers');
  const peer=new Peer();Net.peer=peer;Net.host=false;Net.code=code;
  try{await new Promise((ok,no)=>{
   const late=setTimeout(()=>no(new Error('Could not connect. Some school, work and mobile networks block this. Try another network')),25000),fail=e=>{clearTimeout(late);no(e)};
   peer.on('error',e=>{if(Net.on)console.warn('multiplayer:',e.type||e);else fail(new Error(Net.explain(e)))});
   peer.once('open',()=>{
    const link=Net.up=peer.connect(Net.PREFIX+code,{reliable:true,serialization:'json'});
    link.on('open',()=>link.send({t:'hello',v:Net.VERSION,name:Net.name}));
    link.on('close',()=>{if(Net.on)Net.hostGone();else fail(new Error('The game closed the connection'))});
    link.on('data',m=>{
     if(!m||typeof m!='object')return;Net.heardHost=Net.now();
     if(!Net.on){
      if(m.t=='no')return fail(new Error(Net.cleanText(m.why)));
      if(m.t!='welcome'||!Number.isFinite(m.clock)||!Number.isFinite(m.solar))return;
      clearTimeout(late);Net.id=m.id;Net.mode=m.mode=='camp'?'camp':'sand';Net.spawn=m.spawn;Net.server=m.server?Net.cleanText(m.server).slice(0,32):'';Net.id=Number.isInteger(m.id)&&m.id>0&&m.id<16?m.id:1;Net.clock=m.clock;Net.solar=m.solar;Net.t0=Net.now();
      for(const p of Array.isArray(m.players)?m.players.slice(0,16):[])if(p&&Net.goodId(p.id)&&p.id!==Net.id)Net.add(p.id,Net.cleanName(p.name));
      Net.on=true;ok();return
     }
     if(m.t=='clock'&&Number.isFinite(m.clock)&&Number.isFinite(m.solar)){const err=m.clock-Net.time();if(Math.abs(err)>.4){Net.clock=m.clock;Net.solar=m.solar;Net.t0=Net.now()}else{Net.clock+=err*.2;Net.solar+=(m.solar-Net.sun())*.2}}
     else if(m.t=='p'){const c=Net.cleanPos(m);if(c)Net.gotPos(m.id??0,c)}
     else if(m.t=='join'&&m.id!==0&&Net.goodId(m.id)&&m.id!==Net.id){const p=Net.add(m.id,Net.cleanName(m.name));if(Net.game)Net.game.joined(p)}
     else if(m.t=='x'){if(Net.players.has(m.id))Net.gotX(m.id,m)}
     else if(m.t=='left')Net.drop(m.id);
     else if(m.t=='chat'){const p=Net.players.get(m.id)||(Net.server&&m.id===0?{id:0,name:'Server'}:null),text=Net.cleanText(m.text);if(p&&text&&Net.game)Net.game.chat(p.id,p.name,text)}
     else if(m.t=='bye')Net.hostGone()
    })
   })
  })}catch(e){Net.close();throw e}
  begin(Net.mode)
 },
 hostGone(){if(Net.lost||Net.host)return;Net.lost=true;Net.players.clear();if(Net.game)Net.game.alone();try{Net.peer&&Net.peer.destroy()}catch(e){}},
 // Runs on a timer, not with the picture, so a hidden window stays in the game.
 pulse(){
  if(!Net.on||Net.lost)return;const now=Net.now();
  if(Net.host){Net.send(Net.clockMessage());for(const [id,l] of [...Net.links]){const p=Net.players.get(id);if(p&&now-p.heard>20){l.gone();try{l.close()}catch(e){}}}}
  else{Net.send({t:'hb'});if(now-(Net.heardHost||now)>20)Net.hostGone()}
 }
};
setInterval(Net.pulse,2000);
addEventListener('pagehide',()=>{if(Net.on){Net.send({t:'bye'});Net.close()}});
