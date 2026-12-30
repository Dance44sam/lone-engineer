// ---- Out of the seat: floating around in a capsule or in the space station, and a solid body on spacewalks.
const LOOSE_R=.2,TO_CABIN=new T.Quaternion().setFromAxisAngle(new V(1,0,0),Math.PI/2);
const cabinView=f=>f?f.views.findIndex(v=>v.cabin):-1,cabinQ=(f,o)=>modelQ(f).multiply(o.quaternion).multiply(TO_CABIN);
const canUnbuckle=f=>!!f&&isCrewed(f)&&!f.ride&&f.phase!='Pad'&&cabinView(f)>=0;
function toggleBelt(){
 const f=fly;if(!f)return;if(f.loose){f.loose=null;aimView(f);notify('Buckled up. You have the controls again');play('clank',.3);return}
 if(!isCrewed(f)||f.ride)return;if(cabinView(f)<0){notify('There is no cabin to float in. A space capsule or a Starship has one');return}if(f.phase=='Pad'){notify('Stay buckled up for the launch');return}
 f.camIndex=cabinView(f);aimView(f);if(!f.auto)f.throttle=f.engineThrottle=0;f.loose={p:new V(),v:new V(),felt:new V()};play('clank',.3);notify('You are out of your seat. WASD moves you, Space goes up, C goes down. F buckles you up again')
}
// Moves the head around inside the cabin. The walls lean in towards the nose, and the panel and the couches are in the way.
function looseStep(f,dt){
 const L=f.loose,o=viewOf(f).cabin;if(!o){f.loose=null;return}const q=cabinQ(f,o).invert(),look=q.clone().multiply(f.q).multiply(new T.Quaternion().setFromEuler(new T.Euler(f.lookY,f.lookX,0,'YXZ')));
 const go=uiModalOpen()||mapOpen?new V():new V((keys.KeyD?1:0)-(keys.KeyA?1:0),(keys.Space||keys.ShiftLeft?1:0)-(lowKey()?1:0),(keys.KeyS?1:0)-(keys.KeyW?1:0)).applyQuaternion(look);
 if(go.lengthSq()>.01)L.v.addScaledVector(go.normalize(),2.6*dt);L.v.multiplyScalar(Math.exp(-dt*(go.lengthSq()>.01?1.2:2.4))).addScaledVector(L.felt.clone().applyQuaternion(q),dt).clampLength(0,2.5);
 L.p.addScaledVector(L.v,dt);const p=L.p,v=L.v,stop=(n,d)=>{p.addScaledVector(n,d);const s=v.dot(n);if(s<0)v.addScaledVector(n,-s*1.15)};
 if(p.z>.2)stop(new V(0,0,-1),p.z-.2);if(p.z<-1.08)stop(new V(0,0,1),-1.08-p.z);
 const a=p.clone().sub(new V(0,-.12,-.9)),h=[.62,.38,.2],e=[h[0]-Math.abs(a.x),h[1]-Math.abs(a.y),h[2]-Math.abs(a.z)];
 if(e.every(x=>x>0)){const i=e.indexOf(Math.min(...e)),n=new V();n.setComponent(i,Math.sign(a.getComponent(i))||1);stop(n,e[i])}
 const R=Math.max(.06,capR(CABIN_EYE-p.z)-.09-LOOSE_R),d=Math.hypot(p.x,p.y);if(d>R)stop(new V(-p.x/d,-p.y/d,0),d-R)
}
// The ship flies on by itself while you float. What pushes the ship leaves you behind, so you drift to the back.
function flyLoose(f,dt){
 looseStep(f,dt);const held={...keys},v0=f.v.clone(),t0=f.t,g=gravityAt(f.p,f.t);for(const k in keys)keys[k]=0;looseBusy=true;try{flyStep(dt)}finally{looseBusy=false;Object.assign(keys,held)}
 if(!f.loose)return;const D=f.t-t0,L=f.loose;if(grounded(f))L.felt.copy(gravityAt(f.p,f.t));else if(D>0&&D<.2)L.felt.copy(g).sub(f.v.clone().sub(v0).multiplyScalar(1/D));else L.felt.set(0,0,0);if(L.felt.lengthSq()<.0025)L.felt.set(0,0,0);L.felt.clampLength(0,20)
}
// ---- Inside the space station. x runs along the station and y is up. Every module is a round room, joined by square tunnels.
const ROOM=4,ROOM_L=18.6,GATE=1.1,BODY=.4,SEAT=new V(0,-1.2,1.2);let hall=null,hallSig='',hallBoxes=[];
const stationEnd=()=>new V((S.station.length-1)*45+17.2,0,0),chairAt=()=>SEAT.clone().setX(Math.max(0,S.station.indexOf('tracking module'))*45);
function buildHall(L){
 const g=new T.Group(),m=(c,o={})=>new T.MeshBasicMaterial({color:c,vertexColors:true,side:T.DoubleSide,...o}),wall=m(0xc9ccc6),deck=m(0x7f878d),pad=m(0xaab0aa),metal=m(0x8a949d),darkP=m(0x2b3138),yellow=m(0xe0ae2c),orange=m(0xcf6f35),blue=m(0x3f6ea8),green=m(0x4d9a4a),soil=m(0x5a4030),white=m(0xe9ece8),red=m(0xc2402e),bright=[0xfff4dc,0x6fe09a,0x7fd0ff,0xffc04d].map(c=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide,toneMapped:false})),[lamp,ok,glow_,amber]=bright,k=machineTools(g,[]);
 hallBoxes=[];const solid=(x,y,z,w,h,d)=>hallBoxes.push([x,y,z,w/2,h/2,d/2]),ring=(x,r,w,mt_)=>k.add(new T.TorusGeometry(r,w,8,FINE?48:28).rotateY(Math.PI/2),mt_,x,0,0),at=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r];
 const quads=(mt_,L_)=>{const P=[],N=[];for(const [a,b,c,d,n] of L_){for(const p of [a,b,c,a,c,d]){P.push(...p);N.push(...n)}}const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setAttribute('normal',new T.Float32BufferAttribute(N,3));q.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.add(new T.Mesh(q,mt_))};
 const tunnel=(a,b)=>{const w=GATE,q=[];for(let x=a;x<b-.01;x+=Math.min(2,b-x)){const e=Math.min(b,x+2);q.push([[x,-w,-w],[e,-w,-w],[e,w,-w],[x,w,-w],[0,0,1]],[[x,-w,w],[e,-w,w],[e,w,w],[x,w,w],[0,0,-1]],[[x,w,-w],[e,w,-w],[e,w,w],[x,w,w],[0,-1,0]])}quads(wall,q);quads(deck,[[[a,-w,-w],[b,-w,-w],[b,-w,w],[a,-w,w],[0,1,0]]]);
   for(let x=a+.4;x<b;x+=2.2)for(const e of [-1,1]){k.b(.09,2*w,.06,metal,x,0,e*(w-.03));k.b(.09,.06,2*w,metal,x,e*(w-.03),0)}for(const e of [-1,1]){k.b(b-a-.3,.05,.12,lamp,(a+b)/2,w-.05,e*.55);k.b(b-a-.4,.045,.045,yellow,(a+b)/2,-.15,e*(w-.12))}};
 const end=(x,hole,n)=>{const s=new T.Shape();s.absarc(0,0,ROOM+.05,0,TAU);if(hole){const h=new T.Path();if(hole=='round')h.absarc(0,0,2.6,0,TAU,true);else{h.moveTo(-GATE,-GATE);h.lineTo(-GATE,GATE);h.lineTo(GATE,GATE);h.lineTo(GATE,-GATE);h.lineTo(-GATE,-GATE)}s.holes.push(h)}const o=k.add(new T.ShapeGeometry(s,FINE?40:24).rotateY(Math.PI/2),pad,x,0,0);const N=o.geometry.attributes.normal;for(let i=0;i<N.count;i++)N.setXYZ(i,n,0,0);ring(x,ROOM-.04,.1,metal);
   if(hole=='gate')for(const e of [-1,1]){k.b(.16,2*GATE+.3,.15,yellow,x-n*-.05,0,e*(GATE+.07));k.b(.16,.15,2*GATE+.3,yellow,x+n*.05,e*(GATE+.07),0)}};
 L.forEach((id,i)=>{
  const X=i*45,last=i==L.length-1;if(!last)tunnel(X+ROOM_L,X+45-ROOM_L);
  if(id=='solar array'){tunnel(X-ROOM_L,X+ROOM_L);return}
  // The round wall, with real holes for the windows.
  const A=32,J=36,win=new Set(),panes=[];for(const j of [6,16,26])panes.push([23,j]);if(id!='tracking module')panes.push([7,16]);for(const [a,j] of panes)for(const p of [0,1])for(const q of [0,1,2])win.add((a+p)+','+(j+q));
  const W=[],F=[],s=2*ROOM_L/J;for(let a=0;a<A;a++)for(let j=0;j<J;j++){if(win.has(a+','+j))continue;const a0=a/A*TAU,a1=(a+1)/A*TAU,x0=X-ROOM_L+j*s,x1=x0+s,[y0,z0]=at(a0,ROOM),[y1,z1]=at(a1,ROOM),n=at((a0+a1)/2,-1);(a>=13&&a<19?F:W).push([[x0,y0,z0],[x1,y0,z0],[x1,y1,z1],[x0,y1,z1],[0,...n]])}quads(wall,W);quads(deck,F);
  for(const [a,j] of panes){const x0=X-ROOM_L+j*s,w=3*s,[y0,z0]=at(a/A*TAU,ROOM-.03),[y1,z1]=at((a+2)/A*TAU,ROOM-.03);k.bar(.07,metal,[x0,y0,z0],[x0+w,y0,z0]);k.bar(.07,metal,[x0,y1,z1],[x0+w,y1,z1]);for(const e of [0,1,2,3])k.bar(e%3?.03:.07,metal,[x0+e*s,y0,z0],[x0+e*s,y1,z1])}
  for(let x=-ROOM_L+3.1;x<ROOM_L;x+=6.2)ring(X+x,ROOM-.03,.07,metal);
  for(const a of [.55,-.55])for(let x=-14;x<=14;x+=5.6){const [y,z]=at(a,ROOM-.12);k.b(3.6,.06,.34,lamp,X+x,y,z,a,0,0)}
  for(const a of [1.9,-1.9,2.5,-2.5]){const [y,z]=at(a,ROOM-.32);k.bar(.035,yellow,[X-17,y,z],[X+17,y,z]);for(let x=-16;x<=16;x+=4){const [Y,Z]=at(a,ROOM);k.bar(.022,metal,[X+x,y,z],[X+x,Y,Z])}}
  for(const a of [.12,-.12,0]){const [y,z]=at(a,ROOM-.1);k.bar(.06,a?orange:blue,[X-18.4,y,z],[X+18.4,y,z])}
  end(X-ROOM_L,i?'gate':'round',1);end(X+ROOM_L,last?'':'gate',-1);
  if(!i){ring(X-ROOM_L,2.62,.13,metal);for(const e of [0,Math.PI/3,-Math.PI/3]){const [y,z]=at(e,2.6);k.bar(.05,metal,[X-ROOM_L,y,z],[X-ROOM_L,-y,-z])}}
  if(last){k.c(1.25,1.25,.18,28,metal,X+ROOM_L-.12,0,0,0,0,Math.PI/2);k.c(1.05,1.05,.1,28,white,X+ROOM_L-.24,0,0,0,0,Math.PI/2);ring(X+ROOM_L-.32,.42,.05,red);k.bar(.04,red,[X+ROOM_L-.32,-.42,0],[X+ROOM_L-.32,.42,0]);k.bar(.04,red,[X+ROOM_L-.32,0,-.42],[X+ROOM_L-.32,0,.42]);for(let e=0;e<12;e++){const [y,z]=at(e/12*TAU,1.42);k.b(.05,.2,.34,e%2?darkP:yellow,X+ROOM_L-.06,y,z,e/12*TAU,0,0)}k.b(.1,.16,.5,ok,X+ROOM_L-.08,1.9,0)}
  // Furniture. Everything big is solid.
  const locker=(x,z,mt_,h=1.5)=>{const e=Math.sign(z);k.b(1.7,h,.8,pad,X+x,-1.6,z);k.b(1.56,h-.16,.04,mt_,X+x,-1.6,z-e*.42);k.b(.06,.3,.05,metal,X+x+.55,-1.6,z-e*.45);solid(X+x,-1.6,z,1.7,h,.8)};
  if(id=='station core'){for(const x of [-12,-10,-8,8,10,12])for(const z of [-3,3])locker(x,z,x%4?white:blue);
   for(const x of [-3,3]){k.c(.75,.75,2.6,20,white,X+x,-2,2.6,Math.PI/2,0,Math.PI/2);for(const e of [-.8,.8])ring(X+x+e,.77,.05,orange).position.set(X+x+e,-2,2.6);solid(X+x,-2,2.6,2.7,1.5,1.5)}k.b(3.4,1.2,.3,darkP,X,.2,3.55);for(let i=0;i<18;i++)k.b(.12,.12,.05,[ok,amber,glow_,white,red,white][i*7%6],X-1.4+(i%6)*.56,-.12+(i/6|0)*.32,3.38)}
  if(id=='hab module'){for(const x of [-13,-10.5,-8])for(const y of [-1.1,.9]){k.b(2.1,1.5,.9,pad,X+x,y,3.1);k.b(1.9,1.3,.05,darkP,X+x,y,2.66);k.b(1.7,.9,.12,y>0?blue:orange,X+x,y-.1,2.62);k.b(.36,.6,.16,white,X+x-.62,y-.1,2.58);k.b(.5,.05,.05,lamp,X+x,y+.52,2.6);solid(X+x,y,3.05,2.1,1.5,1)}
   k.b(3,.12,1.5,white,X,-1.9,0);k.c(.12,.16,1.4,12,metal,X,-2.6,0);solid(X,-1.95,0,3,.25,1.5);for(const x of [-.9,.9])for(const z of [-1.2,1.2]){k.b(.5,.1,.5,blue,X+x,-2.5,z);k.c(.05,.05,.7,8,metal,X+x,-2.9,z)}
   for(const x of [8,10.2,12.4]){k.b(2,.5,.7,white,X+x,-2,3);k.b(1.84,.1,.54,soil,X+x,-1.72,3);k.b(1.9,.05,.2,lamp,X+x,-.2,3.2);for(let i=0;i<9;i++){const h=.3+hash3(i,x,2)*.7;k.c(.015,.025,h,5,green,X+x-.8+i*.2,-1.68+h/2,3+(i%2-.5)*.24);for(const e of [.5,.8,1])k.o(.09+.06*hash3(i,x,e),green,X+x-.8+i*.2+(hash3(i,e,4)-.5)*.16,-1.68+h*e,3+(i%2-.5)*.24)}solid(X+x,-1.75,3,2,.9,.7)}
   for(const x of [8,10])locker(x,-3,white)}
  if(id=='cargo module')for(let i=0;i<14;i++){const a=i%7,x=[-14,-11.6,-9.2,-3,3,9.4,12][a],z=i>6?2.55:-2.55,h=1.2+hash3(i,2,1)*.7,mt_=[orange,blue,white,green][i*5%4];k.b(1.9,h,1.5,mt_,X+x,-2.1+h/2-.5,z);for(const e of [-.6,.6])k.b(.1,h+.05,1.56,darkP,X+x+e,-2.1+h/2-.5,z);k.b(.6,.3,.03,white,X+x,-2.1+h/2-.4,z-Math.sign(z)*.77);solid(X+x,-2.1+h/2-.5,z,1.9,h,1.5)}
  if(id=='tracking module'){const y=-1.95;k.b(4.6,.14,1,white,X,y,2.75);k.b(4.4,1,.6,darkP,X,y-.55,2.95);solid(X,y-.4,2.8,4.6,1.2,1.1);
   for(const [x,w,r] of [[0,1.8,0],[-1.75,1.4,.35],[1.75,1.4,-.35]]){k.b(w,1,.08,darkP,X+x,-.95,3.05-Math.abs(x)*.1,0,r);k.b(w-.12,.88,.02,m(0x123048),X+x,-.95,3-Math.abs(x)*.12,0,r);for(let i=0;i<7;i++)k.b((w-.4)*(.3+.7*hash3(i,x,9)),.035,.02,[glow_,ok,amber][i%3],X+x-(w-.4)*.1,-.62-i*.105,2.97-Math.abs(x)*.12,0,r)}
   if(FINE)k.add(new T.TorusGeometry(.26,.02,6,30),ok,X,-.9,2.96);for(let i=0;i<16;i++)k.b(.09,.03,.09,[white,amber,ok,red][i*3%4],X-1.5+(i%8)*.42,y+.09,2.4+(i>>3)*.16);
   k.b(.8,.14,.75,blue,X,-2.15,SEAT.z);k.b(.8,1.1,.14,blue,X,-1.6,SEAT.z-.42);k.c(.07,.1,1.1,10,metal,X,-2.75,SEAT.z);for(const e of [-.46,.46])k.b(.1,.08,.6,metal,X+e,-1.8,SEAT.z);solid(X,-2.2,SEAT.z,.8,.5,.8);
   for(const x of [-12,-9.8,9.8,12]){k.b(1.6,3,.8,darkP,X+x,-1.2,-2.9);for(let i=0;i<20;i++)k.b(.2,.05,.04,[ok,ok,amber,glow_][i*7%4],X+x-.5+(i%4)*.33,-2.3+(i>>2)*.5,-2.48);solid(X+x,-1.2,-2.9,1.6,3,.8)}}
 });
 weld(g);const c=new T.Color();g.traverse(o=>{if(!o.isMesh)return;o.castShadow=o.receiveShadow=false;if(!o.material.vertexColors)return;const p=o.geometry.attributes.position,n=o.geometry.attributes.normal,C=new Float32Array(p.count*3);
  // The light comes from the lamps along the ceiling.
  for(let i=0;i<p.count;i++){const y=p.getY(i),x=((p.getX(i)+22.5)%5.6+5.6)%5.6/5.6,s=(.5+.3*n.getY(i)+.1*Math.abs(n.getZ(i))+.04*Math.cos(x*TAU))*(.86+.05*y);c.setRGB(s,s*.985,s*.95);C.set([c.r,c.g,c.b],i*3)}o.geometry.setAttribute('color',new T.BufferAttribute(C,3))});
 return g
}
// Shows the rooms only while you float in them.
function hallTick(){
 const on=!!fly?.inside&&!!S.station?.length;for(const o of stationModel.children)if(o!==hall&&o!==stationMan&&!o.position.y&&!o.position.z)o.visible=!on;if(!on){if(hall)hall.visible=false;return}
 const sig=S.station.join();if(sig!=hallSig){hall?.traverse(o=>o.geometry?.dispose());hall?.parent?.remove(hall);hall=buildHall(S.station);hallSig=sig}if(hall.parent!==stationModel)stationModel.add(hall);hall.visible=true
}
const suitData=(p,v,q,t,o={})=>({id:Date.now()+'-'+Math.random(),name:'You',kind:'eva',p:p.toArray(),v:v.toArray(),q:q.toArray(),rel:null,body:null,t,parts:[{id:'astronaut',p:[0,0,0],q:[0,0,0,1],c:null,tilt:0}],phase:'Flight',startup:0,orbitTime:0,engineThrottle:0,throttle:0,spin:[0,0,0],target:'Station',fuel:100,propellant:'suit',power:100,heat:0,ablator:0,chute:null,chuteK:0,origin:'Earth',sas:true,camIndex:0,auto:null,warp:0,hold:null,...o});
// Puts you inside, floating at a place in the station.
function floatStation(p,yaw_=0){
 if(!S.station?.length||fly)return false;S.aboard||='suit';if(mapOpen)toggleMap();const a=stationPoint(spaceClock,p);fly=unpackVehicle(suitData(a.p,a.v,a.q,spaceClock,{inside:{p:p.clone(),v:new V()}}));
 aimView(fly);fly.lookX=fly.viewX=yaw_;fly.agl=STATION_ALT;flightReadout(fly);flightUI.style.display='block';save();return true
}
function unseat(){if(!S.aboard||fly)return;const c=chairAt();c.y+=.5;c.z-=.75;if(floatStation(c,Math.PI)){play('clank',.3);notify('You are out of the chair. WASD moves you, Space goes up, C goes down. Float around, and press F for the chair or the way out')}}
function endFloat(){const f=fly;if(!f?.inside)return;S.spaceTime=spaceClock=f.t;leaveFlight();removeVehicle(f);hallTick()}
function sitDown(){if(!controlRoom()){notify('The station has no tracking module yet, so there is nowhere to sit');return}endFloat();save();toggleMap(true);notify('You are at the controls. Pick a probe to fly it from here')}
function goOutside(){endFloat();leaveStation(new V((S.station.length-1)*45+29.5,0,0))}
const outText=()=>vehicles.some(v=>v.id===S.aboard&&v.moored)?'Go to your ship':'Go outside';
const insideSpot=f=>f.inside.p.distanceTo(stationEnd())<3?'hatch':controlRoom()&&f.inside.p.distanceTo(chairAt())<2?'chair':'';
function insideUse(){
 const f=fly;if(!f?.inside)return;const s=insideSpot(f);if(s=='hatch')return goOutside();if(s=='chair')return sitDown();
 const add=panel(null,'Space station');if(controlRoom())add('Sit down at the controls',()=>{closeSmelt();sitDown()});add(outText(),()=>{closeSmelt();goOutside()});add('Close',closeSmelt)
}
function hallStop(p,v){
 const stop=(n,d)=>{p.addScaledVector(n,d);const s=v.dot(n);if(s<0)v.addScaledVector(n,-s*1.2)},L=S.station,i=Math.max(0,Math.min(L.length-1,Math.round(p.x/45))),x=p.x-i*45,g=GATE-BODY,tube=()=>{if(Math.abs(p.y)>g)stop(new V(0,-Math.sign(p.y),0),Math.abs(p.y)-g);if(Math.abs(p.z)>g)stop(new V(0,0,-Math.sign(p.z)),Math.abs(p.z)-g)};
 const hi=(L.length-1)*45+ROOM_L-BODY-.35,lo=-ROOM_L+BODY;if(p.x>hi)stop(new V(-1,0,0),p.x-hi);if(p.x<lo)stop(new V(1,0,0),lo-p.x);
 if(L[i]=='solar array')tube();else{const e=ROOM_L-BODY,over=Math.abs(x)-e;if(over>0){if(Math.max(Math.abs(p.y),Math.abs(p.z))-g<over+.02)tube();else stop(new V(-Math.sign(x),0,0),over)}else{const r=Math.hypot(p.y,p.z),R=ROOM-BODY-.05;if(r>R)stop(new V(0,-p.y/r,-p.z/r),r-R)}}
 for(const b of hallBoxes){const a=[p.x-b[0],p.y-b[1],p.z-b[2]],n=new V(...a.map((q,k)=>q-Math.max(-b[k+3],Math.min(b[k+3],q)))),d=n.length();if(d>=BODY)continue;if(d>1e-5)stop(n.multiplyScalar(1/d),BODY-d);else{const e=a.map((q,k)=>b[k+3]-Math.abs(q)),k=e.indexOf(Math.min(...e));n.set(0,0,0).setComponent(k,Math.sign(a[k])||1);stop(n,e[k]+BODY)}}
}
function insideStep(f,dt){
 const s=f.inside;f.t+=dt*warps[f.warp];
 const look=new T.Quaternion().setFromEuler(new T.Euler(f.lookY,f.lookX,0,'YXZ')),go=uiModalOpen()||mapOpen?new V():new V((keys.KeyD?1:0)-(keys.KeyA?1:0),0,(keys.KeyS?1:0)-(keys.KeyW?1:0)).applyQuaternion(look).add(new V(0,(keys.Space||keys.ShiftLeft?1:0)-(lowKey()?1:0),0)),on=go.lengthSq()>.01;
 if(on)s.v.addScaledVector(go.normalize(),6*dt);s.v.multiplyScalar(Math.exp(-dt*(on?.8:1.6))).clampLength(0,6);const n=Math.max(1,Math.ceil(s.v.length()*dt/.15));for(let i=0;i<n;i++){s.p.addScaledVector(s.v,dt/n);hallStop(s.p,s.v);hallStop(s.p,s.v)}
 const a=stationPoint(f.t,s.p);f.p.copy(a.p);f.v.copy(a.v);f.q.copy(a.q).multiply(new T.Quaternion().setFromAxisAngle(new V(0,1,0),f.lookX));f.agl=STATION_ALT;f.flux=0
}
// ---- Solid ships on a spacewalk. Every part gets a box or a round shape fitted to its real model.
const SUIT=[[-.5,.3],[0,.32],[.5,.3]],partShapes=new Map();
function shapeOf(o){
 const u=o.userData,key=u.id+'|'+(u.tilt||0);let s=partShapes.get(key);if(s)return s;
 const h=partH(u.id),w=partHalf(u.id),axis=axisOf(o).applyQuaternion(o.quaternion.clone().invert()),q=new T.Quaternion().setFromUnitVectors(new V(0,1,0),axis),mid=new V(0,h/2,0),lo=new V(1e9,1e9,1e9),hi=lo.clone().negate(),P=[],x=new V(),turn=new T.Matrix4().makeRotationFromQuaternion(q.clone().invert()).multiply(new T.Matrix4().makeTranslation(0,-h/2,0));
 o.updateWorldMatrix(true,true);const inv=turn.multiply(o.matrixWorld.clone().invert()),M=new T.Matrix4(),walk=c=>{if(c===u.flame||c.isLight)return;const p=c.isMesh&&c.geometry?.attributes.position;if(p&&p.array&&!c.material.transparent){M.multiplyMatrices(inv,c.matrixWorld);for(let i=0;i<p.count;i++){x.fromBufferAttribute(p,i).applyMatrix4(M);lo.min(x);hi.max(x);P.push(x.x,x.y,x.z)}}c.children.forEach(walk)};walk(o);
 if(!P.length||!Number.isFinite(lo.x+hi.x)){lo.set(-w,-h/2,-w);hi.set(w,h/2,w)}
 const c=lo.clone().add(hi).multiplyScalar(.5),e=hi.clone().sub(lo).multiplyScalar(.5);let k=0;for(let i=0;i<P.length;i+=3)k=Math.max(k,Math.abs((P[i]-c.x)/e.x*(P[i+2]-c.z)/e.z));
 // On something round, nothing sticks out into the corners.
 s={m:mid.add(c.applyQuaternion(q)),q,h:e,round:P.length>0&&k<.72&&Math.abs(e.x-e.z)<.2*Math.max(e.x,e.z)};partShapes.set(key,s);return s
}
function shapesOf(v){if(v.shapeSet===v.set&&v.shapes.n===v.set.length)return v.shapes;const L=v.set.map(o=>{const s=shapeOf(o);return {m:s.m.clone().applyQuaternion(o.quaternion).add(o.position),i:o.quaternion.clone().multiply(s.q).invert(),h:s.h,round:s.round,r:s.h.length()}});L.n=v.set.length;v.shapeSet=v.set;return v.shapes=L}
let stShapes=null,stShapeSig='';
function stationShapes(){
 const L=stationParts(),sig=L.join();if(sig===stShapeSig)return stShapes;stShapeSig=sig;const X=new T.Quaternion().setFromUnitVectors(new V(0,1,0),new V(1,0,0)),Z=new T.Quaternion().setFromUnitVectors(new V(0,1,0),new V(0,0,1)),O=new T.Quaternion(),out=[],put=(m,q,h,round)=>out.push({m:new V(...m),i:q.clone().invert(),h:new V(...h),round,r:Math.hypot(...h)});
 L.forEach((id,i)=>{const x=i*45;if(id=='solar array'){for(const z of [-22,22])put([x,0,z],O,[2.5,.25,17.5]);put([x,0,0],O,[.4,.4,35]);put([x-8.25,0,0],O,[34.25,1.3,1.3]);return}
  put([x,0,0],X,[12.3,19,12.3],true);put([x+21,0,0],O,[5,2,2]);if(id=='tracking module'){put([x,0,12.2],Z,[3.2,1.5,3.2],true);put([x,0,14.6],Z,[2.6,1.9,2.6],true)}});return stShapes=out
}
// How far a ball at c reaches into a shape, and which way is out.
const bumpC=new V(),bumpN=new V();
function shapeHit(s,c,R){
 const p=bumpC.copy(c).sub(s.m);if(p.lengthSq()>(s.r+R)**2)return 0;p.applyQuaternion(s.i);const h=s.h,n=bumpN;let d;
 if(s.round){const a=Math.max(h.x,h.z),r=Math.hypot(p.x,p.z),er=r-a,ey=Math.abs(p.y)-h.y,ux=r>1e-6?p.x/r:1,uz=r>1e-6?p.z/r:0,sy=Math.sign(p.y)||1;if(er>=R||ey>=R)return 0;
  if(er<=0&&ey<=0){if(er>ey){n.set(ux,0,uz);d=R-er}else{n.set(0,sy,0);d=R-ey}}else{const A=Math.max(0,er),B=Math.max(0,ey),l=Math.hypot(A,B);if(l>=R)return 0;n.set(ux*A/l,sy*B/l,uz*A/l);d=R-l}}
 else{const e=[Math.abs(p.x)-h.x,Math.abs(p.y)-h.y,Math.abs(p.z)-h.z],g=[Math.sign(p.x)||1,Math.sign(p.y)||1,Math.sign(p.z)||1];if(e.some(v=>v>=R))return 0;
  if(e.every(v=>v<=0)){const k=e.indexOf(Math.max(...e));n.set(0,0,0).setComponent(k,g[k]);d=R-e[k]}else{const q=e.map(v=>Math.max(0,v)),l=Math.hypot(...q);if(l>=R)return 0;n.set(q[0]*g[0]/l,q[1]*g[1]/l,q[2]*g[2]/l);d=R-l}}
 n.applyQuaternion(s.i.clone().invert());return d
}
// Everything solid near someone in a suit: our craft, friends' craft and the station.
function solidNear(f,D){
 const out=[],near=(v,own)=>{if(v===f||v.kind=='eva'||v.ride||!v.set?.length)return;const reach=v.size+3+f.v.distanceTo(v.v)*D;if(f.p.distanceToSquared(v.p)>reach*reach)return;const w=v.spin&&own&&v.phase=='Flight'?vec(Array.isArray(v.spin)?v.spin:[0,0,0]).applyQuaternion(v.q):new V();out.push({p:v.p,v:v.v,q:modelQ(v),L:shapesOf(v),w,ship:own?v:null})};
 for(const v of vehicles)near(v,true);if(hitLink.others)for(const g of hitLink.others())near(g,false);
 const n=stationParts().length;if(n){const s=stationState(f.t);if(f.p.distanceTo(s.p)<n*45+60+f.v.distanceTo(s.v)*D)out.push({p:s.p,v:s.v,q:new T.Quaternion().setFromAxisAngle(new V(0,0,1),s.a),L:stationShapes(),w:new V(0,0,Math.sqrt(E.mu/(E.r+STATION_ALT)**3))})}
 return out
}
function suitTouch(c,up,L){let best=0,n=null;for(const [y,R] of SUIT){const q=c.clone().addScaledVector(up,y);for(const s of L){const d=shapeHit(s,q,R);if(d>best){best=d;n=bumpN.clone()}}}return n&&{d:best,n}}
// Follows the whole way since the last frame, so nobody slips through a thin wall.
function suitBump(f,D,t){
 if(f.inside||f.ride||f.grip||f.young>t)return;const up=evaFrame(nearBody(f),f.p).up;let moved=false;
 for(const B of solidNear(f,D)){
  const back=B.q.clone().invert(),u=f.v.clone().sub(B.v),r=f.p.clone().sub(B.p),far=u.length()*D,U=up.clone().applyQuaternion(back),lu=u.clone().applyQuaternion(back),c=r.applyQuaternion(back);
  const uu=u.lengthSq(),mid=uu>1e-9?Math.max(-D,Math.min(0,-c.dot(lu)/uu)):0,n=Math.max(1,Math.min(240,Math.ceil(far/.22))),span=far>50?50/Math.sqrt(uu):D,from=far>50?Math.max(-D,mid-span/2):-D,to=far>50?Math.min(0,from+span):0;
  let hit=null;for(let i=n>1?0:1;i<=n&&!hit;i++){const k=from+(to-from)*i/n,q=c.clone().addScaledVector(lu,k);const h=suitTouch(q,U,B.L);if(h)hit={q,h}}if(!hit)continue;
  let {q,h}=hit;const N=h.n.clone();for(let i=0;i<8&&h;i++){q.addScaledVector(h.n,h.d+.002);h=suitTouch(q,U,B.L)}
  N.applyQuaternion(B.q);const R=q.applyQuaternion(B.q);f.p.copy(B.p).add(R);moved=true;
  const vel=B.v.clone().add(B.w.clone().cross(R)),rel=f.v.clone().sub(vel),s=-rel.dot(N);if(s<=0)continue;const me=.06,it=B.ship?heavy(B.ship):1e6,k=it/(me+it);
  const slide=rel.clone().addScaledVector(N,s);f.v.addScaledVector(N,s*1.25*k).addScaledVector(slide,-.12);if(B.ship&&!grounded(B.ship)&&!B.ship.moored)B.ship.v.addScaledVector(N,-s*1.25*(1-k));
  if(s>.35&&f===fly)rumble(.12,true);if(s>12){f.fuel=Math.max(0,f.fuel-15);notify('Hard knock. Your suit lost some gas')}
 }
 if(moved)placeModel(f)
}
// Leaving a seat starts outside the hull, never in the middle of a part.
function suitClear(f,dir){for(let i=0;i<80;i++){const up=evaFrame(nearBody(f),f.p).up;if(!solidNear(f,0).some(B=>{const back=B.q.clone().invert();return suitTouch(f.p.clone().sub(B.p).applyQuaternion(back),up.clone().applyQuaternion(back),B.L)}))return;f.p.addScaledVector(dir,.25)}}
