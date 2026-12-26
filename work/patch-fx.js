const fs=require('fs'),p=__dirname+'/base.html';let s=fs.readFileSync(p,'utf8');
const r=(a,b,n=1)=>{const c=s.split(a).length-1;if(c!==n)throw Error(c+' matches: '+a.slice(0,90));s=s.split(a).join(b)};
// ---- Plasma: one sheath around every part that meets the air
r("}`}));plasma.visible=false;plasma.frustumCulled=false;plasma.renderOrder=3;spaceRoot.add(plasma);",`}\`}));plasma.visible=false;plasma.frustumCulled=false;plasma.renderOrder=3;spaceRoot.add(plasma);
// Every part that meets the air gets its own sheath. Parts behind others stay clear.
const SHEATHS=[8,18,30][G.view],sheath=(()=>{const g=new T.SphereGeometry(1,FINE?20:12,FINE?14:9),m=plasma.material.clone();m.uniforms.time=U.time;g.setAttribute('e',new T.InstancedBufferAttribute(new Float32Array(SHEATHS),1));
 m.vertexShader='#include <common>\\n#include <logdepthbuf_pars_vertex>\\nattribute float e;varying float ee;varying vec3 q,n,w;void main(){ee=e;q=position;vec4 m=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalize(normalMatrix*mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));w=normalize(-m.xyz);gl_Position=projectionMatrix*m;\\n#include <logdepthbuf_vertex>\\n}';
 m.fragmentShader=m.fragmentShader.replace('uniform float k,time;','uniform float k,time;varying float ee;').replace('float i=k*(','float i=k*ee*(');
 const o=new T.InstancedMesh(g,m,SHEATHS);o.visible=false;o.frustumCulled=false;o.renderOrder=3;o.castShadow=false;spaceRoot.add(o);return o})();
// How much of each part the air reaches: 1 in front, near 0 right behind another part.
function windOn(f,d){
 const c=f.set.map(o=>new V(0,partH(o.userData.id)/2,0).applyQuaternion(o.quaternion).add(o.position)),h=f.set.map(o=>partHalf(o.userData.id)),q=new V();
 return c.map((a,i)=>{let open=1;for(let j=0;j<c.length;j++){if(j==i)continue;q.copy(c[j]).sub(a);const ahead=q.dot(d);if(ahead<.2)continue;const side=q.addScaledVector(d,-ahead).length(),cover=1-smooth(h[j]*.55,h[j]+h[i]*.9+ahead*.06,side);open=Math.min(open,1-cover*(h[j]<h[i]*.7?.5:.97))}return open})
}
const shM=new T.Matrix4(),shP=new V(),shS=new V(),shQ=new T.Quaternion();
function wrapPlasma(f,rel,k){
 const mq=modelQ(f),d=rel.clone().applyQuaternion(mq.clone().invert());if(!f.wind||f.wind.n!=f.set.length||f.wind.d.angleTo(d)>.05){const old=f.wind&&f.wind.n==f.set.length?f.wind.k:null;f.wind={n:f.set.length,d,goal:windOn(f,d),k:null};f.wind.k=old||f.wind.goal.slice()}
 const W=f.wind;W.k.forEach((v,i)=>W.k[i]+=(W.goal[i]-v)*.15);const L=W.k.map((e,i)=>[e,i]).filter(a=>a[0]>.06).sort((a,b)=>b[0]-a[0]).slice(0,SHEATHS),dim=1/Math.sqrt(Math.max(1,L.length*.45));
 shQ.setFromUnitVectors(new V(0,0,-1),rel);
 L.forEach(([e,i],n)=>{const o=f.set[i],id=o.userData.id,h=partH(id),w=partHalf(id),y=Math.abs(new V(0,1,0).applyQuaternion(o.quaternion).dot(d)),wide=w*1.12+(1-y)*Math.max(0,h/2-w)*.7+.05,len=(wide*1.9+y*h*.5)*(.75+.8*Math.min(1,k));
  shP.set(0,h/2,0).applyQuaternion(o.quaternion).add(o.position).applyQuaternion(mq).add(f.p).addScaledVector(rel,-len+wide*.55+y*h/2);sheath.setMatrixAt(n,shM.compose(shP,shQ,shS.set(wide,wide,len)));sheath.geometry.attributes.e.array[n]=e*dim});
 sheath.count=L.length;sheath.instanceMatrix.needsUpdate=true;sheath.geometry.attributes.e.needsUpdate=true
}`);
r(" if(plasma.visible){const rel="," sheath.visible=plasma.visible;if(plasma.visible){const rel=");
r("plasma.material.uniforms.k.value=k*(viewOf(f).scope?1:.32);","plasma.material.uniforms.k.value=k*(viewOf(f).scope?.42:.16);sheath.material.uniforms.k.value=k*(viewOf(f).scope?1.5:.5);wrapPlasma(f,rel,k);");
// ---- Burn marks
r("// Hot parts glow.",`// Soot stays on parts that got hot, and on the ground under engines and explosions.
const sootTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='rgba(0,0,0,.42)';x.fillRect(0,0,128,128);for(let i=0;i<170;i++){const a=(i*47.3)%128,b=(i*i*3.7+i*29)%128,q=4+(i*13)%17,dark=i%3;const g=x.createRadialGradient(a,b,0,a,b,q);g.addColorStop(0,dark?'rgba(0,0,0,.4)':'rgba(60,40,28,.35)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;for(const u of [-128,0,128])for(const v of [-128,0,128]){x.setTransform(1,0,0,1,u,v);x.fillRect(a-q,b-q,q*2,q*2)}x.setTransform(1,0,0,1,0,0)}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t})();
const SOOT=[.3,.52,.74,.92].map(opacity=>new T.MeshBasicMaterial({map:sootTex,color:0x8a7f78,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-.6,polygonOffsetUnits:-.6}));
function sootPart(o){
 const u=o.userData,l=(u.burnt||0)<.08?-1:Math.min(3,Math.floor(u.burnt*4));if(l===(u.sooty??-1))return;u.sooty=l;if(u.soot)for(const m of u.soot)m.parent?.remove(m);u.soot=null;if(l<0)return;
 const L=[];o.traverse(m=>{if(m.isMesh&&!m.material.transparent&&m.material.isMeshStandardMaterial)L.push(m)});u.soot=L.map(m=>{const g=new T.Mesh(m.geometry,SOOT[l]);g.castShadow=false;g.raycast=()=>{};g.renderOrder=1;m.add(g);return g})
}
// Hot parts glow.`);
r("if(u.hot>top){top=u.hot;worst=i}});","if(u.hot>40){const q=Math.min(1,(u.hot-40)/45);if(q>(u.burnt||0)+.04){u.burnt=+q.toFixed(2);sootPart(o)}}if(u.hot>top){top=u.hot;worst=i}});");
r("c:o.userData.color||null,tilt:o.userData.tilt||0}))};for(const k of KEEP)","c:o.userData.color||null,tilt:o.userData.tilt||0,...(o.userData.burnt?{b:o.userData.burnt}:{})}))};for(const k of KEEP)");
r("g.userData.color=p.c;g.position.fromArray(p.p);","g.userData.color=p.c;if(p.b>0){g.userData.burnt=Math.min(1,+p.b||0);sootPart(g)}g.position.fromArray(p.p);");
r("if(!wreck)storeState(f,e,o.userData.id);","if(o.userData.burnt){e[12]||={};e[13]=o.userData.burnt}if(!wreck){storeState(f,e,o.userData.id)}");
r("c:o.userData.e[7]||null,tilt:o.userData.tilt||0}))","c:o.userData.e[7]||null,tilt:o.userData.tilt||0,...(o.userData.e[13]?{b:o.userData.e[13]}:{})}))");
r("g.userData.e=e;g.userData.color=e[7]||null;","g.userData.e=e;g.userData.color=e[7]||null;if(e[13]>0){g.userData.burnt=Math.min(1,+e[13]||0);sootPart(g)}");
// ---- Smoke, fire and dust
r("const puffs=Array.from({length:FINE&&!COARSE?130:60}",`const smokeTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');for(let i=0;i<46;i++){const a=i*2.4,d=Math.sqrt(i/46)*36,q=26-d*.32,u=64+Math.cos(a)*d,v=64+Math.sin(a)*d,l=205+(i*37)%50,g=x.createRadialGradient(u,v,0,u,v,q);g.addColorStop(0,\`rgba(\${l},\${l},\${l},.3)\`);g.addColorStop(1,\`rgba(\${l},\${l},\${l},0)\`);x.fillStyle=g;x.fillRect(0,0,128,128)}return new T.CanvasTexture(c)})();
const puffs=Array.from({length:FINE&&!COARSE?260:110}`);
r("function updatePuffs(dt){for(const s of puffs){if(!s.visible)continue;const u=s.userData;u.life-=dt;if(u.life<=0){s.visible=false;continue}",`// Puffs that slow down in the air, rise or fall, and can start as fire and cool into smoke.
const FIRE=[[0,1,.93,.72],[.12,1,.62,.2],[.3,.95,.28,.05],[.48,.34,.1,.05],[.7,.1,.09,.085],[1,.2,.19,.18]].map(a=>[a[0],new T.Color(a[1],a[2],a[3])]);
function cloud(p,v,o){puff(p,v,o.size,o.grow,o.life,o.color??0xffffff,!!o.add,o.op??.6);const s=puffs[puffN],u=s.userData;if(!o.add)s.material.map=smokeTex;s.material.rotation=Math.random()*6.28;u.drag=o.drag||0;u.base=o.base?o.base.clone():null;u.pull=o.pull||null;u.fire=o.fire||0;u.turn=rnd(-.5,.5);return s}
function updatePuffs(dt){for(const s of puffs){if(!s.visible)continue;const u=s.userData;u.life-=dt;if(u.life<=0){s.visible=false;continue}
 if(u.pull)u.v.addScaledVector(u.pull,dt);if(u.drag){const q=Math.exp(-u.drag*dt);if(u.base)u.v.sub(u.base).multiplyScalar(q).add(u.base);else u.v.multiplyScalar(q)}if(u.turn)s.material.rotation+=u.turn*dt;
 if(u.fire){const k=Math.min(1,(1-u.life/u.max)*u.fire);let i=1;while(FIRE[i][0]<k)i++;const a=FIRE[i-1],b=FIRE[i];s.material.color.copy(a[1]).lerp(b[1],(k-a[0])/(b[0]-a[0]))}`);
r("const s=puffs[puffN=(puffN+1)%puffs.length],b=add?","const s=puffs[puffN=(puffN+1)%puffs.length];s.material.map=gtex;s.material.rotation=0;const b=add?");
// Explosions
const a=s.indexOf(" puff(p,v,size*3.2,size*2,.22,0xfff2cf,true,1);"),e=s.indexOf(" // Space is silent, unless it happens right beside you.");if(a<0||e<a)throw Error('blast');
s=s.slice(0,a)+` const up=p.clone().sub(b.p).normalize(),h=p.distanceTo(b.p)-b.r-(rho>.02||p.distanceTo(b.p)-b.r<60?groundHeight(b,up):0),low=h<size*3+1.5,wet=low&&overWater(b,up),R=Math.sqrt(size),g=b.mu/p.distanceToSquared(b.p),fall=up.clone().multiplyScalar(-g),q=[.5,.8,1][G.view];
 // A blinding flash, then a ring or shell racing outward.
 cloud(p,v,{size:size*2.2,grow:size*14,life:.16,color:0xfff4d8,add:true,op:1});cloud(p,v,{size:size*4.5,grow:size*3,life:.45,color:0xffa850,add:true,op:.55});shock(p,v,low&&!wet?up:null,size,rho>.02);
 if(rho>.02){const air=b.v;
  // The fireball rolls upward and cools from white through orange into black smoke.
  for(let i=0;i<20*q;i++){const d=anyDir();if(low&&d.dot(up)<0)d.addScaledVector(up,-2*d.dot(up));cloud(p.clone().addScaledVector(d,size*rnd(.05,.45)),v.clone().addScaledVector(d,rnd(3,10)*R),{size:size*rnd(.55,1),grow:size*rnd(.5,.95),life:rnd(1.5,3.2),fire:rnd(1.3,1.9),op:.95,drag:2.6,base:air,pull:up.clone().multiplyScalar(rnd(1.5,4))})}
  for(let i=0;i<9*q;i++)cloud(p.clone().addScaledVector(up,size*rnd(.2,.9)),air.clone().addScaledVector(anyDir(),rnd(.4,1.6)).addScaledVector(up,rnd(1,3)),{size:size*rnd(.8,1.3),grow:size*rnd(.35,.6),life:rnd(4,7.5),color:[0x2a2725,0x3b3733,0x55504b][i%3],op:.62,drag:.7,base:air,pull:up.clone().multiplyScalar(.5)});
  // Burning bits arc away and trail smoke.
  for(let i=0;i<8*q;i++){const d=anyDir();if(d.dot(up)<0)d.addScaledVector(up,-1.6*d.dot(up));const w=v.clone().addScaledVector(d,rnd(9,22)*Math.min(1.6,R));for(let k=0;k<4;k++)cloud(p.clone().addScaledVector(d,k*.25),w.clone().sub(air).multiplyScalar(1-k*.17).add(air),{size:.2+size*.09*(1-k*.15),grow:.35,life:rnd(1,1.7)-k*.12,fire:1.5+k*.35,op:.9,drag:.55,base:air,pull:fall})}
 }else for(let i=0;i<16*q;i++)cloud(p.clone(),v.clone().addScaledVector(anyDir(),rnd(3,16)*R),{size:size*rnd(.4,.8),grow:size*rnd(1.6,3),life:rnd(.5,1.2),fire:.75,color:0xffc070,add:true,op:.55});
 for(let i=0;i<26*q;i++)cloud(p.clone(),v.clone().addScaledVector(anyDir(),rnd(14,46)),{size:rnd(.1,.2),grow:-.04,life:rnd(.5,1.6),color:0xffd890,add:true,op:1,drag:rho>.02?.9:0,base:b.v,pull:h<400?fall:null});
 if(low){kickUp(b,p,up,size*1.4,Math.round(16*q),6+5*R,wet);if(!wet)burnMark(b,up,size*1.25,.85)}}
`+s.slice(e);
r("function blast(p,v,size){",`// A thin ring along the ground, or a shell in the open, that spreads and fades.
const shocks=[0,1,2,3].map(()=>{const m=new T.Mesh(new T.RingGeometry(.82,1,48),new T.MeshBasicMaterial({color:0xfff1dc,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));m.visible=false;m.userData={life:0};spaceRoot.add(m);return m});let shockN=0;
function shock(p,v,up,size,air){const m=shocks[shockN=(shockN+1)%4];m.visible=true;m.position.copy(p);m.userData={life:air?.38:.7,max:air?.38:.7,v:v.clone(),up,r:size*(air?13:19)};if(up)m.quaternion.setFromUnitVectors(new V(0,0,1),up)}
function updateShocks(dt){for(const m of shocks){if(!m.visible)continue;const u=m.userData;u.life-=dt;if(u.life<=0){m.visible=false;continue}const k=1-u.life/u.max;m.position.addScaledVector(u.v,dt);if(!u.up)m.quaternion.copy(spaceRoot.quaternion).invert().multiply(cam.quaternion);m.scale.setScalar(.2+u.r*Math.sqrt(k));m.material.opacity=.42*(1-k)**2}}
const DUST={Earth:[0xb3a184,0x9c8b70],Moon:[0xa9a9a6,0x8f8f8d]};
// Dust runs outward along the ground and settles. Without air it flies in flat arcs instead of hanging. Over water it is spray.
function kickUp(b,p,up,wide,n,speed,wet){
 const base=b.p.clone().addScaledVector(up,b.r+groundHeight(b,up)+.15),g=b.mu/(b.r*b.r),air=airy(b),x=new V(0,0,1).cross(up);if(x.lengthSq()<.01)x.set(1,0,0);x.normalize();const y=up.clone().cross(x),C=wet?[0xf2f8ff,0xd5e6f2]:DUST[b.name]||[0xa98d72,0x8f765f];
 for(let i=0;i<n;i++){const a=Math.random()*6.283,o=x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y,Math.sin(a)),w=speed*rnd(.45,1);
  cloud(base.clone().addScaledVector(o,wide*rnd(.2,.8)),b.v.clone().addScaledVector(o,w).addScaledVector(up,w*rnd(.04,air?.22:.3)),{size:rnd(.5,1)*(air?1:.6),grow:air?rnd(1.1,2):rnd(.4,.8),life:air?rnd(1.4,3):rnd(.8,1.8),color:C[i&1],op:air?.42:.34,drag:air?1.7:0,base:b.v,pull:up.clone().multiplyScalar(air?wet?-3:.12:-g)})}
}
// Running engines close to the ground blow dust away and scorch what is under them.
function jetWash(f,b,dt){
 if(!dt||!(f.engineThrottle>.04)||f.fuel<=0||f.warp>1)return;const up=f.p.clone().sub(b.p).normalize(),h=grounded(f)?0:f.agl??1e9,push=f.accel*f.mass*f.engineThrottle,reach=4+2.2*Math.sqrt(push);if(h>reach)return;
 const out=new V(0,0,1).applyQuaternion(f.q),aim=-out.dot(up);if(aim<.45)return;
 // Where the jet meets the ground.
 const hit=f.p.clone().sub(b.p).addScaledVector(out,(h+f.size*.5)/aim).normalize(),k=(1-h/reach)*Math.min(1,.35+f.engineThrottle),wet=overWater(b,hit),paved=!wet&&deckAt(b.name,hit,true)>-1e6;
 f.wash=(f.wash||0)+dt*k*(paved?9:[16,30,44][G.view]);const n=Math.min(6,Math.floor(f.wash));f.wash-=n;if(n)kickUp(b,f.p,hit,.7+Math.sqrt(push)*.12,n,4+Math.sqrt(push)*1.5*k,wet);
 if(!wet&&h<1.2+Math.sqrt(push)*.55)burnMark(b,hit,.8+Math.sqrt(push)*.2,dt*.55*k)
}
// The marks: [world, direction from its centre, size, strength]. The oldest go first.
const BURN_MAX=40,burnMeshes=new Map();S.burns=Array.isArray(S.burns)?S.burns.filter(m=>Array.isArray(m)&&m.length==6&&WORLDS.some(w=>w.name==m[0])&&m.slice(1).every(Number.isFinite)).slice(-BURN_MAX):[];
const burnTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,4,64,64,60);g.addColorStop(0,'rgba(10,8,7,.95)');g.addColorStop(.45,'rgba(18,14,11,.8)');g.addColorStop(.75,'rgba(30,23,17,.35)');g.addColorStop(1,'rgba(30,23,17,0)');x.fillStyle=g;x.fillRect(0,0,128,128);x.translate(64,64);for(let i=0;i<64;i++){x.rotate(2.39996);const l=30+(i*17)%32;const s=x.createLinearGradient(14,0,l,0);s.addColorStop(0,'rgba(12,9,8,.5)');s.addColorStop(1,'rgba(12,9,8,0)');x.fillStyle=s;x.beginPath();x.moveTo(12,-2.4);x.lineTo(l,0);x.lineTo(12,2.4);x.fill()}return new T.CanvasTexture(c)})();
function burnMark(b,dir,size,a){
 let m=null,best=1e9;for(const q of S.burns)if(q[0]==b.name){const d=Math.hypot(q[1]-dir.x,q[2]-dir.y,q[3]-dir.z)*b.r;if(d<Math.max(q[4],size)*.45&&d<best){best=d;m=q}}
 if(m){m[5]=Math.min(1,m[5]+a);if(size>m[4]*1.15){m[4]=+size.toFixed(2);dropBurn(m)}return}
 S.burns.push([b.name,+dir.x.toFixed(7),+dir.y.toFixed(7),+dir.z.toFixed(7),+size.toFixed(2),Math.min(1,a)]);while(S.burns.length>BURN_MAX)dropBurn(S.burns.shift())
}
function dropBurn(m){const o=burnMeshes.get(m);if(o){spaceRoot.remove(o);o.geometry.dispose();o.material.dispose();burnMeshes.delete(m)}}
let burnTick=0;
function updateBurns(){
 const eye=cam.position.clone().sub(spaceRoot.position).applyQuaternion(spaceRoot.quaternion.clone().invert());burnTick++;
 for(const m of S.burns){const b=bodyState(m[0],mapTime()),up=new V(m[1],m[2],m[3]);let o=burnMeshes.get(m);const c=up.clone().multiplyScalar(b.r).add(b.p),near=c.distanceTo(eye)<500;if(!near){if(o)o.visible=false;continue}
  if(!o){
   const N=8,g=new T.PlaneGeometry(2,2,N,N),P=g.attributes.position,x=new V(0,0,1).cross(up);if(x.lengthSq()<.01)x.set(1,0,0);x.normalize();const y=up.clone().cross(x),h0=b.r+groundHeight(b,up),d=new V();
   for(let i=0;i<P.count;i++){d.copy(up).multiplyScalar(h0).addScaledVector(x,P.getX(i)*m[4]*1.5).addScaledVector(y,P.getY(i)*m[4]*1.5).normalize();d.multiplyScalar(b.r+groundHeight(b,d)+.05).addScaledVector(up,-h0);P.setXYZ(i,d.x,d.y,d.z)}
   g.computeBoundingSphere();o=new T.Mesh(g,new T.MeshBasicMaterial({map:burnTex,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));o.userData.h=h0;o.raycast=()=>{};spaceRoot.add(o);burnMeshes.set(m,o)
  }
  o.visible=true;o.position.copy(up).multiplyScalar(o.userData.h).add(b.p);o.material.opacity=Math.min(.92,m[5])
 }
}
// Grass does not grow on a burn.
const burntAt=(x,z)=>{if(!S.burns.length)return false;for(const m of S.burns){if(m[0]!=WORLDS[here].name||m[5]<.25)continue;const q=localAt(new V(m[1],m[2],m[3]).multiplyScalar(surfaceR));if(Math.hypot(q.x-x,q.z-z)<m[4]*.8)return true}return false};
function blast(p,v,size){`);
r("dugAt(x,z)<-.05||vein(x,z)!='stone')continue;","dugAt(x,z)<-.05||vein(x,z)!='stone'||scorched.length&&scorched.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]))continue;");
r(" const paved=deckList().length>0,i0="," const scorched=S.burns.filter(m=>m[0]=='Earth'&&m[5]>.25).map(m=>{const q=localAt(new V(m[1],m[2],m[3]).multiplyScalar(surfaceR));return [q.x,q.z,m[4]*.8]}).filter(q=>Math.hypot(q[0]-cx,q[1]-cz)<GR+6);\n const paved=deckList().length>0,i0=");
const ba=s.indexOf("// Grass does not grow on a burn."),bb=s.indexOf("function blast(p,v,size){");s=s.slice(0,ba)+s.slice(bb);
r("cam.updateMatrixWorld();updatePuffs(dt);","cam.updateMatrixWorld();updatePuffs(dt);updateShocks(dt);updateBurns();");
r("function shipEffects(f,b,dt){","function shipEffects(f,b,dt){\n jetWash(f,b,dt);");
r("fl.visible=on;if(on)fl.scale.set(1,.6+f.engineThrottle*.8+Math.random()*.15,1)}}","fl.visible=on;if(on)fl.scale.set(1,.6+f.engineThrottle*.8+Math.random()*.15,1)}}\n if(f!==fly&&f.recover&&f.phase=='Flight'&&f.engineThrottle>.04&&f.agl<40&&!paused)jetWash(f,nearBody(f),Math.min(.05,Math.max(0,time-(f.washAt||time))));f.washAt=time");
// ---- F8 hides everything drawn over the picture
r("</style></head><body>","body.bare>*:not(canvas):not(#bareHint){opacity:0!important;pointer-events:none!important}#bareHint{position:fixed;left:50%;bottom:9%;transform:translateX(-50%);z-index:20;background:#0b1522cc;color:#fff;padding:7px 13px;border-radius:8px;font-size:14px;pointer-events:none;transition:opacity .5s}\n</style></head><body>");
r("onkeydown=e=>{\nif(pauseKeys(e))return;",`let bareT=0;
function hideUI(on){const b=document.body.classList;on??=!b.contains('bare');b.toggle('bare',on);let h=$('bareHint');clearTimeout(bareT);if(!on){h?.remove();return}if(!h){h=document.createElement('div');h.id='bareHint';document.body.appendChild(h)}h.textContent='F8 brings everything back';h.style.opacity=1;bareT=setTimeout(()=>{h.style.opacity=0},1600)}
onkeydown=e=>{
if(e.code=='F8'){e.preventDefault();if(!e.repeat)hideUI();return}if(e.code=='Escape'&&document.body.classList.contains('bare')){e.preventDefault();hideUI(false);return}
if(pauseKeys(e))return;`);
r("[['Left Alt','Unlock the mouse'],","[['F8','Hide everything but the picture'],['Left Alt','Unlock the mouse'],");
fs.writeFileSync(p,s);console.log('patched')
