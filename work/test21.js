// Deep digging: bedrock at 30 m, dry pits below the water line, small saves. Run: node --experimental-websocket work/test21.js
const {launch,sleep}=require('./t.js');let bad=0;const ck=(n,ok,x='')=>{console.log((ok?'ok   ':'FAIL ')+n,x);if(!ok)bad++};
(async()=>{const B=await launch(),p=await B.page();try{const start=async()=>{await p.js("document.getElementById('sand').click();0");await p.until('!!window.__ev',40000);await sleep(1200)};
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
 await p.ev('save()');await p.load();await start();r=await J("return {d:dugAt(12,-14),m:Math.max(...pitMask),n:S.digGlobe.Earth.length}");ck('the pit is still there',r.d<-29.4&&r.m==255,JSON.stringify(r));
 // A save from an older version, with the same spot many times over.
 r=await J("const L=S.digGlobe.Earth,one=L[0];for(let i=0;i<500;i++)L.push([...one]);dig({x:-20,z:-20});return S.digGlobe.Earth.length");ck('old doubled entries are tidied',r<100,r);
 await p.shot('p-end.jpg');ck('no errors',!p.errs.length,p.errs[0]||'')}catch(e){console.log('STOPPED',e.message,p.errs.slice(0,2));bad++}
 console.log(bad?bad+' problems':'ALL OK');await B.stop();process.exit(bad?1:0)})();
