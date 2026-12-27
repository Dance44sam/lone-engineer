// Collisions, breaking apart, shrapnel, chain reactions and explosions. Run: node --experimental-websocket work/test13.js
const R_EARTH=68000;
const {launch,sleep}=require('./t.js');let bad=0;const ck=(n,ok,x='')=>{console.log((ok?'ok   ':'FAIL ')+n,x);if(!ok)bad++};
(async()=>{const B=await launch(),p=await B.page();try{
 const start=async()=>{await p.js(`localStorage.le_opts='{"third":true,"gfx":"high"}';document.getElementById('sand').click();0`);await p.until('!!window.__ev',40000);await sleep(1200)};await start();
 const lib=()=>p.ev(`(()=>{
  const ORB=()=>{const r=(R_EARTH+1000),v=Math.sqrt(E.mu/r);return {p:new V(r,0,0),v:new V(0,v,0)}};
  window.L={ORB,clear(){if(fly)leaveFlight();for(const f of [...vehicles])removeVehicle(f);shards.length=0;hitClock=null},
  mk(id,parts,dp,dv,x={}){const o=ORB();return unpackVehicle({id,name:id,kind:'probe',p:o.p.clone().add(new V(...dp)).toArray(),v:o.v.clone().add(new V(...dv)).toArray(),q:[0,0,0,1],rel:null,body:null,t:spaceClock,phase:'Flight',startup:0,orbitTime:0,engineThrottle:0,throttle:0,spin:[0,0,0],target:'Earth',fuel:50,propellant:'fuel',power:100,heat:0,ablator:0,chute:null,chuteK:0,origin:'Earth',sas:true,camIndex:0,auto:null,warp:0,hold:null,high:true,...x,parts:parts.map(([i,y,x2=0])=>({id:i,p:[x2,y,0],q:[0,0,0,1],c:null,tilt:0}))})},
  // Runs the world forward by hand, in steps of dt.
  run(sec,dt=.02){hitClock??=spaceClock;for(let t=0;t<sec-1e-9;t+=dt){spaceClock+=dt;updateVehicles(spaceClock);collide(spaceClock)}},
  ship:[['engine',-2],['tank',-1],['battery',0],['probe core',1]],n:k=>vehicles.filter(f=>f.kind==k).length};paused=true;return 1})()`);await lib();
 const J=c=>p.ev('JSON.stringify((()=>{'+c+'})())').then(JSON.parse);
 let r=await J("L.clear();const a=L.mk('a',L.ship,[-3,0,0],[1,0,0]),b=L.mk('b',L.ship,[0,0,0],[0,0,0]),v0=a.v.clone().multiplyScalar(a.mass).addScaledVector(b.v,b.mass);L.run(6);const v1=a.v.clone().multiplyScalar(a.mass).addScaledVector(b.v,b.mass);return {n:vehicles.length,parts:a.set.length+b.set.length,apart:b.v.x-a.v.x,shards:shards.length}");
 ck('a gentle touch only pushes them apart',r.n==2&&r.parts==8&&r.apart>.05&&!r.shards,JSON.stringify(r));
 r=await J("L.clear();const a=L.mk('a',L.ship,[-4,0,0],[6,0,0]),b=L.mk('b',L.ship,[0,0,0],[0,0,0]);L.run(2);return {craft:vehicles.length,parts:vehicles.reduce((n,f)=>n+f.set.length,0),shards:shards.length,alive:L.n('probe')}");
 ck('a harder hit breaks parts off',r.parts<8&&r.parts>2&&r.shards>0,JSON.stringify(r));
 r=await J("L.clear();const a=L.mk('a',L.ship,[-60,0,0],[90,0,0]),b=L.mk('b',L.ship,[0,0,0],[0,0,0]);L.run(1.5);return {parts:vehicles.reduce((n,f)=>n+f.set.length,0),shards:shards.length}");
 ck('a fast hit wrecks both',r.parts<=4&&r.shards>=14,JSON.stringify(r));
 r=await J("L.clear();L.mk('a',L.ship,[0,-1000,0],[0,480,0]);L.mk('b',L.ship,[0,0,0],[0,0,0]);L.run(4,4);return {parts:vehicles.reduce((n,f)=>n+f.set.length,0),shards:shards.length}");
 ck('very fast hits are not skipped in time warp',r.parts<8&&r.shards>0,JSON.stringify(r));
 r=await J("L.clear();L.mk('a',L.ship,[-30,8,0],[30,0,0]);L.mk('b',L.ship,[0,0,0],[0,0,0]);L.run(2);return {parts:vehicles.reduce((n,f)=>n+f.set.length,0),shards:shards.length}");ck('a near miss is a miss',r.parts==8&&!r.shards,JSON.stringify(r));
 // Chain reaction: a row of craft close together, only the first one is hit.
 r=await J("L.clear();Math.random=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(12345);for(let i=0;i<14;i++)L.mk('s'+i,L.ship,[i%5*5,(i/5|0)*6,(i%2)*4],[0,0,0]);const n0=14*4;L.mk('k',L.ship,[-40,0,0],[80,0,0]);const seen=[];for(let k=0;k<8;k++){L.run(1);seen.push([vehicles.reduce((n,f)=>n+f.set.length,0),shards.length])}return {seen,lostShips:14-vehicles.filter(f=>f.id[0]=='s'&&f.set.length==4).length,debris:L.n('debris')}");
 ck('shrapnel sets off a chain reaction',r.lostShips>=4,JSON.stringify(r));ck('pieces stay within the limits',r.debris<=40&&r.seen.every(x=>x[1]<=220),r.debris+' debris');
 // Shrapnel keeps orbiting, and air cleans it up.
 r=await J("L.clear();const o=L.ORB();spray(o.p,o.v,spaceClock,20,.4);const n0=shards.length;L.run(600,.5);const hs=shards.map(s=>Math.hypot(s.x,s.y,s.z)-R_EARTH);return {n0,n:shards.length,low:Math.round(Math.min(...hs)),high:Math.round(Math.max(...hs))}");ck('shrapnel stays in orbit',r.n==r.n0&&r.low>700,JSON.stringify(r));
 r=await J("L.clear();const o=L.ORB(),v=o.v.clone().multiplyScalar(.8);spray(o.p,v,spaceClock,20,5);const n0=shards.length;L.run(900,.25);return {n0,n:shards.length}");ck('air burns up falling shrapnel',r.n0>9&&r.n==0,JSON.stringify(r));
 r=await J("L.clear();const o=L.ORB();spray(o.p,o.v,spaceClock,9,8);spaceClock+=7300;for(const s of shards)s.t0-=0;hitClock=spaceClock-.02;stepShards(.02,spaceClock);return shards.length");ck('old shrapnel is cleared after two hours',r===0,r);
 // Losing the seat puts the pilot outside in the suit. Losing the controls ends a probe flight.
 const crew="[['light engine',-2],['tank',-1],['battery',0],['control lever',0,1],['pilot seat',1]]";
 r=await J(`L.clear();const a=L.mk('Crew',${crew},[0,0,0],[0,0,0],{kind:'crew'});fly=a;aimView(a);const k=a.set.findIndex(isSeat);breakCraft(a,k,40,new V(5,0,0));const e=fly;return {eva:!!e&&e.kind=='eva',near:e.p.distanceTo(L.ORB().p)<12,said:noticeEl.textContent.slice(0,60)}`);ck('pilot floats free when the seat is lost',r.eva&&r.near,JSON.stringify(r));
 r=await J(`L.clear();const a=L.mk('Crew',${crew},[0,0,0],[0,0,0],{kind:'crew'});fly=a;aimView(a);breakCraft(a,0,9,new V(1,0,0));return {still:fly===a,parts:a.set.length,crew:isCrewed(a)}`);ck('losing an engine leaves you in the seat',r.still&&r.parts<5&&r.crew,JSON.stringify(r));
 r=await J("L.clear();const a=L.mk('P',L.ship,[0,0,0],[0,0,0]);fly=a;aimView(a);breakCraft(a,3,300,new V(1,0,0));return {fly:!!fly,left:vehicles.length,hud:flightUI.style.display}");ck('a destroyed probe brings you back',!r.fly&&r.hud=='none',JSON.stringify(r));
 r=await J("L.clear();const a=L.mk('S',L.ship,[0,0,0],[0,0,0]),e=L.mk('You',[['astronaut',0]],[-3,0,0],[3,0,0],{kind:'eva'});L.run(3);return {parts:a.set.length,here:vehicles.includes(e),shards:shards.length}");ck('astronauts only bump',r.parts==4&&r.here&&!r.shards,JSON.stringify(r));
 // A craft flying into a building.
 r=await J(`L.clear();S.placed=[];for(const o of objs)sc.remove(o);objs=[];const y=H(30,30);for(let i=0;i<9;i++){const e=['wall',30+i%3,y+(i/3|0)*2,30,0,0];S.placed.push(e);spawn(e)}
  const at=globalAt(12,y+3,30),to=globalAt(30,y+3,30).sub(at).normalize(),b=bodyState('Earth',spaceClock);const a=L.mk('Low',L.ship,[0,0,0],[0,0,0]);a.p.copy(b.p).add(at);a.v.copy(b.v).addScaledVector(to,30);a.agl=5;siteT=-9;L.run(1.2);return {gone:!vehicles.includes(a),hurt:S.placed.filter(e=>e[0]=='wall'&&e[11]).length,walls:S.placed.filter(e=>e[0]=='wall').length}`);ck('flying into a building wrecks the craft and marks the wall',r.gone&&r.hurt>0&&r.hurt<=6&&r.walls==9,JSON.stringify(r));
 // Taking off beside your own tower is safe.
 r=await J("const a=L.mk('Up',L.ship,[0,0,0],[0,0,0],{high:false});const b=bodyState('Earth',spaceClock);a.p.copy(b.p).add(globalAt(30,H(30,30)+3,30));a.v.copy(b.v).add(globalAt(30,30,30).normalize().multiplyScalar(12));a.agl=3;const h=hitBuildings(a,.02);removeVehicle(a);return h");ck('your own launch tower is safe',r===false);
 // Dropping a stage under thrust harms neither piece.
 r=await J("L.clear();const a=L.mk('St',[['engine',-4],['tank',-3],['tall decoupler',-2],['engine',-1],['tank',0],['battery',1],['control lever',2],['antenna',2,1],['guidance core',3]],[0,0,0],[0,0,0]);fly=a;aimView(a);separateStage();const n0=vehicles.map(f=>f.set.length).join();L.run(5);const o={n0,n:vehicles.map(f=>f.set.length).join(),shards:shards.length};leaveFlight();return o");ck('dropping a stage is safe',r.n0==r.n&&r.n.includes(',')&&!r.shards,JSON.stringify(r));
 // Pictures and speed.
 await J("L.clear();solarTime=Math.PI*0;const w=L.mk('Watch',L.ship,[0,-14,5],[0,0,0]);fly=w;aimView(w);w.lookY=.05;w.lookX=0;L.t=[L.mk('a',L.ship,[-6,4,0],[9,0,0]),L.mk('b',L.ship,[3,4,0],[-9,0,0])];hitClock=null;for(let t=0;t<60;t++){const a=t*.1;solarTime=t*5;const d=new V(Math.cos(solarTime*.02),Math.sin(solarTime*.02),.25);if(d.x<-.2&&d.y<.3)break}paused=false;return 1");
 for(let i=0;i<40;i++){if(await p.ev('shards.length')>0)break;await sleep(60)}await p.shot('x-1boom.jpg');await sleep(500);await p.shot('x-2after.jpg');await sleep(1500);await p.shot('x-3later.jpg');
 r=await J("L.clear();paused=true;for(let i=0;i<40;i++)L.mk('d'+i,L.ship,[i%8*9,(i/8|0)*9,0],[0,0,0],{kind:'debris'});const o=L.ORB();for(let k=0;k<20;k++)spray(o.p.clone().add(new V(0,0,300)),o.v,spaceClock,24,9);L.run(.2);const t=performance.now();for(let i=0;i<200;i++){spaceClock+=.016;collide(spaceClock)}const c=(performance.now()-t)/200;return {shards:shards.length,craft:vehicles.length,ms:+c.toFixed(2)}");ck('cheap enough with 40 craft and full shrapnel',r.ms<2.5,JSON.stringify(r));
 // Saved and loaded again.
 await J("L.clear();const o=L.ORB();spray(o.p,o.v,spaceClock,10,5);save();return 1");const n=await p.ev('shards.length');await p.load();await start();ck('shrapnel is saved',await p.ev('shards.length')==n,n);
 await p.ev("S.items['pocket telemetry']=1;toggleMap();0");await sleep(1200);ck('map opens with shrapnel on it',await p.ev("mapPaths.children.some(o=>o.isPoints)"));
 ck('no errors',!p.errs.length,p.errs[0]||'')}catch(e){console.log('STOPPED',e.message,p.errs.slice(0,2));bad++}
 console.log(bad?bad+' problems':'ALL OK');await B.stop();process.exit(bad?1:0)})();
