// An astronaut falling through the air gets a parachute that can be seen, and lands on foot.
// Run: node --experimental-websocket work/test11.js
const {launch,sleep}=require('./t.js');let bad=0;const ck=(n,ok,x='')=>{console.log((ok?'ok   ':'FAIL ')+n,x);if(!ok)bad++};
(async()=>{const B=await launch(),p=await B.page();try{
 await p.js(`localStorage.le_opts='{"third":true}';document.getElementById('sand').click();0`);await p.until('!!window.__ev',40000);await sleep(1500);
 await p.ev(`(()=>{const u=new V(.0018,1,.0027).normalize(),b=bodyState('Earth',spaceClock);solarTime=60;fly=unpackVehicle({id:'e1',name:'You',kind:'eva',p:b.p.clone().addScaledVector(u,R_EARTH+150).toArray(),v:b.v.clone().addScaledVector(u,-12).add(new V(9,0,0)).toArray(),q:[0,0,0,1],rel:null,body:null,t:spaceClock,parts:[{id:'astronaut',p:[0,0,0],q:[0,0,0,1],c:null,tilt:0}],phase:'Flight',startup:0,orbitTime:0,engineThrottle:0,throttle:0,spin:[0,0,0],target:'Earth',fuel:100,propellant:'suit',power:100,heat:0,ablator:0,chute:null,chuteK:0,origin:'Earth',sas:true,camIndex:0,auto:null,warp:0,hold:null});fly.lookY=.35;aimView(fly);fly.lookY=.3})()`);
 const at=async(k,name)=>{await p.until(`window.__ev("!!fly&&fly.chuteK>=${k}")`,15000);const r=JSON.parse(await p.ev("(()=>{const c=fly.canopy,u=c&&c.userData;return JSON.stringify(u?{k:+fly.chuteK.toFixed(2),pilot:u.pilot.visible,main:u.main.visible,wide:+u.main.scale.x.toFixed(2),speed:+fly.v.length().toFixed(1)}:{none:1})})()"));await p.shot('c-'+name+'.jpg');return r};
 const a=await at(.12,'1out'),b=await at(.42,'2pull'),c=await at(1,'3open');
 ck('small chute comes out first',a.pilot&&!a.main,JSON.stringify(a));ck('canopy streams out still folded',b.main&&b.wide<1.2,JSON.stringify(b));ck('canopy fills',c.main&&c.wide>2.5,JSON.stringify(c));
 await p.ev("fly.camIndex=1;fly.lookY=1.1;0");await sleep(700);await p.shot('c-4helmet.jpg');
 await p.until('window.__ev("!fly")',45000);await sleep(400);ck('lands on foot',await p.ev("!fly&&!vehicles.some(v=>v.kind=='eva')&&Math.abs(py-H(pos.x,pos.z)-1.7)<.6"));ck('parachute gone after landing',await p.ev("spaceRoot.children.every(o=>!o.userData.pilot)"));
 ck('no errors',!p.errs.length,p.errs[0]||'')}catch(e){console.log('STOPPED',e.message,p.errs.slice(0,2));bad++}
 console.log(bad?bad+' problems':'ALL OK');await B.stop();process.exit(bad?1:0)})();
