// ---- Career: missions, medals, ranks, and tracking satellites that find the Moon and the planets.
// Missions are never needed for research. Each can be swapped for another one, so none of them can hold a player up.
var RANKS=[[0,'Tinkerer'],[60,'Mechanic'],[150,'Engineer'],[300,'Rocket builder'],[500,'Flight director'],[800,'Space pioneer'],[1200,'Legend']];
// Written as a function, because gathering asks for the rank and may do so early.
function rankAt(xp){let n=0;(RANKS||[]).forEach((r,i)=>{if(xp>=r[0])n=i});return n}
const MEDALS=[
 ['iron','First metal','You smelted your first iron',10,()=>S.inv.iron>=1],
 ['power','Lights on','Your base makes its own power',15,()=>S.placed.some(e=>['6','15','17'].includes(String(e[0])))],
 ['deep','Deep down','You stood 10 m below the ground',15,()=>!fly&&!moon&&dugAt(pos.x,pos.z)<-10&&py-1.7<H0(pos.x,pos.z)-9],
 ['rocket','Up and away','Your first rocket passed 200 m',20,()=>soundTop()>=200],
 ['high','High flyer','A rocket passed 700 m, where space begins',30,()=>soundTop()>=700],
 ['space','Edge of space','One of your craft reached space',30,()=>S.space>0],
 ['orbit','Round the world','A craft went all the way around Earth',50,()=>!!(S.completedFlights?.orbit||S.completedFlights?.crewOrbit)],
 ['eyes','Eyes in the sky','Your first tracking satellite is at work',40,()=>S.career.sats>=1],
 ['net','Full coverage','Three tracking satellites watch the sky',50,()=>S.career.sats>=3],
 ['crew','Astronaut','You went around Earth yourself',50,()=>!!S.completedFlights?.crewOrbit],
 ['moon','Touchdown','A craft landed on the Moon',70,()=>!!S.completedFlights?.Moon],
 ['step','One small step','You walked on the Moon',80,()=>!fly&&WORLDS[here].name=='Moon'],
 ['station','A home in orbit','Your space station has its first module',60,()=>S.station?.length>0],
 ['far','Another world','You reached a planet beyond the Moon',120,()=>EXTRAS.some(w=>S.completedFlights?.[w.name])]
];
const careerOn=()=>!SB&&!!S.career,jobAmount=n=>n<20?Math.max(5,Math.round(n)):Math.round(n/5)*5;
// A satellite that can track: an uncrewed craft with a real antenna and power, in an orbit that stays above the air.
const isTracker=v=>v.phase=='Flight'&&!['debris','eva'].includes(v.kind)&&!v.unguided&&!isCrewed(v)&&!!v.has?.dish&&v.power>0&&nearBody(v).name=='Earth'&&orbitInfo(v).pe>AIR_TOP&&orbitInfo(v).ap<400000;
const satsFor=n=>n=='Moon'?1:3;
function worldKnown(n){return SB||n=='Earth'||n=='Sun'||!isWorld(n)||!!S.known?.[n]}
function learnWorld(n,how){if(worldKnown(n))return;(S.known||={})[n]=true;banner(worldText(n).replace(/^t/,'T')+(how?' found':' reached'),how||'It is on your map now');save();if(mapOpen)mapList()}
// The things the next research needs, as a reward worth having.
function jobReward(share,not){
 const c=TECH[ORDER[S.t]]?.[1]||{iron:150,copper:120,fuel:80},r={};for(const [k,n] of Object.entries(c))if(k!=not&&['wood','stone','iron','copper','fuel'].includes(k))r[k]=jobAmount(Math.max(n*share,(k=='fuel'?6:15)*(.6+share)));
 if(!Object.keys(r).length)r[not=='stone'?'wood':'stone']=jobAmount(40*share*2);return r
}
const JOBS={
 deliver:{when:()=>true,make(){
   const L=['wood','stone'];if(S.t>8)L.push('iron','copper');if(has(8))L.push('fuel');if(S.completedFlights?.Moon&&S.inv.helium>0)L.push('helium');const k=L[Math.random()*L.length|0],n=jobAmount(({helium:8,fuel:20}[k]||20+S.t*1.6)*rnd(.8,1.3));
   const who=['A village','The harbour','A school','The railway','A hospital','The observatory'][Math.random()*6|0];return {k,n,title:who+' needs '+LABEL(k),text:'Deliver '+n+' '+LABEL(k),xp:15,reward:jobReward(.45,k),science:4}},
  at:j=>[Math.min(j.n,Math.floor(S.inv[j.k]||0)),j.n],hand:true},
 pod:{when:()=>here==0&&!fly,make(){const u=podSpot(260,620,-1e9);return u&&{u,title:'Supply pod down',text:'Follow the marker and open the pod',xp:20,reward:jobReward(.6),science:3}},
  at:j=>{const d=podDistance(j);return [d<6?1:0,1,d<1e6?kmText(d)+' away':'on Earth']}},
 hill:{when:()=>here==0&&!fly,make(){const u=podSpot(300,900,6);return u&&{u,title:'Map the hills',text:'Walk to the marked high ground and look around',xp:20,reward:jobReward(.5),science:4}},
  at:j=>{const d=podDistance(j);return [d<10?1:0,1,d<1e6?kmText(d)+' away':'on Earth']}},
 dig:{when:()=>has(2),make(){const n=Math.round(rnd(6,has(7)?22:12));return {n,title:'What lies below',text:'Stand at the bottom of a pit '+n+' m deep',xp:20,reward:jobReward(.5),science:3}},
  at:j=>{if(!fly&&!jet)j.best=Math.max(j.best||0,py-1.7<H0(pos.x,pos.z)-1?-dugAt(pos.x,pos.z):0);return [Math.min(j.n,Math.floor((j.best||0)+.05)),j.n,'m']}},
 height:{when:()=>unlocked('solid motor')&&!has(flightTech[5]),make(){const top=soundTop(),n=Math.min(unlocked('large solid motor')?4500:1500,Math.max(250,Math.round(top*1.2/50)*50));return {n,title:'Weather rocket',text:'Fly a sounding rocket above '+kmText(n)+' and land it',xp:25,reward:jobReward(.5),science:6}},at:j=>[Math.min(j.n,Math.round(j.best||0)),j.n,(j.best?'best landing '+kmText(j.best):'')]},
 space:{when:()=>unlocked('large solid motor'),make:()=>({n:(S.space||0)+1,title:'Touch space',text:'Send a craft from Earth into space',xp:25,reward:jobReward(.5),science:5}),at:j=>[(S.space||0)>=j.n?1:0,1]},
 orbit:{when:()=>has(flightTech[5])&&has(flightTech[4]),make(){const lo=Math.round(rnd(8,20))*100,hi=lo+Math.round(rnd(8,30))*100;return {lo,hi,old:vehicles.map(v=>v.id),title:'Place a satellite',text:'Put a new uncrewed craft in an orbit between '+kmText(lo)+' and '+kmText(hi),xp:45,reward:jobReward(.8),science:10}},
  at:j=>[vehicles.some(v=>!j.old.includes(v.id)&&v.phase=='Flight'&&v.kind=='probe'&&!v.unguided&&nearBody(v).name=='Earth'&&orbitInfo(v).pe>=j.lo&&orbitInfo(v).ap<=j.hi&&v.engineThrottle<.02)?1:0,1]},
 back:{when:()=>S.space>0&&has(flightTech[5])&&unlocked('heat shield'),make:()=>({title:'There and back',text:'Bring a craft home from space, within 3 km of a base',xp:45,reward:jobReward(.8),science:10}),at:j=>[j.done?1:0,1,j.far?'last one '+kmText(j.far)+' off':'']},
 lander:{when:()=>S.completedFlights?.orbit&&worldKnown('Moon')&&has(flightTech[7]),make:()=>({title:'Moon delivery',text:'Land a new craft on the Moon in one piece',xp:70,reward:jobReward(1),science:15}),at:j=>[j.done?1:0,1]},
 sats:{when:()=>has(flightTech[5])&&has(flightTech[4])&&S.career.sats<3,make(){const n=S.career.sats<1?1:3;return {n,title:n==1?'Find the Moon':'Look further out',text:(n==1?'Put a tracking satellite':'Have 3 tracking satellites')+' in orbit around Earth. It needs an antenna, power and no crew',xp:50,reward:jobReward(.8),science:10}},at:j=>[Math.min(j.n,S.career.sats),j.n]}
};
// A dry place on the ground, some way off, and higher than here by at least rise.
function podSpot(near,far,rise){
 const y0=H0(pos.x,pos.z)-sag(pos.x,pos.z);let best=null,top=-1e9;
 for(let i=0;i<60;i++){const a=rnd(0,TAU),d=rnd(near,far)/R_EARTH,up=new V(Math.sin(d)*Math.cos(a),Math.cos(d),Math.sin(d)*Math.sin(a)).applyQuaternion(frame).normalize(),h=terrainHeightXYZ(up.x*R_EARTH,up.y*R_EARTH,up.z*R_EARTH,R_EARTH);
  if(h<SEA+1.5||h>160)continue;if(rise<0)return up.toArray().map(n=>+n.toFixed(8));if(h>top){top=h;best=up}}
 return best&&top>y0+rise?best.toArray().map(n=>+n.toFixed(8)):null
}
function newJob(skip=[]){
 const have=new Set([...S.career.jobs.map(j=>j.kind),...skip]);let L=Object.keys(JOBS).filter(k=>!have.has(k)&&JOBS[k].when());
 // New kinds of missions come first, so the list follows what you have just learned.
 L.sort((a,b)=>(S.career.did[a]||0)-(S.career.did[b]||0)||Math.random()-.5);if(L.includes('sats')&&S.career.sats<1)L=['sats',...L.filter(k=>k!='sats')];if(!L.length)L=['deliver'];
 for(const kind of [...L,'deliver']){const j=JOBS[kind].make();if(j)return {id:Date.now().toString(36)+(Math.random()*1e4|0),kind,...j}}
}
function fillJobs(){const c=S.career;while(c.jobs.length<3)c.jobs.push(newJob())}
function jobList(r){return Object.entries(r).map(([k,n])=>n+' '+LABEL(k)).join(', ')}
function earn(xp){
 const c=S.career,was=rankAt(c.xp);c.xp+=xp;const now=rankAt(c.xp);
 if(now>was)banner('You are now: '+RANKS[now][1],'Rank '+(now+1)+' of '+RANKS.length+' · you gather more and your miners work faster',true)
}
function finishJob(j){
 const c=S.career,i=c.jobs.indexOf(j);if(i<0)return;if(j.kind=='deliver'){if(!(S.inv[j.k]>=j.n))return;S.inv[j.k]-=j.n}
 for(const [k,n] of Object.entries(j.reward))S.inv[k]=(S.inv[k]||0)+n;S.inv.science+=j.science||0;c.did[j.kind]=(c.did[j.kind]||0)+1;c.count++;c.jobs.splice(i,1);
 banner('Mission done: '+j.title,'+'+jobList(j.reward)+(j.science?', '+j.science+' science':''));earn(j.xp);fillJobs();showPod();save();if(jobsOpen())openJobs()
}
// Called when a craft comes down in one piece, before its peak height is forgotten.
function careerLanded(f,b){
 if(!careerOn()||f.kind=='debris'||f.ghost)return;const top=f.unguided?f.maxAlt||0:0;
 for(const j of S.career.jobs){
  if(j.kind=='height'&&b.name=='Earth'&&f.unguided)j.best=Math.max(j.best||0,top);
  if(j.kind=='lander'&&b.name=='Moon'&&f.origin=='Earth')j.done=true;
  if(j.kind=='back'&&b.name=='Earth'&&f.spaced&&!f.unguided){const at=f.p.clone().sub(b.p).normalize(),d=Math.min(1e9,...baseList().filter(m=>m.body=='Earth').map(m=>m.p.clone().normalize().angleTo(at)*b.r));if(d<3000)j.done=true;else j.far=Math.round(d)}
 }
}
// ---- Supply pods lie on the ground with their parachute beside them.
let podMesh=null,podKey='';
function podDistance(j){if(here!=0||!j.u)return 1e9;const u=new V().fromArray(j.u);return u.angleTo(globalAt(fly?0:pos.x,0,fly?0:pos.z).normalize())*R_EARTH+(fly?1e4:0)}
function showPod(){
 const j=careerOn()&&here==0&&S.career.jobs.find(j=>j.kind=='pod'),l=j&&localAt(new V().fromArray(j.u).multiplyScalar(R_EARTH)),near=l&&Math.hypot(l.x,l.z)<140&&l.y>-100,key=near?j.id+l.x.toFixed(1)+','+l.z.toFixed(1):'';if(key==podKey)return;podKey=key;
 if(podMesh){sc.remove(podMesh);podMesh=null}if(!near)return;
 const g=podMesh=new T.Group();mesh(cyl(.45,.62,1,18),mat(0xe8ebee,{roughness:.5}),0,.5,0,g);mesh(cyl(.47,.53,.14,18),mat(0xd8702a),0,.72,0,g);mesh(cyl(.66,.6,.12,18),mat(0x3a2418),0,.06,0,g);mesh(cyl(.3,.44,.22,18),mat(0x98a2ac,{metalness:.5}),0,1.1,0,g);
 const c=mesh(canopyGeo,canopyMat,2.1,-.1,.7,g);c.scale.set(1.7,.38,1.3);c.rotation.set(.12,.5,-.08);const b=mesh(new T.SphereGeometry(.08,10,8),new T.MeshBasicMaterial({color:0xff5a3a}),0,1.27,0,g);g.userData.blink=b;
 g.position.set(l.x,H(l.x,l.z)-.05,l.z);g.rotation.z=.12;sc.add(g)
}
function jobMarks(name){return careerOn()&&name=='Earth'?S.career.jobs.filter(j=>j.u).map(j=>{const u=new V().fromArray(j.u);return [u.multiplyScalar(R_EARTH+terrainHeightXYZ(u.x*R_EARTH,u.y*R_EARTH,u.z*R_EARTH,R_EARTH)),j.kind=='pod'?'● Supply pod':'● High ground']}):[]}
// ---- Good news in the middle of the screen, one at a time.
const newsBox=document.createElement('div');newsBox.id='news';newsBox.setAttribute('role','status');document.body.appendChild(newsBox);const newsLine=[];let newsT=0;
function banner(title,sub,big){if(big||newsLine.length<6)newsLine.push([title,sub,big])}
function newsTick(dt){
 newsT-=dt;{const up=$('smelt').style.display=='block';newsBox.classList.toggle('up',up);document.body.classList.toggle('panelUp',up)}if(newsT>0)return;if(!newsLine.length){newsBox.classList.remove('on');return}
 const [a,b,big]=newsLine.shift();newsBox.innerHTML='<b></b><small></small>';newsBox.children[0].textContent=a;newsBox.children[1].textContent=b||'';
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches)for(let i=0;i<(big?36:18);i++){const e=document.createElement('i');e.style.cssText=`left:${50+rnd(-34,34)}%;background:${['#ffd45a','#5dff9a','#7fe4ff','#ff8a5a','#fff'][i%5]};--x:${rnd(-90,90)|0}px;--y:${rnd(40,130)|0}px;--r:${rnd(-540,540)|0}deg;animation-delay:${rnd(0,.25).toFixed(2)}s`;newsBox.appendChild(e)}
 newsBox.classList.add('on');newsT=newsLine.length?3.2:4.6;(big?[523,659,784,1047,1319]:[523,659,784]).forEach((f,i)=>setTimeout(()=>beep(f,.22,'triangle',.06),i*110))
}
// ---- The mission panel, and one line of it on the screen.
const jobsOpen=()=>$('smelt').style.display=='block'&&$('smelt').dataset.jobs=='1'&&$('smelt').firstChild?.textContent=='Missions';
function jobState(j){const [a,n,note]=JOBS[j.kind].at(j);return {a,n,done:a>=n,text:n>1?(j.kind=='height'?kmText(a)+' / '+kmText(n):a+' / '+n):note||'',note:n>1?note:''}}
function openJobs(){
 if(!careerOn()||fly)return;const c=S.career,r=rankAt(c.xp),next=RANKS[r+1],add=panel(null,'Missions'),el=$('smelt');el.dataset.jobs='1';
 const head=document.createElement('div');head.className='jobHead';head.innerHTML='<b></b><div><i></i></div><small></small>';head.children[0].textContent=RANKS[r][1];head.children[1].firstChild.style.width=(next?(c.xp-RANKS[r][0])/(next[0]-RANKS[r][0])*100:100)+'%';head.children[2].textContent=next?(next[0]-c.xp)+' more points to '+next[1]:'The highest rank';el.append(head);
 for(const j of c.jobs){const s=jobState(j),d=document.createElement('div');d.className='job'+(c.track==j.id?' on':'');d.innerHTML='<b></b><span></span><small></small><div></div>';d.children[0].textContent=j.title;d.children[1].textContent=j.text+(s.text?' · '+s.text:'');d.children[2].textContent='Reward: '+jobList(j.reward)+(j.science?', '+j.science+' science':'')+' · '+j.xp+' points';
  const b=(t,fn,off)=>{const q=document.createElement('button');q.textContent=t;q.disabled=!!off;q.onclick=fn;d.children[3].append(q)};
  if(j.kind=='deliver')b('Deliver',()=>finishJob(j),!s.done);b(c.track==j.id?'Shown on screen':'Show on screen',()=>{c.track=j.id;ui();openJobs()});b('Swap',()=>{const i=c.jobs.indexOf(j);c.jobs.splice(i,1);c.jobs.splice(i,0,newJob([j.kind]));showPod();save();openJobs()});el.append(d)}
 const m=document.createElement('div');m.className='medals';const got=MEDALS.filter(x=>c.seen.includes(x[0]));m.innerHTML='<b></b>';m.firstChild.textContent='Medals · '+got.length+' of '+MEDALS.length;for(const x of MEDALS){const s=document.createElement('span'),on=c.seen.includes(x[0]);s.className=on?'on':'';s.textContent=(on?'★ ':'☆ ')+x[1];s.title=x[2];m.append(s)}el.append(m);add('Close',closeSmelt)
}
const jobLine=document.createElement('button');jobLine.id='jobLine';jobLine.onclick=()=>{jobLine.blur();openJobs()};$('tech').appendChild(jobLine);jobLine.style.display='none';
function careerStart(){
 if(SB)return;const fresh=!S.career||typeof S.career!='object',c=S.career=Object.assign({xp:0,seen:[],jobs:[],did:{},count:0,sats:0,t:S.t},fresh?{}:S.career);
 if(!Recover.num(c.xp))c.xp=0;if(!Recover.num(c.sats))c.sats=0;for(const k of ['seen','jobs'])if(!Array.isArray(c[k]))c[k]=[];if(!c.did||typeof c.did!='object')c.did={};
 c.jobs=c.jobs.filter(j=>{try{return j&&JOBS[j.kind]&&j.reward&&typeof j.title=='string'&&Array.isArray(JOBS[j.kind].at(j))}catch(e){return false}}).slice(0,3);S.known||={};
 // Worlds and deeds from before there were missions count, without a row of banners.
 for(const w of WORLDS.slice(1))if(S.completedFlights?.[w.name]||here==worldId(w.name)||vehicles.some(v=>nearBody(v).name==w.name))S.known[w.name]=true;
 if(fresh){c.xp=S.t*4;for(const m of MEDALS)try{if(m[4]()){c.seen.push(m[0]);c.xp+=m[3]}}catch(e){}c.t=S.t}
 if(!S.known.Moon&&S.completedFlights?.Moon)S.known.Moon=true;fillJobs()
}
let careerT=0;
function careerTick(dt){
 newsTick(dt);if(podMesh)podMesh.userData.blink.visible=time%1<.5;careerT-=dt;if(careerT>0)return;careerT=.5;if(!careerOn())return;const c=S.career;
 if(S.t>c.t){earn((S.t-c.t)*4);c.t=S.t}else if(S.t<c.t)c.t=S.t;
 c.sats=vehicles.filter(isTracker).length;
 if(c.sats)for(const w of WORLDS.slice(1))if(!S.known[w.name]&&c.sats>=satsFor(w.name))learnWorld(w.name,c.sats==1?'Your tracking satellite sees it. It is on your map now':'Your '+c.sats+' tracking satellites see it. It is on your map now');
 const at=fly&&fly.phase=='Flight'?nearBody(fly).name:!fly?WORLDS[here].name:'';if(at&&!worldKnown(at))learnWorld(at);
 for(const m of MEDALS)if(!c.seen.includes(m[0])&&m[4]()){c.seen.push(m[0]);banner('★ '+m[1],m[2],m[3]>=50);earn(m[3]);save()}
 for(const j of [...c.jobs])if(!JOBS[j.kind].hand&&jobState(j).done){if(j.kind=='pod')play('bell');finishJob(j)}
 showPod();const j=c.jobs.find(j=>j.id==c.track)||c.jobs[0];
 if(j){const s=jobState(j),t='<b></b><small></small>';if(!jobLine.firstChild)jobLine.innerHTML=t;const a=j.title,b=j.kind=='deliver'&&s.done?'Ready to deliver (N)':j.text+(s.text?' · '+s.text:'');if(jobLine.firstChild.textContent!=a)jobLine.firstChild.textContent=a;if(jobLine.lastChild.textContent!=b)jobLine.lastChild.textContent=b;jobLine.className=j.kind=='deliver'&&s.done?'ready':''}
 jobLine.style.display=j?'':'none'
}
careerStart();
