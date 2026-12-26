const fs=require('fs'),p=__dirname+'/base.html';let s=fs.readFileSync(p,'utf8');
const r=(a,b,n=1)=>{const c=s.split(a).length-1;if(c!==n)throw Error(c+' matches: '+a.slice(0,90));s=s.split(a).join(b)};
r("function aero(f,b,dist,step){",`// ---- Air turns a craft. Every part is pushed where the air meets it, around the point where the craft balances, and the heavy end leads.
// Steering works against that. What it can hold depends on reaction wheels, running engines and the size of the craft.
const DENSE={engine:1.8,'light engine':1.6,'heavy engine':1.9,'heat shield':2.6,'wide heat shield':2.6,battery:1.5,'reserve battery':1.5,'pilot seat':1.3,'reaction wheel':1.6,parachute:.5,antenna:.35,'solar panel':.4,'solar array':.5,beam:.5,nose:.6,'science sensor':.8};
function airTorque(f,rel,v,rho){
 const mq=modelQ(f),d=rel.clone().multiplyScalar(1/v).applyQuaternion(mq.clone().invert()),fill=f.tank?f.fuel/f.tank:0;
 if(!f.airSet||f.airSet.set!==f.set||f.airSet.length!==f.set.length){f.airSet=f.set.map(o=>{const id=o.userData.id,h=partH(id),w=partHalf(id)*2;return {c:new V(0,h/2,0).applyQuaternion(o.quaternion).add(o.position),y:new V(0,1,0).applyQuaternion(o.quaternion),h,w,u:Math.max(.05,partUnits(id))*(DENSE[kin(id)]||1),tank:!!tankSpec[id],k:id=='fins'?5:id=='wing panel'?3:1}});f.airSet.set=f.set}
 const L=f.airSet,com=new V(),M=new V(),x=new V();let m=0,I=0,lead=L[0],most=-1e9;
 for(const a of L){const u=a.u*(a.tank?.35+1.15*fill:1);com.addScaledVector(a.c,u);m+=u;const q=a.c.dot(d);if(q>most){most=q;lead=a}}com.multiplyScalar(1/m);
 for(const a of L){const u=a.u*(a.tank?.35+1.15*fill:1),along=Math.abs(a.y.dot(d)),area=(a===lead?along*a.w*a.w:along*a.w*a.w*.15)+Math.sqrt(Math.max(0,1-along*along))*a.w*a.h*a.k;x.copy(a.c).sub(com);I+=u*(x.lengthSq()+.2);M.add(x.cross(d).multiplyScalar(-area))}
 I=Math.max(.03,I/8);
 // A bare capsule always wants its heat shield in front.
 if(f.exposed&&!f.engines)M.copy(new V(0,-1,0)).cross(d).multiplyScalar(I*1.4);
 return {w:M.applyQuaternion(mq).multiplyScalar(.0022*rho*v*v/I),I}
}
function airTurn(f,rel,v,rho,step){
 const was=f.qWas,own=f.kind!='debris'&&f.capacity>0&&f.power>0;f.qWas=null;f.pushed=0;let w,I=1;
 if(f.plane){const n=new V(0,0,-1).applyQuaternion(f.q);w=n.cross(rel).multiplyScalar(1/v*.0022*rho*v*v*.5)}else ({w,I}=airTorque(f,rel,v,rho));
 // Close to lined up with the air there is little left to push on, whatever the speed.
 const nose=new V(0,0,-1).applyQuaternion(f.q),off=nose.cross(rel).length()/v,T=Math.min(w.length(),8*Math.max(.04,off));if(T<1e-4)return;w.normalize();
 const wheels=f.set.reduce((n,o)=>n+(kin(o.userData.id)=='reaction wheel'?1:0),0),C=own?(f.has?.brain?.12+(.55+wheels*1.1)/Math.max(.2,I):0)+(f.fuel>0&&f.engines?1.9*f.engineThrottle:0)+(f.recover||f.auto=='land'?1.5:0)+(f.plane?.0022*rho*v*v*.36:0):0,k=T/Math.max(C,1e-6);
 if(was&&f===fly){
  // Turning into the wind costs strength. Turning with it is free.
  const dq=f.q.clone().multiply(was.clone().invert());if(dq.w<0)dq.set(-dq.x,-dq.y,-dq.z,-dq.w);
  if(dq.x*w.x+dq.y*w.y+dq.z*w.z<0)f.q.copy(new T_Q().slerp(dq,1/(1+k*k*k)).multiply(was)).normalize()
 }
 const free=f===fly&&own&&f.sas===false&&!f.auto&&!f.steering?T*.5:0,over=Math.max(free,T-C);
 if(over>0){
  const last=f.airAxis,flip=last&&last.dot(w)<0;f.airCut=flip?Math.max(.05,(f.airCut||1)*.5):Math.min(1,(f.airCut||1)*1.15);f.airAxis=w.clone();
  f.q.premultiply(new T_Q().setFromAxisAngle(w,Math.min(1.7,over*.6)*step*f.airCut)).normalize();f.pushed=Math.min(1,over/T);
  if(f===fly&&own&&f.pushed>.25&&off>.25&&(f.steering||f.holding||f.auto)&&f.t>(f.airTold||0)){f.airTold=f.t+45;notify('The air is stronger than your steering here, and turns the craft. Reaction wheels and running engines help')}
 }
}
const T_Q=T.Quaternion;
function aero(f,b,dist,step){`);
r("const rel=f.v.clone().sub(b.v),v=rel.length();if(v<.01)return false;\n const nose=","const rel=f.v.clone().sub(b.v),v=rel.length();if(v<.01)return false;\n if(!f.ghost&&!f.unguided&&!f.dock&&!f.rolling&&f.chute!='open'&&v>8&&rho>.0004)airTurn(f,rel,v,rho,step);\n const nose=");
r("  if(f.auto)autopilot(f,b,step);\n  if(still)f.startup","  f.qWas=still?null:f.q.clone();if(f.auto)autopilot(f,b,step);\n  if(still)f.startup");
r("add('SAS modes: keys 1 to 0","add('Air: at high speed the air turns a craft so its heavy end leads. Steering can only hold against it up to a point, and in a fast reentry the air wins. Reaction wheels and running engines make steering stronger, big craft are harder to hold, and fins at the back keep the nose in front.');\nadd('SAS modes: keys 1 to 0");
fs.writeFileSync(p,s);console.log('patched')
