// The hand and its tools, with pictures. Run: node --experimental-websocket work/test20.js
const {launch,sleep}=require('./t.js');let bad=0;const ck=(n,ok,x='')=>{console.log((ok?'ok   ':'FAIL ')+n,x);if(!ok)bad++};
(async()=>{const B=await launch(),p=await B.page();try{await p.js(`localStorage.le_opts='{"gfx":"high"}';document.getElementById('sand').click();0`);await p.until('!!window.__ev',40000);await sleep(1200);
 await p.js("document.querySelectorAll('.p,#bar,#x').forEach(e=>e.style.visibility='hidden');0");await p.ev("solarTime=45;yaw=.6;pitch=.02;0");
 const t0=await p.ev('S.t');const full=['drill'];
 for(const k of ['','axe','pick','drill','tablet','stick']){await p.ev(`tool(${k?`'${k}'`:"' '"});0`);await sleep(250);await p.shot('h-'+(k||'bare')+'.jpg');ck('holds '+(k||'nothing'),await p.ev("Object.values(held).filter(h=>h.visible).length==1"))}
 await p.ev("tool('pick');0");await p.ev("clearInterval(window.__s);window.__s=setInterval(()=>{swing=.3*.52},1)");await sleep(200);await p.shot('h-strike.jpg');await p.ev("clearInterval(window.__s);swing=0;0");
 // Switching items often must not build new models each time.
 const g0=await p.ev('hand.children.length');await p.ev("S.items['pocket telemetry']=1;S.items.wall=3;bar();for(let i=0;i<30;i++)pick(sel+1);0");ck('models are reused',await p.ev('hand.children.length')<=g0+1);
 await p.ev("pick(hot.indexOf('pocket telemetry'))");ck('the tablet shows for pocket telemetry',await p.ev("heldKind")=='tablet');await p.ev("pick(0)");ck('back to the best tool',await p.ev("heldKind")=='drill');
 await p.ev("pitch=-1.2;hit();0");await sleep(120);ck('the drill spins while digging',Math.abs(await p.ev('heldBit.rotation.z'))>.5);
 const n=await p.ev("(()=>{let t=0;hand.children.find(h=>h.visible).traverse(o=>{if(o.isMesh)t+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3});return Math.round(t)})()");ck('light enough',n<14000,n+' triangles');
 ck('no errors',!p.errs.length,p.errs[0]||'')}catch(e){console.log('STOPPED',e.message,p.errs.slice(0,2));bad++}
 console.log(bad?bad+' problems':'ALL OK');await B.stop();process.exit(bad?1:0)})();
