// ---- Multiplayer in the world: friends' figures, name tags, chat, and one shared clock.
const MATE_COLORS=[0xe8842c,0x3f8fe0,0x46b35a,0xb565d8,0xd9b52a,0xd8504a,0x2bb3ad,0xe37ab0],mateCss=id=>['#ffb066','#8cc8ff','#90e69d','#dda6ff','#ffe07a','#ff9a94','#7ce8e2','#ffb3d6'][id%8];
const mpBox=document.createElement('div');mpBox.id='mpBox';mpBox.innerHTML='<div id="mpList"></div><div id="mpLog"></div><input id="mpInput" maxlength="200" autocomplete="off" placeholder="Message · Enter sends, Esc closes"><button id="mpTalk">Chat</button>';
const mpTags=document.createElement('div');mpTags.id='mpTags';
if(Net.on){document.body.classList.add('mp');document.body.append(mpBox,mpTags)}
const mates=new Map();let mpSend=0;
function mpRoster(){
 const L=mpBox.querySelector('#mpList');L.textContent='';const row=(text,color)=>{const d=document.createElement('div');if(color){const i=document.createElement('i');i.style.background=color;d.append(i)}d.append(text);L.append(d)};
 if(Net.lost)row('Not connected');else{if(Net.server)row(Net.server);row('Code '+Net.code)}
 row(Net.name+' (you)',mateCss(Net.id));for(const p of [...Net.players.values()].sort((a,b)=>a.id-b.id))row(p.name+(isMate(p.id)?' ★':''),mateCss(p.id));if(!Net.lost&&Net.players.size)row('F2 friends and teams')
}
function mpLine(text,name,id){
 const log=mpBox.querySelector('#mpLog'),d=document.createElement('div');if(name){const b=document.createElement('b');b.textContent=name+': ';b.style.color=mateCss(id);d.append(b)}else d.className='info';
 d.append(text);log.append(d);while(log.children.length>40)log.firstChild.remove();log.scrollTop=1e6;setTimeout(()=>d.classList.add('old'),14000)
}
const mpInput=mpBox.querySelector('#mpInput');
function openChat(){if(Net.chatOpen||paused||open||smeltOpen())return;releaseMouse();Net.chatOpen=true;mpBox.classList.add('talk');mpInput.value='';mpInput.focus();mpBox.querySelector('#mpLog').scrollTop=1e6}
function closeChat(back){if(!Net.chatOpen)return;Net.chatOpen=false;mpBox.classList.remove('talk');mpInput.blur();if(back&&!COARSE&&!mouseFree&&!mapOpen)lockMouse()}
mpInput.onkeydown=e=>{e.stopPropagation();if(e.key=='Enter'&&!e.isComposing){e.preventDefault();const text=Net.cleanText(mpInput.value);if(text){if(Net.lost)mpLine('You are not connected, so nobody can read this');else{Net.send({t:'chat',text,id:Net.id});mpLine(text,Net.name,Net.id)}}closeChat(true)}else if(e.key=='Escape'){e.preventDefault();closeChat(true)}};
mpInput.onkeyup=e=>e.stopPropagation();mpInput.onblur=()=>closeChat(false);
mpBox.querySelector('#mpTalk').onclick=()=>openChat();
// Simple figures: feet at zero, looking along -z.
function mateFigure(color){
 const g=new T.Group(),suit=mat(color),white=mat(0xe9edf2,{flatShading:false}),glass=mat(0x15202e,{metalness:.6,roughness:.2,flatShading:false}),limb=(x,y,len,w)=>{const p=new T.Group();p.position.set(x,y,0);mesh(box(w,len,w),suit,0,-len/2,0,p);mesh(box(w*1.12,.12,w*1.35),dark,0,-len,-.02,p);g.add(p);return p};
 mesh(box(.5,.62,.3),suit,0,1.07,0,g);mesh(box(.4,.5,.2),white,0,1.12,.24,g);mesh(new T.SphereGeometry(.2,16,12),white,0,1.56,0,g);mesh(new T.SphereGeometry(.155,14,10),glass,0,1.57,-.08,g);
 g.userData.limbs=[limb(-.13,.78,.72,.19),limb(.13,.78,.72,.19),limb(.33,1.34,.58,.15),limb(-.33,1.34,.58,.15)];return g
}
function mateModel(kind,color,parts){
 const g=new T.Group();if(parts&&(kind==2||kind==3)){for(const d of parts){const o=buildPart(d);o.position.y-=.65;if(d.id=='rover')o.add(roverDriver(color));g.add(o)}return g}
 const paint=mat(color),white=mat(0xd9dee5);
 if(kind==1){mesh(cyl(.5,.5,3,14),white,0,0,0,g);mesh(new T.ConeGeometry(.5,1,14),paint,0,2,0,g);mesh(cyl(.52,.52,.35,14),paint,0,-.8,0,g);mesh(cyl(.25,.42,.5,12),dark,0,-1.75,0,g);return g}
 if(kind==2){mesh(box(.8,.8,3.6),white,0,.4,0,g);mesh(box(5.2,.12,1),paint,0,.75,-.2,g);mesh(box(1.8,.1,.6),paint,0,.6,1.6,g);mesh(box(.1,.8,.6),paint,0,1.1,1.6,g);mesh(box(.12,1.7,.08),dark,0,.4,-1.95,g);return g}
 const man=mateFigure(color);g.add(man);g.userData.limbs=man.userData.limbs;
 if(kind==3){mesh(box(1.3,.45,3.4),white,0,.1,.2,g);mesh(box(1.34,.12,3.44),paint,0,.32,.2,g);man.position.y=-.35}
 if(kind==4)man.position.y=-.95;
 if(kind==5){man.userData.limbs[2].rotation.x=man.userData.limbs[3].rotation.x=1.05;g.userData.limbs=null;const t=new T.Group();t.position.set(0,1.12,-.52);t.rotation.x=.6;mesh(box(.6,.03,.36),dark,0,0,0,t);mesh(box(.54,.012,.3),new T.MeshBasicMaterial({color:0x7fe0ff}),0,.022,0,t);g.add(t)}return g
}
// Where I am: measured from the centre of the planet or moon I am at, which is the same for everyone.
function mpSelf(){
 const r=(v,n)=>v.toArray().map(x=>+x.toFixed(n));
 if(S.aboard){const a=stationPoint(spaceClock,fly?.inside?fly.inside.p:domeAt(S.station||[]).add(new V(0,0,-.5)));return {b:0,k:5,g:r(a.p,2),f:r(new V(0,0,1),3),v:r(a.v,2)}}
 if(flyingRemote()&&!air){const h=groundMan?groundMan.rotation.y:yaw;return {b:here,k:5,g:r(globalAt(pos.x,Math.max(H(pos.x,pos.z),seaAt(pos.x,pos.z)-1),pos.z),2),f:r(new V(-Math.sin(h),0,-Math.cos(h)).applyQuaternion(frame),3),v:[0,0,0]}}
 if(fly){const b=nearBody(fly),nose=new V(0,0,-1).applyQuaternion(fly.q);return {b:bodyNo(b.name),k:fly.kind=='eva'?4:1,g:r(fly.p.clone().sub(b.p),2),f:r(nose,3),v:r(fly.v.clone().sub(b.v),2)}}
 const h=air?air.heading:yaw,a=air&&!air.boat?air.attitude:0;
 return {b:here,k:air?air.boat?3:2:0,g:r(globalAt(pos.x,py-(air?1.1:1.7),pos.z),2),f:r(new V(-Math.sin(h)*Math.cos(a),Math.sin(a),-Math.cos(h)*Math.cos(a)).applyQuaternion(frame),3),v:[0,crouching?-1:0,0],...(mobs.length?{m:mobPack()}:{})}
}
// Walking friends are drawn a moment late, between two known positions, and carried on a little if the next one is missing. Flying ones are carried along their speed.
function mateNow(p){
 const L=p.snaps,n=L.length;if(!n)return null;const end=L[n-1],flying=end.k==1||end.k==4||end.k==5&&Math.hypot(...end.v)>1,at=Net.now()-p.off-(flying?0:p.shown||.13);
 if(!flying&&at>=end.ts&&n>1){const a=L[n-2],gap=end.ts-a.ts,s=Math.min(.2,at-end.ts);if(a.b==end.b&&a.k==end.k&&gap>.01&&gap<.3&&vec(a.g).distanceTo(vec(end.g))<60*gap)return {b:end.b,k:end.k,g:vec(end.g).addScaledVector(vec(end.g).sub(vec(a.g)),s/gap),f:vec(end.f).normalize()}}
 if(flying||at>=end.ts||n<2){const s=flying?Math.max(0,Math.min(1.5,at-end.ts)):0;return {b:end.b,k:end.k,g:vec(end.g).addScaledVector(vec(end.v),s),f:vec(end.f).normalize()}}
 let i=n-2;while(i>0&&L[i].ts>at)i--;const a=L[i],c=L[i+1],k=Math.max(0,Math.min(1,(at-a.ts)/Math.max(.001,c.ts-a.ts)));
 if(a.b!=c.b||a.k!=c.k||vec(a.g).distanceTo(vec(c.g))>60)return {b:c.b,k:c.k,g:vec(c.g),f:vec(c.f).normalize()};
 return {b:c.b,k:c.k,g:vec(a.g).lerp(vec(c.g),k),f:vec(a.f).lerp(vec(c.f),k).normalize()}
}
function removeMate(id){const m=mates.get(id);if(m){if(m.model)sc.remove(m.model);m.tag.remove();mates.delete(id)}}
function mpFrame(dt){
 if(!Net.lost&&(mpSend+=dt)>1/15){mpSend=0;Net.send({t:'p',ts:+Net.now().toFixed(3),id:Net.id,...mpSelf()})}
 mpGhosts(dt);mpShare(dt);
 const eye=toInertial(cam.position);
 for(const p of Net.players.values()){
  let m=mates.get(p.id);if(!m){m={tag:document.createElement('small'),kind:-1,walk:0};m.tag.style.color=mateCss(p.id);mpTags.append(m.tag);mates.set(p.id,m)}
  p.shown=p.shown||p.lag||.13;p.shown+=Math.max(-dt*.05,Math.min(dt*.25,(p.lag||.13)-p.shown));
  const s=mateNow(p),low=p.snaps.length&&p.snaps[p.snaps.length-1].k==0&&p.snaps[p.snaps.length-1].v[1]<-.5?1:0;m.low=(m.low||0)+(low-(m.low||0))*Math.min(1,dt*10);if(!s){m.tag.style.display='none';continue}
  if(m.kind!=s.k){if(m.model)sc.remove(m.model);m.model=mateModel(s.k,MATE_COLORS[p.id%8],p.air);m.kind=s.k;m.last=null;sc.add(m.model)}
  const real=s.k==1||s.k==4?ghostById(p.ride||p.id+'/'+p.active):null,b=bodyState(real?real.body:bodyNo.of(s.b),spaceClock),world=m.at=real?real.p.clone():s.g.clone().add(b.p),up=world.clone().sub(b.p).normalize(),at=toScene(world),u=up.clone().applyQuaternion(frameInv),f=s.f.clone().applyQuaternion(frameInv);
  m.model.position.copy(at);m.model.visible=!real&&!p.ride&&at.distanceTo(cam.position)<6000;
  if(s.k==1)m.model.quaternion.setFromUnitVectors(new V(0,1,0),f);
  else{if(s.k!=2)f.addScaledVector(u,-f.dot(u));if(f.lengthSq()<1e-4)f.set(1,0,0).addScaledVector(u,-u.x);const z=f.normalize().negate(),x=u.clone().cross(z).normalize(),y=z.clone().cross(x);m.model.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))}
  // Legs and arms swing with the distance walked.
  const speed=m.last?Math.min(12,m.last.distanceTo(s.g)/Math.max(.001,dt)):0;m.last=s.g.clone();m.pace=(m.pace||0)+(speed-(m.pace||0))*Math.min(1,dt*8);m.walk+=dt*(3+m.pace*1.1);
  if(m.model.userData.limbs){const w=s.k==0?Math.sin(m.walk)*Math.min(.75,m.pace*.12):0;m.model.userData.limbs.forEach((l,i)=>l.rotation.x=(s.k==3&&i<2?1.45:i%2?-w:w)+(s.k==0&&i<2?(i?-.98:.98)*m.low:0));if(s.k==0)m.model.children[0].position.y=-.32*m.low}
  // Name tag. Past the horizon it points the way.
  const from=globalAt(pos.x,py,pos.z),d=eye.distanceTo(world);let spot_=world.clone().addScaledVector(up,s.k==1?3.2:2.15),far=d;
  if(hiddenByPlanet(eye,world.clone().addScaledVector(up,3),spaceClock)){
   if(!fly&&b.name==globeKey()){const here=from.clone().normalize();spot_=from.clone().addScaledVector(up.clone().addScaledVector(here,-up.dot(here)).normalize(),240).addScaledVector(here,3).add(b.p);far=up.angleTo(here)*b.r}else{m.tag.style.display='none';continue}
  }
  const v=toScene(spot_).project(cam);if(mapOpen||open||smeltOpen()||fly&&fly.ride&&fly.ride.startsWith(p.id+'/')||v.z>1||v.z<-1||Math.abs(v.x)>.98||Math.abs(v.y)>.98){m.tag.style.display='none';continue}
  m.tag.style.display='';m.tag.style.transform=`translate(${(v.x+1)*innerWidth/2}px,${(1-v.y)*innerHeight/2}px) translate(-50%,-100%)`;
  const text=p.name+(far>12?' · '+kmText(far):'')+(['','',' · plane',p.air?.[0]?.id=='rover'?' · rover':' · boat','',' · flying a probe'][s.k]||(p.ride?' · passenger':s.k==1?' · in a ship':''));if(m.tag.textContent!==text)m.tag.textContent=text
 }
}
// Moves this world's time without changing any orbit or landing place.
function shiftClock(d){
 for(const v of vehicles){if(v.phase=='Flight'){const n=bodyNameAt(v.p,v.t),a=bodyState(n,v.t),b=bodyState(n,v.t+d);v.p.add(b.p).sub(a.p);v.v.add(b.v).sub(a.v)}v.t+=d}
 spaceClock+=d;S.spaceTime=spaceClock
}
function mpClock(dt){
 groundWarp=0;if(mapOpen)mapRun=true;if(fly)fly.warp=0;
 const d=Net.time()-spaceClock;if(Math.abs(d)>2)shiftClock(d-dt);
 const s=Net.sun()-solarTime;solarTime+=Math.abs(s)>1.5?s:s*Math.min(1,dt*.7)
}
// How far to run the world this frame, so everyone stays on the shared clock without any orbit being nudged.
function mpStep(){return Math.max(.0005,Math.min(.5,Net.time()-spaceClock))}
if(Net.on){
 if(Net.host){Net.clock=spaceClock;Net.solar=solarTime;Net.t0=Net.now();if(Net.solo&&!Solo.id)S.wid=Net.wid}
 else{
  shiftClock(Net.time()-spaceClock);solarTime=Net.sun();
  // A brand new friend starts next to the host. Anyone who has been here before carries on where they were.
  const s=Net.spawn,fresh=!S.placed.length&&!vehicles.length&&!S.frames&&!moon,ok=s&&Array.isArray(s.q)&&s.q.length==4&&s.q.every(Number.isFinite)&&Math.hypot(...s.q)>.5&&Number.isFinite(s.x)&&Number.isFinite(s.z)&&Math.hypot(s.x,s.z)<140;
  if(fresh&&ok){reframe('Earth',new T.Quaternion().fromArray(s.q));pos.set(s.x+2.5,0,s.z+2.5);py=Math.max(H(pos.x,pos.z),seaAt(pos.x,pos.z))+1.7;yaw=Math.PI/4}
 }
 Net.game={
  spawn:()=>fly||moon?null:{q:frame.toArray(),x:pos.x,z:pos.z},
  x:gotX,
  save:()=>save(),
  note:text=>mpLine(text),
  joined(p){sendAll(p.id);mpRoster();mpLine(p.name+' joined');beep(620,.2)},
  left(p){removeMate(p.id);dropFriend(p.id);mpRoster();mpLine(p.name+' left')},
  chat(id,name,text){mpLine(text,name,id);beep(880,.08)},
  alone(){for(const id of [...mates.keys()]){removeMate(id);dropFriend(id)}for(const g of [...ghosts.values()])dropGhost(g.key);mpRoster();mpLine(Net.moved?'You joined from another window or device, so this one stopped and no longer saves':(Net.server?'The server closed the connection':'The host left')+'. You can keep playing alone, or quit to the main menu to join again'+(Net.slot?'. Join from this browser and what you do now comes along':''))}
 };
 sendAll();for(const [id,m] of Net.early.splice(0))Net.gotX(id,m);
 mpRoster();mpLine(Net.host?'Friends can join with the code '+Net.code:'You joined '+(Net.server||Net.players.get(0)?.name||'the game'));mpLine('Press . (full stop) to chat');if(Net.slot)mpLine(Net.first?'You start fresh here, and this server keeps your progress. For playing on another device, get your player key from the Esc menu':'Your progress on this server is loaded')
}
