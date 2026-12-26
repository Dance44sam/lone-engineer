// Touch controls on a phone-sized screen, upright and sideways. Run: node --experimental-websocket work/test24.js
const {launch,sleep}=require('./t.js');let bad=0;const ck=(n,ok,x='')=>{console.log((ok?'ok   ':'FAIL ')+n,x);if(!ok)bad++};
(async()=>{const B=await launch(),p=await B.page();try{
 const size=(w,h)=>p.cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:2,mobile:true});await size(390,800);await p.cmd('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
 await p.load();await p.shot('t-menu.jpg');await p.js(`localStorage.le_opts='{"gfx":"low","third":true}';document.getElementById('sand').click();0`);await p.until('!!window.__ev',40000);await p.until("!document.getElementById('loading')",15000);await sleep(600);
 const T=(type,L)=>p.cmd('Input.dispatchTouchEvent',{type,touchPoints:L.map(([x,y,id=1])=>({x,y,id}))});
 const mid=async s=>JSON.parse(await p.js(`(()=>{const e=${s},r=e.getBoundingClientRect();return JSON.stringify([r.left+r.width/2,r.top+r.height/2,r.width,r.height])})()`)),btn=t=>`[...document.querySelectorAll('#touch button')].find(b=>b.style.display!='none'&&b.textContent=='${t}')`;
 ck('touch layer is on',await p.js("document.body.classList.contains('touch')&&getComputedStyle(document.getElementById('joy')).display!='none'"));await p.shot('t-walk.jpg');
 // Nothing overlaps and everything is on the screen.
 const over=()=>p.js(`(()=>{const L=[...document.querySelectorAll('#joy,#thr,#touch button,#bar,#flightBar,#tech,#flightUI')].filter(e=>getComputedStyle(e).display!='none'&&e.offsetWidth).map(e=>[e.id||e.textContent,e.getBoundingClientRect()]),out=[];for(const [n,r] of L)if(r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1)out.push(n+' off screen');for(let i=0;i<L.length;i++)for(let j=0;j<i;j++){const a=L[i][1],b=L[j][1];if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>3&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>3)out.push(L[i][0]+' over '+L[j][0])}return out.join(', ')})()`);
 let o=await over();ck('walking layout, upright',!o,o);
 let j=await mid("document.getElementById('joy')");const x0=await p.ev('JSON.stringify([pos.x,pos.z])');await T('touchStart',[[j[0],j[1]]]);await T('touchMove',[[j[0],j[1]-60]]);await sleep(700);ck('joystick walks and runs',await p.ev('!!keys.KeyW&&!!keys.ShiftLeft'));
 // A second finger looks around at the same time.
 const y0=await p.ev('yaw');await T('touchStart',[[j[0],j[1]-60],[250,300,2]]);await T('touchMove',[[j[0],j[1]-60],[190,300,2]]);await sleep(150);ck('look with another finger while walking',Math.abs(await p.ev('yaw')-y0)>.1&&await p.ev('!!keys.KeyW'));
 await T('touchEnd',[]);await sleep(150);const x1=JSON.parse(await p.ev('JSON.stringify([pos.x,pos.z])')),a=JSON.parse(x0);ck('and stops when let go',await p.ev('!keys.KeyW&&!keys.ShiftLeft')&&Math.hypot(x1[0]-a[0],x1[1]-a[1])>2);
 let u=await mid(btn('Use'));await p.ev("pitch=-1.2;0");const d0=await p.ev('S.digGlobe?.Earth?.length||0');await T('touchStart',[[u[0],u[1]]]);await sleep(900);await T('touchEnd',[]);ck('hold Use to dig',await p.ev('S.digGlobe?.Earth?.length||0')>d0&&!await p.ev('mouseHeld'));await p.ev('pitch=0');
 u=await mid(btn('More'));await T('touchStart',[[u[0],u[1]]]);await T('touchEnd',[]);await sleep(300);await p.shot('t-more.jpg');ck('More opens the other actions',await p.js("getComputedStyle(document.getElementById('act')).display=='grid'"));
 await p.js("[...document.querySelectorAll('#act button')].find(b=>b.textContent=='Bag').click();0");await sleep(200);await p.shot('t-bag.jpg');ck('buttons hide behind a panel',await p.js("getComputedStyle(document.getElementById('touch')).display=='none'"));await p.ev('toggle()');
 // Flight.
 await p.ev("buildStarter();0");await sleep(500);await p.ev("launchPanel();[...document.querySelectorAll('#smelt button')].find(b=>/^Launch/.test(b.textContent)).click();0");await sleep(900);await p.shot('t-fly.jpg');o=await over();ck('flight layout, upright',!o,o);
 let t=await mid("document.getElementById('thr')");await T('touchStart',[[t[0],t[1]+t[3]/2-6]]);await T('touchMove',[[t[0],t[1]]]);await sleep(150);const th=await p.ev('fly.throttle');await T('touchEnd',[]);ck('throttle slider',th>.4&&th<.6,th);
 const z0=await p.ev('zoom.out');await T('touchStart',[[150,300],[230,300,2]]);await T('touchMove',[[130,300],[250,300,2]]);await T('touchMove',[[100,300],[290,300,2]]);await T('touchEnd',[]);ck('pinch zooms',await p.ev('zoom.out')<z0*.8,await p.ev('zoom.out'));
 j=await mid("document.getElementById('joy')");await T('touchStart',[[j[0],j[1]]]);await T('touchMove',[[j[0]+50,j[1]-50]]);await sleep(120);ck('joystick steers',await p.ev('!!keys.NoseUp&&!!keys.KeyD'));await T('touchEnd',[]);
 await size(800,375);await sleep(600);await p.shot('t-flyside.jpg');o=await over();ck('flight layout, sideways',!o,o);await p.ev('abortOnPad()');await sleep(500);await p.shot('t-walkside.jpg');o=await over();ck('walking layout, sideways',!o,o);
 ck('no errors',!p.errs.length,p.errs[0]||'')}catch(e){console.log('STOPPED',e.message,p.errs.slice(0,2));bad++}
 console.log(bad?bad+' problems':'ALL OK');await B.stop();process.exit(bad?1:0)})();
