// The planets on the map: tiles that sharpen as you zoom in, heights, the closest zoom, and Aurora's new land with old bases on it. Run: node --experimental-websocket work/test89.js [standalone]
const {launch,sleep}=require('./t.js'),path=require('path');const app=process.argv[2]=='standalone',tag=app?'a':'w';let bad=0;const ck=(n,ok,x='')=>{if(!ok)bad++;console.log(ok?'ok  ':'FAIL',n,typeof x=='string'?x:JSON.stringify(x))};
(async()=>{const B=await launch(app?path.join(__dirname,'../standalone'):undefined),p=await B.page();try{
 const start=async()=>{await p.js("document.getElementById('sand').click();0");await p.until("!!window.__ev&&!document.getElementById('loading')",60000);await sleep(200)};
 const J=c=>p.ev('JSON.stringify((()=>{try{'+c+'}catch(e){return {err:e.message,at:(e.stack||"").slice(0,300)}}})()??null)').then(JSON.parse);let r;
 const calm=async()=>{for(let i=0;i<150;i++){if(await p.ev('!mapLand.asked&&!mapLand.want.length&&!mapLand.busy.size'))return;await sleep(100)}};
 await p.js(`localStorage.le_opts='{"gfx":"high","sound":false}';0`);await start();
 r=await J("return {names:WORLDS.map(w=>w.name).join(),zog:JSON.stringify(SKY).includes('Zog')}");ck('Zog is gone',r.names=='Earth,Moon,Aurora,Ember,Sirocco,Mire'&&!r.zog,r);
 // Aurora
 r=await J("const w=WORLDS[worldId('Aurora')],h=[];for(let i=0;i<4000;i++){const y=1-2*(i+.5)/4000,a=i*2.39996,q=Math.sqrt(1-y*y);h.push(terrainHeightXYZ(q*Math.cos(a)*w.r,y*w.r,q*Math.sin(a)*w.r,w.r))}const flat=h.filter(v=>Math.abs(v-FLAT)<1).length/h.length;return {flat:+flat.toFixed(2),top:Math.round(Math.max(...h)),low:Math.round(Math.min(...h))}");
 ck('Aurora has flat ice and high hills',r.flat>.2&&r.flat<.6&&r.top>200&&r.low>=-25,r);
 // The map
 await p.ev("S.items['pocket telemetry']=1;toggleMap();0");await p.until('window.__ev("mapLand.worlds.Earth.ready")',30000);
 for(const n of ['Earth','Moon','Aurora','Ember','Sirocco','Mire']){
  await p.ev(`focusMap('${n}');mapDist=mapGround()*2.6;drawMap();0`);await calm();const far=await J("const w=mapLand.worlds[mapFocus];return {ready:w.ready,ball:w.ball.visible,shown:w.group.children.filter(o=>o.visible).length}");
  await p.ev("for(let i=0;i<60;i++)zoomMap(.8);0");await calm();
  const near=await J(`const w=mapLand.worlds[mapFocus],q=mapCamera.position.clone().multiplyScalar(E.r),u=q.clone().normalize(),h=terrainHeightXYZ(u.x*w.r,u.y*w.r,u.z*w.r,w.r);let deep=0,bad=0;const walk=k=>{if(k.mesh&&k.mesh.visible){deep=Math.max(deep,k.level);const P=k.dir.clone().multiplyScalar(w.r),g=terrainHeightXYZ(P.x,P.y,P.z,w.r),m=k.mesh.position;if(!(Math.abs(m.length()*E.r-w.r)<1))bad++}(k.kids||[]).forEach(walk)};w.roots.forEach(walk);return {above:Math.round(q.length()-w.r-Math.max(h,w.b.name=='Earth'?SEA:-99)),deep,max:w.deep,cell:+(2*w.r/2**deep/(mapLand.t-1)).toFixed(1),bad,n:mapLand.count}`);
  ck(n+' is sharp far away and close up',far.ready&&!far.ball&&far.shown>5&&near.above>100&&near.above<1500&&near.cell<4&&!near.bad,{far,near});
 }
 // The ground on the map is the ground you walk on.
 r=await J("const w=mapLand.worlds.Mire;return {off:mapLand.off,ready:w.ready}");ck('the helpers never stopped',!r.off&&r.ready,r);
 r=await J("focusMap('Earth');mapDist=mapGround()+MAP_LOW;zoomMap(1.25);const d=mapDist-mapGround();return {grew:+(d/MAP_LOW).toFixed(2)}");ck('zooming goes by the height above the ground',Math.abs(r.grew-1.25)<.02,r);
 const n0=await p.ev('mapLand.count');await p.ev('toggleMap();0');r=await J("return {n:mapLand.count,open:mapOpen}");ck('closing the map frees the small tiles',!r.open&&r.n<=180&&r.n<n0,{n0,...r});
 await p.ev('toggleMap();0');await calm();r=await J("return {ball:mapLand.worlds.Earth.ball.visible,shown:mapLand.worlds.Earth.group.children.filter(o=>o.visible).length}");ck('it opens again at once',!r.ball&&r.shown>0,r);await p.ev('toggleMap();0');
 ck('no errors',!p.errs.length,p.errs[0]||'');
 // A base from before: two walls and a landed probe on Aurora, a craft aimed at Zog.
 r=await J("noSave=true;save();const s=JSON.parse(localStorage[KEY]),i=worldId('Aurora'),R=WORLDS[i].r,u=new V(.3,.5,.81).normalize(),q=new T.Quaternion().setFromUnitVectors(new V(0,1,0),u);landWas=12;const h=terrainHeightXYZ(u.x*R,u.y*R,u.z*R,R);landWas=false;s.placed=[0,2].map(k=>['wall',0,0,0,0,i,null,null,u.clone().multiplyScalar(R+h+k).toArray(),q.toArray()]);const mk=(o)=>({id:'a',name:'A',kind:'probe',p:[7000,0,0],v:[0,0,0],q:q.toArray(),rel:null,body:null,t:0,phase:'Flight',startup:3,orbitTime:0,engineThrottle:0,throttle:0,spin:[0,0,0],fuel:1,propellant:'fuel',power:10,heat:0,ablator:0,chute:null,chuteK:0,origin:'Earth',parts:[{id:'probe core',p:[0,0,0],q:[0,0,0,1],c:null,tilt:0}],...o});s.vehicles=[mk({rel:u.clone().multiplyScalar(R+h+.5).toArray(),body:'Aurora',phase:'Landed'}),mk({id:'b',name:'B',target:'Zog',p:[E.r+3000,0,0],v:[0,0,-Math.sqrt(E.mu/(E.r+3000))]})];s.landV=5;localStorage[KEY]=JSON.stringify(s);return 1");
 await p.load();await start();
 r=await J("const i=worldId('Aurora'),R=WORLDS[i].r,at=v=>v.length()-R-terrainHeightXYZ(v.x/v.length()*R,v.y/v.length()*R,v.z/v.length()*R,R),w=S.placed.map(e=>new V().fromArray(e[8])),a=vehicles.find(v=>v.id=='a'),b=vehicles.find(v=>v.id=='b');return {v:S.landV,gap:at(w[0]),apart:w[0].distanceTo(w[1]),h:w[0].length()-R,ship:a&&at(a.rel),near:a&&a.rel.distanceTo(w[0]),target:b&&b.target}");
 ck('an old base on Aurora stands on flat ice, whole',r.v===6&&Math.abs(r.gap)<.05&&Math.abs(r.apart-2)<.01&&Math.abs(r.h-(-20))<1.5,r);ck('the landed probe came along',Math.abs(r.ship)<1.2&&r.near<4,r);ck('nothing aims at Zog any more',r.target=='Moon',r);
 // On Low
 await p.js(`localStorage.le_opts='{"gfx":"low","sound":false}';0`);await p.load();await start();await p.ev("S.items['pocket telemetry']=1;toggleMap();mapDist=mapGround()+MAP_LOW;drawMap();0");await p.until('window.__ev("mapLand.worlds.Earth.ready")',40000);await calm();
 r=await J("const g=mapLand.worlds.Earth.group.children.filter(o=>o.visible);return {t:mapLand.t,shown:g.length,tris:g.length*g[0].geometry.index.count/3}");ck('Low draws few triangles',r.shown<420&&r.tris<300000,r);
 ck('no errors after loading',!p.errs.length,p.errs[0]||'');
}catch(e){console.log('STOPPED',e.message,(p.errs||[]).slice(0,2));bad++}
console.log(bad?bad+' problems':'ALL OK');await B.stop();process.exit(bad?1:0)})();
