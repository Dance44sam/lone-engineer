// The X that closes the bag, on a phone and on a computer. Run: node --experimental-websocket work/test39.js [standalone]
const {launch,sleep}=require('./t.js'),path=require('path');let bad=0;const ck=(n,ok,x='')=>{console.log((ok?'ok   ':'FAIL ')+n,x);if(!ok)bad++};
(async()=>{const B=await launch(process.argv[2]=='standalone'?path.join(__dirname,'../standalone'):undefined),p=await B.page();try{
 const box=()=>p.js("JSON.stringify((r=>[r.left,r.top,r.right,r.bottom])(document.getElementById('bagX').getBoundingClientRect()))").then(JSON.parse),shown=()=>p.ev("open&&getComputedStyle(document.getElementById('bag')).display=='block'");
 for(const [name,w,h,touch] of [['phone upright',390,844,1],['phone sideways',844,390,1],['small phone',320,568,1],['computer',1280,720,0]]){
  await p.cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:!!touch});await p.cmd('Emulation.setTouchEmulationEnabled',{enabled:!!touch});
  if(name=='phone upright'){await p.js("document.getElementById('sand').click();0");await p.until('!!window.__ev',40000);await p.until("!document.getElementById('loading')",20000)}
  await sleep(300);await p.ev('if(!open)toggle();0');await sleep(150);ck(name+': bag opens',await shown());
  await p.ev("setCraftTab('Structure');document.getElementById('bag').scrollTop=9999;0");await sleep(150);const r=await box(),x=(r[0]+r[2])/2,y=(r[1]+r[3])/2;
  ck(name+': X on screen after scrolling, finger sized',r[0]>=0&&r[1]>=0&&r[2]<=w&&r[3]<=h&&r[2]-r[0]>=40&&r[3]-r[1]>=40,r.map(Math.round).join());
  ck(name+': nothing covers it',await p.js(`document.elementFromPoint(${x},${y}).id`)=='bagX');await p.shot('q-bag-'+name.replace(' ','-')+'.jpg');
  if(touch){await p.cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await p.cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}else for(const type of ['mousePressed','mouseReleased'])await p.cmd('Input.dispatchMouseEvent',{type,x,y,button:'left',clickCount:1});
  await sleep(400);ck(name+': X closes the bag',!await p.ev('open')&&!await shown())}
 await p.ev('toggle();0');await p.key('ArrowDown','ArrowDown');ck('arrow keys still start at the first item, not the X',await p.js("document.activeElement.id!='bagX'&&!!document.activeElement.closest('#rec')"));await p.key('Escape','Escape');
 ck('no errors',!p.errs.length,p.errs[0])}catch(e){ck('STOPPED '+e.message,false)}
 console.log(bad?bad+' problems':'ALL OK');await B.stop();process.exit(bad?1:0)})();
