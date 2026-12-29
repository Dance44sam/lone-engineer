const {launch,sleep}=require('./t.js');let bad=0;const ck=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,x===''?'':JSON.stringify(x))};
(async()=>{
 const B=await launch();try{
 const a=await B.page(),b=await B.page();
 const keep='{"probe":"single"}';await a.js(`localStorage.lone_sb=${JSON.stringify(keep)};localStorage.lone=${JSON.stringify(keep)}`);
 await a.js("document.getElementById('mpb').click();document.getElementById('mpName').value='Host<b>';document.getElementById('mpCode').value='';0");await a.shot('m1.jpg');
 // wrong code first
 await b.js("document.getElementById('mpb').click();document.getElementById('mpName').value='Friend';document.getElementById('mpCode').value='zzzzz2';document.getElementById('mpJoin').click();0");
 await b.until("/No game found/.test(document.getElementById('mpSay').textContent)",40000);ck('wrong code explained',true,await b.js("document.getElementById('mpSay').textContent"));
 await a.js("document.getElementById('mpHostS').click();0");await a.until("!!window.__ev",60000,'host start');const code=await a.js('Net.code');ck('host has code',code.length==6,code);
 await sleep(1500);await b.js(`document.getElementById('mpCode').value='${code.toLowerCase()}';document.getElementById('mpJoin').click();0`);
 await b.until("!!window.__ev||/block this|connect to each/.test(document.getElementById('mpSay')?.textContent||'')",60000,'guest start');ck('guest joined',await b.js('!!window.__ev'),await b.js("document.getElementById('mpSay')?.textContent||''"));
 await sleep(5000);
 ck('both see each other',await a.js("Net.players.get(1)?.name=='Friend'")&&await b.js("Net.players.get(0)?.name=='Hostb'"),[await a.js('[...Net.players.values()].map(p=>p.name)'),await b.js('[...Net.players.values()].map(p=>p.name)')]);
 // position
 const gap=async()=>{const w=await a.ev('globalAt(pos.x,py-1.7,pos.z).toArray()'),s=await b.ev('mateNow(Net.players.get(0)).g.toArray()');return Math.hypot(...w.map((v,i)=>v-s[i]))};
 ck('host stands where guest sees them',await gap()<.1,await gap());
 const m0=await b.ev('mateNow(Net.players.get(0)).g.toArray()');await a.ev('yaw=.8;pitch=0');await a.key('KeyW','w',2500);await sleep(1200);const m1=await b.ev('mateNow(Net.players.get(0)).g.toArray()');
 ck('host walk shows for guest',Math.hypot(...m0.map((v,i)=>v-m1[i]))>1&&await gap()<.15,[Math.hypot(...m0.map((v,i)=>v-m1[i])),await gap()]);
 // look at each other
 for(const [p,id,f] of [[a,1,'m2.jpg'],[b,0,'m3.jpg']]){await p.ev(`(()=>{const l=localAt(mateNow(Net.players.get(${id})).g);pos.set(l.x+2.5,0,l.z+3);py=H(pos.x,pos.z)+1.7;yaw=Math.atan2(pos.x-l.x,pos.z-l.z);pitch=-.12})()`);await sleep(1500);await p.shot(f)}
 // clock
 const clocks=async()=>{const [x,y]=await Promise.all([a.ev('[spaceClock,solarTime]'),b.ev('[spaceClock,solarTime]')]);return x.map((v,i)=>Math.abs(v-y[i]))};let c=await clocks();ck('same clock and sun',c.every(d=>d<.6),c);
 await b.ev('shiftClock(500);solarTime+=90');await sleep(1500);c=await clocks();ck('clock pulls back together',c.every(d=>d<.6),c);
 // chat with real keys
 await a.key('Period','.');await sleep(300);ck('full stop opens chat',await a.js("Net.chatOpen&&document.activeElement.id=='mpInput'&&document.activeElement.value==''"));const p0=await a.ev('[pos.x,pos.z,S.t,open]');
 await a.key('KeyI','i',60,'i');await a.key('KeyW','w',300,'w');await a.type(' <img src=x onerror=window.hacked=1> hei');await a.shot('m4.jpg');await a.key('Enter','Enter',60,'\r');await sleep(900);
 const p1=await a.ev('[pos.x,pos.z,S.t,open]');ck('typing does not play the game',JSON.stringify(p0)==JSON.stringify(p1));ck('chat closed',await a.js('!Net.chatOpen'));
 ck('guest reads it as plain text',await b.js("/^Hostb: iw <img/.test([...document.querySelectorAll('#mpLog div')].pop().textContent)&&!window.hacked&&!document.querySelector('#mpLog img')"),await b.js("[...document.querySelectorAll('#mpLog div')].pop().textContent"));
 // menu keeps running
 await a.ev('pauseGame()');const t0=await a.ev('spaceClock');await sleep(1500);ck('world runs behind the menu',await a.ev('spaceClock')-t0>1);await a.shot('m5.jpg');ck('menu has no revert',!await a.js("/last launch/.test(document.getElementById('pausePanel').textContent)"));await a.ev('resumeGame()');
 // map and warp
 await a.ev("S.items['pocket telemetry']=1;toggleMap()");await sleep(700);await a.key('Period','.');await sleep(200);ck('full stop on the map chats, no warp',await a.js('Net.chatOpen')&&await a.ev('mapRate()')==1);await a.key('Escape','Escape');await a.key('Space',' ');await a.ev('mapWarp(1)');await sleep(500);ck('map cannot stop or speed up time',await a.ev('mapRun&&groundWarp==0'));ck('friend on map',await a.js("[...document.querySelectorAll('#mapMarks .mate')].some(e=>e.textContent=='Friend')"));await a.shot('m6.jpg');await a.ev('toggleMap()');
 // flight
 await a.ev("pos.x+=8;buildStarter()");await sleep(600);await a.ev('launchPanel()');await a.key('Enter','Enter');await sleep(500);ck('host on pad',await a.ev("fly&&fly.phase=='Pad'"));await a.ev('fly.throttle=1');await a.until("__ev(\"fly.phase=='Flight'&&fly.agl>60\")",60000,'lift off');
 await a.ev('warpStep(1)');ck('no warp in flight',await a.ev('fly.warp==0'),await a.ev('noticeEl.textContent'));
 ck('guest sees the pilot on the ground',await b.ev('mateNow(Net.players.get(0)).k')==5);const h=await b.ev("(()=>{const p=Net.players.get(0),g=ghostById(p.id+'/'+p.active);return g?g.p.distanceTo(bodyState('Earth',spaceClock).p)-6000:-1})()");ck('ship height for guest',h>30,h);
 await b.ev("(()=>{const l=localAt(mateNow(Net.players.get(0)).g);yaw=Math.atan2(pos.x-l.x,pos.z-l.z);pitch=Math.min(1.35,Math.atan2(l.y-py,Math.hypot(l.x-pos.x,l.z-pos.z)))})()");await sleep(300);await b.shot('m7.jpg');
 // saves
 await a.ev('save()');await b.ev('save()');ck('single-player saves untouched',await a.js('localStorage.lone_sb')==keep&&await a.js('localStorage.lone')==keep);ck('own multiplayer save',await a.js('!!localStorage.lone_mp_sb'));
 // third and fourth player, then a fifth is refused
 const more=[];for(const n of ['C','D']){const p=await B.page();more.push(p);await p.js(`document.getElementById('mpb').click();document.getElementById('mpName').value='${n}';document.getElementById('mpCode').value='${code}';document.getElementById('mpJoin').click();0`);await p.until('!!window.__ev',60000,n+' start')}
 await sleep(4000);ck('four players all know each other',(await Promise.all([a,b,...more].map(p=>p.js('Net.players.size')))).every(n=>n==3));ck('friends see each other through the host',await more[1].ev('!!mateNow(Net.players.get(1))&&!!mateNow(Net.players.get(2))'));
 const e=await B.page();await e.js(`document.getElementById('mpb').click();document.getElementById('mpCode').value='${code}';document.getElementById('mpJoin').click();0`);await e.until("/full/.test(document.getElementById('mpSay').textContent)",40000);ck('fifth is told it is full',true);
 await more[0].load();await sleep(2500);ck('leaving is noticed',await a.js('Net.players.size')==2&&await b.js('Net.players.size')==2,[await a.js('Net.players.size'),await b.js('Net.players.size')]);
 // host leaves
 await a.load();await sleep(2500);ck('guest told host left',await b.js('Net.lost&&Net.players.size==0'),await b.js("[...document.querySelectorAll('#mpLog div')].pop().textContent"));const t1=await b.ev('spaceClock');await sleep(1000);ck('guest can go on alone',await b.ev('spaceClock')>t1);
 for(const [n,p] of [['host',a],['guest',b],['D',more[1]]]){ck(n+' has no errors',!p.errs.length,p.errs.slice(0,3));if(p.logs.length)console.log('   notes',n,[...new Set(p.logs)].slice(0,4))}
 }catch(e){bad++;console.log('STOPPED',e.message)}
 await B.stop();console.log(bad?bad+' problems':'ALL OK');process.exit(bad?1:0)
})();
