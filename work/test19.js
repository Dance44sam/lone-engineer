// Mouse in vehicles: free pointer, right button looks, wheel zooms and never touches the throttle. Run: node --experimental-websocket work/test19.js
const {launch,sleep}=require('./t.js');let bad=0;const ck=(n,ok,x='')=>{console.log((ok?'ok   ':'FAIL ')+n,x);if(!ok)bad++};
(async()=>{const B=await launch(),p=await B.page();try{
 await p.js(`localStorage.le_opts='{"third":true,"gfx":"high"}';document.getElementById('sand').click();0`);await p.until('!!window.__ev',40000);await sleep(1200);
 await p.ev(`(()=>{window.Mo=(t,x,y,b,bs)=>el.dispatchEvent(new PointerEvent(t,{pointerType:'mouse',pointerId:1,clientX:x,clientY:y,button:b,buttons:bs,bubbles:true}));window.Wh=d=>el.dispatchEvent(new WheelEvent('wheel',{deltaY:d,bubbles:true}));el.setPointerCapture=()=>{};window.locks=0;el.requestPointerLock=()=>{window.locks++};return 1})()`);
 const J=c=>p.ev('JSON.stringify((()=>{'+c+'})())').then(JSON.parse);
 await p.ev("buildStarter();0");await sleep(500);await p.ev("launchPanel();[...document.querySelectorAll('#smelt button')].find(b=>/^Launch/.test(b.textContent)).click();0");await sleep(1200);
 let r=await J("return {fly:!!fly,scope:!!(fly&&viewOf(fly).scope)}");ck('in the rocket, outside view',r.fly&&r.scope,JSON.stringify(r));
 const dist=()=>p.ev("toInertial(cam.position).distanceTo(fly.p)");
 r=await J("const a=[fly.lookX,fly.lookY];Mo('pointermove',300,200,-1,0);Mo('pointermove',420,240,-1,0);return [a,[fly.lookX,fly.lookY]]");ck('moving the mouse alone turns nothing',r[0][0]===r[1][0]&&r[0][1]===r[1][1]);
 r=await J("const a=[fly.lookX,fly.lookY];Mo('pointerdown',300,200,2,2);Mo('pointermove',400,180,-1,2);const b=[fly.lookX,fly.lookY];Mo('pointerup',400,180,2,0);Mo('pointermove',500,300,-1,0);return [a,b,[fly.lookX,fly.lookY]]");ck('holding the right button turns the camera',Math.abs(r[1][0]-r[0][0])>.2&&r[2][0]===r[1][0]&&r[2][1]===r[1][1],JSON.stringify(r));
 const d0=await dist();r=await J("const t=fly.throttle;for(let i=0;i<4;i++)Wh(120);return [t,fly.throttle]");await sleep(900);const d1=await dist();await p.ev("for(let i=0;i<9;i++)Wh(-120)");await sleep(900);const d2=await dist();
 ck('wheel zooms out and in',d1>d0*1.4&&d2<d0*.8,[d0,d1,d2].map(x=>x.toFixed(1)).join(' '));ck('wheel leaves the throttle alone',r[0]===r[1]);
 const r_=await p.ev('locks');await p.ev("Mo('pointerdown',300,200,0,1);Mo('pointerup',300,200,0,0)");ck('a click does not catch the mouse',await p.ev('locks')===r_);
 await p.ev("fly.camIndex=fly.views.findIndex(v=>!v.scope);aimView(fly);for(let i=0;i<5;i++)Wh(-120)");await sleep(900);const f1=await p.ev('cam.fov');ck('wheel zooms the seat or part camera',f1<45,f1);
 await p.ev("abortOnPad()");await sleep(900);r=await J("return [cam.fov,opts.fov,!!fly,locks]");ck('normal view on foot again',Math.abs(r[0]-r[1])<.1&&!r[2],JSON.stringify(r));
 r=await J("S.items.wall=2;bar();const a=sel;Wh(120);const b=sel;Mo('pointerdown',300,200,0,1);return [a,b,locks]");ck('on foot the wheel picks items and a click locks the mouse',r[0]!==r[1]&&r[2]>0,JSON.stringify(r));
 ck('no errors',!p.errs.length,p.errs[0]||'')}catch(e){console.log('STOPPED',e.message,p.errs.slice(0,2));bad++}
 console.log(bad?bad+' problems':'ALL OK');await B.stop();process.exit(bad?1:0)})();
