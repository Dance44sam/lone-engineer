// ---- Monsters. Off unless you switch them on. At night, creatures of living rock dig themselves out of the ground and go for you and for what you have built.
const MOBS=[{hp:12,speed:2.5,hit:5,hurt:8,size:.85,reach:1.25},{hp:60,speed:1.45,hit:18,hurt:24,size:1.9,reach:2}],MOB_LIGHTS=['1','lamp','light','ceiling light'],TOWER_REACH=22,MEND_REACH=14;
let mobNo=0,mobs=[],mobNew=6,mobHp=100,mobCalm=0,mobQ=null,nightOn=null,mobKit=null,mobAt=0;const harm=new Map(),arcs=[];
if(Solo.monsters!=null){S.monsters=Solo.monsters?1:0;Solo.monsters=null}
const toughOf=id=>padBlock(id)?90:SHIP.includes(id)?25:id=='shock tower'?60:35,harmable=o=>!RUNWAY.includes(o.userData.id)&&o.userData.id!='10';
// Health sits first in the row of materials, where it covers nothing on a computer or a phone, and only shows while you are hurt.
const healthChip=()=>{if(!S.monsters||mobHp>=99.5||fly)return '';const h=Math.max(1,Math.round(mobHp));return '<span role="meter" aria-label="Health" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+h+'" style="color:#fff;background:linear-gradient(90deg,#b8352a '+h+'%,rgba(9,17,30,.8) '+h+'%)'+(h<35?';box-shadow:0 0 0 2px #ff8a7a':'')+'">Health <b>'+h+'</b></span> '};
const hudOuch=document.createElement('div');hudOuch.style.cssText='position:fixed;inset:0;pointer-events:none;opacity:0;z-index:4;box-shadow:inset 0 0 120px 30px #b01010';document.body.append(hudOuch);
// Two kinds of body. Everything is drawn in a few calls, and the legs move in the graphics card.
function mobTools(){
 if(mobKit)return mobKit;const joint=(a,b,w)=>{const d=b.clone().sub(a),l=d.length();return cyl(w*.55,w,l,5).translate(0,l/2,0).applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),d.normalize()))).translate(a.x,a.y,a.z)};
 const make=(legs,thick,plates,big)=>{
  const P=[],N=[],C=[],G_=[],add=(geo,col,ph)=>{const f=fuse([[geo,col,0,0,0]]);for(const [L,k] of [[P,'position'],[N,'normal'],[C,'color']])for(const v of f.attributes[k].array)L.push(v);for(let i=0;i<f.attributes.position.count;i++){G_.push(ph<0?0:ph,ph<0?0:1)}};
  add(lumpy(ico(.5,1),.16).scale(.95,.62,1.15).translate(0,.62,0),0x8f8794,-1);add(lumpy(ico(.3,1),.2).scale(1,.8,1).translate(0,.62,.56),0x7d7683,-1);
  for(let i=0;i<plates;i++){const t=i/(plates-1);add(new T.ConeGeometry(.15-.05*Math.abs(t-.4),big?.42:.3,4).rotateX(-.5).translate((i%2?1:-1)*.1,.98-.14*Math.abs(t-.4),.36-t*.85),i%2?0xb5adb9:0x9d95a2,-1)}
  for(const s of [-1,1]){for(let i=0;i<legs;i++){const z=(i/(legs-1)-.5)*.85,hip=new V(s*.36,.6,z),knee=new V(s*(.72+.05*i),big?.8:.92,z*1.35),foot=new V(s*(big?.72:1.02),0,z*1.6),ph=1+i*Math.PI+(s>0?Math.PI:0);add(joint(hip,knee,thick),0x736c7a,ph);add(joint(knee,foot,thick*.85),0x5c5663,ph)}add(new T.ConeGeometry(.055,.3,5).rotateX(1.9).translate(s*.12,.46,.84),0xc9bfa8,-1)}
  const g=new T.BufferGeometry();for(const [k,L,n] of [['position',P,3],['normal',N,3],['color',C,3],['leg',G_,2]])g.setAttribute(k,new T.Float32BufferAttribute(L,n));
  const e=[];for(const [x,y,z,r] of [[.13,.7,.82,.05],[-.13,.7,.82,.05],[.22,.8,.68,.032],[-.22,.8,.68,.032]])e.push([ico(r,1),0xffffff,x,y,z]);return [g,fuse(e)]},m=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,flatShading:true}),eye=new T.MeshBasicMaterial({color:0xff7a22});
 m.onBeforeCompile=sh=>{sh.vertexShader='attribute vec2 leg;attribute float walk;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nif(leg.y>0.){float w=walk+leg.x,k=1.-smoothstep(.0,.9,position.y);transformed.z+=k*.17*cos(w);transformed.y+=(.35+.65*k)*.15*max(0.,-sin(w));}else transformed.y+=.03*sin(walk*2.);')};
 mobKit=[make(3,.085,5,false),make(2,.17,7,true)].map(([g,e])=>{g.setAttribute('walk',new T.InstancedBufferAttribute(new Float32Array(48),1));return [[g,m],[e,eye]].map(([q,mat_],i)=>{const o=new T.InstancedMesh(q,mat_,48);o.frustumCulled=false;o.castShadow=!i;if(!i)o.setColorAt(0,new T.Color(1,1,1));o.count=0;o.visible=false;sc.add(o);return o})});
 mobKit.arc=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(8*12*6),3)),new T.LineBasicMaterial({color:0x9fe6ff,transparent:true,blending:T.AdditiveBlending}));mobKit.arc.frustumCulled=false;sc.add(mobKit.arc);return mobKit
}
const dustAt=(x,y,z,n,s=1)=>{for(let i=0;i<n;i++)puff(toInertial(new V(x+rnd(-.5,.5)*s,y+rnd(.1,.6)*s,z+rnd(-.5,.5)*s)),new V(rnd(-1,1),rnd(.6,1.8),rnd(-1,1)).applyQuaternion(frame).add(bodyState(globeKey(),spaceClock).v),.5*s,1.4*s,rnd(.6,1.1),0x7d6f5c,false,.5)};
const onFoot=()=>!fly&&!air&&!wreckCam&&!mapOpen,darkNow=()=>(updateSky.up??1)<-.1;
function addMob(kind,x,z,quiet){const b=MOBS[kind],m={id:++mobNo,kind,x,z,y:H(x,z),hp:b.hp*(1+Math.min(1,(S.nights||0)*.05)),yaw:Math.random()*6.28,walk:Math.random()*6,cool:1,think:0,up:0,red:0,stuck:0,g:globalAt(x,0,z)};mobs.push(m);if(!quiet)dustAt(x,m.y,z,5,b.size*1.4);return m}
function mobSpawn(){
 const nights=S.nights||1,cap=Math.min(1+nights,10);if(mobs.length>=cap)return;mobNew=Math.max(5,rnd(11,19)-nights*.7);
 for(let i=0;i<8;i++){const a=Math.random()*TAU,d=rnd(34,52),x=pos.x+Math.cos(a)*d,z=pos.z+Math.sin(a)*d;if(H(x,z)<seaAt(x,z)+.3)continue;
  if(objs.some(o=>{const q=Math.hypot(o.position.x-x,o.position.z-z);return q<4||q<14&&MOB_LIGHTS.includes(o.userData.id)||q<TOWER_REACH&&o.userData.id=='shock tower'&&powerAt(o)>.2}))continue;
  return addMob(nights>=3&&!mobs.some(m=>m.kind)&&Math.random()<Math.min(.5,.12+nights*.04)?1:0,x,z)}
}
// What was in a broken part falls into your bag. The part itself is lost.
function harmPart(o,n){
 const h=(harm.get(o)||0)+n,p=o.position;puff(toInertial(new V(p.x,p.y+.8,p.z)),new V(rnd(-1,1),1,rnd(-1,1)).applyQuaternion(frame).add(bodyState(globeKey(),spaceClock).v),.35,1,.6,0x9a8f80,false,.5);const far=cam.position.distanceTo(p);if(opts.sound&&far<60){const v=.2/(1+far*.12);burst(.09,v,900,200);tone(95,.14,'sine',v,45)}
 if(h<toughOf(o.userData.id)){harm.set(o,h);return}harm.delete(o);const name=NAME(o.userData.id);dustAt(p.x,p.y+.5,p.z,6,1.4);pullPart(o,o.userData.id);say(name+' was destroyed');save();bar()
}
function hurtMe(n){
 mobHp-=n;mobCalm=6;shakeK=Math.max(shakeK,.45);hudOuch.style.opacity=.9;if(opts.sound){tone(150,.2,'square',.05,70);burst(.12,.16,700,150)}if(mobHp>0)return;
 // Knocked out: you wake up at home, and nothing is lost for good but some loose materials.
 let hx=0,hz=0,best=1e9;for(const o of objs)if(o.userData.id=='1'){const d=Math.hypot(o.position.x-pos.x,o.position.z-pos.z);if(d<best){best=d;hx=o.position.x;hz=o.position.z}}
 let x=hx,z=hz;find:for(let d=best<1e9?2.5:0;d<60;d+=3)for(let a=0;a<8;a++){const X=hx+Math.cos(a*.785)*d,Z=hz+Math.sin(a*.785)*d;if(H(X,Z)>=seaAt(X,Z)&&!objs.some(o=>!RUNWAY.includes(o.userData.id)&&Math.hypot(o.position.x-X,o.position.z-Z)<2)){x=X;z=Z;break find}}
 if(!SB)for(const k of ['wood','stone','hematite','malachite'])S.inv[k]=Math.floor((S.inv[k]||0)*.9);closeSmelt();jet=false;pos.set(x,0,z);py=Math.max(surfaceY(x,z),seaAt(x,z))+1.7;vy=0;mobs=mobs.filter(m=>Math.hypot(m.x-x,m.z-z)>35);mobNew=25;mobHp=60;save();say('You were knocked out and woke up '+(best<1e9?'by your campfire':'where you started')+(SB?'':'. You lost some of the wood, stone and ore you carried'))
}
function hitMob(m,n,x,z){
 const b=MOBS[m.kind];m.hp-=n;m.red=1;if(x!=null&&!m.kind){const l=Math.hypot(m.x-x,m.z-z)||1,X=m.x+(m.x-x)/l*.5,Z=m.z+(m.z-z)/l*.5;if(H(X,Z)>seaAt(X,Z)){m.x=X;m.z=Z}}
 if(m.hp>0)return;mobs.splice(mobs.indexOf(m),1);dustAt(m.x,m.y+.3,m.z,8,b.size*1.3);if(opts.sound&&cam.position.distanceTo(new V(m.x,m.y,m.z))<60){burst(.3,.2,1500,180);thud(.2,80)}S.inv.stone+=m.kind?12:3;if(m.kind)S.inv.goldore+=2;S.felled=(S.felled||0)+1
}
// The tool works as a weapon too, and a better tool hits harder.
function toolHit(){
 if(!mobs.length)return false;const d=cam.getWorldDirection(new V());let best=null,near=9;for(const m of mobs){const b=MOBS[m.kind],p=new V(m.x,m.y+.6*b.size,m.z).sub(cam.position),t=p.dot(d);if(t<-.3||t>2.6+b.size||t>near)continue;if(p.addScaledVector(d,-t).length()<.75*b.size+.15){best=m;near=t}}
 if(!best)return false;swing=.3;play('stone');hitMob(best,has(7)?4:has(2)?3:has(0)?2:1.4,pos.x,pos.z);return true
}
function mobThink(m){
 const b=MOBS[m.kind],me=Math.hypot(pos.x-m.x,pos.z-m.z),hidden=caveN&&py<H(pos.x,pos.z)-3;m.think=rnd(.6,1.1);m.goal=me<32&&!hidden?'me':null;let s=m.goal?me:1e9;m.near=[];
 for(const o of objs){const q=Math.hypot(o.position.x-m.x,o.position.z-m.z);if(q>46||!harmable(o)||Math.abs(o.position.y-m.y)>4)continue;if(q<8)m.near.push(o);const id=o.userData.id,w=q+(padBlock(id)?14:SHIP.includes(id)?7:id=='shock tower'?-3:2);if(w<s){s=w;m.goal=o}}
}
function mobMove(m,dt){
 const b=MOBS[m.kind];m.up=Math.min(1,m.up+dt*.8);m.red=Math.max(0,m.red-dt*4);m.cool-=dt;if(m.up<1)return;if((m.think-=dt)<=0||m.goal&&m.goal!='me'&&!m.goal.parent)mobThink(m);
 const me=m.goal=='me',tx=me||!m.goal?pos.x:m.goal.position.x,tz=me||!m.goal?pos.z:m.goal.position.z,dx=tx-m.x,dz=tz-m.z,l=Math.hypot(dx,dz)||1,want=Math.atan2(dx,dz);m.yaw+=Math.atan2(Math.sin(want-m.yaw),Math.cos(want-m.yaw))*Math.min(1,dt*5);
 const ux=dx/l,uz=dz/l;let block=null,bd=1.15+b.reach*.45;for(const o of m.near||[]){if(!o.parent)continue;const ox=o.position.x-m.x,oz=o.position.z-m.z,q=Math.hypot(ox,oz);if(q<bd&&(ox*ux+oz*uz>q*.2||q<.5)){block=o;bd=q}}
 const touch=me&&l<b.reach+.7&&Math.abs(py-1.7-m.y)<2;
 if(touch||block){m.stuck=0;if(m.cool<=0){m.cool=1.15;m.walk+=1;touch?hurtMe(b.hurt):harmPart(block,b.hit)}return}
 let vx=ux,vz=uz;for(const q of mobs)if(q!=m){const ex=m.x-q.x,ez=m.z-q.z,e=Math.hypot(ex,ez);if(e<b.size*1.7&&e>.01){vx+=ex/e*.8;vz+=ez/e*.8}}
 const s=b.speed*dt*(me&&l>12?1.35:1),x=m.x+vx*s,z=m.z+vz*s;if(H(x,z)<seaAt(x,z)+.1||me&&l<b.reach+.5){m.stuck+=dt;return}m.stuck=0;m.x=x;m.z=z;m.walk+=s*(m.kind?2.6:5)
}
function towers(dt){
 for(const o of objs){const id=o.userData.id;if(id!='shock tower'&&id!='repair post')continue;const k=powerAt(o);if(k<.2)continue;
  if(id=='repair post'){for(const [q,h] of harm)if(q.position.distanceTo(o.position)<MEND_REACH)h-4*k*dt<=0?harm.delete(q):harm.set(q,h-4*k*dt);continue}
  if((o.userData.load=(o.userData.load||0)-dt*k)>0)continue;let best=null,d0=TOWER_REACH;for(const m of mobs){const d=Math.hypot(m.x-o.position.x,m.z-o.position.z);if(d<d0&&m.up>.5){d0=d;best=m}}if(!best)continue;
  o.userData.load=.8;const top=new V(0,2.75,0).applyQuaternion(o.quaternion).add(o.position);arcs.push({a:top,b:new V(best.x,best.y+.5*MOBS[best.kind].size,best.z),t:.16});if(arcs.length>8)arcs.shift();const far=cam.position.distanceTo(top);if(opts.sound&&far<70)burst(.12,.16/(1+far*.06),5200,1400,'highpass',.7);hitMob(best,3.5)}
}
function monsterStep(dt){
 dt=Math.min(dt,.1);const on=!!S.monsters&&!moon&&onFoot();hudOuch.style.opacity=Math.max(0,(+hudOuch.style.opacity||0)-dt*2.2);
 if(harm.size)for(const [o,h] of harm)if(!o.parent)harm.delete(o);else if(!darkNow())h-dt*.4<=0?harm.delete(o):harm.set(o,h-dt*.4);
 if(!S.monsters||moon||fly||air){mobs.length=0;nightOn=null;if(!S.monsters)mobHp=100}
 if(on){
  const dark=darkNow();if(dark!==nightOn){if(dark&&nightOn===false){S.nights=(S.nights||0)+1;mobNew=8;say(S.nights<2?'Night falls, and something moves under the ground. Stay near your base':'Night '+S.nights+'. They are coming')}else if(!dark&&nightOn){for(const m of mobs)dustAt(m.x,m.y,m.z,4);if(mobs.length)say('The sun is up, and the monsters went back into the ground');mobs.length=0}nightOn=dark}
  // The ground under us can be laid out anew, so everybody is put back where they were.
  if(mobQ&&!mobQ.equals(frame))for(const m of mobs){const p=localAt(m.g);m.x=p.x;m.z=p.z}(mobQ||=new T.Quaternion()).copy(frame);
  if(dark&&(mobNew-=dt)<=0){mobNew=3;mobSpawn()}
  for(const m of [...mobs]){mobMove(m,dt);m.y=H(m.x,m.z);m.g=globalAt(m.x,0,m.z)}mobs=mobs.filter(m=>m.stuck<14&&Math.hypot(m.x-pos.x,m.z-pos.z)<95);
  if((mobCalm-=dt)<0)mobHp=Math.min(100,mobHp+dt*4);
  if(mobs.length&&(mobAt-=dt)<0){mobAt=rnd(2.5,6);const m=mobs[Math.random()*mobs.length|0],d=Math.hypot(m.x-pos.x,m.z-pos.z),v=.09/(1+d*.07);if(opts.sound&&d<45){tone(rnd(62,90)*(m.kind?.6:1),.55,'sawtooth',v,rnd(38,50));burst(.4,v,420,160,'bandpass',2)}}
 }
 if(objs.some(o=>o.userData.id=='shock tower'||o.userData.id=='repair post'))towers(dt);
 drawMobs(dt)
}
const mobM=new T.Matrix4(),mobR=new T.Quaternion(),mobC=new T.Color(),Y_=new V(0,1,0);
function drawMobs(dt){
 const all=typeof friendMobs=='function'?[...mobs,...friendMobs(dt)]:mobs;if(!all.length&&!arcs.length&&!mobKit)return;const K=mobTools(),n=[0,0];
 for(const m of all){const [o,e]=K[m.kind],i=n[m.kind];if(i>=48)continue;n[m.kind]++;const b=MOBS[m.kind],s=b.size*(1+.12*Math.max(0,m.cool-.85)/.3);mobM.compose(new V(m.x,m.y-(1-m.up)*1.25*b.size,m.z),mobR.setFromAxisAngle(Y_,m.yaw),new V(s,s,s));o.setMatrixAt(i,mobM);e.setMatrixAt(i,mobM);o.setColorAt(i,mobC.setRGB(1+m.red*2,1-m.red*.6,1-m.red*.6));o.geometry.attributes.walk.array[i]=m.walk}
 K.forEach(([o,e],k)=>{o.count=e.count=n[k];o.visible=e.visible=n[k]>0;if(n[k]){o.instanceMatrix.needsUpdate=e.instanceMatrix.needsUpdate=o.instanceColor.needsUpdate=o.geometry.attributes.walk.needsUpdate=true}});
 const P=K.arc.geometry.attributes.position;let j=0;for(let i=arcs.length-1;i>=0;i--){const a=arcs[i];if((a.t-=dt)<0){arcs.splice(i,1);continue}let p=a.a.clone();for(let k=1;k<=12;k++){const q=a.a.clone().lerp(a.b,k/12);if(k<12)q.add(new V(rnd(-.35,.35),rnd(-.35,.35),rnd(-.35,.35)));P.setXYZ(j++,p.x,p.y,p.z);P.setXYZ(j++,q.x,q.y,q.z);p=q}}
 K.arc.visible=j>0;K.arc.geometry.setDrawRange(0,j);if(j)P.needsUpdate=true
}
const harmText=o=>harm.has(o)?' · '+Math.max(1,Math.round(100-harm.get(o)/toughOf(o.userData.id)*100))+'% intact':'';
// Friends see each other's monsters. Everyone's own monsters only go for that player and their things.
const mobPack=()=>mobs.slice(0,12).flatMap(m=>[m.id,m.kind,...globalAt(m.x,m.y-(1-m.up)*1.25*MOBS[m.kind].size,m.z).toArray().map(v=>+v.toFixed(1))]);
function friendMobs(dt){
 const all=[];if(!Net_on()||fly)return all;
 for(const p of Net.players.values()){
  const end=p.snaps?.[p.snaps.length-1],M=end&&end.b==here&&end.m||[],K=p.mobs||=new Map(),seen=new Set();
  for(let i=0;i+4<M.length;i+=5){const q=localAt(new V(M[i+2],M[i+3],M[i+4]));if(Math.hypot(q.x-pos.x,q.z-pos.z)>250)continue;seen.add(M[i]);let m=K.get(M[i]);if(!m||Math.hypot(q.x-m.x,q.z-m.z)>12)K.set(M[i],m={x:q.x,y:q.y,z:q.z,yaw:0,walk:0,up:1,red:0,cool:0});m.kind=M[i+1];
   const dx=q.x-m.x,dz=q.z-m.z,l=Math.hypot(dx,dz),k=1-Math.exp(-dt*9);if(l>.12){const w=Math.atan2(dx,dz);m.yaw+=Math.atan2(Math.sin(w-m.yaw),Math.cos(w-m.yaw))*Math.min(1,dt*6)}m.x+=dx*k;m.z+=dz*k;m.y+=(q.y-m.y)*k;m.walk+=l*k*(m.kind?2.6:5);all.push(m)}
  for(const id of K.keys())if(!seen.has(id))K.delete(id)
 }return all
}
