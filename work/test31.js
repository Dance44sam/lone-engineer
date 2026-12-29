// Planets from mods. Run: node --experimental-websocket work/test31.js [standalone]
const {launch,sleep}=require('./t.js'),path=require('path'),fs=require('fs'),tag=process.argv[2]?'n':'o';let bad=0;const ck=(n,ok,x='')=>{console.log((ok?'ok   ':'FAIL ')+n,x);if(!ok)bad++};
const mod=JSON.parse(fs.readFileSync(path.join(__dirname,'../mods/example-planets.json'),'utf8'));
(async()=>{const B=await launch(process.argv[2]?path.join(__dirname,'../standalone'):undefined),p=await B.page();try{
 const go=async on=>{await p.js(`localStorage.le_opts='{"gfx":"${tag=='n'?'high':'medium'}","third":true}';localStorage.le_mods=${JSON.stringify(JSON.stringify([{on:true,mod}])).replace('true',"true")};if(!${on})localStorage.le_mods='[]';document.getElementById('sand').click();0`);await p.until('!!window.__ev',40000);await p.ev('S.comm=0');await p.until("!document.getElementById('loading')",15000)};
 const notes=JSON.parse(await p.js(`JSON.stringify([Mods.clean({name:'x',planets:[{name:'Moon'},{name:'<1>'},{name:'Big',radius:99,gravity:'a',color:'red'}]}),(()=>{try{Mods.clean({name:'y',planets:[]})}catch(e){return e.message}})()])`));
 ck('odd planets are left out or put right',notes[0].mod.planets.length==1&&notes[0].mod.planets[0].radius==5&&notes[0].mod.planets[0].gravity==3&&/does not add/.test(notes[1]));
 await go(true);ck('both planets are there',await p.ev("WORLDS.map(w=>w.name).join()")=='Earth,Moon,Rust,Pebble,Aurora,Ember,Sirocco,Mire,Zog',await p.ev('modNotes.join()'));
 // Stand on Rust.
 const stand=n=>p.ev(`(()=>{const b=bodyState('${n}',spaceClock),u=new V(.5,.3,.81).normalize();fly=0;standBeside({p:b.p.clone().addScaledVector(u,b.r),q:new T.Quaternion(),size:0},b,true);save();let k=0;for(let t=0;t<314;t+=1){const a=t*.02,y=new V(Math.cos(a),Math.sin(a),.25).normalize().applyQuaternion(frameInv).y;if(Math.abs(y-.55)<Math.abs(k-.55)){k=y;solarTime=t}}return globeKey()+' '+surfaceR})()`);
 const at=await stand('Rust');await sleep(1800);ck('you can stand on it',/^Rust 2800/.test(at)&&await p.ev("Math.abs(py-1.7-H(pos.x,pos.z))<.1&&S.here==2"),at);await p.ev('pitch=.05;0');await sleep(400);await p.shot(tag+'-rust.jpg');
 ck('gravity is its own',Math.abs(await p.ev("gravityAt(globalAt(0,0,0).add(bodyState('Rust',spaceClock).p),spaceClock).length()")-3.7)<.06);
 ck('it has thin air, and Pebble has none',await p.ev("airDensity(bodyState('Rust',0),0)>.3&&airDensity(bodyState('Pebble',0),0)==0"));
 await p.ev("const e_=['wall',4,H(4,4),4,0,here];S.placed.push(e_);spawn(e_);dig(new V(-9,0,-9));save();0");
 // Real launch to orbit, stepped quickly.
 const tries=await p.ev("(()=>{let n=0;const x=pos.x,z=pos.z;for(let r=0;r<=60&&!S.placed.some(e=>e[0]=='engine');r+=12)for(let a=0;a<12&&!S.placed.some(e=>e[0]=='engine');a++){n++;yaw=a*.52;pos.x=x+Math.cos(a)*r;pos.z=z+Math.sin(a)*r;py=H(pos.x,pos.z)+1.7;cam.position.set(pos.x,py,pos.z);cam.rotation.set(0,yaw,0);cam.updateMatrixWorld();buildStarter()}return n})()");console.log('looked',tries,'ways for flat ground');await sleep(500);await p.ev("const d_=['8',pos.x+14,H(pos.x+14,pos.z+14),pos.z+14,0,here];S.placed.push(d_);spawn(d_);launchPanel();[...document.querySelectorAll('#smelt button')].find(b=>/^Launch/.test(b.textContent)).click();0");await sleep(400);
 const orbit=JSON.parse(await p.ev("(()=>{setAuto('orbit');let n=0;while(n++<9000&&fly&&fly.auto){flyStep(.05);spaceClock=fly.t}const o=orbitInfo(fly),b=nearBody(fly);return JSON.stringify({b:b.name,pe:Math.round(o.pe),ap:Math.round(o.ap),n})})()"));
 ck('auto orbit works around it',orbit.b=='Rust'&&orbit.pe>700,JSON.stringify(orbit));await sleep(1500);await p.shot(tag+'-rustorbit.jpg');
 const drift=JSON.parse(await p.ev("(()=>{const o=orbitInfo(fly);fly.warp=5;for(let i=0;i<1500&&fly;i++){flyStep(.05);fly.warp=5}spaceClock=fly.t;fly.warp=0;const q=orbitInfo(fly);return JSON.stringify([o.pe,q.pe,o.ap,q.ap,nearBody(fly).name])})()"));ck('the orbit holds',drift[4]=='Rust'&&Math.abs(drift[0]-drift[1])<60&&Math.abs(drift[2]-drift[3])<60,drift.map(x=>+x?Math.round(x):x).join());
 await p.ev("S.items['pocket telemetry']=1;toggleMap();0");await sleep(1500);await p.ev("focusMap('Rust');0");await sleep(1500);await p.shot(tag+'-rustmap.jpg');ck('the map lists it',/Rust/.test(await p.js("document.getElementById('mapSide').textContent")));await p.ev("focusMap('Earth');mapDist=45;drawMap();0");await sleep(300);await p.shot(tag+'-system.jpg');await p.ev('toggleMap();0');
 ck('it can be a target',await p.ev("(setTarget('Rust'),targetState(fly).name)=='Rust'"));
 // Land with the pilot.
 const land=JSON.parse(await p.ev("(()=>{fly.fuel=fly.cap||30;fly.power=100;setAuto('land');let n=0;while(n++<40000&&fly&&fly.phase=='Flight'){if(!fly.auto)setAuto('land');flyStep(.05);spaceClock=fly?fly.t:spaceClock}return JSON.stringify({n,phase:fly&&fly.phase,body:fly&&fly.body})})()"));ck('and it can be landed on',land.phase=='Landed'&&land.body=='Rust',JSON.stringify(land));
 await p.ev('if(fly)leaveFlight();save();0');
 const q=await stand('Pebble');await sleep(1200);ck('Pebble too',/^Pebble/.test(q),q);await p.shot(tag+'-pebble.jpg');await stand('Rust');await sleep(300);const n=await p.ev("S.placed.filter(e=>e[5]==2).length");
 // Without the mod everything on Rust waits, and with it comes back.
 await p.load();await go(false);ck('without the mod you are on Earth and nothing is lost',await p.ev("globeKey()=='Earth'&&WORLDS.length==7&&S.placed.every(e=>e[5]!='Rust')")&&await p.ev("S.parked.placed.filter(e=>e[5]=='Rust').length")===n,n);await p.ev('save();0');
 await p.load();await go(true);ck('with the mod it is all back',await p.ev("S.placed.filter(e=>e[5]===2&&e[0]=='wall').length")===1&&!(await p.ev("!!S.parked")),await p.ev("S.placed.filter(e=>e[5]===2).length"));
 ck('no errors',!p.errs.length&&!p.logs.length,p.errs[0]||p.logs[0]||'')}catch(e){console.log('STOPPED',e.message,p.errs.slice(0,3));bad++}
 console.log(bad?bad+' problems':'ALL OK');await B.stop();process.exit(bad?1:0)})();
