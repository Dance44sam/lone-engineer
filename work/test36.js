// The paint button: when it shows, painting, no paint. Run: node --experimental-websocket work/test36.js [standalone]
const {launch,sleep}=require('./t.js'),path=require('path');let bad=0;const ck=(n,ok,x='')=>{console.log((ok?'ok   ':'FAIL ')+n,x);if(!ok)bad++};
(async()=>{const B=await launch(process.argv[2]=='standalone'?path.join(__dirname,'../standalone'):undefined),p=await B.page();try{
 const go=async()=>{await p.js("document.getElementById('sand').click();0");await p.until('!!window.__ev',40000);await p.until("!document.getElementById('loading')",15000);await sleep(400)};await go();
 const seen=()=>p.ev("getComputedStyle(paintBox).display!='none'"),box=s=>p.js(`JSON.stringify((r=>[r.left,r.top,r.right,r.bottom])(document.querySelector('${s}').getBoundingClientRect()))`).then(JSON.parse);
 ck('hidden with the tool in hand',!await seen());
 await p.ev("S.items.tank=5;S.items.wall=5;bar();pick(hot.indexOf('wall'));0");ck('hidden with a wall in hand',!await seen());
 await p.ev("pick(hot.indexOf('tank'));0");ck('shown with a ship part in hand',await seen());ck('labelled Paint, without No paint',await p.ev("paintName.textContent=='Paint'&&paintOff.style.display=='none'"));await p.shot('q-paint1.jpg');
 const put=()=>p.ev("(()=>{const n=S.placed.length;spot={x:pos.x+4,y:H(pos.x+4,pos.z)+n%7,z:pos.z};place();const e=S.placed[S.placed.length-1];return S.placed.length>n?String(e[7]||'none'):'not placed'})()");
 ck('plain without paint',await put()=='none');await p.ev("paintPicker.value='#cc2244';paintPicker.dispatchEvent(new Event('input'));0");ck('painted after picking',await put()=='#cc2244');
 await p.ev("pick(0);0");ck('stays visible while paint is on',await seen()&&await p.ev("paintName.textContent=='Paint on'"));await p.shot('q-paint2.jpg');
 const r=await box('#paintPicker button');for(const type of ['mousePressed','mouseReleased'])await p.cmd('Input.dispatchMouseEvent',{type,x:(r[0]+r[2])/2,y:(r[1]+r[3])/2,button:'left',clickCount:1});await sleep(100);
 ck('No paint turns it off and hides it',await p.ev('paintColor===null')&&!await seen());await p.ev("pick(hot.indexOf('tank'));0");ck('plain again',await put()=='none');
 for(const [w,h] of [[390,800],[800,390]]){await p.cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:2,mobile:true});await p.cmd('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});await p.load();await go();
  await p.ev("S.items.tank=5;bar();pick(hot.indexOf('tank'));paintColor='#cc2244';showPaint(true);0");await sleep(400);await p.shot('q-paint-'+w+'.jpg');
  const hits=JSON.parse(await p.js("JSON.stringify((()=>{const a=document.getElementById('paintPicker').getBoundingClientRect();return [a.left<0||a.right>innerWidth?'edge':'',...[...document.querySelectorAll('button,#bar,#joy')].filter(b=>!b.closest('#paintPicker')).filter(b=>{const r=b.getBoundingClientRect();return r.width&&getComputedStyle(b).visibility!='hidden'&&b.checkVisibility()&&r.left<a.right&&r.right>a.left&&r.top<a.bottom&&r.bottom>a.top}).map(b=>b.id||b.textContent)].filter(Boolean)})())"));ck('free of other buttons on a phone '+w+'×'+h,!hits.length,hits.join())}
 ck('no errors',!p.errs.length,p.errs[0]||'')}catch(e){console.log('STOPPED',e.message,p.errs.slice(0,2));bad++}
 console.log(bad?bad+' problems':'ALL OK');await B.stop();process.exit(bad?1:0)})();
