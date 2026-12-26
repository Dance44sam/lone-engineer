// Pictures of the standalone version's air and clouds. Run: node --experimental-websocket work/look-sky.js [level] [names...]
const {launch,sleep}=require('./t.js'),path=require('path'),level=process.argv[2]||'high',only=process.argv.slice(3);
(async()=>{const B=await launch(path.join(__dirname,'../standalone')),p=await B.page();try{await p.js(`localStorage.le_opts='{"puffy":true,"gfx":"${level}"}';document.getElementById('sand').click();0`);await p.until('!!window.__ev',40000);await p.until("!document.getElementById('loading')",15000);await p.js("document.querySelectorAll('.p,#bar,#x').forEach(e=>e.style.visibility='hidden');0");
 // Put the sun at a height, and the camera at an altitude, without flying there.
 await p.ev("window.__sun=h=>{let b=9;for(let t=0;t<314;t+=.5){const a=t*.02,y=new V(Math.cos(a),Math.sin(a),.25).normalize().applyQuaternion(frameInv).y;if(Math.abs(y-h)<b){b=Math.abs(y-h);solarTime=t}}};window.__toSun=()=>Math.atan2(-U.sd.value.x,-U.sd.value.z);0");
 const shot=async(n,sun,setup,ms=1500)=>{if(only.length&&!only.includes(n))return;await p.ev(`__sun(${sun});0`);await sleep(200);await p.ev(setup+';0');await sleep(ms);await p.shot('y-'+n+'.jpg');console.log(n,await p.ev("JSON.stringify({ms:+frameAverage.toFixed(1),ratio:renderRatio,alt:Math.round(U.aR.value-6000)})"))};
 await shot('noon',.75,"yaw=2;pitch=.28");await shot('tosun',.45,"yaw=__toSun();pitch=.3");await shot('sunset',.05,"yaw=__toSun();pitch=.12");await shot('dusk',-.06,"yaw=__toSun();pitch=.1");
 // Above, inside and far over the clouds: only the camera is moved.
 await p.ev("window.__up=0;const draw_=picture.draw;picture.draw=t=>{if(__up){cam.position.y+=__up;U.aC.value.copy(cam.position).sub(spaceRoot.position);U.aR.value=U.aC.value.length();hand.visible=false}draw_(t)};0");
 const lift=(h,y,pt)=>`__up=${h};yaw=${y};pitch=${pt}`;
 await shot('high',.6,lift(180,1,.05));await shot('inside',.5,lift(300,2,.05));await shot('above',.5,lift(700,'__toSun()',-.22));await shot('orbit',.55,lift(2200,1,-.75));await shot('orbitdawn',.02,lift(1600,'__toSun()',-.45));
 console.log('errors',p.errs.slice(0,2),[...new Set(p.logs)].slice(0,4).map(x=>x.slice(0,900)))}catch(e){console.log('STOPPED',e.message,p.errs.slice(0,2),p.logs.slice(0,3))}await B.stop();process.exit(0)})();
