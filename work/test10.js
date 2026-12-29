// New land: old bases, towers, landed craft and digs must fit the new ground, and the map must show the real land.
// Run: node --experimental-websocket work/test10.js
const {launch,sleep}=require('./t.js');let bad=0;const ck=(n,ok,x='')=>{console.log((ok?'ok   ':'FAIL ')+n,x);if(!ok)bad++};
(async()=>{const B=await launch(),p=await B.page();try{
 const start=async()=>{await p.js("document.getElementById('sand').click();0");await p.until('!!window.__ev',40000);await sleep(1200)};
 await start();
 // An old save with towers all over the planet, some where the new land has water, plus one landed craft and one dig.
 const info=JSON.parse(await p.ev(`(()=>{const up=new V(0,1,0),pl=[],towers=[];let drowned=0;
  const tower=(u,n)=>{const h=oldLandHeight(u.x*6000,u.y*6000,u.z*6000,6000),q=new T.Quaternion().setFromUnitVectors(up,u).toArray();towers.push(pl.length);for(let k=0;k<4;k++)pl.push(['wall',0,0,0,0,0,null,null,u.clone().multiplyScalar(6000+h+k*2).toArray(),q])};
  for(let i=0;i<4000&&(towers.length<30||drowned<6);i++){const y=1-2*(i+.5)/4000,a=i*2.39996,q=Math.sqrt(1-y*y),u=new V(q*Math.cos(a),y,q*Math.sin(a)),X=u.clone().multiplyScalar(6000);if(oldLandHeight(X.x,X.y,X.z,6000)<1)continue;const w=terrainHeightXYZ(X.x,X.y,X.z,6000)<SEA;if(w?drowned<6:towers.length<24+drowned){tower(u);if(w)drowned++}}
  tower(new V(40,6000,30).normalize());
  const u=new V(.3,.8,-.5).normalize(),h=Math.max(SEA,oldLandHeight(u.x*6000,u.y*6000,u.z*6000,6000)),rel=u.clone().multiplyScalar(6000+h+1);
  const v={id:'t1',name:'Lander',kind:'probe',p:rel.toArray(),v:[0,0,0],q:[0,0,0,1],rel:rel.toArray(),body:'Earth',t:0,phase:'Landed',fuel:50,parts:[{id:'guidance core',p:[0,0,0],q:[0,0,0,1],c:null,tilt:0}]};
  save();const s=JSON.parse(localStorage[KEY]);s.placed=pl;s.vehicles=[v];s.worldV=1;delete s.landV;noSave=true;localStorage[KEY]=JSON.stringify(s);localStorage.t10=JSON.stringify(s);
  return JSON.stringify({key:KEY,towers:towers.length,drowned})})()`));
 console.log('     ',JSON.stringify(info));await p.load();await start();
 const look=()=>p.ev(`(()=>{const T4=[],moved=[];for(let i=0;i<S.placed.length;i+=4){const g=S.placed.slice(i,i+4).map(e=>new V().fromArray(e[8])),u=g[0].clone().normalize(),h=Math.max(SEA,terrainHeightXYZ(u.x*R_EARTH,u.y*R_EARTH,u.z*R_EARTH,R_EARTH));T4.push([g[0].length()-R_EARTH-h,h,Math.max(...[1,2,3].map(k=>Math.abs(g[k].distanceTo(g[k-1])-2)))])}
  const v=vehicles.find(v=>v.id=='t1'),u=v&&v.rel.clone().normalize();return JSON.stringify({n:T4.length,gap:Math.max(...T4.map(t=>Math.abs(t[0]))),low:Math.min(...T4.map(t=>t[1])),bend:Math.max(...T4.map(t=>t[2])),ship:v?v.rel.length()-R_EARTH-Math.max(SEA,terrainHeightXYZ(u.x*R_EARTH,u.y*R_EARTH,u.z*R_EARTH,R_EARTH)):null,landV:S.landV,first:S.placed[0][8]})})()`).then(JSON.parse);
 const a=await look();ck('every tower kept',a.n==info.towers,a.n);ck('towers stand on the new ground',a.gap<.6,a.gap.toFixed(3));ck('towers stay whole',a.bend<.01,a.bend.toFixed(4));ck('landed craft on the ground',a.ship!=null&&Math.abs(a.ship-1)<.05,a.ship);ck('marked as moved',a.landV===5);
 await p.ev('save()');await p.load();await start();const b=await look();ck('not moved twice',Math.hypot(...b.first.map((x,i)=>x-a.first[i]))<.01&&Math.abs(b.gap)<.6);
 // The same towers, now on the land of version 1.4.
 await p.ev(`(()=>{noSave=true;const s=JSON.parse(localStorage[KEY]);landWas=true;const up=new V(0,1,0),pl=[];let wet=0;for(let i=0;i<9000&&pl.length<160;i++){const y=1-2*(i+.5)/9000,a=i*2.39996,q=Math.sqrt(1-y*y),u=new V(q*Math.cos(a),y,q*Math.sin(a)),X=u.clone().multiplyScalar(6000);landWas=false;const now=terrainHeightXYZ(X.x,X.y,X.z,6000)<SEA;landWas=true;const h=terrainHeightXYZ(X.x,X.y,X.z,6000);if(h<0||(now?wet++>12:i%60))continue;for(let k=0;k<4;k++)pl.push(['wall',0,0,0,0,0,null,null,u.clone().multiplyScalar(6000+h+k*2).toArray(),new T.Quaternion().setFromUnitVectors(up,u).toArray()])}landWas=false;s.placed=pl;s.landV=2;localStorage[KEY]=JSON.stringify(s);localStorage.t10n=pl.length/4+' towers, '+Math.min(13,wet)+' in new lakes'})()`);await p.load();await start();const c=await look();ck('bases from 1.4 fit the new lakes',c.gap<.05&&c.bend<.01,await p.js('localStorage.t10n')+' '+JSON.stringify([c.gap,c.low]));
 // Land around the first base is unchanged, and there are no walls in the ground between old and new.
 const g=JSON.parse(await p.ev(`(()=>{let same=0,step=0;for(let i=0;i<4000;i++){const a=i*2.4,d=190*Math.sqrt(i/4000),u=new V(Math.cos(a)*d,6000,Math.sin(a)*d).setLength(6000);if(Math.hypot(u.x-HOME_LAKE[0],u.z-HOME_LAKE[1])>150)same=Math.max(same,Math.abs(terrainHeightXYZ(u.x,u.y,u.z,6000)-oldLandHeight(u.x,u.y,u.z,6000)))}for(let k=0;k<24;k++){let last=null;for(let d=0;d<900;d+=2){const a=k*.2618,u=new V(Math.cos(a)*d,6000,Math.sin(a)*d).setLength(6000),h=terrainHeightXYZ(u.x,u.y,u.z,6000);if(last!=null)step=Math.max(step,Math.abs(h-last)/2);last=h}}return JSON.stringify({same,step})})()`));
 ck('land at the first base nearly unchanged',g.same<4.6,g.same);ck('no steep breaks near home',g.step<1.3,g.step.toFixed(2));
 const t=JSON.parse(await p.ev(`(()=>{let n=0,wet=0,close=0,far=0;for(let f=0;f<6;f++)for(const c of [5,20,33,50,61]){const L=treeList(f,c,c);n+=L.length;for(const t of L)if(t.h<-.95)wet++;if(L.length>500)far++}return JSON.stringify({n,wet,far})})()`));ck('trees grow, on land only, not too many',t.n>300&&!t.wet&&!t.far,JSON.stringify(t));
 // Map: the sharp picture must match the ground you walk on.
 await p.ev("S.items['pocket telemetry']=1;toggleMap();0");await p.until('window.__ev("mapSharp")>1',45000);ck('sharp map arrives',true,await p.ev('mapBodies.Earth.children[0].material.map.image.width')+' wide');
 await p.ev('toggleMap();0');
 // Low keeps a smaller map picture.
 await p.js(`localStorage.le_opts='{"gfx":"low"}';0`);await p.load();await start();await p.ev("S.items['pocket telemetry']=1;toggleMap();0");await p.until('window.__ev("mapSharp>2&&mapBodies.Earth.children[0].material.map.image.width!=512")',45000);const lw=await p.ev('mapBodies.Earth.children[0].material.map.image.width');ck('smaller map on Low',lw==1536,lw);
 // Very old saves, from before the planets grew, still load.
 await p.ev(`(()=>{noSave=true;const s=JSON.parse(localStorage[KEY]);s.placed=[['wall',10,H(10,10),10,0,0]];s.vehicles=[];delete s.worldV;delete s.landV;delete s.frames;localStorage[KEY]=JSON.stringify(s)})()`);await p.load();await start();ck('very old save loads',await p.ev('S.landV')===5&&await p.ev('S.placed.length')==1);
 ck('no errors',!p.errs.length,p.errs[0]||'')}catch(e){console.log('STOPPED',e.message,p.errs.slice(0,2));bad++}
 console.log(bad?bad+' problems':'ALL OK');await B.stop();process.exit(bad?1:0)})();
