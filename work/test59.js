// Bigger Earth, science for reaching space, Aurora around the sun, trips there, burns without contact, old saves. Run: node --experimental-websocket work/test59.js [standalone]
const {launch,sleep}=require('./t.js'),path=require('path');let bad=0;const ck=(n,ok,x='')=>{console.log((ok?'ok   ':'FAIL ')+n,typeof x=='object'?JSON.stringify(x):x);if(!ok)bad++};
(async()=>{const B=await launch(process.argv[2]=='standalone'?path.join(__dirname,'../standalone'):undefined),p=await B.page();try{
 await p.js(`localStorage.le_opts='{"third":true,"gfx":"low","sound":false}';document.getElementById('sand').click();0`);await p.until('!!window.__ev',40000);await p.until("!document.getElementById('loading')",20000);await sleep(300);
 const J=c=>p.ev('JSON.stringify((()=>{try{'+c+'}catch(e){return {err:e.message+(e.stack||"").slice(0,300)}}})())').then(JSON.parse);let r;
 await J(`paused=true;S.comm=0;opts.autostage=true;window.L={
  mk(ids,b,h,o={}){for(const f of [...vehicles])removeVehicle(f);let y=0;const H=ids.reduce((a,i)=>a+partH(i),0),parts=ids.map(i=>{const q={id:i,p:[0,y-H/2,0],q:[0,0,0,1],c:null,tilt:0};y+=partH(i);return q});const u=o.up||globalAt(20,0,-20).normalize(),w=bodyState(b,spaceClock),R=w.r+h,s=new V(0,0,1).cross(u).normalize();const f=unpackVehicle({id:'t'+Math.random(),name:'T',kind:'probe',p:u.clone().multiplyScalar(R).add(w.p).toArray(),v:(o.climb?u.clone().multiplyScalar(o.climb):s.clone().multiplyScalar(Math.sqrt(w.mu/R))).add(w.v).toArray(),q:new T.Quaternion().setFromUnitVectors(new V(0,0,-1),o.climb?u:s).toArray(),rel:null,body:null,t:spaceClock,phase:'Flight',startup:0,orbitTime:0,engineThrottle:0,throttle:0,spin:[0,0,0],target:o.target||'Earth',fuel:9999,propellant:'fuel',power:100,heat:0,ablator:0,chute:null,chuteK:0,origin:o.origin||'Earth',sas:true,camIndex:0,auto:null,warp:0,hold:null,parts});f.fuel=o.fuel??f.tank;f.ablator=f.shields*100;fly=f;aimView(f);return f},
  run(n){const f=fly;let k=0;while(fly===f&&f.auto&&k++<n)flyStep(.05);return k}};return 1`);
 const core=['battery','control lever','probe core','antenna'];
 for(const [n,ids] of [['a strong rocket',['heavy engine','jumbo tank',...core]],['a weaker rocket',['engine','large tank',...core]]]){
  r=await J(`const f=L.mk(${JSON.stringify(ids)},'Earth',groundHeight(E,globalAt(20,0,-20).normalize())+${n=='a strong rocket'?15:40},{climb:${n=='a strong rocket'?4:22}}),d=sumUp(dvLeft(f));f.auto='orbit';L.run(4000);return {used:Math.round(d-sumUp(dvLeft(f))),pe:Math.round(orbitInfo(f).pe),alive:fly===f}`);ck(n+' needs 1000 m/s or a little more',r.alive&&r.used>=995&&r.used<1300&&r.pe>700,r)}
 r=await J("const a=climbCost(E,2),b=climbCost(E,1.1);return {a,b,L:tripCosts(E).map(x=>x[0])}");ck('the flight check asks more of weak engines',r.a>=1000&&r.b>r.a+80&&r.L.some(x=>/Aurora/.test(x)),r);
 // Science for space, once for each craft. In the sandbox it is not needed.
 r=await J("const was=SB;let o={};const f=L.mk(['probe core','antenna'],'Earth',900);f.spaced=false;S.space=0;S.inv.science=0;return {sb:SB,keep:KEEP.includes('spaced')}");ck('a craft remembers that it was in space',r.keep,r);
 // Aurora
 r=await J("const a=bodyState('Aurora',0),b=bodyState('Aurora',4e5),s=bodyState('Sun',0),s2=bodyState('Sun',4e5);return {d:Math.round(a.p.distanceTo(s.p)/1e5),d2:Math.round(b.p.distanceTo(s2.p)/1e5),e:Math.round(s.p.length()/1e5),moved:a.p.clone().sub(s.p).angleTo(b.p.clone().sub(s2.p))}");ck('Aurora goes around the sun, twice as far out as Earth',r.d==160&&r.d2==160&&r.e==80&&r.moved>.05,r);
 r=await J("const f=L.mk(['engine','large tank','battery','control lever','probe core','antenna'],'Earth',900,{target:'Aurora'});const go=planTrip(f);return {go,wait:f.stopAt?Math.round(f.stopAt.t-f.t):null,node:f.node&&f.node.d}");ck('the planner waits for the right moment, or has a burn ready',r.wait>0||r.node,r);
 r=await J("const f=fly;if(f.stopAt){const t=f.stopAt.t;f.stopAt=null;f.warp=0;spaceClock=t;const w=bodyState('Earth',t),g=f.p.clone().normalize(),R=E.r+900;f.t=t}const ok=planTrip(f);return {ok,d:f.node&&Math.round(Math.hypot(...f.node.d)),legs:way?.plan?.legs.map(l=>l.b.name)}");ck('then it finds a burn to Aurora',r.d>250&&r.d<450,r);
 // Burns without contact
 r=await J("S.comm=1;net=null;if(!mapOpen)toggleMap();const f=L.mk(['engine','tank','battery','control lever','probe core','antenna'],'Moon',300,{target:'Earth',up:bodyState('Moon',spaceClock).p.clone().normalize()});net=null;f.node={t:f.t+60,d:[20,0,0]};planSig='';planUI(true);const b=[...document.querySelectorAll('#mapPlan button')].find(x=>/Remove the burn/.test(x.textContent)),lost=noSignal(f);b?.click();return {lost:!!lost,there:!!b,gone:!f.node,text:document.getElementById('mapPlan').textContent.slice(0,90)}");ck('a burn can be removed without contact',r.lost&&r.there&&r.gone,r);
 await J("if(mapOpen)toggleMap();S.comm=0;return 1");
 // Far away everything is drawn from the camera, and put back afterwards.
 r=await J("L.mk(['probe core','antenna'],'Moon',300);drawScene(0);return {p:sc.position.length(),cam:U.aCam.value.distanceTo(cam.position)}");ck('the scene is back in its place after drawing',r.p===0&&r.cam===0,r);
 ck('no errors',!p.errs.length,p.errs[0]||'');
 // Outside the sandbox: science for space, and an old save.
 const q=await B.page();await q.js(`localStorage.le_opts='{"third":true,"gfx":"low","sound":false}';0`);
 await sleep(300);const old={t:3,placed:[['wall',0,0,0,0,0,null,null,[0,6010,0],[0,0,0,1]],['wall',0,0,0,0,0,null,null,[0,6012,0],[0,0,0,1]]],items:{},inv:{wood:1,stone:1,science:0},worldV:1,landV:4,gravE:9,
  vehicles:[{id:'v1',name:'Old probe',kind:'probe',p:[6800,0,0],v:[0,220,0],q:[0,0,0,1],rel:null,body:null,t:0,phase:'Flight',fuel:3,parts:[{id:'probe core',p:[0,0,0],q:[0,0,0,1],c:null,tilt:0}]}]};
 await q.js(`localStorage.lone=${JSON.stringify(JSON.stringify(old))};0`);await q.load();await sleep(300);await q.js("document.getElementById('contB').click();0");await sleep(400);await q.js("window.__ev||document.querySelector('.mpWorld button')?.click();0");await q.until('!!window.__ev',40000);await q.until("!document.getElementById('loading')",20000);await sleep(500);
 const K=c=>q.ev('JSON.stringify((()=>{try{'+c+'}catch(e){return {err:e.message+(e.stack||"").slice(0,300)}}})())').then(JSON.parse);
 r=await K("paused=true;const w=S.placed.map(e=>vec(e[8])),f=vehicles[0];return {sb:SB,v:S.landV,gap:w[1].distanceTo(w[0]),high:Math.round(w[0].length()),ground:Math.round(E.r+groundHeight(E,w[0].clone().normalize())),n:vehicles.length,pe:f&&Math.round(orbitInfo(f).pe),alive:!!f}");
 ck('an old base stands on the bigger Earth',!r.sb&&r.v==6&&Math.abs(r.gap-2)<.01&&Math.abs(r.high-r.ground)<60,r);ck('an old craft is in a safe orbit',r.alive&&r.pe>800,r);
 r=await K("S.space=0;S.inv.science=0;const f=vehicles[0];f.origin='Earth';f.spaced=false;reachSpace(f);const a=S.inv.science;return a");
 ck('the first craft in space gives 10 science',r==10,r);
 r=await K("const f=vehicles[0];const g=unpackVehicle({...packVehicle(f),id:'two',spaced:false});reachSpace(g);const a=S.inv.science;return {a,saved:packVehicle(f).spaced}");ck('the next one gives 3, and it is remembered',r.a==13&&r.saved===true,r);
 ck('no errors with the old save',!q.errs.length,q.errs[0]||'');
 }catch(e){console.log('STOPPED',e.message,p.errs.slice(0,2));bad++}
 console.log(bad?bad+' problems':'ALL OK');await B.stop();process.exit(bad?1:0)})();
