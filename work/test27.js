// Looking around a vehicle keeps the pointer in place. Uses real mouse events. Run: node --experimental-websocket work/test27.js [standalone]
const {launch,sleep}=require('./t.js'),path=require('path');let bad=0;const ck=(n,ok,x='')=>{console.log((ok?'ok   ':'FAIL ')+n,x);if(!ok)bad++};
(async()=>{const B=await launch(process.argv[2]?path.join(__dirname,'../standalone'):undefined),p=await B.page();try{
 await p.js(`localStorage.le_opts='{"gfx":"low","third":true}';document.getElementById('sand').click();0`);await p.until('!!window.__ev',40000);await p.until("!document.getElementById('loading')",15000);await p.cmd('Page.bringToFront');
 const M=(type,x,y,button='none',buttons=0)=>p.cmd('Input.dispatchMouseEvent',{type,x,y,button,buttons,clickCount:type=='mouseMoved'?0:1});
 await p.ev("buildStarter();0");await sleep(500);await p.ev("launchPanel();[...document.querySelectorAll('#smelt button')].find(b=>/^Launch/.test(b.textContent)).click();0");await sleep(900);
 await M('mouseMoved',400,220);await sleep(80);const a=await p.ev("JSON.stringify([fly.lookX,pointer.x,pointer.y])").then(JSON.parse);
 await M('mousePressed',400,220,'right',2);await sleep(300);ck('the pointer is held while the right button is down',await p.ev('holdLook&&!!document.pointerLockElement'));
 for(const x of [440,480,520])await M('mouseMoved',x,230,'right',2);await sleep(150);const b=await p.ev("JSON.stringify([fly.lookX,pointer.x,pointer.y])").then(JSON.parse);ck('the view turns, the aim stays',Math.abs(b[0]-a[0])>.1&&b[1]===a[1]&&b[2]===a[2],JSON.stringify([a,b]));
 await M('mouseReleased',520,230,'right',0);await sleep(700);ck('letting go frees it, without the pause menu',await p.ev('!holdLook&&!document.pointerLockElement&&!paused'));
 // A very short click, faster than the browser can take hold of the pointer.
 await M('mousePressed',400,220,'right',2);await M('mouseReleased',400,220,'right',0);await sleep(700);ck('a quick click does not trap the pointer',await p.ev('!document.pointerLockElement&&!paused'));
 // The left button turns the camera too, and a plain click still counts as a click.
 const l0=await p.ev('fly.lookX');await M('mousePressed',400,220,'left',1);await sleep(120);ck('a left press alone does not take the pointer',await p.ev('!document.pointerLockElement'));
 for(const x of [410,450,490,530]){await M('mouseMoved',x,230,'left',1);await sleep(60)}await sleep(200);ck('dragging with the left button turns the view',Math.abs(await p.ev('fly.lookX')-l0)>.1&&await p.ev('!!document.pointerLockElement'));
 await M('mouseReleased',530,230,'left',0);await sleep(700);ck('and letting go frees the pointer',await p.ev('!holdLook&&!document.pointerLockElement&&!paused'));
 // Leaving the vehicle while holding.
 await M('mousePressed',400,220,'right',2);await sleep(200);await p.ev("S.items['pocket telemetry']=1;toggleMap();0");await sleep(500);ck('opening the map lets go',await p.ev('!document.pointerLockElement&&!holdLook&&!paused'));await p.ev('toggleMap();0');await M('mouseReleased',400,220,'right',0);
 ck('no errors',!p.errs.length,p.errs[0]||'')}catch(e){console.log('STOPPED',e.message,p.errs.slice(0,2));bad++}
 console.log(bad?bad+' problems':'ALL OK');await B.stop();process.exit(bad?1:0)})();
