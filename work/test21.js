// Deep digging: bedrock at 30 m, dry pits below the water line, small saves. Run: node --experimental-websocket work/test21.js
const {launch,sleep}=require('./t.js');let bad=0;const ck=(n,ok,x='')=>{console.log((ok?'ok   ':'FAIL ')+n,x);if(!ok)bad++};
(async()=>{const B=await launch(process.argv[2]),p=await B.page();try{const start=async()=>{await p.js("document.getElementById('sand').click();0");await p.until('!!window.__ev',40000);await sleep(1200)};
 await p.js(`localStorage.le_opts='{"gfx":"high"}';0`);await start();const J=c=>p.ev('JSON.stringify((()=>{'+c+'})())').then(JSON.parse);
 const D=(x,z,n)=>`for(let i=0;i<${n};i++){swing=0;for(const [a,b] of [[0,0],[1.2,0],[-1.2,0],[0,1.2],[0,-1.2]])dig({x:${x}+a,z:${z}+b})}`;
 let r=await J(`const t=performance.now();${D(12,-14,60)}for(let i=0;i<30;i++)dig({x:12,z:-14});pos.set(12,0,-14);py=H(12,-14)+1.7;return {d:dugAt(12,-14),msg:msg,ms:(performance.now()-t)/300,list:S.digGlobe.Earth.length,sea:seaAt(12,-14)}`);
 ck('30 m down to bedrock',r.d<-29.5&&r.d>=-30.01&&/Bedrock/.test(r.msg),JSON.stringify(r));ck('one saved entry per spot',r.list<60,r.list);ck('fast enough',r.ms<12,r.ms.toFixed(1)+' ms per dig');
 await sleep(1500);r=await J("return {y:py-1.7-H(pos.x,pos.z),swim:swimming}");ck('stand on the bottom, dry',Math.abs(r.y)<.1&&!r.swim,JSON.stringify(r));
 await p.js("document.querySelectorAll('.p,#bar').forEach(e=>e.style.visibility='hidden');0");await p.ev("solarTime=40;pitch=.35;yaw=0;0");await sleep(500);await p.shot('p-pit.jpg');
 await p.ev("pos.set(12,0,-6);py=H(12,-6)+2.6;yaw=0;pitch=-.75;0");await sleep(700);await p.shot('p-top.jpg');
 // Walk out again.
 await p.ev("pos.set(12,0,-14);py=H(12,-14)+1.7;yaw=0;keys.KeyS=1;0");await sleep(3000);await p.ev("keys.KeyS=0;0");r=await J("return dugAt(pos.x,pos.z)");ck('you can climb out',r>-1,r);
 // Lakes and their floor.
 r=await J("const x=HOME_LAKE[0],z=HOME_LAKE[1];const a=dugAt(x,z);dig({x,z});return {same:dugAt(x,z)===a,msg,sea:seaAt(x,z)}");ck('no digging under water',r.same&&/under water/.test(r.msg)&&r.sea>-20,JSON.stringify(r));
 // The bank next to water. Walk from the lake to dry land, then dig all along the way.
 r=await J("const [lx,lz]=HOME_LAKE,ll=Math.hypot(lx,lz),P=s=>[lx-lx/ll*s,lz-lz/ll*s],wet=s=>{const [x,z]=P(s);return H0(x,z)-sag(x,z)<SEA};let s=0;while(wet(s)&&s<ll)s+=.2;const at=d=>{const [x,z]=P(s+d);for(let i=0;i<25;i++)dig({x,z});return dugAt(x,z)};const near=[1,2.5,4].map(at),m=msg;let far=0,d=6;for(;d<40&&far>-3;d+=2)far=at(d);let open=0;for(let k=0;k<D.length;k++)if(D[k]<-.05&&LAND_H[k]+D[k]<SEA)for(let a=-3;a<4;a++)for(let b=-3;b<4;b++)if(Math.hypot(a,b)*1.6<=5&&LAND_H[k+b*201+a]<SEA)open++;return {s,near,m,far,d,open}");
 ck('the bank cannot be dug within 5 m of water',r.near.every(d=>d>-.05)&&/close to water/.test(r.m),JSON.stringify(r));ck('further away it can',r.far<=-3&&r.open===0,r.d+' m');
 // A pit dug at the shore before this rule: shallow now, but not lost from the save.
 r=await J("const [lx,lz]=HOME_LAKE,ll=Math.hypot(lx,lz),P=s=>[lx-lx/ll*s,lz-lz/ll*s],wet=s=>{const [x,z]=P(s);return H0(x,z)-sag(x,z)<SEA};let s=0;while(wet(s)&&s<ll)s+=.2;const [qx,qz]=P(s+2.4),px=Math.round((qx+160)/1.6)*1.6-160,pz=Math.round((qz+160)/1.6)*1.6-160,g=new V(px,Math.sqrt(surfaceR**2-px*px-pz*pz),pz).applyQuaternion(frame);S.digGlobe.Earth.push([g.x,g.y,g.z,-12]);loadDug();const a=dugAt(px,pz),h=H(px,pz)-sag(px,pz),kept=S.digGlobe.Earth.some(e=>e[3]==-12);S.placed.push(['wall',px,H0(px,pz)-12,pz,0,0]);loadDug();const b=dugAt(px,pz);S.placed.pop();S.digGlobe.Earth.pop();loadDug();return {a,h,b,kept}");
 ck('an old pit at the shore no longer opens into the lake',r.a>-6&&r.h>=-2.15&&r.kept,JSON.stringify(r));ck('unless something is built in it',r.b<-11.5,r.b);
 await p.ev('save()');await p.load();await start();r=await J("return {d:dugAt(12,-14),m:Math.max(...pitMask),n:S.digGlobe.Earth.length}");ck('the pit is still there',r.d<-29.4&&r.m==255,JSON.stringify(r));
 // A save from an older version, with the same spot many times over.
 r=await J("const L=S.digGlobe.Earth,one=L[0];for(let i=0;i<500;i++)L.push([...one]);dig({x:-20,z:-20});return S.digGlobe.Earth.length");ck('old doubled entries are tidied',r<100,r);
 await p.shot('p-end.jpg');ck('no errors',!p.errs.length,p.errs[0]||'')}catch(e){console.log('STOPPED',e.message,p.errs.slice(0,2));bad++}
 console.log(bad?bad+' problems':'ALL OK');await B.stop();process.exit(bad?1:0)})();
