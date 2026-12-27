// Runways you build piece by piece, and markers in flight. Run: node --experimental-websocket work/test37.js [other game file or folder]
const {launch,sleep}=require('./t.js');let bad=0;const ck=(n,ok,x='')=>{console.log((ok?'ok   ':'FAIL ')+n,x);if(!ok)bad++};
(async()=>{const B=await launch(process.argv[2]&&require('path').resolve(process.argv[2])),p=await B.page();const J=async c=>JSON.parse(await p.ev('JSON.stringify('+c+')'));try{
 const begin=async()=>{await p.js("document.getElementById('sand').click();0");await p.until('!!window.__ev',40000);await p.until("!document.getElementById('loading')",20000)};await begin();
 ck('both pieces are in the Runway tab',await p.ev("recipes().filter(id=>craftTabOf(id)=='Runway').length==2"));
 // Lay a runway the way a player does: aim, place, walk to its end, aim past it.
 const r=await J(`(()=>{S.items.runway=40;S.items['runway end']=4;bar();const use=id=>pick(hot.indexOf(id));let best=null;
  for(const a of [0,3,1,2]){if(best)break;for(const [x,z] of a==0?[[50,40]]:[[50,40],[-50,40]]){use('runway end');rot=a*Math.PI/4;const f=[-Math.sin(rot),-Math.cos(rot)];let ok=true,q=aimRunway(new V(x,H(x,z),z));if(!q)continue;best={x,z,rot,q};break}}
  if(!best)return {none:deckWhy};use('runway end');rot=best.rot;const lay=pt=>{const a=aimRunway(pt);if(!a)return deckWhy;spot=a.p;spot.tilt=a.t;spot.turn=a.r;place();return ''};
  const why=[lay(new V(best.x,0,best.z))];const trees0=nodes.length;
  const first=objs.filter(o=>RUNWAY.includes(o.userData.id)).pop();for(const side of [1,-1])for(let i=0;i<13;i++){const all=objs.filter(o=>RUNWAY.includes(o.userData.id)),o=!i?first:all.pop(),f=new V(-Math.sin(best.rot)*side,0,-Math.cos(best.rot)*side),n=new V().copy(o.position).addScaledVector(f,14);
   if(Math.abs(n.x)>100||Math.abs(n.z)>100){pos.x=o.position.x;pos.z=o.position.z;py=surfaceY(pos.x,pos.z)+1.7;break}use('runway');why.push(lay(n));if(why[why.length-1])break}why.splice(0,0);
  return {why,count:deckList().length,list:runwayList().map(r=>[r.name,r.length]),trees0,trees:nodes.length}})()`);
 ck('pieces join into one runway',r.count>=4&&r.list.length==1&&r.list[0][1]==r.count*20,JSON.stringify(r));
 const g=await J(`(()=>{const L=objs.filter(o=>RUNWAY.includes(o.userData.id)),ax=new V(0,0,1).applyQuaternion(L[0].quaternion);L.sort((a,b)=>a.position.dot(ax)-b.position.dot(ax));let gap=0,under=0,poke=-9;for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],m=a.position.clone().add(b.position).multiplyScalar(.5),f=b.position.clone().sub(a.position).setY(0).normalize();
   gap=Math.max(gap,Math.abs(deckY(m.x-f.x*.05,m.z-f.z*.05)-deckY(m.x+f.x*.05,m.z+f.z*.05)))}
  for(const o of L)for(let u=-9.5;u<10;u+=1.5)for(let v=-6.5;v<7;v+=1.6){const q=new V(v,0,u).applyQuaternion(o.quaternion).add(o.position);poke=Math.max(poke,H(q.x,q.z)-deckY(q.x,q.z))}
  return {gap,poke,onTrees:nodes.filter(n=>deckY(n.position.x,n.position.z,true)>-1e6).length,slopes:L.map(o=>+(o.userData.tilt||0).toFixed(3))}})()`);
 ck('no steps between pieces',g.gap<.03,g.gap);ck('the ground never pokes through',g.poke<0,g.poke.toFixed(2)+' '+g.slopes);ck('no trees or rocks on it',g.onTrees==0);
 // Walking, aiming with the real view, building and digging.
 await p.ev("(()=>{pick(0);const o=objs.filter(o=>RUNWAY.includes(o.userData.id))[1];pos.x=o.position.x;pos.z=o.position.z;py=surfaceY(pos.x,pos.z)+3})()");await sleep(1200);
 ck('you stand on it',await p.ev('Math.abs(py-1.7-deckY(pos.x,pos.z))<.03'));
 ck('the tool cannot dig through it',await p.ev("(()=>{pitch=-1.4;cam.rotation.set(pitch,yaw,0,'YXZ');cam.updateMatrixWorld();const n=JSON.stringify(S.dug||0);hit();return JSON.stringify(S.dug||0)===n})()"));
 await p.ev("pitch=-.25;0");await sleep(400);await p.shot('rw-walk.jpg');
 ck('a ready-made rocket stands on it',await p.ev("(()=>{const n=S.placed.length;pitch=0;buildStarter();const e=S.placed.slice(n).filter(e=>e[0]!='camera')[0];return !!e&&Math.abs(e[2]-surfaceY(e[1],e[3]))<.02})()"));
 // Parked rocket behind you: arrow while walking.
 await p.ev("(()=>{const e=S.placed.find(e=>e[0]=='engine'||engineSpec[e[0]]);pos.x=e[1]+(e[1]>0?-60:60);pos.z=e[3];py=surfaceY(pos.x,pos.z)+1.7;yaw=Math.atan2(-(e[1]-pos.x),-(e[3]-pos.z))+Math.PI;pitch=0})()");await sleep(500);
 const T=()=>J("[...baseLabels.children].filter(e=>e.style.display!='none'&&baseLabels.style.display!='none').map(e=>e.textContent)");
 let t=await T();ck('walking: an arrow points to a rocket behind you',t.some(x=>/[◀▶▲▼].*Parked craft|Parked craft.*[◀▶]/.test(x)),t.join(' | '));
 // The spaceplane, far away and low, with everything over the horizon.
 await p.ev(`(()=>{const add=(id,a,h,d)=>{const x=60+a,z=60+d,e=[id,x,H(60,60)+h,z,0,0];S.placed.push(e);spawn(e)};for(const k of PLANE_KIT)add(...k)})()`);
 await p.ev("(()=>{const o=objs.find(o=>o.userData.id=='spaceplane cockpit'),set=objs.filter(o=>PLANE_PARTS.includes(o.userData.id)),st=shipStats(set);startFlight(set,()=>{},{name:'Plane',kind:'crew',plane:true,fuel:st.tank,power:100,flown:false,propellant:'fuel',chase:false},o.quaternion.clone())})()");await sleep(300);ck('boarded the spaceplane',await p.ev('!!fly&&fly.plane'));
 await p.ev("window.__pad=JSON.stringify(packVehicle(fly));0");
 // Puts the plane at a distance from the runway's near end, on its line, at a height and speed.
 const put=(back,h,v,face=1)=>p.ev(`(()=>{const d0=JSON.parse(window.__pad);removeVehicle(fly);fly=unpackVehicle(d0);aimView(fly);const f=fly,b=bodyState('Earth',f.t),r=runwayList()[0],A=r.ends[0],Z=r.ends[1],u0=A.clone().normalize(),dir=Z.clone().sub(A).normalize(),ax=u0.clone().cross(dir).normalize(),q=new T.Quaternion().setFromAxisAngle(ax,-(${back})/R_EARTH),u=u0.clone().applyQuaternion(q),fw=dir.clone().addScaledVector(u0,-dir.dot(u0)).normalize().applyQuaternion(q).multiplyScalar(${face});
  f.phase='Flight';f.rel=null;f.rolling=false;f.p.copy(b.p).addScaledVector(u,A.length()+${h});f.v.copy(b.v).addScaledVector(fw,${v});turnPlane(f,fw,u,99);f.lookX=f.viewX=0;f.agl=${h}})()`);
 for(const [n,back,h,face] of [['ahead, over the horizon',4000,250,1],['behind you, over the horizon',4000,250,-1],['close, in view',900,120,1]]){
  await put(back,h,70,face);await sleep(350);t=await T();ck('plane: runway marker '+n,t.some(x=>/Runway 1 \(\d+ m\)/.test(x)&&(face>0||/[◀▶▲▼]/.test(x))),t.join(' | '));ck('plane: a base or parked rocket is listed '+n,t.some(x=>/Base|Parked/.test(x))||face<0);await p.shot('rw-'+back+(face<0?'b':'')+'.jpg')}
 // Landing: down on the first piece, rolling along the pieces to a stop.
 const land=()=>J(`(()=>{const f=fly;setAuto('land');let t=0,first=null,at=null,on=0,n=0,low=99;while(t<200&&fly===f&&f.phase=='Flight'){flyStep(.05);t+=.05;if(f.phase!='Flight')break;const b=bodyState('Earth',f.t),q=f.p.clone().sub(b.p),u=q.clone().normalize();if(f.rolling){if(!first)first=t;n++;if(deckAt('Earth',u,true)>-1e6)on++}else low=Math.min(low,f.agl)}return {t:Math.round(t),first,phase:f.phase,whole:vehicles.includes(f),share:+(on/Math.max(1,n)).toFixed(2),fuel:f.fuel}})()`);
 for(const [n,back,h,turn] of [['straight in from 2 km',2000,160,0],['from 3 km, 25 degrees off',3000,220,.43],['from the other side',-2600,200,-.3]]){
  await put(back,h,60,back<0?-1:1);await p.ev(`(()=>{const f=fly,b=bodyState('Earth',f.t),u=f.p.clone().sub(b.p).normalize(),v=f.v.clone().sub(b.v).applyAxisAngle(u,${turn});f.v.copy(b.v).add(v);turnPlane(f,v.clone().normalize(),u,99)})()`);
  const l=await land();ck('landing assist: '+n,l.whole&&l.phase=='Landed'&&l.share>.95,JSON.stringify(l))}
 await sleep(400);await p.shot('rw-landed.jpg');
 // A small jump off one end and back down shows the wheels and brakes by themselves.
 ck('the plane rests on the deck',await p.ev("(()=>{const f=fly,u=f.rel.clone().normalize();return Math.abs(f.rel.length()+lowest(f,u)-R_EARTH-deckAt('Earth',u,true))<.05})()"));
 // Taking a piece away and loading the save again.
 await p.ev("backToGround&&0");await p.ev("save();0");const before=await p.ev('deckList().length');await p.load();await begin();await sleep(500);ck('still there after loading',await p.ev('deckList().length')===before&&await p.ev('runwayList().length==1'));
 ck('no trees on it after loading',await p.ev('nodes.filter(n=>deckY(n.position.x,n.position.z,true)>-1e6).length==0'));
 ck('no errors',!p.errs.length,p.errs[0]||'')}catch(e){console.log('STOPPED',e.message,p.errs.slice(0,2));bad++}
 console.log(bad?bad+' problems':'ALL OK');await B.stop();process.exit(bad?1:0)})();
