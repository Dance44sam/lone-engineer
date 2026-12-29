// ---- Rovers. A rover borrows the boat's driving mode on dry land, on any world. Probes with wheels on their sides drive too, from wherever you control them.
const ROVER_HIGH=1.75,nearRover=()=>objs.filter(o=>o.userData.id=='rover'&&Math.hypot(o.position.x-pos.x,o.position.z-pos.z)<5&&Math.abs(o.position.y-py)<4).sort((a,b)=>a.position.distanceTo(pos)-b.position.distanceTo(pos))[0];
// Whoever drives sits on the left seat with both hands on the wheel.
function roverDriver(color){const m=mateFigure(color),L=m.userData.limbs;L[0].rotation.x=L[1].rotation.x=1.45;L[2].rotation.x=L[3].rotation.x=1.05;m.position.set(-.36,-.08,.2);return m}
function enterRover(o){
 if(fly||air)return;const h=headingOf(o),cap=cellPower(o);cellInfo(o.userData.e).pw??=100;jet=false;
 air={boat:true,rover:true,set:[o],anchor:o,motors:1,crane:null,high:ROVER_HIGH,solar:1,power:cap*cellInfo(o.userData.e).pw/100,cap,cells:[o],mass:1,throttle:0,speed:0,vertical:0,vy:0,grounded:true,heading:h,attitude:0,viewYaw:0,viewPitch:0,bank:0,trim:0,turn:0,offs:[{p:o,off:new V(),q:new T.Quaternion()}]};
 o.add(air.man=roverDriver(0xe07a2a));pos.x=o.position.x;pos.z=o.position.z;py=Math.max(o.position.y,surfaceY(pos.x,pos.z))+ROVER_HIGH;yaw=h;pitch=roll=0;vy=0;closeSmelt();airUI.style.display='block';$('airHelp').textContent='W/S drive and reverse · A/D steer · Space brakes · F gets out';boatExit.style.display='';hand.visible=false;keys.KeyF=keys.Enter=0
}
const turnWheels=(o,by,steer=0)=>o.traverse(w=>{if(w.name=='wheel'||w.name=='wheelF')w.rotation.set((w.rotation.x-by)%TAU,w.name=='wheelF'?steer*.45:0,0,'YXZ')});
// Something solid just ahead that is not already underneath.
function roverHits(a,x,z,y){
 const r=.95,over=(b,X,Z)=>X>b.min.x-r&&X<b.max.x+r&&Z>b.min.z-r&&Z<b.max.z+r;
 return objs.some(o=>{const b=o.userData.box;return b&&!a.set.includes(o)&&b.max.y>y+.5&&b.min.y<y+1.6&&over(b,x,z)&&!over(b,pos.x,pos.z)})
}
function roverStep(dt){
 const a=air,busy=uiModalOpen(),go=busy?0:(keys.KeyW?1:0)-(keys.KeyS?1:0),turn=busy?0:(keys.KeyA?1:0)-(keys.KeyD?1:0),g=WORLDS[here].g,flat=a.power<=0;
 let y=py-ROVER_HIGH;a.throttle+=(go-a.throttle)*(1-Math.exp(-dt*5));
 if(a.grounded){
  const back=a.throttle<0,brake=keys.Space||go&&Math.sign(go)!=Math.sign(a.speed)&&Math.abs(a.speed)>.5;
  a.speed+=(a.throttle*(flat?1:back?4:9.5)-a.speed*Math.abs(a.speed)*.0068-a.speed*(go?.1:.7)-Math.sin(a.trim)*g*(go?.45:0))*dt;if(brake)a.speed*=Math.exp(-dt*2.6);if(!go&&Math.abs(a.speed)<.25)a.speed=0;if(flat)a.speed=Math.max(-2,Math.min(3,a.speed));
  if(Math.abs(a.speed)>9&&nodes.some(n=>n.visible&&n.userData.type=='wood'&&!n.userData.depleted&&Math.hypot(n.position.x-pos.x,n.position.z-pos.z)<1.3))a.speed*=Math.exp(-dt*6);
  a.turn+=(turn-a.turn)*(1-Math.exp(-dt*7));a.heading+=a.turn*Math.max(-1,Math.min(1,a.speed/4))*(1.7-Math.min(1.05,Math.abs(a.speed)*.035))*dt
 }
 a.power=Math.min(a.cap,Math.max(0,a.power-Math.abs(a.throttle)*.35*dt+.12*Math.max(0,updateSky.day)*dt));
 const dx=-Math.sin(a.heading),dz=-Math.cos(a.heading),s=Math.sign(a.speed)||1,nx=pos.x+dx*a.speed*dt,nz=pos.z+dz*a.speed*dt,fx=nx+dx*s*1.5,fz=nz+dz*s*1.5,rise=surfaceY(fx,fz)-surfaceY(nx,nz);
 if(Math.abs(a.speed)>.05){
  const wet=surfaceY(fx,fz)<seaAt(fx,fz)-.6&&surfaceY(fx,fz)<=surfaceY(pos.x,pos.z),steep=a.grounded&&rise>1.75,hit=roverHits(a,nx+dx*s*.6,nz+dz*s*.6,y);
  if(wet||steep||hit){if(Math.abs(a.speed)>4)beep(90,.2,'sawtooth',.06);if(Math.abs(a.speed)>1&&(wet||steep))say(wet?'Too deep for the rover':'Too steep. Go around');a.speed*=-.2}
  else{pos.x=Math.max(-150,Math.min(150,nx));pos.z=Math.max(-150,Math.min(150,nz))}
 }
 // It can leave the ground over a crest, most of all where things weigh little.
 const ground=surfaceY(pos.x,pos.z),was=y;a.vy-=g*dt;y+=a.vy*dt;
 if(y<=ground+.02){if(!a.grounded&&a.vy<-4){beep(70,.12,'sine',.08);a.speed*=.92}y=ground;a.vy=Math.min(9,Math.max(a.grounded?(ground-was)/Math.max(dt,.004):0,-9));a.grounded=true}
 else if(a.grounded&&y-ground<.25&&a.vy<1.5){y=ground;a.vy=0}else a.grounded=false;
 const at=(f,r)=>surfaceY(pos.x+dx*f-dz*r,pos.z+dz*f+dx*r),k=1-Math.exp(-dt*(a.grounded?10:1.2)),tilt=(u,v,w)=>Math.max(-.7,Math.min(.7,Math.atan2(u-v,w)));
 if(a.grounded){a.trim+=(tilt(at(1.2,0),at(-1.2,0),2.4)-a.trim)*k;a.bank+=(tilt(at(0,.9),at(0,-.9),1.8)-a.bank)*k}
 a.man.visible=!!opts.third;turnWheels(a.anchor,a.speed*dt/.42,a.turn);
 const e=1-Math.exp(-dt*9);a.smoothYaw=(a.smoothYaw||0)+(a.viewYaw-(a.smoothYaw||0))*e;a.smoothPitch=(a.smoothPitch||0)+(a.viewPitch-(a.smoothPitch||0))*e;
 py=y+ROVER_HIGH;vy=0;poseBoat(a,y,a.trim);yaw=a.heading+a.smoothYaw;pitch=a.trim*.7+a.smoothPitch;roll=a.bank*.6;
 if(a.grounded&&Math.abs(a.speed)>5&&Math.random()<dt*Math.abs(a.speed)*.7)puff(toInertial(new V(pos.x-dx*s*1.5+rnd(-.8,.8),y+.15,pos.z-dz*s*1.5+rnd(-.8,.8))),new V(rnd(-.6,.6),.7,rnd(-.6,.6)).applyQuaternion(frame).add(bodyState(globeKey(),spaceClock).v),.3,1.3,rnd(.6,1.3),moon?0x9b9a98:0xb59a72,false,.28);
 $('airRead').textContent='Rover · '+Math.abs(a.speed*3.6).toFixed(0)+' km/h'+(a.speed<-.3?' reverse':'')+' · Battery '+Math.round(a.power/a.cap*100)+'%'+(flat?' · empty, crawling on sunlight':'')
}
function leaveRover(){
 const a=air,o=a.anchor;o.remove(a.man);a.speed=0;poseBoat(a,surfaceY(pos.x,pos.z),a.trim);storeBoat(a);o.updateMatrixWorld(true);o.userData.box=new T.Box3().setFromObject(o.children[0]);
 air=0;airUI.style.display='none';boatExit.style.display='none';hand.visible=hot[sel]=='tool'||CARRIED.includes(hot[sel]);keys.KeyF=keys.Enter=0;
 // Step out on the side with room.
 const x0=pos.x,z0=pos.z;for(const [s,d] of [[-1,2],[1,2],[-1,3],[1,3]]){const x=x0+Math.cos(a.heading)*s*d,z=z0-Math.sin(a.heading)*s*d;if(Math.abs(x)<149&&Math.abs(z)<149&&surfaceY(x,z)>seaAt(x,z)-.8&&!objs.some(q=>{const b=q.userData.box;return b&&x>b.min.x-.35&&x<b.max.x+.35&&z>b.min.z-.35&&z<b.max.z+.35&&b.max.y>surfaceY(x,z)+.5})){pos.x=x;pos.z=z;break}}
 yaw=a.heading;pitch=roll=0;py=surfaceY(pos.x,pos.z)+1.7;vy=0;baseCache=null;save();say('You are out of the rover. Press F to get back in')
}
// Probes on wheels. At least three wheels, solid ground, power and a signal.
const wheelsOf=f=>f.set.filter(o=>o.userData.id=='radial wheel'),canRove=f=>f.phase=='Landed'&&!f.floating&&!f.plane&&!!f.rel&&wheelsOf(f).length>2,roving=f=>f===fly&&Math.abs(f.drive||0)>.2;
function roveSpeed(f){const n=wheelsOf(f).length,u=f.set.reduce((a,o)=>a+partUnits(o.userData.id),0);return 14*Math.min(1,Math.sqrt(n*5/Math.max(1,u)))}
function roveStep(f,b,dt,ok){
 if(!canRove(f)){f.drive=0;return}
 const go=ok?(keys.KeyW||keys.NoseUp?1:0)-(keys.KeyS||keys.NoseDown?1:0):0,turn=ok?(keys.KeyA?1:0)-(keys.KeyD?1:0):0,up=f.rel.clone().normalize();
 if(f.throttle>0||f.capacity>0&&f.power<=0){f.drive=0;return}
 const onPlane=v=>v.addScaledVector(up,-v.dot(up)).normalize();
 // Starting off, it goes where you look. A and D then steer it, and the view turns along.
 if(!f.face||f.face.lengthSq()<.5||go&&Math.abs(f.drive||0)<.05&&!turn){const d=new V(0,0,-1).applyQuaternion(camQ);f.face=onPlane(d).lengthSq()>.5?d:onPlane(new V(1,.3,.2))}else onPlane(f.face);
 if(go||turn)f.warp=0;
 if(turn){const a=turn*1.1*dt,q=new T.Quaternion().setFromAxisAngle(up,a);f.face.applyQuaternion(q);f.q.premultiply(q).normalize();if(viewOf(f).scope){f.lookX+=a;f.viewX+=a}}
 const top=roveSpeed(f);f.drive=f.drive||0;f.drive+=(go*top*(go<0?.5:1)-f.drive)*(1-Math.exp(-dt*(go?1.3:3)));if(!go&&Math.abs(f.drive)<.15)f.drive=0;
 if(go)f.power=Math.max(0,f.power-.3*dt);if(!f.drive)return;
 const R=b.r+groundHeight(b,up),ahead=d=>up.clone().addScaledVector(f.face,d/R).normalize(),s=Math.sign(f.drive),nose=ahead(s*(f.size*.5+1)),rise=groundHeight(b,nose)-groundHeight(b,up),next=ahead(f.drive*dt);
 let why='';if(overWater(b,nose))why='Water ahead';else if(rise>(f.size*.5+1)*1.1)why='Too steep. Go around';
 else if(b.name==globeKey()){const l=localAt(nose.clone().multiplyScalar(b.r+groundHeight(b,nose))),c=localAt(up.clone().multiplyScalar(R));if(objs.some(o=>{const q=o.userData.box,in_=p=>p.x>q.min.x-.4&&p.x<q.max.x+.4&&p.z>q.min.z-.4&&p.z<q.max.z+.4;return q&&q.max.y>l.y+.4&&q.min.y<l.y+2&&in_(l)&&!in_(c)}))why='Something is in the way'}
 if(why){if(Math.abs(f.drive)>1)notify(why);f.drive=0;return}
 f.q.premultiply(new T.Quaternion().setFromUnitVectors(up,next)).normalize();onPlane.call(null,f.face);
 // Lean with the slope, but not so far that it could not take off again.
 const e=1.2,g0=groundHeight(b,next),side=next.clone().cross(f.face).normalize(),h=v=>groundHeight(b,next.clone().addScaledVector(v,e/R).normalize()),n=next.clone().multiplyScalar(e*2).addScaledVector(f.face,-(h(f.face)-h(f.face.clone().negate()))).addScaledVector(side,-(h(side)-h(side.clone().negate()))).normalize(),lean=n.angleTo(next);
 if(lean>.3)n.lerp(next,1-.3/lean).normalize();const y=new V(0,1,0).applyQuaternion(uprightQ(f)),off=y.angleTo(n);if(off>1e-4)f.q.premultiply(new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(y,n),Math.min(1,dt*5))).normalize();
 f.rel=next.multiplyScalar(b.r+g0-lowest(f,next.clone().normalize()));f.restQ=null;f.rove=(f.rove||0)+Math.abs(f.drive)*dt
}
// Every wheel turns itself towards the way the probe goes.
function poseWheels(f,dt=1/60){
 const L=f.wheelList&&f.wheelSet===f.set?f.wheelList:(f.wheelSet=f.set,f.wheelList=wheelsOf(f));if(!L.length)return;const v=f===fly?f.drive||0:f.seenDrive||0;
 for(const o of L){const u=o.userData,p=u.pivot;if(!p)continue;if(f.face&&v){const d=f.face.clone().applyQuaternion(uprightQ(f).invert()).applyQuaternion(o.quaternion.clone().invert());p.rotation.y=Math.atan2(-d.x,-d.z)}u.tyre.rotation.x-=v*dt/.3}
}
