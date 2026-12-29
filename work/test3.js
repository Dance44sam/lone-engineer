// Campaign, spawning by the host, boats, planes, spacewalks, bad data, and the file opened straight from disk.
const R_EARTH=68000;
const {launch,sleep}=require('./t.js');let bad=0;const ck=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL','[extra]',n,x===''?'':JSON.stringify(x))};
(async()=>{const B=await launch();try{const [a,b]=await Promise.all([B.page(),B.page()]);
 const file=require('url').pathToFileURL(require('path').join(__dirname,'..','Pickaxe to Orbit.html')).href;
 await b.js("0");await a.js("document.getElementById('mpb').click();document.getElementById('mpName').value='Host';document.getElementById('mpHostC').click();0");await a.until('!!window.__ev',60000,'host');const code=await a.js('Net.code');
 // host wanders off before the friend arrives
 await a.ev("(()=>{const q=new T.Quaternion().setFromAxisAngle(new V(1,0,0),.05);reframe('Earth',q);pos.set(10,0,10);py=Math.max(H(10,10),seaAt(10,10))+1.7})()");await sleep(600);
 await b.js(`document.getElementById('mpb').click();document.getElementById('mpName').value='F';document.getElementById('mpCode').value='${code}';document.getElementById('mpJoin').click();0`);await b.until('!!window.__ev',60000,'guest');await sleep(2500);
 ck('campaign for both',await b.ev('KEY')=='lone_mp'&&await a.ev('KEY')=='lone_mp');
 const near=async()=>{const x=await a.ev('globalAt(pos.x,py,pos.z).toArray()'),y=await b.ev('globalAt(pos.x,py,pos.z).toArray()');return Math.hypot(...x.map((v,i)=>v-y[i]))};ck('new friend starts by the host',await near()<9,await near());
 // the other kinds of travel, as the friend sees them
 for(const [k,label] of [[2,'plane'],[3,'boat'],[4,''],[1,'in a ship'],[0,'']]){await b.ev(`Net.game.test=${k};(()=>{const o=Net.players.get(0);const s=o.snaps[o.snaps.length-1];o.snaps=[];for(let i=0;i<3;i++)Net.gotPos(0,{...s,k:${k},ts:s.ts+.01+i*.01});mpFrame(.016)})()`);ck('draws kind '+k,await b.ev('mates.get(0).kind')==k&&(await b.ev('mates.get(0).tag.textContent')).includes(label))}
 await sleep(600);ck('back to walking',await b.ev('mates.get(0).kind')==0);
 // spacewalk sends the right kind
 await a.ev("(()=>{const e=unpackVehicle({id:'x',name:'You',kind:'eva',p:[0,R_EARTH+900,0],v:[859,0,0],q:[0,0,0,1],rel:null,body:null,t:spaceClock,parts:[{id:'astronaut',p:[0,0,0],q:[0,0,0,1],c:null,tilt:0}],phase:'Flight',startup:0,orbitTime:0,engineThrottle:0,throttle:0,spin:[0,0,0],target:'Earth',fuel:100,propellant:'suit',power:100,heat:0,ablator:0,chute:null,chuteK:0,origin:'Earth',sas:true,camIndex:0,auto:null,warp:0,hold:null});fly=e;aimView(e)})()");await sleep(1500);
 ck('spacewalk seen',await b.ev('mateNow(Net.players.get(0)).k')==4);const d=await Promise.all([a.ev('fly.p.toArray()'),b.ev('mateNow(Net.players.get(0)).g.toArray()')]);ck('close to the true place at 859 m/s',Math.hypot(...d[0].map((v,i)=>v-d[1][i]))<110,Math.hypot(...d[0].map((v,i)=>v-d[1][i])));
 // clock change does not disturb an orbit
 const orb=await a.ev("(()=>{const f=fly,o=orbitInfo(f);shiftClock(5000);const n=orbitInfo(f);shiftClock(-5000);return [o.pe,n.pe]})()");ck('clock change keeps the orbit',Math.abs(orb[0]-orb[1])<.5,orb);
 // rubbish from a broken or hostile game
 const n0=await a.ev('Net.players.get(1).snaps.length');await b.js("for(const m of [5,'x',{t:'p'},{t:'p',ts:1,g:[1,2],f:[0,0,1],v:[0,0,0],k:0},{t:'p',ts:NaN,g:[1,2,3],f:[0,0,1],v:[0,0,0],k:0},{t:'p',ts:9,g:[1e9,2,3],f:[0,0,1],v:[0,0,0],k:0},{t:'p',ts:9,g:[1,2,3],f:[0,0,1],v:[0,0,0],k:'__proto__'},{t:'welcome'},{t:'chat',text:{}},{t:'clock',clock:1e9,solar:5}])Net.up.send(m);for(let i=0;i<40;i++)Net.up.send({t:'chat',text:'spam '+i});0");await sleep(1200);
 ck('rubbish ignored, host fine',await a.ev('isFinite(spaceClock)&&spaceClock<1e6')&&!a.errs.length,a.errs);ck('chat flood held back',await a.js("[...document.querySelectorAll('#mpLog div')].filter(d=>/spam/.test(d.textContent)).length")<=6);
 ck('no errors',!a.errs.length&&!b.errs.length,[...a.errs,...b.errs].slice(0,3));
 // opened by double click
 await a.cmd('Page.navigate',{url:file});await a.until("location.protocol=='file:'&&document.readyState=='complete'&&!!document.getElementById('mpb')");await b.load();await a.js("document.getElementById('mpb').click();document.getElementById('mpHostS').click();0");await a.until('Net.on',60000,'host from file');const c2=await a.js('Net.code');await sleep(1500);
 await b.cmd('Page.navigate',{url:file});await b.until("location.protocol=='file:'&&document.readyState=='complete'&&!!document.getElementById('mpb')");await b.js(`document.getElementById('mpb').click();document.getElementById('mpCode').value='${c2}';document.getElementById('mpJoin').click();0`);await b.until('Net.on',60000,'join from file');let both=false;for(let i=0;i<80&&!both;i++){await sleep(250);both=await a.js('Net.players.get(1)?.snaps.length>0')&&await b.js('Net.players.get(0)?.snaps.length>0')}ck('works opened straight from disk',both)
 }catch(e){bad++;console.log('STOPPED [extra]',e.message)}await B.stop();console.log('[extra]',bad?bad+' problems':'ALL OK');process.exit(bad?1:0)})();
