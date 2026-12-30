// ---- Playing together. Everyone owns their own ships and base. Friends see live copies of them, called ghosts here.
const ghosts=new Map(),mateBases=new Map(),outbox=[],mateSolids=[],PHASES=['Pad','Landed','Flight'],VID=/^[\w.-]{1,40}$/,RIDE=/^\d{1,2}\/[\w.-]{1,40}$/;
const ghostById=key=>{const g=ghosts.get(key);return g&&g.live?g:null},okNum=(n,max)=>Number.isFinite(n)&&Math.abs(n)<=max,round=(a,n)=>a.map(x=>+x.toFixed(n));
const partOk=id=>typeof id=='string'&&(Object.hasOwn(PARTS,id)&&!CARRIED.includes(id)||MACH.some(i=>String(i)===id)||id=='astronaut');
// An old, taller decoupler goes under its plain name with a mark on its colour, so friends with an older version see it too.
const packPart=(id,p,q,c,tilt)=>[plainId(String(id)),...round(p,3),...round(q,4),TALL.includes(id)?'tall'+(c||''):c||0,tilt?+tilt.toFixed(3):0];
function readPart(a){
 if(!Array.isArray(a)||a.length!=10||!partOk(a[0])||!a.slice(1,4).every(n=>okNum(n,2e5))||!a.slice(4,8).every(n=>okNum(n,1.01))||Math.hypot(...a.slice(4,8))<.5||!okNum(a[9],90))return null;
 const old=typeof a[8]=='string'&&a[8].startsWith('tall')&&TALL.includes('tall '+a[0]);if(old)a[8]=a[8].slice(4);
 return {id:old?'tall '+a[0]:a[0],p:vec(a.slice(1,4)),q:new T.Quaternion(...a.slice(4,8)).normalize(),c:/^#[0-9a-f]{6}$/i.test(a[8])?a[8]:null,tilt:a[9]}
}
function buildPart(d){const g=make(d.id);tiltPart(g,d.tilt);if(SHIP.includes(d.id))tintShip(g,d.c);g.userData.color=d.c;g.position.copy(d.p);g.quaternion.copy(d.q);g.traverse(o=>{if(o.isLight)o.visible=false});return g}
const freeModel=o=>o.traverse(c=>{if(c.geometry&&!c.geometry.shared)c.geometry.dispose()});

// ---- Teams: both sides have to agree. Remembered in this world's save.
S.uid||=[...crypto.getRandomValues(new Uint8Array(12))].map(n=>n.toString(36)).join('');if(!Array.isArray(S.team))S.team=[];
const isMate=pid=>{const p=Net.players.get(pid);return !!p&&!!p.uid&&!!p.says&&S.team.some(t=>t.uid===p.uid)};
function setMate(p,on){
 S.team=S.team.filter(t=>t.uid!==p.uid);if(on)S.team.push({uid:p.uid,name:p.name});p.asked=p.invited=false;if(!on)p.says=false;
 Net.x('team',{on:on?1:0},p.id);save();mpRoster()
}
function askTeam(p){if(!p.uid)return;if(p.asked){setMate(p,true);return}p.invited=true;Net.x('ask',{},p.id);mpLine('You asked '+p.name+' to team up')}
function teamed(p){mpLine(p.name+' and you are now a team');beep(760,.2)}

// ---- Sending my ships and base.
const myShared=()=>vehicles.filter(f=>!f.ride&&!f.inside).sort((a,b)=>(b===fly)-(a===fly)||!!b.dock-!!a.dock||(a.kind=='debris')-(b.kind=='debris')).slice(0,14);
function queue(k,d,to,tag){if(tag){const i=outbox.findIndex(m=>m.tag===tag&&m.to===to);if(i>=0)outbox.splice(i,1)}outbox.push({k,d,to,tag})}
function sendCraft(f,to){
 const L=f.set.slice(0,600).map(o=>packPart(o.userData.id,o.position.toArray(),o.quaternion.toArray(),o.userData.color,o.userData.tilt)),of=Math.ceil(L.length/100);
 for(let i=0;i<of;i++)queue('c',{v:f.id,n:f.name,w:f.kind,pl:f.plane?1:0,un:f.unguided?1:0,i,of,s:L.slice(i*100,i*100+100),...(hasPlan(f.set)?{g:f.set.slice(i*100,i*100+100).map(o=>o.userData.st||0)}:{})},to,'c'+f.id+'#'+i)
}
let baseSent=new Map(),airSent=null,shareT=0,fullT=0,baseT=0,outT=0;
function baseBuckets(){
 const L=[],busy=new Set(air?air.set:[]);
 for(const o of objs){if(busy.has(o))continue;const e=o.userData.e;L.push([here,packPart(e[0],globalAt(o.position.x,o.position.y,o.position.z).toArray(),frame.clone().multiply(o.quaternion).toArray(),e[7],e[10])])}
 for(const e of S.placed)if((e[5]||0)!=here&&e[8])L.push([e[5]||0,packPart(e[0],e[8],e[9],e[7],e[10])]);
 if(L.length>2500)L.length=2500;let n=1;while(n*60<L.length)n*=2;const out=Array.from({length:n},()=>[]);
 for(const p of L){const k=Math.imul(Math.round(p[1][1]),73856093)^Math.imul(Math.round(p[1][2]),19349663)^Math.imul(Math.round(p[1][3]),83492791);out[(k>>>4)%n].push(p)}
 return out
}
function sendBase(to){
 const B=baseBuckets(),had=baseSent.size;
 B.forEach((b,i)=>{const text=JSON.stringify(b);if(to==null&&baseSent.get(i)===text)return;if(to==null)baseSent.set(i,text);const of=Math.max(1,Math.ceil(b.length/100));for(let j=0;j<of;j++)queue('b',{i,j,s:b.slice(j*100,j*100+100)},to,'b'+i+'#'+j)});
 if(to==null)for(let i=B.length;i<had;i++){baseSent.delete(i);queue('b',{i,j:0,s:[]},undefined,'b'+i+'#0')}
}
function sendAir(to){
 // The boat or propeller plane I am driving, measured from its seat.
 const key=air?air.set:null;if(to==null&&key===airSent)return;if(to==null)airSent=key;if(!air){if(to==null)queue('a',{s:[]});return}
 const a=air,back=new T.Quaternion().setFromAxisAngle(new V(0,1,0),-(a.boat?a.heading:headingOf(a.anchor))),o0=a.anchor.position;
 const L=a.offs?a.offs.map(o=>[o.p,o.off,o.q]):a.set.map(p=>[p,p.position.clone().sub(o0).applyQuaternion(back),back.clone().multiply(p.quaternion)]);
 queue('a',{s:L.slice(0,120).map(([p,off,q])=>packPart(p.userData.id,off.toArray(),q.toArray(),p.userData.e[7],p.userData.tilt))},to)
}
let stationSent='';function sendStation(to){Net.x('st',{L:(S.station||[]).slice(0,40)},to)}
function pickStation(){friendStation=[...Net.players.values()].map(p=>p.station).find(L=>L?.length)||null}
function sendAll(to){Net.x('hi',{uid:S.uid},to);for(const f of myShared())sendCraft(f,to);sendStation(to);sendBase(to);shareLines(to);sendAir(to)}
function craftState(f){
 const b=grounded(f)?bodyState(f.body,f.t):nearBody(f);
 return [f.id,bodyNo(b.name),PHASES.indexOf(f.phase),...round(f.p.clone().sub(b.p).toArray(),3),...round(f.v.clone().sub(b.v).toArray(),4),...round(f.q.toArray(),4),+(f.engineThrottle||0).toFixed(2),f.chute=='open'?+(f.chuteK||0).toFixed(2):-1,+(f.fuel||0).toFixed(1),+(f.power||0).toFixed(1),isCrewed(f)?1:0]
}
// How fast a ship is turning and what pushes it besides gravity, seen from its last few pictures. Friends carry on from these until the next message.
function moving(f){
 const m=f.seen0;if(!m||m.set!==f.set||f.t<m.t||f.t-m.t>.6){f.seen0={t:f.t,q:f.q.clone(),v:f.v.clone(),set:f.set,w:0};return}
 const dt=f.t-m.t;if(dt<.03)return;const d=f.q.clone().multiply(m.q.invert());if(d.w<0)d.set(-d.x,-d.y,-d.z,-d.w);const s=Math.hypot(d.x,d.y,d.z),k=s>1e-6?2*Math.atan2(s,d.w)/s/dt:0,a=f.v.clone().sub(m.v).divideScalar(dt).sub(gravityAt(f.p,f.t));
 m.w=[d.x*k,d.y*k,d.z*k,...(a.length()<.02||a.length()>150?[0,0,0]:a.toArray())].map(n=>+n.toFixed(3));if(m.w.every(n=>!n))m.w=0;m.t=f.t;m.q=f.q.clone();m.v=f.v.clone()
}
function mpShare(dt){
 const st=JSON.stringify(S.station||[]);if(st!==stationSent){stationSent=st;sendStation()}
 if(Net.lost)return;const L=myShared(),low=f=>f.phase=='Flight'&&f.p.distanceTo(nearBody(f).p)-nearBody(f).r<900;
 for(const f of L){const s=f.set.length+f.kind+f.name+(hasPlan(f.set)?f.set.map(o=>o.userData.st||0).join(''):'');if(f.sentSet!==f.set||f.sentSig!==s){f.sentSet=f.set;f.sentSig=s;sendCraft(f)}}
 for(const f of L)if(f===fly||f.dock||low(f))moving(f);
 if((shareT+=dt)>1/15){
  const full=(fullT+=shareT)>.95;shareT=0;if(full)fullT=0;const send=full?L:L.filter(f=>f===fly||f.dock||f.floating||low(f));
  if(full||send.length){const m={T:+spaceClock.toFixed(4),a:fly&&!fly.ride?fly.id:'',r:fly&&fly.ride?fly.ride:'',s:send.map(craftState),w:send.map(f=>f.phase=='Flight'&&f.seen0&&spaceClock-f.seen0.t<.3&&f.seen0.w||0)};if(full)m.l=L.map(f=>f.id);Net.x('m',m)}
 }
 if((baseT+=dt)>1.5){baseT=0;sendBase();shareLines();sendAir()}
 if((outT+=dt)>.08&&outbox.length){outT=0;const m=outbox.shift();if(m.to==null||Net.players.has(m.to))Net.x(m.k,m.d,m.to)}
}

// ---- Receiving friends' ships.
function dropGhost(key){const g=ghosts.get(key);if(!g)return;spaceRoot.remove(g.model);freeModel(g.model);if(g.canopy)spaceRoot.remove(g.canopy);ghosts.delete(key)}
function gotCraft(p,m){
 if(!VID.test(m.v)||!['probe','crew','eva','debris'].includes(m.w)||!Number.isInteger(m.i)||!Number.isInteger(m.of)||m.of<1||m.of>6||m.i<0||m.i>=m.of||!Array.isArray(m.s)||m.s.length>100)return;
 const parts=m.s.map(readPart);if(parts.some(x=>!x))return;if(Array.isArray(m.g))parts.forEach((d,i)=>{if(Number.isInteger(m.g[i])&&m.g[i]>0&&m.g[i]<21)d.st=m.g[i]});p.pieces||=new Map();let got=p.pieces.get(m.v);if(m.i==0||!got){if(p.pieces.size>30)p.pieces.clear();p.pieces.set(m.v,got=[])}
 got[m.i]=parts;if(got.filter(Boolean).length<m.of)return;p.pieces.delete(m.v);const all=got.flat(),key=p.id+'/'+m.v,old=ghosts.get(key);if(!all.length)return;
 if(!old&&[...ghosts.values()].filter(g=>g.pid==p.id).length>=16)return;
 const keep=old&&old.live?{live:true,sp:old.sp,p:old.p,v:old.v,q:old.q,tq:old.tq,err:old.err,t:old.t,rel:old.rel,body:old.body,phase:old.phase,crewed:old.crewed,fuel:old.fuel,power:old.power,seen:old.seen}:{};dropGhost(key);
 const g={key,id:key,pid:p.id,vid:m.v,short:cleanCraft(m.n)||'Craft',kind:m.w,plane:!!m.pl,unguided:!!m.un,phase:'Landed',body:'Earth',sp:new V(),p:new V(),v:new V(),q:new T.Quaternion(),tq:new T.Quaternion(),err:new V(),t:spaceClock,seen:spaceClock,fuel:0,power:0,camIndex:0,set:[],model:new T.Group(),...keep};
 g.name=m.w=='eva'?p.name:p.name+' · '+g.short;for(const d of all){const o=buildPart(d);if(d.st)o.userData.st=d.st;g.model.add(o);g.set.push(o)}
 const power=g.power;restat(g);g.power=power;g.model.visible=!!g.live;spaceRoot.add(g.model);ghosts.set(key,g)
}
const turnBy=(q,w,d)=>{const s=w.length();return s>1e-4&&Math.abs(d)<1?q.premultiply(new T.Quaternion().setFromAxisAngle(w.clone().divideScalar(s),s*d)).normalize():q};
// Moves a ghost along its orbit to a moment on the shared clock. The clock is what makes two ships agree on where they are.
function advanceGhost(g,t){
 if(g.phase!='Flight'){const b=bodyState(g.body,t);g.sp.copy(b.p).add(g.rel);g.v.copy(b.v);g.t=t;return}
 const d=t-g.t;if(Math.abs(d)>20){g.t=t;return}const n=Math.ceil(Math.abs(d)/.1);
 if(g.turn)turnBy(g.tq,g.turn,d);
 for(let i=0;i<n;i++){const step=d/n;g.v.addScaledVector(gravityAt(g.sp,g.t),step);if(g.push&&g.t-g.heard<.5)g.v.addScaledVector(g.push,step);g.sp.addScaledVector(g.v,step);g.t+=step}
}
function gotMotion(p,m){
 if(!Number.isFinite(m.T)||!Array.isArray(m.s)||m.s.length>14)return;
 p.active=typeof m.a=='string'&&VID.test(m.a)?m.a:'';const ride=typeof m.r=='string'&&RIDE.test(m.r)?m.r:'';
 if(ride!==(p.ride||'')){const mine=k=>k&&k.startsWith(Net.id+'/');if(mine(ride)&&isMate(p.id)){mpLine(p.name+' got into your ship');notify(p.name+' is aboard')}else if(mine(p.ride))mpLine(p.name+' left your ship');p.ride=ride}
 // Messages in the quick lane can arrive in the wrong order. Only the newest one moves the ships.
 const late=Number.isFinite(p.lastT)&&m.T<p.lastT&&m.T>p.lastT-3;if(!late)p.lastT=m.T;
 if(!late)for(const [i,s] of m.s.entries()){
  if(!Array.isArray(s)||s.length!=18||!VID.test(s[0])||!PHASES[s[2]]||!s.slice(3,6).every(n=>okNum(n,1e8))||!s.slice(6,9).every(n=>okNum(n,1e5))||!s.slice(9,13).every(n=>okNum(n,1.01))||Math.hypot(...s.slice(9,13))<.5||!s.slice(13).every(n=>okNum(n,1e5)))continue;
  const g=ghosts.get(p.id+'/'+s[0]);if(!g)continue;const first=!g.live,b=bodyState(bodyNo.of(s[1]),m.T),seen=g.p.clone();
  g.live=true;g.body=b.name;g.phase=PHASES[s[2]];g.rel=vec(s.slice(3,6));g.sp.copy(b.p).add(g.rel);g.v.copy(b.v).add(vec(s.slice(6,9)));g.t=g.heard=m.T;g.tq.set(...s.slice(9,13)).normalize();
  const w=Array.isArray(m.w)?m.w[i]:0,ok=Array.isArray(w)&&w.length==6&&w.every(n=>okNum(n,200));g.turn=ok?vec(w).clampLength(0,8):null;g.push=ok?vec(w.slice(3)):null;
  g.engineThrottle=Math.max(0,Math.min(1,s[13]));g.chute=s[14]>=0?'open':null;g.chuteK=Math.max(0,Math.min(1,s[14]));g.fuel=Math.max(0,Math.min(g.tank,s[15]));g.power=Math.max(0,Math.min(g.capacity,s[16]));g.crewed=!!s[17];
  advanceGhost(g,spaceClock);if(first){g.err.set(0,0,0);g.q.copy(g.tq)}else{g.err.copy(seen).sub(g.sp);if(g.err.length()>30)g.err.set(0,0,0)}g.p.copy(g.sp).add(g.err)
 }
 if(Array.isArray(m.l)&&m.l.length<=14)for(const g of [...ghosts.values()])if(g.pid==p.id&&!m.l.includes(g.vid))dropGhost(g.key)
}
const leading=g=>vehicles.find(f=>f.dock&&f.dock.lead&&f.dock.key===g.key);
function ghostAt(g,t){
 const dt=Math.max(0,Math.min(.5,t-g.seen));g.seen=t;const f=leading(g);
 if(f){dockEase(f.dock,dt);poseDocked(g,f,f.dock);g.sp.copy(g.p);g.err.set(0,0,0);g.t=t;return g}
 advanceGhost(g,t);g.err.multiplyScalar(Math.exp(-dt*7));g.p.copy(g.sp).add(g.err);if(g.turn&&g.phase=='Flight'&&t-g.heard<1)turnBy(g.q,g.turn,dt);g.q.slerp(g.tq,1-Math.exp(-dt*12));return g
}
function gotBase(p,m){
 if(!Number.isInteger(m.i)||m.i<0||m.i>127||!Number.isInteger(m.j)||m.j<0||m.j>25||!Array.isArray(m.s)||m.s.length>100)return;
 let B=mateBases.get(p.id);if(!B)mateBases.set(p.id,B=new Map());
 if(m.j==0)for(const [k,c] of [...B])if(c.i==m.i){c.parts.forEach(o=>{o.parent.remove(o);freeModel(o)});B.delete(k)}
 let total=0;for(const c of B.values())total+=c.parts.length;if(total+m.s.length>3000)return;
 const c={i:m.i,parts:[]};for(const e of m.s){if(!Array.isArray(e))continue;const d=readPart(e[1]);if(!d||d.id=='astronaut')continue;const o=buildPart(d);const w=Number.isInteger(e[0])&&WORLDS[e[0]]?e[0]:0;o.userData.world=w;o.userData.glob=d.p;mateGround[w].add(o);c.parts.push(o)}
 B.set(m.i+'#'+m.j,c);solidSig='';baseLook=0;readMateDecks()
}
const mateGround=WORLDS.map(()=>new T.Group());spaceRoot.add(...mateGround);let solidSig='',baseLook=0;
function eachMatePart(fn){for(const [pid,B] of mateBases)for(const c of B.values())for(const o of c.parts)fn(o,pid)}
function dropBase(pid){const B=mateBases.get(pid);if(!B)return;for(const c of B.values())c.parts.forEach(o=>{o.parent.remove(o);freeModel(o)});mateBases.delete(pid);solidSig='';readMateDecks()}
function readMateDecks(){
 const L=[],O=[];eachMatePart(o=>{if(RUNWAY.includes(o.userData.id))O.push(o)&&L.push(deckOf(o.userData.id,o.userData.world,o.userData.glob.clone(),o.quaternion.clone(),o.userData.tilt,false))});
 mateDeckObjs=O;const sig=L=>L.map(d=>d.p.toArray().map(n=>n.toFixed(1)).join()+d.slope.toFixed(3)).sort().join('|');if(sig(L)==sig(mateDecks))return;mateDecks=L;decks=null;loadDug();clearDecks(L);if(!fly)syncTrees();updateGrass(true)
}
// Friends' walls and floors are solid too, although only their owner can change them.
function updateMateBases(dt){
 WORLDS.forEach((w,i)=>{if(i)mateGround[i].position.copy(bodyState(w.name,spaceClock).p)});
 if((baseLook-=dt)<=0){baseLook=.4;const eye=toInertial(cam.position),near=mateGround.map(g=>eye.clone().sub(g.position));eachMatePart(o=>o.visible=near[o.userData.world].distanceTo(o.userData.glob)<[250,600,1300][G.view])}
 if(fly)return;const sig=globeKey()+frame.toArray().join();if(sig===solidSig)return;solidSig=sig;mateSolids.length=0;spaceRoot.updateMatrixWorld(true);
 eachMatePart(o=>{if(o.userData.world!==here||localAt(o.userData.glob).length()>190)return;const id=o.userData.id;if(id=='access ladder'){mateSolids.push({userData:{id,box:null},position:localAt(o.userData.glob)});return}if(['1','10','hatch',...RUNWAY].includes(id)&&!tankSpec[id])return;
  const src=id=='wall'||id=='block'?o:o.children[0];if(src)mateSolids.push({userData:{id,box:new T.Box3().setFromObject(src)}})})
}
const solidObjs=()=>Net.on&&mateSolids.length?objs.concat(mateSolids):objs;
const mateDepot=set=>{let hit=false;eachMatePart((o,pid)=>{if(hit||o.userData.world!==here||!['8','10'].includes(o.userData.id)||!isMate(pid))return;const l=localAt(o.userData.glob);hit=set.some(p=>p.position.distanceTo(l)<DEPOT_RANGE)});return hit};
function mpGhosts(dt){
 for(const g of ghosts.values()){
  if(!g.live)continue;ghostAt(g,spaceClock);placeModel(g);g.model.visible=toScene(g.p).distanceTo(cam.position)<30000;const b=bodyState(g.body,spaceClock);g.agl=g.phase=='Flight'?g.p.distanceTo(b.p)-b.r:0;
  poseVehicle(g);updateCanopy(g);for(const o of g.set){o.visible=true;const fl=o.userData.flame;if(fl){setPlume(fl,g.engineThrottle>.03&&g.fuel>0&&!o.userData.idle&&!(o.userData.id=='jet engine'&&airDensity(b,Math.max(0,g.agl))<.03)?g.engineThrottle:0,airDensity(b,Math.max(0,g.agl)))}}
 }
 if(fly&&fly.ride){fly.model.visible=false;const g=ghostById(fly.ride);if(g&&viewOf(fly).fixed)for(const o of rideSeat(g).hide)o.visible=false}
 updateMateBases(dt);linkTick()
}

// ---- Docking. One ship leads and flies both. The other is held in place against its collar.
function portsOf(f){
 const L=[];for(const o of f.set){if(o.userData.id!='docking collar')continue;const t=turnQ(o.userData.tilt),pivot=new V(0,.5,0);
  const at=y=>new V(0,y,0).sub(pivot).applyQuaternion(t).add(pivot).applyQuaternion(o.quaternion).add(o.position),a=new V(0,1,0).applyQuaternion(t).applyQuaternion(o.quaternion);let face=at(.3);
  const probe=at(1.3);if(f.set.some(k=>k!==o&&shipBox(k).containsPoint(probe))){a.negate();face=at(0)}L.push({face,a})}
 return L
}
const worldPort=(f,k)=>{const q=f.q.clone().multiply(shipToFlight);return {p:k.face.clone().applyQuaternion(q).add(f.p),a:k.a.clone().applyQuaternion(q)}};
const relTo=(lead,f)=>{const i=lead.q.clone().invert();return {rp:f.p.clone().sub(lead.p).applyQuaternion(i),rq:i.multiply(f.q)}};
function dockEase(d,dt){d.k=Math.min(1,d.k+dt/1.6)}
function poseDocked(f,lead,d){const k=smooth(0,1,d.k);f.q.copy(lead.q).multiply(d.rq0.clone().slerp(d.rq,k)).normalize();f.p.copy(d.rp0).lerp(d.rp,k).applyQuaternion(lead.q).add(lead.p);f.v.copy(lead.v)}
function startDock(f,g,lead,rel){const now=lead?relTo(f,g):relTo(g,f);f.dock={key:g.key,pid:g.pid,vid:g.vid,lead,rp:rel.rp,rq:rel.rq,rp0:now.rp,rq0:now.rq,k:0};f.auto=null;f.hold=null;f.throttle=f.engineThrottle=0;f.spin=[0,0,0];f.warp=0;setLoad(f,lead?fullMass(g):0)}
const fullMass=g=>{weigh(g);return g.mass}
function setLoad(f,n){f.extra=n;restat(f)}
function mpDock(){
 const f=fly;if(!f||['eva','debris'].includes(f.kind)||f.unguided)return false;if(f.dock){dockPanel();return true}
 const g=[...ghosts.values()].filter(g=>g.live&&g.phase=='Flight'&&!['eva','debris'].includes(g.kind)&&!g.unguided).map(g=>ghostAt(g,f.t)).sort((a,b)=>gapTo(f,a)-gapTo(f,b))[0];
 if(!g||gapTo(f,g)>150)return false;const who=Net.players.get(g.pid)?.name;
 if(f.phase!='Flight'){notify('Docking works in space');return true}
 if(!isMate(g.pid)){notify('Team up with '+who+' first (F2)');return true}
 const mine=portsOf(f),theirs=portsOf(g);if(!mine.length||!theirs.length){notify((mine.length?who+'’s ship needs':'Your ship needs')+' a docking collar');return true}
 let best=null;for(const a of mine)for(const b of theirs){const A=worldPort(f,a),B=worldPort(g,b),d=A.p.distanceTo(B.p);if(!best||d<best.d)best={A,B,d}}
 const {A,B,d}=best,speed=f.v.distanceTo(g.v),to=B.p.clone().sub(A.p);
 if(d>6){notify('Bring the collars within 6 m · now '+d.toFixed(1)+' m');return true}
 if(speed>1.5){notify('Slow down first · '+speed.toFixed(1)+' m/s, the limit is 1.5');return true}
 if(d>1&&to.dot(B.a)>.3*d){notify('Come around to the front of their collar');return true}
 if(A.a.dot(B.a)>-.3){notify('Turn so the two collars face each other');return true}
 const turn=new T.Quaternion().setFromUnitVectors(A.a,B.a.clone().negate()),end={q:turn.clone().multiply(f.q),p:B.p.clone().sub(A.p.clone().sub(f.p).applyQuaternion(turn))},rel=relTo(g,end);
 startDock(f,g,false,rel);Net.x('dock',{v:f.id,w:g.vid,rp:round(rel.rp.toArray(),4),rq:round(rel.rq.toArray(),5)},g.pid);notify('Docking with '+g.name+'. '+who+' steers, press G for options');return true
}
function undock(f,tell,why){
 const d=f.dock;if(!d)return;const g=ghostById(d.key);f.dock=null;setLoad(f,0);if(tell)Net.x('undock',{v:f.id,w:d.vid},d.pid);
 /* The hulls still touch here, which must not count as a crash. */if(g&&f.phase=='Flight'){f.v.addScaledVector(f.p.clone().sub(g.p).normalize(),.35);f.young=f.t+5}const s=why||'Undocked';if(f===fly)notify(s);else mpLine(f.name+': '+s)
}
function swapLead(f,tell){
 const d=f.dock,g=d&&ghostById(d.key);if(!g)return;const i=d.rq.clone().invert();if(f===fly){f.auto=null;f.throttle=f.engineThrottle=0}
 d.rp=d.rp.clone().negate().applyQuaternion(i);d.rq=i;d.rp0=d.rp;d.rq0=d.rq;d.k=1;d.lead=!d.lead;f.spin=[0,0,0];setLoad(f,d.lead?fullMass(g):0);
 if(tell)Net.x('lead',{v:f.id,w:d.vid,to2:d.lead?0:1},d.pid);const s=d.lead?'You steer both ships now':Net.players.get(d.pid)?.name+' steers both ships now';if(f===fly)notify(s)
}
function dockPanel(){
 const f=fly,d=f.dock,g=ghostById(d.key);if(!g)return;const who=Net.players.get(d.pid)?.name,add=panel(null,'Docked with '+g.name);
 add((d.lead?'You steer':who+' steers')+' both ships');add(d.lead?'Let '+who+' steer':'Take the controls',()=>{closeSmelt();if(d.lead)swapLead(f,true);else{Net.x('steer',{v:f.id,w:d.vid},d.pid);notify('Asking for the controls')}});
 add('Move fuel or power (R)',()=>{closeSmelt();openTransfer()});add('Undock',()=>{closeSmelt();undock(f,true)});add('Close',closeSmelt)
}
let steerTold=0;
function dockStep(f,dt){
 f.t+=dt;f.throttle=f.engineThrottle=0;f.auto=null;f.warp=0;f.flux=0;f.steering=f.holding=false;f.power=Math.max(0,Math.min(f.capacity,f.power+dt*(f.solar*.8-.02)));dockPose(f,f.t,dt);
 if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft'].some(k=>keys[k])&&performance.now()-steerTold>4000){steerTold=performance.now();notify(Net.players.get(f.dock?.pid)?.name+' is steering. Press G to take the controls')}
}
function dockPose(f,t,dt){const g=ghostById(f.dock.key);if(!g)return;dockEase(f.dock,dt??Math.max(0,t-f.t));f.t=t;ghostAt(g,t);poseDocked(f,g,f.dock);const b=nearBody(f);f.agl=f.p.distanceTo(b.p)-b.r}
function linkTick(){
 for(const f of [...vehicles]){const d=f.dock;if(!d)continue;const g=ghostById(d.key);
  if(!g)undock(f,false,'The other ship is gone. Undocked');else if(!isMate(d.pid))undock(f,true,'You are no longer a team. Undocked');else if(f.phase!='Flight'||g.phase!='Flight')undock(f,true,'Undocked by the landing')}
}

// ---- Riding along in a friend's ship.
const ridersOf=key=>[...Net.players.values()].filter(p=>p.ride===key).length,freeSeats=g=>seatsIn(g.set)-(g.crewed?1:0)-ridersOf(g.key);
function boardMate(){
 const f=fly;if(!f||f.kind!='eva')return false;if(f.ride){leaveRide(f);return true}
 const own=boardable(f),g=[...ghosts.values()].filter(g=>g.live&&g.kind=='crew'&&isMate(g.pid)).map(g=>ghostAt(g,f.t)).sort((a,b)=>gapTo(f,a)-gapTo(f,b))[0];if(!g)return false;
 const gap=Math.max(0,f.p.distanceTo(g.p)-g.size),speed=f.v.distanceTo(g.v);if(gap>400||own&&own.gap<gap)return false;
 if(freeSeats(g)<1){notify(g.name+' has no free seat');return true}if(gap>4){notify('Get closer to '+g.name+' · '+kmText(gap));return true}if(speed>5){notify('Slow down first · '+speed.toFixed(1)+' m/s relative');return true}
 startRide(f,g);return true
}
// Passengers sit in the last seat and look the way the ship points, like the pilot.
function rideSeat(g){
 if(g.rideSeat)return g.rideSeat;const seat=g.set.filter(isSeat).pop(),at=seat.position,eye=at.clone().add(new V(0,g.plane?1.06:eyeOver(seat),0).applyQuaternion(g.plane?seat.quaternion:new T.Quaternion()));
 return g.rideSeat={eye,cabin:kin(seat.userData.id)=='space capsule'?seat:null,hide:g.plane?[]:g.set.filter(o=>o!==seat&&o.position.y>at.y+.4&&Math.hypot(o.position.x-at.x,o.position.z-at.z)<.8)}
}
function startRide(f,g){f.ride=g.key;restat(f);f.fuel=100;f.chute=null;f.warp=0;f.camIndex=0;rideStep(f,0);aimView(f);flightReadout(f);save();notify('You are a passenger in '+g.name+'. Press F to get out')}
function rideStep(f,dt){
 const g=ghostById(f.ride);if(!g||!isMate(g.pid)){f.ride=null;restat(f);f.model.visible=true;notify('The ship is gone. You are on your own');return false}
 f.t+=dt;ghostAt(g,f.t);f.p.copy(rideSeat(g).eye).applyQuaternion(g.q.clone().multiply(shipToFlight)).add(g.p);
 f.v.copy(g.v);f.q.copy(g.q);f.size=g.size;f.fuel=100;f.flux=0;const b=bodyState(g.body,f.t);f.agl=g.phase=='Flight'?g.p.distanceTo(b.p)-b.r:0;return true
}
function leaveRide(f){
 const g=ghostById(f.ride);f.ride=null;f.model.visible=true;if(!g){restat(f);return}
 if(g.phase!='Flight'){const b=bodyState(g.body,f.t);S.spaceTime=spaceClock=f.t;leaveFlight();f.p.copy(g.p);f.q.copy(g.q);f.plane=g.plane;f.size=g.size;standBeside(f,b);removeVehicle(f);save();say('You got out of '+g.name);return}
 const right=new V(1,0,0).applyQuaternion(g.q);f.p.copy(g.p).addScaledVector(right,Math.min(4,g.size*.5)+1.6);f.v.copy(g.v).addScaledVector(right,.7);restat(f);aimView(f);flightReadout(f);save();notify('You left '+g.name+'. Press F near a ship to climb in')
}
function mateAtPad(){
 if(air)return false;const b=bodyState(globeKey(),spaceClock),me=globalAt(pos.x,py-1,pos.z).add(b.p);
 const g=[...ghosts.values()].filter(g=>g.live&&g.kind=='crew'&&g.phase!='Flight'&&isMate(g.pid)&&g.p.distanceTo(me)-g.size<7).sort((a,b)=>a.p.distanceTo(me)-b.p.distanceTo(me))[0];if(!g)return false;
 const add=panel(null,g.name);if(freeSeats(g)<1)add('No free seat. A ship needs one pilot seat or cockpit for each person, and a space capsule has three');
 else add('Get in as a passenger',()=>{closeSmelt();jet=false;
  const e=unpackVehicle({id:Date.now()+'-'+Math.random(),name:'You',kind:'eva',p:g.p.toArray(),v:g.v.toArray(),q:g.q.toArray(),rel:null,body:null,t:spaceClock,parts:[{id:'astronaut',p:[0,0,0],q:[0,0,0,1],c:null,tilt:0}],phase:'Flight',startup:0,orbitTime:0,engineThrottle:0,throttle:0,spin:[0,0,0],target:'Earth',fuel:100,propellant:'suit',power:100,heat:0,ablator:0,chute:null,chuteK:0,origin:g.body,sas:true,camIndex:0,auto:null,warp:0,hold:null});
  fly=e;flightUI.style.display='block';startRide(e,g)});
 add('Check my own craft',()=>{closeSmelt();launchPanel(true)});add('Close',closeSmelt);return true
}

// ---- Sharing fuel, power and things.
const mateNear=(f,g)=>f.dock&&f.dock.key===g.key||gapTo(f,g)<=HOSE&&f.v.distanceTo(g.v)<3;
function mateTransfer(f){
 const g=f.dock?ghostById(f.dock.key):transferPartner(f)?null:[...ghosts.values()].filter(g=>g.live&&!['eva'].includes(g.kind)&&!g.unguided&&isMate(g.pid)).map(g=>ghostAt(g,f.t)).filter(g=>mateNear(f,g)).sort((a,b)=>gapTo(f,a)-gapTo(f,b))[0];if(!g)return false;
 const add=panel(null,'Transfer with '+g.name),name=propOf(f),again=()=>setTimeout(()=>{if(fly===f&&$('smelt').firstChild?.textContent=='Transfer with '+g.name&&smeltOpen())mateTransfer(f)},700);
 const give=(w,cap,n)=>{const q=Math.max(0,Math.min(n,f[w],g[cap]-g[w]));if(q<.05){notify(f[w]<.05?'You have none left':g.name+' is full');return}f[w]-=q;g[w]+=q;const p=Net.players.get(g.pid);p.owed||={};p.owed[w]=(p.owed[w]||0)+q;Net.x('give',{v:g.vid,w,q:+q.toFixed(3),pr:name||'',f:f.id},g.pid);save();mateTransfer(f);notify('Gave '+q.toFixed(1)+' '+(w=='fuel'?name:'power'))};
 const take=(w,cap,n)=>{const q=Math.max(0,Math.min(n,g[w],f[cap]-f[w]));if(q<.05){notify(g[w]<.05?g.name+' has none left':'You are full');return}Net.x('take',{v:g.vid,w,q:+q.toFixed(3),f:f.id},g.pid);again()};
 if(name&&name===propOf(g)){add(name[0].toUpperCase()+name.slice(1)+' · you '+f.fuel.toFixed(1)+'/'+f.tank+' · '+g.name+' '+g.fuel.toFixed(1)+'/'+g.tank);
  add('Give 10 '+name,()=>give('fuel','tank',10));add('Give as much as fits',()=>give('fuel','tank',1e9));add('Take 10 '+name,()=>take('fuel','tank',10));add('Take as much as fits',()=>take('fuel','tank',1e9))}
 else add(name&&propOf(g)?'These ships use different propellants':'Both ships need a tank to move fuel');
 if(f.capacity&&g.capacity){add('Power · you '+Math.round(f.power)+'/'+f.capacity+' · '+g.name+' '+Math.round(g.power)+'/'+g.capacity);add('Give 25 power',()=>give('power','capacity',25));add('Take 25 power',()=>take('power','capacity',25))}
 add('Close',closeSmelt);return true
}
const CAP={fuel:'tank',power:'capacity'};
function meetsMate(p){
 // Handing things over needs you side by side, docked, or in the same ship.
 const m=mates.get(p.id);if(p.ride&&p.ride.startsWith(Net.id+'/')||fly&&fly.ride&&fly.ride.startsWith(p.id+'/')||vehicles.some(f=>f.dock&&f.dock.pid==p.id))return true;
 if(!m||!m.at)return false;const me=fly?fly.p:globalAt(pos.x,py,pos.z).add(bodyState(globeKey(),spaceClock).p);return m.at.distanceTo(me)<20
}
function giftPanel(p){
 if(!Net.players.has(p.id)||!isMate(p.id))return openFriends();const add=panel(null,'Give to '+p.name);if(!meetsMate(p)){add('Go within 20 m of '+p.name+', dock, or share a ship');add('Back',openFriends);return}
 const send=(w,k,n)=>{n=Math.min(n,Math.floor(S[w][k]||0));if(n<1||!meetsMate(p))return giftPanel(p);S[w][k]-=n;Net.x('gift',{w,n:k,q:n},p.id);save();bar();giftPanel(p);mpLine('You gave '+p.name+' '+n+' '+(w=='inv'?LABEL(k):NAME(k)))};let any=0;
 if(!SB)for(const k in S.inv)if(k!='science'&&S.inv[k]>=1){any++;add('Give '+Math.min(25,Math.floor(S.inv[k]))+' '+LABEL(k)+' ('+Math.floor(S.inv[k])+')',()=>send('inv',k,25))}
 for(const k in S.items)if(S.items[k]>=1&&k!='tool'){any++;add('Give '+NAME(k)+' ('+S.items[k]+')',()=>send('items',k,1))}
 if(!any)add('Your bag is empty');add('Back',openFriends)
}
function openFriends(){
 if(mapOpen)toggleMap();const add=panel(null,'Friends'),L=[...Net.players.values()].filter(p=>p.uid||!Net.server||p.id);
 if(Net.lost)add('You are not connected');else if(!L.length)add('Nobody else is here yet. The code is '+Net.code);
 for(const p of L){
  if(isMate(p.id)){add('★ '+p.name+' · on your team');add('Give things to '+p.name,()=>giftPanel(p));add('Stop being a team with '+p.name,()=>{setMate(p,false);mpLine('You and '+p.name+' are no longer a team');openFriends()})}
  else if(p.asked){add(p.name+' wants to team up');add('Accept',()=>{askTeam(p);openFriends()});add('No thanks',()=>{p.asked=false;openFriends()})}
  else{add(p.name+(p.invited?' · waiting for an answer':''));if(!p.invited)add('Ask '+p.name+' to team up',()=>{askTeam(p);openFriends()})}
 }
 add('Teammates can dock (G), share fuel (R), ride in each other’s ships (F), refuel at each other’s launch pads, and give each other things.');add('Close',closeSmelt)
}

// ---- Everything that arrives. Anything malformed is ignored.
function gotX(id,m){
 const p=Net.players.get(id);if(!p)return;const mine=()=>VID.test(m.w)?vehicles.find(f=>f.id===m.w):null;
 if(m.k=='m')gotMotion(p,m);else if(m.k=='c')gotCraft(p,m);else if(m.k=='b')gotBase(p,m);else if(m.k=='l')gotLines(p,m);else if(m.k=='fall')gotFall(m);
 else if(m.k=='a'){if(!Array.isArray(m.s)||m.s.length>120)return;const L=m.s.map(readPart);if(L.some(x=>!x))return;p.air=L.length?L:null;const k=mates.get(id);if(k&&(k.kind==2||k.kind==3))k.kind=-1}
 else if(m.k=='hi'){if(typeof m.uid!='string'||!/^[a-z0-9]{8,40}$/.test(m.uid)||m.uid===S.uid)return;p.uid=m.uid;if(S.team.some(t=>t.uid===p.uid)){Net.x('team',{on:1},id);if(isMate(id))teamed(p)}}
 else if(m.k=='ask'){if(!p.uid||isMate(id))return;if(p.invited){setMate(p,true);return}if(!p.asked){p.asked=true;mpLine(p.name+' wants to team up. Press F2 to answer');beep(620,.2)}}
 else if(m.k=='team'){
  if(m.on){const was=isMate(id);p.says=true;if(p.invited&&p.uid)setMate(p,true);if(!was&&isMate(id))teamed(p)}else{const was=isMate(id);p.says=false;S.team=S.team.filter(t=>t.uid!==p.uid);save();if(was)mpLine(p.name+' left your team')}mpRoster()}
 else if(m.k=='burst')gotBurst(p,m);
 else if(m.k=='st'){if(Array.isArray(m.L)&&m.L.length<=40&&m.L.every(id=>['station core','hab module','solar array','cargo module','tracking module'].includes(id))){p.station=m.L;pickStation()}}
 else if(!isMate(id))return;
 else if(m.k=='hit')gotHit(id,m);
 else if(m.k=='dock'){
  const f=mine(),g=VID.test(m.v)?ghostById(id+'/'+m.v):null,ok=f&&g&&!f.dock&&f.phase=='Flight'&&!['eva','debris'].includes(f.kind)&&Array.isArray(m.rp)&&m.rp.length==3&&m.rp.every(n=>okNum(n,200))&&Array.isArray(m.rq)&&m.rq.length==4&&m.rq.every(n=>okNum(n,1.01))&&Math.hypot(...m.rq)>.5&&gapTo(f,ghostAt(g,spaceClock))<25;
  if(!ok){Net.x('undock',{v:String(m.w).slice(0,40),w:m.v,no:1},id);return}startDock(f,g,true,{rp:vec(m.rp),rq:new T.Quaternion(...m.rq).normalize()});mpLine(p.name+' docked with '+f.name);if(f===fly)notify(p.name+' docked with you. You steer both ships. Press G for options')}
 else if(m.k=='undock'){const f=mine();if(f&&f.dock&&f.dock.key===id+'/'+m.v)undock(f,false,m.no?'The docking did not work. Try again':'Undocked from '+p.name)}
 else if(m.k=='steer'){const f=mine();if(f&&f.dock&&f.dock.lead&&f.dock.key===id+'/'+m.v)swapLead(f,true)}
 else if(m.k=='lead'){const f=mine();if(f&&f.dock&&f.dock.key===id+'/'+m.v&&f.dock.lead!==!!m.to2)swapLead(f,false)}
 else if(m.k=='give'||m.k=='take'||m.k=='back'){
  const f=VID.test(m.v)?vehicles.find(f=>f.id===m.v):null,w=m.w,c=Object.hasOwn(CAP,w)?CAP[w]:null;if(!c||!Number.isFinite(m.q)||m.q<=0||m.q>5000)return;
  if(m.k=='back'){const q=Math.min(m.q,p.owed?.[w]||0);if(f&&q>0){p.owed[w]-=q;f[w]=Math.min(f[c],f[w]+q);save()}return}
  const g=VID.test(m.f)?ghostById(id+'/'+m.f):null,near=f&&g&&(ghostAt(g,spaceClock),f.dock&&f.dock.key===g.key||gapTo(f,g)<HOSE+6);
  if(m.k=='take'){if(!near||w=='fuel'&&propOf(f)!==propOf(g))return;const q=Math.min(m.q,f[w]);if(q<.05)return;f[w]-=q;p.owed||={};p.owed[w]=(p.owed[w]||0)+q;Net.x('give',{v:g.vid,w,q:+q.toFixed(3),pr:propOf(f)||'',f:f.id},id);save();mpLine(p.name+' took '+q.toFixed(1)+' '+(w=='fuel'?propOf(f):'power')+' from '+f.name);return}
  let took=0;if(near&&(w!='fuel'||propOf(f)===m.pr)){took=Math.min(m.q,f[c]-f[w]);f[w]+=took;if(w=='fuel')f.propellant=m.pr;save();if(took>.05)mpLine(took.toFixed(1)+' '+(w=='fuel'?m.pr:'power')+' moved from '+p.name+' to '+f.name)}
  if(m.q-took>.01&&VID.test(m.f))Net.x('back',{v:m.f,w,q:+(m.q-took).toFixed(3)},id)}
 else if(m.k=='gift'){
  if(!Number.isInteger(m.q)||m.q<1||m.q>1000||typeof m.n!='string')return;const res=m.w=='inv'&&Object.hasOwn(S.inv,m.n)&&m.n!='science',item=m.w=='items'&&(Object.hasOwn(PARTS,m.n)||MACH.some(i=>String(i)===m.n));if(!res&&!item)return;
  if(res)S.inv[m.n]+=m.q;else give(m.n,m.q);save();bar();mpLine(p.name+' gave you '+m.q+' '+(res?LABEL(m.n):NAME(m.n)));beep(880,.12)}
}
function dropFriend(pid){const gone=Net.players.get(pid);if(gone)gone.station=null;pickStation();for(const g of [...ghosts.values()])if(g.pid==pid)dropGhost(g.key);dropBase(pid)}
// Labels, map and targets for friends' ships.
hitLink.others=()=>Net.on&&!Net.lost?[...ghosts.values()].filter(g=>g.live&&!(fly&&fly.ride===g.key)).map(g=>ghostAt(g,spaceClock)):[];
hitLink.undock=f=>undock(f,true,'The docking broke apart');
hitLink.tell=(g,i,s,push)=>Net.x('hit',{v:g.vid,i,s:+s.toFixed(1),u:round(push.toArray(),2)},g.pid);
hitLink.burst=(p,v,n,f,z)=>{if(!Net.on||Net.lost)return;const b=bodyState(bodyNameAt(p,spaceClock),spaceClock);Net.x('burst',{b:bodyNo(b.name),T:+spaceClock.toFixed(3),p:round(p.clone().sub(b.p).toArray(),2),u:round(v.clone().sub(b.v).toArray(),2),n,f:+f.toFixed(1),z:+z.toFixed(1)})};
function gotBurst(p,m){
 const nums=(a,k)=>Array.isArray(a)&&a.length==3&&a.every(n=>okNum(n,k));if(!nums(m.p,2e5)||!nums(m.u,2e3)||!Number.isInteger(m.n)||m.n<0||m.n>24||!okNum(m.f,60)||!okNum(m.z,5)||!okNum(m.T,1e12)||Math.abs(spaceClock-m.T)>5)return;
 const now=performance.now();if(now-(p.burstAt||0)<1000){if((p.bursts=(p.bursts||0)+1)>12)return}else{p.burstAt=now;p.bursts=0}
 const b=bodyState(bodyNo.of(m.b),m.T),at=vec(m.p).add(b.p),v=vec(m.u).add(b.v),d=spaceClock-m.T;at.addScaledVector(v,d);blast(at,v,Math.max(.3,Math.abs(m.z)));shatterAt(at,v,m.n);spray(at,v,spaceClock,m.n,Math.abs(m.f))
}
function gotHit(id,m){
 const f=VID.test(m.v)?vehicles.find(f=>f.id===m.v):null;if(!f||f.kind=='eva'||f.young>f.t||!Number.isInteger(m.i)||m.i<0||m.i>=f.set.length||!okNum(m.s,2000)||m.s<2.5||!Array.isArray(m.u)||m.u.length!=3||!m.u.every(n=>okNum(n,2000)))return;
 // Only believed when one of their craft really is close.
 if(![...ghosts.values()].some(g=>g.pid==id&&g.live&&g.p.distanceTo(f.p)<f.size+g.size+30+m.s*.6))return;
 if(!grounded(f)||m.s>4)breakCraft(f,m.i,m.s,vec(m.u))
}
mapFriend=id=>{const g=ghostById(id);return g&&g.phase=='Flight'?ghostAt(g,spaceClock):null};
const friendCraft=()=>[...ghosts.values()].filter(g=>g.live&&g.kind!='eva'&&g.kind!='debris');
function mpLabels(items){for(const g of friendCraft())if(Net.players.get(g.pid)?.active!==g.vid&&!(fly&&fly.ride===g.key))items.push([g.p,'◇ '+g.name,'probe'])}
function mateTarget(f,g){ghostAt(g,f.t);let p=g.p.clone();if(portsOf(f).length){const L=portsOf(g).map(k=>worldPort(g,k).p).sort((a,b)=>a.distanceTo(f.p)-b.distanceTo(f.p));if(L[0])p=L[0]}return {name:g.name,p,v:g.v}}
orbitMaterials.mate=new T.LineBasicMaterial({color:0xff8ad1,transparent:true,opacity:.8});
