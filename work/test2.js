// Single-player still works as before.
const {launch,sleep}=require('./t.js');let bad=0;const ck=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL','[single]',n,x===''?'':JSON.stringify(x))};
(async()=>{const B=await launch();try{const p=await B.page();
 await p.js("document.getElementById('mpb').click();document.getElementById('mpBack').click();0");ck('back returns to the menu',await p.js("!document.getElementById('mpMenu')&&getComputedStyle(document.getElementById('home')).display!='none'"));
 await p.js("document.getElementById('sand').click();0");await p.until('!!window.__ev');await sleep(1500);
 ck('no multiplayer parts',await p.js("!Net.on&&!document.getElementById('mpBox')&&!window.Peer"));
 await p.ev('pauseGame()');const t=await p.ev('spaceClock');await sleep(900);ck('pause freezes',await p.ev('spaceClock')==t);ck('menu says Paused',await p.js("document.querySelector('#pausePanel h2').textContent=='Paused'"));await p.ev('resumeGame()');
 await p.ev("S.items['pocket telemetry']=1;toggleMap()");await p.key('Period','.');await p.key('Period','.');await sleep(200);ck('map warp works',await p.ev('mapRate()')==4);const w=await p.ev('spaceClock');await sleep(1500);ck('time runs faster',await p.ev('spaceClock')-w>3,await p.ev('spaceClock')-w);
 await p.key('Space',' ');await sleep(200);ck('space stops map time',await p.ev('!mapRun'));await p.ev('toggleMap()');
 await p.ev('pos.x+=8;buildStarter()');await sleep(600);await p.ev('launchPanel()');await p.key('Enter','Enter');await sleep(400);await p.key('Space',' ');await p.until("__ev(\"fly&&fly.phase=='Flight'&&fly.agl>40\")",60000);
 await p.ev('fly.throttle=fly.engineThrottle=0;fly.spin=[0,0,0];fly.p.multiplyScalar((68000+900)/fly.p.length());fly.v.set(0,Math.sqrt(E.mu/68900),0)');await sleep(300);await p.key('Period','.');await sleep(200);ck('flight warp works',await p.ev('fly.warp')==1);
 await p.ev('save()');await p.load();await p.js("document.getElementById('sand').click();0");await p.until("!!window.__ev&&__ev('vehicles.length')>0");ck('save reloads with the ship',true);ck('no errors',!p.errs.length,p.errs.slice(0,3))
 }catch(e){bad++;console.log('STOPPED [single]',e.message)}await B.stop();console.log('[single]',bad?bad+' problems':'ALL OK');process.exit(bad?1:0)})();
