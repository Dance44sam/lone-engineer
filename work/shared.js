// Used by both the main menu and the game: solo worlds, settings, controls and the guide.
// ---- Recovery. A world is never locked out or overwritten because something in it is broken.
// Broken things are set aside in the save (S.aside), and tried again when the game itself has changed.
const Recover={key:'',raw:null,level:0,failed:false,resume:'',told:'',BUILD:'',
 get(o,k){try{return o[k]}catch(e){return null}},
 build(){return Recover.BUILD||=String(start.toString().length)},
 num:v=>typeof v=='number'&&Number.isFinite(v),
 put(s,k,e,why){(Array.isArray(s.aside)?s.aside:s.aside=[]).push({k,e,why:String(why||'').slice(0,120),b:Recover.build()});if(s.aside.length>3000)s.aside.shift()},
 okPart:e=>Array.isArray(e)&&e.length>=4&&e.length<40&&(typeof e[0]=='string'||typeof e[0]=='number')&&[1,2,3].every(i=>Recover.num(e[i]))&&(e[8]==null||Array.isArray(e[8])&&e[8].length==3&&e[8].every(Recover.num))&&(e[9]==null||Array.isArray(e[9])&&e[9].length==4&&e[9].every(Recover.num)),
 okCraft:d=>!!d&&typeof d=='object'&&[['p',3],['v',3],['q',4]].every(([k,n])=>Array.isArray(d[k])&&d[k].length==n&&d[k].every(Recover.num))&&(d.t==null&&d.t!==null||Recover.num(d.t))&&Array.isArray(d.parts)&&d.parts.length>0&&d.parts.every(p=>p&&typeof p.id=='string'&&Array.isArray(p.p)&&p.p.every(Recover.num)&&Array.isArray(p.q)&&p.q.every(Recover.num)),
 // Reads a save. Throws when it cannot be read at all, so that nothing is written over it.
 open(key,raw){
  Recover.key=key;Recover.raw=raw||null;Recover.failed=true;Recover.level=0;Recover.told='';
  try{const [k,l]=(sessionStorage.le_repair||'').split('|');delete sessionStorage.le_repair;if(k===key)Recover.level=+l||0}catch(e){}
  if(!raw)return {};let s;try{s=JSON.parse(raw)}catch(e){throw new Error('The save of this world is damaged and cannot be read')}
  if(!s||typeof s!='object'||Array.isArray(s))throw new Error('The save of this world is damaged and cannot be read');
  return Recover.tidy(s,Recover.level)},
 // Puts right what can be put right, and sets aside the rest. level 1 opens without craft, level 2 also without the base.
 tidy(s,level){
  const had=(Array.isArray(s.aside)?s.aside:[]).filter(a=>a&&typeof a=='object'),now=Recover.build();s.aside=[];if(!s.aside.length)delete s.aside;
  for(const a of had){if(a.b===now||level){(s.aside||=[]).push(a);continue}
   // The game has changed since, so it gets another try.
   if(a.k=='part'){if(Array.isArray(s.placed||(s.placed=[])))s.placed.push(a.e)}else if(a.k=='craft'){if(Array.isArray(s.vehicles||(s.vehicles=[])))s.vehicles.push(a.e)}else if(a.k=='field'&&a.name&&s[a.name]===undefined)s[a.name]=a.e}
  for(const k of ['inv','items']){if(s[k]!==undefined&&(!s[k]||typeof s[k]!='object'||Array.isArray(s[k])))delete s[k];if(s[k])for(const n of Object.keys(s[k]))if(!Recover.num(s[k][n]))s[k][n]=0}
  if(s.inv)for(const n of ['wood','stone','iron','copper','fuel','helium'])if(!Recover.num(s.inv[n]))s.inv[n]=0;
  if(!(Recover.num(s.t)&&s.t>=0))s.t=0;
  for(const k of ['spaceTime','solarTime'])if(s[k]!==undefined&&!Recover.num(s[k]))delete s[k];
  for(const [k,name,ok] of [['placed','part',Recover.okPart],['vehicles','craft',Recover.okCraft]]){if(s[k]===undefined)continue;if(!Array.isArray(s[k])){delete s[k];continue}
   if(!s.worldV&&k=='vehicles')continue;s[k]=s[k].filter(e=>{if(ok(e))return true;if(e)Recover.put(s,name,e,'Its numbers are damaged');return false})}
  for(const k of ['drops','shards','burns','station','team'])if(s[k]!==undefined&&!Array.isArray(s[k]))delete s[k];if(s.drops)s.drops=s.drops.filter(d=>Array.isArray(d)&&['inv','items'].includes(d[0])&&[2,3,4].every(i=>Recover.num(d[i])));
  if(level>=1){for(const d of s.vehicles||[])Recover.put(s,'craft',d,'Opened without craft');s.vehicles=[];s.activeVehicle=null;s.aboard=false;delete s.shards;delete s.burns;delete s.missing}
  if(level>=2){for(const e of s.placed||[])Recover.put(s,'part',e,'Opened without the base');s.placed=[];
   for(const k of Object.keys(s)){const v=s[k];if(['inv','items','names','aside','placed','vehicles'].includes(k)||v===null||typeof v!='object')continue;s.aside.push({k:'field',name:k,e:v,why:'Opened without the base',b:now});delete s[k]}
   s.here=0;s.moon=false}
  return s},
 // The copy from the last time this world opened without trouble.
 copy(key=Recover.key){try{const t=localStorage[key+'_good'],i=t?t.indexOf('|'):-1;return i>0?{time:+t.slice(0,i)||0,raw:t.slice(i+1)}:null}catch(e){return null}},
 // Called once the world has been running for a while: what was opened is known to work.
 fine(){Recover.failed=false;if(Recover.raw&&!Recover.level&&Recover.raw.length>200)try{localStorage[Recover.key+'_good']=Date.now()+'|'+Recover.raw}catch(e){try{localStorage.removeItem(Recover.key+'_good')}catch(e){}}Recover.raw=null},
 // When the browser is full, the spare copies go first.
 room(){let n=0;try{for(const k of Object.keys(localStorage))if(/^lone.*_(good|quick2)$/.test(k)){localStorage.removeItem(k);n++}}catch(e){}return n},
 again(level){try{if(level)sessionStorage.le_repair=Recover.key+'|'+level;if(Recover.resume)sessionStorage.le_resume=Recover.resume}catch(e){}location.reload()},
 // What to do when a world does not open or keeps failing.
 choices(box,e,running){
  const old=box.querySelector('#rescue');old?.remove();const at=document.createElement('div');at.id='rescue';const add=(t,sub,fn)=>{const b=document.createElement('button'),q=document.createElement('small');b.textContent=t;q.textContent=sub;b.append(q);b.onclick=()=>fn(b);at.append(b);return b};
  const next=Math.min(2,Recover.level+1),copy=Recover.copy(),note=document.createElement('small');note.textContent='Nothing in your world has been deleted.';at.append(note);
  add('Try again','Opens it the normal way',()=>Recover.again(0));
  if((Recover.raw||running)&&!/cannot be read/.test(e?.message))add('Repair and open',next==1?'Opens without your craft in flight. They are kept aside':'Opens without your base and craft. They are kept aside, with your resources and research in place',()=>Recover.again(next));
  if(copy){const m=Math.max(1,Math.round((Date.now()-copy.time)/6e4)),t=m<60?m+' min':m<2880?Math.round(m/60)+' h':Math.round(m/1440)+' days';let sure=0;add('Go back to an earlier copy','From '+t+' ago, when it last opened well',b=>{if(!sure){sure=1;b.firstChild.textContent='Press again. Everything after that is lost';return}try{localStorage[Recover.key]=copy.raw}catch(e){b.firstChild.textContent='This browser has no room for it';return}Recover.again(0)})}
  let raw=null;try{raw=localStorage[Recover.key]||Recover.raw}catch(e){}
  if(raw)add('Save this world to a file','To keep it safe, or to send it to the maker of the game',()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({game:'lone-engineer',v:1,error:String(e?.stack||e).slice(0,2000),data:{[Recover.key]:raw,...(localStorage.le_solo?{le_solo:localStorage.le_solo}:{})}})],{type:'application/json'}));a.download='pickaxe-to-orbit-world.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)});
  add('Main menu','',()=>{try{delete sessionStorage.le_resume;delete sessionStorage.le_repair}catch(e){}location.reload()});box.append(at);at.querySelector('button').focus({preventScroll:true})}
};
// ---- Solo worlds. The first campaign and sandbox keep the saves they always had (id '').
const Solo={id:'',name:'',MAX:20,
 key:(mode,id)=>'lone'+(id?'_w'+id:'')+(mode=='sand'?'_sb':''),
 clean:t=>String(t??'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,24),
 // Every save in this browser is listed, also when its name was lost.
 worlds(){
  let L=[];try{L=JSON.parse(localStorage.le_solo||'[]')}catch(e){}const known=new Map((Array.isArray(L)?L:[]).filter(w=>w&&typeof w=='object').map(w=>[Solo.key(w.mode,w.id),w])),W=[];
  try{for(const k of Object.keys(localStorage)){const m=k.match(/^lone(?:_w([a-z0-9]{8}))?(_sb)?$/);if(!m)continue;const w=known.get(k),mode=m[2]?'sand':'camp';W.push({id:m[1]||'',mode,name:Solo.clean(w?.name)||(m[2]?'Sandbox':'Campaign'),time:Number(w?.time)||0})}}catch(e){}
  return W.sort((a,b)=>b.time-a.time||a.name.localeCompare(b.name))},
 keep(L){try{localStorage.le_solo=JSON.stringify(L)}catch(e){}},
 note(w){Solo.keep([{...w,time:Date.now()},...Solo.worlds().filter(o=>o.id!==w.id||o.mode!==w.mode)])},
 fresh(mode,name){const base=Solo.clean(name)||'My world',W=Solo.worlds();let n=1,t=base;while(W.some(w=>w.name==t)){const end=' '+(++n);t=base.slice(0,24-end.length)+end}
  return {id:[...crypto.getRandomValues(new Uint8Array(8))].map(x=>'abcdefghijklmnopqrstuvwxyz0123456789'[x%36]).join(''),mode,name:t}},
 rename(w,name){Solo.keep(Solo.worlds().map(o=>o.id===w.id&&o.mode===w.mode?{...o,name:Solo.clean(name)||w.name}:o))},
 drop(w){const k=Solo.key(w.mode,w.id);try{localStorage.removeItem(k);for(const end of ['_revert','_good','_quick','_quick2'])localStorage.removeItem(k+end)}catch(e){}Solo.keep(Solo.worlds())},
 play(w){Solo.id=w.id;Solo.name=w.name;Solo.note(w);Recover.resume=w.mode+':'+w.id;go(w.mode=='sand',w.name)}
};
// ---- Settings
const COARSE=matchMedia('(pointer:coarse)').matches;
const OPTS={wUp:false,sens:1,fov:72,sound:true,music:true,vol:.8,musicVol:.55,markers:true,third:false,gfx:'auto',fps:false,touch:'auto',hold:true,puffy:false,weather:true,autostage:true,landback:true},opts={};
function loadOpts(){for(const k in opts)delete opts[k];Object.assign(opts,OPTS);try{Object.assign(opts,JSON.parse(localStorage.le_opts||'{}'))}catch(e){}}
loadOpts();
const keepOpts=()=>{try{localStorage.le_opts=JSON.stringify(opts)}catch(e){}};
// ---- Graphics levels. res: drawing sharpness, view: how far detail reaches, fine: surface detail and smooth edges (set when the game starts).
// orbit: how finely the ground is drawn when seen from high up.
// shade: soft shading in corners and glow around bright things, shiny: polished parts mirror what is around them. leaf: trees made of single leaves. Auto never picks Fabulous or Beautiful.
const LEVELS=['low','medium','high','fabulous','beautiful'],GFX={low:{res:.8,shadows:0,grass:1,view:0,clouds:1,fine:0,shade:0,shiny:0,orbit:0},medium:{res:1.25,shadows:1,grass:2,view:1,clouds:1,fine:1,shade:0,shiny:0,orbit:0},high:{res:1.75,shadows:2,grass:3,view:2,clouds:2,fine:1,shade:0,shiny:0,orbit:1},fabulous:{res:2,shadows:3,grass:4,view:3,clouds:3,fine:1,shade:1,shiny:1,orbit:2,leaf:0},beautiful:{res:2,shadows:3,grass:4,view:3,clouds:3,fine:1,shade:1,shiny:1,orbit:2,leaf:1}};for(const k in GFX)GFX[k].leaf||=0;
// Browsers only tell roughly how much memory and how many processor threads there are.
const guessLevel=(memory=8,threads=8,chromebook=false,touch=false)=>memory<=4||threads<=2?0:chromebook||touch||threads<=4?1:2;
const autoLevel=()=>LEVELS[Math.min(guessLevel(navigator.deviceMemory,navigator.hardwareConcurrency,/CrOS/.test(navigator.userAgent),COARSE),opts.slowed??2)];
const G={};
function pickGfx(){
 if(!GFX[opts.gfx]&&opts.gfx!='custom')opts.gfx='auto';Object.assign(G,GFX[opts.gfx=='auto'?autoLevel():opts.gfx]||GFX.medium);
 if(opts.gfx=='custom'&&opts.own)for(const k in GFX.beautiful){const v=opts.own[k];if(Number.isFinite(v)&&v>=0&&v<=(k=='orbit'?3:GFX.beautiful[k]))G[k]=v}G.res=Math.max(.5,G.res)
}
pickGfx();
const gfxName=()=>opts.gfx=='auto'?'Auto ('+autoLevel()+')':opts.gfx[0].toUpperCase()+opts.gfx.slice(1);
// The rows of the settings. on: what the running game does at once, and where the other pages are.
function settingsMain(add,at,on){
 const flip=(label,key,then)=>add(label+' · '+(opts[key]?'on':'off'),()=>{opts[key]=!opts[key];keepOpts();then?.();on.again()});
 const slider=(label,key,min,max,step,apply)=>{const row=document.createElement('label'),i=document.createElement('input'),t=document.createElement('div');
  row.style.display='block';i.type='range';i.min=min;i.max=max;i.step=step;i.value=opts[key];i.style.width='100%';
  const show=()=>t.textContent=label+' · '+opts[key];show();
  i.oninput=()=>{opts[key]=Number(i.value);show();apply?.();keepOpts()};
  row.append(t,i);at.appendChild(row)};
 add('Graphics · '+gfxName(),on.graphics);
 if(canFull)add(isFull()?'Leave full screen':'Full screen',()=>toggleFull().then(on.again));
 if(appleTouch&&!onHome())add('Full screen from the Home Screen',homeTip);
 flip('Sound effects','sound',on.sound);flip('Music','music',on.sound);slider('Volume','vol',0,1,.05);slider('Music volume','musicVol',0,1,.05);
 slider('Look sensitivity','sens',.3,2.5,.1);slider('Field of view','fov',55,100,1,on.fov);
 add('Empty stages · '+(opts.autostage?'drop by themselves while the engines run':'wait for Space, except when an assist flies'),()=>{opts.autostage=!opts.autostage;keepOpts();on.again()});
 add('Reusable stages · '+(opts.landback===false?'use all their fuel':'save fuel to land by themselves'),()=>{opts.landback=opts.landback===false;keepOpts();for(const f of typeof vehicles=='object'?vehicles:[])restat(f);on.again()});
 add('Cursor while turning the camera in flight · '+(opts.hold?'stays in place (the browser may show an Esc message)':'moves freely, no Esc message'),()=>{opts.hold=!opts.hold;keepOpts();on.again()});
 add('Pitch keys · '+(opts.wUp?'W is nose up':'W is nose down, as in KSP'),()=>{opts.wUp=!opts.wUp;keepOpts();on.again()});
 add('Touch buttons · '+({on:'always',off:'never'}[opts.touch]||'when you touch the screen'),()=>{opts.touch=opts.touch=='auto'?'on':opts.touch=='on'?'off':'auto';keepOpts();on.touch?.();on.again()});
 flip('Markers while walking','markers');
 flip('Third-person view','third',on.third);
 add('Adds an outside view to ships, planes, boats and spacewalks. Sounding rockets always use their nose camera.')
}
function settingsGraphics(add,on){
 const dpr=Math.min(devicePixelRatio,2),done=()=>{keepOpts();on.apply();on.again()},pick=(label,key,L,next)=>{
  let i=L.findIndex(l=>l[1]===G[key]);if(key=='res'){i=L.findIndex(l=>l[1]>=Math.min(dpr,G.res)-.001);if(i<0)i=L.length-1}
  add(label+' · '+L[i][0]+(next&&on.fine!=null&&(G.fine>0)!=on.fine?' · from the next start':''),()=>{opts.own={...G,[key]:L[(i+1)%L.length][1]};opts.gfx='custom';done()})};
 add('Quality · '+gfxName(),()=>{const L=['auto',...LEVELS];opts.gfx=L[(L.indexOf(opts.gfx)+1)%L.length];delete opts.slowed;
  // Fabulous and Beautiful come with 3D clouds. Leaving them puts the clouds back as they were.
  if(opts.gfx=='beautiful'&&on.puffy&&'puffyWas' in opts);else if(opts.gfx=='fabulous'&&on.puffy){opts.puffyWas=opts.puffy;opts.puffy=true}else if('puffyWas' in opts){opts.puffy=opts.puffyWas;delete opts.puffyWas}done()});
 add('Auto picks a level for this computer, and goes down by itself if the game runs slowly. Fabulous and Beautiful are for strong graphics cards. Beautiful adds trees with real leaves, ferns and flowers. Changing anything below makes it Custom.');
 const sharp=[...[.5,.65,.8,1,1.25,1.75].filter(v=>v<dpr-.01),2].map(v=>[Math.round(Math.min(v,dpr)/dpr*100)+'%',v]);
 pick('Sharpness','res',sharp);pick('Shadows','shadows',[['off',0],['simple',1],['sharp',2],['very sharp',3]]);pick('Grass','grass',[['off',0],['a little',1],['some',2],['lots',3],['a meadow',4]]);
 pick('Distant detail','view',[['near',0],['medium',1],['far',2],['very far',3]]);pick('Trees','leaf',[['simple',0],['real leaves',1]]);pick('Ground detail from orbit','orbit',[['low',0],['medium',1],['high',2],['very high',3]]);pick('Sky and clouds','clouds',[['no clouds',0],['simple',1],['full',2],['finest',3]]);pick('Surface detail','fine',[['low',0],['full',1]],true);
 if(on.puffy)pick('Soft shading and glow','shade',[['off',0],['on',1]]);pick('Reflections on polished parts','shiny',[['off',0],['on',1]]);
 const puffy=opts.puffy&&on.puffy&&G.clouds>0,pf=add('3D clouds · '+(on.puffy?puffy?'on':'off':'not available on this device'),()=>{opts.puffy=!puffy;if(opts.puffy&&!G.clouds){opts.own={...G,clouds:1};opts.gfx='custom'}done()});if(!on.puffy&&pf)pf.disabled=true;
 add('3D clouds have real shape, cast shadows, and you can fly through them. They need a good graphics card. When off, the clouds are flat. With them comes weather on Earth: clear skies, clouds, rain and thunderstorms. Storms on other planets work without them.');
 add('Weather · '+(opts.weather?'on':'off'),()=>{opts.weather=!opts.weather;done()});
 add('Frames per second · '+(opts.fps?'shown':'hidden'),()=>{opts.fps=!opts.fps;keepOpts();on.again()});
 add('Back',on.back)
}
// ---- Controls and the guide
function controlGroups(){
 const down=opts.wUp?'S / W':'W / S';
 const groups=[['Flying',[[down,'Nose down / up'],['A / D','Turn left / right'],['Q / E','Roll'],['Shift','Throttle up'],['Ctrl or C','Throttle down'],['Z / X','Full throttle / cut'],['Hold left or right button','Look around'],['Scroll wheel','Zoom'],['Space','Start engines, next stage, parachute'],['T','SAS on / off'],['1 to 0','SAS modes'],[', and .','Time warp slower / faster'],['/','Stop time warp'],['V','Next camera'],['M','Map'],['P','Parachute'],['L / O','Auto orbit / auto land'],['Arrows, PgUp, PgDn','Small thrusters'],['N','Next target'],['G','Dock'],['R','Move fuel or power'],['Y / U','Survey / send science'],['Enter','Leave the seat'],['B','Back to ground']]],
 ['Out of the seat',[['F','Unbuckle or buckle up'],['WASD','Float around'],['Space / C','Up / down'],['Enter','Go outside'],['F in the station','Use the chair or the hatch']]],
 ['Spacewalk and jetpack',[['WASD','Move'],['Shift or Space','Up'],['Ctrl or C','Down'],['F','Climb into a ship'],['J','Jetpack on / off (on foot)']]],
 ['On foot',[['WASD','Walk'],['Shift','Run'],['C','Hold to crouch'],['Space','Jump'],['E or click','Gather, place, use'],['F','Board or launch'],['I','Bag'],['B','Research'],['R','Turn a part around'],['V','Lean a part 45°'],['Shift + V','Spin a part on its own axis'],['Z','Take parts apart'],['H','Guide']]],
 ['Map',[['Tab','Next planet or vehicle'],['Backspace','Back to your ship'],['Space','Stop or run time'],[', and .','Time warp']]],
 ['Always',[['F5','Quicksave'],['F9 twice','Load the quicksave'],['F8','Hide everything but the picture'],['Left Alt','Unlock the mouse'],['Esc','Pause']]]];
 return groups
}
function drawControls(at,groups){
 for(const [name,rows] of groups){const h=document.createElement('b');h.className='ctlHead';h.textContent=name;at.appendChild(h);const g=document.createElement('div');g.className='ctlGrid';for(const [k,t] of rows){const a=document.createElement('kbd'),d=document.createElement('span');a.textContent=k;d.textContent=t;g.append(a,d)}at.appendChild(g)}
}
function guideText(add){
add('Leaving the seat: press Enter in a crewed ship at any time. In flight you go on a spacewalk: WASD moves you, Shift goes up, C goes down, and F next to the ship climbs back in. In the air your own parachute opens. While walking, markers point to your bases, parked craft and landed vehicles.');
add('Floating inside: in a space capsule or a Starship, press F to unbuckle and float around the cabin with WASD, Space and C. The ship flies on by itself, and when the engines push, you drift to the back. F buckles you up again. On a spacewalk every ship and station is solid, so push off gently: a hard knock costs suit gas.');
add('Repairs: if something in a world is broken, the game sets it aside and opens the rest. When a world cannot open at all, you can repair it, go back to an earlier copy or save it to a file. Things that were set aside can be brought back from the pause menu.');
add('Your first orbital rocket: right after Rocket engineering you can research solid stages and ethalox. Solid stages have a flat top and stack on each other with a decoupler in between. This one reaches orbit on solid stages alone, from the ground up: long solid stage, decoupler, vacuum solid stage, battery, probe core, control lever, antenna, pointed nosecone. Launch it and press L for auto orbit. Solid stages cannot be turned off, so they cannot land or make small corrections.');
add('Ethalox: alcohol and liquid oxygen, like the first big rockets used. The refinery makes it from wood and stone. Its engines are cheap and strong but use more than the later ones, and they need ethalox tanks.');
add('Nosecones: a nosecone at the very front lets the craft slip through the air more easily. The slanted one is for boosters on the side.');
add('Methalox: liquid methane and oxygen, made from fuel in the refinery (use the refinery to open it). Methalox engines burn blue and go further on the same amount than plain fuel engines. They need methalox tanks, the bare steel ones. The vacuum engine is weak but saves the most, so put it on the upper stage. Hydrogen drives go even further, but their fuel costs more to make.');
add('Ovens: open one with E. Each ore has its own row, and several can melt at once. A kiln melts iron and copper, a furnace also gold, and a blast furnace platinum too. Only the blast furnace keeps full speed with many ores at once; in the others they share the heat and lose some of it.');
add('Gold and platinum: deposits are rare. Gold also turns up when you dig more than 5 m down or run auto miners with the electric drill, and platinum below 16 m. There is more of both on the Moon and other worlds. Starship parts need them.');
add('Materials on screen: open your bag and press the pin next to a material to keep its amount on screen. The others then hide. With nothing pinned, everything you have is shown.');
add('Monsters: off unless you switch them on, when you create a world or in the pause menu. Creatures of living rock dig themselves up at night, more of them every night, and big ones later. They go for you and for what you have built, but only while you are nearby on foot, and leave at sunrise. Hit them with your tool. They do not come up near campfires and lamps. Walls hold them back, a shock tower fights them and a repair post mends damage; both need power. If you are knocked out, you wake up by your nearest campfire.');
add('Workshop: bigger rocket parts need steel plates, circuits and turbopumps, which you order in a workshop (Machines tab, after Rocket engineering). A turbopump is itself made of steel plates and a circuit, so plan ahead: look at what each part needs before you start. It works without power, but about three times as fast with 30 kW, and several workshops share the work.');
add('Starship: after the Moon landing it has three research steps of its own (steel hulls, engines, booster). Its engines and booster need gold and platinum. Late research costs more the further you get, so let miners, pipes and mining probes work for you.');
add('Water and hydrolox: put a water pump at the edge of any water, join it to an electrolyzer with pipes, and join that to a chest. The electrolyzer splits water into hydrogen or hydrolox and needs 25 kW. Hydrolox engines go further than methalox ones on lighter fuel, and use the orange tanks.');
add('Rover: craft one in the Machines tab once you have the steam engine. Place it, press F to get in, W/S drive, A/D steer, Space brakes. It does up to about 120 km/h on any world, needs no fuel, charges in sunlight or near a base with power, and a marker shows where you left it. Pick it up with X to take it to the Moon in your bag.');
add('Probe rover: put at least three radial wheels (Side parts tab) low on the sides of a probe. After landing, W drives where you look, S reverses and A/D steer. It needs power and a signal. Drive to a place that is rich in what you want, stop, and the drill starts.');
add('Meteorites: once you have the electric drill, one falls every 10 to 20 minutes, a few hundred metres from you and never on your base. Follow the marker and mine it for iron, copper, gold and platinum ore. Hide or show the markers in Settings, or in the Markers list on the map.');
add('Mining probe: put a mining drill on a probe with solar panels or a battery, and land it. It digs by itself while you do other things. Every place is rich in something else: right click the drill to see. A payload rack holds 80 more and a cargo container 200 more. Land it near you to unload, or hand the load over with Transfer (R).');
add('Missions (campaign): press N. Three missions are open at a time, and you can swap any of them. They pay with materials for your next research, science and points. Points raise your rank, and every rank helps you gather more. None of them is needed to go on.');
add('Tracking satellites (campaign): the Moon and the planets are not on the map until you find them. One satellite around Earth finds the Moon. Three around Earth and three around the Moon find the first planet. The ones after that also need satellites around the sun and around planets you have found. The map and the missions show what the next one needs. A satellite is any uncrewed craft with an antenna and power, in an orbit that stays above the air. What you have found stays on the map.');
add('Quicksaves: F5 keeps this exact moment, even in the middle of a flight, and F9 twice goes back to it. The last two are kept, and the pause menu has both. The game waits after loading until you press Resume. They only work when you play alone, and stay on this device.');
add('Stranded: after a bad landing far away, out of fuel on another world or adrift in space, choose Go back to a base in the pause menu. Your own emergency capsule takes you to any base on Earth or on the world you are on. You keep your bag, and your craft stays where it is.');
add('Names: type a name in the flight check before you launch. Later, press the pencil next to the name in flight, or in the vehicle list on the map. There you also choose what kind of craft it is, such as a satellite or a lander, and whether its marker shows automatically, always or never. Never also hides its bright dot in the sky and takes it off the map, except while it is chosen there or is your target. It stays in the map list, so you can always change it back. The map list has the same choice for bases, runways, boats, parked craft and the station, and a button that hides debris.');
add('Space capsule: a cone for three people (Control tab, after Crew habitation). It has its own seats, control lever, air, battery and small antenna. It is two blocks wide, so it fits on wide tanks and also on top of a normal rocket. Press V in flight to sit inside. Look around with the mouse: the screen shows your height, fuel and orbit, and the windows show what is outside. Put a wide heat shield under it and a parachute on top to come home.');
add('Ladders: put access ladders on top of each other against a wall or a rocket (Building tab). Stand next to one, then Space or W climbs and C or S goes down. You hold on when you stop, and at the top W steps off. On a spacewalk, press G within about 2 m of a ladder to grab it, climb with W and S, and press G again to let go.');
add('Water: you swim in it. Look down and hold W to dive, Space brings you up. Rockets and capsules can splash down, and water forgives a harder landing than ground. They float until you collect them. The ground within 5 m of water cannot be dug.');
add('Power: windmills, steam engines, generators and solar panels make power. Machines within 22 m of each other join by themselves with cables, and a power pole (Power tab) reaches 48 m. Auto miners, sawmills and refineries produce more with power, and a blast furnace then needs no wood. Base batteries save what is left over. Press E on a generator, pole, battery or miner to see what is made and used. Parked craft and boats charge near a base with power.');
add('Boat: craft a boat dock (Boats tab) and place it at the edge of deep water. Press E on it and choose a small boat, a long-range boat, a speedboat, or a 15 m cargo or recovery ship. F gets in and out, W/S drive, A/D steer. You can also place boat parts in the water yourself in one row: bow, helm, marine battery and motor. Boats can sail anywhere on the sea.');
add('Recovery ship: sail close to a craft or wreckage floating in the sea and press G to lift it onto the deck. It holds three. Near a low shore, press G again to put one down with its fuel and name kept.');
add('Hitting the sea too fast breaks a craft, but not always all of it. The parts that hit first are lost, and pieces that survive float as craft of their own. A dropped stage can also crash into your craft, so steer clear of it.');
add('Off the grid: while you hold a part, press L. It then goes exactly where you point, and R turns it a little at a time. Press L again to line parts up.');
add('Pipes: they come with the auto miner research (Machines tab). Hold pipes, press E on where things come from, then on where they should go. Miner → furnace → chest smelts and collects by itself. A sawmill or a chest can feed wood to a furnace, and one machine can have many pipes. What does not fit still goes to your bag. X picks a pipe up. In multiplayer friends see your pipes and power cables too.');
add('Chest: click something to store or take it. Shift-click moves all of it, and you can name the chest.');
add('Koivukoski: a river with rapids and birches runs into the lake near your first base. The current carries swimmers and boats along with it.');
add('Side parts: antennas, batteries, solar panels, sensors, parachutes and small tanks in the Side parts tab hang on the side of a craft, at the height you point at.');
add('Big rockets: Lunar operations unlocks 2-wide parts and the Titan engine, which has about three times the thrust of a heavy engine. Narrow and wide parts line up on their centres, and the wide adapter makes a neat join.');
add('Reusable stages: put a probe or guidance core in the lower stage or in the side boosters. A stage with a core and an engine saves a little fuel, and lands itself after you drop it. Settings can turn that off. Anything you drop with a core in it stays a probe that you can fly. A stage with only a parachute floats down instead. Landing legs on the sides allow a harder touchdown. They fold by themselves, or with H. Go to the stage, press F, and either refuel it at a launch pad or use Pack into bag to reuse every part.');
add('Pause: Esc stops the game and opens a menu with settings, this guide, saving and quitting. Opening the map does not pause.');
add('Time in the map: it keeps running. Press comma or period to change the speed, up to 256 times, and Space to stop it. Tab goes through planets and vehicles, and Backspace returns to your ship. This works from the ground as well as in flight, and slows down by itself where the ship cannot coast.');
add('Sounding rockets come first in the campaign. Craft fins, a solid motor and an instrument nose (Sounding tab) and stack them in that order, from the ground up. Press F, launch, then Space to ignite. It has no steering and comes down on its own parachute. Bring one back from 200 m, then from 700 m, to unlock the next research.');
add('Cameras: mount a camera on the side of a craft. It sits on a short arm and looks back at the craft, and holding the right mouse button, or a drag, turns it. The scroll wheel zooms. V switches between cameras and the pilot seat. A probe without one has a basic core camera. Settings has a third-person view, which every vehicle except sounding rockets can use.');
add('Jetpack: craft it once (Machines tab), then press J. Shift rises, C or Ctrl descends, and it hovers when you let go, so you can work on tall rockets. It climbs to 200 m above the ground.');
add('Runways: research Concrete, then craft runway pieces (Runway tab). Point at open ground to lay the first one and R to turn it. Point just past its end to add the next, and it lines up by itself. Finish with a runway end. Wheels brake twice as hard on a runway, so 8 to 10 pieces (about 200 m) are enough for a spaceplane. In flight a yellow marker shows the way there, with an arrow when it is out of view.');
add('Light planes come before rockets: research Light aircraft. Put a light cockpit in front, then a plane fuselage and a jet engine behind it, a left and right delta wing, a tail fin on top and landing gear below, all facing the same way. Press F to board, Z for full throttle, and pull the nose up above 50 m/s. O lands it for you. A propeller instead of the jet makes a slower and cheaper plane. Light planes need air, so they cannot reach space.');
add('Spaceplanes: research them after landing on the Moon. Press F to board, then L. It rolls, lifts off on its wings, breathes air while climbing, then flies as a rocket. To come home press 3, burn until Low says ground, then press O once you are in the air. If a runway is ahead, the assist lines up with it. Build your own from a spaceplane cockpit in front, fuselage, hybrid engine behind, a left and right delta wing, a tail fin and landing gear, all facing the same way. The wheels fold away after takeoff and come out for landing. Press H to do it yourself. With the engine off it glides a long way, so save fuel on the way home.');
add('More plane parts: jet engines use very little fuel but stop in thin air, so they are for flying around Earth. Swept wings lift more than delta wings. Canards are small extra wings for the front. A tailplane works as a tail and lifts a little. The large fuselage holds almost twice the fuel. Air brakes open when the wheels are out and the throttle is closed. Heavy landing gear survives harder landings.');
add('Parts in flight: right-click a tank to see how full it is, or any other part to see its thrust, charge, weight and heat. On a phone, press and hold on the part. Hold the right button and move the mouse to turn the camera.');
add('First orbital flight: a rocket that works is, from the ground up: heavy engine, jumbo tank, decoupler, heat shield, battery, probe core, antenna and parachute, with a camera on the side. Press F to open the flight check, Enter to launch, then L for auto orbit. Press B to go back to your base while the probe stays in orbit.');
add('Coming home: press 3 for retrograde, burn until the Low reading says ground, press Space to drop the engine, then Space again to arm the parachute. The heat shield turns into the airflow by itself.');
add('Reentry: going fast through thick air heats the craft. At 100% it burns up. A heat shield at the bottom keeps everything behind it safe. O lands on engine power instead, if you have the fuel.');
add('Map: Ap is the highest point of your orbit and Pe the lowest. Click your orbit to plan a burn. Prograde makes the orbit larger, retrograde (minus) smaller, normal tilts it. Then choose Aim at it and burn yourself, or Do it for me. The path through the air shows where you will come down, after an upgrade of pocket telemetry or a tracking station.');
add('Delta-v is how much a rocket can change its speed before the fuel is gone. The flight check shows it for every stage, next to what each trip takes, and it follows the fuel slider. In flight you see what is left. Fuel is heavy, so a bigger tank helps less and less. Put a decoupler and a second engine and tank on top instead: only the lower engine fires, and it burns its own fuel first. When it goes out, press Space to drop it and light the next engine. The autopilot does this by itself. Reaching orbit takes at least 1000 m/s, and up to about 1200 with weak engines, because they fight gravity for longer.');add('The first craft that reaches space, above 700 m, gives 10 science. Every later one launched from Earth gives 3, even if it falls straight back.');
add('Stages: an empty stage drops by itself while the engines run, and the next engine lights. Side boosters on decouplers go together, before the stage under them. Settings can turn this off, and Space always works. For your own order, choose Change the stages in the flight check, or Stages in flight, and pick the stage where each engine lights and each decoupler lets go.');
add('The air reaches 700 m up. Coming back from orbit heats a craft long before it gets down to the clouds, so put a heat shield at the bottom and point it forward. Without one a sturdy craft can survive a return from a low orbit, but it loses the parts in front. Coming back from the Moon without one burns up nearly everything. A small probe needs a shield too. If a probe crashes, the camera stays there. Press F to go back to the ground. Going up is slow enough to be safe.');
add('The Moon pulls hard and moves on a tilted path. A small probe can land there but not come back, so plan a second stage for the way home. Aurora is an icy planet that goes around the sun like Earth does. It has thin air, so a parachute works, and more helium than the Moon. Target it and choose Plan a trip: first the planner waits until the two planets stand right, then it works out the burn. The trip takes weeks of game time, so use time warp.');
add('More planets go around the sun, and each has its own weather. Aurora has snow storms, Ember is a hot world with falling ash, Sirocco is a desert with sand storms, and Mire is a swamp with green rain and lightning. Aurora is uneven: smooth ice flats to land on, with steep hills between them.');
 add('Caves: look for a ramp that leads into the ground. One is a short walk from where you start. Halls deeper in have deposits, and coloured rock in the walls is ore. To dig a tunnel, go down about 4 m, look straight at the wall and hold E. Point at the floor to dig down and at the roof to dig up, until you break through to the open air. You can build in caves too, but craft need open sky to launch.');
 add('Trees, rocks and ore do not come back once you have used them up. Iron and copper lie in a few rich patches, and the coloured spots on the ground have ore under them too. When a place runs out, walk on, dig in the coloured ground, or build auto miners.');
add('Repairs in space: leave the seat with Enter, float to a ship and press R. You can put lost parts back, take parts off, and add new ones from your bag or made on the spot. A wreck with a new seat or core can fly again. Only an astronaut can do this, so crewed ships are worth the extra weight.');
add('Station control room: deliver a tracking module to the station. Then fly a crewed ship close to its docking port, or float to the glass dome, and choose Enter the station. Press F to unbuckle from the chair and float through all the rooms. The hatch at the far end takes you back out. Without a tracking module you can still go in and float around. From there you see the whole map and can fly every probe, and your ship waits outside. While you fly a probe from the ground, your astronaut stands there with the controls, and friends see it too.');
add('Phones and tablets: the left circle moves you or steers, drag anywhere else to look, and pinch to zoom in flight. More holds the other actions, and the bar at the bottom of a flight scrolls sideways.');
add('Mods: choose Mods in the main menu to add new parts from a file. Friends who join you get them too.');
add('Signals: a craft without a pilot needs a clear radio path home, or it only carries on with its last orders. Planets block signals. Any craft with an antenna and power passes signals on, so a relay high above the Moon covers its far side. More antennas, or a tier 2 tracking station, reach further. Green lines on the map show the links, and Settings (O) can turn this off.');
add('The map plans burns: click your orbit, then pull the coloured handles. Yellow is along the path, purple is sideways, blue is up and down, and the middle moves the burn. Target a planet, a moon, the station or another craft and choose Plan a trip. It works out the burn that takes you there, small corrections on the way and the burn that stops you there. Press Do it for me once and the ship flies all of those burns.');
add('Coming back through the air, the part in front takes the heat and shelters everything behind it, also what hangs on the sides. When it gives way it burns off or explodes, and then the next part is in front. Engine first means the engine goes, then the tank above it, and so on up to the cockpit. A heat shield in front stops all of that. Hot parts glow, and losing one changes how the ship flies.');
add('Side boosters: put a radial decoupler on the side of a tank, a tank on the decoupler, and an engine under that tank. Do the same on the other side so the rocket stays balanced. Space drops them to both sides.');
add('Solid boosters: they are strong and cheap and carry their own propellant, made from wood and stone. They light together with the first engines, cannot be turned down, and burn to the end. Hang them on radial decouplers and they drop off by themselves when they are empty. Auto orbit can fly them too, even a rocket with nothing else. If there is propellant left in orbit, the ship turns in circles until it is gone.');
add('Starship: use the hammer on a launch pad to put together a small Starship with its booster, 29 m tall. Press L for auto orbit. The booster drops off and lands on its own. To come home press O: the ship slows down, falls with its black heat tiles first, and swings upright just over the ground. The parts are in the Starship tab too, and the 2 m wide probe cores are under Control.');
add('Your own launch pad: stack blocks or walls as wide as you like and build the rocket on top. They stay on the ground when it launches, and so do floors, ship walls and beams under the engines. To refuel a craft that has flown you still need a normal launch pad or refinery within 60 m.');
add('Any craft can be launched. The flight check lists what is missing and what will go wrong, and then asks for a second press. Without a core, or a seat and a control lever, nobody can steer it, and without an oxygen pump the pilot passes out after 5 minutes. Parachutes open by themselves when nobody is steering.');
add('Collisions: a gentle touch only pushes craft apart. Above about 2.5 m/s parts break off, and a fast hit destroys the ship. If your seat goes, you float free in your suit. Shrapnel keeps orbiting for two hours, can hit other craft and make even more, and shows as orange dots on the map. Low orbits clean themselves, because the air burns it up.');
add('Tracking station: press E on it to open the system map and switch to any probe, or view debris. The pocket map (M) shows the same picture but cannot switch.');
add('Collecting vehicles: nobody is aboard a probe, so after it lands you go to it yourself. Markers show the way. Once you are close, it becomes ordinary parts you can fly again or take apart.');
add('Fuel stays in the vehicle. A craft that has flown can only be refuelled, recharged and get a fresh heat shield within 60 m of a launch pad or oil refinery. On the Moon even a new ship needs one of those for its first fuel.');
add('Transfer: fly within 12 m of another vehicle, slower than 3 m/s relative to it, and press R to move fuel or power either way. That is how you rescue a ship that ran dry.');
add('Gather by holding click or E. Research with B. Open the bag with I. Use arrows and Enter to navigate panels. H opens this guide. Esc pauses. In a vehicle the mouse is always free. On foot, Left Alt unlocks the mouse so you can click buttons while the game runs, and Left Alt again or a click on the view locks it.');
add('Select a part in the hotbar, aim and press E to place. Turning a ship part: R turns it like a compass needle (blue ring), V tips it over (orange ring), Shift+V rolls it around its own length (green ring), and T makes it straight again. Shift+R turns the other way. The white arrow shows its top. Each press is 45°, and the buttons at the side do the same. Z toggles deconstruction and X recovers an aimed part. While you hold a ship part, Paint in the corner colors the parts you place next, ready-made craft too. No paint goes back to the normal look.');
add('A spacecraft needs an engine, a tank, and a probe core or a seat. Cores have a small control lever, battery and antenna inside. The battery holds 30, the antenna reaches about halfway to the Moon, and they steer weakly in thick air, so add the separate parts for longer trips. With only a seat you also need a control lever, a battery and an antenna. Crew seats unlock after an uncrewed orbit. Heavier ships need more engines and more parachutes.');
add('Small probes: the Probes tab has parts half the normal size. They weigh little, but a probe engine alone cannot reach orbit. A probe engine, two probe tanks, a probe battery, small probe core and probe antenna make a light top stage for an engine, large tank and decoupler. A probe antenna reaches half as far as a normal one, and a probe battery holds 40. They also work as a light top stage on a bigger rocket.');
add('Flight keys: mostly the same as in KSP. W/S nose down and up, A/D yaw, Q/E roll, Shift and Ctrl (or C) throttle, Z full, X cut, Space stage, T SAS, comma and period time warp, slash stops it, V next camera, arrows and Page Up/Down translate, N target, Y survey, U transmit, G dock. The full list is under Controls in the pause menu, and Settings can swap the W and S pitch keys.');
add('Air: at high speed the air turns a craft so its heavy end leads. Steering can only hold against it up to a point, and in a fast reentry the air wins. Reaction wheels and running engines make steering stronger, big craft are harder to hold, and fins at the back keep the nose in front.');
add('SAS modes: keys 1 to 0 in flight, or the SAS panel. 2 prograde (along your motion), 3 retrograde (against it), 4 and 5 normal and anti-normal (tilt the orbit), 6 and 7 radial out and in, 8 and 9 toward and away from the target, 0 match speed (burn to stop drifting relative to the target). Steering keys override a mode while held. Pick a target with N or in the map during flight.');
add('Propeller plane: wing panel, propeller, seat, lever, battery and fuel tank. F boards it. Raise the nose above 27 m/s, and land manually. Stop and press X to park.');
add('Docking: match the station port position and speed, align the nose, then press G to unload modules. Solar panels recharge batteries. ');
}
