// ---- Ties the game together: what to do next, help that fits what is open, what is new in the bag, and the tutorial.
const onPhone=()=>document.body.classList.contains('touch'),builtOf=id=>objs.some(o=>o.userData.id==id)||(S.placed||[]).some(e=>String(e[0])==id&&(e[5]||0)==here),ownsAny=(...L)=>L.some(id=>S.items[id]>0),openBag=tab=>{if(smeltOpen())closeSmelt();if(tab&&craftTabs().includes(tab))craftTab=tab;if(!open)toggle();else bag()},ovenAt=()=>['3','4','16'].some(builtOf);
// The game stands still behind the help in flight, unless friends are playing too.
let helpHeld=false;
Help.text=touchText;Help.opened=()=>{hideNew();releaseMouse();mouseHeld=false;document.body.classList.toggle('modal',true);if(!paused&&(fly||air)&&!Net_on()){helpHeld=true;paused=true;pausedAt=performance.now();pauseDraw=true}};
Help.closed=()=>{Object.keys(keys).forEach(k=>keys[k]=0);if(helpHeld){helpHeld=false;paused=false}};
// What a topic can open. The last one tells when it fits.
const walking_=()=>!fly&&!air&&!mapOpen,topicTab=(t,id)=>['Open the bag · '+t,()=>openBag(t),()=>walking_()&&!paused&&craftTabs().includes(t)&&(!id||unlocked(id))],resumeFor=f=>()=>{if(paused)resumeGame();f()};
Object.assign(Help.go,{
 start:[['Start the tutorial',resumeFor(()=>startLesson('first')),()=>!SB&&walking_()],['Show missions',resumeFor(()=>openJobs()),()=>careerOn()&&walking_()]],
 tutorial:[['First steps',resumeFor(()=>startLesson('first')),()=>!SB&&walking_()],['First small rocket',resumeFor(()=>startLesson('small')),()=>walking_()&&unlocked('solid motor')],['First rocket to orbit',resumeFor(()=>startLesson('orbit')),()=>walking_()&&orbitParts().every(unlocked)]],
 research:[['Research now',()=>craft(),()=>walking_()&&!paused&&readyNow()]],
 build:[['Open the bag',()=>openBag(),()=>walking_()&&!paused]],
 missions:[['Show missions',resumeFor(()=>openJobs()),()=>careerOn()&&walking_()]],
 satellites:[['Open the map',resumeFor(()=>toggleMap()),()=>!mapOpen]],map:[['Open the map',resumeFor(()=>toggleMap()),()=>!mapOpen]],moon:[['Open the map',resumeFor(()=>toggleMap()),()=>!mapOpen]],planets:[['Open the map',resumeFor(()=>toggleMap()),()=>!mapOpen]],
 stranded:[['Go back to a base',resumeFor(()=>openHomes()),()=>farAway()]],quicksaves:[['Quicksave now',()=>quickSave(),()=>!Net_on()]],speed:[['Open settings',()=>openSettings(),()=>walking_()||paused]],
 sounding:[['Start this lesson',resumeFor(()=>startLesson('small')),()=>walking_()&&unlocked('solid motor')],topicTab('Sounding')],firstorbit:[['Start this lesson',resumeFor(()=>startLesson('orbit')),()=>walking_()&&orbitParts().every(unlocked)],topicTab('Engines')],
 workshop:[topicTab('Machines','workshop')],pipes:[topicTab('Machines','pipe')],power:[topicTab('Power')],ovens:[topicTab('Machines')],planes:[topicTab('Planes')],spaceplanes:[topicTab('Planes')],runways:[topicTab('Runway')],boats:[topicTab('Boats')],rover:[topicTab('Machines','rover')],starship:[topicTab('Starship')],smallprobes:[topicTab('Probes')],solids:[topicTab('Engines','long solid stage')]
});
// Which topic belongs to an open panel.
const PANEL_HELP=[[/^Missions/,'missions'],[/^Stages/,'stages'],[/^Sounding/,'sounding'],[/^Aircraft/,'planes'],[/flight check/,'checks'],[/^Launch pad/,'pads'],[/refinery/i,'fuels'],[/^Workshop/,'workshop'],[/^Electrolyzer/,'hydrolox'],[/^Chest/,'chests'],[/boat|dock$/i,'boats'],[/^Transfer/,'transfer'],[/^Work on/,'spacewalk'],[/^Go back to a base/,'stranded'],[/^(Space station|Docked)/,'docking'],[/^(Settings|Graphics)/,'speed'],[/^(Friends|Give)/,'friends'],[/kiln|furnace/i,'ovens'],[/miner/i,'miners'],[/windmill|steam|generator|battery|pole|solar/i,'power'],[/rover/i,'rover']];
function helpMark(id,label){const q=document.createElement('span');q.className='helpQ';q.tabIndex=0;q.setAttribute('role','button');q.setAttribute('aria-label',label||'Help with this');q.title=q.getAttribute('aria-label');q.onclick=e=>{e.stopPropagation();Help.open(typeof id=='function'?id():id)};q.onkeydown=e=>{if(e.key=='Enter'){e.stopPropagation();q.onclick(e)}};return q}
function markPanel(el,title){const t=PANEL_HELP.find(p=>p[0].test(title));if(t)el.append(helpMark(t[1]))}
// The topic for where you are: F1 and H open it.
function helpHere(){const T=smeltOpen()?PANEL_HELP.find(p=>p[0].test($('smelt').firstChild?.textContent||'')):null;Help.open(T?T[1]:mapOpen?'map':open?'build':fly?.kind=='eva'?'spacewalk':fly?.phase=='Pad'?(fly.unguided?'sounding':'keysfly'):fly?'keysfly':air?.boat?'boats':air?'planes':undefined)}
mapPanel.querySelector('#mapHead').append(helpMark('map','Help with the map'));
// ---- Next step: one line under the research that takes you where you need to go.
const readyNow=()=>{const t=TECH[ORDER[S.t]];return !!t&&can(t[1])&&researchReady()};
const plural=(n,k)=>Math.ceil(n)+' more '+LABEL(k);
function nextStep(){
 const t=TECH[ORDER[S.t]];if(SB||!t)return null;const block=researchBlock(),i=ORDER[S.t],bagOr=(id,tab,make_,place_)=>S.items[id]>0?[place_,()=>pick(hot.indexOf(id))]:[make_,()=>openBag(tab)];
 if(block)return i===flightTech[8]?['Put a probe in orbit',()=>Help.open('firstorbit')]:i===planeTech[0]?['Land a craft on the Moon',()=>Help.open(worldKnown('Moon')?'moon':'satellites')]:['Fly a small rocket to '+(i===11?700:200)+' m',()=>Help.open('sounding')];
 const miss=Object.entries(t[1]).find(([k,n])=>(S.inv[k]||0)<n);if(!miss)return ['Research '+t[0]+' now',()=>craft()];
 const [k,n]=miss,lack=n-(S.inv[k]||0),ore={iron:'hematite',copper:'malachite',gold:'goldore',platinum:'platinumore'}[k];
 if(ore&&(k=='iron'||k=='copper')){
  if(!ovenAt()&&has(3))return bagOr('3','Machines','Craft a kiln','Place your kiln next to a campfire');
  if(S.inv[ore]>=Math.min(lack,5))return ['Smelt '+LABEL(k)+' in an oven · '+Math.floor(S.inv[ore])+' ore ready',()=>Help.open('ovens')];
  if(has(5)&&!builtOf('5'))return bagOr('5','Machines','Craft an auto miner','Place your auto miner');
  return ['Mine '+LABEL(ore)+' · '+plural(lack,k),()=>Help.open('gather')]}
 if(k=='fuel')return builtOf('8')?['Your refinery makes fuel · '+plural(lack,k),()=>Help.open('fuels')]:bagOr('8','Machines','Craft an oil refinery','Place your oil refinery');
 if(k=='science')return ['Get '+plural(lack,k),()=>Help.open('science')];if(k=='helium')return ['Gather helium on the Moon',()=>Help.open('moon')];if(k=='gold'||k=='platinum')return ['Find '+plural(lack,k),()=>Help.open('gold')];
 return ['Gather '+plural(lack,k),()=>Help.open('gather')]
}
const nextB=document.createElement('button');nextB.id='nextB';nextB.innerHTML='<small>Next step</small><span></span>';$('cb').after(nextB);nextB.onclick=()=>{nextB.blur();nextStep()?.[1]()};
function showNext(){const s=nextStep(),t=touchText(s?.[0]||'');nextB.style.display=s?'':'none';if(nextB._t!==t){nextB._t=t;nextB.lastChild.textContent=t}}
// ---- New things in the bag, until you have looked at them.
const freshOf=()=>S.fresh||[];
function unlockedNew(before){const L=recipes().filter(id=>!before.has(id));if(!L.length)return '';S.fresh=[...new Set([...freshOf(),...L])];if(!open)craftTab=craftTabOf(L[0]);return ' · new in your bag: '+L.slice(0,3).map(id=>NAME(id)).join(', ')+(L.length>3?' and '+(L.length-3)+' more':'')}
const newSeen=new Set();function hideNew(){}
function bagShut(){if(newSeen.size&&S.fresh){S.fresh=S.fresh.filter(id=>!newSeen.has(craftTabOf(id)));if(!S.fresh.length)delete S.fresh}newSeen.clear()}
function markNew(L){const F=freshOf();if(F.length)newSeen.add(craftTab);const tabs=new Set(F.map(craftTabOf));for(const b of $('tabs').children)b.classList.toggle('fresh',tabs.has(b.textContent));L.forEach((id,n)=>$('rec').children[n].classList.toggle('fresh',F.includes(id)))}
// ---- The tutorial. Every step waits until you have done it: [text, text for a phone, done, how far, help topic].
const ORBIT_STACK=['long solid stage','decoupler','vacuum solid stage','battery','probe core','control lever','antenna','pointed nosecone'],SMALL_STACK=['fins','solid motor','instrument nose'],orbitParts=()=>ORBIT_STACK;
const countOf=id=>(S.items[id]||0)+objs.filter(o=>o.userData.id==id).length,tickList=L=>()=>L.map(id=>(countOf(id)||fly||SB&&countOf(id)?'✓ ':'○ ')+NAME(id)).join('\n'),haveAll=L=>()=>!!fly||L.every(countOf),
 stacked=L=>()=>{if(fly)return true;const first=objs.filter(o=>o.userData.id==L[0]);return first.some(b=>L.every(id=>objs.some(o=>o.userData.id==id&&Math.hypot(o.position.x-b.position.x,o.position.z-b.position.z)<.6)))},amount=(k,n)=>()=>LABEL(k)+' '+Math.min(n,Math.floor(S.inv[k]||0))+' of '+n;
let lesson=null;
const LESSONS={
 first:{name:'First steps',steps:[
  ['Look around with the mouse, and walk with W, A, S and D.','Push the left circle to walk. Drag anywhere else to look around.',()=>lesson.from.distanceTo(pos)>6],
  ['Walk up to a tree and hold the mouse button until it falls.','Walk up to a tree and hold Use until it falls.',()=>S.inv.wood>=8||S.t>0,amount('wood',8),'gather'],
  ['Now gather stone from a grey rock.','Now gather stone from a grey rock with Use.',()=>S.inv.stone>=5||S.t>0,amount('stone',5),'gather'],
  ['Press B to research the stone axe. It gathers twice as fast.','Press the research button in the top right corner for a stone axe. It gathers twice as fast.',()=>S.t>=1,null,'research'],
  ['Go on until you have researched the campfire. The box in the top right corner shows what it costs.','Go on until you have researched the campfire. The box in the top right corner shows what it costs.',()=>has(1),()=>'Next: '+(TECH[ORDER[S.t]]?.[0]||''),'research'],
  ['Pick the campfire in the bar at the bottom with a number key, point at the ground and press E.','Tap the campfire in the bar at the bottom, look at the ground and press Place.',()=>builtOf('1')||has(4),null,'build'],
  ['Press I to open your bag. Here you craft everything you have researched.','Press Bag. Here you craft everything you have researched.',()=>lesson.bag,null,'build'],
  ['Research the pickaxe. It can mine ore.','Research the pickaxe. It can mine ore.',()=>has(2),()=>'Next: '+(TECH[ORDER[S.t]]?.[0]||''),'research'],
  ['Mine some blue ore. That is iron. Red ore is copper.','Mine some blue ore. That is iron. Red ore is copper.',()=>S.inv.hematite>=5||S.inv.iron>0,amount('hematite',5),'gather'],
  ['Research the kiln and place it close to your campfire, within 5 m.','Research the kiln and place it close to your campfire, within 5 m.',()=>ovenAt(),()=>has(3)?'You have it. Place it now':'Next: '+(TECH[ORDER[S.t]]?.[0]||''),'ovens'],
  ['Point at the kiln and press E. Put in wood and iron ore, and wait a moment.','Look at the kiln and press Use. Put in wood and iron ore, and wait a moment.',()=>S.inv.iron>=1||has(4),amount('iron',1),'ovens'],
  ['You can make metal now. From here on, the box in the top right corner always shows your next step. Press N to see your missions, and F1 for help with anything.','You can make metal now. From here on, the box in the top right corner always shows your next step. Missions are under More, and Help is in the pause menu.',null,null,'start']]},
 small:{name:'First small rocket',steps:[
  ['Open your bag with I and craft these three parts in the Sounding tab.','Open your Bag and craft these three parts in the Sounding tab.',haveAll(SMALL_STACK),tickList(SMALL_STACK),'sounding'],
  ['Place the fins on flat ground, the motor on top of them, and the nose on top of the motor.','Place the fins on flat ground, the motor on top of them, and the nose on top of the motor.',stacked(SMALL_STACK),null,'sounding'],
  ['Point at the rocket and press F, then Launch.','Look at the rocket and press Launch, then Launch again in the list.',()=>!!fly,null,'checks'],
  ['Press Space. The motor lights at once.','Press Launch. The motor lights at once.',()=>!!fly&&fly.phase!='Pad'||lesson.flew,null,'sounding'],
  ['It flies by itself and comes down on a parachute. Watch it, or press B twice to go back.','It flies by itself and comes down on a parachute. Watch it, or press Back to ground twice.',()=>!fly&&!wreckCam,()=>'Best height '+Math.floor(soundTop())+' m','sounding'],
  ['Well done! Reach 200 m and then 700 m to unlock the big rockets. A larger motor helps.','Well done! Reach 200 m and then 700 m to unlock the big rockets. A larger motor helps.',null,null,'sounding']]},
 orbit:{name:'First rocket to orbit',steps:[
  ['Make these parts. Press I and look in the Engines, Return, Power, Control and Structure tabs.','Make these parts. Press Bag and look in the Engines, Return, Power, Control and Structure tabs.',haveAll(ORBIT_STACK),tickList(ORBIT_STACK),'firstorbit'],
  ['Stack them on flat ground in the same order, the long solid stage at the bottom. A jetpack or a ladder helps you reach the top.','Stack them on flat ground in the same order, the long solid stage at the bottom. A jetpack or a ladder helps you reach the top.',stacked(ORBIT_STACK),tickList(ORBIT_STACK),'build'],
  ['Point at the rocket and press F. Look for a ✓ next to Orbit, then press Launch.','Look at the rocket and press Launch. Look for a ✓ next to Orbit, then launch it.',()=>!!fly,null,'checks'],
  ['Press L. Auto orbit lights the engine, steers and drops the empty stage by itself.','Press Auto orbit in the bar at the bottom. It lights the engine, steers and drops the empty stage by itself.',()=>!!fly&&fly.phase!='Pad'||lesson.flew,null,'keysfly'],
  ['Watch it climb. Press M to see the path on the map. Pe is the lowest point, and has to get above 700 m.','Watch it climb. The map shows the path. Pe is the lowest point, and has to get above 700 m.',()=>lesson.orbit,()=>fly&&fly.phase=='Flight'?'Lowest point: '+(p=>p<0?'still in the ground':Math.round(p)+' m')(orbitInfo(fly).pe):'','map'],
  ['You are in orbit! With its antenna and battery this probe is a satellite. Press B to go back to your base.','You are in orbit! With its antenna and battery this probe is a satellite. Press Back to ground to go back to your base.',()=>!fly,null,'satellites'],
  ['Your satellites find the Moon and then the planets. The map shows what to do for each of them.','Your satellites find the Moon and then the planets. The map shows what to do for each of them.',null,null,'satellites']]}
};
const tutor=document.createElement('div');tutor.id='tutor';tutor.className='p';tutor.setAttribute('role','status');tutor.innerHTML='<small></small><p></p><pre></pre><div><button></button><button>Help</button><button>End</button></div>';document.body.append(tutor);tutor.style.display='none';
const [tutNext,tutHelp,tutEnd]=tutor.querySelectorAll('button');
function drawLesson(){
 if(!lesson){tutor.style.display='none';return}const L=LESSONS[lesson.id],s=L.steps[lesson.i],set=(e,t)=>{if(e.textContent!==t)e.textContent=t};
 tutor.style.display=paused&&!helpHeld||Help.on||mapOpen&&onPhone()?'none':'';set(tutor.children[0],L.name+' · '+(lesson.i+1)+' of '+L.steps.length);set(tutor.children[1],s[onPhone()?1:0]);const more=s[3]?.()||'';set(tutor.children[2],more);tutor.children[2].style.display=more?'':'none';
 if(tutor.style.display!='none'){const low=fly||air?flightUI.getBoundingClientRect().bottom:$('inv').getBoundingClientRect().bottom,y=Math.max(40,Math.round(low+7))+'px';if(tutor.style.top!==y)tutor.style.top=y}
 set(tutNext,s[2]?'Skip step':'Done');tutNext.className=s[2]?'':'main';tutEnd.style.display=s[2]?'':'none'
}
function startLesson(id){lesson={id,i:0,from:pos.clone()};S.lesson=[id,0];S.lessons=1;if(smeltOpen())closeSmelt();drawLesson();save()}
function endLesson(all){const id=lesson?.id;lesson=null;delete S.lesson;if(id){opts.taught=true;keepOpts();S.taught=[...new Set([...(S.taught||[]),id])]}if(all)S.lessons=0;drawLesson();save()}
function stepOn(){if(!lesson)return;const L=LESSONS[lesson.id];if(++lesson.i>=L.steps.length)return endLesson();S.lesson=[lesson.id,lesson.i];lesson.from.copy(pos);beep(880,.08);drawLesson()}
tutNext.onclick=()=>{tutNext.blur();stepOn()};tutHelp.onclick=()=>{tutHelp.blur();Help.open(LESSONS[lesson.id].steps[lesson.i][4]||'start')};tutEnd.onclick=()=>{tutEnd.blur();endLesson(true);say('The lesson is over. You can start it again from Help')};
let tutorT=0;
function tutorTick(dt){
 if((tutorT-=dt)>0)return;tutorT=.25;
 if(lesson){
  if(open)lesson.bag=true;if(fly&&fly.phase!='Pad')lesson.flew=true;if(fly&&fly.phase=='Flight'&&!fly.unguided&&orbitInfo(fly).pe>AIR_TOP)lesson.orbit=true;
  const s=LESSONS[lesson.id].steps[lesson.i];if(s[2]&&s[2]())stepOn();drawLesson()
 }else if(S.lessons&&!SB&&!fly&&!air&&!uiModalOpen()){
  // The next lesson comes when its rocket can be built, for those who are following the tutorial.
  const did=S.taught||[];if(!did.includes('small')&&!soundTop()&&unlocked('solid motor'))startLesson('small');else if(!did.includes('orbit')&&!S.completedFlights?.orbit&&orbitParts().every(unlocked))startLesson('orbit')
 }
}
// First-time players get the first lesson. A saved lesson goes on where it was.
if(S.lesson&&LESSONS[S.lesson[0]]?.steps[S.lesson[1]])lesson={id:S.lesson[0],i:S.lesson[1],from:pos.clone()};
else if(!opts.taught&&!SB&&!S.t&&!S.placed?.length&&!S.inv.wood&&!S.inv.stone&&Solo.worlds().length<2)startLesson('first');
drawLesson();showNext();
