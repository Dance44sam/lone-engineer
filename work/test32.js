// Friends on a planet from a mod, one in each version of the game. Run: node --experimental-websocket work/test32.js
const {launch,sleep}=require('./t.js'),path=require('path'),fs=require('fs');let bad=0;const ck=(n,ok,x='')=>{console.log((ok?'ok   ':'FAIL ')+n,x);if(!ok)bad++};
const mod=JSON.parse(fs.readFileSync(path.join(__dirname,'../mods/example-planets.json'),'utf8'));
(async()=>{const A=await launch(path.join(__dirname,'../Lone Engineer Orbital.html')),B=await launch(path.join(__dirname,'../standalone')),a=await A.page(),b=await B.page();try{
 await a.js(`localStorage.le_mods=${JSON.stringify(JSON.stringify([{on:true,mod}]))};0`);
 for(const [p,n] of [[a,'Aino'],[b,'Bo']])await p.js(`document.getElementById('mpb').click();document.getElementById('mpName').value='${n}';0`);await a.js("document.getElementById('mpHostS').click();0");await a.until('!!window.__ev',60000);
 await b.js(`document.getElementById('mpCode').value='${await a.js('Net.code')}';document.getElementById('mpJoin').click();0`);await b.until('!!window.__ev',60000);await sleep(1500);
 ck('the friend gets the planets too',await b.ev("WORLDS.map(w=>w.name).join()")=='Earth,Moon,Rust,Pebble,Aurora,Ember,Sirocco,Mire,Zog');
 const stand=(p,off)=>p.ev(`(()=>{const b=bodyState('Rust',spaceClock),u=new V(.5,.3,.81).normalize().add(new V(${off}/2800,0,0)).normalize();standBeside({p:b.p.clone().addScaledVector(u,b.r),q:new T.Quaternion(),size:0},b,true);let k=0;for(let t=0;t<314;t+=1){const a=t*.02,y=new V(Math.cos(a),Math.sin(a),.25).normalize().applyQuaternion(frameInv).y;if(Math.abs(y-.55)<Math.abs(k-.55)){k=y;solarTime=t}}save();return globeKey()})()`);
 ck('both stand on Rust',await stand(a,0)=='Rust'&&await stand(b,8)=='Rust');await a.ev("const e_=['wall',pos.x+3,H(pos.x+3,pos.z),pos.z,0,here];S.placed.push(e_);spawn(e_);save();0");await sleep(3500);
 const d=JSON.parse(await b.ev("(()=>{const m=mates.get(0),w=[];eachMatePart(o=>w.push([o.userData.id,o.userData.world,localAt(o.userData.glob).distanceTo(new V(pos.x,py,pos.z))]));return JSON.stringify([m.model.position.distanceTo(cam.position),w])})()"));
 ck('they see each other in the right place',d[0]>4&&d[0]<14,d[0]);ck('and the wall the other built',d[1].some(w=>w[0]=='wall'&&w[1]==2&&w[2]<20),JSON.stringify(d[1]));
 await b.ev("(()=>{const q=mates.get(0).model.position;yaw=Math.atan2(-(q.x-pos.x),-(q.z-pos.z));pitch=-.05})();0");await sleep(500);await b.shot('z-rust.jpg');
 ck('no errors',!a.errs.length&&!b.errs.length,a.errs[0]||b.errs[0]||'')}catch(e){console.log('STOPPED',e.message,a.errs.slice(0,2),b.errs.slice(0,2));bad++}
 console.log(bad?bad+' problems':'ALL OK');await A.stop();await B.stop();process.exit(bad?1:0)})();
