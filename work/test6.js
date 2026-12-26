// Separate bases and ships, teams, docking, sharing and riding along. "server" as an argument runs it through the terminal server.
const {launch,sleep}=require('./t.js'),{spawn}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path');const via=process.argv[2]=='server',tag=via?'[team/server]':'[team]';let bad=0;const ck=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',tag,n,x===''?'':JSON.stringify(x))};
(async()=>{let srv,out='',data;const B=await launch();try{const [a,b]=await Promise.all([B.page(),B.page()]);let code;
 const join=(p,n)=>p.js(`document.getElementById('mpb').click();document.getElementById('mpName').value='${n}';document.getElementById('mpCode').value='${code}';document.getElementById('mpJoin').click();0`);
 if(via){data=fs.mkdtempSync(path.join(os.tmpdir(),'le-team-'));srv=spawn(process.execPath,[path.join(__dirname,'..','server','start.js'),'--no-update'],{env:{...process.env,LE_DATA:data},stdio:['pipe','pipe','pipe']});srv.stdout.on('data',d=>out+=d);for(let i=0;i<200&&!/Code: \w{6}/.test(out);i++)await sleep(100);code=out.match(/Code: (\w{6})/)[1];await join(a,'Aino');await a.until('!!window.__ev',60000,'a joins')}
 else{await a.js("document.getElementById('mpb').click();document.getElementById('mpName').value='Aino';document.getElementById('mpHostS').click();0");await a.until('!!window.__ev',60000,'host');code=await a.js('Net.code')}
 // Aino builds before Bo arrives
 await a.ev("for(let i=0;i<130;i++){const e=['wall',pos.x+4+i%13,H(pos.x+4+i%13,pos.z+6)+Math.floor(i/13)*2,pos.z+6,0,0];S.placed.push(e);spawn(e)}");
 await join(b,'Bo');await b.until('!!window.__ev',60000,'bo joins');const A=await a.js('Net.id'),I=await b.js('Net.id');
 const w=(p,c,ms=20000,n=c)=>p.until('!!__ev('+JSON.stringify(c)+')',ms,n);
 await w(b,`[...(mateBases.get(${A})?.values()||[])].reduce((n,c)=>n+c.parts.length,0)==130`);ck('Bo sees all of Aino’s walls',true);
 const at=await a.ev('globalAt(objs[0].position.x,objs[0].position.y,objs[0].position.z).toArray()');ck('walls in the right place',await b.ev(`(()=>{let d=1e9;eachMatePart(o=>d=Math.min(d,o.userData.glob.distanceTo(new V(${at}))));return d})()`)<.01);
 ck('walls stay out of Bo’s own things',await b.ev('S.placed.length==0&&objs.length==0'));
 await b.ev(`(()=>{const l=localAt(new V(${at}));pos.set(l.x,0,l.z+5);py=H(pos.x,pos.z)+1.7})()`);await w(b,'mateSolids.length>100');ck('friend’s walls are solid',await b.ev(`(()=>{const l=localAt(new V(${at}));return solidObjs().some(o=>o.userData.box.containsPoint(new V(l.x,l.y+1,l.z)))})()`));await b.ev('yaw=0;pitch=0');await sleep(500);await b.shot('t1.jpg');
 await a.ev('(()=>{const o=objs[5],e=o.userData.e;sc.remove(o);objs.splice(5,1);S.placed.splice(S.placed.indexOf(e),1)})()');await w(b,`[...mateBases.get(${A}).values()].reduce((n,c)=>n+c.parts.length,0)==129`);ck('a removed wall disappears for Bo',true);
 // teams
 await a.ev(`askTeam(Net.players.get(${I}))`);await w(b,`Net.players.get(${A}).asked`);ck('not a team before the answer',!await a.ev(`isMate(${I})`));await b.key('F2','F2');await sleep(200);ck('F2 shows the request',await b.js("/Aino wants to team up/.test(document.getElementById('smelt').textContent)"));await b.shot('t2.jpg');
 await b.js("[...document.querySelectorAll('#smelt button')].find(x=>x.textContent=='Accept').click();0");await w(a,`isMate(${I})`);await w(b,`isMate(${A})`);ck('both are a team',true);await b.ev('closeSmelt()');
 // gift, only when close
 await a.ev("S.items.hull=5;1");await a.ev(`(()=>{const q=mates.get(${I}).at,l=localAt(q);pos.set(l.x+60,0,l.z);py=H(pos.x,pos.z)+1.7})()`);await sleep(500);ck('too far to give',!await a.ev(`meetsMate(Net.players.get(${I}))`));
 await a.ev(`(()=>{const l=localAt(mates.get(${I}).at);pos.set(l.x+3,0,l.z);py=H(pos.x,pos.z)+1.7;giftPanel(Net.players.get(${I}))})()`);await sleep(300);await a.ev(`giftPanel(Net.players.get(${I}))`);await a.js("[...document.querySelectorAll('#smelt button')].find(x=>/^Give hull/.test(x.textContent)).click();0");await w(b,'S.items.hull==1');ck('gift moves over',await a.ev('S.items.hull')==4);await a.ev('closeSmelt()');
 // two ships in orbit, nose to nose
 const ship=(id,x,flip)=>`(()=>{const r=6335+900,v=Math.sqrt(E.mu/E.r*E.r/(E.r+900)),R=E.r+900,parts=['engine','tank','battery','control lever','antenna','oxygen pump','pilot seat','pilot seat','docking collar'].map((id,i)=>({id,p:[0,i-4,0],q:[0,0,0,1],c:null,tilt:0}));
  const f=unpackVehicle({id:'${id}',name:'Ship 1',kind:'crew',p:[0,R,${x}],v:[-Math.sqrt(E.mu/R),0,0],q:${flip}?[0,1,0,0]:[0,0,0,1],rel:null,body:'Earth',t:spaceClock,parts,phase:'Flight',startup:0,orbitTime:0,engineThrottle:0,throttle:0,spin:[0,0,0],target:'Earth',fuel:11,propellant:'fuel',power:60,heat:0,ablator:0,chute:null,chuteK:0,origin:'Earth',sas:true,camIndex:0,auto:null,warp:0,hold:null});fly=f;aimView(f);flightUI.style.display='block'})()`;
 // The same orbit has to start at the same moment on both clocks.
 const t0=await a.ev('spaceClock');await a.ev(ship('sa',0,false));const P=await a.ev('[fly.p.toArray(),fly.v.toArray(),fly.t]');
 await b.ev(ship('sb',0,true));await b.ev(`(()=>{const f=fly;f.p.set(${P[0]});f.v.set(${P[1]});f.t=${P[2]};let d=spaceClock-f.t,n=Math.max(1,Math.ceil(Math.abs(d)/.05));for(let i=0;i<n;i++){f.v.addScaledVector(gravityAt(f.p,f.t),d/n);f.p.addScaledVector(f.v,d/n);f.t+=d/n}f.p.z-=13})()`);
 await w(b,`!!ghostById('${A}/sa')`);await w(a,`!!ghostById('${I}/sb')`);await sleep(1500);
 const gapA=()=>a.ev(`fly.p.distanceTo(ghostAt(ghostById('${I}/sb'),fly.t).p)`),gapB=()=>b.ev(`fly.p.distanceTo(ghostAt(ghostById('${A}/sa'),fly.t).p)`);const g1=[await gapA(),await gapB()];ck('both see the same gap at 200 m/s',Math.abs(g1[0]-13)<.5&&Math.abs(g1[1]-13)<.5,g1);await sleep(3000);const g2=[await gapA(),await gapB()];ck('the gap holds still',Math.abs(g2[0]-g1[0])<.4&&Math.abs(g2[1]-g1[1])<.4,g2);
 ck('ship can be targeted',await b.ev(`(setTarget('${A}/sa'),targetState(fly).name)`)=='Aino · Ship 1');await b.shot('t3.jpg');
 // dock
 await b.key('KeyG','g');await sleep(300);ck('docking starts',await b.ev('!!fly.dock&&!fly.dock.lead'),await b.ev('noticeEl.textContent'));await w(a,'fly.dock&&fly.dock.lead');await sleep(2500);
 const rel=async()=>[await gapA(),await gapB()];const d1=await rel();ck('held together at the collars',d1.every(d=>d>7&&d<10.5)&&Math.abs(d1[0]-d1[1])<.1,d1);
 ck('collars touch',await b.ev(`(()=>{const g=ghostAt(ghostById('${A}/sa'),fly.t);return worldPort(fly,portsOf(fly)[0]).p.distanceTo(worldPort(g,portsOf(g)[0]).p)})()`)<.05);await b.shot('t4.jpg');
 // Aino burns and turns: Bo follows, and the pair is heavier
 const acc=await a.ev('[fly.accel,shipStats(fly.set).accel]');ck('pair accelerates slower',Math.abs(acc[0]/acc[1]-.5)<.01,acc);const v0=await b.ev('fly.v.toArray()');await a.ev('fly.spin=[.2,0,0];fly.throttle=1');await sleep(2500);await a.ev('fly.throttle=0');await sleep(1500);
 const d2=await rel();ck('stays docked through a burn and a turn',Math.abs(d2[0]-d1[0])<.1&&Math.abs(d2[1]-d1[1])<.1,d2);const dv=await b.ev(`fly.v.distanceTo(new V(${v0}))`);ck('Bo is carried along',dv>5,dv);
 // fuel
 const F=async()=>[await a.ev('fly.fuel'),await b.ev('fly.fuel')];const f0=await F();await b.ev('openTransfer()');await b.js("[...document.querySelectorAll('#smelt button')].find(x=>x.textContent=='Give 10 fuel').click();0");await sleep(900);let f1=await F();ck('fuel given',Math.abs(f1[0]-f0[0]-10)<.1&&Math.abs(f1[1]-f0[1]+10)<.1,[f0,f1]);
 await b.js("[...document.querySelectorAll('#smelt button')].find(x=>x.textContent=='Take as much as fits').click();0");await sleep(1200);const f2=await F();ck('fuel taken back, none lost',f2[1]>f1[1]+5&&Math.abs(f2[0]+f2[1]-f0[0]-f0[1])<.2,f2);await b.ev('closeSmelt()');
 // swap who steers
 await b.ev('dockPanel()');await b.js("[...document.querySelectorAll('#smelt button')].find(x=>x.textContent=='Take the controls').click();0");await w(b,'fly.dock.lead');await w(a,'!fly.dock.lead');await b.ev('fly.throttle=1');await sleep(1500);await b.ev('fly.throttle=0');await sleep(1200);const d3=await rel();ck('works with Bo steering',Math.abs(d3[0]-d1[0])<.1&&Math.abs(d3[1]-d1[1])<.1,d3);
 await b.ev('undock(fly,true)');await w(a,'!fly.dock');await sleep(2500);let d4=await rel();for(let i=0;i<12&&!(d4[0]>d3[0]+.3);i++){await sleep(700);d4=await rel()}ck('undocks and drifts apart',d4[0]>d3[0]+.3&&Math.abs(d4[0]-d4[1])<.5,d4);
 // Bo leaves the ship and rides with Aino
 await b.ev('exitSeat()');await b.ev(`(()=>{const g=ghostAt(ghostById('${A}/sa'),fly.t);fly.p.copy(g.p).addScaledVector(new V(1,0,0).applyQuaternion(g.q),g.size+2);fly.v.copy(g.v)})()`);await b.key('KeyF','f');await sleep(400);ck('Bo gets in as passenger',await b.ev('fly.ride')==A+'/sa',await b.ev('noticeEl.textContent'));
 await w(a,`ridersOf('${A}/sa')==1`);await a.ev('fly.throttle=1');await sleep(2000);await a.ev('fly.throttle=0');await sleep(1000);ck('passenger comes along',await b.ev(`fly.p.distanceTo(ghostById('${A}/sa').p)`)<6);await b.shot('t5.jpg');await a.shot('t6.jpg');
 await b.key('KeyF','f');await sleep(500);ck('passenger gets out',await b.ev("!fly.ride&&fly.kind=='eva'"));
 // back on the ground: board a landed ship
 await b.ev("(()=>{const f=fly;leaveFlight();removeVehicle(f);reframe('Earth',new T.Quaternion());pos.set(0,0,3);py=Math.max(H(0,3),seaAt(0,3))+1.7})()");
 await a.ev("(()=>{const f=fly,b=bodyState('Earth',f.t),up=new V(.0009,1,.0009).normalize();f.p.copy(up).multiplyScalar(E.r+1);touchDown(f,b,up)})()");await w(b,`ghostById('${A}/sa').phase=='Landed'`);await sleep(600);await b.ev(`(()=>{const l=localAt(ghostById('${A}/sa').p);pos.set(l.x+4,0,l.z);py=Math.max(H(pos.x,pos.z),seaAt(pos.x,pos.z))+1.7})()`);await sleep(400);
 await b.key('KeyF','f');await sleep(300);await b.js("[...document.querySelectorAll('#smelt button')].find(x=>x.textContent=='Get in as a passenger').click();0");await sleep(500);ck('boards a landed ship on foot',await b.ev('!!fly&&!!fly.ride'));await b.key('KeyF','f');await sleep(500);ck('and steps out again',await b.ev('!fly'));
 // hostile or broken messages
 await b.js("for(const m of [['c',{v:'x<img>',w:'crew',i:0,of:1,s:[]}],['c',{v:'z',w:'crew',i:0,of:1,s:[['__proto__',0,0,0,0,0,0,1,0,0]]}],['c',{v:'z',w:'crew',i:0,of:1,s:[['hull',1e9,0,0,0,0,0,1,0,0]]}],['b',{i:0,j:0,s:[5,null,[0,null]]}],['m',{T:'a',s:[]}],['m',{T:1,s:[[1,2]]}],['give',{v:'sa',w:'constructor',q:5}],['give',{v:'sa',w:'fuel',q:-5}],['gift',{w:'inv',n:'__proto__',q:5}],['gift',{w:'items',n:'hull',q:1e9}],['back',{v:'sa',w:'fuel',q:500}],['dock',{v:'q',w:'sa'}]])Net.x(...m);0");await sleep(800);
 ck('rubbish changes nothing',await a.ev("fly.fuel<=fly.tank&&Number.isFinite(fly.fuel)&&S.items.hull==4"));
 // the team is remembered, and leaving cleans up
 await b.ev('save()');ck('team saved',await a.ev('S.team.length')==1&&await b.ev('S.team.length')==1);await b.load();await w(a,`![...ghosts.values()].length`);ck('ships of a friend who left are gone',true);
 await sleep(1500);await join(b,'Bo');await b.until('!!window.__ev',60000,'bo rejoins');const I2=await b.js('Net.id');await w(a,`isMate(${I2})`);await w(b,`isMate(${A})`);ck('still a team after rejoining',true);await w(b,`!!ghostById('${A}/sa')`);ck('sees the ship again',true);
 ck('no errors',!a.errs.length&&!b.errs.length,[...a.errs,...b.errs].slice(0,3));const L=[...new Set([...a.logs,...b.logs])].filter(x=>/multiplayer/.test(x));ck('no message failures',!L.length,L.slice(0,4))
 }catch(e){bad++;console.log('STOPPED',tag,e.message)}
 if(srv){try{srv.stdin.write('stop\n')}catch(e){}await sleep(1200);srv.kill();fs.rmSync(data,{recursive:true,force:true})}await B.stop();console.log(tag,bad?bad+' problems':'ALL OK');process.exit(0)})();
