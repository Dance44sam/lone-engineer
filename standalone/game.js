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
 room(){let n=0;try{for(const k of Object.keys(localStorage))if(/^lone.*_good$/.test(k)){localStorage.removeItem(k);n++}}catch(e){}return n},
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
 drop(w){const k=Solo.key(w.mode,w.id);try{localStorage.removeItem(k);localStorage.removeItem(k+'_revert');localStorage.removeItem(k+'_good')}catch(e){}Solo.keep(Solo.worlds())},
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
 ['Spacewalk and jetpack',[['WASD','Move'],['Shift or Space','Up'],['Ctrl or C','Down'],['F','Climb into a ship'],['J','Jetpack on / off (on foot)']]],
 ['On foot',[['WASD','Walk'],['Shift','Run'],['C','Hold to crouch'],['Space','Jump'],['E or click','Gather, place, use'],['F','Board or launch'],['I','Bag'],['B','Research'],['R','Turn a part around'],['V','Lean a part 45°'],['Shift + V','Spin a part on its own axis'],['Z','Take parts apart'],['H','Guide']]],
 ['Map',[['Tab','Next planet or vehicle'],['Backspace','Back to your ship'],['Space','Stop or run time'],[', and .','Time warp']]],
 ['Always',[['F8','Hide everything but the picture'],['Left Alt','Unlock the mouse'],['Esc',Net.on?'Menu':'Pause']]]];
 if(Net.on){for(const g of groups)g[1]=g[1].filter(r=>!/time warp|run time/i.test(r[1]));groups[groups.length-1][1].push(['.','Chat'],['F2','Friends and teams'])}
 return groups
}
function drawControls(at,groups){
 for(const [name,rows] of groups){const h=document.createElement('b');h.className='ctlHead';h.textContent=name;at.appendChild(h);const g=document.createElement('div');g.className='ctlGrid';for(const [k,t] of rows){const a=document.createElement('kbd'),d=document.createElement('span');a.textContent=k;d.textContent=t;g.append(a,d)}at.appendChild(g)}
}
function guideText(add){
add('Multiplayer: choose Play with friends in the main menu. One player hosts and sends the code to up to 3 friends. Someone can also run the Pickaxe to Orbit server, which keeps a code open all the time. Everyone has their own base, resources and research, and you see each other’s ships and buildings. Press F2 to team up. Teammates can dock ships with docking collars (G), share fuel and power (R), ride along in a free seat (F), and give each other things. Chat with the full stop key. Time warp is off. Multiplayer worlds are saved separately from your own. A server can keep your progress: everyone starts fresh there, and your player key in the Esc menu lets you continue on another device.');
add('Leaving the seat: press Enter in a crewed ship at any time. In flight you go on a spacewalk: WASD moves you, Shift goes up, C goes down, and F next to the ship climbs back in. In the air your own parachute opens. While walking, markers point to your bases, parked craft and landed vehicles.');
add('Repairs: if something in a world is broken, the game sets it aside and opens the rest. When a world cannot open at all, you can repair it, go back to an earlier copy or save it to a file. Things that were set aside can be brought back from the pause menu.');
add('Methalox: liquid methane and oxygen, made from fuel in the refinery (use the refinery to open it). Methalox engines burn blue and go further on the same amount than plain fuel engines. They need methalox tanks, the bare steel ones. The vacuum engine is weak but saves the most, so put it on the upper stage. Hydrogen drives go even further, but their fuel costs more to make.');
add('Ovens: open one with E. Each ore has its own row, and several can melt at once. A kiln melts iron and copper, a furnace also gold, and a blast furnace platinum too. Only the blast furnace keeps full speed with many ores at once; in the others they share the heat and lose some of it.');
add('Gold and platinum: deposits are rare. Gold also turns up when you dig more than 5 m down or run auto miners with the electric drill, and platinum below 16 m. There is more of both on the Moon and other worlds. Starship parts need them.');
add('Materials on screen: open your bag and press the pin next to a material to keep its amount on screen. The others then hide. With nothing pinned, everything you have is shown.');
add('Monsters: off unless you switch them on, when you create a world or in the pause menu. Creatures of living rock dig themselves up at night, more of them every night, and big ones later. They go for you and for what you have built, but only while you are nearby on foot, and leave at sunrise. Hit them with your tool. They do not come up near campfires and lamps. Walls hold them back, a shock tower fights them and a repair post mends damage; both need power. If you are knocked out, you wake up by your nearest campfire.');
add('Workshop: bigger rocket parts need steel plates, circuits and turbopumps, which you order in a workshop (Machines tab, after Rocket engineering). A turbopump is itself made of steel plates and a circuit, so plan ahead: look at what each part needs before you start. It works without power, but about three times as fast with 30 kW, and several workshops share the work.');
add('Starship: after the Moon landing it has three research steps of its own (steel hulls, engines, booster). Its engines and booster need gold and platinum. Late research costs more the further you get, so let miners, pipes and mining probes work for you.');
add('Water and hydrolox: put a water pump at the edge of any water, join it to an electrolyzer with pipes, and join that to a chest. The electrolyzer splits water into hydrogen or hydrolox and needs 25 kW. Hydrolox engines go further than methalox ones on lighter fuel, and use the orange tanks.');
add('Mining probe: put a mining drill on a probe with solar panels or a battery, and land it. It digs by itself while you do other things. Every place is rich in something else: right click the drill to see. Payload racks hold more. Land it near you to unload, or hand the load over with Transfer (R).');
add('Missions (campaign): press N. Three missions are open at a time, and you can swap any of them. They pay with materials for your next research, science and points. Points raise your rank, and every rank helps you gather more. None of them is needed to go on.');
add('Tracking satellites (campaign): the Moon and the planets are not on the map until you find them. One satellite around Earth finds the Moon. Three around Earth and three around the Moon find the first planet. The ones after that also need satellites around the sun and around planets you have found. The map and the missions show what the next one needs. A satellite is any uncrewed craft with an antenna and power, in an orbit that stays above the air. What you have found stays on the map.');
add('Stranded: when you are out of fuel on another world or adrift in space, your own emergency capsule takes you home (Use your emergency capsule, in the pause menu).');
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
add('More planets go around the sun, and each has its own weather. Aurora has snow storms, Ember is a hot world with falling ash, Sirocco is a desert with sand storms, and Mire is a swamp with green rain and lightning. Zog is a giant made of cloud. You can orbit it and dive into its storms for science, but there is no ground, and the pressure crushes a ship that goes too deep.');
 add('Caves: look for a ramp that leads into the ground. One is a short walk from where you start. Halls deeper in have deposits, and coloured rock in the walls is ore. To dig a tunnel, go down about 4 m, look straight at the wall and hold E. Point at the floor to dig down and at the roof to dig up, until you break through to the open air. You can build in caves too, but craft need open sky to launch.');
 add('Trees, rocks and ore do not come back once you have used them up. Iron and copper lie in a few rich patches, and the coloured spots on the ground have ore under them too. When a place runs out, walk on, dig in the coloured ground, or build auto miners.');
add('Repairs in space: leave the seat with Enter, float to a ship and press R. You can put lost parts back, take parts off, and add new ones from your bag or made on the spot. A wreck with a new seat or core can fly again. Only an astronaut can do this, so crewed ships are worth the extra weight.');
add('Station control room: deliver a tracking module to the station. Then fly a crewed ship close to its docking port, or float to the glass dome, and choose Enter the station. From there you see the whole map and can fly every probe, and your ship waits outside. While you fly a probe from the ground, your astronaut stands there with the controls, and friends see it too.');
add('Phones and tablets: the left circle moves you or steers, drag anywhere else to look, and pinch to zoom in flight. More holds the other actions, and the bar at the bottom of a flight scrolls sideways.');
add('Mods: choose Mods in the main menu to add new parts from a file. Friends who join you get them too.');
add('Signals: a craft without a pilot needs a clear radio path home, or it only carries on with its last orders. Planets block signals. Any craft with an antenna and power passes signals on, so a relay high above the Moon covers its far side. More antennas, or a tier 2 tracking station, reach further. Green lines on the map show the links, and Settings (O) can turn this off.');
add('The map plans burns: click your orbit, then pull the coloured handles. Yellow is along the path, purple is sideways, blue is up and down, and the middle moves the burn. Target a planet, a moon, the station or another craft and choose Plan a trip. It works out the burn that takes you there, small corrections on the way and the burn that stops you there. Press Do it for me once and the ship flies all of those burns.');
add('Coming back through the air, the part in front takes the heat and shelters everything behind it, also what hangs on the sides. When it gives way it burns off or explodes, and then the next part is in front. Engine first means the engine goes, then the tank above it, and so on up to the cockpit. A heat shield in front stops all of that. Hot parts glow, and losing one changes how the ship flies.');
add('Side boosters: put a radial decoupler on the side of a tank, a tank on the decoupler, and an engine under that tank. Do the same on the other side so the rocket stays balanced. Space drops them to both sides.');
add('Solid boosters: they are strong and cheap and carry their own propellant, made from wood and stone. They light together with the first engines, cannot be turned down, and burn to the end. Hang them on radial decouplers and they drop off by themselves when they are empty.');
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
// ---- Multiplayer connection. One player hosts, friends join with a code, and the host passes messages on.
const Net={on:false,host:false,code:'',name:'',id:0,peer:null,links:new Map(),up:null,players:new Map(),game:null,chatOpen:false,t0:0,clock:0,solar:0,mode:'sand',spawn:null,lost:false,server:'',
 // Worlds hosted from the menu. The first one of each kind keeps the save it always had.
 wid:'',worldName:'',cleanWid:w=>typeof w=='string'&&/^[a-z0-9]{8}$/.test(w)?w:'',
 worldKey:(mode,id)=>'lone_mp'+(id?'_w'+id:'')+(mode=='sand'?'_sb':''),
 worlds(){let L=[];try{L=JSON.parse(localStorage.le_worlds||'[]')}catch(e){}L=(Array.isArray(L)?L:[]).filter(w=>w&&(w.id===''||Net.cleanWid(w.id))&&(w.mode=='sand'||w.mode=='camp')).map(w=>({id:w.id,mode:w.mode,name:Net.cleanText(w.name).slice(0,24)||'World',time:Number(w.time)||0,joined:!!w.joined}));
  for(const mode of ['camp','sand'])try{if(localStorage[Net.worldKey(mode,'')]&&!L.some(w=>w.id===''&&w.mode==mode))L.push({id:'',mode,name:mode=='sand'?'Sandbox':'Campaign',time:0,joined:false})}catch(e){}
  return L.sort((a,b)=>b.time-a.time)},
 keepWorlds(L){try{localStorage.le_worlds=JSON.stringify(L)}catch(e){}},
 noteWorld(w){const L=Net.worlds().filter(o=>o.id!==w.id||o.mode!==w.mode);L.push({...w,time:Date.now()});Net.keepWorlds(L)},
 newWorld(mode){const L=Net.worlds(),mine=L.filter(w=>!w.joined),free=!L.some(w=>w.id===''&&w.mode==mode),base=mode=='sand'?'Sandbox':'Campaign';let n=1,name=base;while(mine.some(w=>w.name==name))name=base+' '+(++n);
  return {id:free?'':[...crypto.getRandomValues(new Uint8Array(8))].map(x=>'abcdefghijklmnopqrstuvwxyz0123456789'[x%36]).join(''),mode,name,joined:false}},
 dropWorld(w){const k=Net.worldKey(w.mode,w.id);try{localStorage.removeItem(k);localStorage.removeItem(k+'_revert');localStorage.removeItem(k+'_good')}catch(e){}Net.keepWorlds(Net.worlds().filter(o=>o.id!==w.id||o.mode!==w.mode))},
 VERSION:14,mods:[],slot:'',key:'',world:null,rev:'',saveNo:0,lastUp:0,early:[],MAX:4,PREFIX:'lone-engineer-',
 now:()=>performance.now()/1000,
 cleanName:s=>String(s??'').replace(/[<>&"'`\u0000-\u001f\u007f]/g,'').trim().slice(0,16)||'Engineer',
 cleanText:s=>String(s??'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,200),
 // Everything that arrives from another player is checked before it is used.
 cleanPos(m){
  const vec=(a,max)=>Array.isArray(a)&&a.length==3&&a.every(n=>Number.isFinite(n)&&Math.abs(n)<=max);
  if(!Number.isFinite(m.ts)||!vec(m.g,1e8)||!vec(m.f,2)||!vec(m.v,1e5)||![0,1,2,3,4,5].includes(m.k))return null;
  return {t:'p',ts:m.ts,b:Number.isInteger(m.b)&&m.b>0&&m.b<100?m.b:0,k:m.k,g:m.g,f:m.f,v:m.v,...(Array.isArray(m.m)&&m.m.length<=60&&m.m.length%5==0&&m.m.every((n,i)=>Number.isFinite(n)&&Math.abs(n)<=1e8&&(i%5!=1||n===0||n===1))?{m:m.m}:{})}
 },
 goodId:n=>Number.isInteger(n)&&n>=0&&n<16,
 time(){return Net.clock+Net.now()-Net.t0},
 sun(){return Net.solar+Net.now()-Net.t0},
 // Movement and clock questions go through a second, quick lane when the other side has one. There a lost message is skipped, so it never holds up the newer ones.
 quick:m=>m.t=='p'||m.t=='x'&&m.k=='m'&&!m.l||(m.t=='hb'||m.t=='clock')&&m.at!=null,
 post(link,m){try{
  if(!link||!link.open)return;const f=link.fast;if(f&&f.readyState=='open'&&Net.quick(m)){if(f.bufferedAmount<60000)f.send(JSON.stringify(m));return}
  if(!((m.t=='p'||m.k=='m')&&link.dataChannel&&link.dataChannel.bufferedAmount>60000))link.send(m)}catch(e){}},
 openFast(link,take){try{
  const f=link.peerConnection.createDataChannel('fast',{negotiated:true,id:10,ordered:false,maxRetransmits:0});f.binaryType='arraybuffer';
  f.onmessage=e=>{let m;try{const s=typeof e.data=='string'?e.data:new TextDecoder().decode(e.data);if(s.length>16000)return;m=JSON.parse(s)}catch(_){return}if(m&&typeof m=='object'&&Net.quick(m))take(m)};link.fast=f}catch(e){}},
 // A guest asks the host for the time. The answer with the shortest way there and back is the most exact one.
 pings:[],
 ping(){if(Net.up)Net.post(Net.up,{t:'hb',at:+Net.now().toFixed(4)})},
 pong(m){
  const now=Net.now(),trip=now-m.at;if(!(trip>=0&&trip<10))return;const L=Net.pings;L.push({trip,clock:m.clock+trip/2-now,solar:m.solar+trip/2-now});if(L.length>12)L.shift();
  const b=L.reduce((a,c)=>c.trip<=a.trip?c:a),err=b.clock+now-Net.time(),es=b.solar+now-Net.sun(),k=L.length<6||Math.abs(err)>.4?1:.25;Net.clock+=err*k;Net.solar+=es*k
 },
 // Guests talk to the host. The host talks to everyone.
 send(m,except){if(Net.host)for(const [id,l] of Net.links){if(id!==except)Net.post(l,m)}else Net.post(Net.up,m)},
 // ---- Progress kept on a server. The browser holds a copy too, used only when it carries on from exactly what the server has.
 // Keys are remembered by the code they belong to, and are never sent to any other game.
 keys(){try{const k=JSON.parse(localStorage.le_keys||'{}');return k&&typeof k=='object'?k:{}}catch(e){return {}}},
 cleanKey:s=>String(s??'').toUpperCase().replace(/[^A-Z0-9]/g,''),
 showKey:()=>Net.key.replace(/(.{4})(?=.)/g,'$1-'),
 ask:async()=>false,
 async pack(text){
  let b=new TextEncoder().encode(text),z=0;if(window.CompressionStream){b=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());z=1}
  const parts=[];for(let i=0;i<b.length;i+=9000)parts.push(btoa(String.fromCharCode(...b.subarray(i,i+9000))));return {z,parts}
 },
 async unpack(parts,z){
  let b=new Blob(parts.map(s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))));if(!z)return b.text();
  const r=b.stream().pipeThrough(new DecompressionStream('gzip')).getReader(),out=[];let n=0;for(;;){const {done,value}=await r.read();if(done)break;if((n+=value.length)>12e6)throw new Error('too big');out.push(value)}return new Blob(out).text()
 },
 // Someone else's computer sent this, so nothing in it may turn into page code.
 cleanWorld(v,depth=0){
  if(typeof v=='string')return v.replace(/[<>&"'\x60]/g,'');if(v===null||typeof v!='object')return v;if(depth>40)return null;
  if(Array.isArray(v))return v.map(x=>Net.cleanWorld(x,depth+1));const o={};for(const [k,x] of Object.entries(v))if(!/[<>&"'\x60]/.test(k)&&!['__proto__','constructor','prototype'].includes(k))o[k]=Net.cleanWorld(x,depth+1);return o
 },
 async openWorld(save,parts,used){
  let world='';if(parts.length)try{const w=Net.cleanWorld(JSON.parse(await Net.unpack(parts,save.z)));if(!w||!w.inv||typeof w.inv!='object')throw 0;world=JSON.stringify(w)}catch(e){throw new Error('The server sent progress that could not be read. Ask its owner for help')}
  const all=Net.keys(),key=Net.cleanKey(save.key||used.key),old=Object.values(all).find(e=>e&&e.key===key),e={key,sid:String(save.sid),slot:old&&/^\w{6,30}$/.test(old.slot)?old.slot:[...crypto.getRandomValues(new Uint8Array(8))].map(n=>n.toString(36)).join('')};
  all[Net.code]=e;try{localStorage.le_keys=JSON.stringify(all)}catch(e){}
  Net.first=!!save.key;Net.key=key;Net.slot=e.slot;Net.rev=typeof save.rev=='string'?save.rev:'';const K='lone_srv_'+e.slot+(Net.mode=='sand'?'_sb':'');let mine,from;try{mine=localStorage[K];from=localStorage[K+'_rev']}catch(e){}
  if(mine&&(save.lost||from===Net.rev))try{JSON.parse(mine);Net.world=mine;return}catch(e){}
  Net.world=Net.stored=world;try{if(world)localStorage[K]=world;else localStorage.removeItem(K);localStorage[K+'_rev']=Net.rev}catch(e){}
 },
 keep(K,text){
  if(Net.moved)return;Net.world=text;Net.K=K;Net.kept=false;
  try{localStorage[K]=text;localStorage[K+'_rev']=Net.rev;Net.kept=true}catch(e){try{localStorage.removeItem(K+'_rev')}catch(e){}}
 },
 // Sends the newest progress. Answers true once the server has written it down.
 flush(){
  const go=async()=>{
   if(!Net.slot||Net.lost||Net.moved||!Net.world)return false;const text=Net.world;if(text===Net.stored)return true;Net.lastUp=Net.now();
   const {z,parts}=await Net.pack(text);if(parts.length>200)return false;const n=++Net.saveNo,done=new Promise(r=>{Net.ack={n,r};setTimeout(()=>r(false),10000)});
   parts.forEach((s,i)=>Net.post(Net.up,{t:'sv',n,i,of:parts.length,z,s}));const ok=await done;if(ok)Net.stored=text;
   if(!ok&&!Net.lost&&!Net.warned&&Net.game)Net.game.note('The server could not save your progress just now. It is kept in this browser');Net.warned=!ok;return ok
  };return Net.sending=(Net.sending||Promise.resolve()).then(go).catch(e=>{console.warn('saving:',e);return false})
 },
 // Team play messages: to one friend, or to everyone.
 x(k,data,to){if(!Net.on||Net.lost)return;const m={...data,t:'x',k,id:Net.id};if(to==null)Net.send(m);else{m.to=to;if(Net.host)Net.post(Net.links.get(to),m);else Net.post(Net.up,m)}},
 gotX(id,m){if(typeof m.k!='string')return;if(Net.game)try{Net.game.x(id,m)}catch(e){console.warn('multiplayer message:',e)}else if(m.k!='m'&&Net.early.length<600)Net.early.push([id,m])},
 clockMessage:()=>({t:'clock',clock:Net.time(),solar:Net.sun()}),
 add(id,name){const p={id,name,snaps:[],off:Infinity,heard:Net.now()};Net.players.set(id,p);return p},
 gotPos(id,m){
  const p=Net.players.get(id);if(!p)return;const now=Net.now(),d=now-m.ts;p.heard=now;p.off=Number.isFinite(p.off)&&Math.abs(d-p.off)<5?Math.min(p.off+.0005,d):d;const L=p.snaps,last=L[L.length-1];if(last&&m.ts<=last.ts)return;
  // How late friends are drawn: just enough that the next position is nearly always here in time.
  const need=last?now-p.off-last.ts:0;p.lag=Math.max(.08,Math.min(.4,Math.max(need<1?need+.012:0,(p.lag||.13)-.0012)));
  L.push(m);if(L.length>30)L.shift()},
 drop(id,why){const p=Net.players.get(id);if(!p)return;Net.players.delete(id);if(Net.game)Net.game.left(p,why)},
 library(){
  if(window.Peer)return Promise.resolve();
  return new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.5/peerjs.min.js';s.integrity='sha384-x0YgkOr/3UOZP2CRDxGW9e0Q+2Qjyr3uJrm4xU32Y7ZCNAo7Cc7bjhrZMi/dwczu';s.crossOrigin='anonymous';
   s.onload=()=>ok();s.onerror=()=>{s.remove();no(new Error('Could not load the multiplayer part. Check your internet connection'))};document.head.appendChild(s)})
 },
 explain(e){
  return {'peer-unavailable':'No game found with that code. Check it, and make sure your friend is still hosting','browser-incompatible':'This browser does not support multiplayer','network':'Lost contact with the connection service. Check your internet','server-error':'The connection service is not answering. Try again in a moment','socket-error':'The connection service is not answering. Try again in a moment','webrtc':'Your networks would not connect to each other'}[e&&e.type]||(e&&e.message)||'Something went wrong with the connection'
 },
 close(){try{Net.peer&&Net.peer.destroy()}catch(e){}Net.peer=null;Net.up=null;Net.links.clear();Net.players.clear()},
 // Keeps the code usable for new friends after a short internet drop.
 keepListed(peer){peer.on('disconnected',()=>{if(Net.peer===peer&&!peer.destroyed)setTimeout(()=>{try{if(Net.peer===peer&&!peer.destroyed&&peer.disconnected)peer.reconnect()}catch(e){}},3000)})},
 async startHost(mode,begin){
  await Net.library();Net.mode=mode;
  const letters='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  for(let attempt=0;attempt<4;attempt++){
   const code=[...crypto.getRandomValues(new Uint8Array(6))].map(n=>letters[n%letters.length]).join('');
   const peer=new Peer(Net.PREFIX+code);
   try{await new Promise((ok,no)=>{const late=setTimeout(()=>no(new Error('The connection service is not answering. Try again in a moment')),15000);peer.once('open',()=>{clearTimeout(late);ok()});peer.once('error',e=>{clearTimeout(late);no(e)})})}
   catch(e){peer.destroy();if(e.type=='unavailable-id')continue;throw new Error(Net.explain(e))}
   Net.peer=peer;Net.host=true;Net.code=code;Net.id=0;Net.on=true;Net.keepListed(peer);
   peer.on('error',e=>console.warn('multiplayer:',e.type||e));
   peer.on('connection',Net.welcome);begin(mode);return
  }
  throw new Error('Could not get a code. Try again')
 },
 welcome(link){
  let id=null,chats=[];
  const refuse=why=>{Net.post(link,{t:'no',why});setTimeout(()=>link.close(),1500)};
  const quiet=setTimeout(()=>{if(id==null)link.close()},15000);
  const take=m=>{
   if(!m||typeof m!='object')return;
   if(id==null){
    if(m.t!='hello')return;
    if(m.v!==Net.VERSION)return refuse('You have different versions of the game. Use the same file as your friend');
    id=[1,2,3].find(n=>!Net.links.has(n))??null;if(id==null||Net.links.size>=Net.MAX-1){id=null;return refuse('That game is full')}
    clearTimeout(quiet);if(m.fast===1)Net.openFast(link,take);const name=Net.cleanName(m.name);
    for(const s of Mods.pack())Net.post(link,{t:'m',s});
    Net.post(link,{...Net.clockMessage(),t:'welcome',fast:1,id,mode:Net.mode,wid:Net.wid,wname:Net.worldName,spawn:Net.game?Net.game.spawn():null,players:[{id:0,name:Net.name},...[...Net.players.values()].map(p=>({id:p.id,name:p.name}))]});
    Net.links.set(id,link);const p=Net.add(id,name);Net.send({t:'join',id,name},id);if(Net.game)Net.game.joined(p);return
   }
   const p=Net.players.get(id);if(!p)return;p.heard=Net.now();
   if(m.t=='p'){const c=Net.cleanPos(m);if(c){Net.gotPos(id,c);Net.send({...c,id},id)}}
   else if(m.t=='chat'){const now=Net.now();chats=chats.filter(t=>now-t<4);if(chats.length>=6)return;chats.push(now);const text=Net.cleanText(m.text);if(text){Net.send({t:'chat',id,text},id);if(Net.game)Net.game.chat(p.id,p.name,text)}}
   else if(m.t=='x'){if(m.to==null){Net.send({...m,id},id);Net.gotX(id,m)}else if(m.to===0)Net.gotX(id,m);else if(m.to!==id)Net.post(Net.links.get(m.to),{...m,id})}
   else if(m.t=='hb'){if(Number.isFinite(m.at))Net.post(link,{...Net.clockMessage(),at:m.at})}
   else if(m.t=='bye')gone()
  };link.on('data',take);
  const gone=()=>{clearTimeout(quiet);if(id==null||Net.links.get(id)!==link)return;Net.links.delete(id);Net.send({t:'left',id});Net.drop(id)};
  link.gone=gone;link.on('close',gone);link.on('error',gone)
 },
 async join(code,begin,typed=''){
  await Net.library();code=code.toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!=6)throw new Error('The code has 6 letters and numbers');
  typed=Net.cleanKey(typed);if(typed&&typed.length!=20)throw new Error('A player key has 20 letters and numbers');
  const known=Net.keys()[code];let used={key:typed||known&&Net.cleanKey(known.key)||''};
  if(typed&&known&&known.key!==typed&&!await Net.ask('This browser already has progress on this server, with another player key. If you switch, you need that other key to get back to it.','Switch','Cancel'))throw new Error('Nothing was changed');
  const peer=new Peer();Net.peer=peer;Net.host=false;Net.code=code;
  try{await new Promise((ok,no)=>{
   let late;const wait=()=>{clearTimeout(late);late=setTimeout(()=>no(new Error('Could not connect. Some school, work and mobile networks block this. Try another network')),25000)},fail=e=>{clearTimeout(late);no(e)},parts=[],modText=[];wait();
   peer.on('error',e=>{if(Net.on)console.warn('multiplayer:',e.type||e);else fail(new Error(Net.explain(e)))});
   peer.once('open',()=>{
    const link=Net.up=peer.connect(Net.PREFIX+code,{reliable:true,serialization:'json'});
    const hello=more=>{wait();link.send({t:'hello',v:Net.VERSION,fast:1,name:Net.name,z:window.DecompressionStream?1:0,...more})};
    // The server keeps progress and wants to know who this is.
    const who=async m=>{
     if(typed)return fail(new Error('This server does not know that player key. Check it, or leave it empty to start fresh'));clearTimeout(late);const name=Net.cleanText(m.server).slice(0,32);
     if(m.unknown){used={};return await Net.ask('This server does not have your progress any more. If its owner gave you a new player key, cancel and type it in.','Start fresh','Cancel')?hello({fresh:1}):fail(new Error('Nothing was changed'))}
     const same=Object.values(Net.keys()).find(e=>e&&e.sid===m.sid&&e.key);
     if(same&&await Net.ask('This looks like '+name+' with a new code. Only use your progress here if the owner told you the code changed.','Use my progress','Start fresh')){used={key:Net.cleanKey(same.key)};return hello(used)}
     hello({fresh:1})
    };
    link.on('open',()=>hello(used.key?used:{}));
    link.on('close',()=>{if(Net.on)Net.hostGone();else fail(new Error('The game closed the connection'))});
    const take=m=>{
     if(!m||typeof m!='object')return;Net.heardHost=Net.now();
     if(!Net.on){
      if(m.t=='no')return fail(new Error(Net.cleanText(m.why)));
      if(m.t=='who')return void who(m).catch(fail);
      if(m.t=='w'){if(typeof m.s=='string'&&m.s.length<=12000&&parts.length<1200)parts.push(m.s);return}
      if(m.t=='m'){if(typeof m.s=='string'&&m.s.length<=9000&&modText.length<40)modText.push(m.s);return}
      if(m.t!='welcome'||!Number.isFinite(m.clock)||!Number.isFinite(m.solar))return;
      Net.id=m.id;Net.mods=Mods.unpack(modText);Net.mode=m.mode=='camp'?'camp':'sand';Net.wid=m.save?'':Net.cleanWid(m.wid);Net.worldName=Net.cleanText(m.wname).slice(0,24);Net.spawn=m.spawn;Net.server=m.server?Net.cleanText(m.server).slice(0,32):'';Net.id=Number.isInteger(m.id)&&m.id>0&&m.id<16?m.id:1;Net.clock=m.clock;Net.solar=m.solar;Net.t0=Net.now();
      Net.pings=[];if(m.fast===1)Net.openFast(link,take);for(let i=1;i<9;i++)setTimeout(Net.ping,i*180);
      for(const p of Array.isArray(m.players)?m.players.slice(0,16):[])if(p&&Net.goodId(p.id)&&p.id!==Net.id)Net.add(p.id,Net.cleanName(p.name));
      Net.on=true;Net.heardHost=Net.now();
      (async()=>{if(m.save&&typeof m.save=='object')await Net.openWorld(m.save,parts,used);if(Net.lost)throw new Error('The game closed the connection')})().then(()=>{clearTimeout(late);ok()},e=>{Net.on=Net.lost=false;fail(e)});return
     }
     if(m.t=='clock'&&Number.isFinite(m.clock)&&Number.isFinite(m.solar)){if(Number.isFinite(m.at))return Net.pong(m);if(Net.pings.length)return;const err=m.clock-Net.time();if(Math.abs(err)>.4){Net.clock=m.clock;Net.solar=m.solar;Net.t0=Net.now()}else{Net.clock+=err*.2;Net.solar+=(m.solar-Net.sun())*.2}}
     else if(m.t=='p'){const c=Net.cleanPos(m);if(c)Net.gotPos(m.id??0,c)}
     else if(m.t=='join'&&m.id!==0&&Net.goodId(m.id)&&m.id!==Net.id){const p=Net.add(m.id,Net.cleanName(m.name));if(Net.game)Net.game.joined(p)}
     else if(m.t=='x'){if(Net.players.has(m.id))Net.gotX(m.id,m)}
     else if(m.t=='left')Net.drop(m.id);
     else if(m.t=='chat'){const p=Net.players.get(m.id)||(Net.server&&m.id===0?{id:0,name:'Server'}:null),text=Net.cleanText(m.text);if(p&&text&&Net.game)Net.game.chat(p.id,p.name,text)}
     else if(m.t=='saved'){const a=Net.ack;if(a&&a.n===m.n){Net.ack=null;if(m.ok===true&&typeof m.rev=='string'){Net.rev=m.rev;if(Net.kept)try{localStorage[Net.K+'_rev']=m.rev}catch(e){}a.r(true)}else a.r(false)}}
     else if(m.t=='savenow'){if(Net.game)Net.game.save();Net.flush().then(()=>Net.post(Net.up,{t:'saveok'}))}
     else if(m.t=='bye'){if(m.moved===1&&Net.slot)Net.moved=true;Net.hostGone()}
    };link.on('data',take)
   })
  })}catch(e){Net.close();throw e}
  begin(Net.mode)
 },
 hostGone(){if(Net.lost||Net.host)return;Net.lost=true;Net.players.clear();if(Net.game)Net.game.alone();try{Net.peer&&Net.peer.destroy()}catch(e){}},
 // Runs on a timer, not with the picture, so a hidden window stays in the game.
 pulse(){
  if(!Net.on||Net.lost)return;const now=Net.now();
  if(Net.host){Net.send(Net.clockMessage());for(const [id,l] of [...Net.links]){const p=Net.players.get(id);if(p&&now-p.heard>20){l.gone();try{l.close()}catch(e){}}}}
  else{Net.send({t:'hb'});Net.ping();if(Net.slot&&Net.game&&now-Net.lastUp>15&&Net.world)Net.flush();if(now-(Net.heardHost||now)>20)Net.hostGone()}
 }
};
setInterval(Net.pulse,2000);
// Switching away from the game is often followed by closing it.
document.addEventListener('visibilitychange',()=>{if(document.hidden&&Net.slot&&Net.game&&!Net.lost){Net.game.save();Net.flush()}});
addEventListener('pagehide',()=>{if(Net.on){Net.send({t:'bye'});Net.close()}});
// ---- Signing in, and the same worlds on every device. Accounts and worlds are kept by Firebase, in the project named here.
// The key is not a secret: it only says which project this is. What keeps worlds private are the rules in work/firestore.rules.
const CLOUD_AT={key:'AIzaSyB3RKe-joNnlHlxyMnUGXrN32tM807h_RQ',project:'lonenegine',auth:'https://identitytoolkit.googleapis.com/v1/',token:'https://securetoken.googleapis.com/v1/',store:'https://firestore.googleapis.com/v1/'};
const Cloud={me:null,open:'',busy:null,state:'',news:[],idToken:'',idEnds:0,pushed:0,clash:false,EVERY:240000,BIG:950000,
 ready:()=>!!(CLOUD_AT.key&&CLOUD_AT.project),
 // Who is signed in here (le_cloud), and for each account what every world was like when it was last the same here and online (le_sync).
 load(){try{const m=JSON.parse(localStorage.le_cloud||'null');Cloud.me=Cloud.ready()&&m&&typeof m.uid=='string'&&typeof m.refresh=='string'?m:null}catch(e){Cloud.me=null}},
 keepMe(){try{if(Cloud.me)localStorage.le_cloud=JSON.stringify(Cloud.me);else localStorage.removeItem('le_cloud')}catch(e){}},
 book(){try{const b=JSON.parse(localStorage.le_sync||'{}');return b&&typeof b=='object'&&!Array.isArray(b)?b:{}}catch(e){return {}}},
 note(key,v,uid=Cloud.me?.uid){if(!uid)return;const b=Cloud.book(),m=b[uid]||={};if(v)m[key]=v;else delete m[key];localStorage.le_sync=JSON.stringify(b)},
 // ---- Talking to Firebase
 WORDS:{EMAIL_EXISTS:'That email already has an account. Sign in instead',INVALID_EMAIL:'That does not look like an email address',MISSING_EMAIL:'Type your email first',INVALID_LOGIN_CREDENTIALS:'Wrong email or password',INVALID_PASSWORD:'Wrong email or password',EMAIL_NOT_FOUND:'Wrong email or password',MISSING_PASSWORD:'Type your password',WEAK_PASSWORD:'The password is too easy to guess. Make it longer',PASSWORD_DOES_NOT_MEET_REQUIREMENTS:'The password is too easy to guess. Make it longer',TOO_MANY_ATTEMPTS_TRY_LATER:'Too many tries. Wait a while and try again',USER_DISABLED:'This account has been closed',QUOTA_EXCEEDED:'Too many people are signing in right now. Try again later',OPERATION_NOT_ALLOWED:'Signing in is not switched on yet',CONFIGURATION_NOT_FOUND:'Signing in is not switched on yet'},
 async ask(url,o={}){
  const stop=new AbortController(),t=setTimeout(()=>stop.abort(),25000);let r,j;
  try{r=await fetch(url,{...o,signal:stop.signal,referrerPolicy:'strict-origin-when-cross-origin'});j=await r.json().catch(()=>({}))}catch(e){throw Object.assign(new Error('No connection. Your worlds are safe on this device'),{offline:true})}finally{clearTimeout(t)}
  if(r.ok)return j;const why=String(j?.error?.message||j?.error||''),code=why.split(/[ :]/)[0];
  throw Object.assign(new Error(Cloud.WORDS[code]||(r.status==429?'The free limit for today is used up. Worlds are saved on this device and go online later':'That did not work. Try again in a while')),{code,status:r.status,kind:j?.error?.status||''})},
 account:(what,body)=>Cloud.ask(CLOUD_AT.auth+'accounts:'+what+'?key='+encodeURIComponent(CLOUD_AT.key),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),
 took(r,email,name){Cloud.idToken=r.idToken;Cloud.idEnds=Date.now()+(+r.expiresIn||3600)*1000-120000;Cloud.me={uid:r.localId,email:r.email||email,name:Net.cleanName(name||r.displayName),refresh:r.refreshToken};Cloud.keepMe();try{localStorage.le_name=Cloud.me.name}catch(e){}},
 async signUp(email,password,name){
  name=Net.cleanName(name);const r=await Cloud.account('signUp',{email,password,returnSecureToken:true});Cloud.took(r,email,name);
  try{await Cloud.account('update',{idToken:r.idToken,displayName:name,returnSecureToken:false})}catch(e){}},
 async signIn(email,password){Cloud.took(await Cloud.account('signInWithPassword',{email,password,returnSecureToken:true}),email)},
 forgot:email=>Cloud.account('sendOobCode',{requestType:'PASSWORD_RESET',email}),
 async rename(name){name=Net.cleanName(name);await Cloud.account('update',{idToken:await Cloud.pass(),displayName:name,returnSecureToken:false});Cloud.me.name=name;Cloud.keepMe();try{localStorage.le_name=name}catch(e){}},
 leave(){Cloud.me=null;Cloud.idToken='';Cloud.idEnds=0;Cloud.state='';Cloud.news=[];Cloud.keepMe()},
 // The proof of who is asking lasts an hour, and is renewed when it runs out.
 async pass(){
  if(!Cloud.me)throw new Error('You are signed out');if(Cloud.idToken&&Date.now()<Cloud.idEnds)return Cloud.idToken;const uid=Cloud.me.uid;let r;
  try{r=await Cloud.ask(CLOUD_AT.token+'token?key='+encodeURIComponent(CLOUD_AT.key),{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(Cloud.me.refresh)})}
  catch(e){if(/^(TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN)$/.test(e.code)&&Cloud.me?.uid===uid){Cloud.leave();throw new Error('You were signed out. Sign in again')}throw e}
  if(Cloud.me?.uid!==uid||r.user_id&&r.user_id!==uid)throw new Error('You are signed out');
  Cloud.idToken=r.id_token;Cloud.idEnds=Date.now()+(+r.expires_in||3600)*1000-120000;Cloud.me.refresh=r.refresh_token||Cloud.me.refresh;Cloud.keepMe();return Cloud.idToken},
 async doc(key,query='',o={}){return Cloud.ask(CLOUD_AT.store+'projects/'+CLOUD_AT.project+'/databases/(default)/documents/users/'+Cloud.me.uid+'/worlds'+(key?'/'+key:'')+query,{...o,headers:{authorization:'Bearer '+await Cloud.pass(),...(o.body?{'content-type':'application/json'}:{})}})},
 // ---- Worlds as they are on this device: your own, and the ones you host for friends.
 kind(key){const m=/^lone(_mp)?(?:_w([a-z0-9]{8}))?(_sb)?$/.exec(key);return m&&{mp:!!m[1],id:m[2]||'',mode:m[3]?'sand':'camp'}},
 keyOf:w=>w.mp?Net.worldKey(w.mode,w.id):Solo.key(w.mode,w.id),
 here(){const L=new Map(),put=(w,mp)=>{const v={id:w.id,mode:w.mode,name:w.name,time:w.time,mp},k=Cloud.keyOf(v);let raw=null;try{raw=localStorage.getItem(k)}catch(e){}if(raw)L.set(k,{...v,key:k,raw})};
  for(const w of Solo.worlds())put(w,false);for(const w of Net.worlds())if(!w.joined)put(w,true);return L},
 list(w){if(w.mp)Net.keepWorlds([...Net.worlds().filter(o=>o.id!==w.id||o.mode!==w.mode),{id:w.id,mode:w.mode,name:w.name,time:w.time,joined:false}]);
  else Solo.keep([...Solo.worlds().filter(o=>o.id!==w.id||o.mode!==w.mode),{id:w.id,mode:w.mode,name:w.name,time:w.time}])},
 clear(w){if(w.mp)Net.dropWorld(w);else Solo.drop(w)},
 mark(w){let a=0xdeadbeef,b=0x41c6ce57;const t=w.name+'\n'+w.raw;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}return (a>>>0).toString(36)+(b>>>0).toString(36)+t.length.toString(36)},
 // ---- Packing
 async squeeze(raw){const u=new TextEncoder().encode(raw);if(typeof CompressionStream=='undefined')return ['plain',u];return ['gzip',new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer())]},
 async unpack(how,b64){const u=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));if(how=='plain')return new TextDecoder().decode(u);if(typeof DecompressionStream=='undefined')throw new Error('This browser is too old to open worlds from your other devices');return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text()},
 text64(u){let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)},
 // ---- One world up or down. rev is the moment the online copy was last changed. Firebase refuses a write when that is no longer true.
 async up(w,rev){
  const [how,u]=await Cloud.squeeze(w.raw),mark=Cloud.mark(w);if(u.length>Cloud.BIG)throw Object.assign(new Error('"'+w.name+'" is too big to go online. It stays on this device'),{big:true});
  const m=Cloud.book()[Cloud.me.uid]?.[w.key];Cloud.note(w.key,{...m,sent:mark});
  const r=await Cloud.write(w.key,rev,{name:{stringValue:w.name},time:{integerValue:String(Math.round(w.time)||0)},mark:{stringValue:mark},how:{stringValue:how},data:{bytesValue:Cloud.text64(u)},gone:{booleanValue:false}});
  Cloud.note(w.key,{rev:r.updateTime,mark})},
 write:(key,rev,fields)=>Cloud.doc(key,'?'+(rev?'currentDocument.updateTime='+encodeURIComponent(rev):'currentDocument.exists=false'),{method:'PATCH',body:JSON.stringify({fields})}).catch(e=>{if(e.kind=='FAILED_PRECONDITION'||e.kind=='ALREADY_EXISTS'||e.status==409||e.status==412||e.kind=='NOT_FOUND')e.clash=true;throw e}),
 async down(key,from){
  const d=await Cloud.doc(key),f=d.fields||{},raw=await Cloud.unpack(f.how?.stringValue,f.data?.bytesValue||''),k=Cloud.kind(key),o=JSON.parse(raw);if(!o||typeof o!='object'||Array.isArray(o))throw new Error('damaged');
  // The world may have been opened or changed while it was on its way.
  if(Cloud.open||from!==undefined&&(localStorage.getItem(key)??null)!==from)return false;
  const w={...k,key,name:Solo.clean(f.name?.stringValue)||'World',time:Number(f.time?.integerValue)||0,raw};
  try{localStorage.setItem(key,raw)}catch(e){Recover.room();try{localStorage.setItem(key,raw)}catch(e){throw Object.assign(new Error('This device has no room left for "'+w.name+'". Delete a world you do not need here'),{full:true})}}
  try{localStorage.removeItem(key+'_revert')}catch(e){}Cloud.list(w);Cloud.note(key,{rev:d.updateTime,mark:Cloud.mark(w)});return true},
 // This device's own copy moves aside under a new name, so nothing is ever written over.
 aside(w,owner){
  const id=[...crypto.getRandomValues(new Uint8Array(8))].map(x=>'abcdefghijklmnopqrstuvwxyz0123456789'[x%36]).join(''),names=new Set([...Cloud.here().values()].filter(o=>o.mp==w.mp).map(o=>o.name));let n=1,name;do{const end=' (copy'+(n>1?' '+n:'')+')';name=w.name.slice(0,24-end.length)+end;n++}while(names.has(name));
  const c={...w,id,name};c.key=Cloud.keyOf(c);try{localStorage.setItem(c.key,w.raw)}catch(e){Recover.room();try{localStorage.setItem(c.key,w.raw)}catch(e){localStorage.removeItem(c.key);throw Object.assign(new Error('This device has no room to keep both copies of "'+w.name+'". Delete a world you do not need here'),{full:true})}}
  for(const end of ['_revert','_good'])try{localStorage.removeItem(w.key+end)}catch(e){}Cloud.list(c);if(owner){Cloud.note(w.key,null,owner);Cloud.note(c.key,{},owner)}return c},
 owner(key){const b=Cloud.book();return Object.keys(b).find(u=>u!==Cloud.me?.uid&&b[u]?.[key]&&!b[u][key].del)},
 // ---- Everything at once, from the main menu
 sync(){return Cloud.me?Cloud.busy||=Cloud.run().finally(()=>{Cloud.busy=null;Cloud.changed?.()}):Promise.resolve()},
 async run(){
  Cloud.state='Checking your worlds…';Cloud.changed?.();const uid=Cloud.me.uid,bad=[];
  try{
   const far=new Map();let page='';do{const r=await Cloud.doc('','?pageSize=100&mask.fieldPaths=name&mask.fieldPaths=time&mask.fieldPaths=mark&mask.fieldPaths=gone'+(page?'&pageToken='+encodeURIComponent(page):''));for(const d of r.documents||[]){const key=d.name.split('/').pop();if(Cloud.kind(key))far.set(key,{rev:d.updateTime,mark:d.fields?.mark?.stringValue||'',gone:!!d.fields?.gone?.booleanValue})}page=r.nextPageToken||''}while(page);
   const keys=new Set([...far.keys(),...Cloud.here().keys(),...Object.keys(Cloud.book()[uid]||{})]);
   for(const key of keys){if(Cloud.open||Cloud.me?.uid!==uid)break;try{await Cloud.one(key,far.get(key))}catch(e){if(e.offline||e.status==429||!Cloud.me)throw e;if(!e.clash)bad.push(e.full||e.big?e.message:'One world could not be synced')}}
   Cloud.state=bad.length?bad[0]:'Your worlds are up to date'
  }catch(e){Cloud.state=e.message}},
 async one(key,c){
  const uid=Cloud.me.uid,w=Cloud.here().get(key),m=Cloud.book()[uid]?.[key],mark=w&&Cloud.mark(w),forget=()=>Cloud.note(key,null);
  // Somebody else's world on a shared device stays theirs.
  if(w&&!m){const o=Cloud.owner(key);if(o){if(c&&!c.gone){Cloud.aside(w,o);await Cloud.down(key)}return}}
  if(m?.del&&!w){if(!c||c.gone)return forget();if(c.rev!==m.rev){await Cloud.down(key,null);return}
   await Cloud.write(key,c.rev,{gone:{booleanValue:true},time:{integerValue:String(Date.now())}});return forget()}
  if(c?.gone){if(!w)return forget();if(m?.rev&&mark===m.mark){Cloud.clear(w);return forget()}return Cloud.up(w,c.rev)}
  if(!c)return w?Cloud.up(w):forget();
  if(!w){await Cloud.down(key,null);return}
  if(c.mark===mark)return Cloud.note(key,{rev:c.rev,mark});
  // What came through last time counts as the same point, also when the answer to it was lost.
  const same=m&&(c.rev===m.rev||c.mark&&(c.mark===m.sent||c.mark===m.mark));
  if(same)return Cloud.up(w,c.rev);if(m?.rev&&mark===m.mark){await Cloud.down(key,w.raw);return}
  const copy=Cloud.aside(w);if(await Cloud.down(key,w.raw))Cloud.news.push(m?'"'+w.name+'" was played on two devices at once. Both are kept, and this device\u2019s is now "'+copy.name+'"':'Another device had a world in the same place as "'+w.name+'". Both are kept, and this device\u2019s is now "'+copy.name+'"');
  const n=Cloud.here().get(copy.key);if(n)await Cloud.up(n)},
 // ---- While playing: the open world goes online now and then, and when you stop. Nothing is ever taken down over it.
 // From the moment a world opens, syncing leaves the worlds on this device alone.
 start(key){Cloud.open=key;Cloud.pushed=Date.now();Cloud.clash=false},
 saved(key){if(!Cloud.me||Cloud.open!==key||!Cloud.kind(key))return;if(Date.now()-Cloud.pushed>Cloud.EVERY)Cloud.push()},
 push(){return !Cloud.me||!Cloud.open||Cloud.clash?Promise.resolve(false):Cloud.sending||=(async()=>{Cloud.pushed=Date.now();const key=Cloud.open;try{
   if(Cloud.busy)await Cloud.busy;const w=Cloud.here().get(key),uid=Cloud.me.uid,m=Cloud.book()[uid]?.[key];if(!w||!m&&Cloud.owner(key))return false;if(m?.mark&&m.mark===Cloud.mark(w))return true;
   try{await Cloud.up(w,m?.rev)}catch(e){if(!e.clash)throw e;const d=await Cloud.doc(key,'?mask.fieldPaths=mark&mask.fieldPaths=gone').catch(()=>null),far=d?.fields?.mark?.stringValue;
    if(d&&(d.fields?.gone?.booleanValue||m&&far&&(far===m.sent||far===m.mark)))await Cloud.up(w,d.updateTime);else{Cloud.clash=true;return false}}
   return true}catch(e){return false}finally{Cloud.sending=null}})()},
 // Remembered here first, so that a world deleted without internet is deleted everywhere later.
 deleted(w){const uid=Cloud.me?.uid,key=Cloud.keyOf(w),m=uid&&Cloud.book()[uid]?.[key];if(m?.rev){Cloud.note(key,{...m,del:1});(Cloud.busy||Promise.resolve()).then(()=>Cloud.sync())}else if(m)Cloud.note(key,null)},
 // The account and everything it keeps online. The worlds on this device stay.
 async erase(password){
  await Cloud.signIn(Cloud.me.email,password);if(Cloud.busy)await Cloud.busy;const uid=Cloud.me.uid;
  for(let i=0;i<20;i++){const r=await Cloud.doc('','?pageSize=100&mask.fieldPaths=gone');if(!r.documents?.length)break;for(const d of r.documents)await Cloud.doc(d.name.split('/').pop(),'',{method:'DELETE'})}
  await Cloud.account('delete',{idToken:await Cloud.pass()});const b=Cloud.book();delete b[uid];localStorage.le_sync=JSON.stringify(b);Cloud.leave()}
};
Cloud.load();
document.addEventListener('visibilitychange',()=>{if(document.hidden&&Cloud.open)Cloud.push()});
// ---- Content mods: a small text file (JSON) that adds parts or changes numbers. Mods are only data. Nothing in them is ever run as code.
const Mods={MAX:20,ROOM:12e4,FUELS:['fuel','methalox','hydrogen','xenon','hydrolox'],COSTS:['wood','stone','iron','copper','helium','hydrogen','methalox','xenon','hematite','malachite','fuel','science','gold','platinum','goldore','platinumore','water','hydrolox','steel','circuit','pump'],
 EXAMPLE:{name:'Example mod',author:'Pickaxe to Orbit',about:'A big red tank, a small strong engine, a glowing beacon and a cheaper battery',
  parts:[
   {name:'red tank',type:'tank',fuel:'fuel',capacity:90,height:2,weight:2.5,cost:{iron:22,copper:8},color:'#c8452a'},
   {name:'hornet engine',type:'engine',fuel:'fuel',thrust:28,burn:.8,cost:{iron:26,copper:14},color:'#ffcf68'},
   {name:'beacon',type:'block',height:2,cost:{stone:4,copper:2},shape:[{is:'cylinder',size:[.5,1.6,.5],at:[0,.8,0],color:'#dfe6ec'},{is:'sphere',size:[.6,.6,.6],at:[0,1.7,0],color:'#ff5a3c',glow:1}]}],
  change:{battery:{cost:{iron:3,copper:3}},engine:{thrust:22}}},
 PLANETS:{name:'Example planets',author:'Pickaxe to Orbit',about:'Rust, a red planet with thin air, and Pebble, a small grey world',
  planets:[
   {name:'Rust',radius:2.8,gravity:3.7,distance:145,angle:70,tilt:12,color:'#8a3f22',high:'#d19a66',rough:.7,craters:.35,air:.35,sky:'#e0a070'},
   {name:'Pebble',radius:.8,gravity:1.2,distance:30,angle:200,tilt:-25,color:'#5d6470',high:'#c6ccd4',rough:.8,craters:.9}]},
 num:(v,min,max,d)=>typeof v=='number'&&Number.isFinite(v)?Math.min(max,Math.max(min,v)):d,
 text:(v,n)=>String(v??'').replace(/[<>&"'`\u0000-\u001f\u007f]/g,'').trim().slice(0,n),
 color:v=>typeof v=='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:'',
 cost(v){if(!v||typeof v!='object'||Array.isArray(v))return null;const o={};for(const k of Mods.COSTS){const n=Object.hasOwn(v,k)?Mods.num(v[k],0,9999,0):0;if(n>=1)o[k]=Math.round(n)}return o},
 vec:(v,min,max,d)=>Array.isArray(v)&&v.length==3?v.map((n,i)=>Mods.num(n,min,max,d[i])):d,
 // Returns a safe copy, and tells what it had to leave out.
 clean(raw){
  if(!raw||typeof raw!='object'||Array.isArray(raw))throw new Error('This is not a mod file');
  const notes=[],mod={name:Mods.text(raw.name,32),author:Mods.text(raw.author,32),about:Mods.text(raw.about,160),parts:[],planets:[],change:{}},N=Mods.num;if(!mod.name)throw new Error('The mod needs a name');
  for(const p of Array.isArray(raw.parts)?raw.parts.slice(0,40):[]){
   const name=Mods.text(p&&p.name,24).toLowerCase(),type=p&&p.type;
   if(!/^[a-z0-9][a-z0-9 -]*$/.test(name)||!/[a-z]/.test(name)||name in {}||mod.parts.some(o=>o.name==name)){notes.push('A part has no name, or one that cannot be used: '+(name||'?'));continue}
   if(!['tank','engine','frame','block'].includes(type)){notes.push(name+': type has to be tank, engine, frame or block');continue}
   const height=type=='engine'?1:Math.round(N(p.height,1,4,1)),wide=p.wide===true&&type!='block',o={name,type,height,wide,cost:Mods.cost(p.cost)||{iron:10},color:Mods.color(p.color)||'#c9d2da',weight:N(p.weight,.1,40,height*(wide?4:1)),needs:Mods.text(p.needs,24).toLowerCase(),shape:[]};
   if(type=='tank'||type=='engine')o.fuel=Mods.FUELS.includes(p.fuel)?p.fuel:'fuel';
   if(type=='tank')o.capacity=N(p.capacity,1,1500,30);if(type=='engine'){o.thrust=N(p.thrust,.1,400,20);o.burn=N(p.burn,.001,20,.55)}
   for(const s of Array.isArray(p.shape)?p.shape.slice(0,24):[])if(s&&['box','cylinder','cone','sphere'].includes(s.is))o.shape.push({is:s.is,size:Mods.vec(s.size,.02,4,[1,1,1]),at:Mods.vec(s.at,-3,5,[0,.5,0]),turn:Mods.vec(s.turn,-360,360,[0,0,0]),color:Mods.color(s.color)||o.color,glow:N(s.glow,0,1,0)});
   mod.parts.push(o)}
  // Planets. Sizes and distances are in km, gravity as felt on Earth is 11.
  for(const p of Array.isArray(raw.planets)?raw.planets.slice(0,8):[]){
   const name=Mods.text(p&&p.name,16);if(!/^[A-Za-z][A-Za-z0-9 -]*$/.test(name)||name in {}||['earth','moon','station','you'].includes(name.toLowerCase())||mod.planets.some(o=>o.name.toLowerCase()==name.toLowerCase())){notes.push('A planet has no name, or one that cannot be used: '+(name||'?'));continue}
   const color=Mods.color(p.color)||'#9a6a4a';
   mod.planets.push({name,radius:N(p.radius,.3,5,1.5),gravity:N(p.gravity,.2,15,3),distance:N(p.distance,15,200,110),angle:N(p.angle,-360,360,0),tilt:N(p.tilt,-80,80,0),color,high:Mods.color(p.high)||color,rough:N(p.rough,0,1,.5),craters:N(p.craters,0,1,.5),air:N(p.air,0,2,0),sky:Mods.color(p.sky)||'#d8a070'})}
  if(raw.change&&typeof raw.change=='object')for(const [k,v] of Object.entries(raw.change).slice(0,80)){if(!v||typeof v!='object'||k in {}||k.length>24)continue;const o={},c=Mods.cost(v.cost);if(c)o.cost=c;if(typeof v.thrust=='number')o.thrust=N(v.thrust,.1,400,1);if(typeof v.burn=='number')o.burn=N(v.burn,.001,20,1);if(typeof v.capacity=='number')o.capacity=N(v.capacity,1,1500,1);if(Object.keys(o).length)mod.change[k]=o}
  if(!mod.parts.length&&!mod.planets.length&&!Object.keys(mod.change).length)throw new Error('This mod does not add or change anything'+(notes.length?'. '+notes[0]:''));
  return {mod,notes}},
 read(text){if(text.length>Mods.ROOM)throw new Error('That file is too big for a mod');let raw;try{raw=JSON.parse(text.replace(/^\uFEFF/,''))}catch(e){throw new Error('The file has a typing mistake: '+e.message)}return Mods.clean(raw)},
 list(L){const out=[];for(const e of Array.isArray(L)?L.slice(0,Mods.MAX):[])try{out.push({on:e.on!==false,mod:Mods.clean(e.mod).mod})}catch(x){}return out},
 stored(){try{return Mods.list(JSON.parse(localStorage.le_mods||'[]'))}catch(e){return []}},
 keep(L){try{localStorage.le_mods=JSON.stringify(L);return true}catch(e){return false}},
 // Everyone in a shared world plays with the mods of the one who hosts it.
 active:()=>Net.on&&!Net.host?Net.mods:Mods.stored().filter(e=>e.on).map(e=>e.mod),
 pack(){const s=JSON.stringify(Mods.stored().filter(e=>e.on).map(e=>e.mod)),out=[];if(s.length>2&&s.length<=Mods.ROOM*2)for(let i=0;i<s.length;i+=7000)out.push(s.slice(i,i+7000));return out},
 unpack(parts){try{return Mods.list(JSON.parse(parts.join('')||'[]').map(mod=>({mod}))).map(e=>e.mod)}catch(e){return []}}
};
function start(SB){
const T=THREE,V=T.Vector3,$=i=>document.getElementById(i),rnd=(a,b)=>a+Math.random()*(b-a);
// name, cost, what it does
const TECH=[
['Stone axe',{wood:8,stone:5},'Harvest 2× faster'],
['Campfire',{wood:15,stone:8},'Heat for the kiln'],
['Pickaxe',{wood:20,stone:15},'Mine iron and copper'],
['Kiln',{stone:25,wood:10},'Smelts ore next to a campfire'],
['Furnace',{stone:30,iron:10},'Faster smelting, no campfire'],
['Auto miner',{stone:40,iron:25},'Digs stone, iron and copper. Much faster with power'],
['Steam engine',{wood:60,iron:50,copper:25},'Makes 60 kW of power and cuts wood'],
['Electric drill',{iron:80,copper:60},'Harvest and miners 3×'],
['Oil refinery',{iron:120,copper:80},'Produces fuel, more with power'],
['Computer',{iron:80,copper:150},'Flight guidance'],
['Launch pad',{stone:300,iron:200},'A place to build the rocket'],
['Rocket engineering',{iron:300,copper:200,fuel:150},'Unlocks rocket parts, and the workshop that makes steel plates, circuits and turbopumps for them'],
['Warp drive',{iron:200,helium:60},'Leave for the stars'],
['Sawmill',{wood:30,stone:20},'Produces wood, more with power'],
['Anvil',{iron:15,stone:10},'+1 per harvest'],
['Windmill',{wood:50,iron:15},'Makes about 25 kW of power and grinds stone'],
['Blast furnace',{stone:80,iron:30,copper:15},'Very fast smelting, and with power it needs no wood'],
['Generator',{iron:60,copper:50},'Makes 120 kW of power for your base']];
const OLD=[0,1,2,3,13,4,14,15,5,6,16,17,7,8,9,10,11,12],ORDER=[...OLD],BONUS={};
const DESC={h:'Bigger harvests',m:'Faster auto miners',s:'Faster smelting',w:'Steady wood supply',k:'Steady stone supply',f:'Steady fuel supply'};
// name, cost, effect, amount, comes after
[['Rope',{wood:12},'h',.5,0],['Pottery',{stone:15,wood:15},'s',.15,1],['Wooden cart',{wood:30},'w',.2,'Pottery'],['Charcoal',{wood:35},'s',.15,2],
['Bellows',{wood:25,iron:5},'s',.2,3],['Copper tools',{copper:10,wood:15},'h',.5,'Bellows'],['Bronze casting',{copper:20,stone:20},'h',.5,13],
['Wheel',{wood:40,iron:10},'w',.3,4],['Iron tools',{iron:25},'h',.5,14],['Gears',{iron:30,copper:10},'m',.25,'Iron tools'],['Waterwheel',{wood:80,iron:25},'w',.4,15],
['Concrete',{stone:100},'k',.4,5],['Steel',{iron:60,stone:40},'s',.3,'Concrete'],['Conveyors',{iron:60,copper:20},'m',.25,6],['Copper wire',{copper:50},'m',.25,16],
['Lightbulb',{copper:50,iron:30},'m',.25,17],['Telegraph',{copper:80},'h',1,7],['Combustion engine',{iron:100,fuel:30},'m',.5,8],['Electronics',{copper:100,fuel:30},'m',.5,'Combustion engine'],
['Automation',{iron:120,copper:120},'m',.5,9],['Rocket fuel',{fuel:100},'f',1,10],['Fusion reactor',{helium:30,iron:100},'m',1,11]]
.forEach(([name,cost,type,val,after])=>{const i=TECH.push([name,cost,DESC[type]])-1;BONUS[i]=[type,val];const a=typeof after=='string'?TECH.findIndex(t=>t[0]==after):after;ORDER.splice(ORDER.indexOf(a)+1,0,i)});
// Spaceflight research follows the existing industrial campaign.
const flightResearch=[
 ['Structural alloys',{iron:100,stone:60},'Unlocks modular spacecraft walls'],
 ['Pressure vessels',{iron:120,copper:40},'Unlocks tanks and interior fittings'],
 ['Flight instrumentation',{iron:80,copper:100},'Unlocks control levers'],
 ['Radio telemetry',{copper:130,fuel:35},'Unlocks antennas'],
 ['Remote guidance',{iron:110,copper:130},'Unlocks unmanned guidance cores'],
 ['Vacuum propulsion',{iron:160,fuel:100},'Unlocks flight engines'],
 ['Orbital navigation',{iron:130,copper:100,fuel:50},'Enables orbital transfer planning'],
 ['Lunar operations',{iron:150,fuel:120},'Unlocks the Titan engine and 2-wide parts'],
 ['Crew habitation',{iron:180,copper:120},'Unlocks pilot seats, the space capsule and life support after an uncrewed orbit']
];
const flightTech=flightResearch.map(t=>TECH.push(t)-1);
ORDER.splice(ORDER.indexOf(12),0,...flightTech);
const scienceTech=[
 ['Remote sensing',{copper:65,iron:50},'Improves probe instrumentation'],
 ['Planetary surveys',{science:15,iron:80},'Process orbital science data'],
 ['Deep space telemetry',{science:30,copper:100},'Expand probe communication research']
].map(t=>TECH.push(t)-1);
ORDER.splice(ORDER.indexOf(12),0,...scienceTech);
// Construction research adds individual fittings throughout the campaign.
const construction=[
 ['Sheet rolling',{iron:25,stone:15},'Unlocks structural beams'],
 ['Panel fabrication',{iron:35,copper:10},'Unlocks ceilings'],
 ['Airlock seals',{iron:40,copper:15},'Unlocks access hatches'],
 ['Interior fittings',{iron:35,wood:20},'Unlocks storage racks'],
 ['Cable harnesses',{copper:35,iron:15},'Unlocks cable junctions'],
 ['Display circuits',{copper:45,iron:20},'Unlocks instrument screens and vehicle cameras'],
 ['Lighting systems',{copper:30,iron:15},'Unlocks ceiling lights'],
 ['Thermal control',{iron:45,copper:30},'Unlocks radiators and heat shields'],
 ['Solar cells',{copper:50,iron:30},'Unlocks solar panels'],
 ['Energy storage',{iron:50,copper:45},'Unlocks reserve batteries'],
 ['Attitude control',{iron:60,copper:40},'Unlocks reaction wheels'],
 ['Docking hardware',{iron:70,copper:45},'Unlocks docking collars and decouplers'],
 ['Payload mounting',{iron:65,copper:30},'Unlocks payload racks and landing legs'],
 ['Flight certification',{iron:75,copper:50,fuel:30},'Unlocks parachutes']
].map(t=>TECH.push(t)-1);
const expansionAt=ORDER.indexOf(flightTech[0]);
ORDER.splice(expansionAt,0,...construction);
const KEY=Net.on?Net.slot?'lone_srv_'+Net.slot+(SB?'_sb':''):Net.worldKey(SB?'sand':'camp',Net.wid):Solo.key(SB?'sand':'camp',Solo.id);Cloud.start(KEY);
let S={inv:{wood:0,stone:0,hematite:0,malachite:0,iron:0,copper:0,fuel:0,helium:0},t:0};
Object.assign(S,Recover.open(KEY,Net.on&&Net.slot?Net.world:localStorage[KEY]));
S.inv.hydrogen||=0;S.inv.methalox||=0;S.inv.xenon||=0;S.inv.science||=0;S.inv.hematite||=0;S.inv.malachite||=0;for(const k of ['goldore','platinumore','gold','platinum','water','hydrolox','steel','circuit','pump'])S.inv[k]||=0;
if(!(S.v>=2)){const up=i=>+i>=3?String(+i+1):String(i);if(S.t>3)S.t++;if(S.placed)S.placed.forEach(e=>{if(!isNaN(e[0]))e[0]=up(e[0])});if(S.items)S.items=Object.fromEntries(Object.entries(S.items).map(([k,v])=>[isNaN(k)?k:up(k),v]));S.v=2}
if(S.v<3){if(S.t>0)S.t=OLD.indexOf(S.t-1)+1;S.v=3}
if(S.v<4){if(S.t>0)S.t=ORDER.indexOf(OLD[S.t-1])+1;S.v=4}
// Decouplers and heat shields used to be taller. The ones already built keep their size, so nothing on top of them comes loose.
if(!(S.thinV>=2)){const was=S.thinV||0,tall=id=>typeof id=='string'&&(!was&&/^((wide|probe|radial) )?decoupler$/.test(id)||/^((wide|probe) )?heat shield$/.test(id))?'tall '+id:id;for(const w of [S,S.parked||{}]){for(const e of w.placed||[])if(Array.isArray(e))e[0]=tall(e[0]);for(const v of w.vehicles||[])for(const p of [...v?.parts||[],...v?.missing||[]])if(p)p.id=tall(p.id)}S.thinV=2}
if(!S.flightVersion){if(S.t>ORDER.indexOf(12))S.t=ORDER.indexOf(flightTech[0]);S.flightVersion=1}
if(!S.constructionVersion){
 if(S.t>expansionAt)S.t+=construction.length;
 S.constructionVersion=1
}
// Sounding rockets come before orbital rockets. Older saves keep their place in the tree.
const soundTech=[['Solid propellant',{wood:80,stone:40,iron:30},'Unlocks small sounding rockets and the jetpack'],['High altitude research',{iron:60,copper:50,wood:80},'Unlocks large sounding rockets']].map(t=>TECH.push(t)-1);
{const at=ORDER.indexOf(10);ORDER.splice(at,0,...soundTech);if(!S.soundingVersion){if(S.t>at)S.t+=soundTech.length;S.soundingVersion=1}}
// Light planes come before the first rocket. They only fly in the air, and need nothing that rockets unlock.
const lightTech=[['Light aircraft',{wood:60,iron:120,copper:60,fuel:20},'Unlocks light planes: a cockpit, wings, a propeller and a jet engine']].map(t=>TECH.push(t)-1);
{const at=ORDER.indexOf(soundTech[0]);ORDER.splice(at,0,...lightTech);if(!S.lightVersion){if(S.t>at)S.t+=lightTech.length;S.lightVersion=1}}
// Spaceplanes are the last big step before the warp drive, and need a Moon landing.
const planeTech=[['Spaceplanes',{iron:300,copper:200,helium:20},'Unlocks the spaceplane cockpit, hybrid engine, and larger wings and fuselages']].map(t=>TECH.push(t)-1);
{const at=ORDER.indexOf(12);ORDER.splice(at,0,...planeTech);if(!S.planeVersion){if(S.t>at)S.t+=planeTech.length;S.planeVersion=1}}
// Helium only exists on the Moon, so the reactor has to come after the flights that reach it.
{const fusion=TECH.findIndex(t=>t[0]=='Fusion reactor'),was=ORDER.indexOf(fusion);ORDER.splice(was,1);const now=ORDER.indexOf(planeTech[0]);ORDER.splice(now,0,fusion);if(!S.fusionVersion){if(S.t>was&&S.t<=now)S.t--;S.fusionVersion=1}}
// Starship has research of its own, after the Moon landing. Careers that are past this point keep their place.
const starTech=[['Stainless steel hulls',{iron:400,copper:150,stone:300},'Unlocks the Starship nose and tank'],['Full flow engines',{iron:450,copper:400,gold:15},'Unlocks Starship engines'],['Super heavy booster',{iron:700,copper:450,gold:20,platinum:10},'Unlocks booster engines and grid fins']].map(t=>TECH.push(t)-1);
{const at=ORDER.indexOf(12);ORDER.splice(at,0,...starTech);if(!S.starVersion){if(S.t>at)S.t+=starTech.length;S.starVersion=1}}
// Research after the first big rocket costs more and more: from the plain price up to two and a half times as much. Science, helium, gold and platinum stay as they are.
{const from=ORDER.indexOf(11);for(let i=from+1;i<ORDER.length;i++){const t=TECH[ORDER[i]],k=1+1.5*(i-from)/(ORDER.length-1-from);t[3]=t[1];if(!starTech.includes(ORDER[i]))t[1]=Object.fromEntries(Object.entries(t[1]).map(([r,n])=>[r,['wood','stone','iron','copper','fuel'].includes(r)?Math.round(n*k/5)*5:n]))}}
if(SB)S.t=ORDER.length;
const has=i=>ORDER.indexOf(i)<S.t,bonus=k=>Object.entries(BONUS).reduce((a,[i,[t,v]])=>a+(t==k&&has(+i)?v:0),0)+(SB||!S.career||k!='h'&&k!='m'?0:rankAt(S.career.xp)*(k=='h'?.5:.1));
// One world: the ground you walk on and the planet you fly around are the same objects.
const R_EARTH=68000,R_MOON=2000,/* SKY_H is how thick the sky looks. AIR_H is how quickly the air a craft feels gets thinner: high up there is still enough to burn, well above the clouds. */SKY_H=90,AIR_H=150,AIR_TOP=700,SEA=-2.1;
// ---- Every world, by number: 0 is Earth, 1 the Moon, then planets from mods, and Aurora last. Worlds from mods circle Earth. Earth and Aurora circle the sun.
const WORLDS=[{name:'Earth',r:R_EARTH,mu:11*R_EARTH**2,g:11},{name:'Moon',r:R_MOON,mu:2.4*R_MOON**2,g:2.4,soi:20000,far:480000,lean:.14}],LAND={},worldNotes=[];
// The sun. Inside E_SOI from Earth only Earth and what circles it pull on a craft, further out the sun takes over.
const SUN={name:'Sun',r:160000,mu:8.1e11,g:31.6,far:8e6,phase:2.4},E_SOI=1.8e6;SUN.turn=Math.sqrt(SUN.mu/SUN.far**3);
const toLinear=h=>{const n=parseInt(h.slice(1),16);return [n>>16,n>>8&255,n&255].map(v=>Math.pow(v/255,2.2))};
function addWorld(p,far,soi){
 let r=Math.round(p.radius*1000);while(WORLDS.some(w=>w.r==r))r++;const mu=p.gravity*r*r;
 const low=toLinear(p.color),high=toLinear(p.high);LAND[r]={seed:(p.name.length*17+p.name.charCodeAt(0)*3+r%97)%211+.5,rough:p.rough,craters:p.craters,size:Math.max(.25,Math.min(2,r/2000)),low,high,...(p.gas?{gas:true,mid:toLinear(p.mid)}:{})};
 WORLDS.push({name:p.name,r,mu,g:p.gravity,soi,far,was:p.distance&&p.distance*8000,air:p.air,sky:toLinear(p.sky),phase:p.angle*Math.PI/180,lean:p.tilt*Math.PI/180,rock:{r:low[0]*.6,g:low[1]*.6,b:low[2]*.6},gas:!!p.gas,wind:p.wind||null})
}
const tight=(far,soi,L=WORLDS)=>L.some(w=>w.far&&Math.abs(w.far-far)<w.soi+soi+1000);
for(const m of Mods.active())for(const p of m.planets||[]){
 const mu=p.gravity*(p.radius*1000)**2,reach=far=>far*Math.pow(mu/WORLDS[0].mu,.4),no=t=>worldNotes.push(m.name+': '+p.name+' '+t);let far=Math.min(p.distance*8000,1.5e6);
 if(WORLDS.length>9){no('was left out, there is room for 8 added planets');continue}
 if(WORLDS.some(w=>w.name.toLowerCase()==p.name.toLowerCase())){no('was left out, that name is taken');continue}
 // The Moon once was closer, so a planet that is in its way now moves out.
 if(Math.abs(far-480000)>=104000+reach(far))while(tight(far,reach(far),[WORLDS[1]])&&far<1.5e6)far+=8000*(far<480000?-1:1);
 const soi=reach(far);
 if(soi<p.radius*1000+900){no('was left out, its pull is too weak there to orbit it. Make it heavier or put it further away');continue}
 if(far-soi<R_EARTH+3000||tight(far,soi)){no('was left out, it is too close to another planet or too heavy for its orbit');continue}
 addWorld(p,far,soi)
}
// The second planet of the game itself. It circles the sun, twice as far out as Earth.
{const p={name:'Aurora',radius:3.1,gravity:4.2,angle:200,tilt:1.5,color:'#2c5f66',high:'#c3dde2',rough:.8,craters:.12,air:.5,sky:'#8fd8c4'};
 // Weather of a world: kind, colour, how fast it falls, wind, size of the flakes, how often it storms and how thick it gets.
 p.wind={kind:'snow',color:[.86,.93,1],fall:2.6,blow:11,size:.055,often:.16,thick:.034};
 // The other planets of the sun: a hot one with ash storms close by, a desert, a swamp world, and the giant Zog, which is all cloud.
 const more=[[p,16e6,300000],
  [{name:'Ember',radius:2.2,gravity:3.1,angle:75,tilt:2.5,color:'#241816',high:'#7d3a27',rough:1.1,craters:.5,air:.3,sky:'#e0805a',wind:{kind:'ash',color:[.34,.26,.23],fall:1.1,blow:5,size:.05,often:.14,thick:.026}},45e5,200000],
  [{name:'Sirocco',radius:2.8,gravity:3.9,angle:310,tilt:1,color:'#a8713a',high:'#e2bd7c',rough:.55,craters:.15,air:.6,sky:'#e8b878',wind:{kind:'sand',color:[.80,.56,.31],fall:.7,blow:19,size:.03,often:.12,thick:.045}},115e5,250000],
  [{name:'Mire',radius:3.4,gravity:4.6,angle:130,tilt:3,color:'#33402a',high:'#8a9a55',rough:.45,craters:0,air:.9,sky:'#a9c26a',wind:{kind:'acid',color:[.62,.78,.34],fall:15,blow:4,size:.005,often:.2,thick:.016,bolts:1}},205e5,300000],
  [{name:'Zog',radius:24,gravity:9,angle:20,tilt:.7,color:'#3b3260',mid:'#a8623f',high:'#e3c49a',rough:.3,craters:0,air:1.6,sky:'#c9a0b8',gas:true,wind:{kind:'gas',color:[.62,.47,.55],fall:9,blow:34,size:.007,often:.45,thick:.02,bolts:1}},27e6,1200000]];
 for(const [w,far,soi] of more)if(!WORLDS.some(o=>o.name.toLowerCase()==w.name.toLowerCase())){addWorld(w,far,soi);WORLDS[WORLDS.length-1].sun=true}}
const EXTRAS=WORLDS.slice(2),worldId=n=>Math.max(0,WORLDS.findIndex(w=>w.name==n)),isWorld=n=>WORLDS.some(w=>w.name==n),worldText=n=>n=='Moon'?'the Moon':n=='Sun'?'the sun':n,airy=b=>b.name=='Earth'||b.air>0;
// Saves remember added worlds by name, because mods can be switched on and off. Things on a missing world wait for it.
{const names=Array.isArray(S.worlds)?S.worlds:[],find=n=>{const i=WORLDS.findIndex(w=>w.name==n);return i>1?i:String(n)},fix=i=>typeof i=='string'?find(i):(+i||0)>1?find(names[i-2]??'?'):+i||0;
 for(const e of [...S.placed||[],...S.parked?.placed||[]])if(typeof e[5]=='string'||e[5]>1)e[5]=fix(e[5]);
 if(S.drops)S.drops=S.drops.filter(d=>{d[5]=fix(d[5]);if(typeof d[5]!='string')return true;(S[d[0]]||={})[d[1]]=(S[d[0]][d[1]]||0)+d[2];return false});
 if(!(S.here>1))S.here=+!!S.moon;S.here=fix(S.here);if(typeof S.here=='string')S.here=0;S.moon=S.here>0;S.worlds=EXTRAS.map(w=>w.name)}
let here=S.here;
loadOpts();pickGfx();const FINE=G.fine>0;
// Fog follows the same scattering colours as the sky, and is applied before tone mapping.
T.ShaderChunk.tonemapping_fragment=`#ifdef USE_FOG
 {vec3 fk=1.-exp(-fogDepth*fogDensity*mix(vec3(.24,.5,1.),vec3(1.),smoothstep(.0017,.0035,fogDensity)));gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fk);}
#endif
`+T.ShaderChunk.tonemapping_fragment;
T.ShaderChunk.fog_fragment='';
// Ground seen exactly edge-on can get a distance from behind the eye at the rim of a pixel. That gave a depth of nothing, so single dots on the horizon showed through hills and glowed. Such a point now counts as the farthest.
{const k='logdepthbuf_fragment',a='log2( vFragDepth )',c=T.ShaderChunk[k];if(!c.includes(a))console.error('no depth shader');T.ShaderChunk[k]=c.replace(a,'log2( vFragDepth > 1.0 ? vFragDepth : exp2( 2.0 / logDepthBufFC ) )')}
const R=new T.WebGLRenderer({antialias:false,logarithmicDepthBuffer:true,powerPreference:'high-performance'});
let maxPixelRatio=Math.min(devicePixelRatio,G.res);
R.setPixelRatio(maxPixelRatio);R.outputEncoding=T.sRGBEncoding;
R.toneMapping=T.NoToneMapping;
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true;document.body.prepend(R.domElement);
const sc=new T.Scene(),cam=new T.PerspectiveCamera(72,1,0.05,8e7);cam.rotation.order='YXZ';sc.add(cam);
sc.fog=new T.FogExp2(0x9cc4e8,.0016);
const sun=new T.DirectionalLight(0xfff0d8,1.5),amb=new T.HemisphereLight(0xbfdcff,0x4a5236,.6);sun.castShadow=G.shadows>0;
sun.shadow.mapSize.setScalar([1024,1024,2048,4096][G.shadows]);Object.assign(sun.shadow.camera,{left:-55,right:55,top:55,bottom:-55,far:260});
sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;sc.add(sun,sun.target,amb);
// Shared by the sky, planets and clouds: camera and sun relative to Earth's centre.
const U={sd:{value:new V(0,1,0)},aC:{value:new V(0,R_EARTH,0)},aR:{value:R_EARTH},aCam:{value:new V()},aF:{value:new T.Matrix3()},time:{value:0},patchR:{value:150},sunCl:{value:null},sunAt:{value:new T.Vector3()}};
const AIR_GLSL=`
uniform vec3 aC;uniform float aR;uniform vec3 aCam;uniform vec3 sd;
void airMarch(vec3 rd,float tmax,out vec3 L,out vec3 Tr){
 L=vec3(0.);Tr=vec3(1.);
 const float R0=${R_EARTH}.,R1=${R_EARTH+AIR_TOP}.;
 float b=dot(aC,rd),d=b*b-(aR-R1)*(aR+R1);
 if(d<=0.)return;d=sqrt(d);
 float t0=max(0.,-b-d),t1=min(tmax,-b+d);if(t1<=t0)return;
 float ds=(t1-t0)/float(AIR_N),cs=dot(rd,sd);
 float ph=.78+.42*cs*cs,mie=.55*pow(max(cs,0.),90.)+.16*pow(max(cs,0.),7.);
 vec3 K=vec3(.00038,.0008,.0016)*mix(1.,.5,smoothstep(50.,650.,aR-R0));
 for(int i=0;i<AIR_N;i++){
  vec3 p=aC+rd*(t0+ds*(float(i)+.5));float r=length(p),rho=exp(-max(0.,r-R0)/${SKY_H}.),mu=dot(p,sd)/r;
  float lit=smoothstep(-.16,.10,mu);
  vec3 sT=exp(-vec3(.00026,.00092,.0021)*430.*rho/max(mu+.16,.045));
  vec3 s=sT*lit*(ph+mie)*vec3(1.28,1.26,1.24)+vec3(.0035,.006,.013);
  vec3 od=exp(-K*rho*ds);
  L+=Tr*(1.-od)*s;Tr*=od;
 }
}`;
const airUniforms=o=>Object.assign(o,{aC:U.aC,aR:U.aR,aCam:U.aCam,sd:U.sd});
const sky=new T.Mesh(new T.SphereGeometry(1000,48,24),new T.ShaderMaterial({side:T.BackSide,uniforms:airUniforms({aF:U.aF}),fog:false,depthWrite:false,depthTest:false,defines:{AIR_N:14},
vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:AIR_GLSL+`
varying vec3 d;uniform mat3 aF;
float h3(vec3 p){p=fract(p*.3183+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
void main(){
 vec3 rd=normalize(d),L,Tr;
 float b=dot(aC,rd),q=b*b-(aR-${R_EARTH-25}.)*(aR+${R_EARTH-25}.),tm=1e9;
 if(q>0.&&b<0.)tm=max(0.,-b-sqrt(q));
 airMarch(rd,tm,L,Tr);
 vec3 sp=aF*rd,cell=floor(sp*140.),f=fract(sp*140.)-.5;
 float n=h3(cell),st=step(.9965,n)*smoothstep(.42,.05,length(f))*(.35+1.4*fract(n*4127.));
 float band=pow(max(0.,1.-abs(dot(sp,normalize(vec3(.35,.5,.79))))),9.);
 vec3 stars=mix(vec3(.75,.85,1.2),vec3(1.2,1.,.75),fract(n*911.))*st+vec3(.016,.018,.024)*band*(.6+.4*sin(sp.x*23.+sin(sp.y*31.)));
 float dim=exp(-30.*max(L.r,max(L.g,L.b)));
 if(tm>1e8)L+=stars*Tr*dim;
 gl_FragColor=vec4(L,1.);
 #include <tonemapping_fragment>
 #include <encodings_fragment>
}`}));sc.add(sky);sky.renderOrder=-10;sky.frustumCulled=false;
// Adds atmosphere in front of a planet-scale material.
// Snow, sand, ash and cloud on other worlds: the colour of the air, and how much of it there is per metre.
const DUSTY={value:new T.Vector4(1,1,1,0)};
function airify(material,steps,extra){
 material.fog=false;material.defines=Object.assign(material.defines||{},{AIR_N:steps});
 material.onBeforeCompile=sh=>{
  airUniforms(sh.uniforms);sh.uniforms.patchR=U.patchR;sh.uniforms.dust=DUSTY;
  sh.vertexShader='varying vec3 aW;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n aW=(modelMatrix*vec4(transformed,1.)).xyz;');
  sh.fragmentShader='varying vec3 aW;uniform float patchR;uniform vec4 dust;\n'+AIR_GLSL+'\n'+sh.fragmentShader.replace('#include <tonemapping_fragment>',
   'vec3 aD=aW-aCam;if(dust.w>0.)gl_FragColor.rgb=mix(dust.rgb,gl_FragColor.rgb,exp(-length(aW-aCam)*dust.w));\n#include <tonemapping_fragment>');
  extra&&extra(sh)
 };return material
}
const gc=document.createElement('canvas');gc.width=gc.height=128;{const c=gc.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.4)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,128,128)}
const gtex=new T.CanvasTexture(gc),sprite=(color,size,opacity,test)=>{const p=new T.Sprite(new T.SpriteMaterial({map:gtex,color,opacity,transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:test,fog:false}));p.scale.set(size,size,1);return p};
const SUN_D=3e7;
const orb=new T.Mesh(new T.SphereGeometry(7,32,24),new T.MeshBasicMaterial({color:0xfff6dc,fog:false,toneMapped:false}));orb.scale.setScalar(SUN_D/500);sc.add(orb);
orb.add(sprite(0xffe0a0,60,.75,true),sprite(0xffa850,170,.22,true));
const streak=sprite(0xffe8c0,1,.3,true);streak.scale.set(190,4,1);orb.add(streak);
// lens flare: [position along sun-to-centre line, size, colour, opacity]
const flares=[[.6,.07,0x88bbff,.18],[.25,.035,0xffcc88,.25],[-.3,.12,0x77ffcc,.08],[-.65,.06,0xff88aa,.15],[-1,.2,0x8899ff,.07]].map(f=>{const p=sprite(f[2],f[1],f[3],false);p.userData.k=f[0];p.visible=false;return p});
// 3D clouds in front of the sun dim its glow and the lens flare. sunAt: where the sun is in the picture, and whether there are 3D clouds.
for(const p of [...orb.children,...flares])p.material.onBeforeCompile=s=>{s.uniforms.sunCl=U.sunCl;s.uniforms.sunAt=U.sunAt;s.fragmentShader='uniform sampler2D sunCl;uniform vec3 sunAt;\n'+s.fragmentShader.replace(/}\s*$/,` if(sunAt.z>.5){vec2 a=clamp(sunAt.xy,.01,.99);float t=0.;for(int i=0;i<5;i++)t+=texture2D(sunCl,a+(i<1?vec2(0.):i<3?vec2(float(i)*2.-3.,0.)*.008:vec2(0.,float(i)*2.-7.)*.014)).a;t*=.2;gl_FragColor.rgb*=t*t;}\n}`)};
const sunRay=new T.Raycaster(),sp3=new V();sunRay.far=200;
function updateSun(check){const d=U.sd.value;orb.position.copy(cam.position).addScaledVector(d,SUN_D);cam.updateMatrixWorld();
sp3.copy(orb.position).project(cam);const inView=sp3.z<1&&Math.abs(sp3.x)<1.1&&Math.abs(sp3.y)<1.1;
if(check){let see=inView;
 const c=cam.position.clone();c.y+=surfaceR;const b=c.dot(d);if(b<0&&b*b-(c.lengthSq()-surfaceR*surfaceR)>0)see=false;
 if(!fly){for(let t=3;see&&t<150;t+=3)if(cam.position.y+d.y*t<H(cam.position.x+d.x*t,cam.position.z+d.z*t))see=false;
  if(see){sunRay.set(cam.position,d);see=!sunRay.intersectObjects([...nodes,...objs].filter(o=>o.visible),true).some(h=>h.object.isMesh)}}
 updateSun.see=see}
// The glow sits just in front of the sun's disc, so the disc never cuts a dark hole in it.
for(const o of orb.children)o.position.copy(d).multiplyScalar(-9);U.sunAt.value.set(sp3.x*.5+.5,sp3.y*.5+.5,U.sunAt.value.z);
const th=Math.tan(cam.fov*Math.PI/360);flares.forEach(p=>{p.visible=inView&&updateSun.see;const k=p.userData.k;p.position.set(sp3.x*k*th*cam.aspect,sp3.y*k*th,-1)})}
const D=new Float32Array(201*201);
const dugAt=(x,z)=>{const u=Math.max(0,Math.min(199.99,(x+160)/1.6)),v=Math.max(0,Math.min(199.99,(z+160)/1.6)),i=u|0,j=v|0,a=u-i,b=v-j,k=j*201+i;return(D[k]*(1-a)+D[k+1]*a)*(1-b)+(D[k+201]*(1-a)+D[k+202]*a)*b};
const H=(x,z)=>H0(x,z)+dugAt(x,z);
const LABEL=k=>({malachite:'copper ore',goldore:'gold ore',platinumore:'platinum ore',steel:'steel plates',circuit:'circuits',pump:'turbopumps'})[k]||k;
const ORE={stone:0x8b8c92,hematite:0x2f6fe0,malachite:0xa8362a,helium:0x7fe4ff,goldore:0xe0a820,platinumore:0xd5e2ea};
const veinXZ=(x,z,m)=>Math.sin(x*.13+2)*Math.sin(z*.11+1)>.86?'hematite':Math.sin(x*.09-1)*Math.sin(z*.14+3)>.7?'malachite':m&&Math.sin(x*.12)*Math.sin(z*.1+2)>.6?'helium':'stone';
const veinAt=(X,Y,Z,r)=>veinXZ(X+(Y-r)*.6,Z,r!=R_EARTH);
// Ore veins belong to the planet, so they stay put while you travel.
const vein=(x,z)=>{const v=globalAt(x,Math.sqrt(surfaceR*surfaceR-x*x-z*z)-surfaceR,z);return veinAt(v.x,v.y,v.z,surfaceR)};
const smooth=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const homeWave=(X,Y,Z)=>Math.sin(X*.045+Y*.017)*Math.cos(Z*.038)*3+Math.sin(X*.11+Z*.07+Y*.05)*1.1+Math.sin(Z*.23)*Math.sin(X*.19)*.4;
const craters=[];{let s=7;const rr=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^(s>>>15),s|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};
 for(let i=0;i<150;i++){const y=rr()*2-1,a=rr()*6.2832,q=Math.sqrt(1-y*y),w=.018+.13*Math.pow(rr(),4);craters.push([q*Math.cos(a),y,q*Math.sin(a),w,Math.cos(w*1.5)])}}
// The land as it was before version 1.4, only used to move old bases onto the new one.
function oldLandHeight(X,Y,Z,r){
 // The area around the first base keeps its original shape at every planet size.
 const d=Math.hypot(X,Z,Y-r),h=homeWave(X,Y-(r-(r==R_MOON?1050:1200)),Z),k=Math.min(1,Math.max(0,(d-12)/25));
 let y=h*k+.3*(1-k);const far=smooth(200,1300,d);if(!far)return y;
 const x=X/r,q=Y/r,z=Z/r;
 if(r==R_MOON){
  let c=(noise3(x*2.4+5,q*2.4,z*2.4)-.5)*22+(noise3(x*9,q*9+3,z*9)-.5)*10;
  for(const [a,b,e,w,cw] of craters){const dt=x*a+q*b+z*e;if(dt<cw)continue;
   const s=Math.acos(Math.min(1,dt))/w,D=w*150;c+=s<1?D*(s*s*1.25-1):D*.25*Math.pow(1-(s-1)*2,2)}
  return y+c*far
 }
 const cont=(noise3(x*2.1+9,q*2.1+4,z*2.1)*.6+noise3(x*4.6,q*4.6+7,z*4.6+2)*.27+noise3(x*10+3,q*10,z*10)*.13-.46)*150;
 const rg=1-Math.abs(2*noise3(x*13,q*13+11,z*13)-1),mt=smooth(8,34,cont)*(rg*rg*62+(noise3(x*42,q*42,z*42+5)-.5)*16);
 return y+far*(Math.min(cont,14+cont*.35)+mt)
}
const ridge=n=>1-Math.abs(2*n-1);
const HOME_LAKE=[118,-128];
// A river from the low hills into that lake. X runs along it. riverRush is 1 in the rapids and 0 in the calm pools.
const RIVER={from:-128,to:58};
const riverZ=X=>-104+Math.sin(X*.043+.6)*13+Math.sin(X*.1+2)*3.5,riverRush=X=>smooth(-.1,.55,Math.sin(X*.085+2.2)),riverWide=X=>5.6-riverRush(X)*1.5;
function riverAt(X,Z){
 if(X<RIVER.from-40||X>RIVER.to+8||Z<-150||Z>-60)return null;
 const x=Math.max(RIVER.from,Math.min(RIVER.to,X)),slope=(riverZ(x+1)-riverZ(x-1))/2;
 return {in:riverWide(x)-Math.hypot(X-x,(Z-riverZ(x))/Math.hypot(1,slope)),rush:riverRush(x)}
}
// landWas: older land, for moving bases that were built on it. true is version 1.4, 9 is versions 1.5 to 1.9.
let landWas=false;
// No mountain on any world is higher than this.
const PEAKS=380;
// The land of an added world: plains and rough highlands, ridges when it is rough enough, and craters.
function addedLand(x,q,z,w,broad){
 if(w.gas)return 0;
 const s=w.seed,R=w.rough,m=noise3(x*2.3+s,q*2.3-s,z*2.3),wild=smooth(.4,.65,m);
 let y=(m-.5)*50*R+(noise3(x*8+s,q*8,z*8)-.5)*(6+wild*22)*R;
 if(R>.3){const b=ridge(noise3(x*13,q*13+s,z*13));y+=wild*(R-.3)*b*b*60}
 if(!broad)y+=(noise3(x*31+s,q*31,z*31)-.5)*(2+wild*8)*R+(noise3(x*88,q*88+s,z*88)-.5)*(1+wild*2)*(.3+R);
 if(w.craters)for(const [a,b,e,c,cw] of craters){const dt=x*b+q*e+z*a;if(dt<cw)continue;const k=Math.acos(Math.min(1,dt))/c,D=c*150*w.craters;y+=k<1?D*(k*k*1.25-1):D*.25*Math.pow(1-(k-1)*2,2)}
 return y*w.size
}
function terrainHeightXYZ(X,Y,Z,r,broad){
 const added=LAND[r];if(added)return addedLand(X/r,Y/r,Z/r,added,broad);
 // The area around the first base keeps its original shape.
 const d=Math.hypot(X,Z,Y-r),far=smooth(200,620,d);let home=0;
 if(far<1){const k=Math.min(1,Math.max(0,(d-12)/25));home=(broad?.4:homeWave(X,Y-(r-(r==R_MOON?1050:1200)),Z))*k+.3*(1-k);
  if(r!=R_MOON&&landWas!==true){
   // No rows of puddles around the first base, but one real lake a short walk away.
   if(home<0)home*=.16;
   const u=X-HOME_LAKE[0],v=Z-HOME_LAKE[1],w=Math.hypot(u*.8+v*.25,v*1.15-u*.1);
   if(w<150){const L=62+(noise3(X*.021+4,2,Z*.021)-.5)*62+(noise3(X*.07,9,Z*.07+5)-.5)*16-w,k=smooth(-26,2,L);if(k>0)home+=(SEA+1-smooth(-6,38,L)*8-home)*k}
   if(!landWas&&r==R_EARTH){const v=riverAt(X,Z);if(v&&v.in>-13){const bed=SEA+.7-smooth(-3.5,2.6,v.in)*(3-v.rush*1.25);if(home>bed)home+=(bed-home)*smooth(-13,-.5,v.in)}}
  }
  if(!far)return home}
 let x=X/r,q=Y/r,z=Z/r,y;if(r!=R_MOON){x=X/6000;q=(Y-r)/6000+1;z=Z/6000}
 if(r==R_MOON){
  // Smooth dark plains, rough highlands, and craters over both.
  const rough=smooth(.4,.62,noise3(x*2.4+5,q*2.4,z*2.4));y=(rough-.5)*20+(noise3(x*9,q*9+3,z*9)-.5)*(5+rough*9);
  if(!broad)y+=(noise3(x*31+7,q*31,z*31)-.5)*(2+rough*6)+(noise3(x*88,q*88+5,z*88)-.5)*(1+rough*2);
  for(const [a,b,e,w,cw] of craters){const dt=x*a+q*b+z*e;if(dt<cw)continue;
   const s=Math.acos(Math.min(1,dt))/w,D=w*150;y+=s<1?D*(s*s*1.25-1):D*.25*Math.pow(1-(s-1)*2,2)}
 }else{
  // Bending the map first keeps coasts, ridges and rivers from following straight lines.
  const wx=noise3(x*5.3+31,q*5.3,z*5.3+8)-.5,wz=noise3(x*5.3-17,q*5.3+44,z*5.3)-.5,bx=x+wx*.13,bq=q+(wx-wz)*.08,bz=z+wz*.13;
  let cont=(noise3(x*2.1+9,q*2.1+4,z*2.1)*.6+noise3(bx*4.6,bq*4.6+7,bz*4.6+2)*.27+noise3(bx*10+3,bq*10,bz*10)*.13-.46)*150,wide=r>9000?smooth(1500,7000,d):0;
  // Real continents and oceans, away from the first base.
  if(wide>0)cont+=wide*((noise3(X/r*2.3+9.4,Y/r*2.3+4.2,Z/r*2.3+1.7)*.62+noise3(X/r*5.7+3.1,Y/r*5.7+8.8,Z/r*5.7)*.38-.48)*330-cont*.62);
  const inland=smooth(1,16,cont),belt=smooth(.5,.7,noise3(bx*3.7+70,bq*3.7,bz*3.7+12))*smooth(4,20,cont),wild=smooth(.35,.7,noise3(bx*7.5+12,bq*7.5+90,bz*7.5));
  y=cont<0?Math.max(cont*.9,-46+cont*.1):Math.min(cont,8+cont*.16);
  // Rolling hills: gentle on the plains, bigger in wild regions.
  y+=inland*(noise3(bx*24+5,bq*24,bz*24+61)-.42)*(4+wild*22);
  if(!broad)y+=(.25+.75*inland)*((noise3(bx*63,bq*63+18,bz*63)-.5)*(2.5+wild*7)+(noise3(x*170+4,q*170,z*170+9)-.5)*(.9+wild*1.7));
  if(landWas!==true&&cont>-4){
   // Few puddles: low ground inland stays just above the water, unless it belongs to a real lake.
   const dry=smooth(-3,5,cont);if(y<1.5)y+=(1.5-(1.5-y)*.12-y)*dry;
   // Lakes: broad basins of very different sizes, with bays, headlands and a few islands. Some regions have many, some none.
   const u1=noise3(bx*21+5,bq*21,bz*21+9)-.5,u2=noise3(bx*21-7,bq*21+33,bz*21)-.5,u3=noise3(bx*52,bq*52+4,bz*52+71)-.5,lx=bx+u1*.05+u3*.016,lz=bz+u2*.05-u3*.016,rx=lx*.8+lz*.6,rz=lz*.8-lx*.6,rq=bq*.9+rx*.3,big=noise3(rx*4.3+61,rq*4.3+19,rz*4.3+3)*.74+noise3(lz*9.7+3,bq*9.7+50,lx*9.7+81)*.26,mid=noise3(rz*11+14,rq*11+77,rx*11+31),wetland=smooth(.42,.62,noise3(x*2.7+88,q*2.7+6,z*2.7+41));
   const shore=(noise3(bx*31+9,bq*31+2,bz*31)-.5)*.045+(noise3(bx*83,bq*83+44,bz*83+8)-.5)*.016,L=Math.max(big-.655,(mid-.79+wetland*.09)*.8)+shore;
   const k=smooth(-.07,.006,L)*dry*(1-smooth(.15,.6,belt));
   if(k>0){const isle=smooth(.71,.79,noise3(bx*27+50,bq*27+13,bz*27+71))*smooth(.02,.06,L),bed=SEA+1.2-smooth(-.02,.045,L)*4-smooth(.02,.17,L)*15+isle*20;if(y>bed||isle>0)y+=(bed-y)*k}
  }
  if(belt>0){
   const a=ridge(noise3(bx*11,bq*11+11,bz*11)),b=ridge(noise3(bx*24+3,bq*24,bz*24+40)),c=ridge(noise3(bx*52,bq*52,bz*52+5)),e=broad?.5:noise3(bx*115,bq*115+3,bz*115);
   y+=belt*(a*46+(.3+a*.7)*(b*b*42+b*c*16+(e-.5)*8)-16)
  }
  // High mountains: a few big ranges with peaks above the clouds, never close to the first base.
  const high=!landWas&&cont>8?smooth(.55,.68,noise3(x*2.6+140,q*2.6+17,z*2.6+52))*smooth(8,24,cont)*smooth(1300,2500,d):0;
  if(high>0){
   const a=ridge(noise3(bx*6.5+81,bq*6.5+23,bz*6.5)),b=ridge(noise3(bx*15+37,bq*15,bz*15+66)),c=ridge(noise3(bx*36+9,bq*36+58,bz*36)),e=broad?.5:noise3(bx*96+4,bq*96,bz*96+21);
   y+=high*(12+a*a*150+a*b*b*95+(.2+a*.8)*(c*c*30+(e-.5)*14))
  }
  // Rivers wander through the lowlands inside wide valleys, and end in the sea.
  if(cont>-6){const v=Math.abs(2*noise3(bx*8.2+27,bq*8.2+5,bz*8.2+33)-1),k=(1-smooth(.018,.17,v))*smooth(-6,2,cont);if(k>0){const bed=SEA-1.6+smooth(.02,.17,v)*5+smooth(14,48,cont)*2.4+belt*24+high*90;if(y>bed)y+=(bed-y)*k*k*(3-2*k)}}
 }
 return home*(1-far)+y*far
}
// Weather decides what grows: [wetness, cold]. The far side of the planet is icy.
const climate=[0,0];
function climateAt(X,Y,Z){
 climate[0]=noise3(X/R_EARTH*7+20,Y/R_EARTH*7,Z/R_EARTH*7);climate[1]=noise3(X/R_EARTH*3.1+50,Y/R_EARTH*3.1+9,Z/R_EARTH*3.1)*.5+smooth(.35,.9,-Y/R_EARTH)*.8;return climate
}
// How much forest there is at a place, 0 to 1: large woods with real edges, broken by clearings, thinning out below the bare mountain tops.
function forestAt(h,X,Y,Z,wet,cold){
 if(h< -.9||h>44)return 0;const near=surfCell>14?Math.max(0,1-(surfCell-14)/36):1,wide=surfCell>60?.05*Math.min(1,(surfCell-60)/60):0,s=noise3(X*.0042+3,Y*.0042,Z*.0042)*.62+(near?.5+(noise3(X*.017+7,Y*.017,Z*.017+2)-.5)*near:.5)*.23+wet*.35;
 return smooth(.57-wide,.67+wide,s)*(1-smooth(26,44,h))*(1-smooth(.95,1.15,cold))
}
// Colour of the surface, shared by the ground patch, distant terrain, and the map.
const surfC=new T.Color(),PAL=Object.fromEntries(Object.entries({sand:0xc2ab74,wet:0x8d7c55,grass:0x447a30,dry:0x7d833c,forest:0x285a26,rock:0x74706a,rock2:0x5b5650,snow:0xf0f4fa,shallow:0x2a7f8e,sea:0x154c75,deep:0x0a2648,moonRock:0x6d6d73,dune:0xcbb27c,steppe:0x9a8f4d,moss:0x51682f,needles:0x3b4a24,veinH:ORE.hematite,veinM:ORE.malachite,veinE:ORE.helium}).map(([k,v])=>[k,new T.Color(v).convertSRGBToLinear()]));
// surfCell: how far apart the coloured points are. Thin beaches fade out when they are too far apart to draw a clean line.
let surfCell=0;
function surfaceColor(h,X,Y,Z,r,veins=0){
 // Seen from far away, spots smaller than the distance between two points would only turn into grain, so they fade out.
 const away=surfCell>20?Math.min(1,(surfCell-20)/50):0,fine=surfCell>1.2?Math.max(0,1-(surfCell-1.2)/3):1,mid=surfCell>12?Math.max(0,1-(surfCell-12)/28):1,c=surfC,n=mid?.5+(noise3(X*.02+50,Y*.02+50,Z*.02+50)-.5)*mid:.5,g=fine?.5+(noise3(X*.21,Y*.21,Z*.21)-.5)*fine:.5;
 const added=LAND[r];
 if(added&&added.gas){
  // Bands of cloud that wind around each other, and one storm that never ends.
  const a=X/r,b=Y/r,e=Z/r,bend=noise3(a*3+5,b*8,e*3)*1.5+noise3(a*9,b*26+3,e*9)*.5,s=.5+.5*Math.sin(b*25+bend*2.6),t=.5+.5*Math.sin(b*11+bend*1.3+2),f=noise3(a*22,b*110,e*22);
  const p=a*.78-e*.47,u=Math.acos(Math.max(-1,Math.min(1,(a*.78+b*-.36+e*.51)))),swirl=u<.5?.5+.5*Math.sin(u*46+Math.atan2(b+.36,p)*2):0,eye=smooth(.3,.2,u);
  for(const [q,i] of [['r',0],['g',1],['b',2]]){let v=added.low[i]+(added.high[i]-added.low[i])*s;v+=(added.mid[i]-v)*t*.55;v+=(added.mid[i]*(.6+swirl*.9)-v)*eye*.85;c[q]=v*(.78+f*.44)}return c}
 if(added){const k=smooth(-14,26,h/added.size+(n-.5)*26),l=(.8+g*.4)*(.85+n*.3);c.r=(added.low[0]+(added.high[0]-added.low[0])*k)*l;c.g=(added.low[1]+(added.high[1]-added.low[1])*k)*l;c.b=(added.low[2]+(added.high[2]-added.low[2])*k)*l}
 else if(r==R_MOON){const m=noise3(X/r*2.4+5,Y/r*2.4,Z/r*2.4);c.setScalar(Math.max(.05,.13+smooth(.38,.62,m)*.16+h*.0035+(n-.5)*.05+(g-.5)*.03));c.b*=1.04}
 else if(h<SEA){c.copy(PAL.shallow).lerp(PAL.sea,smooth(0,4,SEA-h)).lerp(PAL.deep,smooth(4,30,SEA-h));return c}
 else{
  const [wet,cold]=climateAt(X,Y,Z),damp=wet+.6*(1-smooth(500,1200,Math.hypot(X,Z,Y-r))),dry=smooth(.36+.1*(n-.5),.2,damp),woods=forestAt(h,X,Y,Z,wet,cold);
  c.copy(PAL.grass).lerp(PAL.dry,smooth(.62,.4,damp+(n-.5)*.35)*.8).lerp(PAL.moss,smooth(.45,.7,cold+(n-.5)*.2)*.7).lerp(PAL.steppe,smooth(.46,.34,damp+(n-.5)*.14)*.85).lerp(PAL.dune,dry);
  c.lerp(cold>.42?PAL.needles:PAL.forest,woods*.8);
  c.multiplyScalar(.82+g*.36);
  c.lerp(n>.5?PAL.rock:PAL.rock2,smooth(34-away*8,52+away*40,h+(n-.5)*14)).lerp(PAL.snow,smooth(88+away*24,124+away*116,h+(n-.5)*34+cold*48)*(1-away*.22));
  c.lerp(PAL.snow,smooth(.80,.88,-Y/r+(n-.5)*.06));
  const thin=surfCell>7?Math.max(.12,7/surfCell):1;c.lerp(PAL.sand,(1-smooth(-1.5,-.9+Math.min(1.6,surfCell*.03),h+(g-.5)*.5))*thin).lerp(PAL.wet,(1-smooth(SEA,-1.75,h))*thin*thin)
 }
 if(veins){const v=veinAt(X,Y,Z,r);if(v!='stone')c.lerp(PAL[v=='hematite'?'veinH':v=='malachite'?'veinM':'veinE'],veins*(.16+smooth(.35,.75,g)*.4))}
 return c
}
// Nothing grows on steep ground: up is how much the surface faces the sky.
const bareRock=up=>smooth(.93,.80,up);
// Old saves used 1200 m and 1050 m planets. Carry every base over to the larger ones.
if(!S.worldV){
 for(const [body,oldR,newR,m] of [['Earth',1200,6000,0],['Moon',1050,R_MOON,1]]){
  const fq=new T.Quaternion().fromArray(S.frames?.[body]||[0,0,0,1]),fu=new V(0,1,0).applyQuaternion(fq),seeds=[],dr=newR-oldR;
  const oldH=p=>{const u=p.clone().normalize().multiplyScalar(oldR),k=Math.min(1,Math.max(0,(Math.hypot(u.x,u.z,u.y-oldR)-12)/25));return homeWave(u.x,u.y,u.z)*k+.3*(1-k)};
  const shift=p=>{if(p.distanceTo(fu.clone().multiplyScalar(oldR))<190)return fu;let s=seeds.find(s=>s.p.distanceTo(p)<170);if(!s)seeds.push(s={p:p.clone(),u:p.clone().normalize()});return s.u};
  const L=(S.placed||[]).filter(e=>!!e[5]==!!m).map(e=>({e,p:e[8]?new V().fromArray(e[8]):new V(e[1],e[2]+oldR,e[3]).applyQuaternion(fq),
   q:e[9]?new T.Quaternion().fromArray(e[9]):fq.clone().multiply(new T.Quaternion().setFromAxisAngle(new V(0,1,0),e[4]||0))}));
  const done=new Set();
  for(const a of L){if(done.has(a))continue;const group=[a];done.add(a);
   for(let i=0;i<group.length;i++)for(const b of L)if(!done.has(b)&&b.p.distanceTo(group[i].p)<2.3){done.add(b);group.push(b)}
   const u=shift(a.p),low=group.reduce((x,y)=>y.p.length()<x.p.length()?y:x);
   const gap=low.p.length()-oldR-oldH(low.p),np=low.p.clone().addScaledVector(u,dr),nd=np.clone().normalize().multiplyScalar(newR);
   const fix=dr+newR+terrainHeightXYZ(nd.x,nd.y,nd.z,newR)+gap-np.length();
   for(const b of group){b.p.addScaledVector(u,fix);b.e[8]=b.p.toArray();b.e[9]=b.q.toArray()}
  }
  const st=S.digGlobe?.[body];if(st)for(const s of st){const p=new V(s[0],s[1],s[2]);p.addScaledVector(shift(p),dr).setLength(newR);s[0]=p.x;s[1]=p.y;s[2]=p.z}
 }
 if(S.flight&&S.inv)S.inv[S.flight.propellant||'fuel']=(S.inv[S.flight.propellant||'fuel']||0)+(S.flight.fuel||0);
 S.flight=null;S.debris=[];delete S.visited;S.vehicles=[];S.worldV=1;S.landV=4
}
// Versions 1.4, 1.5 and 1.10 changed the land. Everything that stood on the old ground is moved up or down with it, and away from new water.
if(!(S.landV>=4)){
 const from=S.landV===2?true:S.landV===3?9:0,before=(X,Y,Z,r)=>{if(!from)return oldLandHeight(X,Y,Z,r);landWas=from;const h=terrainHeightXYZ(X,Y,Z,r);landWas=false;return h};
 for(const [body,r,m] of [['Earth',6000,0],['Moon',R_MOON,1]]){
  const low=m?-1e9:SEA,was=u=>Math.max(low,before(u.x*r,u.y*r,u.z*r,r)),now=u=>Math.max(low,terrainHeightXYZ(u.x*r,u.y*r,u.z*r,r)),wet=u=>!m&&terrainHeightXYZ(u.x*r,u.y*r,u.z*r,r)<SEA+.3;
  const fq=new T.Quaternion().fromArray(S.frames?.[body]||[0,0,0,1]),sites=[],site=p=>{
   const u=p.clone().normalize();let s=sites.find(s=>s.u.angleTo(u)*r<170);if(s)return s;sites.push(s={u,turn:null});
   if(wet(u)&&before(u.x*r,u.y*r,u.z*r,r)>=SEA){const side=new V(1,0,0).cross(u).normalize();
    find:for(let d=15;d<2600;d+=d<900?15:40)for(let a=0;a<12;a++){const v=u.clone().applyAxisAngle(side.clone().applyAxisAngle(u,a*Math.PI/6),d/r);if(!wet(v)&&[0,1,2,3].every(k=>!wet(v.clone().applyAxisAngle(side.clone().applyAxisAngle(v,k*Math.PI/2),12/r)))){s.turn=new T.Quaternion().setFromUnitVectors(u,v);break find}}}
   return s};
  const L=(S.placed||[]).filter(e=>!!e[5]==!!m).map(e=>({e,p:e[8]?new V().fromArray(e[8]):new V(e[1],e[2]+r,e[3]).applyQuaternion(fq),q:e[9]?new T.Quaternion().fromArray(e[9]):fq.clone().multiply(new T.Quaternion().setFromAxisAngle(new V(0,1,0),e[4]||0))}));
  // Parts that touch move together, so towers and rockets stay whole.
  const cells=new Map(),cell=p=>[Math.floor(p.x/2.4),Math.floor(p.y/2.4),Math.floor(p.z/2.4)];for(const a of L){const k=cell(a.p).join();cells.has(k)?cells.get(k).push(a):cells.set(k,[a])}
  for(const first of L){if(first.done)continue;first.done=true;const group=[first];
   for(let i=0;i<group.length;i++){const [x,y,z]=cell(group[i].p);for(let dx=-1;dx<2;dx++)for(let dy=-1;dy<2;dy++)for(let dz=-1;dz<2;dz++)for(const b of cells.get([x+dx,y+dy,z+dz].join())||[])if(!b.done&&b.p.distanceTo(group[i].p)<2.3){b.done=true;group.push(b)}}
   const turn=site(first.p).turn,ground=[];for(const a of group){const u=a.p.clone().normalize(),h=was(u);if(a.p.length()-r-h<.8)ground.push([u,h])}
   if(!ground.length){const a=group.reduce((x,y)=>y.p.length()<x.p.length()?y:x),u=a.p.clone().normalize();ground.push([u,was(u)])}
   const lift=ground.map(([u,h])=>now(turn?u.clone().applyQuaternion(turn):u)-h).sort((a,b)=>a-b),by=lift[Math.floor((lift.length-1)*.7)];if(!turn&&Math.abs(by)<.02)continue;
   const up=first.p.clone().normalize();if(turn)up.applyQuaternion(turn);
   for(const a of group){if(turn){a.p.applyQuaternion(turn);a.q.premultiply(turn)}a.p.addScaledVector(up,by);a.e[8]=a.p.toArray();a.e[9]=a.q.toArray()}
  }
  for(const d of S.vehicles||[]){if(d.body!=body||d.phase=='Flight'||!d.rel)continue;const p=new V().fromArray(d.rel),u=p.clone().normalize(),h=was(u),turn=site(p).turn;
   if(turn){p.applyQuaternion(turn);u.applyQuaternion(turn);d.q=new T.Quaternion().fromArray(d.q).premultiply(turn).toArray()}
   p.addScaledVector(u,now(u)-h);d.rel=p.toArray();if(!m)d.floating=terrainHeightXYZ(u.x*r,u.y*r,u.z*r,r)<SEA-.4}
  const st=S.digGlobe?.[body];if(st)for(const s of st){const p=new V(s[0],s[1],s[2]),t=sites.find(s=>s.turn&&s.u.angleTo(p)*r<170);if(t){p.applyQuaternion(t.turn);s[0]=p.x;s[1]=p.y;s[2]=p.z}}
  if(S.frames?.[body]){const u=new V(0,1,0).applyQuaternion(fq),t=sites.find(s=>s.turn&&s.u.angleTo(u)*r<170);if(t)S.frames[body]=fq.clone().premultiply(t.turn).toArray()}
 }
 S.landV=4
}
// Version 1.10 made Earth eleven times wider. Everything on it moves straight out to the new ground, and ships go to a round orbit.
if(S.landV!==5){
 const O=6000,up=R_EARTH-O,home=new V(0,1,0).applyQuaternion(new T.Quaternion().fromArray(S.frames?.Earth||[0,0,0,1])),sites=[];
 const site=p=>{const u=p.clone().normalize();if(u.angleTo(home)*O<400)return home;let s=sites.find(s=>s.angleTo(u)*O<60);if(!s)sites.push(s=u);return s},lift=new Map();
 const move=a=>{const p=new V().fromArray(a),u=site(p);if(!lift.has(u))lift.set(u,up+Math.max(SEA,terrainHeightXYZ(u.x*R_EARTH,u.y*R_EARTH,u.z*R_EARTH,R_EARTH))-Math.max(SEA,terrainHeightXYZ(u.x*O,u.y*O,u.z*O,O)));const far=u===home?p.clone().addScaledVector(u,-p.dot(u)).lengthSq()/2*(1/O-1/R_EARTH):0;return p.addScaledVector(u,lift.get(u)+far).toArray()};
 for(const e of S.placed||[])if(!e[5]&&Array.isArray(e[8]))e[8]=move(e[8]);
 for(const s of S.digGlobe?.Earth||[]){const u=site(new V(s[0],s[1],s[2])),p=new V(s[0],s[1],s[2]).addScaledVector(u,up).setLength(R_EARTH);s[0]=p.x;s[1]=p.y;s[2]=p.z}
 let n=0;for(const d of S.vehicles||[])try{if(d.phase!='Flight'){if(d.body=='Earth'&&d.rel)d.rel=move(d.rel);continue}
  const a=n++*.05+.4,R=R_EARTH+1100+n*25,v=Math.sqrt(WORLDS[0].mu/R);d.p=[Math.cos(a)*R,Math.sin(a)*R,0];d.v=[-Math.sin(a)*v,Math.cos(a)*v,0];d.node=d.trip=null;d.auto=null}catch(e){}
 S.cut={};S.burns=[];S.shards=[];S.gravE=WORLDS[0].g;S.sky=null;S.grown=true;S.landV=5
}
// The surface is rendered in a moving tangent frame on a spherical planet.
let surfaceR=WORLDS[here].r;
let frame=new T.Quaternion().fromArray(S.frames?.[WORLDS[here].name]||[0,0,0,1]);
const globeKey=()=>WORLDS[here].name,rockHere=()=>here?WORLDS[here].rock||PAL.moonRock:PAL.rock2,dugKey=()=>here>1?'dug '+globeKey():here?'dugM':'dug';
function globalAt(x,y,z){return new V(x,y+surfaceR,z).applyQuaternion(frame)}
function localAt(v){const p=v.clone().applyQuaternion(frame.clone().invert());p.y-=surfaceR;return p}
const sag=(x,z)=>Math.sqrt(Math.max(1,surfaceR*surfaceR-x*x-z*z))-surfaceR;
const hv=new V();
const H0=(x,z)=>{hv.set(x,Math.sqrt(Math.max(1,surfaceR*surfaceR-x*x-z*z)),z).applyQuaternion(frame);return terrainHeightXYZ(hv.x,hv.y,hv.z,surfaceR)+sag(x,z)};
const DEEPEST=30,seaAt=(x,z)=>moon||(dugAt(x,z)<-.05||overCave(x,z))&&H0(x,z)>=SEA+sag(x,z)?-1e4:SEA+sag(x,z);
// Pits stay dry, also below the level of the lakes: the water is left out wherever dry land was dug away.
const pitMask=new Uint8Array(204*201),pitTex=new T.DataTexture(pitMask,204,201,T.LuminanceFormat);pitTex.magFilter=pitTex.minFilter=T.LinearFilter;
function markPit(k,natural){pitMask[(k/201|0)*204+k%201]=D[k]<-.05&&natural>=SEA?255:0}
const tg=new T.PlaneGeometry(320,320,200,200);tg.rotateX(-Math.PI/2);
const tp=tg.attributes.position;
tg.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(tp.count*3),3));
const BEDROCK=new T.Color(0x1c1d22).convertSRGBToLinear(),DIRT=new T.Color(0x4a3b30).convertSRGBToLinear(),MDIRT=new T.Color(0x55555c).convertSRGBToLinear();
function patchColor(x,z,y,dug,c){
 hv.set(x,Math.sqrt(surfaceR*surfaceR-x*x-z*z),z).applyQuaternion(frame);const {x:X,y:Y,z:Z}=hv,h=y-sag(x,z);
 if(dug<-.05){const v=veinAt(X,Y,Z,surfaceR);c.copy(v=='stone'?(moon?MDIRT:DIRT):PAL[v=='hematite'?'veinH':v=='malachite'?'veinM':'veinE']);
  // Soil on top, then layered rock, then dark bedrock.
  if(v=='stone')c.lerp(PAL.rock2,smooth(2.5,7,-dug)*.8).multiplyScalar(.9+.16*Math.sin(dug*2.3));return c.lerp(BEDROCK,smooth(DEEPEST-2.5,DEEPEST-.6,-dug))}
 if(!moon&&h<SEA){const far=smooth(70,135,Math.hypot(x,z));if(far)c.copy(surfaceColor(h,X,Y,Z,surfaceR));const k=Math.max(.35,1-(SEA-h)*.09)*(1-far);c.r=c.r*far+PAL.wet.r*k;c.g=c.g*far+PAL.wet.g*k;c.b=c.b*far+PAL.wet.b*k;return c}
 return c.copy(surfaceColor(h,X,Y,Z,surfaceR,1-smooth(70,145,Math.hypot(x,z))))
}
const tc=new T.Color();
function tint(i){const x=tp.getX(i),z=tp.getZ(i);patchColor(x,z,tp.getY(i)-D[i],D[i],tc);tg.attributes.color.setXYZ(i,tc.r,tc.g,tc.b)}
function reshape(){tp.needsUpdate=true;tg.computeVertexNormals();tg.computeBoundingSphere();nodes.forEach(n=>{if(n.visible)n.position.y=nodeY(n)})}
// Ground within 5 m of water stays whole: a pit there would cut through the bank below the water line, and show the lake from inside.
// LAND_H is the untouched height of every spot above the level that water is measured from.
const LAND_H=new Float32Array(201*201),SHORE=5;
function nearWater(k){
 if(moon)return false;const i=k%201,j=k/201|0,n=Math.ceil((SHORE+1.4)/1.6);
 for(let b=Math.max(0,j-n);b<=Math.min(200,j+n);b++)for(let a=Math.max(0,i-n);a<=Math.min(200,i+n);a++)if(LAND_H[b*201+a]<SEA&&Math.hypot(a-i,b-j)*1.6<=SHORE+1.4)return true;return false
}
// Pits from before this rule end just above the water. The save keeps their depth, and pits with something built in them stay.
function shoreUp(){
 if(moon)return;let built=null;
 for(let k=0;k<D.length;k++){if(D[k]>-.05||LAND_H[k]+D[k]>=SEA+.1||!nearWater(k))continue;
  built||=S.placed.filter(e=>e&&(e[5]||0)==here).map(e=>e[8]?localAt(new V().fromArray(e[8])):new V(e[1],e[2],e[3])).filter(p=>p.y-sag(p.x,p.z)<SEA+.5);
  const x=-160+k%201*1.6,z=-160+(k/201|0)*1.6;if(built.some(p=>Math.hypot(p.x-x,p.z-z)<4))continue;D[k]=Math.min(0,SEA+.1-LAND_H[k])}
}
// ---- Caves. Under every spot of ground there can be one room. CL is its floor and CH its roof, measured from the untouched land above, so both are below zero.
// EDGE holds the same for drawing: next to a room the floor and the roof meet, or open into a pit.
const CL=new Float32Array(201*201),CH=new Float32Array(201*201),EDGE=new Float32Array(201*201*2).fill(1),RAMP=new Uint8Array(201*201),caveAttr=new T.BufferAttribute(EDGE,2);tg.setAttribute('cave',caveAttr);
let caveN=0,den=null,denDark=0;const isRoom=k=>CH[k]-CL[k]>.3,around=(k,fn)=>{const i=k%201,j=k/201|0;for(let b=Math.max(0,j-1);b<=Math.min(200,j+1);b++)for(let a=Math.max(0,i-1);a<=Math.min(200,i+1);a++)if(a!=i||b!=j)fn(b*201+a)};
const gridK=(x,z)=>[Math.max(0,Math.min(199.99,(x+160)/1.6)),Math.max(0,Math.min(199.99,(z+160)/1.6))];
function edgeAt(x,z){const [u,v]=gridK(x,z),i=u|0,j=v|0,a=u-i,b=v-j,k=j*201+i,at=n=>(EDGE[k*2+n]*(1-a)+EDGE[k*2+2+n]*a)*(1-b)+(EDGE[k*2+402+n]*(1-a)+EDGE[k*2+404+n]*a)*b;return [at(0),at(1)]}
const overCave=(x,z)=>{if(!caveN)return false;const e=edgeAt(x,z);return e[1]-e[0]>.05};
// The room you are in when your feet are at this height, or null on top of the ground. roof is null where the room is open to the sky.
function caveAt(x,z,feet){if(!caveN)return null;const [lo,hi]=edgeAt(x,z);if(hi-lo<.3)return null;const base=H0(x,z),s=dugAt(x,z);if(s<=lo+.02||feet-base>=hi)return null;return {floor:base+lo,roof:s>hi?base+hi:null}}
// Walking in a cave: rock stops you, and so does a roof that is too low. Out of a cave everything works as on any ground.
function caveGo(x,z,feet){
 if(!caveN)return true;const a=caveAt(pos.x,pos.z,feet),b=caveAt(x,z,feet);if(!a&&!b)return true;if(!b)return a.roof==null||surfaceY(x,z)<feet+1.1;
 if(b.floor>feet+1.1)return false;if(b.roof==null)return true;const room=b.roof-Math.max(b.floor,feet);return room>(crouching?1.2:1.9)||!!a&&a.roof!=null&&room>=a.roof-feet
}
// Natural caves belong to the planet, like its rocks: a ramp down, a winding tunnel, and wider halls with ore in them.
const caveSeeds=new Map(),CAVE_CELL=270;
function caveOf(w,d,key,rn){
 const r=WORLDS[w].r,h=d=>terrainHeightXYZ(d.x*r,d.y*r,d.z*r,r),X=new V().crossVectors(d,Math.abs(d.z)<.7?new V(0,0,1):new V(1,0,0)).normalize(),Z=new V().crossVectors(X,d).normalize(),at=(u,v)=>d.clone().multiplyScalar(r).addScaledVector(X,u).addScaledVector(Z,v).normalize();
 const h0=h(d),dry=q=>w||h(q)>SEA+3;if(!w&&(h0<SEA+4||h0>70))return null;
 for(let turn=0;turn<5;turn++){
  let a=rn(1)*6.2831853+turn*1.26,x=Math.cos(a)*11,z=Math.sin(a)*11,deep=-5.4;if(!dry(at(x,z))||Math.abs(h(at(x,z))-h0)>4)continue;
  const c={key,d,h:h0,ramp:[0,0,x,z,deep,2.4],segs:[],halls:[],ore:[]},n=4+(rn(2)*4|0);let ok=true;
  const run=(len,down,wide)=>{const x1=x+Math.cos(a)*len,z1=z+Math.sin(a)*len,d1=Math.max(-23,deep-down);if(!dry(at((x+x1)/2,(z+z1)/2))||!dry(at(x1,z1)))return ok=false;c.segs.push([x,z,x1,z1,deep,d1,wide]);x=x1;z=z1;deep=d1;return true};
  const hall=i=>{const R=4+rn(i)*3;c.halls.push([x,z,deep,R,3.6+rn(i+1)*2.6]);const q=rn(i+2),kinds=w?['iron','helium','gold','platinum']:['iron','copper','gold','platinum'],type=kinds[q<.36?0:q<.7?1:q<.9||deep>-14?2:3];for(let m=0;m<2+(rn(i+3)*2|0);m++)c.ore.push([x+Math.cos(m*2.4+q*9)*R*.5,z+Math.sin(m*2.4+q*9)*R*.5,type])};
  let bend=0;for(let i=0;i<n&&ok;i++){const t=(rn(20+i)-.5)*1.7,to=Math.max(-1.3,Math.min(1.3,bend+t));a+=to-bend;bend=to;if(!run(8+rn(40+i)*7,.8+rn(60+i)*2.6,2+rn(80+i)*.8))break;
   if(i==n-1||i>0&&rn(100+i)<.4)hall(120+i*5);if(i>0&&i<n-1&&rn(160+i)<.3){const keep=[x,z,deep,a];a+=rn(180+i)<.5?1.4:-1.4;if(run(11+rn(200+i)*6,1.5,2.1))hall(220+i*5);[x,z,deep,a]=keep;ok=true}}
  if(c.segs.length<2)continue;c.X=X;c.Z=Z;c.at=(u,v)=>d.clone().multiplyScalar(r).addScaledVector(X,u).addScaledVector(Z,v);return c}
 return null
}
function cavesNear(p,w){
 const r=WORLDS[w].r,out=[],S0=S.caveSkip||{};if(WORLDS[w].gas)return out;const get=(key,make)=>{if(!caveSeeds.has(key)){if(caveSeeds.size>400)caveSeeds.clear();caveSeeds.set(key,make())}const c=caveSeeds.get(key);if(c&&!S0[key])out.push(c)};
 const I=Math.floor(p.x/CAVE_CELL),J=Math.floor(p.y/CAVE_CELL),K=Math.floor(p.z/CAVE_CELL);
 for(let i=I-1;i<=I+1;i++)for(let j=J-1;j<=J+1;j++)for(let k=K-1;k<=K+1;k++){const rn=n=>hash3(i*7+w*131,j*5+k*1013,n+900);if(rn(0)>.5)continue;
  get(w+'_'+i+'_'+j+'_'+k,()=>{const q=new V(i+rn(5),j+rn(6),k+rn(7)).multiplyScalar(CAVE_CELL),l=q.length();if(Math.abs(l-r)>CAVE_CELL/2)return null;q.multiplyScalar(1/l);return !w&&Math.hypot(q.x*r,q.z*r,(q.y-1)*r)<190?null:caveOf(w,q,w+'_'+i+'_'+j+'_'+k,rn)})}
 // One cave is always a short walk from where a new game starts.
 if(!w&&Math.hypot(p.x,p.z,p.y-r)<400)get('home',()=>{for(let t=0;t<60;t++){const a=hash3(t,3,77)*6.2831853,far=92+t*.8,c=caveOf(0,new V(Math.cos(a)*far,r,Math.sin(a)*far).normalize(),'home',n=>hash3(t+5,11,n+500));if(c)return c}return null});
 return out
}
let localCaves=[];
function loadCaves(){
 CL.fill(0);CH.fill(0);RAMP.fill(0);localCaves=[];
 // Caves that would open under something you built before there were caves stay closed.
 if(!S.caveSkip){S.caveSkip={};const shut={};for(const e of S.placed||[]){const w=e?.[5]||0;if(!e||!WORLDS[w])continue;const p=placedP(e);for(const c of cavesNear(p,w))if(c.at(c.ramp[2]/2,c.ramp[3]/2).setLength(1).multiplyScalar(p.length()).distanceTo(p)<24)shut[c.key]=1}S.caveSkip=shut}
 for(const c of cavesNear(globalAt(0,0,0),here)){
  const o=localAt(c.d.clone().multiplyScalar(surfaceR));if(Math.hypot(o.x,o.z)>290||o.y<-60)continue;
  const L=(u,v)=>{const p=localAt(c.at(u,v).setLength(surfaceR));return [p.x,p.z]},each=(x0,z0,x1,z1,R,fn)=>{for(let j=Math.max(0,Math.ceil((Math.min(z0,z1)-R+160)/1.6));j<=Math.min(200,Math.floor((Math.max(z0,z1)+R+160)/1.6));j++)for(let i=Math.max(0,Math.ceil((Math.min(x0,x1)-R+160)/1.6));i<=Math.min(200,Math.floor((Math.max(x0,x1)+R+160)/1.6));i++){
   const k=j*201+i,x=-160+i*1.6,z=-160+j*1.6,l=(x1-x0)**2+(z1-z0)**2,t=l?Math.max(0,Math.min(1,((x-x0)*(x1-x0)+(z-z0)*(z1-z0))/l)):0,q=Math.hypot(x-x0-(x1-x0)*t,z-z0-(z1-z0)*t)/R;if(q<1&&(moon||LAND_H[k]>=SEA+.1)&&!nearWater(k))fn(k,t,q)}};
  let used=false;{const [a,b,u,v,deep,R]=c.ramp,[x0,z0]=L(a,b),[x1,z1]=L(u,v);each(x0,z0,x1,z1,R+1.2,(k,t,q)=>{const y=deep*t*(1-smooth(.62,1,q));if(y<-.05){D[k]=Math.min(D[k],y);RAMP[k]=1;used=true}})}
  const room=(k,lo,hi)=>{hi=Math.min(hi,-1.2);if(D[k]<=hi){if(D[k]>lo)D[k]=lo;return}if(isRoom(k)){CL[k]=Math.min(CL[k],lo);CH[k]=Math.max(CH[k],hi)}else{CL[k]=lo;CH[k]=hi}};
  for(const [a,b,u,v,d0,d1,R] of c.segs){const [x0,z0]=L(a,b),[x1,z1]=L(u,v),lx=u-a,lz=v-b,len=Math.hypot(lx,lz);each(x0,z0,x1,z1,R*1.25,(k,t,q)=>{const w=q*1.25/(.92+.33*noise3((a+lx*t)*.35+40,(b+lz*t)*.35+40,7));if(w>1)return;const lo=d0+(d1-d0)*t+w*w*.25;room(k,lo,d0+(d1-d0)*t+2.9-w*w*.55);used=true})}
  for(const [a,b,deep,R,tall] of c.halls){const [x,z]=L(a,b);each(x,z,x,z,R,(k,t,q)=>room(k,deep+q*q*.35,deep+tall-q*q*(tall-2.3)))}
  if(used)localCaves.push(c)
 }
 // What you have dug yourself comes last. A floor and a roof at 0 mean that the spot was opened to the sky.
 const mine=S.caves?.[globeKey()];if(mine){const got=new Set();for(const [x,y,z,lo,hi] of mine){const p=localAt(new V(x,y,z));if(p.y<-100||Math.abs(p.x)>159||Math.abs(p.z)>159)continue;const k=Math.round((p.z+160)/1.6)*201+Math.round((p.x+160)/1.6);CL[k]=lo;CH[k]=hi;got.add(k)}
  // The grid moves as you walk, and a spot can fall between two others. Fill such gaps.
  joinRooms([...got].filter(isRoom),got)}
 for(let k=0;k<40401;k++)if(isRoom(k)&&D[k]<CH[k]+.4){D[k]=Math.min(D[k],CL[k]);CL[k]=CH[k]=0}
}
// A spot with rooms on three sides or more joins them. This also closes gaps that open when the grid moves.
function joinRooms(from,skip,note){
 let todo=[...from];for(let turn=0;turn<3&&todo.length;turn++){const next=[];for(const k0 of todo)around(k0,k=>{if(isRoom(k)||skip?.has(k)||D[k]<-.3||!moon&&LAND_H[k]<SEA+.1||nearWater(k))return;let n=0,lo=0,hi=0;for(const q of [k-1,k+1,k-201,k+201])if(q>=0&&q<40401&&isRoom(q)){n++;lo+=CL[q];hi+=CH[q]}if(n>2&&hi/n<D[k]-.8){CL[k]=lo/n;CH[k]=hi/n;next.push(k);note&&noteCave(k)}});todo=next}
}
const caveMesh=(()=>{
 const m=new T.ShaderMaterial({side:T.DoubleSide,fog:false,extensions:{derivatives:true},uniforms:{map:{value:null},day:{value:1},lamp:{value:1}},vertexShader:`
attribute vec3 tone;attribute vec4 cut;varying vec3 vT,vP;varying vec4 vC;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){vT=tone;vC=cut;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 #include <logdepthbuf_vertex>
}`,fragmentShader:`
varying vec3 vT,vP;varying vec4 vC;uniform sampler2D map;uniform float day,lamp;
#include <common>
#include <logdepthbuf_pars_fragment>
void main(){
 if(vC.x>=vC.y-.004)discard;
 #include <logdepthbuf_fragment>
 vec3 n=cross(dFdx(vP),dFdy(vP)),v=cameraPosition-vP;float d=max(length(v),.01),nl=length(n);v/=d;n=nl>1e-12?n/nl:v;if(dot(n,v)<0.)n=-n;vec3 a=abs(n);a/=a.x+a.y+a.z;
 float t=texture2D(map,vP.yz*.19).r*a.x+texture2D(map,vP.xz*.19).r*a.y+texture2D(map,vP.xy*.19).r*a.z,u=texture2D(map,vP.yz*.043).r*a.x+texture2D(map,vP.xz*.043).r*a.y+texture2D(map,vP.xy*.043).r*a.z;
 float b=.8+.28*sin(vP.y*2.6+u*9.),sky=vC.z*vC.z*day*(.45+.55*max(0.,n.y)),torch=lamp*(.25+.75*max(0.,dot(n,v)))*smoothstep(30.,2.,d)/(1.+d*d*.018);
 gl_FragColor=vec4(vT*(.35+.8*t)*(.55+.6*u)*b*(sky*1.15+torch*1.35+.012)*(1.+vC.w*(.6+.5*t)),1.);
 #include <tonemapping_fragment>
 #include <encodings_fragment>
}`}),o=new T.Mesh(new T.BufferGeometry(),m);o.frustumCulled=false;o.visible=false;sc.add(o);return o})();
// Ore in cave walls. It depends on the depth too, so a tunnel can follow it.
function caveVein(x,z,y){const g=globalAt(x,0,z),a=g.x*.13,b=(g.y-surfaceR)*.13+y*.16,c=g.z*.13;if(noise3(a+31,b+7,c)>.77)return moon?'platinumore':'hematite';if(noise3(a,b+57,c+13)>.78)return moon?'helium':'malachite';return y<-7&&noise3(a+91,b,c+45)>.84?'goldore':'stone'}
const CAVE_TONE={hematite:new T.Color(ORE.hematite),malachite:new T.Color(ORE.malachite),helium:new T.Color(ORE.helium),goldore:new T.Color(0xd9a520),platinumore:new T.Color(0xc4cedb)};for(const k in CAVE_TONE)CAVE_TONE[k].convertSRGBToLinear();
function caveEdges(){
 EDGE.fill(1);const rooms=[],touch=new Set(),light=new Map();for(let k=0;k<40401;k++)if(isRoom(k)){rooms.push(k);EDGE[k*2]=CL[k];EDGE[k*2+1]=CH[k]}caveN=rooms.length;
 for(const k of rooms)around(k,q=>{if(!isRoom(q))touch.add(q)});let line=[];
 for(const k of touch){let n=0,mid=0,hi=-99;around(k,q=>{if(isRoom(q)){n++;mid+=(CL[q]+CH[q])/2;hi=Math.max(hi,CH[q])}});mid/=n;const open=D[k]<mid;EDGE[k*2]=open?D[k]:mid;EDGE[k*2+1]=open?Math.max(hi,D[k]+.1):mid;if(open){light.set(k,0);line.push(k)}}
 // Daylight fades with the distance to the nearest opening.
 while(line.length){const next=[];for(const k of line)around(k,q=>{if(isRoom(q)&&!light.has(q)){light.set(q,light.get(k)+1.6);next.push(q)}});line=next}
 for(const k of [...rooms,...touch])if(moon||LAND_H[k]>=SEA)pitMask[(k/201|0)*204+k%201]=255;
 const P=[],C=[],Q=[],cells=new Set(),glow=k=>{let l=light.get(k);if(l==null){l=99;around(k,q=>{l=Math.min(l,(light.get(q)??99)+1.6)})}return Math.exp(-l/6.5)},base=new Map(),tone=new Map();
 for(const k of [...rooms,...[...touch].filter(k=>EDGE[k*2+1]-EDGE[k*2]>.02)]){const i=k%201,j=k/201|0;for(const b of [j-1,j])for(const a of [i-1,i])if(a>=0&&b>=0&&a<200&&b<200)cells.add(b*201+a)}
 const yOf=k=>{let y=base.get(k);if(y==null)base.set(k,y=H0(-160+k%201*1.6,-160+(k/201|0)*1.6));return y},rock=rockHere(),put=(k,roof)=>{const x=-160+k%201*1.6,z=-160+(k/201|0)*1.6,off=EDGE[k*2+roof],id=k*2+roof;P.push(x,yOf(k)+off,z);
  let t=tone.get(id);if(!t){const v=caveVein(x,z,off);t=v=='stone'?[rock.r*1.15,rock.g*1.1,rock.b*1.05,0]:[CAVE_TONE[v].r*1.1+.02,CAVE_TONE[v].g*1.1+.02,CAVE_TONE[v].b*1.1+.02,.55];if(off<-DEEPEST+2){const q=smooth(-DEEPEST+2,-DEEPEST+.4,off);for(let i=0;i<3;i++)t[i]*=1-.75*q}tone.set(id,t)}
  C.push(t[0],t[1],t[2]);Q.push(off,D[k],glow(k),t[3])};
 for(const q of cells)for(const roof of [0,1])for(const k of [q,q+201,q+1,q+201,q+202,q+1])put(k,roof);
 const g=caveMesh.geometry;g.dispose();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('tone',new T.Float32BufferAttribute(C,3));g.setAttribute('cut',new T.Float32BufferAttribute(Q,4));g.computeBoundingSphere();g.computeBoundingBox();caveMesh.visible=cells.size>0;caveMesh.userData.light=light;caveAttr.needsUpdate=pitTex.needsUpdate=true
}
// Rays can hit parts of the ground and of the cave that are cut away. This tells whether a hit is something you can see.
function realHit(h){
 if(!caveN||h.object!=ground&&h.object!=caveMesh)return true;const [lo,hi]=edgeAt(h.point.x,h.point.z),s=dugAt(h.point.x,h.point.z);if(h.object==ground)return !(s>lo&&s<hi&&hi-lo>.02);
 h.roof=Math.floor((h.faceIndex%4)/2)==1;return (h.roof?hi:lo)<s-.004
}
const rocks_=()=>caveN?[ground,caveMesh]:[ground];
// Digging: ahead of you when there is enough rock over that spot, otherwise into the ground.
function digAt(){
 const h=ray.intersectObjects(rocks_()).find(realHit);if(!h)return;const d=ray.ray.direction,flat=Math.hypot(d.x,d.z),feet=py-1.7,n=h.face.normal;
 if(h.object==caveMesh&&Math.abs(n.y)>.78)return digCave(h.point,h.roof?1:-1);
 if(flat>.62&&!fly&&!air){const s=(has(7)?1.5:has(2)?1.2:.95)/flat,p=new V(h.point.x+d.x*s,0,h.point.z+d.z*s);p.y=feet+Math.max(-.8,Math.min(.8,(Math.abs(d.y)<.2?0:d.y)*1.4));if(Math.abs(p.x)<156&&Math.abs(p.z)<156&&H(p.x,p.z)-p.y>3.7)return digCave(p,0)}
 if(h.object==caveMesh)return digCave(h.point,h.roof?1:-1);dig(h.point)
}
const gridP=k=>{const x=-160+k%201*1.6,z=-160+(k/201|0)*1.6;return new V(x,Math.sqrt(Math.max(1,surfaceR**2-x*x-z*z)),z).applyQuaternion(frame)};
function noteCave(k){const b=globeKey(),L=(S.caves||={})[b]||=[],g=gridP(k);noteDig('cave '+b,L,[+g.x.toFixed(2),+g.y.toFixed(2),+g.z.toFixed(2),+CL[k].toFixed(2),+CH[k].toFixed(2)])}
// A spot where the rock above gave way becomes an open pit.
function openUp(k,lo){
 const x=-160+k%201*1.6,z=-160+(k/201|0)*1.6,g=gridP(k),b=globeKey();CL[k]=CH[k]=0;noteCave(k);D[k]=Math.min(D[k],lo);(S[dugKey()]||={})[k]=+D[k].toFixed(2);S.digGlobe||={};noteDig(b,S.digGlobe[b]||=[],[+g.x.toFixed(2),+g.y.toFixed(2),+g.z.toFixed(2),+D[k].toFixed(2)]);tp.setY(k,H0(x,z)+D[k]);tint(k)
}
function afterDig(){caveEdges();dugAttr.needsUpdate=true;tg.attributes.color.needsUpdate=true;reshape();updateGrass(true)}
function digCave(p,way){
 if(objs.some(o=>Math.hypot(o.position.x-p.x,o.position.z-p.z)<2.6&&Math.abs(o.position.y-p.y)<4))return say('Too close to a build');
 const deep=p.y-H0(p.x,p.z),v=caveVein(p.x,p.z,deep);if(v!='stone'&&!has(2))return say('You need a pickaxe first');
 const R=way?2.4:1.95,step=has(7)?.85:has(2)?.65:.5,cut=[];let moved=0,wet=false,sky=false;
 for(let j=Math.max(0,Math.ceil((p.z-R+160)/1.6));j<=Math.min(200,Math.floor((p.z+R+160)/1.6));j++)for(let i=Math.max(0,Math.ceil((p.x-R+160)/1.6));i<=Math.min(200,Math.floor((p.x+R+160)/1.6));i++){
  const k=j*201+i,x=-160+i*1.6,z=-160+j*1.6,q=Math.hypot(x-p.x,z-p.z)/R;if(q>=1)continue;if(!moon&&LAND_H[k]<SEA+.1||nearWater(k)){wet=true;continue}
  const was=isRoom(k),b=H0(x,z);let lo,hi;
  if(way){if(!was)continue;lo=CL[k];hi=CH[k];if(way<0)lo=Math.max(-DEEPEST,lo-step*(1-q*q));else hi+=step*(1-q*q)}
  else{lo=Math.max(-DEEPEST,p.y-b);hi=p.y-b+2.75-q*q*.4;if(D[k]<=lo+.3||hi-lo<1.8)continue;if(was){lo=Math.min(lo,CL[k]);hi=Math.max(hi,CH[k])}}
  if(hi>D[k]-.8){moved+=was?hi-lo-(CH[k]-CL[k])+1:hi-lo;openUp(k,lo);sky=true;continue}
  moved+=hi-lo-(was?CH[k]-CL[k]:0);CL[k]=lo;CH[k]=hi;noteCave(k);cut.push(k)}
 joinRooms(cut,null,true);if(moved<.05)return say(wet?'Too close to water. Dig at least '+SHORE+' m away':'Bedrock here');afterDig();if(sky)say('You broke through to the open air');
 const n=Math.round((has(7)?3:has(0)?2:1)+(has(14)?1:0)+bonus('h'))*(deep<-12?3:2);S.inv[v]+=n;if(!sky)say('+'+n+' '+LABEL(v));play(v=='stone'?'dig':'ore');
 if(v=='stone'){const x=Math.random(),got=deep<-16&&x<.06?'platinumore':deep<-5&&x>(deep<-12?.86:.94)?'goldore':'';if(got){S.inv[got]+=n;say('+'+n+' '+LABEL(got)+'!');play('ore')}}
}
// Things in a cave stand on its floor.
const nodeY=n=>{const x=n.position.x,z=n.position.z;return n.userData.den&&overCave(x,z)?H0(x,z)+edgeAt(x,z)[0]:H(x,z)};
function caveStep(dt){
 const roofed=!!den&&den.roof!=null&&!fly&&!air;let dark=0;if(roofed){const [u,v]=gridK(pos.x,pos.z),l=caveMesh.userData.light?.get(Math.round(v)*201+Math.round(u));dark=1-Math.exp(-(l??40)/6.5);if(dark>.5&&!S.caveSeen&&localCaves.length){S.caveSeen=true;notify('You found a cave. Its walls hold ore, and halls with deposits lie deeper in. Point at a wall and hold E to dig your own way');save()}}
 denDark+=(dark-denDark)*(1-Math.exp(-dt*3));if(denDark<.002)denDark=0;const m=caveMesh.material.uniforms;m.map.value||=grassTex;m.day.value=Math.max(.06,moon?smooth(-.12,.3,U.aC.value.clone().normalize().dot(U.sd.value)):updateSky.day);
 if(denDark){sun.intensity*=1-.94*denDark;amb.intensity*=1-.72*denDark;if(denDark>.35)rainMesh.visible=false}
}
function loadDug(){D.fill(0);const d=S[dugKey()]||{};
 const stamps=S.digGlobe?.[globeKey()];
 if(stamps){for(const [x,y,z,depth] of stamps){const p=localAt(new V(x,y,z));if(p.y< -100||Math.abs(p.x)>159||Math.abs(p.z)>159)continue;
 const i=Math.round((p.x+160)/1.6),j=Math.round((p.z+160)/1.6);if(i>=0&&i<=200&&j>=0&&j<=200)D[j*201+i]=depth}}else for(const k in d)D[k]=d[k]||0;
 gradeLand();
 // Sample every 3.2 m and interpolate between, which keeps long walks smooth.
 const N=100,sz=N+1,heights=new Float32Array(sz*sz),colors=new Float32Array(sz*sz*3),c=new T.Color();
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const x=-160+i*3.2,z=-160+j*3.2,k=j*sz+i,y=H0(x,z);heights[k]=y;patchColor(x,z,y,0,c);colors[k*3]=c.r;colors[k*3+1]=c.g;colors[k*3+2]=c.b}
 for(let j=0;j<=200;j++)for(let i=0;i<=200;i++){const u=Math.min(99.99999,i/2),v=Math.min(99.99999,j/2),a=u|0,b=v|0,fx=u-a,fz=v-b,q=b*sz+a;
  LAND_H[j*201+i]=(heights[q]*(1-fx)+heights[q+1]*fx)*(1-fz)+(heights[q+sz]*(1-fx)+heights[q+sz+1]*fx)*fz-sag(-160+i*1.6,-160+j*1.6)}
 loadCaves();shoreUp();
 const ca=tg.attributes.color,na=tg.attributes.normal;
 for(let j=0;j<=200;j++)for(let i=0;i<=200;i++){
  const k=j*201+i,u=Math.min(99.99999,i/2),v=Math.min(99.99999,j/2),a=u|0,b=v|0,fx=u-a,fz=v-b,q=b*sz+a;
  const mix=(arr,str,off)=>(arr[q*str+off]*(1-fx)+arr[(q+1)*str+off]*fx)*(1-fz)+(arr[(q+sz)*str+off]*(1-fx)+arr[(q+sz+1)*str+off]*fx)*fz;
  tp.setY(k,mix(heights,1,0)+D[k]);
  // Far out the lake bed rises to the surface, where the distant water begins, so there is no gap to look through.
  if(!moon&&D[k]>-.05){const x=-160+i*1.6,z=-160+j*1.6,sea=SEA+sag(x,z)-.12,y=tp.getY(k);if(y<sea)tp.setY(k,y+(sea-y)*smooth(108,143,Math.hypot(x,z)))}
  markPit(k,tp.getY(k)-D[k]-sag(tp.getX(k),tp.getZ(k)));if(D[k]<-.05)tint(k);else ca.setXYZ(k,mix(colors,3,0),mix(colors,3,1),mix(colors,3,2))
 }
 for(let j=0;j<=200;j++)for(let i=0;i<=200;i++){
  const k=j*201+i,il=Math.max(0,i-1),ir=Math.min(200,i+1),jt=Math.max(0,j-1),jb=Math.min(200,j+1);
  const x=-(tp.getY(j*201+ir)-tp.getY(j*201+il))/((ir-il)*1.6),z=-(tp.getY(jb*201+i)-tp.getY(jt*201+i))/((jb-jt)*1.6),n=1/Math.sqrt(x*x+1+z*z);
  na.setXYZ(k,x*n,n,z*n);
  const b=D[k]<-.05?0:bareRock(n);if(b>0&&tp.getY(k)-sag(tp.getX(k),tp.getZ(k))>SEA){tc.setRGB(ca.getX(k),ca.getY(k),ca.getZ(k)).lerp(rockHere(),b);ca.setXYZ(k,tc.r,tc.g,tc.b)}
 }
 dugAttr.needsUpdate=pitTex.needsUpdate=true;tp.needsUpdate=ca.needsUpdate=na.needsUpdate=true;tg.computeBoundingSphere();
 caveEdges();nodes.forEach(n=>{n.position.y=nodeY(n)});
 const w=water.geometry.attributes.position;for(let i=0;i<w.count;i++)w.setZ(i,sag(w.getX(i),w.getY(i)));w.needsUpdate=true;water.visible=!moon;lakeEdge.value=moon?0:1
}
// One entry per spot, so deep pits do not fill up the save.
const digSpots={},digKey=s=>Math.round(s[0]*5)+','+Math.round(s[1]*5)+','+Math.round(s[2]*5);
function noteDig(body,list,s){let m=digSpots[body];if(!m||m.list!==list){m=digSpots[body]={list,at:new Map()};const keep=new Map();for(const o of list)keep.set(digKey(o),o);list.length=0;for(const [k,o] of keep){m.at.set(k,list.length);list.push(o)}}const k=digKey(s),i=m.at.get(k);if(i==null){m.at.set(k,list.length);list.push(s)}else list[i]=s}
function dig(p){if(objs.some(o=>Math.hypot(o.position.x-p.x,o.position.z-p.z)<3))return say('Too close to a build');
const v=vein(p.x,p.z,moon);if(v!='stone'&&!has(2))return say('You need a pickaxe first');
const key=dugKey(),d=S[key]||(S[key]={}),ci=Math.round((p.x+160)/1.6),cj=Math.round((p.z+160)/1.6);let moved=0;
const here0=Math.max(0,Math.min(200,cj))*201+Math.max(0,Math.min(200,ci));if(LAND_H[here0]>=SEA&&nearWater(here0))return say('Too close to water. Dig at least '+SHORE+' m away');
for(let j=cj-2;j<=cj+2;j++)for(let i=ci-2;i<=ci+2;i++){if(i<0||j<0||i>200||j>200)continue;const k=j*201+i,f=1-Math.hypot(tp.getX(k)-p.x,tp.getZ(k)-p.z)/2.6;if(f<=0||nearWater(k))continue;
const base=H0(tp.getX(k),tp.getZ(k)),land=base-sag(tp.getX(k),tp.getZ(k)),min=moon||land>=SEA+.1?-DEEPEST:Math.min(0,D[k]),nv=Math.max(min,D[k]-(has(7)?.85:has(2)?.6:.5)*f);moved+=D[k]-nv;D[k]=nv;d[k]=+nv.toFixed(2);markPit(k,land);
 const dk=globeKey();S.digGlobe||={};const list=S.digGlobe[dk]||=([]);
 const gp=new V(tp.getX(k),Math.sqrt(Math.max(1,surfaceR**2-tp.getX(k)**2-tp.getZ(k)**2)),tp.getZ(k)).applyQuaternion(frame);
 noteDig(dk,list,[+gp.x.toFixed(2),+gp.y.toFixed(2),+gp.z.toFixed(2),+D[k].toFixed(2)]);tp.setY(k,base+nv);tint(k)}
if(moved<.05)return say(!moon&&H0(p.x,p.z)-sag(p.x,p.z)<SEA+.1?'You cannot dig under water':'Bedrock here');dugAttr.needsUpdate=pitTex.needsUpdate=true;
 if(caveN){for(let j=cj-2;j<=cj+2;j++)for(let i=ci-2;i<=ci+2;i++){const k=j*201+i;if(i>=0&&j>=0&&i<201&&j<201&&isRoom(k)&&D[k]<CH[k]+.8)openUp(k,CL[k])}caveEdges()}
tg.attributes.color.needsUpdate=true;reshape();updateGrass(true);
const q=Math.round((has(7)?3:has(0)?2:1)+(has(14)?1:0)+bonus('h'))*(dugAt(p.x,p.z)<-12?3:dugAt(p.x,p.z)<-1.2?2:1);S.inv[v]+=q;say('+'+q+' '+LABEL(v));play('dig');
// Deep down there is a little gold, and platinum below that.
if(v=='stone'){const deep=-dugAt(p.x,p.z),x=Math.random(),got=deep>16&&x<.06?'platinumore':deep>5&&x>(deep>12?.86:.94)?'goldore':'';if(got){S.inv[got]+=q;say('+'+q+' '+LABEL(got)+'!');play('ore')}}
if(dugAt(p.x,p.z)<-.7&&Math.random()<.15){const r=Math.random(),type=moon?(r<.5?'helium':'iron'):v=='hematite'?'iron':v=='malachite'?'copper':r<.65?'copper':'iron';
node(type,p.x+rnd(-.8,.8),p.z+rnd(-.8,.8));const n=nodes[nodes.length-1];n.scale.setScalar(.6);n.userData.temp=1;say('You uncovered '+type+' ore')}}
// procedural grey textures, tinted by each material colour
function tex(kind,rep=1){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
const grey=v=>`rgb(${v},${v},${v})`,r=(x,y,w,h,v)=>{g.fillStyle=grey(v|0);for(const ox of[-256,0])for(const oy of[-256,0])g.fillRect(x+ox,y+oy,w,h)};
g.fillStyle=grey(215);g.fillRect(0,0,256,256);
for(let i=0;i<5000;i++)r(rnd(0,256),rnd(0,256),rnd(1,5),rnd(1,5),rnd(175,255));
if(kind=='grass')for(let i=0;i<2500;i++)r(rnd(0,256),rnd(0,256),2,rnd(5,12),rnd(150,255));
if(kind=='bark')for(let i=0;i<220;i++)r(rnd(0,256),rnd(0,256),rnd(2,6),rnd(20,70),rnd(110,250));
if(kind=='leaf'||kind=='rock')for(let i=0;i<500;i++){g.fillStyle=grey(rnd(140,255)|0);g.beginPath();g.ellipse(rnd(0,256),rnd(0,256),rnd(4,14),rnd(2,8),rnd(0,3),0,7);g.fill()}
if(kind=='rock'){g.strokeStyle=grey(120);for(let i=0;i<18;i++){let x=rnd(0,256),y=rnd(0,256);g.beginPath();g.moveTo(x,y);for(let k=0;k<4;k++)g.lineTo(x+=rnd(-25,25),y+=rnd(-25,25));g.stroke()}}
if(kind=='plank')for(let y=0;y<256;y+=43){r(0,y,256,3,90);r(rnd(0,256),y,3,43,100);for(let i=0;i<12;i++)r(rnd(0,256),y+rnd(5,38),rnd(20,70),1,150)}
if(kind=='brick')for(let y=0,n=0;y<256;y+=64,n++){r(0,y,256,5,110);for(let x=n%2*64;x<256;x+=128)r(x,y,5,64,110)}
if(kind=='metal'){for(let i=0;i<300;i++)r(rnd(0,256),rnd(0,256),rnd(30,120),1,rnd(160,255));for(let x=12;x<256;x+=116)for(let y=12;y<256;y+=116){r(x,y,9,9,120);r(x+2,y+2,4,4,255)}r(0,0,256,3,120);r(0,0,3,256,120)}
const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=FINE?R.capabilities.getMaxAnisotropy():1;return t}
const skin=(m,t,b=.03)=>{m.map=t;if(FINE)m.bumpMap=t;m.bumpScale=b;m.needsUpdate=true;return m};
const lin=c=>new T.Color(c).convertSRGBToLinear();
const mat=(c,o={})=>{const m=new T.MeshStandardMaterial(Object.assign({color:c,roughness:.85,flatShading:true},o));m.color.convertSRGBToLinear();m.emissive.convertSRGBToLinear();return m};
const grassTex=tex('grass',90),groundMat=mat(0xffffff,{vertexColors:true,flatShading:false,roughness:.95});skin(groundMat,grassTex,.05);
// Walls of pits show soil and rock layers, lit a little by the lamp on your suit.
const dugAttr=new T.BufferAttribute(D,1);tg.setAttribute('dug',dugAttr);
groundMat.extensions={derivatives:true};
const lakeEdge={value:0};
groundMat.onBeforeCompile=sh=>{sh.uniforms.lakeEdge=lakeEdge;
 sh.vertexShader='attribute float dug;attribute vec2 cave;varying vec2 vCave;varying float vDug;varying vec3 gP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vDug=dug;vCave=cave;gP=position;');
 // Lake water at the edge of the detailed land looks and ends exactly like the distant water that takes over there.
 sh.fragmentShader='varying vec2 vCave;varying float vDug;varying vec3 gP;uniform float lakeEdge;\n'+sh.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n if(vDug>vCave.x+.004&&vDug<vCave.y&&vCave.y-vCave.x>.004)discard;\n float gR=length(gP),lake=lakeEdge*step(gP.y+dot(gP.xz,gP.xz)/'+2*R_EARTH+'.,'+(SEA-.05)+')*step(-.05,vDug);if(lake>.5&&gR>150.4)discard;lake*=smoothstep(100.,143.,gR);')
 .replace('#include <map_fragment>','diffuseColor.rgb*=mix(texture2D(map,vUv).rgb,vec3(.83),lake);')
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.24,lake);').replace('#include <color_fragment>',`#include <color_fragment>
 float pitK=smoothstep(.25,1.1,-vDug);
 if(pitK>0.){vec3 gN=abs(cross(dFdx(gP),dFdy(gP)));float wX=gN.x/(gN.x+gN.z+1e-6);float t1=mix(texture2D(map,vec2(gP.x,vDug)*.055).r,texture2D(map,vec2(gP.z,vDug)*.055).r,wX),t2=mix(texture2D(map,vec2(gP.x,vDug)*.21).r,texture2D(map,vec2(gP.z,vDug)*.21).r,wX),y=-vDug+(t1-.8)*2.4;
  vec3 e=mix(vec3(.085,.05,.03),vec3(.21,.19,.165),smoothstep(2.2,4.5,y));float b=fract(y*.31+t1*.4);e*=.72+.5*smoothstep(.0,.5,b)*smoothstep(1.,.55,b);e=mix(e,vec3(.16,.105,.07),smoothstep(.82,.9,fract(y*.137))*smoothstep(4.,6.,y)*.8);
  e=mix(e,vec3(.02,.021,.027),smoothstep(26.8,28.6,-vDug));diffuseColor.rgb=mix(diffuseColor.rgb,mix(e*(.55+.75*t2),vColor*t2,.35*smoothstep(1.5,5.,-vDug)),pitK);}`)
 .replace('#include <normal_fragment_maps>','vec3 flatN=normal;\n#include <normal_fragment_maps>\n normal=normalize(mix(normal,flatN,max(pitK,lake)));')
 .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*.55*pitK*smoothstep(1.,5.,-vDug)*smoothstep(16.,1.,length(vViewPosition));')};
const ground=new T.Mesh(tg,groundMat);ground.receiveShadow=true;sc.add(ground);
const rippleTex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),im=g.createImageData(256,256),w=6.2832/256;
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){let v=0;for(const [a,b,p,s] of [[3,5,0,1],[-7,4,1,.7],[9,-11,2,.5],[15,8,4,.35],[-19,21,5,.25],[31,-9,3,.18]])v+=s*Math.sin((x*a+y*b)*w+p+Math.sin((x*b-y*a)*w)*.6);im.data.set([128+v*36,128+v*36,128+v*36,255],(y*256+x)*4)}
 g.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(26,26);return t})();
const water=new T.Mesh(new T.PlaneGeometry(320,320,64,64),mat(0x1f6f8f,{transparent:true,opacity:.82,roughness:.12,metalness:.35,flatShading:false,side:T.DoubleSide,bumpMap:rippleTex,bumpScale:.06}));
water.material.onBeforeCompile=sh=>{sh.uniforms.pits={value:pitTex};sh.vertexShader='varying float wR;varying vec2 wP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wR=length(position.xy);wP=vec2(((position.x+160.)/1.6+.5)/204.,((160.-position.y)/1.6+.5)/201.);');sh.fragmentShader='varying float wR;varying vec2 wP;uniform sampler2D pits;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n if(texture2D(pits,wP).r>.12)discard;diffuseColor.a*=1.-smoothstep(85.,146.,wR);')};
water.rotation.x=-Math.PI/2;water.position.y=SEA;water.receiveShadow=true;sc.add(water);
// Equal shapes are kept once, however many parts use them. They are never freed, so there are only as many as there are kinds of parts.
const SHAPES=new Map();
function sameShape(g){
 let a=2166136261,b=5381,n=0;const eat=arr=>{const v=arr instanceof Float32Array?new Uint32Array(arr.buffer,arr.byteOffset,arr.length):arr;for(let i=0;i<v.length;i++){a=Math.imul(a^v[i],16777619);b=Math.imul(b,33)+v[i]|0}n+=v.length};
 for(const k of Object.keys(g.attributes).sort())eat(g.attributes[k].array);if(g.index)eat(g.index.array);const key=a+'_'+b+'_'+n;let s=SHAPES.get(key);if(!s){SHAPES.set(key,s=g);g.shared=true}return s
}
function shareShapes(o){o.traverse(m=>{if(m.isMesh&&!m.geometry.shared)m.geometry=sameShape(m.geometry)});return o}
function mesh(g,m,x,y,z,p){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
const cyl=(a,b,h,n=8)=>new T.CylinderGeometry(a,b,h,n),box=(x,y,z)=>new T.BoxGeometry(x,y,z),ico=(r,d=0)=>new T.IcosahedronGeometry(r,d);
const bark=mat(0x6b4526),leaf=[mat(0x2e6b2c),mat(0x4a8a35)],rock=mat(0x8b8c92),iron=mat(ORE.hematite,{metalness:.5,roughness:.4}),cu=mat(ORE.malachite,{metalness:.4,roughness:.35}),he=mat(0x9fe8ff,{emissive:0x2aa8d8}),goldM=mat(0xe0a820,{metalness:.8,roughness:.3,emissive:0x3a2600}),platM=mat(0xdfeaf0,{metalness:.85,roughness:.22,emissive:0x1c2428}),steel=mat(0x9aa6b4,{metalness:.7,roughness:.35}),dark=mat(0x333a44),glow=mat(0xffb040,{emissive:0xff8a18,emissiveIntensity:1.4});
let nodes=[];
skin(bark,tex('bark'),.05);const lt=tex('leaf',2);leaf.forEach(m=>skin(m,lt,.08));const rt=tex('rock'),mt=tex('metal');
[rock,iron,cu].forEach(m=>skin(m,rt,.06));[steel,dark].forEach(m=>skin(m,mt,.02));
const plank=skin(mat(0x9a6a3c),tex('plank')),brick=skin(mat(0x9a9ca3),tex('brick'),.08);
// Joins coloured shapes into one geometry, so a whole tree costs one draw call.
function fuse(list){
 const P=[],N=[],C=[],c=new T.Color();
 for(const [g0,color,x,y,z,s=1] of list){const g=g0.index?g0.toNonIndexed():g0,p=g.attributes.position,n=g.attributes.normal;c.set(color).convertSRGBToLinear();
  for(let i=0;i<p.count;i++){P.push(p.getX(i)*s+x,p.getY(i)*s+y,p.getZ(i)*s+z);N.push(n.getX(i),n.getY(i),n.getZ(i));const k=(.86+.28*((Math.sin((i/3|0)*7.3+y*3)+1)/2))*(.8+.2*n.getY(i));C.push(c.r*k,c.g*k,c.b*k)}}
 const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(P,3));o.setAttribute('normal',new T.Float32BufferAttribute(N,3));o.setAttribute('color',new T.Float32BufferAttribute(C,3));return o
}
function lumpy(g,a){const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+a*Math.sin(x*5.1+z*3.7)*Math.cos(y*4.3+z*2.9);p.setXYZ(i,x*k,y*k,z*k)}g.computeVertexNormals();return g}
// Trees in three amounts of detail with the same outline: 2 up close, 1 nearby, 0 for forests in the distance.
// Uneven rims make a cone look like layers of drooping branches.
function boughs(rad,h,seg,open,wild){const g=new T.ConeGeometry(rad,h,seg,1,open),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),l=Math.hypot(x,z);if(p.getY(i)>0||l<rad*.5)continue;const n=Math.round(Math.atan2(x,z)/6.2832*seg+seg)%seg,k=n%2?1-wild:1+wild*.35*Math.sin(n*2.7);p.setXYZ(i,x*k,p.getY(i)-(n%2?0:h*wild*.5),z*k)}g.computeVertexNormals();return g}
let bareTree=false;
const limb=(x,y,z,len,yaw,tilt,w,col)=>[cyl(w*.5,w,len,5).translate(0,len/2,0).rotateZ(-tilt).rotateY(yaw),col,x,y,z];
function spruce(lod,tall,wide,a,b){
 const n=bareTree?0:[3,5,10][lod],seg=[6,9,14][lod],l=[[cyl(.05,.25,lod?5.4*tall:1.7,lod?7:4),0x54402c,0,lod?2.5*tall:.75,0]];
 for(let i=0;i<n;i++){const t=i/n,rad=(1.75*Math.pow(1-t,.9)+.16)*wide,h=(lod>1?1.15:lod?1.65:2.5)*(1-t*.35)*tall,y=.95+t*4.7*tall+h/2;l.push([boughs(rad,h,seg,!lod,lod?.24:0).rotateY(i*1.9),i%2?a:b,0,y,0])}return fuse(l)
}
function scots(lod,a,b){
 const l=[[cyl(.15,.27,3,lod?7:4),0x5f4a3a,0,1.4,0],[cyl(.08,.15,3,lod?7:4),0xa5693d,0,4.3,0]],C=[[0,6.3,0,1.05],[.85,5.5,.35,.85],[-.75,5.7,-.3,.9],[.1,5.1,-.9,.7],[-.35,5.2,.85,.7],[.55,6.4,-.5,.7],[-.6,6.5,.4,.65]];
 if(lod>1)for(let i=0;i<5;i++)l.push(limb(0,3.6+i*.38,0,1.15,i*2.4,1.1,.07,0x9a6238));
 for(const [i,[x,y,z,s]] of C.slice(0,bareTree?0:[2,4,7][lod]).entries())l.push([lumpy(ico(lod?1:1.45,lod?1:0),.2).scale(1,.62,1),i%2?a:b,x,y,z,s]);return fuse(l)
}
function leafy(lod,a,b,o){
 const l=[[cyl(.13*o.w,.3*o.w,o.trunk,lod?8:4),o.bark,0,o.trunk/2-.15,0]],n=bareTree?0:[2,5,11][lod];
 if(lod&&o.birch)for(let i=0;i<(lod>1?6:3);i++)l.push([cyl(.15*o.w+.012,.16*o.w+.03,.07,7),0x2f2c2a,0,.5+i*.42,0]);
 if(lod>1)for(let i=0;i<5;i++)l.push(limb(0,o.trunk*.62+i*.16,0,1.3*o.wide,i*2.4+.5,.75,.09*o.w,o.bark));
 for(let i=0;i<n;i++){const t=i/n,an=i*2.4,q=i?Math.sin(Math.PI*(.25+t*.7)):0,s=(i?.72+.2*Math.sin(i*5.3):1.15)*(lod?1:1.35)*o.leaf*(lod>1?.95:1.1);
  l.push([lumpy(ico(1,lod?1:0),lod?.2:.1),i%2?a:b,Math.cos(an)*q*1.15*o.wide,o.trunk+.55+(i?(t-.42)*2.3*o.high:.5),Math.sin(an)*q*1.15*o.wide,s])}return fuse(l)
}
const TREE_LODS=[0,1,2].map(d=>[spruce(d,1,1,0x2a5a2c,0x346a30),spruce(d,1.25,.72,0x234f2c,0x2c6134),
 leafy(d,0x4a8232,0x5a953b,{w:1.15,trunk:2.5,bark:0x5f4a35,wide:1.15,high:1,leaf:1.05}),leafy(d,0x3f7630,0x6b9a42,{w:.95,trunk:2.7,bark:0x67503a,wide:.9,high:1.2,leaf:.95}),
 leafy(d,0x6d9c41,0x84ad4c,{w:.62,trunk:3.3,bark:0xd9d5ca,wide:.62,high:1.45,leaf:.68,birch:true}),scots(d,0x2f5f36,0x3f7240)]),FAR_TREES=TREE_LODS[0];
let TREES=TREE_LODS[G.view?2:1];
const treeMat=mat(0xffffff,{vertexColors:true,roughness:.9});
// ---- Trees of the Beautiful level: every tree is built from small pictures of leaves with gaps between them. Sunlight shines through, and they move in the wind.
const LEAFY={2:[0x4a8232,0x5a953b,{trunk:2.5,wide:1.15,high:1,leaf:1.05}],3:[0x3f7630,0x6b9a42,{trunk:2.7,wide:.9,high:1.2,leaf:.95}],4:[0x6d9c41,0x84ad4c,{trunk:3.3,wide:.62,high:1.45,leaf:.68}]};
let leafKit=null;
function leafTools(){
 if(leafKit)return leafKit;const Z=256,c=document.createElement('canvas');c.width=c.height=Z*2;const g=c.getContext('2d');let s=11;const rn=()=>{s=s*16807%2147483647;return s/2147483647};
 const cell=(i,draw)=>{g.save();g.beginPath();g.rect(i%2*Z,(i>>1)*Z,Z,Z);g.clip();g.translate(i%2*Z+Z/2,(i>>1)*Z+Z/2);draw();g.restore()},grey=v=>`rgb(${v|0},${v|0},${v|0})`;
 const leaf=(x,y,a,l,w)=>{g.save();g.translate(x,y);g.rotate(a);const v=165+rn()*90;g.fillStyle=grey(v);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(w,l*.38,0,l);g.quadraticCurveTo(-w,l*.38,0,0);g.fill();g.strokeStyle=grey(v*.72);g.lineWidth=1.6;g.beginPath();g.moveTo(0,0);g.lineTo(0,l*.92);g.stroke();g.restore()},twig=(x0,y0,x1,y1,w)=>{g.strokeStyle=grey(95);g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()};
 const cluster=(n,l,w)=>()=>{for(let i=0;i<7;i++){const a=i*.9+rn(),r=70+rn()*30;twig(0,0,Math.cos(a)*r,Math.sin(a)*r,3)}for(let i=0;i<n;i++){const a=rn()*6.283,r=Math.sqrt(rn())*(Z/2-l*.95);leaf(Math.cos(a)*r,Math.sin(a)*r,a-1.57+(rn()-.5)*1.9,l*(.7+rn()*.3),w)}};
 cell(0,cluster(46,50,24));cell(1,cluster(62,34,18));
 // A branch of a spruce: twigs to both sides, thick with needles.
 cell(2,()=>{const needles=(x,y,a,l)=>{const n=l/2.6|0;for(let i=0;i<n;i++){const t=i/n,px=x+Math.cos(a)*l*t,py=y+Math.sin(a)*l*t;for(const q of [-1,1]){const b=a+q*(.75+rn()*.35),m=13*(1-t*.45);g.strokeStyle=grey(150+rn()*100);g.lineWidth=2.3;g.beginPath();g.moveTo(px,py);g.lineTo(px+Math.cos(b)*m,py+Math.sin(b)*m);g.stroke()}}};
  twig(-122,0,112,0,6);needles(-60,0,0,176);for(let i=0;i<10;i++)for(const q of [-1,1]){const x=-104+i*21,l=(1-Math.abs(i-2.6)/10)*108+8,a=q*(.92-.02*i);twig(x,0,x+Math.cos(a)*l*.8,Math.sin(a)*l*.8,2.6);needles(x,0,a,Math.min(l,112/Math.abs(Math.sin(a))))}});
 // A tuft of pine needles.
 cell(3,()=>{for(let k=0;k<9;k++){const a0=k*.72+rn(),r=k?52+rn()*26:0,x=Math.cos(a0)*r,y=Math.sin(a0)*r;twig(0,0,x,y,3.4);for(let i=0;i<62;i++){const a=rn()*6.283,l=26+rn()*20;g.strokeStyle=grey(145+rn()*105);g.lineWidth=2.2;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}}});
 // The empty part gets the colour of a leaf too, or leaves would have dark edges.
 const px=new Uint8Array(g.getImageData(0,0,Z*2,Z*2).data.buffer);for(let i=0;i<px.length;i+=4)if(px[i+3]<200)px[i]=px[i+1]=px[i+2]=px[i+3]?Math.max(px[i],170):190;
 const map=new T.DataTexture(px,Z*2,Z*2,T.RGBAFormat);map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.anisotropy=Math.min(4,R.capabilities.getMaxAnisotropy());map.needsUpdate=true;
 const m=new T.MeshStandardMaterial({map,alphaTest:.5,side:T.DoubleSide,vertexColors:true,roughness:.85});m.extensions={derivatives:true};
 m.onBeforeCompile=sh=>{sh.uniforms.time=U.time;
  sh.vertexShader='uniform float time;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 mat4 lM=modelMatrix;
 #ifdef USE_INSTANCING
 lM=lM*instanceMatrix;
 #endif
 float lH=clamp(position.y*.22,0.,1.4),lP=lM[3].x*.31+lM[3].z*.23;transformed.x+=lH*(.05*sin(time*1.1+lP)+.02*sin(time*3.1+lP*2.+position.y*2.));transformed.z+=lH*.045*sin(time*.9+lP*1.3);
 transformed+=normal*.028*sin(time*4.3+position.x*5.+position.y*7.+lP);`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <alphatest_fragment>','vec2 lU=vUv*512.;float lod=max(0.,.5*log2(max(dot(dFdx(lU),dFdx(lU)),dot(dFdy(lU),dFdy(lU)))));if(diffuseColor.a*(1.+lod*.32)<.5)discard;diffuseColor.a=1.;')
   .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;float faceDirection=1.;')
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 #if NUM_DIR_LIGHTS>0
 {vec3 sL=directionalLights[0].direction;float thru=pow(max(0.,dot(normalize(-vViewPosition),sL)),4.),back=max(0.,-dot(normal,sL));totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.05,1.2,.45)*directionalLights[0].color*(.09+back*.13+thru*.55);}
 #endif`)};
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest:.4});
 // Ferns and bushes have colours of their own, and may not share a material with trees that have none.
 const plants=m.clone();plants.onBeforeCompile=m.onBeforeCompile;plants.extensions=m.extensions;
 return leafKit={m,plants,depth,trunks:[],near:[],mid:[]}
}
// Puts leaf pictures into one shape. Each card: middle, half its width, half its height, the way it faces the light, colour, and which picture.
function leafShape(list){
 const P=[],N=[],C=[],W=[],c=new T.Color(),p=new V();
 for(const [o,r,u,n,col,k,pic] of list){c.set(col).convertSRGBToLinear();const a=pic%2*.5+.006,b=(pic>>1)*.5+.006,e=.488;for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){p.copy(o).addScaledVector(r,x).addScaledVector(u,y);P.push(p.x,p.y,p.z);N.push(n.x,n.y,n.z);C.push(c.r*k,c.g*k,c.b*k);W.push(a+(x+1)/2*e,b+(y+1)/2*e)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('uv',new T.Float32BufferAttribute(W,2));return g
}
function leafCards(kind,near){
 const L=[],rn=n=>hash3(kind,near?3:7,n);let q=0;const ball=(x,y,z,s,flat,n,pic,size,a,b,mid)=>{for(let i=0;i<n;i++){
   const v=1-2*(i+.5)/n,t=i*2.39996+x*7,l=Math.sqrt(1-v*v),d=new V(Math.cos(t)*l,v,Math.sin(t)*l),out=.45+.6*Math.sqrt(rn(q++)),o=new V(x+d.x*s*out,y+d.y*s*out*flat,z+d.z*s*out),r=new V(rn(q++)-.5,rn(q++)-.5,rn(q++)-.5).cross(d).normalize(),u=r.clone().cross(d).addScaledVector(d,.5*(rn(q++)-.3)).normalize(),k=size*(.8+rn(q++)*.45),nn=d.clone().multiplyScalar(.8).add(new V(x,(y-mid)*.8,z).multiplyScalar(.45)).add(new V(0,.35,0)).normalize();
   L.push([o,r.multiplyScalar(k),u.multiplyScalar(k),nn,rn(q++)<.5?a:b,(.62+.5*out)*(.82+.2*v)*(.88+rn(q++)*.24),pic])}};
 if(LEAFY[kind]){const [a,b,o]=LEAFY[kind];for(let i=0;i<11;i++){const t=i/11,an=i*2.4,w=i?Math.sin(Math.PI*(.25+t*.7)):0,s=(i?.72+.2*Math.sin(i*5.3):1.15)*o.leaf*1.08;ball(Math.cos(an)*w*1.15*o.wide,o.trunk+.55+(i?(t-.42)*2.3*o.high:.5),Math.sin(an)*w*1.15*o.wide,s,.95,near?36:10,kind==4?1:0,(near?.33:.62)*(.55+.45*o.leaf),a,b,o.trunk+.6)}}
 else if(kind==5){for(const [x,y,z,s] of [[0,6.3,0,1.05],[.85,5.5,.35,.85],[-.75,5.7,-.3,.9],[.1,5.1,-.9,.7],[-.35,5.2,.85,.7],[.55,6.4,-.5,.7],[-.6,6.5,.4,.65]])ball(x,y,z,s*1.15,.62,near?30:10,3,near?.36:.6,0x2f5f36,0x3f7240,5.4)}
 else{const tall=kind?1.25:1,wide=kind?.72:1,a=kind?0x234f2c:0x2a5a2c,b=kind?0x2c6134:0x346a30,T_=near?17:10;
  for(let i=0;i<T_;i++){const t=i/T_,rad=(1.75*Math.pow(1-t,.9)+.2)*wide*1.12,y=1+t*4.95*tall,n=Math.max(4,Math.round((near?9:7)*(1-t*.5)));
   for(let j=0;j<n;j++){const an=i*1.9+j*TAU/n+(rn(q++)-.5)*.35,l=rad*(.84+rn(q++)*.28)/2,dir=new V(Math.cos(an),-.34+t*.62+(rn(q++)-.5)*.16,Math.sin(an)).normalize(),side=new V(-Math.sin(an),0,Math.cos(an)),up=side.clone().cross(dir).normalize();if(up.y<0)up.negate();
    for(const roll of near?[.5,-.5]:[.62,-.62]){const w=side.clone().multiplyScalar(Math.cos(roll)).addScaledVector(up,Math.sin(roll)).multiplyScalar(l*.82+.1);L.push([new V(0,y,0).addScaledVector(dir,l),dir.clone().multiplyScalar(l),w,dir.clone().multiplyScalar(.75).add(new V(0,.7,0)).normalize(),rn(q++)<.5?a:b,.78+rn(q++)*.34,2])}}}
  for(const a_ of [0,1.05,2.1]){const r=new V(Math.cos(a_),0,Math.sin(a_)).multiplyScalar(.2*wide);L.push([new V(0,1+5.15*tall,0),new V(0,.55,0),r,new V(0,1,0),b,1,2])}}
 return leafShape(L)
}
function leafTree(kind){
 const K=leafTools();if(!K.near[kind]){bareTree=true;K.trunks[kind]=[()=>spruce(2,1,1,0,0),()=>spruce(2,1.25,.72,0,0),()=>leafy(2,0,0,{w:1.15,trunk:2.5,bark:0x5f4a35,wide:1.15,high:1,leaf:1.05}),()=>leafy(2,0,0,{w:.95,trunk:2.7,bark:0x67503a,wide:.9,high:1.2,leaf:.95}),()=>leafy(2,0,0,{w:.62,trunk:3.3,bark:0xd9d5ca,wide:.62,high:1.45,leaf:.68,birch:true}),()=>scots(2,0,0)][kind]();bareTree=false;K.near[kind]=leafCards(kind,true);K.mid[kind]=leafCards(kind,false)}
 return [K.trunks[kind],K.near[kind],K.mid[kind]]
}
// Ferns, bushes and wild flowers between the trees.
let wild=null;
function growWild(cx,cz){
 if(!G.leaf||!grassMesh.visible){if(wild)for(const o of wild)o.visible=false;return}
 if(!wild){const K=leafTools(),L=[],B=[];for(let i=0;i<9;i++){const a=i*TAU/9+.2*(i%3),d=new V(Math.cos(a),.75-.25*(i%2),Math.sin(a)).normalize(),s=new V(-Math.sin(a),0,Math.cos(a));L.push([d.clone().multiplyScalar(.3),d.clone().multiplyScalar(.36),s.multiplyScalar(.17),new V(d.x*.4,1,d.z*.4).normalize(),0x4d7d33,.95,2])}
  for(let i=0;i<22;i++){const v=1-(i+.5)/22,t=i*2.4,l=Math.sqrt(1-v*v),d=new V(Math.cos(t)*l,v,Math.sin(t)*l),r=new V(-d.z,.2,d.x).normalize();B.push([d.clone().multiplyScalar(.36).add(new V(0,.12,0)),r.multiplyScalar(.21),d.clone().cross(r).normalize().multiplyScalar(.21),d.clone().add(new V(0,.5,0)).normalize(),i%2?0x4b7a31:0x5b8c3a,.7+.35*v,i%3?1:0])}
  const F=[],N=[],C=[],put=(x,y,z,c)=>{F.push(x,y,z);N.push(0,1,0);C.push(...c)};put(-.012,0,0,[.12,.3,.08]);put(.012,0,0,[.12,.3,.08]);put(0,.42,0,[.2,.45,.12]);for(let i=0;i<5;i++){const a=i*TAU/5,b=a+.55,e=a-.55;put(0,.4,0,[1,.85,.25]);put(Math.cos(e)*.085,.44,Math.sin(e)*.085,[1.6,1.6,1.6]);put(Math.cos(b)*.085,.44,Math.sin(b)*.085,[1.6,1.6,1.6])}
  const f=new T.BufferGeometry();f.setAttribute('position',new T.Float32BufferAttribute(F,3));f.setAttribute('normal',new T.Float32BufferAttribute(N,3));f.setAttribute('color',new T.Float32BufferAttribute(C,3));
  wild=[[leafShape(L),K.plants],[leafShape(B),K.plants],[f,grassMesh.material]].map(([g,m],i)=>{const o=new T.InstancedMesh(g,m,i==2?900:420);o.frustumCulled=false;o.receiveShadow=true;o.setColorAt(0,new T.Color(1,1,1));sc.add(o);return o})}
 const n=[0,0,0],M=new T.Matrix4(),q=new T.Quaternion(),up=new V(0,1,0),c=new T.Color(),W=44,st=1.9,i0=Math.floor((cx-W)/st),j0=Math.floor((cz-W)/st),cells=Math.ceil(W*2/st),paved=deckList().length>0,HUES=[0xffffff,0xf2d34a,0xb67be0,0x6f9bf0,0xf08aa8];
 const grow=(k,x,z,s,rot,col)=>{if(n[k]>=wild[k].instanceMatrix.count)return;const y=H(x,z),h=y-sag(x,z),far=Math.hypot(x-cx,z-cz);if(far>W||h<.3||h>26||dugAt(x,z)<-.05||paved&&deckY(x,z)>y||vein(x,z)!='stone')return;const g=globalAt(x,0,z),[wet,cold]=climateAt(g.x,g.y,g.z);if(cold>1.1)return;M.compose(new V(x,y-.03,z),q.setFromAxisAngle(up,rot),new V(1,1,1).multiplyScalar(s*Math.min(1,(W-far)/7)));wild[k].setMatrixAt(n[k],M);wild[k].setColorAt(n[k]++,c.set(col))};
 for(let j=0;j<=cells;j++)for(let i=0;i<=cells;i++){const a=hash3(i0+i,j0+j,21),b=hash3(i0+i,j0+j,22),e=hash3(i0+i,j0+j,23),x=(i0+i+b)*st,z=(j0+j+e)*st,stand=noise3(x*.06+9,z*.06,4);if(a<.34*stand)grow(0,x,z,.8+b*.9,e*6.28,0xffffff);else if(a<.34*stand+.07)grow(1,x,z,.9+e*1.3,b*6.28,0xffffff);
  const field=noise3(x*.045,z*.045+31,8);if(field>.55&&a>.5)for(let m=0;m<3;m++)grow(2,x+(hash3(i,j,40+m)-.5)*1.7,z+(hash3(i,j,50+m)-.5)*1.7,.7+b*.6,m*2,HUES[(field*31+b*1.4|0)%5])}
 wild.forEach((o,k)=>{o.count=n[k];o.visible=n[k]>0;o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true})
}
const nodeKeys=new Map(),STONES=Array.from({length:20},()=>lumpy(ico(rnd(.28,.62),1),.16));
function node(type,x,z,opt={}){const g=new T.Group();g.position.set(x,H(x,z),z);g.userData={type,hp:6};
if(type=='wood'&&G.leaf){opt.kind??=Math.random()*TREES.length|0;const [trunk,near,mid]=leafTree(opt.kind),rot=opt.rot??rnd(0,6.28),s=opt.size??rnd(.8,1.3);for(const [geo,m] of [[trunk,treeMat],[near,leafKit.m]]){const o=mesh(geo,m,0,-.1,0,g);o.rotation.y=rot;o.scale.setScalar(s);if(geo==near){o.userData.mid=mid;o.customDepthMaterial=leafKit.depth}}}
else if(type=='wood'){const m=mesh(TREES[opt.kind??=(Math.random()*TREES.length|0)],treeMat,0,-.1,0,g);m.userData.mid=TREE_LODS[G.view?1:0][opt.kind];m.rotation.y=opt.rot??rnd(0,6.28);m.scale.setScalar(opt.size??rnd(.8,1.3))}
else{const m={stone:rock,iron,copper:cu,helium:he,gold:goldM,platinum:platM}[type];for(let i=0;i<5;i++)mesh(STONES[Math.random()*STONES.length|0],m,rnd(-.5,.5),.18,rnd(-.5,.5),g).rotation.set(rnd(0,3),rnd(0,3),0)}
sc.add(g);nodes.push(g);return g}
// Forests are fixed to the planet. The same trees are drawn from orbit and harvested up close.
const treeCells=new Map();
function treeList(face,ci,cj){
 const key=face+'_'+ci+'_'+cj;let L=treeCells.get(key);if(L)return L;L=[];
 // One possible tree per square of a loose grid, so they never grow into each other.
 for(let k=0;k<900;k++){
  const seed=face*7919+k*4,a=hash3(ci,cj,seed),b=hash3(ci,cj,seed+1),u=-1+(ci+((k%30)+.12+a*.76)/30)/256,v=-1+(cj+((k/30|0)+.12+b*.76)/30)/256,d=cubeDirection(face,u,v),X=d.x*R_EARTH,Y=d.y*R_EARTH,Z=d.z*R_EARTH,home=Math.hypot(X,Z,Y-R_EARTH);
  if(home<14)continue;const luck=hash3(ci,cj,seed+2),h=terrainHeightXYZ(X,Y,Z,R_EARTH);if(h< -.9||h>44)continue;
  const [wet,cold]=climateAt(X,Y,Z),bank=home<240?riverAt(X,Z):null,birch=!!bank&&bank.in<-1.5&&bank.in>-19;let f=forestAt(h,X,Y,Z,wet,cold);if(birch)f=Math.max(f,.92);const lone=wet>.33&&cold<.95?.014:.002;if(luck>(f*.94+(home<170?Math.max(.1,lone):lone))*Math.pow(1+u*u+v*v,-1.5))continue;
  // No trees on cliffs.
  if(h>9){const e=d.clone();e.x+=3/R_EARTH;e.normalize();if(Math.abs(terrainHeightXYZ(e.x*R_EARTH,e.y*R_EARTH,e.z*R_EARTH,R_EARTH)-h)>2.1)continue}
  // Woods grow in stands: mostly one kind, some of its neighbours, and birches along the edges.
  const q=hash3(ci,cj,seed+3),stand=noise3(X*.0061+60,Y*.0061,Z*.0061),mix=q*97%1,needle=cold+h/90+(stand-.5)*.9>.42;
  const kind=birch||f<.5&&f>0&&mix<.4?4:needle?(mix<.18?4:mix<.36?5:stand+(mix-.5)*.3>.56?5:stand<.42?1:0):(mix<.16?0:mix<.32?4:stand>.5?2:3);
  const size=f<.02?1.05+q*.55:(.62+.42*f+q*.55)*(1-smooth(22,44,h)*.45);
  L.push({key:key+'_'+k,k,d,h,size,rot:q*40,kind})
 }
 if(treeCells.size>110)treeCells.delete(treeCells.keys().next().value);treeCells.set(key,L);return L
}
function cellOf(d,n=512){const {x,y,z}=d,a=Math.abs(x),b=Math.abs(y),c=Math.abs(z);let f,u,v;
 if(a>=b&&a>=c){f=x>0?0:1;u=x>0?-z/a:z/a;v=y/a}else if(b>=c){f=y>0?2:3;u=x/b;v=y>0?-z/b:z/b}else{f=z>0?4:5;u=z>0?x/c:-x/c;v=y/c}
 const q=t=>Math.max(0,Math.min(n-1,Math.floor((t+1)*n/2)));return [f,q(u),q(v)]}
const onRamp=p=>RAMP[Math.max(0,Math.min(200,Math.round((p.z+160)/1.6)))*201+Math.max(0,Math.min(200,Math.round((p.x+160)/1.6)))]>0;
function syncTrees(){syncWoods();syncOres()}
function syncWoods(){
 const alive=new Set(nodes),here=globalAt(0,0,0).normalize(),edge=Math.cos(156/R_EARTH),taken=new Set();for(const [k,n] of nodeKeys)if(!alive.has(n))nodeKeys.delete(k);
 for(const o of objs)for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)taken.add(Math.round(o.position.x/2.6+i)+','+Math.round(o.position.z/2.6+j));
 if(moon)return;const cells=new Map();
 for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){const c=cellOf(globalAt(i*52,0,j*52).normalize());cells.set(c.join(),c)}
 const want=new Set();let gone=false;
 for(const c of cells.values())for(const t of treeList(...c)){
  if(t.d.dot(here)<edge)continue;const p=localAt(t.d.clone().multiplyScalar(R_EARTH+t.h));if(Math.hypot(p.x,p.y,p.z)>=150)continue;want.add(t.key);
  if(S.cut?.[t.key]||nodeKeys.has(t.key)||treeOnDeck(t)||onRamp(p)||taken.has(Math.round(p.x/2.6)+','+Math.round(p.z/2.6)))continue;
  const n=node('wood',p.x,p.z,t);n.userData.global=globalAt(p.x,n.position.y,p.z).toArray();n.userData.key=t.key;nodeKeys.set(t.key,n)
 }
 for(const [k,n] of nodeKeys)if(!want.has(k)&&!n.userData.depleted){sc.remove(n);alive.delete(n);nodeKeys.delete(k);gone=true}
 if(gone)nodes=nodes.filter(n=>alive.has(n)||n.userData.key&&want.has(n.userData.key))
}
// ---- Rocks and ore belong to the planet too, and are gone for good once they are used up. S.ore keeps what is left of the ones you have worked on.
const oreCells=new Map(),oreKeys=new Map(),RICH={stone:6,iron:16,copper:16,helium:10,gold:8,platinum:8};
function oreList(w,f,ci,cj){
 const W=WORLDS[w],r=W.r,n=oreSide(r),key=W.name+'_'+f+'_'+ci+'_'+cj;let L=oreCells.get(key);if(L)return L;L=[];
 const luck=k=>hash3(ci+f*4099,cj+77,k*4+1),add=(type,k,a,b)=>{const d=cubeDirection(f,-1+2*(ci+a)/n,-1+2*(cj+b)/n),h=terrainHeightXYZ(d.x*r,d.y*r,d.z*r,r);if(!w&&(h<-1.4||Math.hypot(d.x*r,d.z*r,(d.y-1)*r)<14))return;L.push({key:key+'_'+k,type,d,h})};
 const patch=(type,k,n)=>{const a=.2+luck(k)*.6,b=.2+luck(k+1)*.6;for(let i=0;i<n;i++)add(type,k+i,a+(luck(k+2+i*2)-.5)*.3,b+(luck(k+3+i*2)-.5)*.3)};
 const rocks=w?2:4;for(let k=0;k<rocks;k++)if(luck(k)<(w?.6:.55))add('stone',k,luck(10+k),luck(20+k));
 const q=luck(30),many=2+(luck(31)*2|0);
 if(w){if(q<.18)patch('iron',40,many);else if(q<.24)patch('platinum',40,many);else if(q<.27)patch('gold',40,many);if(luck(32)<(W.name=='Aurora'?.85:.4))patch('helium',60,W.name=='Aurora'?3:many)}else if(q<.12)patch('iron',40,many);else if(q<.28)patch('copper',40,many);else if(q<.31)patch('gold',40,many);else if(q<.32)patch('platinum',40,many);
 // The first base always has some of each a short walk away.
 if(!w&&f==2&&ci==n>>1&&cj==n>>1){let k=100;for(const [type,far,count] of [['iron',55,3],['copper',48,3],['iron',95,3],['copper',105,3],['stone',24,2],['stone',38,2],['gold',122,2]])for(let t=0;t<40;t++){
  const a=hash3(k,t,5)*TAU,x=Math.cos(a)*far,z=Math.sin(a)*far,at=i=>new V(x+(hash3(k,i,8)-.5)*11,r,z+(hash3(k,i,9)-.5)*11).normalize(),hs=[...Array(count).keys()].map(i=>{const d=at(i);return terrainHeightXYZ(d.x*r,d.y*r,d.z*r,r)});
  if(Math.min(...hs)<-.6)continue;hs.forEach((h,i)=>L.push({key:'home_'+(k+i),type,d:at(i),h}));k+=10;break}}
 if(oreCells.size>160)oreCells.delete(oreCells.keys().next().value);oreCells.set(key,L);return L
}
const oreSide=r=>Math.max(8,2*Math.round(r/60));
function syncOres(){
 const w=here,r=surfaceR,n=oreSide(r),up=globalAt(0,0,0).normalize(),cells=new Map(),want=new Set(),drop=new Set();
 for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){const c=cellOf(globalAt(i*38,0,j*38).normalize(),n);cells.set(c.join(),c)}
 if(!w)cells.set('home',cellOf(new V(1e-9,1,1e-9),n));
 for(const [k,o] of oreKeys)if(!nodes.includes(o))oreKeys.delete(k);
 for(const c of cells.values())for(const t of oreList(w,...c)){
  if(t.d.dot(up)<.5)continue;const p=localAt(t.d.clone().multiplyScalar(r+t.h));if(Math.hypot(p.x,p.z)>=150)continue;want.add(t.key);const left=S.ore?.[t.key]??RICH[t.type];
  if(left<=0||oreKeys.has(t.key)||objs.some(o=>Math.abs(o.position.x-p.x)<1.8&&Math.abs(o.position.z-p.z)<1.8)||deckY(p.x,p.z)>H(p.x,p.z)||onRamp(p))continue;
  const o=node(t.type,p.x,p.z);Object.assign(o.userData,{global:globalAt(p.x,o.position.y,p.z).toArray(),key:t.key,hp:left,size:t.type=='stone'?1:1.35});o.scale.setScalar(o.userData.size);oreKeys.set(t.key,o)
 }
 for(const c of localCaves)c.ore.forEach(([u,v,type],i)=>{
  const p=localAt(c.at(u,v).setLength(surfaceR)),key='cave_'+c.key+'_'+i,left=S.ore?.[key]??RICH[type];if(Math.hypot(p.x,p.z)>=150)return;want.add(key);if(left<=0||oreKeys.has(key)||!overCave(p.x,p.z))return;
  const o=node(type,p.x,p.z);Object.assign(o.userData,{key,hp:left,size:1.1,den:true});o.position.y=nodeY(o);o.userData.global=globalAt(p.x,o.position.y,p.z).toArray();o.scale.setScalar(1.1);oreKeys.set(key,o)});
 for(const [k,o] of oreKeys)if(!want.has(k)){sc.remove(o);drop.add(o);oreKeys.delete(k)}
 if(drop.size)nodes=nodes.filter(o=>!drop.has(o))
}
// ---- Runways. A piece is 14 m wide and 20 m long, and its position is the middle of its top.
// Each one can slope a little, and gravel banks at its sides reach down to the ground.
let decks=null,mateDecks=[];
function deckOf(id,world,p,q,tilt,mine){const w=WORLDS[world];return {id,body:w.name,r:w.r,p,q,inv:q.clone().invert(),slope:Math.tan(tilt||0),mine}}
function placedQ(e){return e[9]?new T.Quaternion().fromArray(e[9]):new T.Quaternion().fromArray(S.frames?.[WORLDS[e[5]||0].name]||[0,0,0,1]).multiply(new T.Quaternion().setFromAxisAngle(new V(0,1,0),e[4]))}
function placedP(e){return e[8]?new V().fromArray(e[8]):new V(e[1],e[2]+WORLDS[e[5]||0].r,e[3]).applyQuaternion(new T.Quaternion().fromArray(S.frames?.[WORLDS[e[5]||0].name]||[0,0,0,1]))}
let deckCount=-1;
function deckList(){
 if(decks&&deckCount==S.placed.length)return decks;deckCount=S.placed.length;
 decks=S.placed.filter(e=>RUNWAY.includes(e[0])).map(e=>deckOf(e[0],e[5]||0,placedP(e),placedQ(e),e[10],true)).concat(mateDecks);return decks
}
// Height of a runway or its bank above the sphere in one direction, or -Infinity. With flat only the top counts.
function deckAt(body,dir,flat){
 let top=-Infinity;const L=deckList();if(!L.length)return top;
 for(const d of L){if(d.body!=body)continue;const x=dir.x*d.r-d.p.x,y=dir.y*d.r-d.p.y,z=dir.z*d.r-d.p.z;if(x*x+y*y+z*z>1600)continue;
  const l=new V(x,y,z).applyQuaternion(d.inv),ox=Math.max(0,Math.abs(l.x)-RW_W),oz=Math.max(0,Math.abs(l.z)-RW_L),out=Math.max(ox,oz);if(out>(flat?.3:10))continue;
  l.y=-Math.max(-RW_L,Math.min(RW_L,l.z))*d.slope-out*.5;top=Math.max(top,l.applyQuaternion(d.q).add(d.p).length()-d.r)}
 return top
}
// The same for the build area around you.
function deckY(x,z,flat){
 if(!deckList().length)return -Infinity;const dir=globalAt(x,H(x,z),z).normalize(),h=deckAt(WORLDS[here].name,dir,flat);
 return h>-1e6?localAt(dir.multiplyScalar(surfaceR+h)).y:-Infinity
}
// The land under and beside a runway is cut away where it is too high. Nothing is saved: without the runway it is as before.
function gradeLand(){
 const L=deckList().filter(d=>d.body==WORLDS[here].name);if(!L.length)return;
 for(const d of L){const c=localAt(d.p);if(c.y< -60||Math.hypot(c.x,c.z)>250)continue;const q=frame.clone().invert().multiply(d.q).invert(),l=new V();
  const i0=Math.max(0,Math.floor((c.x-19+160)/1.6)),i1=Math.min(200,Math.ceil((c.x+19+160)/1.6)),j0=Math.max(0,Math.floor((c.z-19+160)/1.6)),j1=Math.min(200,Math.ceil((c.z+19+160)/1.6));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*201+i,x=-160+i*1.6,z=-160+j*1.6,h=H0(x,z);l.set(x-c.x,h-c.y,z-c.z).applyQuaternion(q);
   const out=Math.max(0,Math.abs(l.x)-RW_W-1.8,Math.abs(l.z)-RW_L-1.8);if(out>5)continue;const top=-Math.max(-RW_L,Math.min(RW_L,l.z))*d.slope-.35+out*1.1,cut=top-l.y;if(cut<D[k])D[k]=cut}}
}
// From far away the land is drawn coarsely, so all pieces are drawn a little higher, by the same amount.
let liftT=0;function liftDecks(){
 if(!deckList().length||(liftT=(liftT+1)%6))return;const L=[...objs.filter(o=>o.userData.deck),...mateDeckObjs],at=new V();let near=1e9;
 for(const o of L)near=Math.min(near,o.getWorldPosition(at).distanceTo(cam.position));const y=Math.max(0,Math.min(4,(near-160)*.012));for(const o of L)o.userData.deck.position.y=y
}
let mateDeckObjs=[];
const surfaceY=(x,z)=>Math.max(H(x,z),deckY(x,z));
function runwayModel(shell,end){
 const g=new T.Group();shell.add(g);shell.userData.deck=g;
 const top=mat(0x3c4046,{flatShading:false,roughness:.95,fog:false}),line=mat(0xf0f0ea,{roughness:.8,fog:false}),bank=mat(0x7b7468,{roughness:1,fog:false}),edge=mat(0x8d9196,{fog:false}),W=RW_W,L=RW_L;
 mesh(box(W*2,.2,L*2),top,0,-.1,0,g);
 // The bank: straight under the top, wider towards the ground.
 const b=new T.CylinderGeometry(Math.SQRT1_2,Math.SQRT1_2,5,4,1);b.rotateY(Math.PI/4);const a=b.attributes.position;
 for(let i=0;i<a.count;i++){const low=a.getY(i)<0?10:0;a.setX(i,Math.sign(a.getX(i))*(Math.abs(a.getX(i))<1e-4?0:W+low));a.setZ(i,Math.sign(a.getZ(i))*(Math.abs(a.getZ(i))<1e-4?0:L+low))}
 b.computeVertexNormals();mesh(b,bank,0,-2.53,0,g);
 for(const s of [-1,1]){mesh(box(.22,.02,L*2),line,s*(W-.7),.012,0,g);mesh(box(.3,.1,L*2),edge,s*(W-.15),.02,0,g)}
 if(end){for(let i=0;i<8;i++)mesh(box(.85,.02,7),line,-4.9+i*1.4,.012,L-5,g);mesh(box(.4,.02,5),line,0,.012,-L+4,g)}
 else for(const z of [-5,5])mesh(box(.4,.02,5.5),line,0,.012,z,g);
 // Edge lights shine by themselves, so a long runway costs no extra lamps.
 for(const s of [-1,1])for(const z of [-5,5]){mesh(cyl(.07,.09,.2,8),dark,s*(W-.15),.15,z,g);mesh(new T.SphereGeometry(.12,10,8),runwayGlow,s*(W-.15),.3,z,g)}
 if(end)for(const x of [-5,-3,-1,1,3,5])mesh(new T.SphereGeometry(.12,10,8),runwayGreen,x,.08,L-.3,g)
}
const runwayGlow=new T.MeshBasicMaterial({color:0xfff0b8,fog:false}),runwayGreen=new T.MeshBasicMaterial({color:0x55ff88,fog:false});
// Where a new piece goes: at the end of a runway you point near, or on open ground. It follows the land gently.
let deckWhy='';
function aimRunway(p){
 const L=objs.filter(o=>RUNWAY.includes(o.userData.id)),R0=.1,why=t=>{deckWhy=t;return null};deckWhy='';
 let snap=null,near=9;
 for(const o of L){const q=o.quaternion,sl=Math.tan(o.userData.tilt||0);for(const s of [-1,1]){const f=new V(0,0,s).applyQuaternion(q),at=o.position.clone().addScaledVector(f,RW_L);at.y-=s*RW_L*sl;const mid=at.clone().addScaledVector(f,4),d=Math.hypot(mid.x-p.x,mid.z-p.z);
  if(d<near&&!L.some(k=>k!==o&&Math.hypot(k.position.x-at.x-f.x*RW_L,k.position.z-at.z-f.z*RW_L)<6)){near=d;snap={at,f,slope:-s*sl}}}}
 // Forward is the direction in which the piece is laid.
 const flip=Math.cos(rot)<-.5,f=snap?snap.f.clone():new V(-Math.sin(rot),0,-Math.cos(rot));f.y=0;f.normalize();const side=new V(-f.z,0,f.x),c=snap?snap.at.clone().addScaledVector(f,RW_L):p.clone();
 if(Math.abs(c.x)>146||Math.abs(c.z)>146)return why('Too far away. Walk closer');
 const low=[],G=(u,v)=>{const x=c.x+f.x*u+side.x*v,z=c.z+f.z*u+side.z*v,h=H0(x,z),w=moon?-1e4:SEA+sag(x,z)+.5;low.push([u,h]);return Math.max(h+R0,w)};
 const rows=[];for(let u=-RW_L;u<=RW_L;u+=2.5){let m=-1e9;for(const v of [-7,-3.5,0,3.5,7])m=Math.max(m,G(u,v));rows.push([u,m])}const cut=m=>Math.max(m-RW_CUT,moon?-1e9:SEA+sag(c.x,c.z)+.5);
 let y0,sl;
 if(snap){y0=snap.at.y;let need=-RW_S;for(const [u,m] of rows)if(u>-RW_L)need=Math.max(need,(cut(m)-y0)/(u+RW_L));sl=Math.max(need,Math.min(snap.slope+RW_K,RW_S,Math.max(-RW_S,snap.slope-RW_K,(rows[rows.length-1][1]-y0)/(2*RW_L))));
  if(sl>RW_S||sl>snap.slope+RW_K+.001&&need>snap.slope+RW_K)return why('Too steep here. Turn the runway or pick flatter land')}
 else{y0=rows[0][1];sl=Math.max(-.05,Math.min(.05,(rows[rows.length-1][1]-y0)/(2*RW_L)));let lift=0;for(const [u,m] of rows)lift=Math.max(lift,cut(m)-(y0+sl*(u+RW_L)));if(lift>2)return why('Too steep here. Press R to turn it, or pick flatter land');y0+=lift}
 if(low.some(([u,h])=>y0+sl*(u+RW_L)-h>4.6))return why('Too high above the ground here');
 c.y=y0+sl*RW_L;
 for(const o of objs){if(o.userData.e[11]&&false)continue;const d=o.position.clone().sub(c),a=Math.abs(d.dot(f)),b=Math.abs(d.x*side.x+d.z*side.z),rw=RUNWAY.includes(o.userData.id);if(a<(rw?17:RW_L+.6)&&b<(rw?13:RW_W+.6))return why(rw?'It overlaps another runway piece':'Something is in the way')}
 let r=Math.atan2(-f.x,-f.z),t=Math.atan(sl);
 // Turning a snapped piece half around swaps which end carries the stripes.
 const back=snap&&hot[sel]=='runway end'?!flip:snap&&flip;if(back){r+=Math.PI;t=-t}
 return {p:c,r,t}
}
// Trees never stand on a runway, near or far.
const treeOnDeck=t=>deckAt('Earth',t.d,true)>-1e6;
function clearDecks(L){
 for(const d of L){if(d.body!='Earth')continue;const cells=new Map();for(const [x,z] of [[0,0],[-9,-12],[9,-12],[-9,12],[9,12]]){const c=cellOf(new V(x,0,z).applyQuaternion(d.q).add(d.p).normalize());cells.set(c.join(),c)}
  for(const c of cells.values())for(const t of treeList(...c))if(treeOnDeck(t)){hideFarTree(t.key);const n=nodeKeys.get(t.key);if(n){sc.remove(n);nodeKeys.delete(t.key);const i=nodes.indexOf(n);if(i>=0)nodes.splice(i,1)}}}
 if(!deckList().length)return;
 for(const n of [...nodes])if(deckY(n.position.x,n.position.z,true)>-1e6){sc.remove(n);nodes.splice(nodes.indexOf(n),1);if(n.userData.key)nodeKeys.delete(n.userData.key)}
}
// Pieces in one line count as one runway.
let stripCache=null,stripFor=null;
function runwayList(){
 const L=deckList();if(stripFor===L)return stripCache;stripFor=L;const left=new Set(L),out=[],num={};
 for(const d of L){if(!left.has(d))continue;left.delete(d);const G=[d],f=new V(0,0,1).applyQuaternion(d.q);
  for(let i=0;i<G.length;i++)for(const k of [...left])if(k.body==d.body&&k.mine==d.mine&&k.p.distanceTo(G[i].p)<RW_L*2+1.5&&Math.abs(new V(0,0,1).applyQuaternion(k.q).dot(new V(0,0,1).applyQuaternion(G[i].q)))>.98){left.delete(k);G.push(k)}
  G.sort((a,b)=>a.p.dot(f)-b.p.dot(f));const tip=(k,s)=>{const a=new V(0,0,1).applyQuaternion(k.q).dot(f)*s>0?1:-1;return new V(0,-a*RW_L*k.slope,a*RW_L).applyQuaternion(k.q).add(k.p)};
  const n=num[d.body]=(num[d.body]||0)+1;out.push({body:d.body,p:G[G.length>>1].p,ends:[tip(G[0],-1),tip(G[G.length-1],1)],length:G.length*RW_L*2,name:(d.body=='Earth'?'':d.body+' ')+(d.mine?'Runway ':'Friend’s runway ')+n})}
 return stripCache=out
}
// placeable things
const NAME=i=>TECH[i]?TECH[i][0]:i;
const PARTS={wall:{wood:4},block:{stone:4},lamp:{iron:3,copper:2},chest:{wood:10},
hull:{iron:5},nose:{iron:5},tank:{iron:10,copper:5},engine:{iron:20,copper:10},'oxygen pump':{copper:10,iron:5},cockpit:{iron:15,copper:15},'service arm':{iron:15,copper:10}};
Object.assign(PARTS,{
 'ship wall':{iron:5},floor:{iron:4},partition:{iron:3},window:{iron:3,copper:2},
 'control lever':{iron:3,copper:3},antenna:{iron:4,copper:5},
 'guidance core':{iron:8,copper:8},'pilot seat':{iron:5,wood:4},
 light:{copper:3,iron:2},battery:{iron:5,copper:5},
 'station core':{iron:90,copper:40},'hab module':{iron:45,copper:20},
 'solar array':{iron:25,copper:35},'cargo module':{iron:30,copper:15},'tracking module':{iron:45,copper:50},
 'light engine':{iron:12,copper:6},'heavy engine':{iron:40,copper:20},
 'probe core':{iron:12,copper:12},'science sensor':{iron:8,copper:8},
 beam:{iron:5},ceiling:{iron:4},hatch:{iron:8,copper:2},rack:{iron:6},
 junction:{copper:5,iron:2},screen:{copper:6,iron:3},'ceiling light':{copper:4},
 radiator:{iron:8,copper:4},'solar panel':{copper:12,iron:6},
 'reserve battery':{iron:8,copper:8},'reaction wheel':{iron:10,copper:6},
 'docking collar':{iron:12,copper:6},'payload rack':{iron:8},'access ladder':{iron:5}
});
const tankSpec={
 tank:{height:1,cap:20,fuel:'fuel'},
 'mini tank':{height:1,cap:8,fuel:'fuel'},
 'large tank':{height:2,cap:42,fuel:'fuel'},
 'jumbo tank':{height:3,cap:70,fuel:'fuel'},
 'hydrogen tank':{height:2,cap:36,fuel:'hydrogen'},
 'xenon tank':{height:1,cap:16,fuel:'xenon'}
};
const engineSpec={
 engine:{thrust:20,rate:.55,fuel:'fuel'},'light engine':{thrust:9,rate:.24,fuel:'fuel'},
 'heavy engine':{thrust:44,rate:1.5,fuel:'fuel'},
 'thermal drive':{thrust:30,rate:.5,fuel:'hydrogen'},
 'efficient drive':{thrust:16,rate:.17,fuel:'hydrogen'},
 'ion drive':{thrust:3.5,rate:.028,fuel:'xenon'}
};
Object.assign(PARTS,{
 'mini tank':{iron:5,copper:2},'large tank':{iron:18,copper:8},'jumbo tank':{iron:30,copper:12},
 'hydrogen tank':{iron:22,copper:12},'xenon tank':{iron:10,copper:10},
 'thermal drive':{iron:40,copper:20},'efficient drive':{iron:30,copper:25},'ion drive':{iron:25,copper:30}
});
const SHIP=['hull','nose','tank','engine','oxygen pump','cockpit','service arm','ship wall','floor','partition','window','control lever','antenna','guidance core','pilot seat','light','battery','station core','hab module','solar array','cargo module','tracking module','light engine','heavy engine','probe core','science sensor','beam','ceiling','hatch','rack','junction','screen','ceiling light','radiator','solar panel','reserve battery','reaction wheel','docking collar','payload rack','access ladder',...Object.keys(tankSpec).filter(k=>k!='tank'),...Object.keys(engineSpec).filter(k=>!['engine','light engine','heavy engine'].includes(k))];
Object.assign(tankSpec,{'solid motor':{height:2,cap:5,fuel:'solid'},'large solid motor':{height:3,cap:8,fuel:'solid'}});
Object.assign(engineSpec,{'solid motor':{thrust:24,rate:1,fuel:'solid'},'large solid motor':{thrust:24,rate:1,fuel:'solid'}});
Object.assign(PARTS,{fins:{iron:5},'instrument nose':{iron:6,copper:10},'solid motor':{iron:8},'large solid motor':{iron:14,copper:4},camera:{copper:6,iron:4},'landing leg':{iron:8},jetpack:{iron:20,copper:15,wood:10},
 'spaceplane cockpit':{iron:25,copper:25,helium:3},'light cockpit':{iron:20,copper:15},'plane fuselage':{iron:20,copper:8},'hybrid engine':{iron:45,copper:30,helium:5},'left delta wing':{iron:18,copper:6},'right delta wing':{iron:18,copper:6},'tail fin':{iron:10},'landing gear':{iron:12},
 'jet engine':{iron:35,copper:20},'large plane fuselage':{iron:34,copper:14},'left swept wing':{iron:30,copper:10},'right swept wing':{iron:30,copper:10},'left canard':{iron:8,copper:3},'right canard':{iron:8,copper:3},tailplane:{iron:16,copper:4},'air brake':{iron:10,copper:4},'heavy landing gear':{iron:24,copper:4},
 'boat bow':{wood:20,iron:4},'boat hull':{wood:18,iron:4},'boat helm':{wood:18,iron:8,copper:6},'electric motor':{iron:18,copper:22},'marine battery':{iron:10,copper:20},'ship bow':{iron:40,wood:20},'ship hull':{iron:45,wood:20},'ship bridge':{iron:60,wood:20,copper:20},'ship engine':{iron:70,copper:80},'recovery crane':{iron:90,copper:25}});
// Parts two blocks wide: half width, height, and weight in part units.
const BIG={'titan engine':[1,2,10],'wide tank':[1,2,8],'wide jumbo tank':[1,4,16],'wide adapter':[1,1,2],'wide decoupler':[1,.4,2],'wide heat shield':[1,.5,3],'space capsule':[1,2,4]};
Object.assign(PARTS,{'titan engine':{iron:140,copper:70},'wide tank':{iron:70,copper:28},'wide jumbo tank':{iron:130,copper:50},'wide adapter':{iron:16},'wide decoupler':{iron:30,copper:10},'wide heat shield':{stone:60,iron:28},'space capsule':{iron:70,copper:55}});
Object.assign(tankSpec,{'methalox tank':{height:2,cap:42,fuel:'methalox'},'jumbo methalox tank':{height:3,cap:70,fuel:'methalox'},'wide methalox tank':{height:4,cap:260,fuel:'methalox'}});
Object.assign(engineSpec,{'methalox engine':{thrust:32,rate:.77,fuel:'methalox'},'methalox vacuum engine':{thrust:15,rate:.29,fuel:'methalox'},'wide methalox engine':{thrust:155,rate:5.5,fuel:'methalox'}});
Object.assign(tankSpec,{'hydrolox tank':{height:2,cap:44,fuel:'hydrolox'},'jumbo hydrolox tank':{height:3,cap:72,fuel:'hydrolox'}});Object.assign(engineSpec,{'hydrolox engine':{thrust:27,rate:.52,fuel:'hydrolox'}});
Object.assign(PARTS,{'hydrolox tank':{iron:26,copper:10},'jumbo hydrolox tank':{iron:40,copper:15},'hydrolox engine':{iron:45,copper:35,gold:2},'mining drill':{iron:35,copper:15,gold:3}});SHIP.push('hydrolox tank','jumbo hydrolox tank','hydrolox engine','mining drill');
Object.assign(PARTS,{'methalox tank':{iron:24,copper:6},'jumbo methalox tank':{iron:38,copper:10},'wide methalox tank':{iron:150,copper:50},'methalox engine':{iron:45,copper:30},'methalox vacuum engine':{iron:30,copper:30},'wide methalox engine':{iron:170,copper:110}});
BIG['wide methalox engine']=[1,2,9];BIG['wide methalox tank']=[1,4,16];SHIP.push('methalox tank','jumbo methalox tank','methalox engine','methalox vacuum engine');
// A small Starship and its booster, big probe cores, and a decoupler for the side of a craft.
Object.assign(BIG,{'wide probe core':[1,1,3],'wide guidance core':[1,1,4],'starship nose':[1,3,7],'starship tank':[1,4,15],'starship engines':[1,2,9],'grid fins':[1,1,2],'booster engines':[1,2,13]});
Object.assign(PARTS,{'wide probe core':{iron:50,copper:55},'wide guidance core':{iron:60,copper:80},'starship nose':{iron:320,copper:180,stone:120,platinum:2},'starship tank':{iron:360,copper:110,stone:120},'starship engines':{iron:450,copper:320,stone:60,gold:8,platinum:3},'grid fins':{iron:150,copper:40},'booster engines':{iron:800,copper:480,gold:15,platinum:6}});
tankSpec['starship tank']={height:4,cap:240,fuel:'methalox'};Object.assign(engineSpec,{'starship engines':{thrust:300,rate:7.8,fuel:'methalox'},'booster engines':{thrust:540,rate:18.5,fuel:'methalox'}});
// Solid boosters carry their own propellant. Once lit they burn to the end. m is the weight of the propellant.
const SOLIDS={'solid booster':{thrust:46,time:22,m:.55,wood:50,stone:18},'wide solid booster':{thrust:235,time:32,m:4,wood:320,stone:120}};BIG['wide solid booster']=[1,8,18];
Object.assign(PARTS,{'solid booster':{iron:30,copper:6},'wide solid booster':{iron:210,copper:40}});SHIP.push('solid booster');
const solidsOf=set=>set.filter(o=>SOLIDS[o.userData.id]),grainOf=o=>o.userData.grain??1,solidMass=set=>set.reduce((a,o)=>a+(SOLIDS[o.userData.id]?SOLIDS[o.userData.id].m*grainOf(o):0),0);
// A booster over a decoupler waits until that decoupler is gone, like an engine does.
const solidsDue=set=>{const D=set.filter(o=>isDecoupler(o.userData.id));return solidsOf(set).filter(e=>!D.some(d=>d.position.y<e.position.y-.2&&Math.hypot(d.position.x-e.position.x,d.position.z-e.position.z)<(BIG[d.userData.id]?2.4:.7)))};
const STARSHIP=['starship nose','starship tank','starship engines','grid fins','booster engines'],TILED=['starship nose','starship tank','starship engines'],BIG_CORES=['wide probe core','wide guidance core'];
tankSpec['wide tank']={height:2,cap:130,fuel:'fuel'};tankSpec['wide jumbo tank']={height:4,cap:260,fuel:'fuel'};engineSpec['titan engine']={thrust:130,rate:5.8,fuel:'fuel'};SHIP.push(...Object.keys(BIG));
// Probe parts, half the size of the others: half width, height, weight in part units, the part it works like, and how much of that part it is worth.
const SMALL={'small probe core':[.25,.5,.25,'probe core',1],'probe battery':[.25,.5,.15,'battery',.4],'probe antenna':[.25,.5,.1,'antenna',.5],'probe tank':[.25,.5,.25,'tank',1],'probe engine':[.25,.5,.35,'engine',1],
 'probe solar panel':[.25,.5,.1,'solar panel',.4],'probe sensor':[.25,.5,.15,'science sensor',1],'probe parachute':[.25,.5,.2,'parachute',.4],'probe decoupler':[.25,.25,.1,'decoupler',1],'probe heat shield':[.25,.25,.25,'heat shield',.4],'radial decoupler':[.15,.5,.1,'decoupler',1]};
// Parts that hang on the side of a craft. Their back turns to whatever they are put on.
Object.assign(SMALL,{'radial antenna':[.25,.5,.1,'antenna',1],'radial battery':[.25,.5,.3,'battery',.6],'radial solar panel':[.25,.5,.15,'solar panel',.6],'radial parachute':[.25,.5,.3,'parachute',.7],'radial sensor':[.25,.5,.15,'science sensor',1],'radial tank':[.25,.5,.35,'tank',1]});
const RADIAL=Object.keys(SMALL).filter(id=>id.startsWith('radial '));Object.assign(PARTS,{'radial antenna':{iron:4,copper:5},'radial battery':{iron:3,copper:4},'radial solar panel':{copper:7,iron:3},'radial parachute':{wood:14,iron:3},'radial sensor':{iron:4,copper:5},'radial tank':{iron:4,copper:2},'radial decoupler':{iron:8,copper:3}});
Object.assign(PARTS,{'small probe core':{iron:6,copper:8},'probe battery':{iron:2,copper:2},'probe antenna':{iron:2,copper:2},'probe tank':{iron:2,copper:1},'probe engine':{iron:6,copper:4},'probe solar panel':{copper:5,iron:2},'probe sensor':{iron:3,copper:4},'probe parachute':{wood:8,iron:1},'probe decoupler':{iron:4,copper:2},'probe heat shield':{stone:7,iron:3}});
tankSpec['probe tank']={height:.5,cap:2,fuel:'fuel'};tankSpec['radial tank']={height:.5,cap:4,fuel:'fuel'};engineSpec['probe engine']={thrust:4.5,rate:.12,fuel:'fuel'};SHIP.push(...Object.keys(SMALL));
// Decouplers and heat shields from before they became thinner. They cannot be made any more, and go back into the bag as thin ones.
const TALL=['decoupler','wide decoupler','probe decoupler','radial decoupler','heat shield','wide heat shield','probe heat shield'].map(id=>'tall '+id),plainId=id=>TALL.includes(id)?id.slice(5):id;
for(const id of TALL)Object.defineProperty(PARTS,id,{value:PARTS[plainId(id)]||(/heat/.test(id)?{stone:20,iron:10}:{iron:12,copper:4})});SHIP.push(...TALL);RADIAL.push('tall radial decoupler');BIG['tall wide decoupler']=[1,1,2];BIG['tall wide heat shield']=[1,1,3];SMALL['tall probe heat shield']=[.25,.5,.25,'heat shield',.4];
SMALL['tall probe decoupler']=SMALL['tall radial decoupler']=[.25,.5,.1,'decoupler',1];
const LIKE={'tall heat shield':'heat shield','tall wide heat shield':'wide heat shield','tall decoupler':'decoupler','tall wide decoupler':'wide decoupler','wide probe core':'probe core','wide guidance core':'guidance core','starship nose':'space capsule','light cockpit':'spaceplane cockpit'},kin=id=>LIKE[id]??SMALL[id]?.[3]??id,worth=id=>SMALL[id]?.[4]??1;
const partH=id=>id=='solid booster'?4:id=='decoupler'?.3:id=='heat shield'?.4:SMALL[id]?.[1]??BIG[id]?.[1]??tankSpec[id]?.height??1,partHalf=id=>SMALL[id]?.[0]??BIG[id]?.[0]??.5,partUnits=id=>id=='camera'?0:id=='decoupler'||id=='heat shield'?1:id=='landing leg'?.25:id=='solid booster'?2.4:PLANE_UNITS[id]??SMALL[id]?.[2]??BIG[id]?.[2]??partH(id);
const isDecoupler=id=>kin(id)=='decoupler'||kin(id)=='wide decoupler',isShield=o=>['heat shield','wide heat shield'].includes(kin(o.userData.id)),shieldOf=id=>kin(id)=='wide heat shield'?2:kin(id)=='heat shield'?worth(id):0;
const BOAT_PARTS=['boat bow','boat hull','boat helm','electric motor','marine battery'];const BIG_BOAT=['ship bow','ship hull','ship bridge','ship engine','recovery crane'];BOAT_PARTS.push(...BIG_BOAT);SHIP.push(...BOAT_PARTS);BIG['ship bow']=[1.5,1.4,4];BIG['ship hull']=[1.5,1.4,4];BIG['ship bridge']=[1.5,4,5];BIG['ship engine']=[1.5,2.4,6];BIG['recovery crane']=[1.5,1.4,5];
const isHelm=id=>id=='boat helm'||id=='ship bridge',motorOf=id=>id=='electric motor'?1:id=='ship engine'?4:0;
tankSpec['plane fuselage']={height:1,cap:17,fuel:'fuel'};engineSpec['hybrid engine']={thrust:20,rate:.45,fuel:'fuel'};
tankSpec['large plane fuselage']={height:1,cap:32,fuel:'fuel'};engineSpec['jet engine']={thrust:17,rate:.055,fuel:'fuel'};
const LIGHT_PARTS=['light cockpit','plane fuselage','jet engine','left delta wing','right delta wing','tail fin','landing gear','wing panel','propeller'],PLANE_PARTS=['light cockpit','spaceplane cockpit','plane fuselage','large plane fuselage','hybrid engine','jet engine','left delta wing','right delta wing','left swept wing','right swept wing','left canard','right canard','tail fin','tailplane','air brake','landing gear','heavy landing gear'];
// Lift of each wing, compared with a delta wing, and its side: -1 left, 1 right.
const LIFT={'left delta wing':[1,-1],'right delta wing':[1,1],'left swept wing':[1.7,-1],'right swept wing':[1.7,1],'left canard':[.4,-1],'right canard':[.4,1]},BACK_ENGINES=['hybrid engine','jet engine'],TAILS=['tail fin','tailplane'],
 PLANE_UNITS={'jet engine':.9,'large plane fuselage':1.6,'left swept wing':1.4,'right swept wing':1.4,'left canard':.35,'right canard':.35,'air brake':.3,'heavy landing gear':1.5};SHIP.push(...PLANE_PARTS);
const RUNWAY=['runway','runway end'],RW_W=7,RW_L=10,RW_S=.1,RW_K=.05,RW_CUT=3,RW_CONCRETE=TECH.findIndex(t=>t[0]=='Concrete');Object.assign(PARTS,{runway:{stone:12,iron:1},'runway end':{stone:12,iron:2}});
const CARRIED=['pocket telemetry','jetpack'];
const SOUND_TIER={fins:0,'instrument nose':0,'solid motor':0,'large solid motor':1};
SHIP.push('fins','instrument nose','solid motor','large solid motor','camera','landing leg');
SHIP.push('wing panel','propeller','decoupler','parachute','heat shield');
Object.assign(PARTS,{'wing panel':{iron:12,wood:8},propeller:{iron:15,copper:6},decoupler:{iron:12,copper:4},parachute:{wood:20,iron:4},'heat shield':{stone:20,iron:10}});
const partTier={'ship wall':0,hull:0,nose:0,partition:0,floor:1,window:1,tank:1,'oxygen pump':8,'control lever':2,'pilot seat':8,cockpit:8,antenna:3,'guidance core':4,engine:5,'service arm':6,light:1,battery:1,'station core':6,'hab module':6,'solar array':6,'cargo module':6,'tracking module':6,'light engine':5,'heavy engine':5,'probe core':4,'science sensor':4};
const extraTier={'solid booster':11,'landing leg':12,camera:5,beam:0,ceiling:1,hatch:2,rack:3,junction:4,screen:5,'ceiling light':6,radiator:7,'solar panel':8,'reserve battery':9,'reaction wheel':10,'docking collar':11,'payload rack':12,'access ladder':3,decoupler:11,parachute:13,'heat shield':7};
Object.assign(partTier,{'hydrolox tank':5,'jumbo hydrolox tank':5,'hydrolox engine':5,'mining drill':5,'methalox tank':5,'jumbo methalox tank':5,'methalox engine':5,'methalox vacuum engine':5,'mini tank':1,'large tank':1,'jumbo tank':1,'hydrogen tank':5,'xenon tank':5,'thermal drive':5,'efficient drive':5,'ion drive':5});
Object.assign(partTier,{'wing panel':1,propeller:5});
Object.assign(PARTS,{'tracking station':{iron:60,copper:35,stone:20},'pocket telemetry':{iron:12,copper:18}});
Object.assign(PARTS,{'power pole':{wood:10,copper:4},'base battery':{iron:25,copper:30},'boat dock':{wood:30,iron:8},pipe:{iron:2},'water pump':{iron:20,copper:10},electrolyzer:{iron:40,copper:40,platinum:4},workshop:{iron:60,copper:30,stone:40},'shock tower':{iron:30,copper:30,stone:20},'repair post':{iron:20,copper:25,wood:20}});
const STAR_NEEDS={'starship nose':0,'starship tank':0,'starship engines':1,'booster engines':2,'grid fins':2};
const unlocked=k=>LIGHT_PARTS.includes(k)?has(lightTech[0]):Object.hasOwn(STAR_NEEDS,k)?has(starTech[STAR_NEEDS[k]]):k=='pipe'?has(5):k=='water pump'?has(6):k=='electrolyzer'?has(8):k=='workshop'?has(11):k=='shock tower'||k=='repair post'?has(6):k=='power pole'||k=='base battery'?has(6):k=='boat dock'?has(9):RUNWAY.includes(k)?has(RW_CONCRETE):MOD_PARTS[k]?(n=>Object.hasOwn(PARTS,n)&&!MOD_PARTS[n]?unlocked(n):true)(MOD_PARTS[k].needs||{tank:'tank',engine:'engine',frame:'hull',block:'wall'}[MOD_PARTS[k].type]):k in SMALL?unlocked(SMALL[k][3]):kin(k)=='space capsule'?has(11)&&has(flightTech[8]):BIG_BOAT.includes(k)?has(9)&&has(6):k in BIG||k=='wide solid booster'?has(11)&&has(flightTech[7]):BOAT_PARTS.includes(k)?has(9):k=='jetpack'?has(soundTech[0]):PLANE_PARTS.includes(k)?has(planeTech[0]):k in SOUND_TIER?has(soundTech[SOUND_TIER[k]]):['tracking station','pocket telemetry'].includes(k)?has(9):!SHIP.includes(k)||has(11)&&(k in extraTier?has(construction[extraTier[k]]):has(flightTech[partTier[k]]));
const MACH=[1,3,4,5,6,8,10,13,15,16,17];
let objs=[],rocket,moon=false,fly=0,air=0,earth;
let paintColor=null;
// Paint for new ship parts. Shown while you hold one, or while a paint is on.
const paintBox=document.createElement('div'),paintPicker=document.createElement('input'),paintOff=document.createElement('button'),paintName=document.createElement('label');
paintBox.id='paintPicker';paintBox.className='p';paintPicker.type='color';paintPicker.value='#9aa6b4';paintPicker.id='paintColor';paintPicker.title='Paint for the ship parts you place next';paintName.htmlFor='paintColor';paintOff.textContent='No paint';paintOff.title='New parts get their normal look';
paintBox.append(paintName,paintPicker,paintOff);document.body.appendChild(paintBox);
function showPaint(holding){paintBox.style.display=holding||paintColor?'':'none';paintName.textContent=paintColor?'Paint on':'Paint';paintOff.style.display=paintColor?'':'none'}
paintPicker.oninput=()=>{paintColor=paintPicker.value;showPaint(true)};paintPicker.onchange=()=>paintPicker.blur();
paintOff.onclick=()=>{paintColor=null;paintOff.blur();showPaint(SHIP.includes(hot[sel]))};
function tintShip(g,color){if(!color)return;let body=false;g.traverse(o=>{if(o.isMesh&&o.name!='core'&&!o.userData.trim&&o.material.isMeshStandardMaterial)body=true});g.traverse(o=>{if(o.isMesh&&!(body&&o.userData.trim)&&o.material.isMeshStandardMaterial){o.material=o.material.clone();o.material.color.copy(lin(color));if(o.name!='core'&&o.geometry.shared)o.material.vertexColors=false}})}
// ---- Engine plumes. Each starts at the mouth of its nozzle and only grows away from it, so it never reaches into the engine.
// In thick air it is narrow and bright with shock diamonds, and in space it spreads out wide and thin. kind: 0 fuel, 1 xenon, 2 hydrogen, 3 solid, 4 methalox.
const PLUME_SHAPE=(()=>{
 // A glowing disc in the mouth, and three soft layers inside each other: outer flame, body and the core with the shock diamonds. position holds the direction around, layer how far out, and y how far along.
 const P=[],K=[],I=[],N=24,ring=(layer,t)=>{const at=P.length/3;for(let i=0;i<=N;i++){const a=i/N*Math.PI*2;P.push(Math.cos(a),-t,Math.sin(a));K.push(layer)}return at},join=(a,b)=>{for(let i=0;i<N;i++)I.push(a+i,b+i,a+i+1,a+i+1,b+i,b+i+1)};
 join(ring(10,0),ring(11,0));for(const layer of [1,2,3]){let last=ring(layer,0);for(let k=1;k<=60;k++){const r=ring(layer,Math.pow(k/60,1.25));join(last,r);last=r}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('layer',new T.Float32BufferAttribute(K,1));g.setIndex(I);g.shared=true;return g})();
const AIRY_LOOK=true;
// A flame adds light, and in air it also hides a little of what is behind it. Otherwise it turns white in front of a bright sky.
const plumeMat=kind=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,side:T.DoubleSide,fog:false,uniforms:{time:U.time,kind:{value:kind},R:{value:.4},L:{value:4},thr:{value:1},thin:{value:0},seed:{value:0}},
 vertexShader:`
#include <common>
#include <logdepthbuf_pars_vertex>
attribute float layer;uniform float R,L,thin,time,seed;varying float t,k,face,along;
void main(){
 t=clamp(-position.y,0.,1.);k=layer;float q=clamp((layer-1.)*.5,0.,1.),x=t*L/R,cell=abs(cos(x*1.2083));
 // In air the outer layers taper to a point. In space they open up like a fan.
 float thick=mix(1.05-.62*t,.86-.5*t,q)*(1.+.07*sin(x*2.4166)*exp(-t*3.)),wide=1.+mix(5.6,1.9,sqrt(q))*pow(t,.7);
 if(layer>2.5){thick=(.1+.62*cell)*(1.-.55*t);wide=.55+.9*pow(t,.8);}
 float r=R*mix(thick,wide,thin);if(layer>5.)r=R*(layer>10.5?.97:0.);
 r*=1.+.03*sin(time*47.+seed+t*19.)*t;
 vec3 p=vec3(position.x*r,-t*L*mix(1.,mix(.62,.5,thin),q),position.z*r);
 vec4 mvPosition=modelViewMatrix*vec4(p,1.);vec3 v=normalize(-mvPosition.xyz);
 face=abs(dot(normalize(normalMatrix*vec3(position.x,mix(.04,.4*(1.-q),thin),position.z)),v));along=abs(dot(normalize(normalMatrix*vec3(0.,1.,0.)),v));
 gl_Position=projectionMatrix*mvPosition;
 #include <logdepthbuf_vertex>
}`,fragmentShader:`
#include <common>
#include <logdepthbuf_pars_fragment>
uniform float time,kind,R,L,thr,thin,seed;varying float t,k,face,along;
void main(){
 #include <logdepthbuf_fragment>
 vec3 hot=vec3(1.,.74,.38),mid=vec3(1.,.33,.055),end=vec3(.75,.1,.012);
 if(kind>3.5){hot=vec3(.8,.84,1.);mid=vec3(.3,.36,1.);end=vec3(.52,.13,.86);}else if(kind>2.5){hot=vec3(1.,.86,.58);mid=vec3(1.,.5,.15);end=vec3(.85,.22,.04);}else if(kind>1.5){hot=vec3(.95,.98,1.);mid=vec3(.6,.78,.95);end=vec3(.36,.52,.74);}else if(kind>.5){hot=vec3(.8,.93,1.);mid=vec3(.3,.55,1.);end=vec3(.22,.2,.9);}
 if(kind<.5||kind>2.5&&kind<3.5){mid=mix(mid,vec3(.95,.5,.24),thin);end=mix(end,vec3(.26,.27,.52),thin);}
 float i;vec3 c;
 if(k>5.){i=max(0.,1.25-.95*(k-10.))*(.5+.5*thr);c=hot;}
 else{
  float q=clamp((k-1.)*.5,0.,1.),x=t*L/R,u=max(0.,1.-t),flick=.88+.12*sin(time*61.+seed-x*2.1)*sin(time*37.+seed*2.+x*.9);
  // Seen from the side the middle is deepest, so edges are soft. Seen along its length the whole flame is.
  float deep=mix(pow(clamp(face,0.,1.),mix(2.3,1.5,q)),.45,pow(clamp(along,0.,1.),5.));
  float air_=mix(mix(.42,.5,min(1.,q*2.)),1.,step(2.5,k)),space=mix(mix(.15,.3,min(1.,q*2.)),.6,step(2.5,k));
  i=deep*flick*mix(air_*pow(u,1.25),space*pow(u,2.2)*(.35+.65*exp(-t*4.)),thin)*(.4+.7*thr);
  // Each cell of the core flares up just behind the place where it is narrowest.
  if(k>2.5){float cell=abs(cos(x*1.2083)),gem=pow(1.-cell,3.);i*=mix(.3+3.4*gem*exp(-t*1.6),1.,thin);}
  c=mix(mix(hot,mid,smoothstep(0.,mix(.22,.75,q),t)),end,smoothstep(.3,.95,t));if(AIRY_K>.5)c=mix(c*(kind>.5&&kind<2.5||kind>3.5?vec3(.7,.9,1.):vec3(1.,.85,.18)),c,thin);if(k<1.5)c=mix(c,end,.35);if(kind>.5&&kind<1.5)i*=1.3;if(kind>1.5&&kind<2.5)i*=k>2.5?.75:.42;if(kind>3.5)i*=k>2.5?1.35:1.1;
 }
 gl_FragColor=vec4(c*max(0.,i)*PLUME_LIGHT,clamp(i*(1.-thin)*(k>5.?.9:k>2.5?.55:.8),0.,.92));
}`.replace('AIRY_K',AIRY_LOOK?'1.':'0.').replace('PLUME_LIGHT',AIRY_LOOK?'mix(1.9,.7,thin)':'mix(1.1,.95,thin)')});
// r: how wide the nozzle is. It points down unless told otherwise.
function plume(g,r,kind=0,x=0,y=0,z=0,turn=0){const o=mesh(PLUME_SHAPE,plumeMat(kind),x,y,z,g);o.rotation.x=turn;o.castShadow=o.receiveShadow=false;o.frustumCulled=false;o.visible=false;o.name='flame';o.userData={r,kind};g.userData.flame=o;return o}
// thr: how hard the engine works, rho: how thick the air is, from 0 to 1.
function setPlume(o,thr,rho){
 o.visible=thr>.02;if(!o.visible)return;
 // Engines of one kind are copies of each other, so every flame gets its own numbers the first time it burns.
 if(!o.userData.own){o.userData.own=true;o.material=o.material.clone();o.material.uniforms.time=U.time;o.material.uniforms.seed.value=Math.random()*40;o.frustumCulled=false}
 const u=o.material.uniforms,thin=1-Math.min(1,Math.sqrt(Math.max(0,rho))),r=o.userData.r,k=o.userData.kind;
 u.R.value=r;u.thr.value=thr;u.thin.value=k==1?.12+thin*.12:thin*.9;u.L.value=r*(k==1?12:k==3?15:k==4?16:14)*(.35+.75*thr)*(1+thin*.35)*(1+Math.random()*.06)
}
const solidMotor=(g,h)=>{mesh(cyl(.27,.27,h-.12,22),mat(0xe6e2d8),0,h/2,0,g);for(const y of [.1,h-.1])mesh(cyl(.285,.285,.09,22),mat(0xc8452a),0,y,0,g);
 for(let k=0;k<2;k++)mesh(box(.02,h*.5,.2),mat(0x2b2f36),k?.27:-.27,h/2,0,g);plume(g,.24,3)};
const planeSkin=()=>mat(0xeef1f4,{roughness:.45,metalness:.15,flatShading:false}),tiles=()=>mat(0x23272e,{roughness:.9});
function wingShape(g,s){
 const sh=new T.Shape();[[-.5,.75],[1.9,.5],[1.9,.15],[-.5,-1.35]].forEach(([x,y],i)=>i?sh.lineTo(x*s,-y):sh.moveTo(x*s,-y));
 const top=new T.ExtrudeGeometry(sh,{depth:.09,bevelEnabled:false});top.rotateX(-Math.PI/2);const under=top.clone();
 mesh(top,planeSkin(),0,.36,0,g);mesh(under,tiles(),0,.29,0,g).scale.y=.8;mesh(box(.05,.5,.55),planeSkin(),1.88*s,.6,.32,g);mesh(box(1.5,.05,.16),mat(0xc8452a),.75*s,.4,.62,g)
}
// A wing from its outline: [sideways, front to back] corners from the root, with a coloured strip along the back edge.
function wingPlate(g,s,pts,h,thick,strip){
 const sh=new T.Shape();pts.forEach(([x,y],i)=>i?sh.lineTo(x*s,-y):sh.moveTo(x*s,-y));const top=new T.ExtrudeGeometry(sh,{depth:thick,bevelEnabled:false});top.rotateX(-Math.PI/2);
 mesh(top,planeSkin(),0,h,0,g);mesh(top.clone(),tiles(),0,h-thick*.75,0,g).scale.y=.8;
 const [a,b]=pts,l=Math.hypot(b[0]-a[0],b[1]-a[1])*.62,m=mesh(box(l,.04,.13),mat(0xc8452a),(a[0]+b[0])/2*s,h+thick,(a[1]+b[1])/2-.12,g);m.rotation.y=-Math.atan2(b[1]-a[1],(b[0]-a[0]))*s
}
function sweptWing(g,s){
 wingPlate(g,s,[[-.5,.62],[2.85,1.2],[2.85,.78],[-.5,-.95]],.35,.09);const tip=mesh(box(.05,.42,.42),planeSkin(),2.84*s,.6,1,g);tip.rotation.x=-.25;
 mesh(cyl(.07,.05,.7,14).rotateX(Math.PI/2),dark,1.45*s,.3,.75,g)
}
function canard(g,s){wingPlate(g,s,[[-.5,.3],[.95,.42],[.95,.16],[-.5,-.42]],.42,.06);mesh(cyl(.09,.09,.3,14).rotateX(Math.PI/2),steel,-.42*s,.46,0,g)}
const hullShape=(g,bow)=>{
 const wood=mat(0xd8d3c6,{roughness:.6}),keel=mat(0x9c2f22),deck=mat(0xa9743f),w=.78,L=bow?1.35:1.02,s=new T.Shape();
 if(bow){s.moveTo(-w,.51);s.lineTo(w,.51);s.quadraticCurveTo(w*.95,-.5,0,-L+.1);s.quadraticCurveTo(-w*.95,-.5,-w,.51)}else{s.moveTo(-w,-.51);s.lineTo(w,-.51);s.lineTo(w,.51);s.lineTo(-w,.51);s.closePath()}
 const slab=(d,m,y,k)=>{const e=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:10});e.rotateX(Math.PI/2);const o=mesh(e,m,0,y,0,g);o.scale.set(k,1,k>1?1:1);return o};
 slab(.3,keel,.32,.9);slab(.32,wood,.62,1);slab(.03,deck,.645,.94);
 if(!bow)for(const x of [-1,1])mesh(box(.07,.16,1.02),wood,x*(w-.03),.7,0,g);else{const r=mesh(new T.TorusGeometry(.5,.025,8,24,Math.PI),steel,0,.86,-.05,g);r.rotation.set(-Math.PI/2,0,0);r.scale.set(1.15,1.3,1);for(const x of [-.55,0,.55])mesh(cyl(.02,.02,.24,8),steel,x,.75,x?-.12:-.68,g)}
};
// Hulls of real ships: three metres wide, with a deck to build on.
const shipHull=(g,bow)=>{
 const paint=mat(0xe8ebee,{roughness:.55}),keel=mat(0x8f2b20),deck=mat(0x56616b,{roughness:.9}),s=new T.Shape(),w=1.5;
 if(bow){s.moveTo(-w,1.5);s.lineTo(w,1.5);s.quadraticCurveTo(w*.98,-.3,0,-1.5);s.quadraticCurveTo(-w*.98,-.3,-w,1.5)}else{s.moveTo(-w,-1.5);s.lineTo(w,-1.5);s.lineTo(w,1.5);s.lineTo(-w,1.5);s.closePath()}
 const slab=(d,m,y,k)=>{const e=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:14});e.rotateX(Math.PI/2);const o=mesh(e,m,0,y,0,g);o.scale.set(k,1,1);return o};
 slab(.75,keel,.3,.86);slab(1.02,paint,1.32,1);slab(.08,deck,1.4,.985);slab(.09,mat(0x24405c),1,1.004);
 const rail=(x,z,l,turn)=>{const q=new T.Group();q.position.set(x,1.4,z);q.rotation.y=turn;g.add(q);for(const y of [.32,.62])mesh(cyl(.018,.018,l,6),steel,0,y,0,q).rotation.x=Math.PI/2;for(const k of [-.5,0,.5])mesh(cyl(.02,.02,.64,6),steel,0,.32,k*l,q)};
 if(bow){for(const x of [-1,1])rail(x*.95,.1,2.6,x*.42);mesh(cyl(.05,.05,.5,10),dark,0,1.6,.7,g);mesh(box(.5,.16,.3),dark,0,1.48,.9,g)}else for(const x of [-1,1])rail(x*1.44,0,2.9,0)
};
const wideTank=(g,h)=>{mesh(cyl(.95,.95,h-.24,36),mat(0xeceff2,{roughness:.5,flatShading:false}),0,h/2,0,g);for(const y of [.08,h-.08])mesh(cyl(.99,.99,.16,36),steel,0,y,0,g);for(let y=1;y<h-.5;y++)mesh(cyl(.965,.965,.05,36),dark,0,y,0,g);
 mesh(cyl(.956,.956,.34,36),mat(0xc8452a,{flatShading:false}),0,h-.42,0,g);for(let k=0;k<4;k++){const a=k*Math.PI/2+.4;mesh(box(.09,h-.3,.05),steel,Math.sin(a)*.97,h/2,Math.cos(a)*.97,g).rotation.y=a}};
// The Starship: polished steel on one side, black heat tiles on the other, and four flaps.
const shipSteel=()=>mat(0xd3d8dd,{metalness:.78,roughness:.27,flatShading:false}),shipTiles=()=>mat(0x16181c,{metalness:.1,roughness:.75,flatShading:false});
function shipSkin(g,L){const P=L.map(p=>new T.Vector2(...p));mesh(new T.LatheGeometry(P,30,Math.PI/2,Math.PI),shipSteel(),0,0,0,g);mesh(new T.LatheGeometry(P,30,-Math.PI/2,Math.PI),shipTiles(),0,0,0,g)
 if(L[L.length-1][0]){for(const [R,y] of [L[0],L[L.length-1]])mesh(cyl(R-.01,R-.01,.02,36),dark,0,y?y-.011:.011,0,g)}
 // Joints between the tiles.
 const j=mat(0x2d3138,{roughness:.9,flatShading:false}),top=L[L.length-1][1],flat=L.filter(p=>p[0]>.94),lo=flat[0][1],hi=flat[flat.length-1][1];for(let y=lo+.2;y<hi;y+=.2)mesh(new T.CylinderGeometry(.954,.954,.012,30,1,true,-Math.PI/2,Math.PI),j,0,y,0,g);for(let k=1;k<12;k++){const a=-Math.PI/2+k*Math.PI/12;mesh(box(.012,hi-lo,.012),j,Math.sin(a)*.95,(lo+hi)/2,Math.cos(a)*.95,g).rotation.y=a}}
function shipFlaps(g,y,h,w,R){g.userData.fins||=[];for(const s of [-1,1]){const q=new T.Group();q.position.set(s*R,y,.1);g.add(q);const sh=new T.Shape();sh.moveTo(0,-h/2);sh.lineTo(s*w,-h/2+.06);sh.lineTo(s*w,h*.12);sh.lineTo(0,h/2);sh.closePath();
 mesh(new T.ExtrudeGeometry(sh,{depth:.05,bevelEnabled:false}),shipTiles(),0,0,.0,q);mesh(new T.ExtrudeGeometry(sh,{depth:.03,bevelEnabled:false}),shipSteel(),0,0,-.031,q);const hinge=mesh(cyl(.07,.07,h*.9,14),shipSteel(),0,0,0,q);q.userData={s:-s,n:s*1.3+y};g.userData.fins.push(q)}}
// A solid booster: white segments with dark joints, a pointed cap and a small nozzle.
function solidModel(g,R,H){
 const white=mat(0xeceff2,{roughness:.55,flatShading:false}),red=mat(0xd8431f,{flatShading:false}),cap=H*.2,foot=H*.1,body=H-cap-foot;mesh(cyl(R,R,body,36),white,0,foot+body/2,0,g);
 mesh(new T.LatheGeometry([[R,0],[R*.93,cap*.35],[R*.7,cap*.7],[R*.35,cap*.94],[0,cap]].map(p=>new T.Vector2(...p)),36),white,0,H-cap,0,g);
 const n=Math.round(body/(R*2));for(let i=0;i<=n;i++)mesh(cyl(R*1.02,R*1.02,R*.09,36),dark,0,foot+body*i/n,0,g);for(const y of [foot+body*.92,foot+body*.12])mesh(cyl(R*1.01,R*1.01,R*.3,36),red,0,y,0,g);
 mesh(cyl(R*.98,R*.8,foot*.55,30),steel,0,foot*.75,0,g);mesh(new T.LatheGeometry([[R*.35,foot],[R*.5,foot*.5],[R*.74,0]].map(p=>new T.Vector2(...p)),28),mat(0x33383f,{metalness:.5,roughness:.5,side:T.DoubleSide,flatShading:false}),0,0,0,g);
 for(const a of [.6,2.6])mesh(cyl(R*.05,R*.05,body*.96,8),steel,Math.sin(a)*R*1.01,foot+body/2,Math.cos(a)*R*1.01,g);plume(g,R*.7,3)
}
const EXTRA_MAKE={
 runway:g=>runwayModel(g,false),'runway end':g=>runwayModel(g,true),
 'landing leg':g=>{mesh(box(.16,.5,.12),steel,0,.72,.42,g);const l=new T.Group();l.position.set(0,.82,.38);g.add(l);const a=mesh(cyl(.05,.07,1.12,10),dark,0,-.36,-.4,l);a.rotation.x=.84;mesh(cyl(.17,.2,.06,16),steel,0,-.78,-.84,l);g.userData.leg=l},
 'wide tank':g=>wideTank(g,2),'wide jumbo tank':g=>wideTank(g,4),
 'titan engine':g=>{mesh(cyl(.97,.9,.5,36),steel,0,1.75,0,g);mesh(cyl(.82,.72,.5,28),dark,0,1.3,0,g);for(let k=0;k<4;k++){const a=k*Math.PI/2+Math.PI/4;mesh(cyl(.09,.09,.95,12),cu,Math.sin(a)*.78,1.2,Math.cos(a)*.78,g)}
  const bell=new T.LatheGeometry([[.3,1.15],[.34,.95],[.52,.6],[.72,.25],[.84,0]].map(p=>new T.Vector2(...p)),32),m=mesh(bell,mat(0x3b4048,{metalness:.6,roughness:.4,side:T.DoubleSide,flatShading:false}),0,0,0,g);for(const [y,w] of [[.25,.735],[.5,.6],[.75,.46]])mesh(new T.TorusGeometry(w,.03,8,32).rotateX(Math.PI/2),steel,0,y,0,g);
  plume(g,.8)},
 'wide methalox tank':g=>{const shell=mat(0xc9ced4,{metalness:.72,roughness:.3,flatShading:false});mesh(cyl(.95,.95,3.76,40),shell,0,2,0,g);for(const y of [.08,3.92])mesh(cyl(.99,.99,.16,40),steel,0,y,0,g);for(let y=.45;y<3.7;y+=.36)mesh(cyl(.957,.957,.025,40),steel,0,y,0,g);mesh(cyl(.962,.962,.3,40),mat(0x6a55d8,{flatShading:false}),0,3.5,0,g);mesh(cyl(.96,.96,.34,40),mat(0xeaf4fb,{roughness:.8,flatShading:false}),0,1.9,0,g);for(const [a,m] of [[.4,0xeaf4fb],[.62,0xc8743a],[3.5,0x2b3139]])mesh(cyl(.05,.05,3.7,10),mat(m),Math.sin(a)*.98,2,Math.cos(a)*.98,g)},
 'wide methalox engine':g=>{const shell=mat(0xc9ced4,{metalness:.72,roughness:.3,flatShading:false}),frost=mat(0xeaf4fb,{roughness:.8,flatShading:false});mesh(cyl(.97,.93,.34,40),shell,0,1.83,0,g);mesh(cyl(.975,.975,.06,40),mat(0x6a55d8,{flatShading:false}),0,1.72,0,g);mesh(cyl(.5,.42,.3,28),dark,0,1.5,0,g);mesh(cyl(.3,.24,.3,28),cu,0,1.25,0,g);
  const b=new T.LatheGeometry([[.2,1.14],[.23,1.02],[.4,.72],[.58,.42],[.72,.16],[.77,0]].map(p=>new T.Vector2(...p)),36);mesh(b,mat(0x33383f,{metalness:.6,roughness:.4,side:T.DoubleSide,flatShading:false}),0,0,0,g);for(const [y,w] of [[.03,.762],[.2,.7],[.38,.6],[.56,.5],[.74,.39],[.92,.29]])mesh(new T.TorusGeometry(w+.01,.022,8,36).rotateX(Math.PI/2),y<.1?cu:steel,0,y,0,g);
  for(const s of [-1,1]){const m=s>0?frost:shell;mesh(cyl(.16,.2,.5,20),m,s*.58,1.38,0,g);mesh(new T.SphereGeometry(.165,18,12),steel,s*.58,1.63,0,g);mesh(cyl(.21,.21,.05,20),dark,s*.58,1.2,0,g);const p=mesh(cyl(.075,.075,.5,14),m,s*.4,1.12,0,g);p.rotation.z=-s*1.05}
  for(let k=0;k<4;k++){const a=k*Math.PI/2+Math.PI/4;mesh(cyl(.045,.045,.8,12),steel,Math.sin(a)*.55,1.42,Math.cos(a)*.55,g).rotation.set(Math.cos(a)*.62,0,-Math.sin(a)*.62)}plume(g,.73,4)},
 'wide adapter':g=>{mesh(cyl(.5,.96,.9,36),mat(0xeceff2,{roughness:.5,flatShading:false}),0,.5,0,g);mesh(cyl(.52,.52,.1,32),steel,0,.95,0,g);mesh(cyl(.99,.99,.1,36),steel,0,.05,0,g)},
 'solid booster':g=>solidModel(g,.46,4),'wide solid booster':g=>solidModel(g,.94,8),
 'wide probe core':g=>{const gold=mat(0xc9a24a,{metalness:.5,roughness:.4});mesh(cyl(.95,.95,.8,8),gold,0,.5,0,g).rotation.y=Math.PI/8;for(const y of [.05,.95])mesh(cyl(.99,.99,.1,36),steel,0,y,0,g);
  for(let k=0;k<8;k++){const a=k*Math.PI/4,x=Math.sin(a),z=Math.cos(a),p=mesh(box(.5,.5,.03),k%2?dark:mat(0x2356a1,{metalness:.6}),x*.885,.5,z*.885,g);p.rotation.y=a;if(k%2){const q=mesh(box(.32,.2,.02),glow,x*.91,.56,z*.91,g);q.rotation.y=a}}},
 'wide guidance core':g=>{mesh(cyl(.93,.93,.8,36),dark,0,.5,0,g);for(const y of [.05,.95])mesh(cyl(.99,.99,.1,36),steel,0,y,0,g);
  for(let k=0;k<12;k++){const a=k*Math.PI/6,x=Math.sin(a),z=Math.cos(a),p=mesh(box(.38,.62,.06),k%3?mat(0xeceff2,{roughness:.5}):mat(0x3b4048),x*.94,.5,z*.94,g);p.rotation.y=a;const q=mesh(box(.24,k%3?.05:.34,.02),glow,x*.98,k%3?.66:.5,z*.98,g);q.rotation.y=a}
  for(const s of [-1,1]){mesh(cyl(.02,.02,.5,8),steel,s*.99,.5,.2,g);mesh(new T.SphereGeometry(.05,12,8),glow,s*.99,.78,.2,g)}},
 'starship nose':g=>{const L=[[.95,0],[.95,.7],[.93,1.1],[.86,1.6],[.72,2.1],[.5,2.55],[.25,2.86],[.08,2.98],[0,3]];shipSkin(g,L);mesh(cyl(.957,.957,.03,40),steel,0,.03,0,g);
  // Windows on the bright side, and the front flaps.
  for(let k=0;k<5;k++){const a=Math.PI+(k-2)*.3,y=1.42,R=.9,m=mesh(new T.SphereGeometry(.115,16,10),mat(0x16212c,{metalness:.7,roughness:.12,flatShading:false}),Math.sin(a)*R,y,Math.cos(a)*R,g);m.scale.set(1,1.5,.3);m.rotation.y=a}
  shipFlaps(g,.85,1.15,.5,.86)},
 'starship tank':g=>{shipSkin(g,[[.95,0],[.95,4]]);for(let y=.4;y<4;y+=.4)mesh(new T.CylinderGeometry(.955,.955,.018,30,1,true,Math.PI/2,Math.PI),steel,0,y,0,g)},
 'starship engines':g=>{shipSkin(g,[[.95,.42],[.95,2]]);mesh(cyl(.94,.94,.05,40),dark,0,.52,0,g);const bellM=mat(0x33383f,{metalness:.6,roughness:.4,side:T.DoubleSide,flatShading:false}),bell=(x,z,R,h)=>{const q=new T.LatheGeometry([[R*.3,h],[R*.45,h*.75],[R*.8,h*.35],[R,0]].map(p=>new T.Vector2(...p)),22);mesh(q,bellM,x,.12,z,g);mesh(new T.TorusGeometry(R,.012,6,22).rotateX(Math.PI/2),cu,x,.12,z,g)};
  for(let k=0;k<3;k++){const a=k*TAU/3;bell(Math.sin(a)*.24,Math.cos(a)*.24,.17,.42);bell(Math.sin(a+1.05)*.6,Math.cos(a+1.05)*.6,.28,.42)}
  for(let k=0;k<6;k++){const a=k*TAU/6+.52;mesh(box(.09,.46,.07),steel,Math.sin(a)*.86,.23,Math.cos(a)*.86,g).rotation.y=a}
  shipFlaps(g,.8,1.5,.75,.95);plume(g,.72,4,0,.12)},
 'grid fins':g=>{mesh(cyl(.95,.95,.9,40),shipSteel(),0,.5,0,g);for(const y of [.05,.95])mesh(cyl(.985,.985,.1,40),steel,0,y,0,g);
  for(let k=0;k<4;k++){const a=k*Math.PI/2+Math.PI/4,q=new T.Group();q.rotation.y=a;q.position.set(Math.sin(a)*.95,.5,Math.cos(a)*.95);g.add(q);mesh(cyl(.07,.07,.2,12),dark,0,0,.05,q).rotation.x=Math.PI/2;for(const [w,h,x,z] of [[.04,.12,-.3,.42],[.04,.12,.3,.42]])mesh(box(w,h,.6),dark,x,0,z,q);for(let i=0;i<4;i++){mesh(box(.64,.12,.025),dark,0,0,.13+i*.195,q);if(i<3)mesh(box(.02,.11,.58),dark,-.15+i*.15,0,.42,q)}}},
 'booster engines':g=>{mesh(cyl(.95,.95,1.5,40),shipSteel(),0,1.25,0,g);mesh(cyl(.985,.985,.1,40),steel,0,.52,0,g);mesh(cyl(.93,.93,.04,40),dark,0,.48,0,g);const bellM=mat(0x33383f,{metalness:.6,roughness:.4,side:T.DoubleSide,flatShading:false}),q=new T.LatheGeometry([[.045,.42],[.07,.3],[.105,.14],[.125,0]].map(p=>new T.Vector2(...p)),14);
  for(const [n,R] of [[1,0],[6,.33],[14,.78]])for(let k=0;k<n;k++){const a=k*TAU/n;mesh(q,bellM,Math.sin(a)*R,.06,Math.cos(a)*R,g)}
  for(let k=0;k<4;k++){const a=k*Math.PI/2;mesh(box(.2,1.3,.12),steel,Math.sin(a)*.96,1.2,Math.cos(a)*.96,g).rotation.y=a}plume(g,.88,4,0,.06)},
 'wide decoupler':g=>{for(const y of [.07,.33])mesh(cyl(.95,.95,.14,40),steel,0,y,0,g);mesh(cyl(.97,.97,.12,40),dark,0,.2,0,g);mesh(cyl(.985,.985,.04,40),glow,0,.2,0,g);for(let k=0;k<12;k++){const a=k*TAU/12;mesh(box(.1,.2,.05),mat(0xe0a32e),Math.sin(a)*.96,.2,Math.cos(a)*.96,g).rotation.y=a}},
 'tall wide decoupler':g=>{mesh(cyl(.95,.95,.36,36),steel,0,.2,0,g);mesh(cyl(.95,.95,.36,36),steel,0,.8,0,g);mesh(cyl(.97,.97,.16,36),dark,0,.5,0,g);mesh(cyl(.985,.985,.06,36),glow,0,.5,0,g)},
 'wide heat shield':g=>{mesh(cyl(.95,.98,.2,36),steel,0,.38,0,g);mesh(cyl(1,1,.06,36),mat(0xc9a06a),0,.27,0,g);const d=mesh(new T.SphereGeometry(1,36,10,0,6.2832,0,1.57),mat(0x3a2418,{roughness:1}),0,.24,0,g);d.rotation.x=Math.PI;d.scale.y=.23},
 'tall wide heat shield':g=>{mesh(cyl(.92,.98,.42,36),steel,0,.76,0,g);mesh(cyl(1,1,.09,36),mat(0xc9a06a),0,.53,0,g);const d=mesh(new T.SphereGeometry(1,36,10,0,6.2832,0,1.57),mat(0x3a2418,{roughness:1}),0,.5,0,g);d.rotation.x=Math.PI;d.scale.y=.44},
 'ship bow':g=>shipHull(g,true),'ship hull':g=>shipHull(g),
 'ship bridge':g=>{shipHull(g);const white=mat(0xe8ebee,{roughness:.55}),glass=mat(0x9fd0e6,{transparent:true,opacity:.4,roughness:.05});mesh(box(2.3,1.1,2.1),white,0,1.95,.2,g);mesh(box(2.1,.12,1.9),mat(0x56616b),0,2.55,.2,g);
  for(const x of [-1,1])for(const z of [-.7,1.1])mesh(box(.08,1.05,.08),white,x,3.1,z,g);mesh(box(2.3,.12,2.2),white,0,3.68,.2,g);for(const o of [mesh(box(2,.7,.03),glass,0,3.2,-.72,g),mesh(box(.03,.7,1.75),glass,-1.02,3.2,.2,g),mesh(box(.03,.7,1.75),glass,1.02,3.2,.2,g)])o.castShadow=false;
  mesh(box(1.4,.35,.3),dark,0,2.75,-.5,g);mesh(box(.5,.14,.02),glow,.35,2.86,-.34,g);mesh(cyl(.03,.03,.8,8),steel,0,4.1,.6,g);mesh(box(.9,.08,.1),steel,0,4.42,.6,g);mesh(box(.5,.75,.04),dark,.5,1.8,1.27,g)},
 'ship engine':g=>{shipHull(g);const h=mat(0x24405c);mesh(box(2,.75,1.9),h,0,1.75,0,g);for(const x of [-.55,.55]){mesh(cyl(.17,.2,.7,16),mat(0xc8452a),x,2.4,.3,g);mesh(cyl(.18,.18,.1,16),dark,x,2.72,.3,g)}for(const z of [-.6,-.35,-.1])mesh(box(1.4,.04,.12),dark,0,2.15,z,g);for(const x of [-1.01,1.01])mesh(box(.02,.2,1.2),mat(0x58c777,{emissive:0x2f9950}),x,1.8,0,g);
  for(const x of [-.6,.6]){mesh(cyl(.06,.06,.7,10),steel,x,-.1,1.6,g).rotation.x=Math.PI/2;for(let i=0;i<3;i++){const b=mesh(box(.14,.42,.03),mat(0xc9963a),x+Math.sin(i*2.094)*.2,-.1+Math.cos(i*2.094)*.2,1.9,g);b.rotation.z=-i*2.094}}},
 'recovery crane':g=>{shipHull(g);const y=mat(0xf0a21c);mesh(cyl(.42,.5,.4,20),dark,-1,1.6,1,g);mesh(cyl(.16,.2,2.6,14),y,-1,3,1,g);const arm=new T.Group();arm.position.set(-1,4.1,1);arm.rotation.set(0,-.75,0);g.add(arm);const a=mesh(box(.2,.24,3),y,0,.3,-1.35,arm);a.rotation.x=.16;mesh(cyl(.016,.016,1.3,6),dark,0,-.1,-2.75,arm);mesh(new T.TorusGeometry(.11,.03,8,18,4.6),steel,0,-.82,-2.75,arm);mesh(box(.34,.3,.4),dark,0,.12,.2,arm);for(const z of [-.9,.5])mesh(box(1.7,.1,.16),mat(0x8a6a40),.3,1.45,z,g)},
 'boat bow':g=>hullShape(g,true),'boat hull':g=>hullShape(g),
 'boat helm':g=>{hullShape(g);mesh(box(1.1,.42,.26),mat(0xd8d3c6),0,.86,-.36,g);const gl=mesh(box(1.12,.34,.03),mat(0x9fd0e6,{transparent:true,opacity:.35,roughness:.05}),0,1.2,-.4,g);gl.rotation.x=-.35;gl.castShadow=false;
  const wh=mesh(new T.TorusGeometry(.15,.022,8,22),dark,-.2,1.02,-.19,g);wh.rotation.x=-.5;mesh(box(.3,.12,.02),glow,.28,.96,-.225,g);mesh(box(.5,.12,.42),mat(0x2f5f8f),-.1,.76,.26,g);mesh(box(.5,.42,.1),mat(0x2f5f8f),-.1,1,.46,g)},
 'marine battery':g=>{hullShape(g);mesh(box(.92,.34,.62),mat(0x2c3a48),0,.83,0,g);mesh(box(.94,.05,.12),mat(0x58c777,{emissive:0x2f9950}),0,.92,0,g);for(const x of [-.3,.3])mesh(cyl(.05,.05,.07,12),cu,x,1.03,0,g)},
 'electric motor':g=>{hullShape(g);mesh(box(.42,.5,.34),mat(0x24405c),0,.95,.42,g);mesh(box(.44,.06,.36),mat(0xffd45a),0,1.08,.42,g);mesh(cyl(.05,.05,1,12),dark,0,.4,.62,g);const pr=new T.Group();pr.position.set(0,-.05,.74);g.add(pr);for(let i=0;i<3;i++){const b=mesh(box(.07,.26,.02),steel,0,0,0,pr);b.position.set(Math.sin(i*2.094)*.11,Math.cos(i*2.094)*.11,0);b.rotation.z=-i*2.094}},
 astronaut:g=>{const w=()=>mat(0xeef0f2,{roughness:.7,flatShading:false});mesh(cyl(.24,.2,.62,18),w(),0,.02,0,g);mesh(new T.SphereGeometry(.21,20,14),w(),0,.5,0,g);const v=mesh(new T.SphereGeometry(.165,20,14),mat(0xd9a030,{metalness:.9,roughness:.12,flatShading:false}),0,.5,-.075,g);v.scale.set(1,.85,.9);
  mesh(box(.36,.5,.2),mat(0xc9ced4),0,.06,.24,g);for(const x of [-.31,.31]){mesh(cyl(.075,.07,.55,12),w(),x,.03,-.05,g).rotation.x=.35;mesh(new T.SphereGeometry(.08,12,8),mat(0x3b4048),x*1.02,-.22,-.16,g)}
  for(const x of [-.12,.12]){mesh(cyl(.095,.085,.62,12),w(),x,-.56,0,g);mesh(box(.16,.12,.28),mat(0x3b4048),x,-.9,-.04,g)}},
 'light cockpit':g=>{const n=new T.LatheGeometry([[.5,0],[.5,.3],[.46,.7],[.36,1.02],[.2,1.24],[0,1.3]].map(p=>new T.Vector2(...p)),28);n.rotateX(-Math.PI/2);mesh(n,planeSkin(),0,.5,.5,g);
  const red=mat(0xc8402f,{roughness:.5,flatShading:false}),tip=new T.LatheGeometry([[.365,1.02],[.206,1.245],[0,1.31]].map(p=>new T.Vector2(...p)),28);tip.rotateX(-Math.PI/2);mesh(tip,red,0,.5,.5,g);for(const s of [-1,1])mesh(box(.03,.1,.9),red,.49*s,.5,.04,g);
  const c=mesh(new T.SphereGeometry(.36,24,12,0,6.2832,0,1.57),mat(0x2a5a78,{metalness:.6,roughness:.08,transparent:true,opacity:.5,flatShading:false}),0,.86,.06,g);c.scale.set(.95,1.05,1.35);c.castShadow=false;for(const z of [-.2,.28])mesh(new T.TorusGeometry(.32,.018,8,24,Math.PI),steel,0,.87,z,g)},
 'spaceplane cockpit':g=>{const n=new T.LatheGeometry([[.5,0],[.49,.35],[.42,.8],[.28,1.25],[.12,1.55],[0,1.62]].map(p=>new T.Vector2(...p)),28);n.rotateX(-Math.PI/2);mesh(n,planeSkin(),0,.5,.5,g);
  const u=new T.LatheGeometry([[.505,0],[.495,.35],[.425,.8],[.285,1.25],[.125,1.55],[0,1.63]].map(p=>new T.Vector2(...p)),28,Math.PI*.5,Math.PI);u.rotateX(-Math.PI/2);const low=mesh(u,tiles(),0,.49,.5,g);low.rotation.z=low.position.x=0;
  const c=mesh(new T.SphereGeometry(.34,24,12,0,6.2832,0,1.57),mat(0x16324a,{metalness:.8,roughness:.08,transparent:true,opacity:.72,flatShading:false}),0,.84,.02,g);c.scale.set(.85,.8,1.5);c.castShadow=false},
 'plane fuselage':g=>{mesh(cyl(.5,.5,1,28).rotateX(Math.PI/2),planeSkin(),0,.5,0,g);mesh(box(.62,.12,1),tiles(),0,.03,0,g);mesh(box(.03,.1,1),mat(0x2f6fae),.49,.55,0,g);mesh(box(.03,.1,1),mat(0x2f6fae),-.49,.55,0,g)},
 'hybrid engine':g=>{mesh(cyl(.5,.42,.7,28).rotateX(Math.PI/2),planeSkin(),0,.5,-.15,g);for(const x of [-.3,.3]){mesh(cyl(.17,.17,.5,18).rotateX(Math.PI/2),dark,x,.5,-.15,g)}
  mesh(cyl(.36,.24,.4,24).rotateX(-Math.PI/2),dark,0,.5,.36,g);for(const x of [-.47,.47])mesh(box(.2,.42,.6),dark,x,.5,-.1,g);
  plume(g,.33,2,0,.5,.57,-Math.PI/2)},
 'left delta wing':g=>wingShape(g,-1),'right delta wing':g=>wingShape(g,1),
 'left swept wing':g=>sweptWing(g,-1),'right swept wing':g=>sweptWing(g,1),'left canard':g=>canard(g,-1),'right canard':g=>canard(g,1),
 'large plane fuselage':g=>{mesh(cyl(.5,.5,1,28).rotateX(Math.PI/2),planeSkin(),0,.5,0,g);mesh(box(1.02,.12,1),tiles(),0,.03,0,g);
  for(const x of [-.4,.4]){mesh(cyl(.27,.27,.86,22).rotateX(Math.PI/2),planeSkin(),x,.3,0,g);for(const z of [-.44,.44])mesh(cyl(.2,.2,.12,22).rotateX(Math.PI/2),dark,x,.3,z,g);mesh(cyl(.278,.278,.08,22).rotateX(Math.PI/2),mat(0xe0a32a),x,.3,0,g)}
  mesh(box(.3,.05,.8),mat(0x2b2f36),0,.99,0,g)},
 'jet engine':g=>{mesh(cyl(.46,.5,.8,30).rotateX(Math.PI/2),planeSkin(),0,.5,-.08,g);mesh(new T.TorusGeometry(.45,.05,12,32),steel,0,.5,-.48,g);mesh(cyl(.42,.42,.02,28).rotateX(Math.PI/2),dark,0,.5,-.47,g);
  mesh(new T.ConeGeometry(.13,.24,18).rotateX(-Math.PI/2),steel,0,.5,-.52,g);for(let k=0;k<12;k++){const b=mesh(box(.05,.29,.02),steel,0,0,0,g),a=k*Math.PI/6;b.position.set(Math.sin(a)*.27,.5+Math.cos(a)*.27,-.485);b.rotation.set(0,.5,-a,'ZYX')}
  mesh(cyl(.32,.42,.34,26,1,true).rotateX(Math.PI/2),dark,0,.5,.44,g).material=mat(0x2b2f36,{metalness:.6,roughness:.4,side:T.DoubleSide});for(let k=0;k<10;k++){const a=k*Math.PI/5,b=mesh(box(.13,.03,.32),steel,Math.sin(a)*.37,.5+Math.cos(a)*.37,.45,g);b.rotation.z=-a}
  mesh(box(.5,.05,.5),mat(0xc8452a),0,.98,-.1,g);plume(g,.27,2,0,.5,.6,-Math.PI/2)},
 tailplane:g=>{for(const s of [-1,1]){wingPlate(g,s,[[-.02,.5],[1.05,.72],[1.05,.42],[-.02,-.35]],.05,.06);const f=new T.Shape();[[-.5,0],[.34,0],[.62,.72],[.3,.72]].forEach(([x,y],i)=>i?f.lineTo(x,y):f.moveTo(x,y));const e=new T.ExtrudeGeometry(f,{depth:.06,bevelEnabled:false});e.translate(.1,0,-.03);e.rotateY(-Math.PI/2);mesh(e,planeSkin(),.98*s,.06,0,g);mesh(box(.08,.16,.2),mat(0xc8452a),.98*s,.68,.5,g)}},
 'air brake':g=>{mesh(box(.62,.12,.8),planeSkin(),0,.06,0,g);const l=new T.Group();l.position.set(0,.13,-.34);g.add(l);g.userData.flap=l;mesh(box(.56,.05,.7),planeSkin(),0,.02,.35,l);mesh(box(.44,.02,.56),mat(0xc8452a),0,-.012,.35,l);mesh(cyl(.03,.03,.5,10).rotateZ(Math.PI/2),steel,0,0,0,l)},
 'heavy landing gear':g=>{const l=new T.Group();l.position.y=.9;g.add(l);g.userData.strut=l;for(const x of [-.13,.13])mesh(cyl(.055,.055,.62,12),steel,x,-.31,0,l);mesh(box(.5,.09,.62),steel,0,-.6,0,l);for(const x of [-.3,.3])for(const z of [-.24,.24]){mesh(cyl(.2,.2,.16,20).rotateZ(Math.PI/2),dark,x,-.7,z,l);mesh(cyl(.09,.09,.17,14).rotateZ(Math.PI/2),steel,x,-.7,z,l)}mesh(box(.46,.1,.7),dark,0,.95,0,g)},
 'tail fin':g=>{const sh=new T.Shape();[[-.62,-.02],[.5,-.02],[.62,1.05],[.2,1.05]].forEach(([x,y],i)=>i?sh.lineTo(x,y):sh.moveTo(x,y));const e=new T.ExtrudeGeometry(sh,{depth:.08,bevelEnabled:false});e.translate(0,0,-.04);e.rotateY(-Math.PI/2);mesh(e,planeSkin(),0,0,0,g);mesh(box(.1,.3,.2),mat(0xc8452a),0,.85,.42,g)},
 'landing gear':g=>{const l=new T.Group();l.position.y=.9;g.add(l);g.userData.strut=l;mesh(cyl(.05,.05,.7,12),steel,0,-.33,0,l);mesh(box(.5,.06,.08),steel,0,-.66,0,l);for(const x of [-.24,.24]){mesh(cyl(.2,.2,.12,20).rotateZ(Math.PI/2),dark,x,-.7,0,l);mesh(cyl(.09,.09,.13,14).rotateZ(Math.PI/2),steel,x,-.7,0,l)}mesh(box(.3,.08,.5),dark,0,.96,0,g)},
 'solid motor':g=>solidMotor(g,2),'large solid motor':g=>solidMotor(g,3),
 fins:g=>{mesh(cyl(.27,.3,.72,22),mat(0x3c434d),0,.64,0,g);mesh(cyl(.17,.26,.34,18),dark,0,.17,0,g);
  const sh=new T.Shape();sh.moveTo(.25,.98);sh.lineTo(.62,.42);sh.lineTo(.62,.02);sh.lineTo(.27,.3);const fg=new T.ExtrudeGeometry(sh,{depth:.04,bevelEnabled:false});fg.translate(0,0,-.02);
  for(let k=0;k<4;k++)mesh(fg,mat(0xc8452a),0,0,0,g).rotation.y=k*Math.PI/2+Math.PI/4},
 'instrument nose':g=>{mesh(cyl(.27,.27,.42,22),mat(0xe6e2d8),0,.21,0,g);mesh(cyl(.275,.275,.05,22),mat(0x2b2f36),0,.4,0,g);
  mesh(new T.LatheGeometry([[.27,0],[.245,.15],[.19,.32],[.1,.48],[.03,.57],[0,.58]].map(p=>new T.Vector2(...p)),22),mat(0xc8452a),0,.42,0,g);
  mesh(box(.12,.12,.26),dark,0,.32,.36,g);mesh(cyl(.045,.045,.05,14).rotateX(Math.PI/2),mat(0x2b6f9a,{metalness:.6,roughness:.15}),0,.32,.5,g)},
 camera:g=>{mesh(box(.3,.26,.3),mat(0xdfe5ea),0,.5,0,g);mesh(cyl(.1,.12,.12,18).rotateX(Math.PI/2),dark,0,.5,-.2,g);mesh(cyl(.075,.075,.02,18).rotateX(Math.PI/2),mat(0x2b6f9a,{metalness:.7,roughness:.1}),0,.5,-.27,g);
  for(const [x,z,a] of [[-.32,0,0],[.32,0,0],[0,.32,1],[0,-.42,1]])if(x||z>0)mesh(a?box(.05,.05,.36):box(.36,.05,.05),steel,x,.5,z,g);mesh(box(.05,.28,.05),steel,0,.2,0,g);mesh(ico(.03,1),new T.MeshBasicMaterial({color:0xff3020}),.1,.66,-.1,g)},
 parachute:g=>{mesh(cyl(.3,.42,.45,20),mat(0xe8e4da),0,.23,0,g);mesh(cyl(.31,.31,.09,20),mat(0xd8431f),0,.4,0,g);mesh(new T.SphereGeometry(.29,20,8,0,6.2832,0,1.57),mat(0xe8e4da),0,.45,0,g).scale.y=.45},
};
// ---- Content mods (work/mods.js): new parts, and changed numbers for the ones that exist.
const MOD_PARTS={},modsOn=[],modNotes=[];
for(const m of Mods.active()){
 for(const p of m.parts){
  const id=p.name;if(id in PARTS||id=='astronaut'||id=='tool'||TECH.some(t=>t[0].toLowerCase()==id)){modNotes.push(m.name+': there is already a part called '+id);continue}
  PARTS[id]=p.cost;MOD_PARTS[id]=p;BIG[id]=[p.wide?1:.5,p.height,p.weight];
  if(p.type=='tank')tankSpec[id]={height:p.height,cap:p.capacity,fuel:p.fuel};if(p.type=='engine')engineSpec[id]={thrust:p.thrust,rate:p.burn,fuel:p.fuel};if(p.type!='block')SHIP.push(id);
  EXTRA_MAKE[id]=g=>{
   const w=p.wide?2:1,h=p.height,skin=mat(p.color,{roughness:.6});
   for(const s of p.shape){const geo=s.is=='box'?box(1,1,1):s.is=='sphere'?new T.SphereGeometry(.5,16,10):s.is=='cone'?new T.ConeGeometry(.5,1,18):cyl(.5,.5,1,18),o=mesh(geo,mat(s.color,s.glow?{emissive:new T.Color(s.color).getHex(),emissiveIntensity:s.glow*1.6}:{roughness:.6}),...s.at,g);o.scale.fromArray(s.size);o.rotation.set(...s.turn.map(a=>a*Math.PI/180))}
   if(p.type=='engine'){if(!p.shape.length){mesh(cyl(.3*w,.42*w,.55,20),dark,0,.29,0,g);mesh(cyl(.38*w,.34*w,.4,20),skin,0,.77,0,g)}plume(g,.4*w,p.fuel=='xenon'?1:p.fuel=='hydrogen'||p.fuel=='hydrolox'?2:p.fuel=='solid'?3:p.fuel=='methalox'?4:0)}
   else if(!p.shape.length){if(p.type=='tank'){mesh(cyl(.46*w,.46*w,h*.88,22),skin,0,h/2,0,g);for(const y of [.08,h-.08])mesh(cyl(.48*w,.48*w,.1,22),steel,0,y,0,g)}else mesh(box(p.type=='block'?1:.96*w,h,p.type=='block'?1:.96*w),skin,0,h/2,0,g)}
  }
 }
 for(const [id,c] of Object.entries(m.change)){if(!Object.hasOwn(PARTS,id)||MOD_PARTS[id]){modNotes.push(m.name+': no part called '+Mods.text(id,24)+' to change');continue}if(c.cost)PARTS[id]=c.cost;if(engineSpec[id]){if(c.thrust)engineSpec[id].thrust=c.thrust;if(c.burn)engineSpec[id].rate=c.burn}if(c.capacity&&tankSpec[id])tankSpec[id].cap=c.capacity}
 modsOn.push(m.name)
}
// Things made from a mod that is switched off wait in the save, and come back with the mod.
{const landed=v=>v.phase=='Flight'||!v.body||isWorld(v.body),known=id=>!isNaN(id)||id=='astronaut'||Object.hasOwn(PARTS,id),old=S.parked||{},P={placed:[],vehicles:[],items:{}};
 S.placed=[...S.placed||[],...old.placed||[]].filter(e=>known(e[0])&&typeof e[5]!='string'||!P.placed.push(e));
 S.vehicles=[...S.vehicles||[],...old.vehicles||[]].filter(v=>[...v.parts||[],...v.missing||[]].every(p=>known(p.id))&&landed(v)||!P.vehicles.push(v));
 const items={...old.items};for(const [k,n] of Object.entries(S.items||{}))items[k]=(S.items&&known(k)&&old.items&&k in old.items?old.items[k]:0)+n;S.items={};for(const [k,n] of Object.entries(items))(known(k)?S.items:P.items)[k]=n;
 const n=P.placed.length+P.vehicles.length+Object.keys(P.items).length;if(n){S.parked=P;modNotes.push('Some things here need a mod that is switched off. They come back when you turn it on')}else delete S.parked;
 if(P.vehicles.some(v=>v.id===S.activeVehicle))S.activeVehicle=null}
// ---- Bigger rocket parts need pieces made in a workshop first. Half of the iron becomes steel plates, electronics need circuits and liquid engines need turbopumps.
// Small fittings, boats, sounding rockets and parts from mods keep their plain price.
const MAKES_OF={steel:[{iron:3,stone:1},1.2],circuit:[{copper:3,iron:1},3],pump:[{steel:3,circuit:1,copper:2},8]};
for(const id of SHIP){const c=PARTS[id];if(!c||c.steel||LIGHT_PARTS.includes(id)||MOD_PARTS[id]||BOAT_PARTS.includes(id)||id in SOUND_TIER||RUNWAY.includes(id)||id=='jetpack'||!((c.iron||0)+(c.copper||0)>=20))continue;
 const n={...c},e=engineSpec[id];if(n.iron){n.steel=Math.ceil(n.iron/6);n.iron=Math.ceil(n.iron/2)}
 if(e&&e.fuel!='solid'&&n.copper){n.pump=Math.ceil((c.iron+c.copper)/60);n.copper=Math.ceil(n.copper*.4)}else if(/core|sensor|solar|module|array|cockpit|capsule|wheel|drill|starship nose/.test(id)&&n.copper){n.circuit=Math.ceil(n.copper*.2);n.copper=Math.ceil(n.copper*.4)}PARTS[id]=n}
// ---- Machines. Built once from many small pieces, joined by material, and copied for every one you place.
// The first child is an unseen block: what you bump into and aim at.
const paintOf=(()=>{const L={};return (c,o={})=>L[c+JSON.stringify(o)]||=mat(c,{flatShading:false,roughness:.55,...o})})();
const PICTURE_=paintOf(0x8fd8ff,{emissive:0x1f6f94,emissiveIntensity:.9,roughness:.2});
const MACHINES={
 pipe:{core:[1.2,.4,.4],build(k){for(const x of [-.55,0,.55])k.c(.2,.2,.1,14,steel,x,.22,0,0,0,1.5708);k.c(.14,.14,1.2,14,paintOf(0xa9cbdc,{metalness:.3,roughness:.2}),0,.22,0,0,0,1.5708)}},
 'water pump':{core:[1.5,1.5,1.5],build(k){
  const b=paintOf(0x2f7fb5),y=paintOf(0xf0a21c);k.b(1.5,.16,1.5,rock,0,.08,0);k.c(.42,.42,.9,20,b,0,.62,0);k.dome(.42,.2,b,0,1.07,0);k.ring(.43,.03,steel,0,.4,0);k.ring(.43,.03,steel,0,.86,0);k.b(.5,.5,.4,dark,.0,.45,.55);k.b(.12,.06,.02,glow,0,.6,.76);
  k.pipe(.11,steel,[[0,1.15,0],[0,1.4,0],[-.6,1.4,-.2],[-.68,.3,-.3],[-.68,.1,-.7]]);k.c(.17,.17,.08,14,dark,-.68,.3,-.3);k.ring(.17,.03,y,.42,.95,0,0,1.57);k.c(.03,.03,.12,8,steel,.4,.95,0,0,0,1.57)}},
 'workshop':{core:[2.4,1.5,1.4],build(k){
  const w=paintOf(0xdfe5e9),b=paintOf(0x2f7fb5),y=paintOf(0xf0a21c);k.b(2.4,.12,1.4,rock,0,.06,0);k.b(2.3,.1,1.2,plank,0,.92,0);for(const x of [-1.02,1.02])for(const z of [-.48,.48])k.b(.1,.8,.1,dark,x,.5,z);k.b(.8,.6,.9,b,-.6,.5,0);for(const h of [.36,.52,.68])k.b(.7,.03,.02,dark,-.6,h,.46);
  k.b(.12,1.2,.12,dark,.65,1.5,-.4);k.b(.5,.22,.3,y,.65,1.95,-.22);k.c(.05,.03,.34,12,steel,.65,1.68,-.1);k.b(.5,.08,.4,steel,.65,1,-.1);k.b(.3,.03,.24,iron,.65,1.06,-.1);k.b(.9,.6,.06,w,-.55,1.4,-.5);k.b(.7,.4,.02,PICTURE_,-.55,1.42,-.46);
  k.c(.12,.12,.1,16,cu,-.15,1.03,.25);k.c(.07,.07,.16,14,steel,-.15,1.1,.25);k.b(.3,.02,.2,paintOf(0x2f8f55),-.75,.98,.22);for(const x of [-.82,-.72,-.64])k.b(.05,.03,.05,dark,x,1,.22);k.b(.1,.05,.02,glow,1,.8,.56)}},
 'shock tower':{core:[1,2.8,1],build(k){
  const c=paintOf(0x3a4350),o=paintOf(0xd07a3a,{metalness:.6,roughness:.35});k.b(1,.24,1,rock,0,.12,0);k.b(.7,.2,.7,dark,0,.34,0);k.c(.16,.24,1.9,12,c,0,1.38,0);for(let i=0;i<9;i++)k.ring(.26-.008*i,.03,o,0,.62+i*.17,0);k.c(.3,.3,.06,18,steel,0,2.3,0);k.b(.12,.05,.02,glow,0,.36,.36);k.add(new T.SphereGeometry(.26,18,12),paintOf(0xbfe9ff,{emissive:0x2a8fc0,emissiveIntensity:.7,metalness:.5,roughness:.2}),0,2.58,0)}},
 'repair post':{core:[1,1.9,1],build(k){
  const w=paintOf(0xe3e8ec),y=paintOf(0xf0a21c);k.b(1,.16,1,rock,0,.08,0);k.b(.6,.9,.5,w,0,.6,0);k.b(.5,.3,.03,PICTURE_,0,.78,.26);k.c(.07,.07,.9,10,steel,0,1.4,0);k.b(.8,.09,.09,y,.2,1.82,0);k.b(.07,.35,.07,dark,.56,1.66,0);k.c(.03,.07,.12,8,steel,.56,1.45,0);k.b(.1,.05,.02,glow,-.2,.5,.26)}},
 'electrolyzer':{core:[2.2,2,1.6],build(k){
  const w=paintOf(0xe3e8ec),blue=paintOf(0x3aa0e8,{emissive:0x135a92,emissiveIntensity:.5,roughness:.2}),pale=paintOf(0xcfe9ff,{roughness:.3});k.b(2.2,.16,1.6,rock,0,.08,0);k.b(1,1.3,1,w,-.5,.8,0);k.b(1.04,.1,1.04,dark,-.5,1.5,0);for(let i=0;i<5;i++)k.b(.08,.9,.04,blue,-.84+i*.17,.85,.51);
  for(const [x,c,h] of [[.42,pale,1.6],[.85,paintOf(0xd9793a),1.3]]){k.c(.2,.2,h,18,c,x,h/2+.16,-.2);k.dome(.2,.16,c,x,h+.16,-.2);k.ring(.205,.02,steel,x,.5,-.2)}k.pipe(.04,cu,[[0,1.2,0],[.2,1.3,.1],[.42,1.3,.02]]);k.pipe(.04,cu,[[0,.8,.1],[.4,.9,.25],[.85,.9,.02]]);k.b(.7,.4,.3,dark,.6,.36,.45);k.b(.3,.16,.02,PICTURE_,.6,.42,.61);for(const x of [-.75,-.25])k.c(.05,.05,.2,8,cu,x,1.62,0)}},
 'mining drill':{core:[.9,1,.9],build(k){
  const y=paintOf(0xf0a21c),d=paintOf(0x2c333b);k.b(.84,.2,.84,d,0,.9,0);for(const x of [-.36,.36])for(const z of [-.36,.36])k.b(.08,.7,.08,y,x,.5,z);k.b(.84,.08,.08,y,0,.2,.36);k.b(.84,.08,.08,y,0,.2,-.36);k.b(.4,.3,.4,steel,0,.68,0);k.c(.13,.13,.2,16,d,0,.46,0);
  k.c(.2,.02,.42,16,steel,0,.2,0);for(let i=0;i<4;i++)k.ring(.2-i*.045,.022,d,0,.36-i*.1,0);k.b(.26,.34,.26,paintOf(0x8a6a40),.24,.56,.24);k.b(.1,.05,.02,glow,0,.9,.43)}},
 'power pole':{core:[.4,4.6,.4],build(k){
  k.c(.1,.14,4.6,10,bark,0,2.3,0);k.b(1.5,.12,.12,plank,0,4.2,0);k.b(1.1,.1,.1,plank,0,3.75,0);for(const x of [-.62,0,.62]){k.c(.05,.07,.18,10,paintOf(0xdfe8ec),x,4.35,0);k.c(.02,.02,.1,6,cu,x,4.46,0)}k.c(.2,.26,.16,10,rock,0,.06,0);k.b(.26,.34,.16,dark,0,1.5,.16);k.b(.1,.05,.02,glow,0,1.58,.245)}},
 'base battery':{core:[1.5,1.6,.9],build(k){
  const w=paintOf(0xdfe5e9),b=paintOf(0x2f7fb5);k.b(1.6,.14,1,rock,0,.07,0);k.b(1.44,1.35,.8,w,0,.8,0);for(const x of [-.48,0,.48]){k.b(.42,1.12,.05,dark,x,.82,.4);for(let i=0;i<4;i++)k.b(.32,.18,.03,b,x,.42+i*.26,.43)}k.b(1.5,.08,.86,dark,0,1.5,0);for(const x of [-.4,.4]){k.c(.07,.07,.16,10,cu,x,1.6,0);k.c(.1,.1,.04,10,dark,x,1.56,0)}k.b(.12,.06,.02,glow,.58,1.42,.41)}},
 'boat dock':{core:[2.4,.3,6,.22],build(k){
  for(let i=0;i<15;i++)k.b(2.4,.08,.36,i%4==1?paintOf(0x8a6238,{roughness:.9}):plank,0,.33,-2.8+i*.4);for(const x of [-.95,.95]){k.b(.12,.18,6,bark,x,.2,0);for(const z of [-2.7,-.9,.9,2.7])k.c(.11,.11,z==-2.7?4.4:3.6,10,bark,x*1.18,z==-2.7?-.9:-1.3,z)}
  for(const x of [-1.12,1.12]){k.c(.15,.15,.08,12,dark,x,1.33,-2.7)}k.ring(.24,.06,paintOf(0xe8542f),1.14,.75,-2.55,0,1.57);k.b(.4,.9,.3,paintOf(0x2f7fb5),-.85,.82,-1.7);k.b(.26,.16,.02,PICTURE_,-.85,1.05,-1.54);k.pipe(.03,dark,[[-.85,.7,-1.54],[-.7,.42,-1.4],[-.8,.4,-2.2]]);k.o(.08,glow,-.85,1.32,-1.7)}},
 // Kiln: a clay dome over a stone ring, with a pile of firewood
 3:{core:[2,1.4,2],smoke:[0,2,-.3,.7],build(k){
  const clay=paintOf(0xb0714a,{roughness:.95}),soot=paintOf(0x1c1816,{roughness:1});
  k.c(1,1.05,.3,20,brick,0,.15,0);k.dome(.92,1.05,clay,0,.3,0);for(const y of [.55,.85])k.ring(.92*Math.sqrt(1-((y-.3)/1.05)**2)+.005,.025,paintOf(0x8c5637,{roughness:1}),0,y,0);
  k.c(.2,.27,.55,14,clay,0,1.5,-.3);k.ring(.21,.045,soot,0,1.78,-.3);k.c(.15,.15,.03,12,soot,0,1.775,-.3);
  k.arch(.36,.34,.3,brick,0,.3,.78,.1);k.b(.6,.5,.02,soot,0,.52,.83);k.b(.5,.1,.16,glow,0,.36,.86);for(const x of [-.15,.02,.16])k.o(.075,glow,x,.44,.88);
  for(let i=0;i<5;i++)k.log(.07,.75,.8-(i>2?.07:0)+(i%3)*.14-(i>2?0:.07),.08+(i>2?.12:0),.72)}},
 // Furnace: brick body held by iron, coals behind a grate, ore waiting on top
 4:{core:[2,1.5,2],smoke:[.52,3.1,-.5,.8],build(k){
  k.b(2,.18,2,rock,0,.09,0);k.b(1.72,1.2,1.72,brick,0,.78,0);k.b(1.9,.14,1.9,rock,0,1.44,0);
  for(const x of [-.87,.87])for(const z of [-.87,.87])k.b(.09,1.2,.09,dark,x,.78,z);for(const y of [.32,1.22]){for(const z of [-.88,.88])k.b(1.76,.07,.04,dark,0,y,z);for(const x of [-.88,.88])k.b(.04,.07,1.76,dark,x,y,0)}
  k.arch(.4,.42,.16,rock,0,.3,.9,.13);k.b(.72,.62,.03,paintOf(0x17110e,{roughness:1}),0,.6,.875);k.b(.66,.16,.1,glow,0,.4,.89);for(let i=0;i<5;i++)k.o(.08,glow,-.26+i*.13,.5+(i%2)*.04,.9);
  for(let i=0;i<5;i++)k.b(.03,.46,.03,dark,-.24+i*.12,.56,.97);k.b(.62,.03,.03,dark,0,.76,.97);
  k.b(.6,.5,.04,dark,.66,.56,1.02,0,-1.05);k.c(.03,.03,.14,8,steel,.76,.56,1.12,1.57);
  k.b(.56,1.35,.56,brick,.52,2.1,-.5);k.b(.68,.12,.68,rock,.52,2.8,-.5);k.b(.36,.1,.36,paintOf(0x17110e,{roughness:1}),.52,2.84,-.5);
  k.c(.46,.26,.36,4,dark,-.42,1.69,.2,0,.785);for(let i=0;i<7;i++)k.o(.12,i%2?iron:cu,-.42+Math.cos(i*2.4)*.2,1.86+(i%3)*.03,.2+Math.sin(i*2.4)*.2)}},
 // Blast furnace: a banded stack with a hot-air ring, a stove beside it and glowing iron running out
 16:{core:[2.4,3,2.4],smoke:[0,3.9,0,.9],build(k){
  const red=paintOf(0x7c3f2c,{roughness:.7,metalness:.25});k.c(1.12,1.2,.35,24,rock,0,.17,0);k.c(.86,.98,.85,24,brick,0,.75,0);k.c(.6,.86,1.75,24,red,0,2.05,0);k.c(.68,.6,.3,24,red,0,3.07,0);
  for(const [y,q] of [[1.2,.87],[1.65,.79],[2.1,.72],[2.55,.655]])k.ring(q,.035,dark,0,y,0);
  k.ring(1.02,.085,steel,0,1.08,0);for(let i=0;i<6;i++){const a=i*1.047+.5;k.c(.05,.05,.36,8,steel,Math.cos(a)*.97,.88,Math.sin(a)*.97,0,0,0)}
  k.c(.98,.98,.05,24,dark,0,2.86,0);for(let i=0;i<10;i++){const a=i*.628;k.b(.03,.36,.03,steel,Math.cos(a)*.94,3.06,Math.sin(a)*.94)}k.ring(.94,.018,steel,0,3.24,0);
  k.c(.5,.34,.3,16,dark,0,3.38,0);k.c(.2,.24,.4,14,steel,0,3.7,0);
  k.c(.26,.26,1.7,16,paintOf(0x9aa3aa,{metalness:.5}),-.86,1.05,-.78);k.dome(.26,.2,dark,-.86,1.9,-.78);k.b(.12,.12,.5,steel,-.86,1.45,-.5);
  k.arch(.26,.26,.2,rock,0,.2,.98,.1);k.b(.42,.38,.03,glow,0,.42,.97);k.b(.34,.12,.34,rock,0,.12,1.05);k.b(.16,.04,.36,glow,0,.19,1.05);
  for(let y=.4;y<2.8;y+=.24)k.b(.3,.03,.03,steel,.3+.5,y,-.62,0,.9);for(const q of [-.13,.13])k.b(.03,2.5,.03,steel,.8+q*.62,1.6,-.62-q*.78)}},
 // Auto miner: a drill in a tripod, a motor and a crate of what it dug up
 5:{core:[2,1.4,2],smoke:[-.62,1.75,-.62,.45],build(k){
  const y=paintOf(0xe2a122,{metalness:.2,roughness:.45});for(const [x,z] of [[-.85,-.85],[.85,-.85],[-.85,.85],[.85,.85]]){k.bar(.05,y,[x,.05,z],[x*.24,2.45,z*.24]);k.c(.13,.15,.08,12,dark,x,.04,z)}
  for(const [h,q] of [[.75,.68],[1.45,.49]])for(const z of [-q,q]){k.bar(.028,dark,[-q,h,z],[q,h,z]);k.bar(.028,dark,[z,h,-q],[z,h,q])}
  k.c(.26,.26,.4,18,y,0,2.45,0);k.c(.29,.29,.07,18,dark,0,2.3,0);k.c(.13,.13,.14,14,steel,0,2.7,0);k.ring(.13,.03,steel,0,2.8,0,1.57);
  k.turn([0,1.2,0],[1.5708,0,0],t=>{t.c(.06,.06,2.1,10,steel,0,0,0,1.5708);for(let i=0;i<22;i++)t.b(.2,.09,.03,dark,Math.cos(i*.75)*.13,Math.sin(i*.75)*.13,.95-i*.082,.3,0,i*.75);t.cone(.16,.32,12,steel,0,0,1.12,1.5708)});
  k.c(.34,.42,.12,16,rock,0,.05,0);for(let i=0;i<8;i++)k.o(.09,rock,Math.cos(i*.8)*.4,.06,Math.sin(i*.8)*.4);
  k.b(.56,.42,.5,dark,-.62,.98,-.62);k.b(.5,.3,.02,y,-.62,.98,-.365);for(let i=0;i<4;i++)k.b(.4,.03,.02,dark,-.62,.88+i*.07,-.352);k.c(.05,.05,.4,10,steel,-.62,1.36,-.62);
  k.b(.66,.05,.56,plank,.62,.1,.62);for(const z of [.35,.89])k.b(.7,.34,.05,plank,.62,.24,z);for(const x of [.29,.95])k.b(.05,.34,.56,plank,x,.24,.62);for(let i=0;i<9;i++)k.o(.11,[rock,iron,cu][i%3],.62+Math.cos(i*2.4)*.2,.36+(i%2)*.05,.62+Math.sin(i*2.4)*.16)}},
 // Steam engine: a riveted boiler, brass fittings and a big flywheel
 6:{core:[2,1.5,2],smoke:[-.6,2.75,-.25,.75],build(k){
  const green=paintOf(0x2c5a45,{metalness:.35,roughness:.42}),brass=paintOf(0xc79a3f,{metalness:.75,roughness:.28});for(const z of [-.68,.2])k.b(1.9,.12,.14,dark,0,.16,z);for(const x of [-.7,.1,.75])k.b(.16,.12,1.1,plank,x,.06,-.24);
  k.c(.46,.46,1.35,28,green,-.2,.82,-.24,0,0,1.5708);for(const x of [-.72,-.3,.12])k.ring(.465,.022,brass,x,.82,-.24,0,1.5708);k.c(.48,.48,.08,28,dark,-.9,.82,-.24,0,0,1.5708);k.c(.12,.12,.04,16,brass,-.95,.82,-.24,0,0,1.5708);
  k.b(.55,1,1,dark,.68,.66,-.24);k.b(.02,.36,.46,brass,.965,.56,-.24);k.b(.02,.24,.34,glow,.98,.54,-.24);for(let i=0;i<4;i++)k.b(.03,.28,.025,dark,.99,.54,-.36+i*.08);
  k.c(.13,.13,1.1,16,dark,-.6,1.75,-.25);k.c(.21,.13,.22,16,dark,-.6,2.38,-.25);k.ring(.21,.02,brass,-.6,2.49,-.25);k.c(.15,.15,.24,16,brass,-.05,1.36,-.25);k.dome(.15,.13,brass,-.05,1.48,-.25);
  k.c(.02,.02,.2,8,brass,.45,1.24,-.1);k.o(.05,brass,.45,1.37,-.1);k.c(.09,.09,.03,16,paintOf(0xf2efe4),.3,1.22,.14,1.2);k.ring(.09,.014,brass,.3,1.225,.152,-.37);
  k.c(.15,.15,.5,18,dark,-.62,.5,.44,0,0,1.5708);k.c(.16,.16,.04,18,brass,-.36,.5,.44,0,0,1.5708);k.bar(.022,steel,[-.36,.5,.44],[.28,.56,.5]);k.b(.14,.55,.12,dark,.35,.32,.4);
  k.turn([.35,.62,.72],[0,0,0],t=>{t.ring(.52,.05,paintOf(0xa23325,{metalness:.3,roughness:.4}),0,0,0,1.5708);t.c(.09,.09,.16,14,steel,0,0,0,1.5708);for(let i=0;i<6;i++)t.b(.045,1,.035,paintOf(0xa23325,{metalness:.3,roughness:.4}),0,0,0,0,0,i*.5236)})}},
 // Refinery: two columns with walkways, a tank, pipes and a small flare
 8:{core:[2,1.5,2],smoke:[.72,3.5,-.68,.5],build(k){
  const w=paintOf(0xdfe5e8,{metalness:.35,roughness:.38}),o=paintOf(0xd8702a,{roughness:.5});k.b(2,.14,2,rock,0,.07,0);
  k.c(.3,.3,2.7,24,w,-.5,1.49,-.5);k.dome(.3,.2,w,-.5,2.84,-.5);k.c(.21,.21,1.9,20,w,.2,1.09,-.62);k.dome(.21,.15,w,.2,2.04,-.62);for(const y of [.6,1.3,2,2.6])k.ring(.305,.02,steel,-.5,y,-.5);for(const y of [.7,1.5])k.ring(.215,.018,steel,.2,y,-.62);
  for(const y of [1.65,2.45]){k.c(.52,.52,.035,20,dark,-.5,y,-.5);for(let i=0;i<9;i++){const a=i*.7;k.c(.012,.012,.26,6,o,-.5+Math.cos(a)*.5,y+.14,-.5+Math.sin(a)*.5)}k.ring(.5,.014,o,-.5,y+.27,-.5)}
  for(const z of [-.1,.1])k.b(.025,2.4,.025,o,-.93,1.3,-.5+z);for(let y=.3;y<2.4;y+=.18)k.b(.02,.02,.2,o,-.93,y,-.5);
  k.c(.36,.36,1.3,24,w,.18,.68,.5,0,0,1.5708);for(const x of [-.47,.83])k.dome(.36,.16,w,x,.68,.5,x<0?1.5708:-1.5708);for(const x of [-.25,.6])k.b(.14,.3,.6,dark,x,.28,.5);for(const x of [-.25,.6])k.ring(.365,.018,o,x,.68,.5,0,1.5708);
  k.pipe(.05,steel,[[-.5,2.95,-.5],[-.5,3.12,-.5],[.2,3.12,-.62],[.2,2.1,-.62]]);k.pipe(.045,o,[[.2,.45,-.42],[.2,.45,-.1],[.2,1.2,-.1],[.2,1.2,.5],[.2,1,.5]]);k.pipe(.045,steel,[[-.5,.5,-.2],[-.5,.5,.1],[-.75,.5,.1],[-.75,.5,.8],[-.75,.12,.8]]);
  k.pipe(.035,steel,[[.4,1.75,-.62],[.72,1.75,-.68],[.72,3.1,-.68]]);k.c(.06,.045,.14,10,dark,.72,3.15,-.68);k.cone(.07,.34,10,glow,.72,3.38,-.68);
  k.b(.3,.42,.12,dark,.78,.4,-.05);k.b(.2,.12,.02,paintOf(0x5dff9a,{emissive:0x2bd06a,emissiveIntensity:.8}),.78,.5,.02);k.turn([-.75,.62,.45],[1.5708,0,0],t=>{t.ring(.12,.018,paintOf(0xc9402c),0,0,0,1.5708);t.b(.22,.02,.02,paintOf(0xc9402c),0,0,0);t.b(.02,.22,.02,paintOf(0xc9402c),0,0,0)})}},
 // Sawmill: a log on its carriage running into a toothed blade
 13:{core:[2.2,.85,1],build(k){
  for(const x of [-.95,0,.95])for(const z of [-.4,.4])k.b(.12,.62,.12,plank,x,.31,z);for(const z of [-.4,.4])k.b(2.1,.1,.08,plank,0,.2,z);k.b(2.2,.08,.42,plank,0,.66,-.29);k.b(2.2,.08,.42,plank,0,.66,.29);
  for(const z of [-.32,.1])k.b(2.1,.03,.04,steel,0,.715,z);k.log(.17,1.15,-.52,.9,-.12,1);k.b(.05,.22,.4,dark,-1.02,.83,-.12);k.b(.75,.05,.2,paintOf(0xd9a86a,{roughness:.9}),.62,.74,-.26);k.b(.75,.05,.2,paintOf(0xd9a86a,{roughness:.9}),.66,.79,-.24);
  k.b(.4,.3,.3,paintOf(0x2c5a45,{metalness:.3}),.1,.4,.27);k.c(.1,.1,.06,14,dark,.1,.5,.45,1.5708);for(let i=0;i<9;i++)k.o(.09,paintOf(0xd9b27c,{roughness:1}),.12+Math.cos(i*2.4)*.22,.05,Math.sin(i*2.4)*.2);
  k.b(.5,.05,.09,paintOf(0xc9402c),.1,1.33,0);k.b(.05,.62,.05,dark,.36,1.03,.1);
  k.turn([.1,.78,0],[0,0,0],t=>{t.c(.5,.5,.03,32,steel,0,0,0,1.5708);for(let i=0;i<24;i++){const a=i*.2618;t.b(.05,.07,.028,steel,Math.cos(a)*.505,Math.sin(a)*.505,0,0,0,a+.45)}t.c(.09,.09,.08,14,dark,0,0,0,1.5708)})}},
 // Windmill: a tapered tower with a shingled cap and lattice sails
 15:{core:[1.8,3.4,1.8],build(k){
  k.c(.92,1,.35,12,rock,0,.17,0);k.c(.56,.86,2.7,12,brick,0,1.68,0);k.c(.74,.74,.07,16,plank,0,2.95,0);for(let i=0;i<10;i++){const a=i*.628;k.b(.03,.24,.03,plank,Math.cos(a)*.7,3.1,Math.sin(a)*.7)}k.ring(.7,.016,plank,0,3.22,0);
  k.c(.5,.52,.45,12,plank,0,3.2,0);k.cone(.66,.75,12,paintOf(0x6b3a2c,{roughness:.9,flatShading:true}),0,3.8,0);k.o(.07,steel,0,4.2,0);
  k.arch(.22,.5,.1,rock,0,.3,.8,.08);k.b(.4,.72,.05,plank,0,.64,.82);k.o(.03,steel,.12,.62,.86);for(const [a,y] of [[1.9,1.7],[4.2,1.4],[0,2.1]]){const q=.86-(y-.33)*.111;k.b(.24,.32,.06,plank,Math.sin(a)*q,y,Math.cos(a)*q,0,a);k.b(.16,.24,.07,paintOf(0xffd98a,{emissive:0x8a5a18}),Math.sin(a)*q,y,Math.cos(a)*q,0,a)}
  k.c(.07,.07,.5,10,dark,0,3.2,.62,1.5708);k.turn([0,3.2,.86],[0,0,0],t=>{t.c(.13,.13,.16,14,dark,0,0,0,1.5708);const sail=paintOf(0xede4d0,{roughness:1,side:T.DoubleSide});for(let n=0;n<4;n++){const a=n*1.5708,at=(x,y)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)],B=(w,h,d,m,x,y,z)=>{const q=at(x,y);t.b(w,h,d,m,q[0],q[1],z,0,0,a)};
   B(.07,1.9,.06,plank,0,.95,0);B(.03,1.45,.03,plank,.4,1.15,0);for(let i=0;i<7;i++)B(.42,.025,.03,plank,.2,.45+i*.235,0);B(.36,1.38,.012,sail,.21,1.15,.022)}})}},
 // Generator: a diesel engine turning copper coils
 17:{core:[2,1.05,1.4],smoke:[.12,1.98,-.38,.45],build(k){
  const y=paintOf(0xd99a1f,{metalness:.2,roughness:.42}),lit=paintOf(0x5dff9a,{emissive:0x2bd06a,emissiveIntensity:.8});for(const z of [-.55,.55])k.b(2,.12,.14,dark,0,.06,z);k.b(1.85,.2,1.05,dark,0,.22,0);
  k.b(.82,.62,.74,y,.12,.64,0);k.b(.66,.14,.5,dark,.12,1.02,0);for(let i=0;i<4;i++)k.c(.055,.055,.09,12,steel,-.1+i*.15,1.12,.12);for(let i=0;i<5;i++)k.b(.6,.035,.02,dark,.12,.46+i*.085,.38);k.b(.86,.05,.78,dark,.12,.35,0);
  k.b(.12,.86,.94,y,.78,.76,0);k.b(.03,.7,.78,dark,.85,.76,0);for(let i=0;i<9;i++)k.b(.03,.7,.018,steel,.875,.76,-.34+i*.085);k.c(.05,.05,.08,10,steel,.78,1.22,.2);k.pipe(.04,dark,[[.5,.96,.2],[.62,1.06,.2],[.76,1.06,.2]]);
  k.pipe(.05,steel,[[.12,.95,-.3],[.12,1.12,-.38],[.12,1.72,-.38]]);k.c(.09,.09,.34,16,dark,.12,1.38,-.38);k.b(.14,.02,.12,steel,.15,1.78,-.38,0,0,.5);
  for(const x of [-.4,-.95]){k.ring(.38,.045,y,x,.72,0,0,1.5708);k.b(.08,.24,.4,dark,x,.36,0)}for(let i=0;i<6;i++){const a=i*1.047+.52;k.c(.02,.02,.55,8,steel,-.675,.72+Math.sin(a)*.38,Math.cos(a)*.38,0,0,1.5708)}k.c(.13,.13,.1,14,dark,-.99,.72,0,0,0,1.5708);
  k.turn([-.675,.72,0],[0,1.5708,0],t=>{t.c(.05,.05,.75,10,steel,0,0,0,1.5708);t.c(.17,.17,.44,14,dark,0,0,0,1.5708);const wire=paintOf(0xc8743a,{metalness:.7,roughness:.3});for(let i=0;i<6;i++){const a=i*1.047;t.b(.13,.13,.46,wire,Math.cos(a)*.21,Math.sin(a)*.21,0,0,0,a)}});
  k.b(.44,.4,.1,dark,-.32,1.1,.44,-.12);k.b(.05,.5,.05,dark,-.32,.7,.45);k.b(.2,.12,.02,lit,-.4,1.18,.495,-.12);for(let i=0;i<3;i++)k.c(.032,.032,.02,12,i?i>1?paintOf(0xc9402c):lit:paintOf(0xf2efe4),-.45+i*.12,1.02,.485,1.45);k.c(.035,.035,.02,12,paintOf(0xf2efe4),-.18,1.18,.495,1.45)}},
 // Tracking station: a big dish on a turning yoke, and a cabin with a window
 'tracking station':{core:[3.2,3,3.2],build(k){
  const w=paintOf(0xe6ebee,{roughness:.45,metalness:.15}),wide=paintOf(0xeef2f4,{roughness:.4,metalness:.2,side:T.DoubleSide}),blue=paintOf(0x2f6f9f,{roughness:.5}),glass=paintOf(0x9fe0ff,{emissive:0x1f6f94,emissiveIntensity:.9,roughness:.2});
  k.c(1.6,1.7,.22,28,rock,0,.11,0);k.ring(1.6,.03,blue,0,.225,0);k.c(.34,.52,1.1,20,w,0,.77,-.15);k.ring(.44,.03,blue,0,.75,-.15);k.c(.44,.44,.12,20,dark,0,1.36,-.15);
  k.b(1.5,.78,.72,w,0,.61,1);k.b(1.6,.07,.84,blue,0,1.03,1);k.b(.84,.3,.03,dark,-.2,.7,1.36);k.b(.78,.25,.03,glass,-.2,.7,1.37);for(const x of [-.33,-.07])k.b(.025,.25,.04,dark,x,.7,1.375);k.b(.32,.62,.03,blue,.5,.54,1.365);k.o(.025,steel,.6,.54,1.39);k.b(.4,.06,.2,rock,.5,.25,1.45);
  k.b(.34,.18,.3,dark,.42,1.15,.92);for(let i=0;i<4;i++)k.b(.28,.014,.31,steel,.42,1.1+i*.035,.92);k.c(.02,.02,.7,8,steel,-.62,1.4,.8);k.o(.045,paintOf(0xff4a3a,{emissive:0xd02010,emissiveIntensity:1.2}),-.62,1.77,.8);k.pipe(.035,dark,[[.55,.3,.62],[.55,.3,.2],[.3,.3,-.05]]);
  k.turn([0,1.42,-.15],[0,0,0],t=>{t.c(.36,.4,.14,20,dark,0,.07,0);for(const x of [-.34,.34])t.b(.12,.72,.3,w,x,.46,0);t.c(.09,.09,.86,14,steel,0,.72,0,0,0,1.5708);
   const lean=.72,at=(y,z)=>[.72+y*Math.cos(lean)-z*Math.sin(lean),y*Math.sin(lean)+z*Math.cos(lean)],P=[];for(let i=0;i<=12;i++){const q=1.18*i/12;P.push(new T.Vector2(Math.max(.001,q),q*q*.32))}
   t.add(new T.LatheGeometry(P,36),wide,0,...at(.12,0),lean);t.ring(1.18,.028,blue,0,...at(.12+.4455,0),lean);t.c(.22,.3,.2,18,dark,0,...at(.03,0),lean);t.b(.24,.3,.5,dark,0,.72,-.42);
   for(let i=0;i<8;i++){const a=i*.7854,q=(d,h)=>{const z=Math.sin(a)*d,[Y,Z]=at(h,z);return [Math.cos(a)*d,Y,Z]};t.bar(.018,dark,q(.25,.1),q(1.1,.12+1.21*.32-.03))}
   for(let i=0;i<3;i++){const a=i*2.094+.5,q=(d,h)=>{const [Y,Z]=at(h,Math.sin(a)*d);return [Math.cos(a)*d,Y,Z]};t.bar(.016,steel,q(.85,.36),q(.06,1))}t.c(.1,.07,.16,14,dark,0,...at(1,0),lean);t.o(.05,glow,0,...at(1.12,0))})}},
 // Launch pad: a concrete deck with vents, lights, a fuel tank and a service tower
 10:{build(k){
  const con=paintOf(0x9b9d9e,{roughness:.95}),yel=paintOf(0xe6b32a,{roughness:.7}),w=paintOf(0xeef2f4,{roughness:.4,metalness:.2}),red=paintOf(0xc23a26,{roughness:.5}),black=paintOf(0x17191c,{roughness:1}),deck=(a,b,m,y=.4)=>k.add(new T.RingGeometry(a,b,48,1),m,0,y,0,-1.5708);
  k.c(3.05,3.4,.4,32,con,0,.195,0);k.c(3.3,3.42,.12,32,dark,0,.06,0);deck(0,1.02,black,.401);deck(1.02,1.12,steel,.403);deck(1.72,1.84,yel,.403);deck(2.82,2.9,yel,.403);
  for(let i=0;i<8;i++){const a=i*.7854+.39;k.b(.1,.006,.42,yel,Math.sin(a)*1.45,.402,Math.cos(a)*1.45,0,a)}for(let i=0;i<9;i++)k.b(1.7-Math.abs(i-4)*.17,.012,.05,steel,0,.402,-.8+i*.2);
  for(let i=0;i<12;i++){const a=i*.5236+.26;if(Math.abs(Math.sin(a)*3-2.5)<.75&&Math.abs(Math.cos(a)*3)<1.2)continue;k.c(.07,.09,.1,10,dark,Math.sin(a)*2.96,.45,Math.cos(a)*2.96);k.o(.055,glow,Math.sin(a)*2.96,.52,Math.cos(a)*2.96)}
  const X=2.62,q=.3,H=7;for(const x of [-q,q])for(const z of [-q,q])k.b(.08,H,.08,red,X+x,.4+H/2,z);
  for(let i=0;i<7;i++){const y=.4+i,m=i%2?w:red;for(const s of [-q,q]){k.bar(.025,m,[X-q,y+.05,s],[X+q,y+.95,s]);k.bar(.025,m,[X+s,y+.95,-q],[X+s,y+.05,q]);k.b(.6,.05,.05,m,X,y+1,s);k.b(.05,.05,.6,m,X+s,y+1,0)}}
  for(const y of [2.4,4.4,6.4]){k.b(.95,.04,.95,dark,X,y,0);for(const s of [-.46,.46]){k.b(.95,.025,.025,yel,X,y+.32,s);k.b(.025,.025,.95,yel,X+.46,y+.32,s*0);for(const e of [-.46,.46])k.b(.025,.32,.025,yel,X+e,y+.16,s)}}
  for(const z of [-.12,.12])k.b(.025,H,.025,steel,X+.36,.4+H/2,z);for(let y=.6;y<7.2;y+=.24)k.b(.025,.025,.24,steel,X+.36,y,0);
  k.b(.75,.09,.09,red,X-.62,4.7,0);k.b(.75,.05,.05,w,X-.62,4.95,0);k.pipe(.04,black,[[X-.3,2.7,.2],[X-.7,2.45,.2],[X-.95,2.6,.2]]);k.c(.07,.07,.12,12,steel,X-.98,2.62,.2,0,0,1.2);
  k.b(.12,.5,.12,steel,X,7.65,0);k.o(.1,paintOf(0xff4a3a,{emissive:0xd02010,emissiveIntensity:1.2}),X,7.95,0);for(const z of [-.5,.5]){k.b(.1,.16,.22,dark,X-.42,6.7,z*.8);k.b(.02,.12,.18,paintOf(0xfff4d0,{emissive:0xffe6a0,emissiveIntensity:.9}),X-.48,6.7,z*.8)}
  k.c(.27,.27,1,22,w,-2.36,.85,-1.36,1.5708,0,1.05);k.ring(.275,.02,red,-2.36,.85,-1.36,0,.524);for(const e of [-1,1])k.b(.36,.3,.08,dark,-2.36-e*.16,.52,-1.36+e*.28,0,.524);k.pipe(.035,steel,[[-2.05,.55,-1.2],[-1.75,.45,-1],[-1.15,.45,-.55]])}},
 1:{build(k){
  for(let i=0;i<9;i++)k.o(.17+.03*Math.sin(i*4),rock,Math.cos(i*.698)*.62,.09,Math.sin(i*.698)*.62);k.c(.5,.55,.05,14,paintOf(0x1c1816,{roughness:1}),0,.03,0);for(let i=0;i<6;i++){const a=i*1.047;k.bar(.06,bark,[Math.cos(a)*.44,.06,Math.sin(a)*.44],[-Math.cos(a)*.06,.58,-Math.sin(a)*.06])}
  for(let i=0;i<6;i++)k.o(.08,glow,Math.cos(i*2.4)*.2,.09,Math.sin(i*2.4)*.2);k.cone(.26,.85,9,glow,0,.5,0);k.cone(.15,.6,8,paintOf(0xffe08a,{emissive:0xffc040,emissiveIntensity:1.3}),.02,.42,.13);for(const [x,z,h] of [[.17,.03,.5],[-.14,.1,.55],[0,-.17,.45]])k.cone(.11,h,7,glow,x,.3,z);
  const l=new T.PointLight(0xff8a30,1.5,14);l.position.y=1;k.g.add(l)}},
 lamp:{core:[.3,2.5,.3],build(k){
  k.c(.17,.2,.14,12,dark,0,.07,0);k.c(.1,.13,.3,12,dark,0,.28,0);k.c(.045,.06,2.1,12,dark,0,1.3,0);for(const y of [.45,2.2])k.ring(.06,.018,steel,0,y,0);k.c(.17,.09,.08,6,dark,0,2.36,0);k.c(.12,.1,.3,6,glow,0,2.55,0);for(let i=0;i<6;i++){const a=i*1.047+.52;k.b(.02,.34,.02,dark,Math.sin(a)*.14,2.55,Math.cos(a)*.14)}k.cone(.23,.18,6,dark,0,2.8,0);k.o(.03,steel,0,2.91,0);
  const l=new T.PointLight(0xffd080,1.4,16);l.position.y=2.5;k.g.add(l)}},
 chest:{core:[1,.72,.7],build(k){
  const band=paintOf(0x3c444d,{metalness:.6,roughness:.4}),brass=paintOf(0xc79a3f,{metalness:.75,roughness:.28});k.b(.96,.44,.64,plank,0,.24,0);k.add(new T.CylinderGeometry(.32,.32,.96,18,1,false,0,Math.PI),plank,0,.46,0,0,0,1.5708).scale.x=.72;
  for(const x of [-.36,.36]){k.b(.08,.46,.67,band,x,.24,0);k.add(new T.CylinderGeometry(.335,.335,.08,18,1,false,0,Math.PI),band,x,.46,0,0,0,1.5708).scale.x=.72}k.b(.98,.045,.66,band,0,.45,0);k.b(.98,.05,.66,band,0,.03,0);k.b(.15,.18,.04,brass,0,.43,.335);k.b(.03,.06,.05,band,0,.41,.34);for(const x of [-.5,.5])k.ring(.07,.014,band,x,.3,0,0,1.5708)}}
};
// ---- Ship parts, made the same way. Trim keeps its own colour when a part is painted.
const PW=paintOf(0xe4e9ec,{roughness:.45,metalness:.1}),PG=paintOf(0x98a2ac,{metalness:.5,roughness:.35}),PD=paintOf(0x2b3139,{roughness:.6,metalness:.25}),PO=paintOf(0xd8702a),PR=paintOf(0xc9402c),PY=paintOf(0xe2b02c),GOLD=paintOf(0xc9a24a,{metalness:.5,roughness:.35}),COPPER=paintOf(0xc8743a,{metalness:.6,roughness:.3}),CELLS=paintOf(0x1d4483,{metalness:.5,roughness:.22}),GREEN=paintOf(0x5dff9a,{emissive:0x2bd06a,emissiveIntensity:.8}),PICTURE=paintOf(0x8fd8ff,{emissive:0x1f6f94,emissiveIntensity:.9,roughness:.2}),GLASS=paintOf(0x9fdcff,{transparent:true,opacity:.3,metalness:.4,roughness:.08}),BELL=paintOf(0x4a4f57,{metalness:.5,roughness:.4,side:T.DoubleSide});
const TRIM=new Set([PG,PD,GOLD,COPPER,CELLS,GREEN,PICTURE,GLASS,BELL,glow,steel,dark]),STEP=(n,fn)=>{for(let i=0;i<n;i++)fn(i*TAU/n,i)};
// A barrel from floor to top with flanges, a cable duct and a coloured band
const barrel=(k,h,q,m,band)=>{k.c(q,q,h-.14,30,m,0,h/2,0);for(const y of [.04,h-.04])k.c(q+.025,q+.025,.08,30,PG,0,y,0);for(const y of [.1,h-.1])k.ring(q+.006,.014,PD,0,y,0);k.b(.05,h-.24,.1,PD,q+.01,h/2,0);k.c(q+.006,q+.006,.09,30,band,0,h-.3,0);
  if(h>1.4)for(let y=.6;y<h-.4;y+=.5)k.ring(q+.002,.008,PG,0,y,0);k.c(.04,.04,.03,12,PR,0,.26,q+.005,1.5708);STEP(12,a=>k.b(.02,.03,.02,PD,Math.sin(a)*(q+.026),h-.04,Math.cos(a)*(q+.026),0,a))};
const STEEL=paintOf(0xc9ced4,{metalness:.72,roughness:.3}),VIOLET=paintOf(0x6a55d8,{roughness:.45}),FROST=paintOf(0xeaf4fb,{roughness:.8});TRIM.add(VIOLET);
const steelTank=(k,h)=>{barrel(k,h,.46,STEEL,VIOLET);for(let y=.35;y<h-.4;y+=.28)k.ring(.463,.006,PG,0,y,0);k.c(.466,.466,.16,30,FROST,0,h*.45,0);k.pipe(.028,FROST,[[0,.14,.49],[0,h-.14,.49]]);k.pipe(.02,COPPER,[[.09,.14,.485],[.09,h-.14,.485]])};
const foamTank=(k,h)=>{const c=paintOf(0xc96a2e,{roughness:.95});barrel(k,h,.46,c,PW);for(let y=.4;y<h-.3;y+=.5)k.ring(.463,.008,paintOf(0xa9531f,{roughness:.95}),0,y,0);k.c(.467,.467,.14,30,PW,0,h*.62,0);k.pipe(.03,PW,[[0,.14,.49],[0,h-.14,.49]]);k.pipe(.02,PG,[[-.1,.14,.485],[-.1,h-.14,.485]])};
const methaneTop=(k,a,b,h,w=1)=>{bell(k,a,b,h,6);k.c(b*1.5,b*1.15,.12,22,COPPER,0,h+.05,0);k.c(.2*w,.16*w,.1,24,PD,0,h+.15,0);k.c(.43,.43,.06,30,STEEL,0,.97,0);k.ring(.43,.012,VIOLET,0,.93,0);STEP(12,q=>k.o(.016,PD,Math.sin(q)*.39,.93,Math.cos(q)*.39));STEP(4,q=>k.bar(.02,PG,[Math.sin(q+.78)*.17*w,h+.17,Math.cos(q+.78)*.17*w],[Math.sin(q+.78)*.37,.94,Math.cos(q+.78)*.37]));
 for(const x of [-1,1]){const m=x>0?FROST:STEEL,y=(h+1)/2;k.c(.075*w,.09*w,.24,18,m,x*.27*w,y+.02,0);k.ring(.088*w,.012,PD,x*.27*w,y-.06,0);k.o(.07*w,PG,x*.27*w,y+.13,0);k.pipe(.028*w,m,[[x*.27*w,y-.1,0],[x*.24*w,h-.02,.03],[x*b*1.1,h+.02,.01]]);k.pipe(.016,COPPER,[[x*.2*w,y+.05,.05],[x*.1,y+.06,.17*w],[x*.03,h+.08,.13*w]])}};
// Engine bell: exit radius a at the floor, throat b at height h
const bell=(k,a,b,h,n=4)=>{const P=[];for(let i=0;i<=10;i++){const t=i/10;P.push(new T.Vector2(b+(a-b)*Math.pow(1-t,.62),t*h))}k.add(new T.LatheGeometry(P,30),BELL);for(let i=0;i<n;i++){const t=i/n;k.ring(b+(a-b)*Math.pow(1-t,.62)+.006,.013,i?PG:COPPER,0,t*h+.012,0)}};
// ---- The space capsule: a cone for three, with windows you can look out of.
// skinAt gives a place on the hull: a goes around, y is the height, and in moves it towards the middle.
const CABIN_EYE=.62,capR=y=>.95-(y-.12)*.264,skinAt=(a,y,q=0)=>new T.Vector3(Math.sin(a)*(capR(y)-q),y,Math.cos(a)*(capR(y)-q));
// Windows: middle angle, middle height, half width (angle), half height. The first two are in front of the pilots.
const PANES=[[-.52,1.44,.31,.27],[.52,1.44,.31,.27],[-1.62,.98,.24,.17],[1.62,.98,.24,.17]],inPane=(w,a,y,k=1)=>Math.abs((a-w[0])/w[2]/k)**3.4+Math.abs((y-w[1])/w[3]/k)**3.4<1,rim=(w,t,k=1)=>{const c=Math.cos(t),d=Math.sin(t);return [w[0]+Math.sign(c)*Math.abs(c)**.6*w[2]*k,w[1]+Math.sign(d)*Math.abs(d)**.6*w[3]*k]};
const paneFrame=(w,q,thick,k=1)=>new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:28},(_,i)=>skinAt(...rim(w,i*TAU/28,k),q)),true),56,thick,6,true);
const paneFill=(w,q)=>{const P=[],N=[],U=[],mid=skinAt(w[0],w[1],q),n=24;for(let i=0;i<n;i++)for(const p of [mid,skinAt(...rim(w,i*TAU/n,.96),q),skinAt(...rim(w,(i+1)*TAU/n,.96),q)]){P.push(p.x,p.y,p.z);const o=new T.Vector3(p.x,.25,p.z).normalize();N.push(o.x,o.y,o.z);U.push(0,0)}
 // Seen from outside, so the corners run the other way round.
 for(let i=0;i<P.length;i+=9)for(let j=0;j<3;j++){const t=P[i+3+j];P[i+3+j]=P[i+6+j];P[i+6+j]=t}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));return g};
const PANE=mat(0x16212c,{metalness:.7,roughness:.12,flatShading:false,side:T.DoubleSide});TRIM.add(PANE);
function capsuleHull(k){
 const L=(p,m)=>k.add(new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),FINE?48:28),m);
 L([[0,.0],[.9,.0],[.97,.05],[.97,.16],[.94,.2]],PD);L([[.94,.2],[capR(.2),.2],[capR(1.76),1.76],[.45,1.84],[.44,1.94]],PW);L([[.44,1.94],[.4,2],[0,2]],PG);
 for(const y of [.3,1.76])k.ring(capR(y)+.004,.014,PG,0,y,0);k.ring(capR(.44)+.002,.022,PO,0,.44,0);k.ring(.4,.028,PG,0,1.99,0);k.c(.3,.3,.03,24,PD,0,1.995,0);
 for(const w of PANES){k.add(paneFill(w,-.012),PANE);k.add(paneFrame(w,-.012,.022,1.02),PG)}
 // Hatch on the back, with a handle and hinges.
 const back=[Math.PI,.98,.34,.4];k.add(paneFrame(back,-.004,.014),PD);k.add(paneFrame([Math.PI,1.1,.12,.09],-.008,.012),PG);k.add(paneFill([Math.PI,1.1,.12,.09],-.008),PANE);
 {const a=skinAt(Math.PI+.2,.92,-.03),b=skinAt(Math.PI+.2,.72,-.03);k.bar(.012,PY,a.toArray(),b.toArray())}for(const y of [.75,1.2]){const p=skinAt(Math.PI-.36,y,-.01);k.b(.05,.08,.05,PG,p.x,p.y,p.z)}
 // Small steering jets, grab rails and thin seams.
 STEP(4,(a,i)=>{const t=a+.785,p=skinAt(t,.62,-.03);k.b(.12,.12,.06,PD,p.x,p.y,p.z,-.26,t);for(const e of [-.1,.1]){const q=skinAt(t+e,.62,-.05);k.c(.018,.03,.05,10,PG,q.x,q.y,q.z,1.57,0,0)}
  const u=skinAt(t+.36,1.62,-.03),v=skinAt(t+.36,1.2,-.03);k.bar(.011,PY,u.toArray(),v.toArray())});
 STEP(8,a=>{const p=skinAt(a+.39,.5,-.002),q=skinAt(a+.39,.24,-.002);k.bar(.006,PG,p.toArray(),q.toArray())})
}
let cabin=null,cabinAt=null,cabinHid=[];
// The inside, seen from the middle couch: x is right, y is up and -z is forward, towards the nose.
function buildCabin(){
 const g=new T.Group(),lit=(c,e,o={})=>mat(c,{flatShading:false,roughness:.8,emissive:c,emissiveIntensity:e,...o}),wall=lit(0x9aa19b,.13,{side:T.DoubleSide}),pad=lit(0x8f968f,.16),darkP=lit(0x2a3036,.35),metal=lit(0x8c959d,.22,{metalness:.35,roughness:.45}),couch=lit(0x35547a,.22),strap=lit(0xc7703a,.25),yellow=lit(0xd9a92c,.35),lamp_=lit(0xfff3d6,1.1),red=lit(0xd8402c,.55),green=lit(0x4fdc86,.75),amber=lit(0xf0b13a,.7),white=lit(0xdfe3e2,.3);
 const at=(a,y,q=.07)=>{const p=skinAt(a,y,q);return new V(p.x,p.z,CABIN_EYE-p.y)},k=machineTools(g,[]);
 // The wall, with real holes where the windows are.
 {const P=[],N=[],C=[],A=FINE?160:96,Y=FINE?72:44,y0=.04,y1=1.9,put=(a,y)=>{const p=at(a,y),n=new V(-Math.sin(a),-Math.cos(a),0);P.push(p.x,p.y,p.z);N.push(n.x,n.y,n.z);const c=.86+.14*Math.sin(y*5+Math.cos(a*3));C.push(c,c,c)};
  for(let i=0;i<A;i++)for(let j=0;j<Y;j++){const a0=-Math.PI+i/A*TAU,a1=-Math.PI+(i+1)/A*TAU,b0=y0+(y1-y0)*j/Y,b1=y0+(y1-y0)*(j+1)/Y;if(PANES.some(w=>inPane(w,(a0+a1)/2,(b0+b1)/2,1.03)))continue;put(a0,b0);put(a1,b0);put(a1,b1);put(a0,b0);put(a1,b1);put(a0,b1)}
  const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setAttribute('normal',new T.Float32BufferAttribute(N,3));q.setAttribute('color',new T.Float32BufferAttribute(C,3));q.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));wall.vertexColors=true;const o=new T.Mesh(q,wall);o.name='wall';g.add(o)}
 const curve=(w,q,thick,m,n=1)=>{const L=Array.from({length:28},(_,i)=>at(...rim(w,i*TAU/28,n),q));k.add(new T.TubeGeometry(new T.CatmullRomCurve3(L,true),56,thick,8,true),m)};
 for(const w of PANES){curve(w,.075,.03,metal,1.06);curve(w,.03,.03,darkP,1.03);for(let i=0;i<10;i++){const p=at(...rim(w,i*TAU/10,1.2),.078);k.o(.009,metal,p.x,p.y,p.z)}}
 // Ribs, rails, lamps and cable runs along the wall.
 for(const y of [.55,1.2,1.78]){const L=[];for(let i=0;i<=64;i++){const a=-Math.PI+i/64*TAU;L.push([a,y])}for(let i=0;i<64;i++){const a=(L[i][0]+L[i+1][0])/2;if(PANES.some(w=>inPane(w,a,y,1.18)))continue;k.bar(.013,metal,at(...L[i],.08).toArray(),at(...L[i+1],.08).toArray())}}
 // Thin dark joints between the wall plates, with a rivet in each corner.
 for(let i=0;i<16;i++)for(let y=.12;y<1.8;y+=.12){const a=-Math.PI+(i+.5)*TAU/16,free=v=>!PANES.some(w=>inPane(w,v,y+.06,1.3));if(free(a))k.bar(.0035,darkP,at(a,y,.072).toArray(),at(a,y+.12,.072).toArray());if(Math.round(y/.12)%3==0&&free(a+.196)&&free(a))k.bar(.0035,darkP,at(a,y,.072).toArray(),at(a+TAU/16,y,.072).toArray())}
 for(const a of [-1.07,1.07,0,-2.2,2.2,Math.PI])for(let y=.2;y<1.75;y+=.16)k.bar(.012,metal,at(a,y,.082).toArray(),at(a,y+.16,.082).toArray());
 for(const e of [-1,1]){for(let i=0;i<4;i++)k.bar(.011,i%2?strap:darkP,at(e*(1.98+i*.045),.3,.1).toArray(),at(e*(1.98+i*.045),1.7,.1).toArray());k.bar(.014,yellow,at(e*1.08,1.02,.13).toArray(),at(e*1.08,1.58,.12).toArray());
  k.bar(.022,lamp_,at(e*.1,1.12,.1).toArray(),at(e*.1,1.72,.1).toArray());
  // Lockers and net bags by the side couches.
  for(const [a,y,w,h] of [[2.0,.62,.3,.2],[2.42,.62,.3,.2],[2.0,1.05,.24,.18],[2.42,1.05,.24,.18]]){const p=at(e*a,y,.17),b=k.b(w,h,.16,pad,p.x,p.y,p.z);b.lookAt(0,0,p.z);const f=k.b(w*.3,.02,.02,metal,p.x*.86,p.y*.86,p.z);f.lookAt(0,0,p.z)}}
 // Three couches under the pilots.
 for(const x of [-.56,0,.56]){const d=x?.1:0;k.b(.4,.94,.08,couch,x*.98,-.16,.46+d*.2);for(const e of [-.17,.17])k.b(.05,.94,.12,metal,x*.98+e*1.2,-.16,.5);k.b(.28,.18,.1,darkP,x*.98,.36,.42);k.b(.4,.36,.09,couch,x*.98,-.62,.3,.9);for(const e of [-.09,.09])k.b(.045,.6,.02,strap,x*.98+e,-.06,.41);k.b(.13,.06,.035,metal,x*.98,-.24,.4)}
 // Hand controllers on the armrests.
 for(const e of [-1,1]){k.b(.07,.34,.05,darkP,e*.25,-.3,.05);k.b(.07,.05,.34,metal,e*.25,-.44,.12);k.c(.016,.02,.15,10,metal,e*.25,-.24,-.02,.5);k.add(new T.SphereGeometry(.03,14,10),e>0?red:darkP,e*.25,-.18,-.055)}
 // Main panel, a little tilted, with the live screen in the middle.
 const panel=new T.Group();panel.position.set(0,-.13,-.86);panel.rotation.x=-.16;g.add(panel);const q=machineTools(panel,[]);q.b(.98,.5,.06,darkP,0,0,-.03);q.b(1,.03,.09,metal,0,.255,-.02);q.b(1,.03,.09,metal,0,-.255,-.02);
 const c=document.createElement('canvas');c.width=768;c.height=320;const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;const scr=new T.Mesh(new T.PlaneGeometry(.768,.32),new T.MeshBasicMaterial({map:t,toneMapped:false}));scr.position.set(0,.06,.004);panel.add(scr);for(const [w,h,x,y] of [[.8,.016,0,.228],[.8,.016,0,-.108],[.016,.336,-.392,.06],[.016,.336,.392,.06],[.01,.32,-.128,.06],[.01,.32,.128,.06]])q.b(w,h,.02,metal,x,y,.006);
 for(let i=0;i<20;i++){const x=-.38+i*.04;q.b(.022,.03,.012,[white,white,green,amber,white,white,red][i%7],x,-.142,.006);q.c(.006,.006,.03,8,metal,x,-.195,.012,1.57+(hash3(i,3,1)-.5)*.8);q.b(.026,.006,.006,white,x,-.223,.002)}
 for(const e of [-1,1])for(let i=0;i<5;i++){q.c(.017,.019,.022,14,[metal,white,amber,metal,green][i],e*.44,.19-i*.07,.014,1.57);q.b(.05,.005,.004,white,e*.44,.162-i*.07,.003)}
 const slim=new T.Group();slim.position.set(0,.41,-.66);slim.rotation.x=.72;g.add(slim);const u=machineTools(slim,[]);u.b(.2,.26,.03,darkP,0,0,-.02);for(let i=0;i<12;i++)u.b(.03,.03,.012,[green,white,amber,white,red,white][i*5%6],-.06+i%3*.06,.08-(i/3|0)*.055,0);
 // Round hatch in the nose, behind the panel.
 k.ring(.36,.03,metal,0,0,-1.27,1.5708);k.c(.35,.35,.03,30,pad,0,0,-1.29,1.5708);k.bar(.014,yellow,[-.13,.2,-1.25],[.13,.2,-1.25]);
 k.c(.86,.86,.03,40,pad,0,0,.59,1.5708);
 g.updateMatrixWorld(true);g.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=false}});weld(g);weld(panel);weld(slim);g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false}});
 g.rotation.x=Math.PI/2;g.position.set(0,CABIN_EYE,0);g.userData={c,t,next:0};return g
}
// Swaps the outside of the capsule you sit in for the inside. Pass null to put the outside back.
function showCabin(o){
 if(o!==cabinAt){for(const m of cabinHid)m.visible=true;cabinHid=[];cabin?.parent?.remove(cabin);cabinAt=null;if(o){cabin||=buildCabin();cabinHid=o.children.filter(m=>m.visible);for(const m of cabinHid)m.visible=false;o.add(cabin);cabinAt=o;cabin.userData.next=0}}
 if(o&&cabin&&time>=cabin.userData.next){cabin.userData.next=time+.12;cabinScreen(fly)}
}
// The live screen: horizon on the left, numbers in the middle, the orbit on the right.
function cabinScreen(f){
 const {c,t}=cabin.userData,x=c.getContext('2d'),b=nearBody(f),up=f.p.clone().sub(b.p).normalize(),rel=f.v.clone().sub(b.v),fine=v=>!isFinite(v)?'escape':v<0?'ground':kmText(v);
 x.fillStyle='#071017';x.fillRect(0,0,768,320);x.textBaseline='middle';
 const nose=new V(0,0,-1).applyQuaternion(f.q),right=new V(1,0,0).applyQuaternion(f.q),top=new V(0,1,0).applyQuaternion(f.q),pitch=Math.asin(Math.max(-1,Math.min(1,nose.dot(up)))),bank=Math.atan2(right.dot(up),top.dot(up));
 x.save();x.beginPath();x.arc(128,150,104,0,TAU);x.clip();x.translate(128,150);x.rotate(bank);const y=pitch*150;x.fillStyle='#3f8fd0';x.fillRect(-180,-420+y,360,420);x.fillStyle='#8a5a34';x.fillRect(-180,y,360,420);x.strokeStyle=x.fillStyle='#fff';x.lineWidth=2;x.beginPath();x.moveTo(-180,y);x.lineTo(180,y);x.stroke();x.font='13px sans-serif';x.textAlign='left';
 for(let d=-80;d<=80;d+=20){if(!d)continue;const h=y-d*Math.PI/180*150;x.beginPath();x.moveTo(-24,h);x.lineTo(24,h);x.stroke();x.fillText(Math.abs(d),30,h)}x.restore();
 x.strokeStyle='#ffcf4d';x.lineWidth=5;x.beginPath();x.moveTo(74,150);x.lineTo(108,150);x.moveTo(148,150);x.lineTo(182,150);x.stroke();x.fillStyle='#ffcf4d';x.beginPath();x.arc(128,150,4,0,TAU);x.fill();x.strokeStyle='#7f92a3';x.lineWidth=4;x.beginPath();x.arc(128,150,104,0,TAU);x.stroke();
 x.textAlign='center';x.font='bold 20px sans-serif';x.fillStyle='#cfe3f2';x.fillText('Nose '+Math.round(pitch*180/Math.PI)+'°',128,286);
 const alt=f.phase=='Flight'?Math.max(0,f.agl??0):0,rows=[['Height',kmText(alt)],['Climb',rel.dot(up).toFixed(1)+' m/s'],['Speed',rel.length().toFixed(0)+' m/s']];x.textAlign='left';rows.forEach(([n,v],i)=>{x.fillStyle='#7fb0cf';x.font='17px sans-serif';x.fillText(n,272,30+i*42);x.fillStyle='#eaf6ff';x.font='bold 26px sans-serif';x.textAlign='right';x.fillText(v,500,30+i*42);x.textAlign='left'});
 const bar=(n,k,col,i)=>{const h=164+i*32;x.fillStyle='#7fb0cf';x.font='17px sans-serif';x.fillText(n,272,h);x.fillStyle='#1b2a36';x.fillRect(346,h-9,154,18);x.fillStyle=col;x.fillRect(346,h-9,154*Math.max(0,Math.min(1,k)),18)};
 bar('Engine',f.engineThrottle||0,'#ffb347',0);bar('Fuel',f.tank?f.fuel/f.tank:0,f.fuel<f.tank*.15?'#ff6a4d':'#6fd08c',1);bar('Power',f.capacity?f.power/f.capacity:0,f.power<20?'#ff6a4d':'#5cc6ff',2);bar('Heat',(f.heat||0)/100,(f.heat||0)>60?'#ff6a4d':'#d9a05a',3);
 x.fillStyle=f.fainted?'#ff6a4d':'#6fe09a';x.font='bold 18px sans-serif';x.fillText(f.fainted?'NO OXYGEN':f.has?.oxygen||f.ride?'Air good':'No oxygen pump',272,300);
 // Orbit: the planet and the path around it, both to scale.
 const p0=f.p.clone().sub(b.p),h=p0.clone().cross(rel),e=rel.clone().cross(h).multiplyScalar(1/b.mu).sub(p0.clone().normalize()),ecc=e.length(),len=h.lengthSq()/b.mu;x.save();x.beginPath();x.rect(516,4,248,250);x.clip();x.translate(640,128);
 if(f.phase=='Flight'&&h.lengthSq()>1){const ex=ecc>1e-4?e.clone().normalize():p0.clone().normalize(),ey=h.clone().normalize().cross(ex),far=ecc<.98?len/(1-ecc):p0.length()*2,sc=108/Math.max(far,b.r),ox=ecc<.98?-(len/(1-ecc)-len/(1+ecc))/2*-sc:0;x.translate(ox,0);x.fillStyle='#22507a';x.beginPath();x.arc(0,0,b.r*sc,0,TAU);x.fill();x.strokeStyle='#5cf0a0';x.lineWidth=3;x.beginPath();let on=false;
  for(let i=0;i<=120;i++){const a=i/120*TAU,q=len/(1+ecc*Math.cos(a));if(!(q>0)||q>far*1.6){on=false;continue}const X=Math.cos(a)*q*sc,Y=-Math.sin(a)*q*sc;on?x.lineTo(X,Y):x.moveTo(X,Y);on=true}x.stroke();x.fillStyle='#ffcf4d';x.beginPath();x.arc(p0.dot(ex)*sc,-p0.dot(ey)*sc,6,0,TAU);x.fill()}
 else{x.fillStyle='#22507a';x.beginPath();x.arc(0,0,90,0,TAU);x.fill()}x.restore();
 const o=orbitInfo(f);x.textAlign='center';x.fillStyle='#cfe3f2';x.font='bold 17px sans-serif';x.fillText(b.name,640,268);x.font='17px sans-serif';x.fillText('High '+fine(o.ap)+'  ·  Low '+fine(o.pe),640,296);t.needsUpdate=true
}
const cage=k=>{for(const x of [-.34,.34])for(const z of [-.34,.34]){k.b(.04,1,.04,PG,x,.5,z);for(const y of [.05,.95])k.b(.075,.1,.075,PG,x,y,z)}for(const y of [.02,.98])for(const q of [-.34,.34]){k.b(.68,.04,.04,PG,0,y,q);k.b(.04,.04,.68,PG,q,y,0)}};
const frameOf=(k,w,h,d,m,x,y,z)=>{for(const e of [-1,1]){k.b(w,.07,d,m,x,y+e*(h/2-.035),z);k.b(.07,h-.14,d,m,x+e*(w/2-.035),y,z)}};
const module_=(k,m,band)=>{k.c(.42,.42,.62,30,m,0,.52,0);for(const [y,a,b] of [[.16,.42,.3],[.88,.3,.42]])k.c(a,b,.1,30,PG,0,y,0);for(const y of [.24,.8])k.ring(.424,.014,PD,0,y,0);k.c(.426,.426,.05,30,band,0,.72,0);k.c(.24,.24,.09,24,PD,0,.965,0);k.ring(.2,.025,PG,0,1,0);k.c(.24,.24,.09,24,PD,0,.07,0);STEP(4,a=>{k.pipe(.012,PY,[[Math.sin(a+.78)*.43,.32,Math.cos(a+.78)*.43],[Math.sin(a+.78)*.47,.34,Math.cos(a+.78)*.47],[Math.sin(a+.78)*.47,.6,Math.cos(a+.78)*.47],[Math.sin(a+.78)*.43,.62,Math.cos(a+.78)*.43]])})};
const portholes=(k,n,y)=>STEP(n,a=>{const X=Math.sin(a),Z=Math.cos(a);k.add(new T.CylinderGeometry(.085,.085,.03,18).rotateX(1.5708),PD,X*.42,y,Z*.42,0,a);k.add(new T.CylinderGeometry(.062,.062,.034,18).rotateX(1.5708),PICTURE,X*.422,y,Z*.422,0,a)});
const plate=(k,axis)=>{const B=(w,h,d,m,x,y,z)=>axis?k.b(d,h,w,m,z,y,x):k.b(w,h,d,m,x,y,z);return B};
Object.assign(MACHINES,{
 hull:{core:[1,1,1],build(k){k.b(.95,.95,.95,PW,0,.5,0);for(const a of [-.475,.475])for(const b of [-.475,.475]){k.b(1,.05,.05,PG,0,.5+a,b);k.b(.05,1,.05,PG,a,.5,b);k.b(.05,.05,1,PG,a,.5+b,0)}
  for(const e of [-1,1]){k.b(.62,.62,.02,PW,0,.5,e*.48);k.b(.02,.62,.62,PW,e*.48,.5,0);k.b(.62,.02,.62,PW,0,.5+e*.48,0);for(const x of [-.38,.38])for(const y of [-.38,.38]){k.o(.017,PD,x,.5+y,e*.478);k.o(.017,PD,e*.478,.5+y,x)}k.b(.34,.035,.01,PO,.1,.72,e*.492);k.b(.01,.035,.34,PO,e*.492,.72,.1)}}},
 nose:{core:[1,1,1],build(k){const P=[];for(let i=0;i<=14;i++){const t=i/14;P.push(new T.Vector2(Math.max(.001,.5*Math.sqrt(1-t*t*.98)*(1-t*.12)),.06+t*.86))}k.add(new T.LatheGeometry(P,32),PW);k.c(.52,.52,.07,32,PG,0,.035,0);k.ring(.492,.012,PD,0,.2,0);k.ring(.38,.01,PD,0,.6,0);k.dome(.13,.1,PR,0,.89,0);k.c(.012,.02,.1,8,PG,0,.95,0);k.b(.12,.16,.02,PD,0,.4,.455,-.24);k.b(.09,.12,.02,PICTURE,0,.4,.462,-.24)}},
 tank:{core:[1,1,1],build(k){barrel(k,1,.47,PW,PO)}},
 'mini tank':{core:[.6,1,.6],build(k){barrel(k,1,.29,PW,PO)}},'large tank':{core:[.96,2,.96],build(k){barrel(k,2,.46,PW,PO)}},'jumbo tank':{core:[.96,3,.96],build(k){barrel(k,3,.46,PW,PO)}},
 'methalox tank':{core:[.96,2,.96],build(k){steelTank(k,2)}},'jumbo methalox tank':{core:[.96,3,.96],build(k){steelTank(k,3)}},
 'methalox engine':{core:[.92,1,.92],flame:[.42,4],build(k){methaneTop(k,.44,.12,.5)}},'methalox vacuum engine':{core:[.96,1,.96],flame:[.46,4],build(k){methaneTop(k,.48,.075,.62,.8)}},
 'hydrolox tank':{core:[.96,2,.96],build(k){foamTank(k,2)}},'jumbo hydrolox tank':{core:[.96,3,.96],build(k){foamTank(k,3)}},
 'hydrolox engine':{core:[.92,1,.92],flame:[.44,2],build(k){const o=paintOf(0xc96a2e,{roughness:.8});bell(k,.46,.1,.56,6);k.c(.16,.12,.12,22,COPPER,0,.62,0);k.c(.26,.26,.2,24,STEEL,0,.78,0);k.ring(.265,.02,o,0,.78,0);k.c(.43,.43,.06,30,STEEL,0,.97,0);STEP(6,a=>k.bar(.022,PG,[Math.sin(a)*.2,.7,Math.cos(a)*.2],[Math.sin(a)*.38,.94,Math.cos(a)*.38]));for(const s of [-1,1]){k.c(.07,.07,.3,12,PG,s*.3,.72,0);k.pipe(.025,FROST,[[s*.3,.58,0],[s*.24,.5,.04],[s*.12,.56,.02]])}}},
 'hydrogen tank':{core:[.96,2,.96],build(k){const c=paintOf(0x9ccbe6,{roughness:.4});barrel(k,2,.46,c,PW);k.b(.05,.5,.1,PW,-.47,1,0);for(const y of [.6,1.4])k.o(.05,PW,-.47,y,0)}},
 'xenon tank':{core:[.96,1,.96],build(k){const c=paintOf(0xb49bdc,{roughness:.4});k.c(.4,.4,.06,28,PG,0,.03,0);k.c(.4,.4,.06,28,PG,0,.97,0);STEP(4,a=>{const X=Math.sin(a+.785)*.25,Z=Math.cos(a+.785)*.25;k.c(.19,.19,.6,20,c,X,.5,Z);k.dome(.19,.13,c,X,.8,Z);k.dome(.19,.13,c,X,.2,Z,3.1416);k.c(.03,.03,.07,8,PG,X,.94,Z);k.ring(.193,.012,PD,X,.35,Z);k.ring(.193,.012,PD,X,.65,Z);k.c(.022,.022,.98,8,PD,Math.sin(a)*.42,.5,Math.cos(a)*.42)})}},
 engine:{core:[.8,1,.8],flame:[.45],build(k){bell(k,.48,.13,.52);k.c(.17,.15,.2,20,PG,0,.6,0);k.c(.26,.22,.12,22,PD,0,.74,0);k.c(.42,.42,.06,28,PG,0,.97,0);STEP(4,a=>k.bar(.025,PG,[Math.sin(a+.78)*.18,.62,Math.cos(a+.78)*.18],[Math.sin(a+.78)*.37,.95,Math.cos(a+.78)*.37]));k.c(.085,.085,.34,16,PD,.3,.68,.08);k.c(.1,.1,.05,16,COPPER,.3,.68,.08);k.pipe(.032,COPPER,[[.3,.52,.08],[.24,.42,.06],[.16,.5,.04]]);k.pipe(.032,PG,[[.3,.86,.08],[.3,.94,.08]]);k.c(.06,.06,.24,14,PG,-.29,.72,-.1);k.pipe(.025,COPPER,[[-.29,.6,-.1],[-.26,.46,-.08],[-.17,.47,-.05]])}},
 'light engine':{core:[.5,1,.5],flame:[.235],build(k){bell(k,.25,.06,.55);k.c(.09,.08,.16,16,PG,0,.62,0);k.c(.13,.11,.1,16,PD,0,.75,0);k.c(.3,.3,.05,24,PG,0,.975,0);STEP(3,a=>k.bar(.016,PG,[Math.sin(a)*.09,.66,Math.cos(a)*.09],[Math.sin(a)*.26,.96,Math.cos(a)*.26]));for(const x of [-.17,.17]){k.o(.09,GOLD,x,.8,0);k.pipe(.014,COPPER,[[x,.74,0],[x*.8,.6,0],[x*.4,.58,0]])}}},
 'probe engine':{core:[.42,.5,.42],flame:[.17],build(k){bell(k,.18,.045,.27,5);k.c(.07,.05,.05,18,COPPER,0,.285,0);k.c(.085,.085,.05,18,PD,0,.33,0);k.o(.055,PG,0,.37,0);k.c(.22,.22,.035,26,PG,0,.4825,0);k.c(.235,.235,.02,26,PD,0,.455,0);k.ring(.225,.007,GOLD,0,.468,0);STEP(8,a=>k.o(.011,PD,Math.sin(a)*.2,.443,Math.cos(a)*.2));STEP(3,a=>k.bar(.011,PG,[Math.sin(a)*.07,.34,Math.cos(a)*.07],[Math.sin(a)*.19,.45,Math.cos(a)*.19]));
  for(const s of [-1,1]){k.o(.052,GOLD,s*.135,.385,0);k.ring(.053,.006,PD,s*.135,.385,0);k.pipe(.009,COPPER,[[s*.135,.34,0],[s*.12,.29,0],[s*.06,.285,0]]);k.c(.018,.026,.05,12,PD,0,.415,s*.17);k.pipe(.007,PG,[[0,.44,s*.12],[s*.05,.37,s*.12],[s*.06,.31,s*.05]])}k.c(.03,.03,.09,14,PR,.09,.4,.09);k.ring(.031,.005,PW,.09,.4,.09)}},
 'heavy engine':{core:[.96,1,.96],flame:[.46],build(k){bell(k,.49,.19,.5,6);k.c(.24,.21,.18,24,PG,0,.58,0);k.c(.36,.28,.16,26,PD,0,.75,0);k.c(.47,.47,.09,30,PG,0,.95,0);STEP(12,a=>k.o(.02,PD,Math.sin(a)*.44,.91,Math.cos(a)*.44));for(const x of [-.35,.35]){k.c(.1,.1,.36,18,PD,x,.67,0);k.c(.115,.115,.06,18,COPPER,x,.74,0);k.c(.115,.115,.06,18,COPPER,x,.58,0);k.pipe(.04,COPPER,[[x,.5,0],[x*.82,.4,0],[x*.55,.46,0]])}for(const z of [-.33,.33])k.pipe(.035,PG,[[0,.9,z],[0,.62,z],[0,.55,z*.6]])}},
 'thermal drive':{core:[.92,1,.92],flame:[.43,2],build(k){const c=paintOf(0x9ccbe6,{roughness:.4}),hot=paintOf(0xff7a3a,{emissive:0xc03808,emissiveIntensity:.7});bell(k,.46,.12,.46,5);k.c(.15,.13,.08,20,COPPER,0,.5,0);k.c(.24,.24,.32,24,PD,0,.7,0);for(const y of [.6,.7,.8])k.ring(.243,.014,hot,0,y,0);STEP(8,a=>k.b(.03,.34,.1,PG,Math.sin(a)*.27,.7,Math.cos(a)*.27,0,a));k.c(.42,.42,.06,28,PG,0,.97,0);k.c(.3,.26,.08,24,PG,0,.9,0);for(const x of [-.38,.38]){k.c(.055,.055,.34,14,c,x,.76,0);k.pipe(.022,c,[[x,.6,0],[x*.8,.5,0],[x*.38,.46,0]])}}},
 'efficient drive':{core:[.92,1,.92],flame:[.43,2],build(k){const c=paintOf(0x9ccbe6,{roughness:.4});bell(k,.46,.09,.64,7);k.c(.12,.1,.12,20,COPPER,0,.7,0);k.c(.24,.2,.1,22,PD,0,.8,0);k.c(.42,.42,.06,28,PG,0,.97,0);STEP(4,a=>k.bar(.02,PG,[Math.sin(a+.78)*.18,.78,Math.cos(a+.78)*.18],[Math.sin(a+.78)*.36,.95,Math.cos(a+.78)*.36]));k.c(.09,.09,.26,16,c,.27,.8,.06);k.pipe(.03,c,[[.27,.67,.06],[.2,.6,.04],[.1,.66,.02]]);k.c(.07,.07,.2,14,PW,-.25,.82,-.05);k.pipe(.024,c,[[-.25,.72,-.05],[-.18,.63,-.03],[-.09,.68,0]])}},
 'ion drive':{core:[.76,1,.76],flame:[.33,1],build(k){k.c(.38,.36,.3,28,PD,0,.15,0);k.ring(.37,.02,COPPER,0,.02,0);k.c(.33,.33,.012,28,PICTURE,0,.012,0);for(const y of [.1,.18,.26])k.ring(.378,.012,COPPER,0,y,0);k.c(.24,.34,.2,28,PG,0,.4,0);k.c(.2,.2,.3,22,GOLD,0,.65,0);STEP(4,a=>{k.b(.12,.3,.08,PD,Math.sin(a)*.25,.66,Math.cos(a)*.25,0,a);k.pipe(.014,COPPER,[[Math.sin(a+.78)*.2,.6,Math.cos(a+.78)*.2],[Math.sin(a+.78)*.32,.5,Math.cos(a+.78)*.32],[Math.sin(a+.78)*.34,.28,Math.cos(a+.78)*.34]])});k.c(.36,.36,.08,28,PG,0,.96,0);k.c(.26,.22,.12,22,PD,0,.86,0)}},
 'oxygen pump':{core:[1,1,1],build(k){const o=paintOf(0x4f9fdc,{roughness:.35,metalness:.15});k.b(.96,.1,.96,PD,0,.05,0);k.b(.96,.08,.96,PD,0,.96,0);for(const x of [-.45,.45])for(const z of [-.45,.45])k.b(.06,.86,.06,PG,x,.5,z);for(const x of [-.24,.24])for(const z of [-.2,.2]){k.c(.17,.17,.5,22,o,x,.42,z);k.dome(.17,.12,o,x,.67,z);k.c(.03,.03,.08,8,PG,x,.81,z);k.ring(.172,.012,PW,x,.5,z)}k.pipe(.022,COPPER,[[-.24,.85,-.2],[-.24,.85,.2],[.24,.85,.2],[.24,.85,-.2]]);k.b(.4,.24,.05,PD,0,.74,.45);k.c(.07,.07,.02,18,PW,-.09,.75,.48,1.5708);k.b(.012,.06,.01,PR,-.08,.77,.494,0,0,-.5);k.b(.1,.05,.02,GREEN,.1,.75,.48);k.b(.86,.5,.03,PW,0,.42,-.46);k.b(.03,.5,.86,PW,-.46,.42,0);k.b(.03,.5,.86,PW,.46,.42,0)}},
 'space capsule':{core:[1.84,2,1.84,1],build:capsuleHull},
 cockpit:{core:[.95,.18,.95,.09],build(k){const c=paintOf(0x2f5f8f,{roughness:.8});k.b(.95,.08,.95,PG,0,.04,0);k.b(.8,.02,.6,PD,0,.09,.05);k.b(.92,.42,.2,PD,0,.3,-.37);k.b(.92,.05,.34,PD,0,.56,-.3,.5);for(const [x,m] of [[-.29,PICTURE],[0,GREEN],[.29,PICTURE]])k.b(.24,.012,.2,m,x,.59,-.3,.5);for(let i=0;i<8;i++)k.b(.035,.02,.03,i%3?PW:PO,-.3+i*.085,.49,-.16,.5);k.b(.96,.04,.05,PW,0,.655,-.44);
  k.b(.42,.1,.42,c,0,.26,.18);k.b(.42,.56,.1,c,0,.56,.4,.1);k.b(.24,.13,.09,PD,0,.9,.43,.1);k.b(.2,.16,.24,PG,0,.14,.2);for(const x of [-.27,.27]){k.b(.07,.05,.34,PD,x,.44,.2);k.b(.05,.2,.05,PG,x,.34,.32)}k.c(.018,.018,.16,8,PG,.27,.54,.08);k.o(.035,PR,.27,.63,.08)}},
 'service arm':{core:[1,1,1],build(k){k.b(.9,.1,.9,PD,0,.05,0);k.b(.9,.1,.9,PD,0,.95,0);for(const x of [-.42,.42])for(const z of [-.42,.42])k.b(.09,.9,.09,PR,x,.5,z);for(const e of [-.42,.42]){k.bar(.025,PG,[-.4,.12,e],[.4,.88,e]);k.bar(.025,PG,[-.4,.88,e],[.4,.12,e]);k.bar(.025,PG,[e,.12,-.4],[e,.88,.4])}k.c(.16,.16,.76,20,PG,0,.5,0);
  k.part('arm',[0,.5,.5],t=>{for(const x of [-.07,.07])for(const y of [-.07,.07])t.b(.03,.03,1.25,PR,x,y,.62);for(let i=0;i<6;i++){t.bar(.012,PG,[-.07,i%2?.07:-.07,i*.2+.02],[-.07,i%2?-.07:.07,i*.2+.2]);t.bar(.012,PG,[.07,i%2?.07:-.07,i*.2+.02],[.07,i%2?-.07:.07,i*.2+.2]);t.b(.14,.02,.02,PG,0,.07,i*.2+.1)}t.b(.5,.12,.08,PD,0,0,1.28);for(const x of [-.2,.2])t.b(.07,.09,.08,PY,x,0,1.32);t.pipe(.022,PD,[[0,-.09,0],[.03,-.17,.5],[0,-.09,1.2]])})}},
 'ship wall':{core:[1,1,.12],build(k){sheet(k,0)}},partition:{core:[.1,1,1],build(k){sheet(k,1,.1)}},
 floor:{core:[1,.12,1,.06],build(k){k.b(1,.07,1,PG,0,.035,0);for(const x of [-.25,.25])for(const z of [-.25,.25]){k.b(.47,.05,.47,PW,x,.092,z);k.b(.4,.01,.4,PG,x,.117,z);for(let i=0;i<5;i++)k.b(.34,.006,.018,PD,x,.12,z-.14+i*.07)}}},
 ceiling:{core:[1,.12,1,.94],build(k){k.b(1,.06,1,PW,0,.97,0);for(const x of [-.47,.47])k.b(.06,.1,1,PG,x,.93,0);for(const z of [-.47,0,.47])k.b(.9,.08,.05,PG,0,.92,z);for(const x of [-.22,.22])k.b(.03,.05,.9,PG,x,.925,0)}},
 window:{core:[1,1,.09],build(k){frameOf(k,1,1,.12,PW,0,.5,0);for(const x of [-.4,.4])for(const y of [.1,.9])k.b(.12,.12,.1,PW,x,y,0,0,0,.785);const o=k.b(.88,.88,.03,GLASS,0,.5,0);frameOf(k,.86,.86,.05,PD,0,.5,0);for(const [x,y] of [[-.46,.3],[-.46,.7],[.46,.3],[.46,.7],[-.2,.035],[.2,.035],[-.2,.965],[.2,.965]])for(const z of [-.062,.062])k.o(.012,PG,x,y,z)}},
 hatch:{build(k){k.b(.1,1,.16,PW,-.45,.5,0);k.b(.1,1,.16,PW,.45,.5,0);k.b(.8,.1,.16,PW,0,.95,0);for(const x of [-.37,.37])k.b(.12,.12,.13,PW,x,.87,0,0,0,.785);for(const x of [-.39,.39])k.b(.02,.86,.18,PY,x,.43,0);k.b(.7,.02,.18,PY,0,.89,0);k.b(.8,.03,.18,PD,0,.015,0);k.b(.16,.04,.17,GREEN,0,.95,0);for(const y of [.25,.7])k.c(.03,.03,.14,10,PG,-.45,y,.1);k.pipe(.014,PG,[[.45,.4,.08],[.45,.4,.13],[.45,.62,.13],[.45,.62,.08]])}},
 'control lever':{core:[.65,.16,.55,.08],build(k){cage(k);k.b(.62,.3,.5,PD,0,.15,0);k.b(.62,.04,.52,PG,0,.32,.02,.22);k.b(.05,.02,.32,PD,0,.35,.02,.22);k.bar(.02,PG,[0,.3,.02],[0,.6,-.08]);k.b(.16,.06,.06,PR,0,.62,-.085);for(const x of [-.2,.2]){for(let i=0;i<3;i++)k.c(.025,.025,.03,12,[GREEN,PY,PR][i],x,.36-i*.018,-.08+i*.09,.22)}k.b(.3,.1,.012,PICTURE,0,.17,-.253)}},
 antenna:{core:[.14,.8,.14,.4],build(k){cage(k);k.c(.2,.24,.08,20,PD,0,.05,0);k.c(.045,.06,.4,14,PG,0,.28,0);k.b(.12,.1,.12,PD,0,.5,0);const P=[];for(let i=0;i<=9;i++){const q=.31*i/9;P.push(new T.Vector2(Math.max(.001,q),q*q*1.35))}k.add(new T.LatheGeometry(P,28),paintOf(0xe4e9ec,{roughness:.45,side:T.DoubleSide}),0,.58,0,.35);k.add(new T.TorusGeometry(.31,.012,6,28).rotateX(1.5708),PG,0,.58+.13*Math.cos(.35),.13*Math.sin(.35),.35);const tip=[0,.58+.33*Math.cos(.35),.33*Math.sin(.35)];STEP(3,a=>{const y=.09,x=Math.cos(a)*.26,z=Math.sin(a)*.26;k.bar(.008,PG,[x,.58+y*Math.cos(.35)-z*Math.sin(.35),y*Math.sin(.35)+z*Math.cos(.35)],tip)});k.o(.03,GOLD,...tip)}},
 'guidance core':{core:[.84,1,.84],build(k){k.b(.84,.06,.84,PG,0,.03,0);k.b(.84,.06,.84,PG,0,.97,0);k.b(.72,.9,.72,PD,0,.5,0);for(let f=0;f<4;f++){const a=f*1.5708,q=(x,z)=>[x*Math.cos(a)+z*Math.sin(a),-x*Math.sin(a)+z*Math.cos(a)],B=(w,h,d,m,x,y,z)=>{const [X,Z]=q(x,z);k.b(w,h,d,m,X,y,Z,0,a)};for(let i=0;i<3;i++){B(.66,.24,.06,PW,0,.22+i*.28,.375);B(.3,.1,.012,[PICTURE,GREEN,PICTURE][(i+f)%3],-.12,.24+i*.28,.408);for(let j=0;j<3;j++)B(.03,.03,.012,[GREEN,PY,PO][(j+i)%3],.12+j*.07,.27+i*.28,.408);B(.2,.02,.03,PG,.19,.17+i*.28,.415)}for(const x of [-.39,.39])B(.06,.94,.06,PG,x,.5,.39)}}},
 battery:{core:[.8,1,.8],build(k){const c=paintOf(0x3f9c5a,{roughness:.4,metalness:.2});k.b(.82,.12,.82,PD,0,.06,0);k.b(.82,.1,.82,PD,0,.95,0);for(const x of [-.24,0,.24])for(const z of [-.24,0,.24]){k.c(.105,.105,.62,16,c,x,.44,z);k.c(.107,.107,.1,16,PW,x,.64,z);k.c(.04,.04,.08,10,COPPER,x,.79,z)}for(const z of [-.24,0,.24])k.b(.56,.02,.06,COPPER,0,.835,z);for(const x of [-.38,.38])for(const z of [-.38,.38])k.b(.06,.9,.06,PG,x,.5,z);k.b(.4,.07,.02,PD,0,.95,.41);for(let i=0;i<4;i++)k.b(.07,.04,.02,GREEN,-.13+i*.088,.95,.418)}},
 'reserve battery':{core:[.8,1,.8],build(k){k.b(.8,.84,.8,PD,0,.5,0);k.b(.84,.08,.84,PG,0,.04,0);k.b(.84,.08,.84,PG,0,.96,0);for(let f=0;f<4;f++){const a=f*1.5708,X=Math.sin(a),Z=Math.cos(a);for(let i=0;i<5;i++)k.b(.7,.03,.03,PG,X*.405,.2+i*.07,Z*.405,0,a);k.b(.56,.26,.02,PY,X*.402,.7,Z*.402,0,a);const L=[[-.03,.09],[.05,.015],[-.045,.015],[.03,-.09]];for(let i=0;i<3;i++){const [x0,y0]=L[i],[x1,y1]=L[i+1];k.bar(.014,PD,[X*.414+x0*Z,.7+y0,Z*.414-x0*X],[X*.414+x1*Z,.7+y1,Z*.414-x1*X])}}for(const x of [-.2,.2])k.c(.06,.06,.05,14,x<0?PR:COPPER,x,1,0)}},
 'reaction wheel':{core:[.8,1,.8],build(k){for(const y of [.05,.95])k.b(.82,.1,.82,PD,0,y,0);for(const x of [-.37,.37])for(const z of [-.37,.37])k.b(.08,.82,.08,PG,x,.5,z);for(const [y,m] of [[.3,PG],[.7,PG]]){k.add(new T.TorusGeometry(.29,.055,12,32).rotateX(1.5708),m,0,y,0);STEP(5,a=>k.bar(.016,PD,[0,y,0],[Math.sin(a)*.28,y,Math.cos(a)*.28]));k.c(.09,.09,.12,18,COPPER,0,y,0)}k.c(.035,.035,.82,12,PG,0,.5,0);k.b(.4,.05,.02,PO,0,.95,.412);k.b(.4,.05,.02,PO,0,.95,-.412)}},
 'pilot seat':{core:[.75,.18,.75,.35],build(k){const c=paintOf(0x2f5f8f,{roughness:.85}),q=paintOf(0x4a83b8,{roughness:.9});k.b(.62,.1,.62,PD,0,.05,0);for(const x of [-.22,.22])k.b(.06,.2,.5,PG,x,.18,0);k.b(.64,.12,.62,c,0,.33,.02);k.b(.46,.05,.54,q,0,.4,0);for(const x of [-.28,.28])k.b(.09,.09,.56,c,x,.41,0);k.b(.62,.58,.11,c,0,.66,.31,.08);k.b(.42,.5,.05,q,0,.65,.25,.08);k.b(.3,.16,.1,PD,0,.93,.33,.08);for(const x of [-.35,.35]){k.b(.07,.05,.4,PD,x,.55,.08);k.b(.05,.24,.05,PG,x,.43,.2)}for(const x of [-.1,.1])k.b(.045,.48,.012,PO,x,.65,.218,.08);k.b(.08,.06,.03,PG,0,.45,.2)}},
 light:{core:[.65,.14,.65,.12],build(k){k.b(.7,.06,.7,PG,0,.03,0);k.b(.62,.1,.62,PD,0,.1,0);k.b(.54,.05,.54,glow,0,.155,0);for(const x of [-.18,0,.18])k.b(.02,.03,.58,PD,x,.185,0);for(const x of [-.31,.31])for(const z of [-.31,.31])k.c(.02,.02,.02,8,PD,x,.065,z)}},
 'ceiling light':{core:[.8,.12,.8,.94],build(k){k.b(.82,.07,.82,PG,0,.965,0);k.b(.76,.06,.76,PD,0,.91,0);for(const x of [-.19,.19])k.b(.3,.04,.66,glow,x,.875,0);for(let i=0;i<5;i++)k.b(.7,.02,.015,PD,0,.85,-.26+i*.13)}},
 screen:{core:[.85,.65,.14,.5],build(k){k.b(.4,.05,.3,PD,0,.025,.03);k.b(.1,.22,.06,PG,0,.13,.05);k.b(.88,.64,.08,PD,0,.55,0);k.b(.8,.54,.01,paintOf(0x0c1a26,{roughness:.2}),0,.56,-.042);k.b(.34,.22,.006,PICTURE,-.19,.68,-.049);for(let i=0;i<5;i++)k.b(.05,.05+i*.035,.006,GREEN,.06+i*.07,.6+i*.0175,-.049);for(let i=0;i<3;i++)k.b(.3-i*.06,.018,.006,PO,-.2-i*.03,.5-i*.045,-.049);k.b(.3,.12,.006,PICTURE,.2,.42,-.049);k.b(.5,.34,.05,PG,0,.55,.06);for(let i=0;i<4;i++)k.b(.4,.02,.02,PD,0,.46+i*.06,.085)}},
 beam:{core:[.18,1,.18],build(k){for(const x of [-.1,.1])for(const z of [-.1,.1])k.b(.04,1,.04,PW,x,.5,z);for(const y of [.03,.97])k.b(.26,.06,.26,PG,0,y,0);for(let i=0;i<4;i++){const a=.08+i*.22,b=a+.2;for(const e of [-.1,.1]){k.bar(.011,PG,[-.1,i%2?b:a,e],[.1,i%2?a:b,e]);k.bar(.011,PG,[e,i%2?a:b,-.1],[e,i%2?b:a,.1])}}}},
 rack:{core:[.08,.9,.7,.45,-.4],build(k){shelf(k);const L=[[-.2,.24,.3,PO],[.17,.22,.26,PW],[-.16,.66,.34,PW],[.2,.64,.24,PG]];for(const [x,y,w,m] of L){k.b(w,.2,.42,m,x,y+.02,0);k.b(w+.01,.03,.43,PD,x,y+.09,0);k.b(.1,.025,.02,PD,x,y+.02,.22)}}},
 'payload rack':{core:[.08,.9,.7,.45,-.4],build(k){shelf(k);for(const x of [-.2,.2])for(const z of [-.14,.16]){k.c(.12,.12,.24,16,x*z>0?GOLD:PW,x,.27,z);k.dome(.12,.06,PG,x,.39,z)}k.b(.66,.26,.5,GOLD,0,.72,0);for(const x of [-.2,.2]){k.b(.05,.28,.52,PD,x,.72,0)}k.b(.2,.1,.012,PICTURE,0,.74,.256)}},
 junction:{core:[.6,.35,.6,.18],build(k){cage(k);k.b(.6,.6,.6,PD,0,.5,0);for(let f=0;f<4;f++){const a=f*1.5708,X=Math.sin(a),Z=Math.cos(a);k.b(.42,.42,.02,PG,X*.305,.5,Z*.305,0,a);k.b(.2,.12,.02,GREEN,X*.32,.6,Z*.32,0,a);for(const e of [-.1,.1])k.add(new T.CylinderGeometry(.05,.05,.06,14).rotateX(1.5708),COPPER,X*.33+e*Z,.41,Z*.33-e*X,0,a)}for(const x of [-.12,.12])for(const z of [-.12,.12]){k.c(.035,.035,.2,10,x*z>0?PO:PD,x,.89,z);k.c(.035,.035,.2,10,x*z>0?PO:PD,x,.11,z)}}},
 radiator:{core:[.12,.45,.12,.23],build(k){k.b(.3,.06,.3,PD,0,.03,0);k.c(.05,.07,.4,14,PG,0,.24,0);k.b(.95,.03,.95,PW,0,.46,0);for(let i=0;i<9;i++)k.b(.02,.06,.9,PW,-.4+i*.1,.485,0);for(const z of [-.42,.42])k.bar(.028,COPPER,[-.46,.44,z],[.46,.44,z]);k.pipe(.022,COPPER,[[.1,.1,0],[.1,.4,0],[.1,.43,.4]]);}},
 'solar panel':{core:[.12,.45,.12,.23],build(k){k.b(.3,.06,.3,PD,0,.03,0);k.c(.05,.07,.38,14,PG,0,.23,0);k.b(.5,.05,.08,PD,0,.42,0);k.b(.98,.03,.98,PG,0,.455,0);for(let i=0;i<4;i++)for(let j=0;j<4;j++)k.b(.215,.014,.215,CELLS,-.345+i*.23,.475,-.345+j*.23);for(let i=0;i<4;i++)k.b(.006,.018,.94,PG,-.345+i*.23,.476,0)}},
 'docking collar':{core:[.8,.25,.8,.13],build(k){k.c(.4,.46,.12,30,PW,0,.06,0);k.c(.4,.4,.12,30,PG,0,.17,0);k.add(new T.TorusGeometry(.33,.045,10,32).rotateX(1.5708),PG,0,.25,0);k.c(.29,.29,.03,28,PD,0,.225,0);k.ring(.25,.012,glow,0,.245,0);STEP(3,a=>k.b(.14,.13,.03,GOLD,Math.sin(a)*.27,.29,Math.cos(a)*.27,-.35,a));STEP(6,a=>k.b(.07,.09,.05,PD,Math.sin(a+.5)*.42,.2,Math.cos(a+.5)*.42,0,a+.5))}},
 'access ladder':{build(k){for(const x of [-.3,.3]){k.c(.035,.035,1,12,PY,x,.5,0);for(const y of [.12,.88]){k.b(.05,.04,.12,PG,x,y,.06)}}for(let y=.1;y<1;y+=.2){k.bar(.022,PG,[-.3,y,0],[.3,y,0]);k.b(.42,.012,.05,PD,0,y+.022,0)}}},
 'probe core':{core:[.76,1,.76],build(k){k.c(.37,.37,.06,8,PG,0,.03,0);k.c(.37,.37,.06,8,PG,0,.97,0);k.c(.36,.36,.88,8,paintOf(0xc9a24a,{metalness:.5,roughness:.35,flatShading:true}),0,.5,0);for(const y of [.28,.72])k.c(.375,.375,.04,8,PD,0,y,0);STEP(8,(a,i)=>{const X=Math.sin(a+.3927),Z=Math.cos(a+.3927),d=.335;if(i%2){k.b(.18,.28,.03,PD,X*d,.5,Z*d,0,a+.3927);k.b(.13,.1,.012,i%4==1?PICTURE:GREEN,X*(d+.02),.55,Z*(d+.02),0,a+.3927)}else k.b(.19,.3,.02,CELLS,X*d,.5,Z*d,0,a+.3927)})}},
 'science sensor':{core:[.75,.55,.75,.28],build(k){cage(k);k.b(.6,.3,.6,GOLD,0,.17,0);k.b(.62,.04,.62,PD,0,.33,0);k.add(new T.CylinderGeometry(.13,.15,.26,20).rotateX(1.5708),PW,-.12,.5,-.04);k.add(new T.CylinderGeometry(.105,.105,.02,20).rotateX(1.5708),PICTURE,-.12,.5,-.175);k.c(.05,.07,.12,12,PG,-.12,.39,-.02);k.add(new T.SphereGeometry(.11,20,14),paintOf(0x387eb8,{metalness:.5,roughness:.15}),.17,.52,.1);k.c(.04,.05,.1,12,PG,.17,.39,.1);k.pipe(.012,PG,[[.15,.35,-.16],[.15,.82,-.16]]);STEP(3,a=>k.b(.1,.05,.012,PO,.15+Math.sin(a)*.06,.82,-.16+Math.cos(a)*.06,0,a+1.57));k.b(.3,.1,.012,GREEN,0,.18,.305)}},
 'station core':{core:[.84,.8,.84,.5],build(k){module_(k,PW,PO);portholes(k,4,.5);STEP(4,a=>k.b(.14,.18,.03,PD,Math.sin(a+.785)*.43,.46,Math.cos(a+.785)*.43,0,a+.785))}},'hab module':{core:[.84,.8,.84,.5],build(k){module_(k,PW,paintOf(0x3f8fd0));portholes(k,8,.54);STEP(8,a=>k.b(.03,.16,.02,PG,Math.sin(a+.39)*.425,.36,Math.cos(a+.39)*.425,0,a+.39))}},
 'cargo module':{core:[.84,.8,.84,.5],build(k){module_(k,GOLD,PD);for(let i=0;i<6;i++)k.ring(.424,.012,PG,0,.3+i*.075,0);k.b(.34,.36,.04,PW,0,.48,.41);k.b(.26,.28,.02,PD,0,.48,.436);k.b(.14,.03,.02,PY,0,.48,.45)}},
 'tracking module':{core:[.84,.8,.84,.5],build(k){module_(k,PW,GREEN);k.add(new T.CylinderGeometry(.24,.26,.1,24).rotateX(1.5708),PD,0,.5,.4);k.add(new T.SphereGeometry(.22,24,14),GLASS,0,.5,.42);k.o(.07,GREEN,0,.5,.44);portholes(k,3,.5);k.c(.02,.02,.2,8,PG,-.44,.8,-.1);k.o(.035,PR,-.44,.91,-.1)}},
 'solar array':{core:[.9,.12,.9,.3],build(k){k.b(.92,.08,.92,PG,0,.24,0);for(let i=0;i<4;i++){k.b(.9,.028,.84,i%2?PG:CELLS,0,.3+i*.034,0)}for(let i=0;i<5;i++)for(let j=0;j<4;j++)k.b(.165,.008,.195,CELLS,-.35+i*.175,.422,-.31+j*.205);for(const x of [-.44,.44]){k.b(.05,.2,.9,PD,x,.32,0)}k.c(.09,.09,.96,16,PD,0,.26,-.4,0,0,1.5708)}},
 decoupler:{core:[.9,.3,.9,.15],build(k){for(const y of [.055,.245]){k.c(.44,.44,.11,30,PW,0,y,0);k.c(.46,.46,.035,30,PG,0,y<.1?.018:.282,0)}k.c(.46,.46,.09,30,PD,0,.15,0);k.ring(.462,.014,glow,0,.15,0);STEP(8,a=>{k.b(.07,.15,.04,PY,Math.sin(a)*.46,.15,Math.cos(a)*.46,0,a);k.o(.016,PD,Math.sin(a)*.485,.15,Math.cos(a)*.485)})}},
 'tall decoupler':{core:[.9,1,.9],build(k){for(const [y,e] of [[.21,-1],[.79,1]]){k.c(.44,.44,.38,30,PW,0,y+e*-.01,0);k.c(.46,.46,.06,30,PG,0,.5+e*.47,0)}k.c(.46,.46,.17,30,PD,0,.5,0);k.ring(.462,.02,glow,0,.5,0);STEP(8,a=>{k.b(.07,.2,.05,PY,Math.sin(a)*.46,.5,Math.cos(a)*.46,0,a);k.o(.018,PD,Math.sin(a)*.49,.5,Math.cos(a)*.49)});STEP(16,a=>k.b(.02,.24,.012,PG,Math.sin(a)*.443,.22,Math.cos(a)*.443,0,a))}},
 'heat shield':{core:[.96,.4,.96,.2],build(k){const char=paintOf(0x3a2418,{roughness:1});k.c(.45,.55,.15,32,PG,0,.295,0);k.ring(.49,.012,PD,0,.3,0);k.c(.57,.57,.05,32,paintOf(0xc9a06a,{roughness:.8}),0,.2,0);k.dome(.57,.17,char,0,.18,0,3.1416);for(const [q,y] of [[.53,.12],[.4,.062]])k.ring(q,.007,paintOf(0x1d120c,{roughness:1}),0,y,0);STEP(12,a=>k.b(.05,.07,.03,PD,Math.sin(a)*.54,.25,Math.cos(a)*.54,.28,a));k.c(.45,.45,.03,30,PD,0,.385,0)}},
 'tall heat shield':{core:[.96,.9,.96],build(k){const char=paintOf(0x3a2418,{roughness:1});k.c(.42,.55,.46,32,PG,0,.74,0);for(const y of [.62,.86])k.ring(.42+(.97-y)*.28,.012,PD,0,y,0);k.c(.57,.57,.08,32,paintOf(0xc9a06a,{roughness:.8}),0,.47,0);const o=k.dome(.57,.35,char,0,.43,0,3.1416);for(const [q,y] of [[.53,.3],[.42,.2],[.26,.12]])k.ring(q,.008,paintOf(0x1d120c,{roughness:1}),0,y,0);STEP(12,a=>k.b(.05,.1,.03,PD,Math.sin(a)*.54,.54,Math.cos(a)*.54,.28,a));k.c(.43,.43,.04,30,PD,0,.98,0)}},
 'wing panel':{core:[1,.12,1,.5],build(k){k.b(1,.09,.7,PW,0,.5,-.05);k.c(.045,.045,1,14,PW,0,.5,-.41,0,0,1.5708);k.b(1,.045,.2,PG,0,.495,.39,.06);for(const x of [-.33,0,.33])k.b(.012,.095,.7,PG,x,.5,-.05);k.b(.9,.004,.05,PO,0,.547,-.25)}},
 propeller:{core:[.75,.7,.7,.35],build(k){k.b(.7,.1,.6,PG,0,.05,0);k.add(new T.CylinderGeometry(.27,.33,.6,24).rotateX(1.5708),PR,0,.45,.02);k.add(new T.SphereGeometry(.3,22,12),PR,0,.45,.3).scale.set(1.08,1.08,.5);for(const x of [-.24,.24])k.b(.06,.3,.36,PG,x,.2,.02);for(const x of [-.31,.31])for(let i=0;i<3;i++)k.b(.04,.07,.03,PD,x,.5,-.08+i*.12);k.c(.1,.1,.1,18,PD,0,.5,-.32,1.5708);
  k.turn([0,.5,-.4],[0,0,0],t=>{t.add(new T.ConeGeometry(.11,.24,20).rotateX(-1.5708),PY,0,0,-.08);STEP(3,a=>{t.b(.12,.76,.028,PD,-Math.sin(a)*.45,Math.cos(a)*.45,0,0,.35,a);t.b(.12,.1,.03,PY,-Math.sin(a)*.8,Math.cos(a)*.8,0,0,.35,a)})})}}
});
function sheet(k,side,d=.12){const B=plate(k,side);B(1,1,d*.5,PW,0,.5,0);for(const e of [-1,1]){B(1,.06,d,PG,0,.5+e*.47,0);B(.06,.88,d,PG,e*.47,.5,0);for(const x of [-.225,.225])for(const y of [.28,.72])B(.38,.38,.012,PW,x,y,e*(d*.25+.006));B(.88,.03,d*.75,PG,0,.5,0);B(.03,.88,d*.75,PG,0,.5,0)}}
function shelf(k){for(const x of [-.4,.4]){for(const z of [-.32,.32])k.b(.07,.9,.06,PG,x,.45,z);k.bar(.014,PD,[x,.1,-.3],[x,.86,.3]);k.bar(.014,PD,[x,.86,-.3],[x,.1,.3])}for(const y of [.12,.54]){k.b(.84,.04,.7,PG,0,y,0);k.b(.84,.05,.02,PY,0,y+.03,.34)}k.b(.86,.03,.68,PG,0,.885,0)}
const TAU=Math.PI*2,TEMPLATES={},UP=new V(0,1,0);
function machineTools(g,turns){
 const k={g,add(q,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){const o=mesh(q,m,x,y,z,g);o.rotation.set(rx,ry,rz);return o},b:(w,h,d,m,...a)=>k.add(box(w,h,d),m,...a),c:(a,b,h,n,m,...e)=>k.add(cyl(a,b,h,FINE||n<9?n:Math.ceil(n*.55)),m,...e),cone:(q,h,n,m,...a)=>k.add(new T.ConeGeometry(q,h,n),m,...a),
  o:(q,m,...a)=>k.add(ico(q,FINE&&q>.04?1:0),m,...a),ring:(q,w,m,x,y,z,rx=0,rz=0)=>k.add(new T.TorusGeometry(q,w,FINE?6:4,FINE?28:14).rotateX(1.5708),m,x,y,z,rx,0,rz),dome:(q,h,m,x,y,z,rz=0)=>{const o=k.add(new T.SphereGeometry(q,FINE?20:12,FINE?8:5,0,TAU,0,1.5708),m,x,y,z,0,0,rz);o.scale.y=h/q;return o},
  bar(w,m,a,b){const A=new V(...a),B=new V(...b),d=B.clone().sub(A),o=k.add(cyl(w,w,d.length(),8),m,...A.add(B).multiplyScalar(.5).toArray());o.quaternion.setFromUnitVectors(UP,d.normalize());return o},
  pipe(w,m,L){for(let i=1;i<L.length;i++){k.bar(w,m,L[i-1],L[i]);if(i<L.length-1)k.add(new T.SphereGeometry(w*1.15,10,8),m,...L[i])}},
  arch(w,h,d,m,x,y,z,t){for(const e of [-1,1])k.b(t,h,d,m,x+e*(w+t/2),y+h/2,z);for(let i=0;i<7;i++){const a=(i+.5)*Math.PI/7;k.b((w+t)*.47,t,d,m,x+Math.cos(a)*(w+t/2),y+h+Math.sin(a)*(w+t/2)*.6,z,0,0,Math.atan2(Math.cos(a)*.6,-Math.sin(a)))}},
  log(q,h,x,y,z,flat){const o=k.c(q,q,h,10,bark,x,y,z,flat?0:1.5708,0,flat?1.5708:0),e=paintOf(0xd9a86a,{roughness:.9});for(const s of [-1,1])k.c(q*.86,q*.86,.012,10,e,flat?x+s*h/2:x,y,flat?z:z+s*h/2,flat?0:1.5708,0,flat?1.5708:0);return o},
  turn(p,rot,fn){const h=new T.Group(),t=new T.Group();h.position.set(...p);h.rotation.set(...rot);h.add(t);g.add(h);t.name='spin';turns.push(t);fn(machineTools(t,turns))},
  part(name,p,fn){const t=new T.Group();t.position.set(...p);t.name=name;g.add(t);turns.push(t);fn(machineTools(t,turns))}};return k
}
// Joins everything in a group that has the same material. On Low, all plain colours share one material and tiny pieces are left out.
const PLAIN={body:mat(0xffffff,{vertexColors:true,flatShading:false,roughness:.55,metalness:.1}),trim:mat(0xffffff,{vertexColors:true,flatShading:false,roughness:.5,metalness:.25})};TRIM.add(PLAIN.trim);
const plain=m=>!FINE&&!m.transparent&&m.side!=T.DoubleSide&&!m.emissive.getHex()&&(!m.map||m===steel||m===dark);
function weld(g){
 const by=new Map();for(const o of [...g.children])if(o.isMesh){g.remove(o);if(!FINE){o.geometry.computeBoundingSphere();if(o.geometry.boundingSphere.radius<.036)continue}const m=plain(o.material)?PLAIN[TRIM.has(o.material)?'trim':'body']:o.material,L=by.get(m);L?L.push(o):by.set(m,[o])}
 for(const [m,L] of by){const P=[],N=[],U_=[],Q=[],n3=new T.Matrix3(),v=new V();for(const o of L){o.updateMatrix();n3.getNormalMatrix(o.matrix);const q=o.geometry.index?o.geometry.toNonIndexed():o.geometry,a=q.attributes;for(let i=0;i<a.position.count;i++){v.fromBufferAttribute(a.position,i).applyMatrix4(o.matrix);P.push(v.x,v.y,v.z);v.fromBufferAttribute(a.normal,i).applyMatrix3(n3).normalize();N.push(v.x,v.y,v.z);U_.push(a.uv.getX(i),a.uv.getY(i));if(m.vertexColors){const c=o.material.color;Q.push(c.r,c.g,c.b)}}}
  const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setAttribute('normal',new T.Float32BufferAttribute(N,3));q.setAttribute('uv',new T.Float32BufferAttribute(U_,2));if(Q.length)q.setAttribute('color',new T.Float32BufferAttribute(Q,3));q.shared=true;const o=mesh(q,m,0,0,0,g);if(TRIM.has(m))o.userData.trim=true;if(m.transparent)o.castShadow=false;if(m.side==T.DoubleSide)o.receiveShadow=false}
}
function buildMachine(id){
 const d=MACHINES[id],g=new T.Group(),turns=[];d.build(machineTools(g,turns));weld(g);turns.forEach(weld);const c=d.core;
 if(c){const o=mesh(box(c[0],c[1],c[2]),dark,c[4]||0,c[3]??c[1]/2,0,g);o.visible=false;o.name='core';o.geometry.shared=true;g.remove(o);g.children.unshift(o);o.parent=g}
 if(d.flame)plume(g,...d.flame)
 if(d.smoke){const [x,y,z,s]=d.smoke,q=new T.IcosahedronGeometry(.25,1);q.shared=true;for(let i=0;i<4;i++){const o=mesh(q,mat(id==16||id==4?0x8d8d8d:0xc9c9c9,{transparent:true,opacity:.4,flatShading:false,depthWrite:false}),x,y,z,g);o.castShadow=false;o.name='smoke';o.userData={o:i/4,y,s}}}
 return g
}
function make(id){
if(Object.hasOwn(MACHINES,id)){const g=(TEMPLATES[id]||=buildMachine(id)).clone();g.userData={id,spin:[],smoke:[]};g.traverse(o=>{if(o.name=='spin')g.userData.spin.push(o);if(o.name=='flame')g.userData.flame=o;if(o.name=='arm')g.userData.arm=o;if(o.name=='smoke'){o.material=o.material.clone();g.userData.smoke.push(o)}});return g}
const g=new T.Group(),i=+id;g.userData={id,spin:[],smoke:[]};
if(SMALL[id]){
 const pale=mat(0xe1e7eb),blue=mat(0x2356a1,{metalness:.6}),red=mat(0xd8431f);
 if(id=='small probe core'){mesh(cyl(.23,.23,.34,8),mat(0xc9a24a,{metalness:.5,roughness:.4}),0,.25,0,g);for(const y of [.05,.45])mesh(cyl(.2,.2,.1,8),dark,0,y,0,g);mesh(cyl(.235,.235,.05,8),glow,0,.32,0,g)}
 if(id=='probe battery'){mesh(cyl(.22,.22,.4,16),dark,0,.25,0,g);mesh(cyl(.226,.226,.07,16),mat(0x3989b5),0,.3,0,g);for(const y of [.03,.47])mesh(cyl(.18,.18,.06,16),steel,0,y,0,g)}
 if(id=='probe antenna'){mesh(cyl(.14,.18,.08,14),dark,0,.04,0,g);mesh(cyl(.02,.03,.24),steel,0,.18,0,g);mesh(new T.SphereGeometry(.22,16,8,0,Math.PI*2,0,Math.PI/2),pale,0,.48,0,g).rotation.z=Math.PI}
 if(RADIAL.includes(id)&&id!='radial decoupler')mesh(box(.2,.3,.08),steel,0,.25,.26,g);
 if(id=='radial antenna'){mesh(cyl(.03,.04,.22,10),steel,0,.25,.14,g).rotation.x=1.5708;const d=mesh(new T.SphereGeometry(.23,18,8,0,6.2832,0,1.45),mat(0xe1e7eb,{side:T.DoubleSide}),0,.25,-.17,g);d.rotation.x=1.5708;d.scale.y=.75;mesh(cyl(.012,.012,.2,6),dark,0,.25,-.1,g).rotation.x=1.5708;mesh(new T.SphereGeometry(.035,8,6),red,0,.25,-.2,g)}
 if(id=='radial battery'){mesh(box(.42,.46,.2),dark,0,.25,.14,g);for(const x of [-.1,.1])mesh(cyl(.08,.08,.44,14),mat(0x3989b5),x,.25,.04,g);for(const y of [.06,.44])mesh(box(.44,.05,.24),steel,0,y,.12,g);mesh(box(.06,.06,.02),glow,0,.25,-.045,g)}
 if(id=='radial solar panel'){mesh(cyl(.035,.035,.2,8),steel,0,.25,.14,g).rotation.x=1.5708;mesh(box(.48,.48,.04),blue,0,.25,.03,g);for(const q of [-.23,0,.23]){mesh(box(.015,.5,.05),steel,q,.25,.03,g);mesh(box(.48,.015,.05),steel,0,.25+q,.03,g)}}
 if(id=='radial parachute'){mesh(box(.32,.4,.22),pale,0,.23,.13,g);mesh(cyl(.14,.16,.12,16),red,0,.44,.13,g);for(const y of [.1,.34])mesh(box(.34,.04,.24),steel,0,y,.13,g)}
 if(id=='radial sensor'){mesh(box(.32,.36,.2),dark,0,.25,.14,g);mesh(cyl(.1,.12,.12,16),steel,0,.28,0,g).rotation.x=1.5708;mesh(new T.SphereGeometry(.09,14,10),mat(0x387eb8,{metalness:.7,roughness:.2}),0,.28,-.05,g);mesh(cyl(.01,.01,.2,6),steel,.12,.45,.14,g)}
 if(id=='radial tank'){mesh(cyl(.19,.19,.26,18),pale,0,.25,.04,g);for(const s of [-1,1]){const e=mesh(new T.SphereGeometry(.19,18,8,0,6.2832,0,1.5708),pale,0,.25+s*.13,.04,g);e.scale.y=.6;if(s<0)e.rotation.x=Math.PI}for(const y of [.14,.36])mesh(cyl(.197,.197,.035,18),mat(0xd8702a),0,y,.04,g)}
 if(id=='probe tank'){mesh(cyl(.23,.23,.44,18),pale,0,.25,0,g);for(const y of [.05,.45])mesh(cyl(.245,.245,.06,18),steel,0,y,0,g)}
 if(id=='probe solar panel'){mesh(cyl(.06,.09,.4,10),steel,0,.2,0,g);mesh(box(.5,.04,.5),blue,0,.42,0,g);for(const x of [-.12,0,.12])mesh(box(.012,.05,.48),steel,x,.42,0,g)}
 if(id=='probe sensor'){mesh(box(.36,.24,.36),dark,0,.12,0,g);mesh(new T.SphereGeometry(.13,14,10),mat(0x387eb8,{metalness:.7,roughness:.2}),0,.33,0,g)}
 if(id=='probe parachute'){mesh(cyl(.16,.23,.26,16),mat(0xe8e4da),0,.13,0,g);mesh(cyl(.165,.165,.05,16),red,0,.25,0,g);mesh(new T.SphereGeometry(.155,16,8,0,6.2832,0,1.57),mat(0xe8e4da),0,.27,0,g).scale.y=.6}
 if(id=='radial decoupler')for(const [w,h,d,m,x,z] of [[.34,.44,.06,steel,0,.12],[.34,.44,.06,steel,0,-.12],[.24,.32,.18,dark,0,0],[.27,.05,.2,glow,0,0],[.04,.4,.22,mat(0xd8431f),-.14,0],[.04,.4,.22,mat(0xd8431f),.14,0]])mesh(box(w,h,d),m,x,.25,z,g);
 if(id=='tall radial decoupler'){mesh(box(.34,.44,.1),steel,0,.25,.2,g);mesh(box(.34,.44,.1),steel,0,.25,-.2,g);mesh(box(.24,.32,.3),dark,0,.25,0,g);mesh(box(.27,.05,.32),glow,0,.25,0,g);for(const x of [-.14,.14])mesh(box(.04,.4,.34),mat(0xd8431f),x,.25,0,g)}
 if(id=='probe decoupler'){mesh(cyl(.21,.21,.24,16),steel,0,.125,0,g);mesh(cyl(.235,.235,.08,16),dark,0,.125,0,g);mesh(cyl(.24,.24,.03,16),glow,0,.125,0,g)}
 if(id=='tall probe decoupler'){mesh(cyl(.21,.21,.42,16),steel,0,.25,0,g);mesh(cyl(.235,.235,.12,16),dark,0,.25,0,g);mesh(cyl(.24,.24,.04,16),glow,0,.25,0,g)}
 if(id=='probe heat shield'){mesh(cyl(.21,.245,.11,20),steel,0,.19,0,g);const d=mesh(new T.SphereGeometry(.25,20,8,0,6.2832,0,1.57),mat(0x3a2418,{roughness:1}),0,.13,0,g);d.rotation.x=Math.PI;d.scale.y=.5}
 if(id=='tall probe heat shield'){mesh(cyl(.19,.245,.26,20),steel,0,.36,0,g);const d=mesh(new T.SphereGeometry(.25,20,8,0,6.2832,0,1.57),mat(0x3a2418,{roughness:1}),0,.23,0,g);d.rotation.x=Math.PI;d.scale.y=.85}
}
else if(EXTRA_MAKE[id])EXTRA_MAKE[id](g);
else if(id=='wall'){mesh(box(2,2,.3),plank,0,1,0,g);mesh(box(2.05,.15,.36),leaf[0],0,1.9,0,g)}
else if(id=='block')mesh(box(2,2,2),brick,0,1,0,g);
else if(i==11){mesh(cyl(.7,.7,4,16),mat(0xeef2f8),0,2.6,0,g);mesh(new T.ConeGeometry(.7,1.6,16),iron,0,5.4,0,g);for(let k=0;k<4;k++)mesh(box(.1,1.4,1),iron,Math.sin(k*1.57),1,Math.cos(k*1.57),g).rotation.y=k*1.57}
else{mesh(box(2,1.4,2),i==3||i==4?brick:steel,0,.7,0,g);const w=mesh(new T.TorusGeometry(.55,.12,8,12),dark,0,1.2,1.1,g);if(i>4)g.userData.spin.push(w);
mesh(cyl(.2,.25,1.8),dark,.6,2,-.5,g);if(i==3||i==4)mesh(box(.8,.5,.1),glow,0,.6,1.01,g);
for(let k=0;k<4;k++){const p=mesh(ico(.25),mat(0xdddddd,{transparent:true,opacity:.5}),.6,3,-.5,g);p.castShadow=false;p.userData={o:k/4};g.userData.smoke.push(p)}}
return shareShapes(g)}
// A part's turn is one number: how far it leans, plus 10 for every eighth of a turn around its own axis.
function leanOf(t){return t>=10?t%10:t||0}
// This has to come before the saved base is built, because scorched parts in it need their soot.
// Soot stays on parts that got hot, and on the ground under engines and explosions.
const sootTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='rgba(0,0,0,.42)';x.fillRect(0,0,128,128);for(let i=0;i<170;i++){const a=(i*47.3)%128,b=(i*i*3.7+i*29)%128,q=4+(i*13)%17,dark=i%3;const g=x.createRadialGradient(a,b,0,a,b,q);g.addColorStop(0,dark?'rgba(0,0,0,.4)':'rgba(60,40,28,.35)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;for(const u of [-128,0,128])for(const v of [-128,0,128]){x.setTransform(1,0,0,1,u,v);x.fillRect(a-q,b-q,q*2,q*2)}x.setTransform(1,0,0,1,0,0)}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t})();
const SOOT=[.3,.52,.74,.92].map(opacity=>new T.MeshBasicMaterial({map:sootTex,color:0x8a7f78,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-.6,polygonOffsetUnits:-.6}));
function sootPart(o){
 const u=o.userData,l=(u.burnt||0)<.08?-1:Math.min(3,Math.floor(u.burnt*4));if(l===(u.sooty??-1))return;u.sooty=l;if(u.soot)for(const m of u.soot)m.parent?.remove(m);u.soot=null;if(l<0)return;
 const L=[];o.traverse(m=>{if(m.isMesh&&!m.material.transparent&&m.material.isMeshStandardMaterial)L.push(m)});u.soot=L.map(m=>{const g=new T.Mesh(m.geometry,SOOT[l]);g.castShadow=false;g.raycast=()=>{};g.renderOrder=1;m.add(g);return g})
}
const spinOf=t=>t>=10?Math.floor(t/10+1e-6):0,turnQ=t=>new T.Quaternion().setFromAxisAngle(new V(1,0,0),leanOf(t)).multiply(new T.Quaternion().setFromAxisAngle(new V(0,1,0),spinOf(t)*Math.PI/4));
// Rotate a fitting around its centre while keeping the placement grid fixed.
function tiltPart(g,angle){
 const old=g.userData.tilt||0;if(old===angle)return;
 const q=turnQ(angle).multiply(turnQ(old).invert()),pivot=new V(0,RUNWAY.includes(g.userData.id)?0:partH(g.userData.id)/2,0);
 for(const child of g.children){
  child.position.sub(pivot).applyQuaternion(q).add(pivot);
  child.quaternion.premultiply(q);
 }
 g.userData.tilt=angle
}
// Builds the saved base. A part that cannot be built is set aside, and the rest still opens.
function spawnAll(){
 for(const e of [...S.placed]){const n=sc.children.length,m=objs.length;try{spawn(e)}catch(x){console.error(x);while(sc.children.length>n)sc.remove(sc.children[sc.children.length-1]);objs.length=Math.min(objs.length,m);const i=S.placed.indexOf(e);if(i>=0)S.placed.splice(i,1);Recover.put(S,'part',e,x.message)}}
}
function spawn(e){if(RUNWAY.includes(e[0]))decks=null;const [id,x,y,z,r,m]=e;if((+m||0)!=here)return;const g=make(id);tiltPart(g,e[10]||0);g.position.set(x,y,z);g.rotation.y=r;
 if(e[8]){g.position.copy(localAt(new V().fromArray(e[8])));g.quaternion.copy(frame.clone().invert().multiply(new T.Quaternion().fromArray(e[9])));e[1]=g.position.x;e[2]=g.position.y;e[3]=g.position.z}
 if(SHIP.includes(id))tintShip(g,e[7]);g.userData.e=e;g.userData.color=e[7]||null;if(e[14]>0)g.userData.st=Math.min(20,Math.round(+e[14])||0);if(e[13]>0){g.userData.burnt=Math.min(1,+e[13]||0);sootPart(g)}sc.add(g);g.updateMatrixWorld(true);
g.userData.box=tankSpec[id]||BIG[id]||SMALL[id]?shipBox(g):['1','10','hatch','access ladder',...RUNWAY].includes(id)?null:new T.Box3().setFromObject(id=='wall'||id=='block'?g:g.children[0]);objs.push(g);if(id=='tracking station')stationTier(g);if(id=='recovery crane'&&e[12]?.hold?.length)queueMicrotask(()=>showHold(g));if(id=='11')rocket=g}

// held tool
const hand=new T.Group();cam.add(hand);flares.forEach(p=>cam.add(p));hand.position.set(.42,-.38,-.7);
// A gloved hand that grips what it holds. Each tool is built once and kept.
const X_AXIS=new V(1,0,0),HOLDS_AS={'pocket telemetry':'tablet',jetpack:'stick'},held={},soft=(c,o={})=>mat(c,{flatShading:false,roughness:.75,...o});let heldBit=null,heldKind='';
function glove(g,open){
 // Blocky on purpose: square palm, fingers and sleeve. The fingers go around a handle standing along y.
 const skin=mat(0xd6a27c),shade=mat(0xc18e69),cloth=mat(0x3d6f9e),cuff=mat(0xe8ecf0);
 for(let i=0;i<4;i++){const y=.054-i*.037;mesh(box(.105,.034,.034),i%2?shade:skin,.004,y,-.045,g);mesh(box(.034,.034,open?.045:.082),i%2?shade:skin,-.048,y,open?-.028:-.008,g)}
 mesh(box(.05,.16,.11),skin,.048,-.002,.002,g);mesh(box(.085,.04,.036),skin,.008,.062,.05,g);mesh(box(.036,.04,open?.03:.055),shade,-.036,.066,.034,g);
 const arm=new T.Group();arm.position.set(.052,-.05,.045);arm.quaternion.setFromUnitVectors(new V(0,1,0),new V(.28,-.5,.82).normalize());g.add(arm);g.userData.arm=arm;g.userData.armQ=arm.quaternion.clone();
 mesh(box(.085,.12,.085),skin,0,.04,0,arm);mesh(box(.125,.05,.125),cuff,0,.115,0,arm);mesh(box(.115,.5,.115),cloth,0,.38,0,arm)
}
// A flat shape with rounded edges, standing in the y-z plane so it cuts forward.
function bladeOf(pts,w,m,g){const s=new T.Shape();s.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)pts[i].length==4?s.quadraticCurveTo(...pts[i]):s.lineTo(...pts[i]);const e=new T.ExtrudeGeometry(s,{depth:w,bevelEnabled:true,bevelThickness:.008,bevelSize:.008,bevelSegments:2,curveSegments:10});e.translate(0,0,-w/2);e.rotateY(Math.PI/2);return mesh(e,m,0,0,0,g)}
function buildHeld(kind){
 const g=new T.Group(),wood=soft(0x8a5a30,{roughness:.8}),grip=soft(0x2b3138),iron=soft(has(14)?0xc9d4de:0x8e98a3,{metalness:.55,roughness:has(14)?.22:.4});g.userData.pose=[0,0,0];
 if(kind=='drill'){
  const paint=soft(0xe2a122,{roughness:.42,metalness:.15}),b=new T.Group();g.add(b);b.position.set(0,.135,-.03);
  mesh(cyl(.026,.03,.19,16),grip,0,-.01,.004,g);mesh(box(.085,.07,.13),grip,0,-.135,-.012,g);mesh(box(.06,.012,.05),soft(0x5dff9a,{emissive:0x2bd06a,emissiveIntensity:.8}),0,-.12,.055,g);
  const body=mesh(cyl(.062,.066,.24,24),paint,0,0,0,b);body.rotation.x=Math.PI/2;mesh(new T.SphereGeometry(.066,20,12,0,6.2832,0,1.5708),grip,0,0,.118,b).rotation.x=Math.PI/2;
  for(const x of [-1,1])for(let i=0;i<4;i++)mesh(box(.006,.05,.012),grip,x*.063,0,.03+i*.024,b);mesh(box(.014,.016,.2),grip,0,.066,0,b);mesh(box(.02,.045,.03),soft(0xc9402c),0,-.075,-.035,b);
  const n=mesh(cyl(.04,.058,.07,20),iron,0,0,-.152,b);n.rotation.x=-Math.PI/2;
  const bit=new T.Group();bit.position.z=-.19;b.add(bit);g.userData.bit=bit;const c=mesh(new T.ConeGeometry(.036,.3,18),iron,0,0,-.14,bit);c.rotation.x=-Math.PI/2;
  // A spiral cutting edge around the cone.
  const P=[];for(let i=0;i<=60;i++){const k=i/60,a=k*Math.PI*9,r=.041*(1-k)+.003;P.push(new T.Vector3(Math.cos(a)*r,Math.sin(a)*r,-k*.285+.005))}mesh(new T.TubeGeometry(new T.CatmullRomCurve3(P),90,.0062,6),grip,0,0,0,bit);g.userData.pose=[.02,.08,0]
 }else if(kind=='pick'||kind=='axe'){
  const t=new T.Group();g.add(t);const shaft=new T.CatmullRomCurve3([[0,-.17,.02],[0,0,0],[0,.24,-.008],[0,.47,.004]].map(p=>new T.Vector3(...p)));mesh(new T.TubeGeometry(shaft,20,.021,12),wood,0,0,0,t).scale.x=.8;mesh(new T.SphereGeometry(.026,12,10),wood,0,-.17,.02,t);
  for(let i=0;i<4;i++)mesh(new T.TorusGeometry(.0225,.005,6,14),grip,0,-.09-i*.017,.008,t).rotation.x=Math.PI/2;
  if(kind=='pick'){bladeOf([[-.03,.415],[-.17,.4,-.285,.31],[-.16,.455,-.03,.482],[.03,.482],[.13,.468,.225,.375],[.205,.358],[.11,.415,.03,.415]],.026,iron,t);mesh(box(.052,.085,.062),soft(0x4b535c,{metalness:.5,roughness:.5}),0,.448,0,t);mesh(box(.02,.01,.03),wood,0,.496,0,t)}
  else{const stone=mat(0x8c9096,{roughness:.95}),s=new T.IcosahedronGeometry(.075,1);const h=mesh(s,stone,0,.42,.045,t);h.scale.set(.52,.85,1.5);bladeOf([[.02,.375],[.09,.35],[.13,.42],[.09,.49],[.02,.465]],.02,stone,t);const cord=soft(0xc8a873);for(let i=0;i<5;i++){const c=mesh(new T.TorusGeometry(.036,.006,6,16),cord,0,.375+i*.021,.004,t);c.rotation.set(Math.PI/2+(i%2?.22:-.22),0,0)}}
  t.rotation.x=-.16;g.userData.pose=[0,.05,.1]
 }else if(kind=='tablet'){
  const t=new T.Group();g.add(t);t.position.set(-.075,.1,-.03);t.rotation.set(.12,.24,.02);mesh(box(.2,.27,.016),grip,0,0,0,t);mesh(box(.212,.282,.01),soft(0xe07a24),0,0,-.005,t);
  const c=document.createElement('canvas');c.width=128;c.height=176;const x=c.getContext('2d');x.fillStyle='#071a26';x.fillRect(0,0,128,176);x.strokeStyle='#5fe0ff';x.lineWidth=2;x.fillStyle='#2d7fb8';x.beginPath();x.arc(64,72,26,0,7);x.fill();x.fillStyle='#58a35a';x.beginPath();x.ellipse(56,66,12,8,.5,0,7);x.fill();x.beginPath();x.ellipse(64,72,50,34,-.4,0,7);x.stroke();x.fillStyle='#ffcf68';x.beginPath();x.arc(110,56,4,0,7);x.fill();for(let i=0;i<4;i++){x.fillStyle=i%2?'#3b6f86':'#5fe0ff';x.fillRect(12,130+i*10,[92,60,78,44][i],4)}
  const tx=new T.CanvasTexture(c);tx.encoding=T.sRGBEncoding;mesh(new T.PlaneGeometry(.178,.245),new T.MeshBasicMaterial({map:tx}),0,0,.0095,t);mesh(cyl(.004,.004,.09,8),iron,.08,.18,0,t)
 }else if(kind=='stick'){mesh(cyl(.02,.024,.2,14),grip,0,.02,0,g);mesh(new T.SphereGeometry(.024,14,10),soft(0xc9402c),0,.125,0,g);mesh(box(.12,.03,.14),soft(0xaeb6bf,{metalness:.4}),0,-.1,0,g)}
 glove(g,!kind||kind=='tablet');g.traverse(o=>{o.castShadow=false;o.receiveShadow=false});return g
}
function tool(id){
 id=id||(has(7)?'drill':has(2)?'pick':has(0)?'axe':'');const k=id+(has(14)?'+':'');
 if(!held[k]){held[k]=buildHeld(id);hand.add(held[k])}for(const n in held)held[n].visible=n==k;
 heldKind=id;heldBit=held[k].userData.bit||null
}
// Picks and axes come down in an arc, the drill pushes forward and shakes.
function moveHand(dt,walk){
 const k=swing/.3,s=Math.sin(k*Math.PI),g=hand;let x=.40,y=-.33+Math.sin(time*9)*.012*walk,z=-.68,rx=0,rz=0;x+=Math.cos(time*4.5)*.008*walk;y+=Math.sin(time*1.6)*.0025;
 if(heldKind=='drill'){z-=s*.13;if(k>0){x+=rnd(-.004,.004);y+=rnd(-.004,.004)+s*.03}if(heldBit)heldBit.rotation.z-=dt*(k>0?46:0)}
 else if(heldKind=='pick'||heldKind=='axe'){const u=k>0?1-k:0,a=u<.25?smooth(0,.25,u)*.5:u<.5?.5-smooth(.25,.5,u)*1.6:-1.1*(1-smooth(.5,1,u)),d=Math.max(0,-a);rx=a;y+=Math.max(0,a)*.12+d*.1;z-=d*.1;x-=d*.1;rz=d*.14}
 else{z-=s*.16;y+=s*.05;rx=-s*.35}
 const p=heldKind&&Object.values(held).find(h=>h.visible)?.userData.pose||[0,0,0];g.position.set(x+p[0],y,z);g.rotation.set(rx-.05,p[1]+.1,rz+p[2]);
 const u=Object.values(held).find(h=>h.visible)?.userData;if(u)u.arm.quaternion.setFromAxisAngle(X_AXIS,-rx*.8).multiply(u.armQ)
}
if(!S.placed){S.placed=[];S.items={};S.moon=false;MACH.forEach(i=>{if(has(i)&&i<11)S.items[i]=1})}
if(SB&&!S.sandboxCraftVersion){S.items={};S.sandboxCraftVersion=1}
if(SB)for(const k in S.inv)S.inv[k]=9999;
delete S.items[11];S.placed=S.placed.filter(e=>e[0]!='11');S.drops||=[];S.vehicles||=[];moon=here>0;surfaceR=WORLDS[here].r;frame.fromArray(S.frames?.[globeKey()]||[0,0,0,1]);loadDug();spawnAll();tool();
// ui
let barReady=false;let msg='',msgT=0,sel=0,rot=0,tilt=0,open=false,hot=['tool'],ghost=null,spot=null,hsig='';
const say=m=>{msg=m;msgT=3;const n=$('mapNote');if(n)n.textContent=m};
const need=c=>Object.entries(c).map(([k,v])=>`${SB?'∞':Math.floor(S.inv[k])}/${v} ${LABEL(k)}`).join(', ');
const can=c=>SB||Object.entries(c).every(([k,v])=>S.inv[k]>=v);
const pay=c=>{if(SB)return;for(const k in c)S.inv[k]-=c[k]},give=(id,n)=>{id=plainId(id);S.items[id]=(S.items[id]||0)+n};
// Some research waits for a flight result.
function researchBlock(){const i=ORDER[S.t],best=soundTop();
 if(i===flightTech[8]&&!S.completedFlights?.orbit)return 'Complete an uncrewed orbit first';
 if(i===planeTech[0]&&!S.completedFlights?.Moon)return 'Land a craft on the Moon first';
 if(i===soundTech[1]&&best<200)return 'Fly a sounding rocket above 200 m first'+(best?'. Your best is '+Math.floor(best)+' m':'');
 if(i===11&&best<700)return 'Fly a sounding rocket above 700 m first. One large solid motor is enough'+(best?'. Your best is '+Math.floor(best)+' m':'');return ''}
const researchReady=()=>!researchBlock();
// Where to find something that is missing and does not lie around at home.
const researchHint=c=>c.helium>S.inv.helium?'Helium lies on the Moon. Fly there with a crew and gather it':c.science>S.inv.science?'Science comes from missions, reaching space, and surveys sent home by a science sensor and an antenna':c.platinum>S.inv.platinum?'Platinum deposits are rare here and more common on the Moon. It also turns up more than 16 m down, and needs a blast furnace':c.gold>S.inv.gold?'Gold turns up in rare deposits, more than 5 m down, and in auto miners':'';
function craft(){const t=TECH[ORDER[S.t]];if(!t||!can(t[1])||!researchReady())return;pay(t[1]);const i=ORDER[S.t++];if(MACH.includes(i))give(i,1);tool(HOLDS_AS[hot[sel]]);play('bell');say(t[0]+(MACH.includes(i)?' in hotbar':' done'));save();ui()}
function make1(id){if(CARRIED.includes(id)&&S.items[id]>0)return;const c=PARTS[id]||TECH[id][1];if(!can(c))return;pay(c);give(id,1);beep(520);save();ui()}
$('tech').innerHTML='<div id="quick"></div><b id="tn"></b><div id="tb"><i></i></div><button id="cb"></button><small id="nx"></small>';$('cb').onclick=craft;
const guide=document.createElement('button');guide.textContent='Guide';$('act').appendChild(guide);
guide.onclick=()=>{const add=panel(null,'Flight and building guide');
guideText(add);add('Close',closeSmelt)};
cam.fov=opts.fov;
// ---- Sound. Everything is made in code while you play, so there are no sound files.
let audio=null,snd=null;
function soundOn(){
 if(snd)return snd;const a=audio=new (window.AudioContext||window.webkitAudioContext)(),G_=(v,to)=>{const g=a.createGain();g.gain.value=v;g.connect(to);return g};
 // A limiter at the end keeps big explosions from crackling.
 const lim=a.createDynamicsCompressor();lim.threshold.value=-14;lim.ratio.value=12;lim.attack.value=.003;lim.release.value=.25;lim.connect(a.destination);
 const master=G_(1,lim),fx=G_(1,master),loops=G_(1,master),music=G_(0,master);
 const noise=(sec,brown)=>{const b=a.createBuffer(1,a.sampleRate*sec|0,a.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;if(brown){l=(l+.02*w)/1.02;d[i]=l*3.4}else d[i]=w}
  const m=Math.min(d.length>>2,a.sampleRate*.2|0);for(let i=0;i<m;i++){const k=i/m;d[i]=d[i]*k+d[d.length-m+i]*(1-k)}return b};
 const white=noise(2.3),brown=noise(3.1,true);
 // Room for the music: a soft hall made from fading noise.
 let hall=null;if(FINE){const n=a.sampleRate*2.6|0,b=a.createBuffer(2,n,a.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);let l=0;for(let i=0;i<n;i++){l+=((Math.random()*2-1)-l)*.35;d[i]=l*Math.pow(1-i/n,2.8)}}hall=a.createConvolver();hall.buffer=b;hall.connect(G_(.55,music))}
 return snd={a,master,fx,loops,music,white,brown,hall,run:{},level:{},last:{},next:0,bar:0,phrase:0}
}
const wake=()=>{if(opts.sound||opts.music)try{soundOn();if(audio.state=='suspended'&&!document.hidden)audio.resume().catch(()=>{})}catch(e){}};
for(const k of ['pointerdown','keydown'])addEventListener(k,wake,{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(audio)document.hidden?audio.suspend().catch(()=>{}):audio.resume().catch(()=>{})});
// A short tone. f1 is where the pitch ends.
function tone(freq,dur,type,vol,f1=freq*.6,delay=0,to){
 if(!opts.sound)return;try{const s=soundOn(),t=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.006,dur*.2));g.gain.exponentialRampToValueAtTime(.0005,t+dur);o.connect(g).connect(to||s.fx);o.start(t);o.stop(t+dur+.02)}catch(e){}
}
const beep=(freq,dur=.07,type='triangle',vol=.05)=>tone(freq,dur,type,vol);
// A burst of filtered noise. The filter slides from f0 to f1.
function burst(dur,vol,f0,f1=f0,type='lowpass',q=.8,delay=0,attack=.003,brown=false,to){
 if(!opts.sound||vol<.002)return;try{const s=soundOn(),t=audio.currentTime+delay,o=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();o.buffer=brown?s.brown:s.white;o.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0005,t+dur);o.connect(f).connect(g).connect(to||s.fx);o.start(t,Math.random()*1.8);o.stop(t+dur+.02)}catch(e){}
}
const thud=(v=.2,f=110)=>{tone(f,.16,'sine',v,f*.45);burst(.09,v*.6,900,200)};
const SOUNDS={
 wood:()=>{thud(.16,170);burst(.05,.16,1500,600,'bandpass',2)},
 stone:()=>{burst(.07,.22,2600,1200,'bandpass',1.4);tone(rnd(900,1150),.06,'square',.018,700);thud(.1,130)},
 ore:()=>{burst(.06,.18,3400,1800,'bandpass',1.2);for(const [f,v] of [[1870,.045],[2790,.028],[4210,.014]])tone(f*rnd(.97,1.03),.32,'sine',v,f*.98);thud(.08,140)},
 dig:()=>{burst(.16,.2,700,260,'lowpass',.7,0,.01);burst(.12,.07,2400,900,'bandpass',.8,.03)},
 fell:()=>{burst(.5,.16,1200,300,'bandpass',3,0,.05);for(let i=0;i<5;i++)burst(.03,.13,rnd(1200,2600),700,'bandpass',4,i*.06+rnd(0,.03));thud(.05,90);burst(.6,.13,500,90,'lowpass',.7,.55)},
 place:()=>{thud(.15,150);tone(320,.05,'square',.012,250)},
 remove:()=>{burst(.05,.12,1800,900,'bandpass',2);tone(260,.09,'triangle',.05,390)},
 click:()=>tone(1100,.03,'sine',.018,900),
 clank:()=>{thud(.3,85);for(const [f,v] of [[410,.07],[655,.05],[1130,.03]])tone(f,.5,'triangle',v,f*.985);burst(.12,.2,3000,500)},
 dock:()=>{thud(.22,95);for(const [f,d] of [[520,0],[392,.1]])tone(f,.35,'triangle',.05,f*.99,d);burst(.35,.07,4200,2500,'highpass',.7,.12,.05)},
 stage:()=>{burst(.3,.4,2400,160);thud(.35,70);for(const f of [310,498])tone(f,.4,'triangle',.05,f*.97);burst(.8,.1,5200,1400,'highpass',.6,.05)},
 ignite:()=>{burst(.9,.4,300,1400,'lowpass',.7,0,.25,true);thud(.25,60);burst(.35,.16,2600,700,'bandpass',.8,.05)},
 chute:()=>{burst(.5,.26,500,1900,'bandpass',.8,0,.22);thud(.2,80);burst(.25,.2,1500,300,'lowpass',.7,.45)},
 land:()=>{thud(.32,65);burst(.4,.16,900,120,'lowpass',.7,0,.01,true);tone(180,.3,'triangle',.05,150)},
 splash:()=>{burst(.9,.32,1800,320,'bandpass',.5,0,.03);burst(1.3,.1,3800,1400,'highpass',.5,.12,.1)},
 warn:()=>{tone(880,.11,'square',.025,880);tone(660,.13,'square',.025,660,.14)},
 bell:()=>{for(const [f,d] of [[660,0],[880,.09],[1320,.18]])tone(f,.5,'sine',.045,f,d)}
};
let playedAt={};function play(n,gap=.05){const t=performance.now()/1000;if(!opts.sound||t-(playedAt[n]||0)<gap)return;playedAt[n]=t;SOUNDS[n]()}
// Explosions in layers: a sharp crack, a rolling body, a deep boom, falling bits and an echo off the hills. Far ones arrive late and dull.
function boomSound(size,far,air){
 if(!opts.sound)return;const near=Math.min(1,55/(far+30)),v=(air?1:.42)*near*Math.min(1.25,.55+size*.2);if(v<.012)return;
 const d=air?Math.min(5,far/340):0,open=air?Math.max(260,9000*Math.exp(-far/260)):230,big=Math.min(2.2,.8+size*.35);
 if(open>1500)burst(.09,v*.85,open,1200,'lowpass',.5,d,.001);
 burst(.55*big,v*.95,Math.min(open,1700),90,'lowpass',.9,d,.004);burst(1.5*big,v*.9,Math.min(open,420),45,'lowpass',.7,d+.02,.02,true);
 tone(92,.75*big,'sine',v*.75,24,d);tone(58,1.15*big,'triangle',v*.4,21,d+.03);
 if(!air)return;for(let i=0;i<5;i++)burst(rnd(.12,.3),v*rnd(.1,.3),rnd(500,1100),110,'lowpass',1,d+.12+rnd(0,.5)*big,.01,true);
 if(far<140)for(let i=0;i<9;i++){const w=d+rnd(.5,2.1);burst(.03,v*.09,rnd(1800,5200),1500,'bandpass',5,w);if(i%3==0)tone(rnd(900,2600),.16,'triangle',v*.03,rnd(700,1500),w)}
 burst(2.1*big,v*.2,380,60,'lowpass',.7,d+.55,.35,true)
}
// Sounds that go on: each has its own filter and volume, and fades in and out by itself.
function loop(name,vol,freq,make){
 if(!snd)return;const s=snd;let l=s.run[name];if(!l){if(vol<.002)return;const g=audio.createGain();g.gain.value=0;g.connect(s.loops);l=s.run[name]={g,...make(g)}}
 const t=audio.currentTime;if(Math.abs((s.level[name]||0)-vol)>.0015||vol==0&&s.level[name]){l.g.gain.setTargetAtTime(vol,t,.09);s.level[name]=vol}
 if(vol>0&&l.f&&freq&&Math.abs((l.at||0)-freq)>freq*.01){l.f.setTargetAtTime(freq,t,.08);l.at=freq}
}
const hissLoop=(type,q,brown)=>g=>{const o=audio.createBufferSource(),f=audio.createBiquadFilter();o.buffer=brown?snd.brown:snd.white;o.loop=true;f.type=type;f.Q.value=q;o.connect(f).connect(g);o.start(0,Math.random()*1.5);return {f:f.frequency}};
const buzzLoop=(type,cut)=>g=>{const o=audio.createOscillator(),o2=audio.createOscillator(),f=audio.createBiquadFilter(),h=audio.createGain();o.type=type;o2.type='square';h.gain.value=.35;f.type='lowpass';f.frequency.value=cut;o.connect(f);o2.connect(h).connect(f);f.connect(g);const c=audio.createConstantSource();c.offset.value=100;o.frequency.value=0;o2.frequency.value=0;c.connect(o.frequency);const half=audio.createGain();half.gain.value=.502;c.connect(half).connect(o2.frequency);c.start();o.start();o2.start();return {f:c.offset}};
let stepD=0,stepX=0,stepZ=0,soundN=0;
function soundTick(){
 if(!snd||document.hidden)return;const s=snd,w=s.last,t=audio.currentTime,quiet=paused&&!Net_on();
 s.master.gain.setTargetAtTime(opts.vol*opts.vol,t,.1);s.loops.gain.setTargetAtTime(opts.sound&&!quiet?1:0,t,.12);s.music.gain.setTargetAtTime(opts.music?opts.musicVol*opts.musicVol*(quiet?.35:1):0,t,.4);soundN++;
 const f=fly||null,b=f?nearBody(f):null,rho=f?airDensity(b,f.p.distanceTo(b.p)-b.r):moon?WORLDS[here].air||0:1,inside=!!f&&!outside(),v=f?f.v.distanceTo(b.v):0,rest=f&&f.phase!='Flight';
 const thrust=f&&f.kind!='eva'&&f.kind!='debris'?(f.unguided?f.lit&&f.fuel>0?1:0:f.engineThrottle*(f.fuel>0||f.phase=='Pad'?1:0)):0,through=Math.max(inside?.34:.05,Math.min(1,rho*3));
 // Engines: a roar with the air around it, only a dull hum through the hull in space.
 const size=f?Math.min(1.5,.6+(f.size||3)*.06):1,cut=(inside?260:650)*(.35+.65*Math.min(1,rho*2))+thrust*(inside?250:950)*Math.min(1,.25+rho);
 loop('roar',thrust>.01?(.12+.5*thrust)*through*size:0,cut,hissLoop('lowpass',.6,true));loop('crackle',thrust>.01?thrust*.13*Math.min(1,rho*2)*(inside?.35:1):0,1500+thrust*900,hissLoop('bandpass',.5));
 // Air rushing past: louder and higher with speed, a deep roar when the hull glows.
 const push=f&&!rest?Math.min(1,Math.sqrt(rho)*v/115):air&&!air.boat?Math.min(1,Math.abs(air.speed)/75):!f&&!air&&!swimming&&!moon?Math.min(1,Math.abs(jet?jetV:vy)/42):0;
 loop('rush',push>.03?push*push*.42*(inside?.55:1):0,220+push*1500+Math.sin(time*1.7)*60*push,hissLoop('bandpass',.7));loop('whistle',push>.35?(push-.35)*.05:0,900+push*1500+Math.sin(time*.9)*120,hissLoop('bandpass',9));
 loop('plasma',f&&f.flux>.05?Math.min(.5,f.flux*.5):0,170+(f?Math.min(1,f.flux)*260:0),hissLoop('lowpass',1.1,true));
 // On foot: a breeze that comes and goes, stronger up high, waves by the water, crickets at night.
 const walking=!f&&!air,high=walking?Math.max(0,Math.min(1,(py-1.7)/45)):0,gust=.55+.45*Math.sin(time*.21)*Math.sin(time*.083+1),outdoor=!moon&&!swimming&&(walking||air);
 loop('breeze',outdoor?(.028+.05*high)*gust:0,330+gust*280+high*200,hissLoop('bandpass',.6));
 if(soundN%12==1){let n=0;if(walking&&!moon)for(let i=0;i<8;i++){const a=i*.785,x=pos.x+Math.cos(a)*14,z=pos.z+Math.sin(a)*14;if(Math.abs(x)<158&&Math.abs(z)<158&&H(x,z)<seaAt(x,z)-.1)n++}s.shore=n/8;s.woods=walking&&!moon?Math.min(1,nodes.filter(n=>n.visible&&n.userData.type=='wood'&&Math.hypot(n.position.x-pos.x,n.position.z-pos.z)<32).length/7):0}
 loop('rain',wx.rain>.02&&!mapOpen?wx.rain*(inside||wx.roof?.05:.085):0,(inside||wx.roof?700:2300)*(['snow','ash','sand'].includes(wx.kind)?.22+.06*Math.sin(time*.9):1),hissLoop('bandpass',.35));loop('rainlow',wx.rain>.3&&!mapOpen?wx.rain*.05:0,420,hissLoop('lowpass',.5,true));
 const wave=.35+.65*Math.pow(.5+.5*Math.sin(time*.9),2);loop('waves',outdoor&&s.shore?Math.min(1,s.shore*1.6)*.075*wave:0,420+wave*520,hissLoop('lowpass',.5));
 loop('rapids',!mapOpen&&riverNear>0?riverNear*riverNear*.13:0,750,hissLoop('lowpass',.4));
 loop('under',cam.position.y<seaAt(cam.position.x,cam.position.z)&&walking?.2:0,190,hissLoop('lowpass',2,true));
 const day=updateSky.day;if(outdoor&&walking&&opts.sound&&!quiet){
  if(day>.45&&s.woods>.1&&Math.random()<.012*s.woods+.002){const n=2+Math.random()*4|0,p=rnd(2300,4100),g=rnd(.006,.016);for(let i=0;i<n;i++)tone(p*rnd(.92,1.1),rnd(.06,.13),'sine',g,p*rnd(.8,1.3),i*rnd(.1,.17))}
  if(day<.2&&s.shore<.9&&Math.random()<.03){const p=rnd(4100,4700);for(let i=0;i<4;i++)tone(p,.028,'sine',.006,p*.99,i*.05)}
 }
 // Machines you drive or carry.
 loop('motor',air?(air.boat?Math.min(1,Math.abs(air.speed)/9)*.05:(.02+air.throttle*.07)):0,air?air.boat?70+Math.abs(air.speed)*9:46+air.throttle*62+Math.abs(air.speed)*.2:0,buzzLoop('sawtooth',air&&air.boat?700:520));
 loop('jet',jet&&walking?.055+(keys.Space||keys.ShiftLeft?.06:0):0,900+(keys.Space||keys.ShiftLeft?700:0),hissLoop('bandpass',.5));
 const puffing=f&&!rest&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown',...(f.kind=='eva'?['KeyW','KeyA','KeyS','KeyD','ShiftLeft','Space','KeyC']:[])].some(k=>keys[k]);loop('gas',puffing&&!uiModalOpen()?.05:0,3200,hissLoop('highpass',.5));
 loop('drill',walking&&heldKind=='drill'&&swing>0?.06:0,heldBit&&swing>0?120+Math.sin(time*40)*14:90,buzzLoop('sawtooth',1500));
 const breath=Math.sin(time*1.55);loop('breath',(f&&f.kind=='eva'&&rho<.1||walking&&moon)?Math.max(0,breath)*.03+Math.max(0,-breath)*.018:0,breath>0?1150:720,hissLoop('bandpass',1.4));
 if(quiet)return;
 // Footsteps follow the distance walked, and sound like what is underfoot.
 if(walking&&!jet&&!swimming){const d=Math.hypot(pos.x-stepX,pos.z-stepZ);if(d<3)stepD+=d;const h=den?den.floor:H(pos.x,pos.z),onGround=Math.abs(py-1.7-h)<.12;if(stepD>(keys.ShiftLeft?2.5:1.9)&&vy==0){stepD=0;const wet=h<seaAt(pos.x,pos.z)-.02,q=keys.ShiftLeft?1.35:1;
   if(wet)burst(.2,.1*q,1300,500,'bandpass',.7,0,.02);else if(!onGround){thud(.05*q,190);burst(.04,.06*q,2100,1100,'bandpass',2)}else if(moon)burst(.12,.035*q,360,150,'lowpass',.8);else{const sand=h-sag(pos.x,pos.z)<-.8;burst(sand?.13:.09,(sand?.05:.042)*q,sand?1000:1900,sand?500:800,'bandpass',.8,0,.012);tone(95,.06,'sine',.045*q,60)}}}
 stepX=pos.x;stepZ=pos.z;if(walking&&w.vy<-6&&vy==0&&!swimming&&!jet)thud(Math.min(.3,-w.vy*.018),80);if(swimming!==w.swim&&w.swim!=null&&swimming)play('splash',.6);
 // Things that changed since last time.
 const id=f&&f.id;if(f&&id===w.id){
  if(f.phase=='Flight'&&w.phase=='Pad')play('ignite',1);if(thrust>.02&&!(w.thrust>.02)&&f.phase=='Flight')play('ignite',.8);
  if(f.chute=='open'&&w.chute!='open')play('chute',1);if(f.phase=='Landed'&&w.phase=='Flight')f.floating?play('splash',1):play('land',1);
  if(!!f.dock!==w.dock)f.dock?play('dock',.5):play('clank',.5);if((f.heat||0)>75&&soundN%14==0)play('warn',.7);if(f.fuel<=0&&w.fuel>0&&f.kind!='eva')play('warn',2)
 }
 const n=S.placed.length;if(n>w.n&&n-w.n<4)play('place');else if(n<w.n&&w.n-n<4)play('remove');
 Object.assign(w,{id,phase:f&&f.phase,chute:f&&f.chute,dock:!!(f&&f.dock),fuel:f?f.fuel:0,thrust,n,vy,swim:swimming});
 musicTick(f,rho,thrust)
}
// ---- Music: slow chords and a few plucked notes, chosen as it goes, so it never repeats exactly. It rests now and then.
const MOODS={
 day:{root:50,beat:1.05,chords:[[0,7,12,16],[9,16,21,24],[5,12,17,21],[7,14,19,23],[4,11,16,19],[5,12,16,21]],scale:[0,2,4,7,9],pluck:.5,pad:.055,cut:900},
 night:{root:45,beat:1.4,chords:[[0,7,12,15],[8,15,20,24],[3,10,15,19],[10,14,17,22]],scale:[0,3,5,7,10],pluck:.32,pad:.06,cut:620},
 climb:{root:43,beat:.42,chords:[[0,7,12,19],[0,7,15,19],[8,12,15,20],[10,14,17,22]],scale:[0,3,7,10,12],pluck:.62,pad:.055,cut:1000,bass:true}
},hz=n=>440*Math.pow(2,(n-69)/12);
function note(n,t,len,vol,type,cut,attack){
 const s=snd,o=audio.createOscillator(),f=audio.createBiquadFilter(),g=audio.createGain();o.type=type;o.frequency.value=hz(n);o.detune.value=rnd(-6,6);f.type='lowpass';f.frequency.value=cut;
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+attack);attack>.3?g.gain.setTargetAtTime(.0001,t+len*.62,len*.17):g.gain.exponentialRampToValueAtTime(.0003,t+len);
 o.connect(f).connect(g);g.connect(s.bus||s.music);o.start(t);o.stop(t+len*(attack>.3?1.5:1)+.05)
}
// Space has music of its own: no beat, long chords that swell and fade, a deep hum, and a few bells that echo. Three pieces take turns there, and one belongs to other worlds.
const DRIFT=[
 {root:38,len:15,chords:[[0,7,14,16],[-3,4,12,16],[-7,5,9,16],[-5,2,11,14]],tune:[16,14,11,7],bell:.02},
 {root:41,len:17,chords:[[0,7,11,18],[2,9,14,18],[-3,4,11,19],[0,7,14,18]],tune:[18,23,19,14,11],bell:.017},
 {root:36,len:19,chords:[[0,12,19,22],[-2,10,17,21],[-4,8,15,19],[-5,7,14,17]],tune:[19,15,14,12],bell:.015},
 {root:37,len:18,chords:[[0,7,13,15],[-4,8,12,15],[1,8,13,17],[-2,5,10,13]],tune:[15,13,8,12],bell:.013}];
// Every kind of music has its own way out, so one can fade while the next comes in.
function newBus(space){
 const s=snd,t=audio.currentTime,old=s.bus,g=audio.createGain();
 if(old){old.gain.cancelScheduledValues(t);old.gain.setTargetAtTime(0,t,1.3);setTimeout(()=>old.disconnect(),9000)}
 g.gain.setValueAtTime(old?0:1,t);if(old)g.gain.setTargetAtTime(1,t+.6,1.2);g.connect(s.music);if(s.hall)g.connect(s.hall);
 if(space){const d=audio.createDelay(2),b=audio.createGain(),c=audio.createBiquadFilter();d.delayTime.value=.83;b.gain.value=.5;c.type='lowpass';c.frequency.value=1500;g.connect(d);d.connect(c).connect(b);b.connect(d);const out=audio.createGain();out.gain.value=.4;c.connect(out).connect(s.music);const end=g.disconnect.bind(g);g.disconnect=()=>{end();d.disconnect();b.disconnect();out.disconnect()}}
 s.bus=g;s.drift=space
}
function driftBar(name){
 const s=snd,at=s.next;if(s.piece==null||s.phrase>10){if(s.phrase>10){s.phrase=0;s.next+=rnd(6,14);s.piece=name=='moon'?3:((s.piece??2)+1)%3;return}s.piece=name=='moon'?3:Math.random()*3|0}
 const m=DRIFT[s.piece],c=m.chords[s.phrase++%m.chords.length],len=m.len,first=s.phrase==1;s.bar++;
 note(m.root-12+c[0],at,len*1.25,.075,'sine',260,first?1.5:len*.3);
 for(const [i,n] of c.entries())for(const w of FINE?['triangle','sine']:['triangle'])note(m.root+12+n,at+i*rnd(.3,.9),len*1.2,(w=='sine'?.026:.03)*(i?.8:1),w,520+i*160,first?2+i*.5:len*.38);
 // The tune: a few notes of it at a time, high up and far apart, with a shimmer above each.
 const k=2+Math.random()*(m.tune.length-1)|0;let when=at+rnd(2,4);for(let i=0;i<k;i++){const n=m.root+24+m.tune[(s.bar+i)%m.tune.length];note(n,when,rnd(4,6),m.bell,'sine',3200,.02);note(n+19,when,2.2,m.bell*.22,'sine',5200,.01);when+=rnd(1.3,2.6)}
 s.next=at+len*.86
}
function musicTick(f,rho,thrust){
 const s=snd,t=audio.currentTime;if(!opts.music)return;
 const earth=updateSky.day>.3?'day':'night',name=f?nearBody(f).name!='Earth'?'moon':thrust>.25&&f.phase=='Flight'&&rho>.001?'climb':rho>.002||f.phase=='Pad'?earth:'space':moon?'moon':S.aboard?'space':earth,m=MOODS[name],bars=8,space=name=='space'||name=='moon';
 // A change between the ground and space does not wait for the chord to end, but a short hop back and forth is ignored.
 if(!s.bus)newBus(space);if(space!=s.drift){s.since=s.since||t;if(t-s.since<.7)return;newBus(space);s.next=t+.3;s.piece=null;s.phrase=0}s.since=0;
 if(t<s.next-.6)return;if(s.next<t)s.next=t+.05;
 if(space){if(s.mood!==name){if(s.mood=='moon'||name=='moon'){s.piece=null;s.phrase=0}s.mood=name}return driftBar(name)}
 if(s.mood!==name){s.mood=name;s.phrase=0}if(++s.phrase>24&&name!='climb'){s.phrase=0;s.next=t+rnd(25,55);return}
 const c=m.chords[Math.random()<.6?s.bar%m.chords.length:Math.random()*m.chords.length|0],len=m.beat*bars,at=s.next;s.bar++;
 for(const [i,n] of c.entries()){note(m.root+n,at+i*.05,len*1.12,m.pad*(i?.62:1),i%2?'triangle':'sawtooth',i%2?m.cut*1.5:m.cut*.7,Math.min(2.2,len*.25))}
 note(m.root-12+c[0],at,len,.07,'sine',300,.4);
 let last=c[2]+12;for(let k=0;k<bars*2;k++){if(m.bass&&k%2==0)note(m.root-12+c[0]+(k%8==6?7:0),at+k*m.beat/2,m.beat*.9,.055,'triangle',420,.01);
  if(Math.random()<m.pluck*(k%4?.6:1)){const oct=12*(1+(Math.random()*2|0)),p=m.scale[Math.random()*m.scale.length|0]+oct;last=Math.abs(p-last)>9?last+(p>last?m.scale[1]:-m.scale[1]):p;note(m.root+p,at+k*m.beat/2+rnd(0,.03),rnd(1.4,2.6),rnd(.018,.04),FINE?'triangle':'sine',2400,.008)}}
 s.next=at+len
}
const Net_on=()=>typeof Net!='undefined'&&Net.on;
setInterval(()=>{try{soundTick()}catch(e){if(!soundTick.told){soundTick.told=1;console.warn('sound:',e)}}},60);
function openSettings(){
 if((fly||air)&&!paused)return;const add=panel(null,'Settings');
 settingsMain(add,$('smelt'),{again:openSettings,graphics:openGraphics,sound:wake,fov(){cam.fov=opts.fov;cam.updateProjectionMatrix()},touch:()=>useTouch(COARSE),third(){for(const v of vehicles){v.camIndex=0;restat(v)}if(fly)aimView(fly)}});
 add('Probes need a signal · '+['no','yes','yes, only to your own stations'][commMode()],()=>{S.comm=(commMode()+1)%3;net=null;save();openSettings()});
 if(!paused&&!Net.on)add('Return to before the last launch',revertLaunch);
 add('Close',closeSmelt)
}
const openGraphics=()=>settingsGraphics(panel(null,'Graphics'),{again:openGraphics,back:openSettings,apply:applyGfx,fine:FINE,puffy:puffyOK});
// Uses the chosen level at once. Only surface detail has to wait for the next start.
function applyGfx(){
 const leaves=G.leaf;pickGfx();if(leaves!=G.leaf){for(const n of nodeKeys.values()){sc.remove(n);const i=nodes.indexOf(n);if(i>=0)nodes.splice(i,1)}nodeKeys.clear();syncWoods()}maxPixelRatio=renderRatio=Math.min(devicePixelRatio,G.res);R.setPixelRatio(renderRatio);qualityTick=slowTicks=0;
 sun.castShadow=G.shadows>0;const s=[1024,1024,2048,4096][G.shadows],sh=sun.shadow;if((sh.mapSize.x!=s||!G.shadows)&&sh.map){sh.map.dispose();sh.map=null}sh.mapSize.setScalar(s);R.shadowMap.needsUpdate=true;
 lampT=1;nearLamps(0);airSteps();updateGrass(true);for(const w of Object.values(terrainWorlds)){w.forests=[];w.roots.forEach(function drop(t){if(t.trees){freeTrees(w,t)}t.children.forEach(drop)})}
}
const lookEl=document.createElement('div');lookEl.id='look';document.body.appendChild(lookEl);
function lookHint(){
 let text='';
 const near=!fly&&!air&&!wreckCam&&!jet&&!uiModalOpen()&&!deconstruct&&ladderAt(pos.x,py-1.7,pos.z);
 if(near)text=touchMode()=='walk'&&document.body.classList.contains('touch')?'Ladder · Jump to climb, Crouch to go down':'Ladder · Space up, C down';
 else if(!fly&&!air&&!wreckCam&&!uiModalOpen()&&hot[sel]=='tool'&&!deconstruct){
  ray.setFromCamera(center,cam);const o1=ray.intersectObjects(objs,true)[0];
  if(o1){let o=o1.object;while(o.parent!=sc)o=o.parent;const id=o.userData.id;
   text=NAME(id)+harmText(o)+(o.userData.e[12]?.fuel!=null?' · '+o.userData.e[12].fuel.toFixed(1)+' / '+tankSpec[id].cap:o.userData.e[12]?.pw!=null?' · '+Math.round(o.userData.e[12].pw)+'% charged':'')+(onGrid(id)?' · '+powerNote(o):'')+(SHIP.includes(id)?' · F to launch':smelter(id)||powerUse(id)||['8','chest','tracking station','boat dock'].includes(id)?' · E to use':'')}
  else{const h=ray.intersectObjects(nodes.filter(n=>n.visible),true)[0];
   if(h){const d=h.object.parent.userData;text=({wood:'Tree',stone:'Rock',iron:'Iron deposit',copper:'Copper deposit',helium:'Helium',gold:'Gold deposit',platinum:'Platinum deposit'}[d.type]||d.type)+(['iron','copper','gold','platinum'].includes(d.type)&&!has(2)?' · needs a pickaxe':(d.type!='wood'&&d.type!='stone'?' · '+d.hp+' left':'')+' · hold E to gather')}}
 }
 else if(!fly&&!air&&!wreckCam&&!uiModalOpen()&&hot[sel]=='pipe'&&!deconstruct)text=pipeHint();
 if(lookEl.textContent!==text)lookEl.textContent=text
}
const quickBtns=[];
for(const [label,fn] of [['Launch (F)',()=>launchPanel()],['Pause (Esc)',()=>pauseGame()],['Missions (N)',()=>openJobs()],['Jetpack (J)',toggleJet]]){
 const b=document.createElement('button');setLabel(b,label);b.onclick=()=>{b.blur();fn()};b._ready=fn==toggleJet?()=>S.items.jetpack>0:label[0]=='M'?()=>!SB:null;quickBtns.push(b);$('quick').appendChild(b)
}
const recipes=()=>[...Object.keys(PARTS).filter(unlocked),...[1,3,4,5,6,8,10,13,15,16,17].filter(has).map(String)];
function releaseMouse(){
 wantUnlock=performance.now();
 drag=null;Object.keys(keys).forEach(k=>keys[k]=0);
 if(document.pointerLockElement)document.exitPointerLock()
}
function uiModalOpen(){return paused||Net.chatOpen||renaming()||open||mapOpen||$('smelt').style.display=='block'||!!$('menu')}
function toggle(){
 open=!open;if(open)releaseMouse();
 $('bag').style.display=open?'block':'none';bag()
}
const CRAFT_TABS=[
 ['Mods',id=>Object.hasOwn(MOD_PARTS,id)],
 ['Building',id=>['wall','block','lamp','chest','access ladder'].includes(id)],
 ['Runway',id=>RUNWAY.includes(id)],
 ['Machines',id=>!isNaN(id)||['tracking station','pipe','water pump','electrolyzer','workshop','shock tower','repair post',...CARRIED].includes(id)],
 ['Sounding',id=>id in SOUND_TIER],
 ['Planes',id=>PLANE_PARTS.includes(id)||['wing panel','propeller'].includes(id)],
 ['Boats',id=>id=='boat dock'||BOAT_PARTS.includes(id)],
 ['Side parts',id=>RADIAL.includes(id)],
 ['Starship',id=>STARSHIP.includes(id)],
 ['Probes',id=>id in SMALL],
 ['Engines',id=>!!engineSpec[id]||!!SOLIDS[id]],
 ['Fuel tanks',id=>!!tankSpec[id]],
 ['Control',id=>['space capsule','cockpit','pilot seat','control lever','antenna','guidance core','probe core',...BIG_CORES,'screen','reaction wheel','oxygen pump','camera','science sensor','service arm'].includes(id)],
 ['Power',id=>['power pole','base battery','battery','reserve battery','solar panel','radiator','junction','light','ceiling light'].includes(id)],
 ['Return',id=>['landing leg','parachute','heat shield','decoupler','wide heat shield','wide decoupler'].includes(id)],
 ['Station',id=>['station core','hab module','solar array','cargo module','tracking module','docking collar'].includes(id)],
 ['Structure',()=>true]];
const craftTabOf=id=>CRAFT_TABS.find(t=>t[1](id))[0];
let craftTab='Building';
if(modsOn.length||modNotes.length)setTimeout(()=>say((modsOn.length?'Mods: '+modsOn.join(', '):'')+(modNotes.length?(modsOn.length?'. ':'')+modNotes[0]:'')),2500);
function craftTabs(all=recipes()){const on=new Set(all.map(craftTabOf));return CRAFT_TABS.map(t=>t[0]).filter(n=>on.has(n))}
function setCraftTab(n){craftTab=n;bag()}
// Small pictures of every item, drawn once from the real models. The extra drawing surface goes away when nothing is left to draw.
const icons=new Map(),iconWait=new Set();let iconGl=null,iconIdle=0;
const iconTag=id=>CARRIED.includes(id)?'':`<img class="ic" alt="" data-i="${id}"${icons.has(id)?' src="'+icons.get(id)+'"':(iconWait.add(id),'')}>`;
function drawIcons(dt){
 if(!iconWait.size){if(iconGl&&(iconIdle+=dt)>8){iconGl.r.dispose();iconGl.r.forceContextLoss();iconGl=null}return}iconIdle=0;
 const id=iconWait.values().next().value;iconWait.delete(id);if(icons.has(id))return;let url='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
 try{
  if(!iconGl){const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(80,80);r.outputEncoding=T.sRGBEncoding;const c=new T.PerspectiveCamera(30,1,.05,200),l=new T.Scene(),d=new T.DirectionalLight(0xfff2dd,1.7);d.position.set(4,7,6);l.add(new T.HemisphereLight(0xe6f1ff,0x55606e,1.05),d);iconGl={r,c,l}}
  const {r,c,l}=iconGl,g=make(id),b=new T.Box3();g.traverse(o=>{if(o.isLight||o.name=='smoke'||o.material?.opacity<.6)o.visible=false});l.add(g);g.updateMatrixWorld(true);g.traverseVisible(o=>{if(o.isMesh)b.expandByObject(o)});
  const k=b.getBoundingSphere(new T.Sphere());c.position.copy(k.center).add(new V(.62,.42,.9).normalize().multiplyScalar(Math.max(.05,k.radius)*3.7));c.lookAt(k.center);c.updateMatrixWorld();r.render(l,c);l.remove(g);url=r.domElement.toDataURL('image/png')
 }catch(e){}
 icons.set(id,url);for(const e of document.querySelectorAll('img.ic'))if(e.dataset.i==id)e.src=url
}
// Pinned materials stay on screen and the others hide. With nothing pinned, everything you have is shown.
const PIN='<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M5 1h6v1.6l-1 .6v3.6l2.4 2.1v1.3H8.7V15L8 16l-.7-1v-4.8H3.6V8.9L6 6.8V3.2l-1-.6z" fill="currentColor"/></svg>',pins=()=>Array.isArray(S.pins)?S.pins.filter(k=>k in S.inv):[];
function togglePin(k){const P=pins(),i=P.indexOf(k);if(i>=0)P.splice(i,1);else P.push(k);S.pins=P;if(i<0&&P.length==1)say('Only pinned materials stay on screen. Unpin them all to see everything');else if(!P.length)say('Nothing is pinned, so everything you have is shown');save();bag();ui()}
function bag(){if(!open)return;const all=recipes(),tabs=craftTabs(all);if(!tabs.includes(craftTab))craftTab=tabs[0];const L=all.filter(id=>craftTabOf(id)==craftTab),key=craftTab+tabs.join()+L.join();
if($('bag').dataset.k!=key){$('bag').dataset.k=key;if(!$('rec')){$('bag').innerHTML='<button id="bagX" aria-label="Close the bag">✕</button><b>Inventory</b><div id="res"></div><b>Craft</b> <small style="display:inline">Shift-click makes 5</small><div id="tabs" role="tablist"></div><div id="rec"></div>';$('bagX').onclick=()=>{if(open)toggle()}}
 $('tabs').innerHTML='';for(const n of tabs){const b=document.createElement('button');b.textContent=n;b.className=n==craftTab?'on':'';b.setAttribute('role','tab');b.setAttribute('aria-selected',n==craftTab);b.onclick=()=>setCraftTab(n);$('tabs').appendChild(b)}$('tabs').querySelector('.on')?.scrollIntoView({block:'nearest',inline:'nearest'});
 $('rec').innerHTML='';L.forEach(id=>{const b=document.createElement('button');b.onclick=e=>{const n=e.shiftKey||keys.ShiftLeft||keys.ShiftRight?5:1;for(let i=0;i<n;i++)make1(id)};$('rec').appendChild(b)})}
const P_=pins(),resHTML=Object.entries(S.inv).map(([k,v])=>`<span class="mat" style="border-left:4px solid ${TINT[k]||'#5b7a99'}">${LABEL(k)}<b>${SB?'∞':Math.floor(v)}</b><button class="pin" data-k="${k}" aria-label="Keep ${LABEL(k)} on screen" title="Keep on screen" aria-pressed="${P_.includes(k)}">${PIN}</button></span>`).join('')+Object.entries(S.items).filter(e=>e[1]).map(([k,v])=>`<span>${NAME(k)}<b>${v}</b></span>`).join('');
// While a finger or the mouse is down the tiles stay as they are, or a press would be lost when an amount changes.
const R_=$('res');if(!R_.onpointerdown){R_.onpointerdown=()=>{R_._down=true;const up=()=>setTimeout(()=>R_._down=false,30);addEventListener('pointerup',up,{once:true});addEventListener('pointercancel',up,{once:true})}}
if(!R_._down&&R_._rendered!==resHTML){
 $('res').innerHTML=resHTML;$('res')._rendered=resHTML;
 [...$('res').children].slice(0,Object.keys(S.inv).length).forEach((el,n)=>{el.title='Click to drop 10';el.onclick=()=>drop('inv',Object.keys(S.inv)[n],10);const b=el.querySelector('.pin');b.onclick=e=>{e.stopPropagation();$('res')._down=false;togglePin(b.dataset.k)}})
}
L.forEach((id,n)=>{const c=PARTS[id]||TECH[id][1],b=$('rec').children[n];const label=iconTag(id)+`<span>${NAME(id)}<small>${need(c)}</small></span>`;if(b._label!==label){b.innerHTML=label;b._label=label}b.disabled=!can(c)||(CARRIED.includes(id)&&S.items[id]>0)})}
function pick(n){sel=(n+hot.length)%hot.length;rot=0;tilt=0;if(ghost){sc.remove(ghost);ghost=null}
const id=hot[sel];if(id!='tool'&&id!='pipe'&&!CARRIED.includes(id)){ghost=make(id);ghost.traverse(o=>{if(o.isLight)o.visible=false;if(o.isMesh){o.material=new T.MeshBasicMaterial({color:0x66ff99,transparent:true,opacity:.4,depthWrite:false})}});sc.add(ghost)}hand.visible=id=='tool'||CARRIED.includes(id);if(hand.visible)tool(HOLDS_AS[id]);hsig='';bar()}
function bar(){const cur=hot[sel];hot=['tool',...Object.keys(S.items).filter(k=>S.items[k]>0)];let n=hot.indexOf(cur);if(n<0){n=0;if(cur&&cur!='tool')return pick(0)}sel=n;showPaint(SHIP.includes(hot[sel]));if(barReady)turnUI();
const key=hot.map(k=>k+':'+S.items[k]).join()+sel;if(key==hsig)return;hsig=key;$('bar').innerHTML='';
hot.forEach((k,i)=>{const b=document.createElement('button');b.className=i==sel?'on':'';b.title=k=='tool'?'Tool':NAME(k);b.innerHTML=`<small>${i+1}</small>`+(k=='tool'?'<span>Tool</span>':iconTag(k)+`<em>${S.items[k]}</em><span>${NAME(k)}</span>`);b.onclick=()=>pick(i);$('bar').appendChild(b)})}
const TINT={wood:'#a9743f',stone:'#9b9ca3',hematite:'#3f7ff0',malachite:'#c8473a',iron:'#cfd6de',copper:'#e08a4a',fuel:'#ffb347',helium:'#7fe4ff',hydrogen:'#b7a6ff',methalox:'#8f7bff',xenon:'#6f8cff',science:'#7fe08f',goldore:'#c9942a',platinumore:'#b9c9d2',gold:'#ffcf3f',platinum:'#e8f3f8',water:'#3aa0e8',hydrolox:'#a8d8ff',steel:'#8fa6bd',circuit:'#3fbf7a',pump:'#d8a15a'};
function ui(){const chips=healthChip()+Object.entries(S.inv).filter((P=>P.length?([k])=>P.includes(k):([k,v])=>v>0||k=='wood'||k=='stone')(pins())).map(([k,v])=>`<span${S.pins?.length?' class="pinned"':''}><i style="background:${TINT[k]||'#8aa'}"></i>${LABEL(k)} <b>${SB?'∞':Math.floor(v)}</b></span>`).join(' ')+powerChip();if($('inv')._h!==chips)$('inv').innerHTML=$('inv')._h=chips;
const t=TECH[ORDER[S.t]];$('tn').textContent=`Tech ${S.t}/${TECH.length}`;$('tb').firstChild.style.width=S.t/TECH.length*100+'%';$('cb').style.display=t?'':'none';
if(t){
 const label=`Research ${t[0]} (B)<small>${need(t[1])}</small><small>${t[2]}</small>`+(researchReady()?'':'<small style="color:#ffd783">'+researchBlock()+'</small>')+(!SB&&researchHint(t[1])?'<small style="color:#ffd783">'+researchHint(t[1])+'</small>':'');
 if($('cb')._label!==label){$('cb').innerHTML=label;$('cb')._label=label}
 $('cb').disabled=!can(t[1])||!researchReady();$('cb').className=$('cb').disabled?'':'ready'
}
$('nx').textContent=TECH[ORDER[S.t+1]]?'Then: '+TECH[ORDER[S.t+1]][0]:'';
$('goal').textContent=msgT>0?touchText(msg):swimming?'Swimming · look down and hold W to dive · Space up · Shift faster':jet?'Jetpack · '+Math.round(Math.max(0,py-1.7-Math.max(H(pos.x,pos.z),seaAt(pos.x,pos.z))))+' / '+JET_CAP+' m'+(document.body.classList.contains('touch')?' · hold Up or Down':' · Shift up, C down, J off'):!t&&!SB?'You reached the stars. Well done.':hot[sel]!='tool'?document.body.classList.contains('touch')?'Aim with your finger, then press Place':SHIP.includes(hot[sel])?'Click or E to place it':'Click or E to place it · R turns it':document.body.classList.contains('touch')?'Hold Use to gather · Bag to craft and build':'Hold E gather · I bag · B research · F launch · M map · H guide · Esc pause';drawIcons(.25);quickBtns.forEach(b=>{if(b._ready){const d=b._ready()?'block':'none';if(b.style.display!=d)b.style.display=d}});bar();bag();smeltUI()}
let noSave=false;
const save=()=>{if(air&&!air.boat||noSave)return;if(air)storeBoat(air);try{
 S.shards=shards.filter(s=>!s.rest).map(s=>[s.x,s.y,s.z,s.a,s.b,s.c,s.t0,s.size].map(n=>+n.toFixed(3)));
 S.vehicles=vehicles.map(packSafe).filter(Boolean);S.activeVehicle=fly?fly.id:null;
 if(Net.slot)Net.keep(KEY,JSON.stringify(S));else{localStorage[KEY]=JSON.stringify(S);Cloud.saved(KEY)}
}catch(e){if(/quota/i.test(e.name+e.message)&&Recover.room())return save();if(!save.told&&!/quota/i.test(e.name+e.message)){save.told=1;console.error(e);say('The game could not save: '+e.message)}if(!save.told&&/quota/i.test(e.name+e.message)){save.told=1;say('This browser has no room left for saves. Delete a world you do not need')}}};
// input
const keys={},ray=new T.Raycaster();ray.far=5;let crouching=false,crouchK=0,yaw=Math.PI/2*0,pitch=0,roll=0,drag,vy=0,py=2,swing=0;
function shipBox(o){return partBoxAt(o.userData.id,o.position,o.userData.tilt,o.quaternion)}
// Parts can point any way. Their middle stays put when they turn, and the box around them follows the shape.
function isTurned(id,t){t=leanOf(t);return !!t&&SHIP.includes(id)&&!(partH(id)<=1&&partH(id)==partHalf(id)*2&&Math.abs(Math.cos(t))<.01)}
// Written as functions, because the saved base is built before the game has read this far.
function axisAt(t,q){return new V(0,Math.cos(leanOf(t)),Math.sin(leanOf(t))).applyQuaternion(q)}
function axisOf(o){return axisAt(isTurned(o.userData.id,o.userData.tilt)?o.userData.tilt:0,o.quaternion)}
function partBoxAt(id,p,t,q){
 const h=partH(id),w=partHalf(id);if(!isTurned(id,t))return new T.Box3(new V(p.x-w,p.y,p.z-w),new V(p.x+w,p.y+h,p.z+w));
 const a=axisAt(t,q),e=k=>h/2*Math.abs(a[k])+w*Math.sqrt(Math.max(0,1-a[k]*a[k])),s=new V(e('x'),e('y'),e('z')),c=new V(p.x,p.y+h/2,p.z);return new T.Box3(c.clone().sub(s),c.add(s))
}
// Along a tank lying down, a new part goes where you point, in half metre steps.
const slideOn=(lo,hi,at)=>{const c=(lo+hi)/2,m=(hi-lo)/2-.5;return m<.3?0:Math.max(-m,Math.min(m,Math.round((at-c)*2)/2))};
const pos=new V(0,0,3);
function rebaseSurface(){
 if(fly||Math.hypot(pos.x,pos.z)<105)return;
 const old=frame.clone(),up=new V(pos.x,Math.sqrt(Math.max(1,surfaceR**2-pos.x**2-pos.z**2)),pos.z).normalize();
 const next=old.clone().multiply(new T.Quaternion().setFromUnitVectors(new V(0,1,0),up)).normalize();
 const inv=next.clone().invert(),delta=inv.clone().multiply(old);
 const project=p=>p.clone().add(new V(0,surfaceR,0)).applyQuaternion(delta).sub(new V(0,surfaceR,0));
 const eye=project(new V(pos.x,py,pos.z)),orientation=delta.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,roll,'YXZ')));
 const dir=new V(0,0,-1).applyQuaternion(orientation);
 for(const o of objs){
  const e=o.userData.e,gp=o.position.clone().add(new V(0,surfaceR,0)).applyQuaternion(old),gq=old.clone().multiply(o.quaternion);
  e[8]=gp.toArray();e[9]=gq.toArray();o.position.copy(gp).applyQuaternion(inv).sub(new V(0,surfaceR,0));o.quaternion.copy(inv.clone().multiply(gq));
  e[1]=o.position.x;e[2]=o.position.y;e[3]=o.position.z;o.updateMatrixWorld(true);
  if(o.userData.box)o.userData.box.setFromObject(o);
 }
 for(const n of nodes){
  if(!n.userData.global)n.userData.global=n.position.clone().add(new V(0,surfaceR,0)).applyQuaternion(old).toArray();
  const p=new V().fromArray(n.userData.global).applyQuaternion(inv).sub(new V(0,surfaceR,0));
  n.position.copy(p);n.visible=!n.userData.depleted&&p.y>-100&&Math.abs(p.x)<155&&Math.abs(p.z)<155;
 }
 frame.copy(next);S.frames||={};S.frames[globeKey()]=frame.toArray();
 const previousYaw=yaw,previousPitch=pitch;
 pos.x=eye.x;pos.z=eye.z;py=eye.y;yaw=Math.atan2(-dir.x,-dir.z);pitch=Math.asin(Math.max(-1,Math.min(1,dir.y)));
 if(air){air.heading+=yaw-previousYaw;air.attitude+=pitch-previousPitch}
 const baseQ=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,0,'YXZ'));
 const residual=baseQ.invert().multiply(orientation);roll=2*Math.atan2(residual.z,residual.w);
 loadDug();updateSpaceRoot();
 syncTrees();cullNodes();updateGrass(true);
 save()
}

const center={x:0,y:0},OUT={hematite:'iron',malachite:'copper',goldore:'gold',platinumore:'platinum'},METALS=Object.values(OUT);
// What each oven gets hot enough for. A blast furnace melts every kind at once at full speed, the others share their heat and lose some of it.
const MELTS={3:['hematite','malachite'],4:['hematite','malachite','goldore'],16:['hematite','malachite','goldore','platinumore']};
let cur=null;
const smelter=id=>id=='3'||id=='4'||id=='16',data=e=>{const d=e[6]||(e[6]={ore:'',n:0,fuel:0,iron:0,copper:0,p:0});if(!d.ores){d.ores={};if(d.n>0&&OUT[d.ore])d.ores[d.ore]=d.n}return d};
const putOre=(d,k,n)=>{d.ores[k]=(d.ores[k]||0)+n;d.n=0;for(const j in d.ores)d.n+=d.ores[j];d.ore=Object.keys(d.ores).find(j=>d.ores[j]>0)||''},melting=o=>{const d=data(o.userData.e);return (MELTS[o.userData.id]||[]).filter(k=>d.ores[k]>0)},shareOf=(id,n)=>id=='16'||n<2?1:.75/n;
const heated=o=>moon||o.userData.id!='3'||objs.some(c=>c.userData.id=='1'&&c.position.distanceTo(o.position)<5);
const electric=o=>o.userData.id=='16'&&powerAt(o)>.5,status=o=>{const d=data(o.userData.e);return !heated(o)?'Needs a campfire within 5 m':!melting(o).length?'Add ore':!moon&&d.fuel<=0&&!electric(o)?'Add wood':'Smelting…'};
function openSmelt(o){
 panel(o,NAME(o.userData.id));const el=$('smelt'),id=o.userData.id,d=data(o.userData.e),make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e},btn=(text,title,fn)=>{const b=make('button','',text);b.title=title;b.onclick=()=>{fn();save();smeltUI()};return b};
 const st=make('div');st.id='st';const grid=make('div','ovenRows');el.append(st,grid);
 const row=(key,name,color,buttons)=>{const r=make('div','ovenRow');r.dataset.k=key;const i=make('i');i.style.background=color;const t=make('span');t.append(make('b','',name),make('small'));const bar=make('u');bar.append(make('s'));t.append(bar);r.append(i,t,...buttons);grid.append(r)};
 const load=(k,n)=>{const q=Math.min(n,Math.floor(S.inv[k]));if(q>0){putOre(d,k,q);S.inv[k]-=q}else say('You have no '+LABEL(k))};
 for(const k of MELTS[id])row(k,LABEL(k)+' → '+OUT[k],TINT[k],[btn('+5','Put in 5 '+LABEL(k),()=>load(k,5)),btn('All','Put in all your '+LABEL(k),()=>load(k,1e9))]);
 const burn=n=>{const q=Math.min(n,Math.floor(S.inv.wood));if(q>0){d.fuel+=q*2;S.inv.wood-=q}else if(n>0)say('You have no wood')},lack=()=>Math.max(0,Math.ceil((d.n-d.fuel)/2));
 if(!moon)row('wood','wood for the fire',TINT.wood,[btn('+5','Burn 5 wood',()=>burn(5)),btn('Enough','Burn enough wood for the ore inside',()=>burn(lack()))]);
 const go=(text,fn)=>{const b=btn(text,'',fn);el.append(b);return b};
 go('Load everything',()=>{for(const k of MELTS[id])if(S.inv[k]>=1)load(k,1e9);if(!moon&&lack()&&S.inv.wood>=1)burn(lack())}).classList.add('go');
 const take=go('Collect ingots',()=>{for(const k of METALS){S.inv[k]+=d[k]||0;d[k]=0}});take.id='ovenTake';pipeRows(o,()=>openSmelt(o));const x=make('button','','Close');x.onclick=closeSmelt;el.append(x);smeltUI()
}
function closeSmelt(){cur=null;$('smelt').style.display='none';save()}
function smeltUI(){
 if(!cur||!smelter(cur.userData.id)||!$('st'))return;const o=cur,id=o.userData.id,d=data(o.userData.e),K=melting(o),on=status(o)=='Smelting…',free=moon||electric(o),each=shareOf(id,K.length);
 $('st').textContent=(on?'Smelting '+K.map(LABEL).join(', '):status(o))+(id=='16'?(electric(o)?' · electric, no wood needed':' · '+powerNote(o)):'')+(K.length>1?id=='16'?'\nEvery ore melts at full speed here':'\n'+K.length+' ores share the heat: each runs at '+Math.round(each*100)+'% speed. A blast furnace keeps full speed':'');
 for(const r of $('smelt').querySelectorAll('.ovenRow')){const k=r.dataset.k,s=r.querySelector('small'),bar=r.querySelector('s');if(k=='wood'){s.textContent=free?'Not needed now':d.fuel>=1?'Burns for '+Math.floor(d.fuel)+' more ingots':'The fire is out';bar.style.width=Math.min(100,d.n?d.fuel/d.n*100:d.fuel>0?100:0)+'%';continue}
  const n=d.ores[k]||0,out=d[OUT[k]]||0;s.textContent='In your bag '+(SB?'∞':Math.floor(S.inv[k]))+' · inside '+n+' · ready '+out;bar.style.width=n&&on?Math.min(1,d.ps?.[k]||0)*100+'%':'0'}
 const got=METALS.filter(k=>d[k]>0).map(k=>d[k]+' '+k).join(', ');$('ovenTake').textContent=got?'Collect '+got:'Nothing to collect yet';$('ovenTake').disabled=!got
}
const smeltTime=o=>{const id=o.userData.id;return (id=='3'?4:id=='4'?1.5:.6/(1+.6*powerAt(o)))/(1+bonus('s'))};
function smelt(dt){for(const o of objs){const id=o.userData.id;if(!smelter(id))continue;const d=data(o.userData.e),on=status(o)=='Smelting…';o.scale.y=on?1+Math.sin(performance.now()/90)*.015:1;if(!on)continue;
 const K=melting(o),step=dt*shareOf(id,K.length)/smeltTime(o),free=moon||electric(o);d.ps||={};
 for(const k of K){d.ps[k]=(d.ps[k]||0)+step;while(d.ps[k]>=1&&d.ores[k]>0&&(free||d.fuel>0)){d.ps[k]--;putOre(d,k,-1);if(!free)d.fuel--;d[OUT[k]]=(d[OUT[k]]||0)+1}if(!(d.ores[k]>0))d.ps[k]=0;else d.ps[k]=Math.min(1,d.ps[k])}}}
const padBlock=id=>id=='wall'||id=='block'||MOD_PARTS[id]?.type=='block';
let loose=false;const looseOn=()=>loose;
function toggleLoose(){loose=!loose;if(!loose)rot=Math.round(rot/(Math.PI/4))*Math.PI/4;turnUI();say(loose?'Off the grid: parts go exactly where you point, and R turns them a little at a time':'On the grid: parts line up again')}
function aim(){spot=null;if(!ghost)return;ray.setFromCamera(center,cam);ray.far=RUNWAY.includes(hot[sel])?28:hot[sel]=='boat dock'?16:10;const h=ray.intersectObjects((SHIP.includes(hot[sel])||hot[sel]=='boat dock')&&!moon?[...rocks_(),water,...objs]:[...rocks_(),...objs],true).find(realHit);ray.far=5;ghost.visible=!!h&&!h.roof;if(!h||h.roof)return;
const id=hot[sel],p=h.point.clone();
if(id=='boat dock'){const a=aimDock(p);ghost.traverse(o=>{if(o.isMesh)o.material.color.setHex(a==null?0xff6655:0x66ff99)});ghost.position.set(p.x,Math.max(H(p.x,p.z),seaAt(p.x,p.z))+.05,p.z);ghost.rotation.y=a==null?rot:a;if(a!=null){spot=ghost.position.clone();spot.turn=a}return}
if(RUNWAY.includes(id)){const a=aimRunway(p);ghost.visible=true;ghost.traverse(o=>{if(o.isMesh)o.material.color.setHex(a?0x66ff99:0xff6655)});if(!a){ghost.position.set(p.x,surfaceY(p.x,p.z)+.3,p.z);ghost.rotation.y=rot;return}spot=a.p;spot.tilt=a.t;spot.turn=a.r;tiltPart(ghost,a.t);ghost.position.copy(a.p);ghost.position.y+=.05;ghost.rotation.y=a.r;return}
if(SHIP.includes(id)){
 let o=h.object;while(o!=ground&&o.parent!=sc)o=o.parent;
 const N=partBoxAt(id,new V(),tilt,new T.Quaternion().setFromAxisAngle(new V(0,1,0),rot));
 if(o!=ground&&SHIP.includes(o.userData.id)){
  ray.far=12;const core=o.children[0],k=core?.name=='core'&&ray.intersectObject(core)[0]||h;ray.far=5;const normal=k.face.normal.clone().transformDirection(k.object.matrixWorld),box=shipBox(o);
  const axis=['x','y','z'].sort((a,b)=>Math.abs(normal[b])-Math.abs(normal[a]))[0],sign=Math.sign(normal[axis])||1;
  p.copy(o.position);if(isTurned(o.userData.id,o.userData.tilt))for(const k of ['x','z'])if(k!=axis)p[k]+=slideOn(box.min[k],box.max[k],h.point[k]);
  if(axis=='y')p.y=sign>0?box.max.y-N.min.y:box.min.y-N.max.y;
  else{p[axis]=sign>0?box.max[axis]-N.min[axis]:box.min[axis]-N.max[axis];p.y=box.min.y-N.min.y;if(RADIAL.includes(id))p.y=box.min.y+Math.max(0,Math.min(box.max.y-box.min.y-.5,Math.round((h.point.y-box.min.y-.25)*4)/4))}
  // Off the grid the part goes where you point, as long as the two still hold on to each other.
  if(loose)for(const k of ['x','y','z'])if(k!=axis){const mid=(N.min[k]+N.max[k])/2;p[k]=Math.max(box.min[k]-N.max[k]+.12,Math.min(box.max[k]-N.min[k]-.12,h.point[k]-mid))}
 }else{
  // Blocks and walls carry a craft, so you can build a launch pad of any size from them.
  const nr=o!=ground&&o!=water&&padBlock(o.userData.id)&&h.face.normal.clone().transformDirection(h.object.matrixWorld),top=nr&&nr.y>.5;if(nr&&!top)p.addScaledVector(nr,N.max.x+.1);
  if(!loose){p.x=Math.round(p.x);p.z=Math.round(p.z)}p.y=(top||o==caveMesh?h.point.y:Math.max(surfaceY(p.x,p.z),seaAt(p.x,p.z)+FLOAT_Y))-N.min.y}
 const candidate=N.clone().translate(p).expandByScalar(-.01);
 const blocked=objs.some(q=>SHIP.includes(q.userData.id)&&candidate.intersectsBox(shipBox(q)));
 if(['camera','landing leg',...RADIAL].includes(id)&&o!=ground&&o!=water&&SHIP.includes(o.userData.id)&&Math.hypot(p.x-o.position.x,p.z-o.position.z)>.3)rot=Math.atan2(o.position.x-p.x,o.position.z-p.z);
 spot=blocked?null:p;ghost.visible=!blocked;ghost.position.copy(p);ghost.rotation.y=rot;return}
if(id=='wall'||id=='block'){const nr=h.face.normal.clone().transformDirection(h.object.matrixWorld);let o=h.object;while(o!=ground&&o.parent!=sc)o=o.parent;const top=nr.y>.5,step=id=='block'?2:1;
if(o!=ground&&!top)p.addScaledVector(nr,1);if(!loose){p.x=Math.round(p.x/step)*step;p.z=Math.round(p.z/step)*step}p.y=o==caveMesh?h.point.y-.1:o==ground?H(p.x,p.z)-.1:top?h.point.y:o.position.y}
spot=p;ghost.position.copy(p);ghost.rotation.y=rot}
function place(){const id=hot[sel];if(!spot){if(RUNWAY.includes(id)&&deckWhy)say(deckWhy);if(id=='boat dock')say(moon?'There is no water here':'Put the dock at the edge of deep water');return}
if(id=='water pump'&&!waterNear(spot))return say(moon?'There is no water here':'Put the pump at the edge of a lake, a river or the sea');
if(RUNWAY.includes(id)){const e=[id,spot.x,spot.y,spot.z,spot.turn,here];e[10]=spot.tilt;S.placed.push(e);spawn(e);loadDug();clearDecks(deckList().filter(d=>d.mine));S.items[id]--;updateGrass(true);spot=null;save();bar();return}
const e=[id,spot.x,spot.y,spot.z,spot.turn??rot,here];if(SHIP.includes(id)&&paintColor){e[6]=null;e[7]=paintColor}if(SHIP.includes(id)&&tilt){e[10]=tilt}S.placed.push(e);spawn(e);S.items[id]--;save();bar()}
function take(){if(takePipe())return;ray.setFromCamera(center,cam);let o=ray.intersectObjects(objs,true)[0];if(!o||fly)return;o=o.object;while(o.parent!=sc)o=o.parent;const id=o.userData.id;
pullPart(o,id);give(id,1);save();bar()}
// Takes a part out of the world. What was in it goes to your bag.
function pullPart(o,id){if(o==cur)closeSmelt();const d=o.userData.e[6];if(d&&id=='chest'){for(const t of['inv','items'])for(const k in d[t])S[t][k]=(S[t][k]||0)+d[t][k]}else if(d&&smelter(id)){data(o.userData.e);for(const k in d.ores)S.inv[k]+=d.ores[k];for(const k of METALS)S.inv[k]+=d[k]||0;S.inv.wood+=Math.max(0,Math.floor(d.fuel/2));for(const k in d.q||{})S.inv[k]+=d.q[k]}emptyHold(o.userData.e);emptySplitter(o.userData.e);const held=o.userData.e[12];if(held?.tier==2&&!SB)for(const k in STATION2)S.inv[k]+=STATION2[k];if(held&&held.fuel>0&&!SB)S.inv[held.prop||'fuel']+=held.fuel;sc.remove(o);objs.splice(objs.indexOf(o),1);S.placed.splice(S.placed.indexOf(o.userData.e),1);pipesGone(o.userData.e);if(RUNWAY.includes(id)){decks=null;loadDug();syncTrees();updateGrass(true)}}
const panel=(o,title)=>{cur=o;releaseMouse();open=false;$('bag').style.display='none';const el=$('smelt');el.innerHTML='<b></b>';el.firstChild.textContent=title;el.style.display='block';
return(label,fn)=>{const b=document.createElement(fn?'button':'div');b.textContent=label;if(fn)b.onclick=fn;el.appendChild(b);return b}};
function openRefinery(o){
 const add=panel(o,'Propellant refinery');add(powerNote(o));
 for(const [name,cost] of [['methalox',{fuel:9,stone:2}],['hydrogen',{fuel:12,stone:5}],['xenon',{fuel:8,copper:6}]]){
  add('Produce 10 '+name+' · '+Object.entries(cost).map(([k,v])=>v+' '+k).join(', '),()=>{
   if(!can(cost)){say('Insufficient materials');return}pay(cost);S.inv[name]+=10;save();openRefinery(o)
  })
 }pipeRows(o,()=>openRefinery(o));add('Close',closeSmelt)
}
const dropMeshes=[];
function showDrop(d){if((+d[5]||0)!=here)return;const m=mesh(box(.4,.4,.4),d[0]=='inv'&&ORE[d[1]]?mat(ORE[d[1]]):plank,d[3],H(d[3],d[4])+.25,d[4],sc);m.userData={d,armed:false};dropMeshes.push(m)}
function drop(t,k,n){n=Math.min(n,Math.floor(S[t][k]||0));if(n<1||fly)return;S[t][k]-=n;const d=[t,k,n,pos.x-Math.sin(yaw)*2.5,pos.z-Math.cos(yaw)*2.5,here];S.drops.push(d);showDrop(d);save();bar()}
function pickups(){for(const m of[...dropMeshes]){const d=m.userData.d,near=Math.hypot(pos.x-d[3],pos.z-d[4])<1.3;m.rotation.y+=.02;if(!near)m.userData.armed=true;else if(m.userData.armed){S[d[0]][d[1]]=(S[d[0]][d[1]]||0)+d[2];say('Picked up '+d[2]+' '+(d[0]=='inv'?LABEL(d[1]):NAME(d[1])));S.drops.splice(S.drops.indexOf(d),1);sc.remove(m);dropMeshes.splice(dropMeshes.indexOf(m),1);save()}}}
let solarTime=S.solarTime??60,spaceClock=S.spaceTime||0;
// Position and velocity are inertial and centred on Earth. The Moon and the planets follow circular paths.
const [E,M]=WORLDS;modNotes.push(...worldNotes);
/* How far an orbit around a body can reach. */const roam=b=>b.name=='Sun'?1e9:b.soi||M.far*1.4;
const distance=M.far,omega=Math.sqrt((E.mu+M.mu)/distance**3),STATION_ALT=900;
// Both bodies pull on each other. Saves from before that keep the Moon where it was.
if(S.moonPhase!=null&&!S.gravityV)S.moonPhase+=spaceClock*(Math.sqrt(E.mu/6e4**3)-Math.sqrt((E.mu+1.62*M.r**2)/6e4**3));S.gravityV=1;
const moonPhase=S.moonPhase??.5;S.moonPhase=moonPhase;
M.phase=moonPhase;const moonState=t=>addedState(M,t);
for(const w of WORLDS.slice(1))w.turn=w.sun?Math.sqrt(SUN.mu/w.far**3):Math.sqrt((E.mu+w.mu)/w.far**3);
const RINGS=WORLDS.filter(w=>w.sun);
function sunState(t){const a=t*SUN.turn+SUN.phase,c=Math.cos(a),s=Math.sin(a),v=SUN.far*SUN.turn;return {p:new V(SUN.far*c,SUN.far*s,0),v:new V(-v*s,v*c,0)}}
function addedState(w,t){const a=t*w.turn+w.phase,c=Math.cos(a),s=Math.sin(a),k=Math.cos(w.lean),l=Math.sin(w.lean),v=w.far*w.turn,o={p:new V(w.far*c,w.far*s*k,w.far*s*l),v:new V(-v*s,v*c*k,v*c*l)};if(w.sun){const S0=sunState(t);o.p.add(S0.p);o.v.add(S0.v)}return o}
// The pull of every planet at once.
const MOVERS=[...WORLDS.slice(1).filter(w=>!w.sun).map(w=>({w,n:w.turn,ph:w.phase,k:Math.cos(w.lean),l:Math.sin(w.lean),far:w.far}))].map(m=>({...m,g:-m.w.mu/m.far**3}));
const pulled=[0,0,0,0,0];
function pullAt(x,y,z,t){
 if(x*x+y*y+z*z>E_SOI*E_SOI)return deepPull(x,y,z,t);
 const e=Math.max(E.r*.98,Math.sqrt(x*x+y*y+z*z)),k=-E.mu/(e*e*e);let ax=x*k,ay=y*k,az=z*k,pace=e*e*e/E.mu,where=0;
 for(let i=0;i<MOVERS.length;i++){const m=MOVERS[i],a=t*m.n+m.ph,q=Math.sin(a)*m.far,px=Math.cos(a)*m.far,py=q*m.k,pz=q*m.l,dx=x-px,dy=y-py,dz=z-pz,d=Math.max(m.w.r*.98,Math.sqrt(dx*dx+dy*dy+dz*dz)),c=-m.w.mu/(d*d*d);
  ax+=dx*c+px*m.g;ay+=dy*c+py*m.g;az+=dz*c+pz*m.g;pace=Math.min(pace,d*d*d/m.w.mu);if(!where&&d<m.w.soi)where=i+1}
 // Planets follow fixed paths, so near one of them the tugs of the others on the planet itself have to be left out as well.
 if(where&&MOVERS.length>1){const o=MOVERS[where-1],a=t*o.n+o.ph,q=Math.sin(a)*o.far,X=Math.cos(a)*o.far,Y=q*o.k,Z=q*o.l;
  for(const m of MOVERS)if(m!==o){const a=t*m.n+m.ph,q=Math.sin(a)*m.far,px=Math.cos(a)*m.far,py=q*m.k,pz=q*m.l,dx=X-px,dy=Y-py,dz=Z-pz,d=Math.sqrt(dx*dx+dy*dy+dz*dz),c=m.w.mu/(d*d*d);ax+=dx*c-px*m.g;ay+=dy*c-py*m.g;az+=dz*c-pz*m.g}}
 pulled[0]=ax;pulled[1]=ay;pulled[2]=az;pulled[3]=pace;pulled[4]=where
}
// Far from Earth: the sun pulls, or Aurora when you are close to it. Everything is still measured from Earth, which falls around the sun itself.
function deepPull(x,y,z,t){
 const S0=sunState(t).p,q=SUN.mu/SUN.far**3;let pace=1e18;
 for(const w of RINGS){const p=addedState(w,t).p,dx=x-p.x,dy=y-p.y,dz=z-p.z,d=Math.max(w.r*.98,Math.sqrt(dx*dx+dy*dy+dz*dz));pace=Math.min(pace,d*d*d/w.mu);
  if(d<w.soi){const c=-w.mu/(d*d*d),k=-SUN.mu/w.far**3;pulled[0]=dx*c+(p.x-S0.x)*k-S0.x*q;pulled[1]=dy*c+(p.y-S0.y)*k-S0.y*q;pulled[2]=dz*c+(p.z-S0.z)*k-S0.z*q;pulled[3]=pace;pulled[4]=WORLDS.indexOf(w);return}}
 const dx=x-S0.x,dy=y-S0.y,dz=z-S0.z,d=Math.max(SUN.r*.5,Math.sqrt(dx*dx+dy*dy+dz*dz)),c=-SUN.mu/(d*d*d),e=x*x+y*y+z*z;
 pulled[0]=dx*c-S0.x*q;pulled[1]=dy*c-S0.y*q;pulled[2]=dz*c-S0.z*q;pulled[3]=Math.min(pace,d*d*d/SUN.mu,e*Math.sqrt(e)/E.mu);pulled[4]=-1
}
// The sun has number 60 when places are sent to friends.
const bodyNo=n=>n=='Sun'?60:worldId(n);bodyNo.of=i=>i==60?'Sun':WORLDS[i]?.name||'Earth';
const pulledWorld=()=>pulled[4]<0?SUN:WORLDS[pulled[4]];
function bodyState(name,t){if(name=='Sun')return {...SUN,...sunState(t)};if(name=='Moon')return {...M,...moonState(t)};for(const w of EXTRAS)if(w.name==name)return {...w,...addedState(w,t)};return {...E,p:new V(),v:new V()}}
function bodyNameAt(p,t){if(p.lengthSq()>E_SOI*E_SOI){for(const w of RINGS)if(p.distanceTo(addedState(w,t).p)<w.soi)return w.name;return 'Sun'}if(p.distanceTo(moonState(t).p)<M.soi)return 'Moon';for(const w of EXTRAS)if(!w.sun&&p.distanceTo(addedState(w,t).p)<w.soi)return w.name;return 'Earth'}
// Seamless 3D noise keeps continents and craters continuous.
function hash3(x,y,z){
 let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,2147483647);
 h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295
}
function noise3(x,y,z){
 const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
 let a=x-i,b=y-j,c=z-k;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);
 const h000=hash3(i,j,k),h100=hash3(i+1,j,k),h010=hash3(i,j+1,k),h110=hash3(i+1,j+1,k),h001=hash3(i,j,k+1),h101=hash3(i+1,j,k+1),h011=hash3(i,j+1,k+1),h111=hash3(i+1,j+1,k+1);
 const p=h000+(h100-h000)*a,q=h010+(h110-h010)*a,r=h001+(h101-h001)*a,s=h011+(h111-h011)*a,t=p+(q-p)*b,u=r+(s-r)*b;return t+(u-t)*c
}
function fbm(x,y,z){
 let h=0,w=.55;for(let i=0;i<5;i++){h+=w*noise3(x,y,z);x=x*2.03+13.2;y=y*2.03-7.1;z=z*2.03+5.4;w*=.48}return h
}
// Everything beyond the base lives in this group, placed so the local ground lines up exactly.
const spaceRoot=new T.Group();sc.add(spaceRoot);
const frameInv=new T.Quaternion();
function updateSpaceRoot(){
 frameInv.copy(frame).invert();const b=bodyState(globeKey(),spaceClock);
 spaceRoot.quaternion.copy(frameInv);spaceRoot.position.copy(b.p).negate().applyQuaternion(frameInv);spaceRoot.position.y-=surfaceR;spaceRoot.updateMatrixWorld()
}
const toScene=p=>p.clone().applyQuaternion(frameInv).add(spaceRoot.position);
const toInertial=p=>p.clone().sub(spaceRoot.position).applyQuaternion(frame);
function globeMap(name){
 const c=document.createElement('canvas'),isMoon=name!='Earth';c.width=isMoon?WORLDS.findIndex(w=>w.sun)<worldId(name)&&WORLDS[worldId(name)].sun?512:768:1024;c.height=c.width/2;
 if(!FINE){c.width/=2;c.height/=2}const ctx=c.getContext('2d'),im=ctx.createImageData(c.width,c.height),r=WORLDS[worldId(name)].r,gam=v=>255*Math.pow(Math.min(1,v),1/2.2);
 for(let y=0;y<c.height;y++){const b=(y+.5)/c.height*Math.PI,lat=Math.cos(b),ring=Math.sin(b);
  let last=null;for(let x=0;x<c.width;x++){const a=x/c.width*Math.PI*2,X=-ring*Math.cos(a)*r,Y=lat*r,Z=ring*Math.sin(a)*r,h=terrainHeightXYZ(X,Y,Z,r,true);
   const q=surfaceColor(h,X,Y,Z,r),k=(y*c.width+x)*4,sea=!isMoon&&h<SEA;if(last!=null&&!sea)q.multiplyScalar(Math.max(.45,Math.min(1.6,1+(h-last)/Math.max(6,ring*6.28*r/c.width)*(isMoon?2.6:.9))));last=sea?SEA:h;im.data[k]=gam(q.r);im.data[k+1]=gam(q.g);im.data[k+2]=gam(q.b);im.data[k+3]=255}}
 ctx.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());return t
}
const perWorld=f=>Object.fromEntries(WORLDS.map(w=>[w.name,f(w.name,w)])),globeMaps=perWorld(globeMap);
// The map gets a much sharper picture of the same land. Helpers in the background draw it, so the game never waits.
const MAP_SIZE={Earth:[1536,3072,4096],Moon:[768,1536,2048]};
function sharpGlobe(name,ready){
 const w=Math.min((MAP_SIZE[name]||MAP_SIZE.Moon)[Math.min(2,G.view)],mapRenderer.capabilities.maxTextureSize),h=w/2,step=32,out=new Uint8Array(w*h*4),jobs=[];for(let y=0;y<h;y+=step)jobs.push(y);
 const code='const R_EARTH='+R_EARTH+',R_MOON='+R_MOON+',SEA='+SEA+',craters='+JSON.stringify(craters)+',LAND='+JSON.stringify(LAND)+',climate=[0,0],HOME_LAKE='+JSON.stringify(HOME_LAKE)+',RIVER='+JSON.stringify(RIVER)+',riverZ='+riverZ+',riverRush='+riverRush+',riverWide='+riverWide+',landWas=false,surfCell='+(name=='Earth'?Math.PI*R_EARTH/h:0)+',smooth='+smooth+',homeWave='+homeWave+',ridge='+ridge+';'+[hash3,noise3,addedLand,riverAt,terrainHeightXYZ,climateAt,forestAt,surfaceColor].join('\n')+
`
class C{constructor(r=0,g=0,b=0){this.r=r;this.g=g;this.b=b}copy(c){this.r=c.r;this.g=c.g;this.b=c.b;return this}setScalar(v){this.r=this.g=this.b=v;return this}multiplyScalar(v){this.r*=v;this.g*=v;this.b*=v;return this}lerp(c,t){this.r+=(c.r-this.r)*t;this.g+=(c.g-this.g)*t;this.b+=(c.b-this.b)*t;return this}}
const surfC=new C(),PAL={},P=${JSON.stringify(Object.fromEntries(Object.entries(PAL).map(([k,c])=>[k,[c.r,c.g,c.b]])))};for(const k in P)PAL[k]=new C(...P[k]);
const T3=new Map(),w=${w},h=${h},r=${WORLDS[worldId(name)].r},moon=r!=R_EARTH,gam=v=>255*Math.pow(Math.min(1,Math.max(0,v)),1/2.2);
onmessage=e=>{const y0=e.data,n=Math.min(${step},h-y0),px=new Uint8Array(w*n*4),raw=y=>{y=Math.max(0,Math.min(h-1,y));let L=T3.get(y);if(L)return L;if(T3.size>12)T3.delete(T3.keys().next().value);const b=(y+.5)/h*Math.PI,lat=Math.cos(b),ring=Math.sin(b);L=new Float32Array(w);for(let x=0;x<w;x++){const a=x/w*Math.PI*2;L[x]=terrainHeightXYZ(-ring*Math.cos(a)*r,lat*r,ring*Math.sin(a)*r,r)}T3.set(y,L);return L},
row=y=>{if(moon)return raw(y);const A=raw(y-1),B=raw(y),C=raw(y+1),ring=Math.abs(Math.sin((y+.5)/h*Math.PI)),k=Math.min(w>>4,Math.max(1,Math.round(.6/Math.max(ring,.002)))),M=new Float32Array(w),L=new Float32Array(w);for(let x=0;x<w;x++)M[x]=A[x]*.25+B[x]*.5+C[x]*.25;let t=0;for(let x=-k;x<=k;x++)t+=M[(x+w)%w];for(let x=0;x<w;x++){L[x]=k>1?t/(2*k+1):M[(x+w-1)%w]*.25+M[x]*.5+M[(x+1)%w]*.25;t+=M[(x+k+1)%w]-M[(x-k+w)%w]}return L};
const range=y=>{const ring=Math.abs(Math.sin((y+.5)/h*Math.PI)),k=Math.min(w>>4,Math.max(3,Math.round(3/Math.max(ring,.002)))),M=new Float32Array(w),L=new Float32Array(w);for(let i=-3;i<4;i++){const A=raw(y+i),c=(4-Math.abs(i))/16;for(let x=0;x<w;x++)M[x]+=A[x]*c}let t=0;for(let x=-k;x<=k;x++)t+=M[(x+w)%w];for(let x=0;x<w;x++){L[x]=t/(2*k+1);t+=M[(x+k+1)%w]-M[(x-k+w)%w]}return L};
let up=row(y0-1);for(let j=0;j<n;j++){const y=y0+j,b=(y+.5)/h*Math.PI,lat=Math.cos(b),ring=Math.sin(b),L=row(y),W=moon?L:range(y),across=Math.max(6,ring*6.2832*r/w),down=Math.max(6,Math.PI*r/h);
for(let x=0;x<w;x++){const a=x/w*Math.PI*2,H=L[x],q=surfaceColor(moon||H<4?H:H+(W[x]-H)*smooth(12,40,Math.max(H,W[x])),-ring*Math.cos(a)*r,lat*r,ring*Math.sin(a)*r,r),k=((n-1-j)*w+x)*4;
if(moon||H>=SEA){const low=moon?-1e9:SEA,s=(H-Math.max(low,L[(x+w-1)%w]))/across+(H-Math.max(low,up[x]))/down;q.multiplyScalar(Math.max(.4,Math.min(1.6,1+s*(moon?1.5:.6))))}
px[k]=gam(q.r);px[k+1]=gam(q.g);px[k+2]=gam(q.b);px[k+3]=255}up=L}
postMessage([y0,n,px],[px.buffer])}`;
 const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'})),team=[];let left=jobs.length;const stop=()=>{team.forEach(k=>k.terminate());URL.revokeObjectURL(url)};
 for(let i=0,n=Math.max(1,Math.min(4,(navigator.hardwareConcurrency||2)-1));i<n;i++){const k=new Worker(url);team.push(k);k.onerror=stop;
  const next=()=>{if(jobs.length)k.postMessage(jobs.shift())};
  k.onmessage=e=>{const [y,n,px]=e.data;out.set(px,(h-y-n)*w*4);if(--left)return next();stop();
   const t=new T.DataTexture(out,w,h,T.RGBAFormat);t.encoding=T.sRGBEncoding;t.wrapS=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(8,mapRenderer.capabilities.getMaxAnisotropy());t.onUpdate=()=>{t.image={width:w,height:h,data:null}};t.needsUpdate=true;ready(t)};next()}
}
// Far away a planet is a textured sphere. Close up it becomes real terrain.
function farGlobe(name){
 const b=WORLDS[worldId(name)],m=airify(new T.MeshBasicMaterial({map:globeMaps[name]}),name!='Earth'?10:8,sh=>{
  sh.vertexShader='varying vec3 gN;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n gN=mat3(modelMatrix)*position;');
  sh.fragmentShader='varying vec3 gN;\n'+sh.fragmentShader.replace('vec3 aD=','gl_FragColor.rgb*=.012+1.6*max(0.,dot(normalize(gN),sd));vec3 aD=')});
 const o=new T.Mesh(new T.SphereGeometry(b.r,160,100),m);spaceRoot.add(o);return o
}
const globes=perWorld(farGlobe);
// The air of an added world: a shell of haze in its own colour, seen from below and from space.
const halos=perWorld((name,w)=>{
 if(!w.air||name=='Earth')return null;const o=new T.Mesh(new T.SphereGeometry(w.r+AIR_TOP,96,64),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.BackSide,fog:false,
  uniforms:{sd:U.sd,tone:{value:new V(...w.sky)},thick:{value:w.gas?.0011:.0038*w.air},dust:{value:new T.Vector4(1,1,1,0)},R0:{value:w.r}},
  vertexShader:'#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 at,mid;void main(){vec4 w=modelMatrix*vec4(position,1.);at=w.xyz;mid=modelMatrix[3].xyz;gl_Position=projectionMatrix*viewMatrix*w;\n#include <logdepthbuf_vertex>\n}',
  fragmentShader:'#include <common>\n#include <logdepthbuf_pars_fragment>\nuniform vec3 sd,tone;uniform float thick,R0;uniform vec4 dust;varying vec3 at,mid;\nvoid main(){\n#include <logdepthbuf_fragment>\n vec3 ro=cameraPosition-mid,rd=normalize(at-cameraPosition);float R1=R0+'+AIR_TOP+'.,b=dot(ro,rd),q=dot(ro,ro)-R1*R1,d=b*b-q;if(d<=0.)discard;d=sqrt(d);float t0=max(0.,-b-d),t1=-b+d,ds=(t1-t0)/20.,od=0.,lit=0.;\n for(int i=0;i<20;i++){vec3 p=ro+rd*(t0+ds*(float(i)+.5));float r=length(p),rho=exp(-max(0.,r-R0)/'+AIR_H+'.)*ds;od+=rho;lit+=rho*smoothstep(-.18,.2,dot(p,sd)/r);}\n lit/=max(od,1e-6);float s=max(0.,dot(rd,sd)),a=1.-exp(-od*thick);gl_FragColor=vec4(tone*lit*(2.4+1.2*pow(s,12.))+vec3(1.,.9,.75)*lit*.7*pow(s,300.),a);if(dust.w>0.){float g=1.-exp(-od*dust.w*1.6);gl_FragColor=vec4(mix(gl_FragColor.rgb,dust.rgb,g),max(a,g));}\n #include <tonemapping_fragment>\n #include <encodings_fragment>\n}'}));
 o.renderOrder=1;spaceRoot.add(o);return o});
// Planet terrain uses cube-sphere tiles. Only nearby tiles subdivide.
const terrainTexture=grassTex.clone();terrainTexture.repeat.set(1,1);terrainTexture.needsUpdate=true;
function tileMaterial(name){
 return airify(new T.MeshStandardMaterial({vertexColors:true,map:terrainTexture,bumpMap:FINE?terrainTexture:null,bumpScale:.03,roughness:.95}),7,sh=>{
  sh.vertexShader='attribute float wet;varying float vWet;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vWet=wet;');
  sh.fragmentShader='varying float vWet;\n'+sh.fragmentShader
   .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n if(length(aW)<patchR)discard;')
   .replace('#include <map_fragment>','float dk=1.-exp(-length(aW-aCam)*.004);diffuseColor.rgb*=mix(texture2D(map,vUv).rgb,vec3(.83),max(dk,step(.5,vWet)));')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.24,smoothstep(.3,.7,vWet));')
   .replace('#include <normal_fragment_maps>','vec3 flatN=normal;\n#include <normal_fragment_maps>\nif(vWet>.5||dk>.9||!(dot(normal,normal)>.5))normal=flatN;')
 })
}
const tileMats=perWorld(tileMaterial);
const terrainTileN=24,terrainMaxLevel=8;
function cubeDirection(face,u,v){
 switch(face){
  case 0:return new V(1,v,-u).normalize();
  case 1:return new V(-1,v,u).normalize();
  case 2:return new V(u,1,-v).normalize();
  case 3:return new V(u,-1,v).normalize();
  case 4:return new V(u,v,1).normalize();
  default:return new V(-u,v,-1).normalize()
 }
}
const tileIndex=(()=>{
 const n=terrainTileN,side=n+1,base=side*side,ix=[];
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*side+i,b=a+1,c=a+side,d=c+1;ix.push(a,b,c,b,d,c)}
 const edges=[Array.from({length:side},(_,i)=>i),Array.from({length:side},(_,i)=>i*side+n),Array.from({length:side},(_,i)=>n*side+n-i),Array.from({length:side},(_,i)=>(n-i)*side)];
 edges.forEach((edge,e)=>{for(let j=0;j<n;j++){const a=edge[j],b=edge[j+1],c=base+e*side+j,d=c+1;ix.push(a,c,b,b,c,d)}});
 return {edges,attr:new T.BufferAttribute(new Uint16Array(ix),1),ix}
})();
function makeTerrainTile(world,face,level,u0,v0,size){
 const n=terrainTileN,side=n+1,base=side*side,count=base+4*side,r=world.r,earth=world.name=='Earth';
 const P=new Float32Array(count*3),N=new Float32Array(count*3),C=new Float32Array(count*3),UV=new Float32Array(count*2),W=new Float32Array(count);
 // One extra ring of samples gives matching normals across tile borders.
 const g=side+2,px=new Float64Array(g*g*3);surfCell=r*size/n;
 for(let j=0;j<g;j++)for(let i=0;i<g;i++){
  const u=u0+size*(i-1)/n,v=v0+size*(j-1)/n,d=cubeDirection(face,u,v),X=d.x*r,Y=d.y*r,Z=d.z*r;
  let h=terrainHeightXYZ(X,Y,Z,r),wet=earth&&h<SEA;const k=(j*g+i)*3;
  if(i&&j&&i<=side&&j<=side){const q=(j-1)*side+i-1,c=surfaceColor(h,X,Y,Z,r);C[q*3]=c.r;C[q*3+1]=c.g;C[q*3+2]=c.b;W[q]=wet?1:0;
   // Texture coordinates restart per tile to stay precise.
   UV[q*2]=(u-u0)*r/4;UV[q*2+1]=(v-v0)*r/4}
  if(wet)h=SEA;const R0=r+h-.3;px[k]=d.x*R0;px[k+1]=d.y*R0;px[k+2]=d.z*R0
 }
 surfCell=0;const skirt=Math.max(2,r*size/n*.5);
 for(let j=0;j<side;j++)for(let i=0;i<side;i++){
  const q=(j*side+i)*3,k=((j+1)*g+i+1)*3,a=k-3,b=k+3,c=k-g*3,d=k+g*3;
  const ax=px[b]-px[a],ay=px[b+1]-px[a+1],az=px[b+2]-px[a+2],bx=px[d]-px[c],by=px[d+1]-px[c+1],bz=px[d+2]-px[c+2];
  const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,l=1/Math.hypot(x,y,z);
  P[q]=px[k];P[q+1]=px[k+1];P[q+2]=px[k+2];N[q]=x*l;N[q+1]=y*l;N[q+2]=z*l;
  const rl=1/Math.hypot(px[k],px[k+1],px[k+2]),bare=W[j*side+i]?0:bareRock((x*px[k]+y*px[k+1]+z*px[k+2])*l*rl);if(bare>0){const o=earth?PAL.rock2:WORLDS[worldId(world.name)].rock||PAL.moonRock;C[q]+=(o.r-C[q])*bare;C[q+1]+=(o.g-C[q+1])*bare;C[q+2]+=(o.b-C[q+2])*bare}
 }
 tileIndex.edges.forEach((edge,e)=>{for(let j=0;j<side;j++){const s=edge[j],q=base+e*side+j,f=1-skirt/r;for(let k=0;k<3;k++){P[q*3+k]=P[s*3+k]*f;N[q*3+k]=N[s*3+k];C[q*3+k]=C[s*3+k]}UV[q*2]=UV[s*2];UV[q*2+1]=UV[s*2+1];W[q]=W[s]}});
 const geo=new T.BufferGeometry(),sent=function(){this.array=null};
 geo.setAttribute('position',new T.BufferAttribute(P,3));geo.setAttribute('normal',new T.BufferAttribute(N,3));geo.setAttribute('color',new T.BufferAttribute(C,3));
 geo.setAttribute('uv',new T.BufferAttribute(UV,2));geo.setAttribute('wet',new T.BufferAttribute(W,1));geo.setIndex(tileIndex.attr);geo.computeBoundingSphere();
 // The graphics card has its own copy, so this one can go.
 for(const k in geo.attributes)geo.attributes[k].onUpload(sent);
 const o=new T.Mesh(geo,tileMats[world.name]);o.visible=false;o.matrixAutoUpdate=false;world.group.add(o);
 const dir=cubeDirection(face,u0+size/2,v0+size/2);
 return {face,level,u0,v0,size,mesh:o,dir,center:dir.clone().multiplyScalar(r),children:[],splitAt:0,trees:null}
}
const freeTrees=(world,tile)=>{world.group.remove(tile.trees);tile.trees.children.forEach(o=>o.dispose&&o.dispose());tile.trees=null};
// Distant forest, drawn from the same tree list that is harvested near the player.
const farTreeMat=airify(new T.MeshStandardMaterial({vertexColors:true,roughness:.9,flatShading:true}),5,sh=>{
 sh.vertexShader='uniform float patchR;\n'+sh.vertexShader.replace('#include <project_vertex>','vec4 tO=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);if(length(tO.xyz)<patchR)transformed*=0.;\n#include <project_vertex>')
  .replace('aW=(modelMatrix*vec4(transformed,1.)).xyz','aW=tO.xyz')});
function tileTrees(world,tile){
 const L=treeList(tile.face,Math.round((tile.u0+1)*256),Math.round((tile.v0+1)*256)).filter(t=>(G.view||t.k%2)&&!S.cut?.[t.key]&&!treeOnDeck(t)),g=new T.Group(),m=new T.Matrix4(),q=new T.Quaternion(),up=new V(0,1,0),r1=new T.Quaternion();
 for(let k=0;k<TREES.length;k++){const l=L.filter(t=>t.kind==k);if(!l.length)continue;const o=new T.InstancedMesh(G.leaf?TREE_LODS[1][k]:FAR_TREES[k],farTreeMat,l.length);o.frustumCulled=false;
  l.forEach((t,i)=>{q.setFromUnitVectors(up,t.d).multiply(r1.setFromAxisAngle(up,t.rot));m.compose(t.d.clone().multiplyScalar(R_EARTH+t.h-.25),q,new V(1,1,1).multiplyScalar(t.size*(G.view?1:1.2)));o.setMatrixAt(i,m)});o.userData.keys=l.map(t=>t.key);g.add(o)}
 world.group.add(g);return g
}
function hideFarTree(key){const zero=new T.Matrix4().makeScale(0,0,0);terrainWorlds.Earth.group.traverse(o=>{const i=o.userData.keys?o.userData.keys.indexOf(key):-1;if(i>=0){o.setMatrixAt(i,zero);o.instanceMatrix.needsUpdate=true}})}
function makeTerrainWorld(name,r){
 const group=new T.Group();spaceRoot.add(group);
 const world={name,r,group,roots:[],active:[],queue:[],forests:[]};
 for(let f=0;f<6;f++)world.roots.push(makeTerrainTile(world,f,0,-1,-1,2));
 return world
}
const terrainWorlds=perWorld((name,w)=>makeTerrainWorld(name,w.r));
let terrainFrame=0;const viewCone=new T.Frustum(),viewM=new T.Matrix4(),ball=new T.Sphere();
const inView=(p,r)=>{ball.center.copy(p);ball.radius=r;return viewCone.intersectsSphere(ball)};
function disposeTerrainBranch(world,tile){
 for(const child of tile.children)disposeTerrainBranch(world,child);
 world.group.remove(tile.mesh);tile.mesh.geometry.dispose();if(tile.trees)freeTrees(world,tile)
}
function updatePlanetTerrain(eye,t){
 terrainFrame++;viewCone.setFromProjectionMatrix(viewM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));const near=[1.2,1.45,1.7,2.1][G.view],treesTo=[280,480,750,1050][G.view],mpos=moonState(t).p;
 terrainWorlds.Moon.group.position.copy(mpos);globes.Moon.position.copy(mpos);
 for(const w of EXTRAS){const p=addedState(w,t).p;terrainWorlds[w.name].group.position.copy(p);globes[w.name].position.copy(p);halos[w.name]?.position.copy(p)}
 for(const world of Object.values(terrainWorlds)){
  const c=eye.clone().sub(world.group.position),dist=c.length(),up=c.clone().normalize(),far=dist>world.r*3,splitAt=near*(1+([1,1.4,1.9,2.6][G.orbit||0]-1)*smooth(150,600,dist-world.r));
  globes[world.name].visible=far;world.group.visible=!far;if(far)continue;
  const horizon=Math.acos(Math.min(1,(world.r-40)/Math.max(world.r-39,dist)));
  for(const tile of world.active)tile.mesh.visible=false;for(const g of world.forests)g.visible=false;
  world.active=[];world.queue=[];world.forests=[];
  const visit=tile=>{
   const angle=Math.acos(Math.max(-1,Math.min(1,tile.dir.dot(up)))),extent=Math.min(Math.PI,1.1/Math.pow(2,tile.level));
   if(angle>horizon+extent+.12)return;
   const d=c.distanceTo(tile.center),span=world.r*tile.size;
   if(tile.level==9&&world.name=='Earth'&&d<treesTo&&!far){if(!tile.trees&&world.budget>0){world.budget--;tile.trees=tileTrees(world,tile)}if(tile.trees){tile.trees.visible=inView(toScene(tile.center.clone().add(world.group.position)),180);world.forests.push(tile.trees)}}
   if(tile.level<(world.name=='Earth'?terrainMaxLevel+3:terrainMaxLevel)&&d<span*splitAt){
    tile.splitAt=terrainFrame;
    if(tile.children.length<4)world.queue.push({tile,priority:d/span});
    else{for(const child of tile.children)visit(child);return}
   }
   tile.mesh.visible=true;world.active.push(tile)
  };
  world.budget=1;world.roots.forEach(visit);
  world.queue.sort((a,b)=>b.tile.size-a.tile.size||a.priority-b.priority);
  // A few tiles per frame. Parents stay visible until their children are ready.
  const deadline=performance.now()+5;
  for(const {tile} of world.queue){
   while(tile.children.length<4&&performance.now()<deadline){
    const i=tile.children.length,half=tile.size/2;
    tile.children.push(makeTerrainTile(world,tile.face,tile.level+1,tile.u0+(i%2)*half,tile.v0+(i>>1)*half,half))
   }
   if(performance.now()>=deadline)break
  }
  if(terrainFrame%120==0){const trim=tile=>{
   if(tile.children.length&&terrainFrame-tile.splitAt>900){for(const child of tile.children)disposeTerrainBranch(world,child);tile.children=[];return}
   for(const child of tile.children)trim(child)};world.roots.forEach(trim)}
 }
}
// Clouds: one shell, seen from below while walking and from above in orbit.
function cloudTexture(){
 const c=document.createElement('canvas');c.width=FINE?1024:512;c.height=c.width/2;
 const ctx=c.getContext('2d'),im=ctx.createImageData(c.width,c.height);
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
  const a=x/c.width*Math.PI*2,b=y/c.height*Math.PI,X=-Math.sin(b)*Math.cos(a),Y=Math.cos(b),Z=Math.sin(b)*Math.sin(a);
  const warp=noise3(X*4+9,Y*4,Z*4)*1.6,h=fbm(X*6+warp,Y*8+4+warp,Z*6-3),v=Math.max(0,Math.min(1,(h-.44)*3.2));
  im.data.set([v*255,v*255,v*255,255],(y*c.width+x)*4)
 }ctx.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
const CLOUD_ALT=190;
const clouds=new T.Mesh(new T.SphereGeometry(E.r+CLOUD_ALT,160,100),new T.ShaderMaterial({
 transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,defines:{AIR_N:6},
 uniforms:airUniforms({map:{value:cloudTexture()},time:U.time}),
 vertexShader:'#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec2 vUv;varying vec3 aW,cN;void main(){vUv=uv;cN=mat3(modelMatrix)*normal;vec4 w=modelMatrix*vec4(position,1.);aW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;\n#include <logdepthbuf_vertex>\n}',
 fragmentShader:'#include <common>\n#include <logdepthbuf_pars_fragment>\n'+AIR_GLSL+`
uniform sampler2D map;uniform float time;varying vec2 vUv;varying vec3 aW,cN;
void main(){
 #include <logdepthbuf_fragment>
 float base=texture2D(map,vUv).r;
 float d1=texture2D(map,vUv*vec2(9.,9.)+time*.0006).r,d2=texture2D(map,vUv*vec2(37.,37.)-time*.0011).r;
 float a=smoothstep(.16,.8,base*.95+(d1-.4)*.42+(d2-.4)*.2);
 vec3 rel=aW-aCam;float dist=length(rel);a*=smoothstep(15.,110.,dist)*.93;if(aR<6285.)a*=1.-smoothstep(1000.,1900.,dist);
 if(a<.004)discard;
 float mu=dot(normalize(cN),sd),lit=smoothstep(-.14,.25,mu);
 vec3 warm=mix(vec3(1.25,.62,.34),vec3(1.),smoothstep(0.,.35,mu));
 float thick=.72+.28*(1.-base*.75);
 vec3 L,Tr,col=warm*lit*thick*1.3+vec3(.005,.008,.016);
 airMarch(rel/dist,dist,L,Tr);
 gl_FragColor=vec4(col*Tr+L,a);
 #include <tonemapping_fragment>
 #include <encodings_fragment>
}`}));clouds.rotation.x=Math.PI/2;clouds.renderOrder=2;spaceRoot.add(clouds);
// How finely the air is worked out, which every pixel of the sky pays for.
function airSteps(){const n=G.clouds>1?2:G.fine?1:0;for(const [m,s] of [[sky.material,[8,10,14]],...Object.values(tileMats).map(m=>[m,[4,5,7]]),[farTreeMat,[3,4,5]],[clouds.material,[3,4,6]]])if(m.defines.AIR_N!=s[n]){m.defines.AIR_N=s[n];m.needsUpdate=true}}
airSteps();
// Structures standing on the world you are not currently standing on.
const farBases=new T.Group();spaceRoot.add(farBases);let farBaseSig='';
function updateFarBases(t){
 // With more than two worlds, the nearest other one that has something on it.
 let other=moon?0:1;if(EXTRAS.length){const eye=toInertial(cam.position),used=new Set(S.placed.filter(e=>e[8]).map(e=>e[5]||0));let best=1/0;WORLDS.forEach((w,i)=>{if(i==here||!used.has(i))return;const d=bodyState(w.name,t).p.distanceTo(eye)-w.r;if(d<best){best=d;other=i}})}
 const b=bodyState(WORLDS[other].name,t);farBases.position.copy(b.p);
 const list=S.placed.filter(e=>(e[5]||0)==other&&e[8]),sig=other+'|'+list.length;if(sig==farBaseSig)return;farBaseSig=sig;
 while(farBases.children.length)farBases.remove(farBases.children[0]);
 for(const e of list){const g=make(e[0]);tiltPart(g,e[10]||0);if(SHIP.includes(e[0]))tintShip(g,e[7]);g.traverse(o=>{if(o.isLight)o.visible=false});g.position.fromArray(e[8]);g.quaternion.fromArray(e[9]);farBases.add(g)}
}
const globalOf=e=>e[8]?new V().fromArray(e[8]):new V(e[1],e[2]+WORLDS[e[5]||0].r,e[3]).applyQuaternion(new T.Quaternion().fromArray(S.frames?.[WORLDS[e[5]||0].name]||[0,0,0,1]));
let baseCache=null,baseSig='';
function baseList(){
 const sig=S.placed.length+globeKey()+frame.x.toFixed(4)+frame.z.toFixed(4)+frame.y.toFixed(4);if(baseCache&&sig==baseSig)return baseCache;baseSig=sig;
 const out=[],n={};
 for(const e of S.placed){if(e[11]||SHIP.includes(e[0])||RUNWAY.includes(e[0]))continue;const body=WORLDS[e[5]||0].name,p=globalOf(e);
  let c=out.find(c=>c.body==body&&c.p.distanceTo(p)<110);if(!c)out.push(c={body,p,count:0,station:false});c.count++;if(e[0]=='tracking station')c.station=true}
 for(const c of out)c.name=(c.body=='Earth'?'Base ':c.body+' base ')+(n[c.body]=(n[c.body]||0)+1);
 return baseCache=out
}
function parkedList(){
 const out=[],moving=new Set((air?air.set:[]).map(o=>o.userData.e));
 for(const e of S.placed){if(moving.has(e)||e[11]||!(engineSpec[e[0]]||e[0]=='propeller'||kin(e[0])=='probe core'||isHelm(e[0])))continue;
  const body=WORLDS[e[5]||0].name,p=globalOf(e);if(!out.some(c=>c.body==body&&c.p.distanceTo(p)<12))out.push({body,p,name:isHelm(e[0])?'Boat':'Parked craft'})}
 return out
}
// Floating labels over bases, vehicles and the station while flying.
const baseLabels=document.createElement('div');baseLabels.id='labels';document.body.appendChild(baseLabels);
// On the map a low orbit seen from above lies just behind the planet's edge, so there only the far side counts as hidden.
function hiddenByPlanet(from,to,t,map=false){
 const d=to.clone().sub(from),L=d.length();d.normalize();
 for(const b of WORLDS.map(w=>bodyState(w.name,t))){const m=b.p.clone().sub(from),k=m.dot(d);if(k>0&&k<L&&m.lengthSq()-k*k<(b.r-15)**2&&(!map||L-k>b.r*.55||m.lengthSq()-k*k<(b.r*.8)**2))return true}
 return false
}
const kmText=d=>d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km';
// Low over a world, places past the horizon are shown on the horizon, in the direction to fly.
function overHorizon(f,b,p){
 const me=f.p.clone().sub(b.p),d=me.length(),up=me.clone().multiplyScalar(1/d),to=p.clone().sub(b.p),u=to.clone().normalize(),arc=u.angleTo(up)*b.r;
 const side=u.addScaledVector(up,-u.dot(up));if(side.length()<1e-6)return null;const dip=Math.acos(Math.min(1,b.r/Math.max(b.r,d)));
 return [f.p.clone().addScaledVector(side.normalize(),900*Math.cos(dip)).addScaledVector(up,-900*Math.sin(dip)),arc]
}
// ---- What a craft is for, and when its marker shows. Both are the player's choice. The type is only a label, except that debris can be hidden on the map.
const CRAFT_TYPES={Probe:'◆',Satellite:'✦',Relay:'✧',Lander:'▾',Rover:'●',Ship:'◈',Station:'■',Plane:'✈',Booster:'▮',Debris:'·'},MARKS=['auto','always','never'],MARK_TEXT={auto:'Automatic',always:'Always visible',never:'Never visible'};
const typeOf=v=>Object.hasOwn(CRAFT_TYPES,v.type||'')?v.type:v.kind=='debris'?'Debris':v.plane?'Plane':v.kind=='crew'?'Ship':v.kind=='probe'?'Probe':'',craftIcon=v=>CRAFT_TYPES[typeOf(v)]||'◆',isJunk=v=>typeOf(v)=='Debris',junkHidden=v=>!!S.hideJunk&&isJunk(v)&&v!==fly&&mapFocus!=v.id;
// Bases and runways are numbered anew when one goes away, so their choice is kept by where they stand. All boats share one choice, and so do all parked craft.
const spotOf=m=>{if(!m.count&&!m.ends)return null;const k=m.ends?'runway':'base';let best=null,d=110;for(const s of Array.isArray(S.spots)?S.spots:[])if(s&&s.k==k&&s.b==m.body&&Array.isArray(s.p)){const q=m.p.distanceTo(new V().fromArray(s.p));if(q<d){d=q;best=s}}return best};
const markFor=(key,v)=>{const named=n=>S.marks&&typeof S.marks=='object'?S.marks[n]:'',m=v?v.mark:key?.name?spotOf(key)?.m||named(key.name):named(key);return MARKS.includes(m)?m:'auto'};
// On the map a hidden thing still shows while it is chosen, flown or the target.
const offMap=(id,key,v)=>markFor(key,v)=='never'&&!(id&&(mapFocus==id||fly?.id===id||fly?.target==id));
function setMark(key,m){
 if(key?.name){if(key.count||key.ends){const old=spotOf(key);S.spots=(Array.isArray(S.spots)?S.spots:[]).filter(s=>s!==old);if(m!='auto')S.spots.push({k:key.ends?'runway':'base',b:key.body,p:key.p.toArray().map(n=>+n.toFixed(1)),m});m='auto'}key=key.name}
 S.marks=S.marks&&typeof S.marks=='object'?S.marks:{};if(m=='auto')delete S.marks[key];else S.marks[key]=m;save()}
const labelKind=c=>c=='base'||c=='runway'||c=='job'?c:c=='debris'||c=='eva'||c=='station'?'':'craft';
function showLabels(f){
 const eye=toInertial(cam.position),items=[],walk=f?null:walkMarkers(),show=true;if(!f&&(!walk||open||$('smelt').style.display=='block')){baseLabels.style.display='none';return}
 if(walk)for(const w of walk)items.push(w);else{
  const b=nearBody(f),me=f.p.clone().sub(b.p),low=me.length()-b.r<3000,here=[];
  const at=(m,p,text,cls,min=25,own=null)=>{const how=markFor(m,own),always=how=='always';if(how=='never'||!always&&!show)return;const w=bodyState(m.body,f.t),q=p.clone().add(w.p),d=q.distanceTo(f.p);if(d<min||d>720000&&!always)return;
   if(!hiddenByPlanet(eye,q,f.t))return items.push([q,text,cls,d,always]);if(!low||m.body!=b.name){if(always)items.push([q,text,cls,d,always]);return}const o=overHorizon(f,b,q);if(o)items.push([o[0],text,cls,o[1],always])};
  for(const r of runwayList()){const e=r.ends.map(e=>e.distanceTo(me)),n=r.body==b.name&&e[1]<e[0]?1:0;at(r,r.ends[n],'▬ '+r.name+' ('+r.length+' m)','runway',60)}
  for(const m of baseList())at(m,m.p,'▲ '+m.name,'base');
  for(const m of parkedList())at(m,m.p,'◆ '+m.name,'parked');
  for(const v of vehicles)if(v!==f){const how=markFor(0,v),always=how=='always';if(how=='never'||!always&&!show)continue;if(v.phase!='Flight'&&v.rel&&(always||!isJunk(v)))at(v,v.rel,craftIcon(v)+' '+v.name,v.kind,25,v);else{const d=v.p.distanceTo(f.p);if(d>(f.kind=='eva'?6:25)&&(always||d<720000&&!hiddenByPlanet(eye,v.p,f.t)))items.push([v.p,craftIcon(v)+' '+v.name,v.kind,d,always])}}
  if(S.station?.length){const how=markFor('Station'),always=how=='always',p=stationState(f.t).p,d=p.distanceTo(f.p);if(how!='never'&&(always||show)&&d>25&&(always||d<720000&&!hiddenByPlanet(eye,p,f.t)))items.push([p,'■ Station','station',d,always])}
  if(Net.on){const L=[];mpLabels(L);for(const [p,text,cls] of L){const d=p.distanceTo(f.p);if(d>(f.kind=='eva'?6:25)&&d<90000&&!hiddenByPlanet(eye,p,f.t))items.push([p,text,cls,d])}}
 }
 // The nearest base, runway and craft that are out of view get an arrow at the edge of the screen.
 const edge={},spots=items.map(([p,text,cls,dist,always])=>{
  const v=toScene(p).applyMatrix4(cam.matrixWorldInverse),front=v.z<0,z=Math.max(1e-3,Math.abs(v.z)),t=Math.tan(cam.fov*Math.PI/360),x=v.x/(z*t*cam.aspect),y=v.y/(z*t),seen=front&&Math.abs(x)<=.97&&Math.abs(y)<=.97,k=labelKind(cls);
  if(!seen&&k&&(!f||k!='craft')&&!(edge[k]?.dist<=dist))edge[k]={dist,text};return {x,y,front,seen,text,cls,dist,k,always}});
 let n=0;const used=[],W=innerWidth,Hh=innerHeight;
 for(const o of spots){
  let text=o.text+' · '+kmText(o.dist),x=o.x,y=o.y,shift='';
  if(!o.seen){if(!o.always&&(edge[o.k]?.text!==o.text||edge[o.k].dist!==o.dist))continue;
   if(!o.front){x=(x<0?-1:1)*Math.max(1,Math.abs(x));y=Math.max(-.4,Math.min(.4,y))}const m=Math.max(Math.abs(x)/.96,Math.abs(y)/.62,1e-6);if(!o.front||m>1){x/=m;y/=m}
   if(Math.abs(x)>.9){text=x<0?'◀ '+text:text+' ▶';if(x>0)shift=' translateX(-100%)'}else{text=(y<0?'▼ ':'▲ ')+text;shift=' translateX(-50%)'}}
  let el=baseLabels.children[n++];if(!el)baseLabels.appendChild(el=document.createElement('small'));
  el.style.display='';const cls=o.cls+(o.seen?'':' edge');if(el.className!==cls)el.className=cls;const sx=(x+1)*W/2;let sy=(1-y)*Hh/2;while(used.some(u=>Math.abs(u[0]-sx)<150&&Math.abs(u[1]-sy)<16))sy-=16;used.push([sx,sy]);el.style.transform=`translate(${sx}px,${sy}px)${shift}`;if(el.textContent!==text)el.textContent=text
 }
 for(;n<baseLabels.children.length;n++)baseLabels.children[n].style.display='none';baseLabels.style.display='block'
}
// ---- Everything in flight shows as a bright dot in the sky, brighter at night and when it is near.
const SKY_DOTS=48,skyDots=(()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(SKY_DOTS*3),3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(SKY_DOTS*3),3));g.setDrawRange(0,0);
 const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),h=x.createRadialGradient(16,16,0,16,16,16);h.addColorStop(0,'#fff');h.addColorStop(.42,'#fff');h.addColorStop(.62,'#777');h.addColorStop(1,'#000');x.fillStyle=h;x.fillRect(0,0,32,32);
 const o=new T.Points(g,new T.PointsMaterial({size:8*Math.min(2,devicePixelRatio||1),sizeAttenuation:false,map:new T.CanvasTexture(c),vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false}));o.frustumCulled=false;o.renderOrder=6;o.visible=false;sc.add(o);return o})();
function drawSkyDots(){
 const eye=toInertial(cam.position),t=fly?fly.t:spaceClock,b=nearBody({p:eye,t}),up=eye.clone().sub(b.p).normalize(),day=airy(b)?smooth(-.12,.18,sunDirAt(eye,t).dot(up))*(1-smooth(SKY_H*.3,SKY_H,eye.distanceTo(b.p)-b.r)):0,P=skyDots.geometry.attributes.position,C=skyDots.geometry.attributes.color;let n=0;
 const add=(p,rgb,near)=>{if(n>=SKY_DOTS)return;const d=p.distanceTo(eye);if(d<near||hiddenByPlanet(eye,p,t))return;const q=toScene(p),k=1.5*smooth(near,near*2.5,d)*(1-.45*day)*Math.max(.35,1.25-Math.log10(Math.max(1000,d)/1000)*.4);P.setXYZ(n,q.x,q.y,q.z);C.setXYZ(n,rgb[0]*k,rgb[1]*k,rgb[2]*k);n++};
 if(!(fly&&viewOf(fly).cabin)){if(S.station?.length&&markFor('Station')!='never')add(stationState(t).p,[1,.97,.85],250);
 for(const v of vehicles)if(v!==fly&&v.phase=='Flight'&&!isJunk(v)&&markFor(0,v)!='never')add(v.p,[1,1,1],120);if(Net_on())for(const g of ghosts.values())if(g.live&&g.phase=='Flight'&&g.kind!='debris'&&g.kind!='eva')add(g.p,[.75,.9,1],120);for(const v of vehicles)if(v!==fly&&v.phase=='Flight'&&isJunk(v)&&markFor(0,v)!='never')add(v.p,[.5,.42,.34],120)}
 skyDots.visible=n>0;skyDots.geometry.setDrawRange(0,n);P.needsUpdate=C.needsUpdate=true
}
const flightUI=document.createElement('div');flightUI.id='flightUI';flightUI.className='p';
flightUI.innerHTML='<b id="flightName"></b><button id="renameBtn" title="Name, type and marker" aria-label="Name, type and marker">✎</button><div id="gauges"></div><small id="flightRead"></small><small id="navRead"></small><div id="heat"><i></i><span></span></div><small id="notice"></small>';
document.body.appendChild(flightUI);$('renameBtn').onclick=e=>{e.currentTarget.blur();openRename(fly)};
const read=$('flightRead'),noticeEl=$('notice');
let noticeTimer=0;
// Hints name keys. On a touch screen they name the button to press instead.
const TOUCH_WORDS=[[/Press L for auto orbit, or Space to start/,'Press Auto orbit, or Launch to start'],[/Press L for auto orbit/g,'Press Auto orbit'],[/press 3, burn until Low says ground, then press O/,'choose Retrograde in SAS modes, burn until Low says ground, then press Auto land'],[/Press Z for full throttle, then hold [WS] above 50 m\/s\. O lands it for you/,'Slide the throttle to the top, then push the stick up above 50 m/s. Auto land lands it for you'],[/press Z for full throttle, then hold [WS] above 50 m\/s/,'slide the throttle to the top, then push the stick up above 50 m/s'],[/WASD moves you, Shift goes up and C down\. Press R beside the ship to repair or change it, and F to climb back in/,'The stick moves you, Up and Down do the rest. Press Work on the ship beside it to repair or change it, and Climb in to go back'],[/W climbs up, S climbs down, G lets go/,'Push the stick up or down to climb. Let go releases the ladder'],[/([Pp])ress F near a ship/g,'$1ress Climb in near a ship'],[/([Pp])ress F to get (back )?in/g,'$1ress Launch to get $2in'],[/([Pp])ress F to get out/g,'$1ress Get out'],[/([Pp])ress G /g,'$1ress Dock '],[/with Z\b/g,'with Deconstruct'],[/click or press E to recover it/,'press Use to recover it'],[/Press Space to start the engines, or B to cancel\./,'Press Launch to start the engines.'],[/Press Space to ignite the motor/,'Press Launch to ignite the motor'],[/([Pp])ress Space\b/g,'$1ress Stage'],[/([Pp])ress Enter\b/g,'$1ress Exit seat'],[/([Pp])ress B to go back to your base/g,'$1ress Back to ground to go to your base'],[/([Pp])ress \] to warp/g,'$1ress Warp + to warp'],[/, or B to go back/g,', or Back to ground to go back'],[/X cuts them/g,'Slide the throttle down to stop them'],[/P disarms it/g,'Parachute disarms it'],[/with E\b/g,'with Use'],[/Shift up, C down, J off/g,'hold Up or Down'],[/([Pp])ress R\b/g,'$1ress Transfer']];
function touchText(t){if(!document.body.classList.contains('touch')||typeof t!='string')return t;for(const [a,b] of TOUCH_WORDS)t=t.replace(a,b);return t}
function notify(message){
 message=touchText(message); noticeEl.textContent=message;$('mapNote').textContent=mapOpen?message:'';clearTimeout(noticeTimer);
 noticeTimer=setTimeout(()=>noticeEl.textContent=$('mapNote').textContent='',5000);if(!fly)say(message)
}
const warps=[1,2,4,8,16,32,64,128,256,1024,4096,16384],targetList=()=>[...WORLDS.map(w=>w.name).filter(worldKnown),...(S.station?.length?['Station']:[]),...vehicles.filter(v=>v!==fly&&v.kind!='debris').map(v=>v.id),...(Net.on?friendCraft().map(g=>g.key):[])];
// Navigation target: a planet, the Moon, the station port, or another vehicle.
function targetState(f){
 const v=f.target&&vehicles.find(v=>v.id===f.target&&v!==f);if(v)return {name:v.name,p:v.p,v:v.v};const mg=Net.on&&ghostById(f.target);if(mg)return mateTarget(f,mg);
 if(f.target=='Station'&&S.station?.length)return {name:'Station',...stationPort(f.t)};
 if(!isWorld(f.target))f.target='Earth';return bodyState(f.target,f.t)
}
function setTarget(id){if(!canControl())return;fly.target=id;notify('Target set to '+targetState(fly).name)}
// Stability modes: [id, label, key]. The craft turns to the direction and keeps following it.
const HOLDS=[['','Hold steady','1'],['prograde','Prograde','2'],['retrograde','Retrograde','3'],['normal','Normal','4'],['antinormal','Anti-normal','5'],['radialout','Radial out','6'],['radialin','Radial in','7'],['target','Target','8'],['antitarget','Anti-target','9'],['match','Match speed','0'],['node','Planned burn','']];
function holdDirection(f,mode){
 if(mode=='node'){if(!f.node)return null;const w=planned(f).push;return w.length()<.05?null:w.normalize()}
 const b=nearBody(f),up=f.p.clone().sub(b.p).normalize(),vel=f.v.clone().sub(b.v),speed=vel.length(),dir=new V();
 if(mode=='target'||mode=='antitarget'||mode=='match'){
  const t=targetState(f);
  if(mode=='match'){dir.copy(t.v).sub(f.v);return dir.length()<.15?null:dir.normalize()}
  dir.copy(t.p).sub(f.p);if(dir.length()<1)return null;return dir.normalize().multiplyScalar(mode=='target'?1:-1)
 }
 const radial=mode=='radialout'||mode=='radialin';
 if(speed<.5&&!radial)return null;
 if(speed>=.5)vel.multiplyScalar(1/speed);
 if(mode=='prograde'||mode=='retrograde')return vel.multiplyScalar(mode=='prograde'?1:-1);
 if(radial){dir.copy(up);if(speed>=.5)dir.addScaledVector(vel,-up.dot(vel));if(dir.lengthSq()<.01)dir.copy(up);return dir.normalize().multiplyScalar(mode=='radialout'?1:-1)}
 dir.copy(up).cross(vel);if(dir.lengthSq()<1e-4)return null;return dir.normalize().multiplyScalar(mode=='normal'?1:-1)
}
function setHold(mode){
 if(!canControl())return;const f=fly,h=HOLDS.find(h=>h[0]==mode);cancelAuto();f.sas=true;f.hold=mode||null;
 if(f.power<=0){notify('No power left to turn the craft');return}
 notify(!mode?'Holding steady':f.chute=='open'?h[1]+' selected, but the parachute is steering':h[1]+' selected'+(['target','antitarget','match'].includes(mode)?' · '+targetState(f).name:'')+(!grounded(f)&&!holdDirection(f,mode)?' · waiting for enough speed':''))
}
// Debris can be watched but never commanded.
function canControl(){if(!fly)return false;if(fly.kind=='debris'){notify('This is debris. You can view it, but not control it');return false}if(fly.kind=='eva'){notify('You are outside the ship');return false}if(fly.unguided){notify('A sounding rocket has no guidance. It flies where it was pointed');return false}const why=ctrlLoss(fly);if(why){notify(why);return false}return true}
function setThrottle(n){if(!canControl())return;fly.throttle=Math.max(0,Math.min(1,fly.throttle+n))}
const grounded=f=>f.phase=='Pad'||f.phase=='Landed';
function warpStep(n){
 if(Net.on){if(n>0)notify('Time warp is off in multiplayer');return}
 if(!fly)return;
 if(n>0){
  const b=nearBody(fly);
  if(grounded(fly)&&fly.phase=='Pad'||fly.engineThrottle>.01||fly.throttle>.01||new V().fromArray(fly.spin||[0,0,0]).length()>.02||fly.phase=='Flight'&&fly.p.distanceTo(b.p)-b.r<100){
   notify('Time warp needs a coast above 100 m with engines off and rotation stopped');return
  }
  if(airDensity(b,fly.p.distanceTo(b.p)-b.r)>.0005&&fly.phase=='Flight'&&fly.warp>=1){notify('Time warp is limited to ×2 inside the atmosphere');return}
 }
 fly.warp=Math.max(0,Math.min(warps.length-1,fly.warp+n))
}
function cycleTarget(){if(!canControl())return;const L=targetList();setTarget(L[(L.indexOf(fly.target||'Earth')+1)%L.length])}
function collectScience(){
 if(!canControl())return;
 const f=fly;if(!f.set.some(o=>kin(o.userData.id)=='science sensor')){notify('Install a science sensor');return}
 const b=nearBody(f),body=b.name,alt=f.p.distanceTo(b.p)-b.r,band=alt<1500?'Low orbit':'High orbit',key=body+' '+band;
 if(alt<50){notify('Collect data above the surface');return}
 S.scans||={};if(S.scans[key]){notify('Already surveyed '+key);return}
 S.scans[key]=true;S.pendingScience=(S.pendingScience||0)+(body=='Earth'?10:20);
 notify('Survey recorded. Transmit to claim science.');save()
}
function transmitScience(){
 if(!canControl())return;
 if(!fly.has?.antenna){notify('An antenna is required');return}
 if(commMode()&&!inEarshot(fly)&&!signalOf(fly)){notify('No signal to send with. Wait until nothing blocks the way home');return}
 const n=S.pendingScience||0;if(!n){notify('No data to transmit');return}
 S.inv.science+=n;S.pendingScience=0;notify('Transmitted '+n+' science');save()
}
function stationState(t){
 const r=E.r+STATION_ALT,a=t*Math.sqrt(E.mu/r**3)+1.2,v=Math.sqrt(E.mu/r);
 return {p:new V(r*Math.cos(a),r*Math.sin(a),0),v:new V(-v*Math.sin(a),v*Math.cos(a),0),a}
}
// Coasting may take long steps far out, and short ones close to a planet or on the way down to it.
function coastStep(f,b,alt){pullAt(f.p.x,f.p.y,f.p.z,f.t);const top=airy(b)?AIR_TOP+20:PEAKS,r=f.p.clone().sub(b.p),fall=Math.max(.1,-f.v.clone().sub(b.v).dot(r)/r.length());return Math.max(.4,Math.min(400,.03*Math.sqrt(pulled[3]),.15*Math.max(0,alt-top)/fall))}
function gravityAt(p,t){pullAt(p.x,p.y,p.z,t);return new V(pulled[0],pulled[1],pulled[2])}
// ---- Vehicles. Probes, crewed ships and debris all share this one list.
const vehicles=[];
const shipToFlight=new T.Quaternion().setFromAxisAngle(new V(1,0,0),-Math.PI/2),flightToShip=shipToFlight.clone().invert();
const KEEP=['id','name','named','spaced','kind','t','phase','startup','orbitTime','engineThrottle','throttle','spin','target','fuel','propellant','power','heat','ablator','chute','chuteK','origin','sas','plane','climbed','touched','vacant','floating','flown','recover','camIndex','unguided','lit','maxAlt','auto','warp','hold','gear','high','air','node','trip','missing','moored','type','mark','cargo'];
const vec=a=>new V().fromArray(a);
function packVehicle(f){const o={p:f.p.toArray(),v:f.v.toArray(),q:(f.floating&&f.restQ||f.q).toArray(),rel:f.rel?f.rel.toArray():null,body:f.body||null,
 parts:f.set.map(o=>({id:o.userData.id,p:o.position.toArray(),q:o.quaternion.toArray(),c:o.userData.color||null,tilt:o.userData.tilt||0,...(o.userData.burnt?{b:o.userData.burnt}:{}),...(o.userData.st>0?{s:o.userData.st}:{}),...(SOLIDS[o.userData.id]?{g:+grainOf(o).toFixed(4),l:o.userData.lit?1:0}:{})}))};for(const k of KEEP)o[k]=f[k];return o}
// Remembers the last good state of every craft, so that a bad number never ends up in the save.
const soundCraft=f=>Number.isFinite(f.p.x+f.p.y+f.p.z+f.v.x+f.v.y+f.v.z+f.q.x+f.q.y+f.q.z+f.q.w+f.t);
function packSafe(f){try{if(soundCraft(f))return f.good=packVehicle(f)}catch(e){console.error(e)}return f.good||null}
function setCraftAside(f,why){
 const d=f.good,name=f.name;try{if(f===fly)leaveFlight()}catch(e){fly=0;flightUI.style.display='none'}
 if(wreckCam?.f===f)wreckCam.f=null;f.model.removeFromParent?.();removeVehicle(f);if(d)Recover.put(S,'craft',d,why);say(name+' had a problem and was set aside. The rest of the game goes on')
}
// A craft whose numbers broke goes back to where it was at the last save. If that happens again soon, it is set aside.
function checkCraft(t){
 for(const f of [...vehicles]){if(soundCraft(f))continue;const d=f.good;if(!d||t-(f.mended??-1e9)<20){setCraftAside(f,'Its numbers broke');continue}
  const n=bodyNameAt(vec(d.p),d.t),a=bodyState(n,d.t),b=bodyState(n,t);f.mended=t;f.p.fromArray(d.p).sub(a.p).add(b.p);f.v.fromArray(d.v).sub(a.v).add(b.v);f.q.fromArray(d.q).normalize();f.spin=[0,0,0];f.t=t;f.warp=0;f.auto=null;if(!Number.isFinite(f.heat))f.heat=0;if(!Number.isFinite(f.fuel))f.fuel=+d.fuel||0;if(!Number.isFinite(f.power))f.power=+d.power||0;f.shade=f.airSet=null;
  if(f===fly)notify('Something went wrong with the flight, so it went back a few seconds')}
}
function unpackVehicle(d){
 const f={...d,p:vec(d.p),v:vec(d.v),q:new T.Quaternion().fromArray(d.q),rel:d.rel?vec(d.rel):null,set:[],lookX:0,lookY:0};delete f.parts;
 f.model=new T.Group();spaceRoot.add(f.model);
 for(const p of d.parts){const g=make(p.id);tiltPart(g,p.tilt||0);tintShip(g,p.c);g.userData.color=p.c;if(SOLIDS[p.id]){g.userData.grain=Math.max(0,Math.min(1,+(p.g??1)||0));g.userData.lit=!!p.l}if(p.s>0)g.userData.st=Math.min(20,Math.round(+p.s)||0);if(p.b>0){g.userData.burnt=Math.min(1,+p.b||0);sootPart(g)}g.position.fromArray(p.p);g.quaternion.fromArray(p.q);g.traverse(o=>{if(o.isLight)o.visible=false});f.model.add(g);f.set.push(g)}
 restat(f);vehicles.push(f);placeModel(f);return f
}
function removeVehicle(f){spaceRoot.remove(f.model);if(f.canopy)spaceRoot.remove(f.canopy);const i=vehicles.indexOf(f);if(i>=0)vehicles.splice(i,1)}
// Rockets fly nose first. An astronaut in a suit stays upright instead.
const modelQ=f=>f.kind=='eva'?f.q.clone():f.q.clone().multiply(shipToFlight);
function placeModel(f){f.model.position.copy(f.p);f.model.quaternion.copy(modelQ(f))}
// Probe and guidance cores have a small lever, battery and antenna of their own. The separate parts are stronger.
const CORE_CELL=.3,CORE_REACH=.08,CORE_CELLS={'wide probe core':1.5,'wide guidance core':3},CORE_REACHES={'wide probe core':.3,'wide guidance core':1},isCore=id=>['probe core','guidance core'].includes(kin(id)),isCell=id=>isCore(id)||['battery','reserve battery','spaceplane cockpit','space capsule','marine battery','ship engine'].includes(kin(id)),cellSize=id=>id=='ship engine'?10:isCore(id)?CORE_CELLS[id]||CORE_CELL:worth(id),isBattery=o=>isCell(o.userData.id),cellPower=o=>Math.round(100*cellSize(o.userData.id)),isSeat=o=>['pilot seat','cockpit','spaceplane cockpit','space capsule'].includes(kin(o.userData.id)),seatsIn=set=>set.reduce((n,o)=>n+(kin(o.userData.id)=='space capsule'?3:isSeat(o)?1:0),0),eyeOver=o=>kin(o.userData.id)=='space capsule'?CABIN_EYE:.85;
// Only the lowest stage burns: an engine that sits on top of a decoupler waits until that decoupler is gone. Solid motors all light at once.
// A stage plan is a number on each engine and decoupler: the stage that lights it or lets it go. The stage in use is always number 1.
// Without numbers the game works the stages out by itself.
const staged=o=>!!engineSpec[o.userData.id]||isDecoupler(o.userData.id),hasPlan=set=>set.some(o=>o.userData.st>0&&staged(o)),stageOf=o=>o.userData.st||(isDecoupler(o.userData.id)?2:1);
const firing=(set,fits=()=>true,at=1)=>{
 if(hasPlan(set))return set.filter(o=>engineSpec[o.userData.id]&&fits(engineSpec[o.userData.id].fuel)&&stageOf(o)<=at);
 const all=set.filter(o=>engineSpec[o.userData.id]&&fits(engineSpec[o.userData.id].fuel)),D=all.length>1&&!all.some(o=>engineSpec[o.userData.id].fuel=='solid')?set.filter(o=>isDecoupler(o.userData.id)):[];if(!D.length)return all;
 const low=all.filter(e=>!D.some(d=>d.position.y<e.position.y-.2&&Math.hypot(d.position.x-e.position.x,d.position.z-e.position.z)<(BIG[d.userData.id]?2.4:1.2)));return low.length?low:all
};
// Jet engines need air. jetPush and jetRate: how much of the push and of the fuel use is theirs.
function jetShare(L){const J=L.filter(e=>e===engineSpec['jet engine']);if(!J.length)return {jetPush:0,jetRate:0};const s=k=>J.reduce((a,e)=>a+e[k],0)/L.reduce((a,e)=>a+e[k],0);return {jetPush:s('thrust'),jetRate:s('rate')}}
function jetsBreathe(f,on){
 if(!f.jetPush||f.choked===!on)return;f.choked=!on;f.thrust=f.thrustAll*(on?1:1-f.jetPush);f.burnRate=f.rateAll*(on?1:1-f.jetRate);f.accel=f.thrust/(f.mass+(f.extra||0));
 if(!on&&f===fly&&f.throttle>0)notify(f.jetPush>.99?'The air is too thin for the jet engines. They start again lower down':'The jet engines stop in thin air. The others keep burning')
}
function shipStats(set,prop,at=1){
 const kinds=new Set(set.flatMap(o=>[engineSpec[o.userData.id]?.fuel,tankSpec[o.userData.id]?.fuel]).filter(Boolean)),fits=k=>kinds.size<2||!prop||k==prop;
 const engines=firing(set,fits,at).map(o=>engineSpec[o.userData.id]),n=k=>set.reduce((a,o)=>a+(kin(o.userData.id)==k?worth(o.userData.id):0),0);
 // Only a craft without full-size engines can weigh less than the smallest rocket.
 const mass=Math.max(set.some(o=>SMALL[o.userData.id])&&!set.some(o=>engineSpec[o.userData.id]&&!SMALL[o.userData.id])?.1:1,set.reduce((a,o)=>a+partUnits(o.userData.id),0)/8),thrust=engines.reduce((a,e)=>a+e.thrust,0);
 return {mass,engines:engines.length,accel:thrust/mass,burnRate:engines.reduce((a,e)=>a+e.rate,0),chutes:n('parachute')+n('instrument nose'),capacity:Math.round(set.filter(isBattery).reduce((a,o)=>a+cellPower(o),0)),solar:n('solar panel')+n('solar array'),
  tank:set.reduce((a,o)=>{const t=tankSpec[o.userData.id];return a+(t&&fits(t.fuel)?t.cap:0)},0),shields:n('heat shield')+n('wide heat shield')*2,wings:set.reduce((a,o)=>a+(LIFT[o.userData.id]?.[0]||0),0)/2+n('tailplane')*.3+n('wing panel')/6,brakes:n('air brake'),...jetShare(engines),airShare:n('hybrid engine')?n('hybrid engine')*engineSpec['hybrid engine'].rate/engines.reduce((a,e)=>a+e.rate,0):0}
}
// What each engine really pushes against. push and twist stay empty for a craft whose engines all point straight back.
const STRAIGHT=new V(0,0,-1);
function pushOf(o){const back=BACK_ENGINES.includes(o.userData.id);return new V(0,back?0:1,back?-1:0).applyQuaternion(turnQ(o.userData.tilt)).applyQuaternion(o.quaternion).applyQuaternion(shipToFlight)}
function aimEngines(f){
 const L=firing(f.set,k=>k==(f.propellant||'fuel'));f.push=f.twist=null;for(const o of f.set)if(o.userData.flame)o.userData.idle=!L.includes(o);
 const has=(...k)=>f.set.some(o=>k.includes(kin(o.userData.id))),sp=has('spaceplane cockpit'),cab=has('space capsule');
 f.has={brain:f.set.some(isSeat)||has('probe core','guidance core'),lever:sp||cab||has('control lever')||f.set.some(o=>isCore(o.userData.id)),firm:sp||cab||has('control lever'),antenna:sp||cab||has('antenna')||f.set.some(o=>isCore(o.userData.id)),dish:sp||has('antenna'),oxygen:sp||cab||has('oxygen pump'),fins:has('fins'),gear:has('landing gear','heavy landing gear'),heavy:has('heavy landing gear')};
 if(f.plane){const cab=f.set.find(o=>kin(o.userData.id)=='spaceplane cockpit'),S_=f.set.filter(o=>!cab||o.quaternion.angleTo(cab.quaternion)<=.15),w=s=>S_.reduce((a,o)=>{const q=LIFT[o.userData.id];return a+(q&&q[1]==s?q[0]:0)},0),l=w(-1),r=w(1);f.wings=(l+r)/2+S_.filter(o=>o.userData.id=='tailplane').length*.3+f.set.filter(o=>o.userData.id=='wing panel').length/6;f.lean=Math.abs(l-r)<.01?0:l-r;f.tailless=!S_.some(o=>TAILS.includes(o.userData.id))}
 if(f.unguided&&!L.some(o=>o.userData.tilt)||!L.length||L.every(o=>pushOf(o).dot(STRAIGHT)>.98))return;
 const sum=new V(),turn=new V(),mid=new V();let m=0,all=0;for(const o of f.set){const u=partUnits(o.userData.id);mid.addScaledVector(o.position,u);m+=u}mid.multiplyScalar(1/Math.max(1,m));
 for(const o of L){const T0=engineSpec[o.userData.id].thrust,d=pushOf(o).multiplyScalar(T0);all+=T0;sum.add(d);turn.add(o.position.clone().sub(mid).applyQuaternion(shipToFlight).cross(d))}
 f.push=sum.multiplyScalar(1/all);f.twist=turn.multiplyScalar(.25/(f.mass*Math.max(1,f.set.length/4))).clampLength(0,2.5)
}
// Why nobody can steer this craft right now, or '' when it obeys.
// ---- Signals. A craft without a pilot needs a path of radio links back to Earth, a tracking station or the station's control room.
// S.comm: 1 (or nothing) all of Earth listens, 2 only your own tracking stations listen, 0 signals are not needed.
const commMode=()=>S.comm??1,ANTENNA=384000,antennas=f=>f.set.reduce((a,o)=>a+(kin(o.userData.id)=='antenna'?worth(o.userData.id):0),0)||(f.has?.dish?1:f.has?.antenna?Math.max(CORE_REACH,...f.set.map(o=>CORE_REACHES[o.userData.id]||0)):0);
let net=null;
function signalNet(){
 const t=mapTime(),now=performance.now();if(net&&net.mode==commMode()&&net.n==vehicles.length&&net.fly===fly&&(now-net.at<250&&Math.abs(t-net.t)<1||net.t==t&&net.p.equals(fly?fly.p:net.p)&&now-net.at<250))return net;
 const L=[],W=WORLDS.map(w=>[bodyState(w.name,t).p,w.r]),best=S.placed.reduce((m,e)=>e[0]=='tracking station'&&!e[11]?Math.max(m,e[12]?.tier==2?1.2e9:1250000):m,0),src=(name,p,R,own)=>L.push({name,p,R,own,q:1,ok:true});
 if(commMode()!=2)src('Earth',new V(),Math.max(1250000,best),0);
 for(const b of baseList())if(b.station&&(commMode()==2||b.body!='Earth')){const w=bodyState(b.body,t);src(b.name,b.p.clone().setLength(Math.max(b.p.length(),w.r)+15).add(w.p),best,-1)}
 if(S.station?.length&&controlRoom())src('Station',stationState(t).p,1250000,-1);
 for(const v of vehicles)if(v.kind!='debris'&&v.kind!='eva'&&!v.unguided&&v.power>0&&antennas(v))L.push({name:v.name,id:v.id,p:v.p,R:ANTENNA*antennas(v),own:-1,q:0,ok:false});
 const clear=(a,b)=>{const d=b.p.clone().sub(a.p),l2=d.lengthSq();for(let i=0;i<W.length;i++){if(a.own===i||b.own===i)continue;const c=W[i][0].clone().sub(a.p),k=Math.max(0,Math.min(1,c.dot(d)/l2));if(c.addScaledVector(d,-k).length()<W[i][1]*.99)return false}return true};
 // The strongest path wins. A path is as strong as its weakest link.
 const open=L.filter(n=>n.ok);while(open.length){open.sort((a,b)=>b.q-a.q);const a=open.shift();a.done=true;for(const b of L){if(b.done||!b.id)continue;const d=Math.max(0,a.p.distanceTo(b.p)-(a.own===0?E.r:0)),x=d/Math.sqrt(a.R*b.R);if(x>=1)continue;const q=Math.min(a.q,(1-x)**2*(1+2*x))*(a.id?.999:1);if(q>b.q&&clear(a,b)){b.q=q;b.ok=true;b.via=a;if(!open.includes(b))open.push(b)}}}
 return net={at:now,t,n:vehicles.length,mode:commMode(),fly,p:fly?fly.p.clone():new V(),list:L,by:new Map(L.filter(n=>n.id).map(n=>[n.id,n]))}
}
const signalOf=f=>{const n=signalNet().by.get(f.id);return n&&n.ok?n:null};
// Close to home a craft can be reached without any antenna.
const inEarshot=f=>{const b=nearBody(f),h=f.p.distanceTo(b.p)-b.r;return h<600&&(b.name=='Earth'||baseList().some(c=>c.body==b.name&&c.p.clone().add(b.p).distanceTo(f.p)<1500))};
function noSignal(f){if(!commMode()||!f.remote||f.kind=='debris'||f.unguided||f.phase=='Pad'||inEarshot(f))return '';if(!f.has?.antenna)return 'No antenna. Contact is lost away from home';return signalOf(f)?'':f.has.dish?'No signal. It carries on with its last orders until it is back in contact':'No signal. The small antenna in the core reaches only about halfway to the Moon'}
function ctrlLoss(f){
 if(!f||f.kind=='debris'||f.kind=='eva'||f.unguided||!f.has)return '';
 if(!f.has.brain)return 'Nobody can steer this. It has no seat and no core';
 if(f.fainted&&isCrewed(f))return 'The pilot ran out of air and passed out. They wake up below 500 m';
 if(!f.has.lever)return 'There is no control lever, so it cannot be steered';
 return noSignal(f)
}
const CABIN_AIR=300;
function cabinAir(f,b,step){
 if(f.has.oxygen||!isCrewed(f)){f.fainted=false;return}
 const open=b.name=='Earth'&&f.p.distanceTo(b.p)-b.r<500,was=f.air??CABIN_AIR;f.air=Math.max(0,Math.min(CABIN_AIR,was+(open?step*8:-step)));
 for(const n of [120,30])if(was>n&&f.air<=n&&f===fly){f.warp=0;notify('No oxygen pump. '+n+' seconds of air left')}
 if(f.air<=0&&!f.fainted){f.fainted=true;f.auto=null;f.throttle=0;f.warp=0;if(f===fly)notify('Out of air. The pilot passed out')}else if(f.fainted&&f.air>20){f.fainted=false;if(f===fly)notify('The pilot is awake again')}
}
// Propellant has weight, so a full rocket is slower and big tanks pay off less and less. Planes, sounding rockets and suits are left out.
const HEFT={fuel:.014,methalox:.013,hydrolox:.01,hydrogen:.006,xenon:.011},heftOf=(set,prop)=>set.some(o=>kin(o.userData.id)=='spaceplane cockpit')?0:HEFT[prop||'fuel']||0;
function weigh(f){if(!f.heft)return;f.mass=f.dry+Math.min(f.fuel||0,f.tank||0)*f.heft+(f.solids?.length?solidMass(f.solids):0);f.accel=f.thrust/(f.mass+(f.extra||0))}
// How much speed an engine gives before the fuel is gone, and how much fuel a change of speed takes. dry is the weight without fuel.
const dvFrom=(thrust,rate,dry,from,to,k)=>rate>0&&from>to?k?thrust/(rate*k)*Math.log((dry+from*k)/(dry+to*k)):(from-to)/rate*thrust/dry:0;
const fuelFor=(f,dv)=>{const c=f.accel?dv/f.accel*f.burnRate:1e9;return f.heft&&f.accel?f.mass/f.heft*(1-Math.exp(-c*f.heft/f.mass)):c};
// Every stage from the ground up. A stage burns until only the fuel that fits in the stages above it is left.
function stagesOf(set,prop){
 const L=[],lit=new Set(),k=heftOf(set,prop),plan=hasPlan(set);let at=1;for(let n=0;n<12;n++){const s=shipStats(set,prop,at),c=splitStage(set,at),next=c&&!c.bad?c:null,up=next&&shipStats(next.kept,prop,next.to);
  // A stage that only lights more engines drops nothing, so no fuel has to be saved for it.
  const mine=solidsDue(set).filter(o=>!lit.has(o)),only=!!next&&(!next.cuts.length||solidsOf(next.detached).length>0&&!next.detached.some(o=>[tankSpec,engineSpec].some(q=>q[o.userData.id]?.fuel==(prop||'fuel')))),burns=up&&(up.engines||plan&&next.kept.some(o=>engineSpec[o.userData.id]?.fuel==(prop||'fuel')));
  const back=next&&!only?sumUp(piecesOf(next.detached.filter(o=>!next.cuts.includes(o)),next.cuts.length>1).map(g=>landFuel(g,prop))):0;
  for(const o of mine)lit.add(o);
  L.push({solids:mine,held:solidsOf(set).filter(o=>!mine.includes(o)),thrust:s.engines?s.mass*s.accel*(1-s.jetPush):0,rate:s.burnRate*(1-s.jetRate),dry:s.mass,keep:only?s.tank:(burns?up.tank:0)+back,back,only,tank:s.tank,k,fires:firing(set,f=>f==(prop||'fuel'),at),cuts:next?next.cuts:[],gone:next?next.detached.length:0,bad:c&&c.bad});if(!next)break;set=next.kept;at=next.to}
 return L
}
function dvOf(stages,fuel){const out=[];let left=Math.min(fuel,stages[0].tank);stages.forEach((s,i)=>{left=Math.min(left,s.tank);let dv=0;const on=(s.solids||[]).filter(o=>grainOf(o)>0),wait=s.held?solidMass(s.held):0;
  if(on.length){
   // The boosters and the engines burn together, in short steps because the boosters end at their own time.
   const g=on.map(grainOf),floor=(stages.slice(i).find(q=>!q.only)||{keep:0}).keep,n=40,T=Math.max(...on.map((o,j)=>g[j]*SOLIDS[o.userData.id].time));
   for(let q=0;q<n;q++){const d=T/n,use=s.rate?Math.min(Math.max(0,left-floor),s.rate*d):0;let F=s.rate?s.thrust*use/s.rate:0,m=s.dry+left*(s.k||0)+wait;on.forEach((o,j)=>{const z=SOLIDS[o.userData.id],b=Math.min(g[j],d/z.time);m+=z.m*(g[j]-b/2);F+=z.thrust*z.time*b;g[j]-=b});dv+=F/m;left-=use}}
  const to=Math.min(left,s.keep);out.push(dv+dvFrom(s.thrust,s.rate,s.dry+wait,left,to,s.k));left=to});return out}
const sumUp=L=>L.reduce((a,b)=>a+b,0);
function dvLeft(f){if(f.dvSet!==f.set||f.dvN!==f.set.length){f.dvSet=f.set;f.dvN=f.set.length;f.stages=stagesOf(f.set,f.propellant||'fuel')}return dvOf(f.stages,f.fuel||0)}
// What trips take from the ground of the world you are on: [name, m/s]. Air does part of the stopping where there is any.
// Weak engines spend longer fighting gravity, so the climb from Earth costs them more. lift is how many times its own weight a rocket can push.
const climbCost=(w,lift=0)=>w===E?lift?Math.round(Math.max(1010,Math.min(1500,1025+480*(1/lift-.5)))):1160:Math.sqrt(w.mu/w.r)*1.7+(airy(w)?130:0);
// The same for a planet that circles the sun: leave Earth with speed to spare, cross over, and stop there.
function hop(a,b,mu){const v=Math.sqrt(mu/a);return Math.abs(v*(Math.sqrt(2*b/(a+b))-1))}
function farCosts(w,g,up,low){
 const slip=Math.sqrt(SUN.mu/g.far)*Math.sin(Math.abs(g.lean))*.6,out=hop(SUN.far,g.far,SUN.mu),in_=Math.hypot(hop(g.far,SUN.far,SUN.mu),slip),burn=(x,mu,r)=>Math.sqrt(x*x+2*mu/r)-Math.sqrt(mu/r),rp=g.r+AIR_TOP+150,a=up+burn(out,w.mu,w.r+low)+burn(in_,g.mu,rp);
 if(g.gas)return [['Orbit '+g.name,a]];return [['Orbit '+g.name,a],['Land on '+g.name+' with a parachute',a+60],[g.name+' and back',a+60+climbCost(g)+burn(in_,g.mu,rp)]]
}
function tripCosts(w,lift){
 const orb=(b,h)=>b.mu/(b.r+h),low=w===E?800:300,L=[[(w===E?'Orbit':'Orbit here'),climbCost(w,lift)]];
 if(w===E)for(const g of WORLDS.slice(1).sort((a,b)=>a.far-b.far)){
  if(g.sun){L.push(...farCosts(w,g,L[0][1],low));continue}
  const r0=w.r+low,go=Math.sqrt(2*w.mu/r0-2*w.mu/(r0+g.far))-Math.sqrt(w.mu/r0),drift=Math.sqrt(w.mu/g.far)*(1-Math.sqrt(2*r0/(r0+g.far))),slip=Math.sqrt(w.mu/g.far)*Math.sqrt(2*r0/(r0+g.far))*Math.abs(Math.sin(g.lean||0))*.5,rp=g.r+(airy(g)?AIR_TOP+150:400),stop=Math.sqrt(drift*drift+slip*slip+2*g.mu/rp)-Math.sqrt(g.mu/rp),name=worldText(g.name),down=airy(g)?60:Math.sqrt(g.mu/g.r)*1.6;
  const orbit=L[0][1]+go+stop,land=orbit+down;L.push(['Orbit '+name,orbit],['Land on '+name+(airy(g)?' with a parachute':''),land],[(name[0].toUpperCase()+name.slice(1))+' and back',land+climbCost(g)+stop])}
 else if(w.sun)L.push(['Home to Earth',climbCost(w)+Math.sqrt(hop(w.far,SUN.far,SUN.mu)**2+(Math.sqrt(SUN.mu/w.far)*Math.sin(Math.abs(w.lean))*.6)**2+2*w.mu/(w.r+850))-Math.sqrt(w.mu/(w.r+850))]);else L.push(['Home to Earth',climbCost(w)+(()=>{const rp=w.r+low,d=Math.sqrt(E.mu/w.far)*(1-Math.sqrt(2*(E.r+1000)/(E.r+1000+w.far)));return Math.sqrt(d*d+2*w.mu/rp)-Math.sqrt(w.mu/rp)})()]);
 return L
}
function restat(f){
 Object.assign(f,shipStats(f.set,f.propellant));f.dry=f.mass;f.thrust=f.thrustAll=f.accel*f.mass;f.rateAll=f.burnRate;f.choked=false;f.heft=f.unguided||f.kind=='eva'?0:heftOf(f.set,f.propellant);f.dvSet=null;f.reserve=f.unguided||f.kind=='eva'||f.kind=='debris'||!f.set.some(o=>isDecoupler(o.userData.id))?0:(dvLeft(f),(f.stages.find(g=>!g.only)||{keep:0}).keep);aimEngines(f);f.power=Math.min(f.power??f.capacity,f.capacity);
 const low=Math.min(...f.set.map(o=>o.position.y));
 f.solids=solidsOf(f.set);f.solidOn=false;
 f.exposed=f.set.some(o=>isShield(o)&&o.position.y<=low+.05);
 f.remote=!f.set.some(isSeat);
  f.size=Math.max(...f.set.map(o=>o.position.length()+(isTurned(o.userData.id,o.userData.tilt)?partH(o.userData.id)*.7:0)+partHalf(o.userData.id)+.1));f.top=Math.max(...f.set.map(o=>shipBox(o).max.y));
 // The pilot looks from the seat, with parts blocking the view left out.
 const seat=f.set.find(isSeat);f.eye=seat?seat.position.clone().add(new V(0,f.plane?1.06:eyeOver(seat),0).applyQuaternion(f.plane?seat.quaternion:new T.Quaternion())):new V(0,f.top+.15,0);
 f.blocking=seat&&!f.plane?f.set.filter(o=>o!==seat&&o.position.y>seat.position.y+.4&&Math.hypot(o.position.x-seat.position.x,o.position.z-seat.position.z)<.8):[];
 f.views=vehicleViews(f,seat);if(f.extra)f.accel*=f.mass/(f.mass+f.extra)
}
// Views come from cameras mounted on the craft. Debris without one is watched through the tracking telescope.
function vehicleViews(f,seat){
 const L=[];if(f.ride)return [...(opts.third?[{name:'Outside view',scope:true}]:[]),{name:'Passenger seat',eye:new V(),fixed:true}];if(f.kind=='eva')return [...(opts.third?[{name:'Outside view',scope:true}]:[]),{name:'Helmet',helmet:true}];
 // The outside view is a setting, and sounding rockets never get it.
 if(opts.third&&!f.unguided&&f.kind!='debris')L.push({name:'Outside view',scope:true});if(seat)L.push(kin(seat.userData.id)=='space capsule'?{name:seat.userData.id=='starship nose'?'Inside the ship':'Inside the capsule',eye:f.eye,fixed:true,cabin:seat,look:[0,.1]}:{name:'Pilot seat',eye:f.eye,fixed:true});let n=0;
 for(const o of f.set){
  if(o.userData.id=='camera'){
   const out=new V(o.position.x,0,o.position.z);if(out.length()<.4)out.set(0,0,-1).applyQuaternion(o.quaternion).setY(0);if(out.lengthSq()<.01)out.set(0,0,-1);out.normalize();
   L.push({name:'Camera '+(++n),eye:o.position.clone().add(new V(0,.5,0)).addScaledVector(out,1.35),out,part:o})
  }else if(o.userData.id=='instrument nose'){const out=new V(0,0,1).applyQuaternion(o.quaternion);L.push({name:'Nose camera',eye:o.position.clone().add(new V(0,.32,0)).addScaledVector(out,.62),out})}
 }
 if(!L.some(v=>!v.scope)&&f.kind!='debris'){const wide=Math.max(...f.set.map(o=>partHalf(o.userData.id)));L.push({name:'Core camera',eye:new V(0,f.top*.55,-wide-1.5),out:new V(0,0,-1),part:null,boom:true})}
 if(!L.length)L.push({name:'Tracking telescope',scope:true});
 // Mounted cameras sit on a short arm and start out looking back at the craft.
 const low=Math.min(...f.set.map(o=>o.position.y));
 for(const v of L)if(v.part||v.boom){const d=new V(0,Math.max(low+.4,v.eye.y-3.4),0).sub(v.eye).normalize(),q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(new V(),v.out,new V(0,1,0))).invert();d.applyQuaternion(q);v.look=[Math.atan2(-d.x,-d.z)+.36,Math.asin(Math.max(-1,Math.min(1,d.y)))]}
 return L
}
const viewOf=f=>f.views[(f.camIndex||0)%f.views.length];
function aimView(f){const v=viewOf(f);f.lookX=f.viewX=v.look?v.look[0]:0;f.lookY=f.viewY=v.look?v.look[1]:v.out?-1.12:0;
 if(v.scope){const d=new V(0,0,-1).applyQuaternion(f.q).applyQuaternion(evaFrame(nearBody(f),f.p).q.invert());if(Math.hypot(d.x,d.z)>.3)f.lookX=f.viewX=Math.atan2(-d.x,-d.z)}}
// Distance from the vehicle centre to its lowest corner along the local vertical (negative).
function lowest(f,up,mq=f.q.clone().multiply(shipToFlight)){
 const u=up.clone().applyQuaternion(mq.clone().invert());let m=0;
 for(const o of f.set){const h=(partH(o.userData.id))/2;if(isTurned(o.userData.id,o.userData.tilt)){const y=axisOf(o).dot(u),c=new V(0,h,0).applyQuaternion(o.quaternion).add(o.position).dot(u);m=Math.min(m,c-h*Math.abs(y)-partHalf(o.userData.id)*Math.sqrt(Math.max(0,1-y*y)));continue}const w=f.plane?u.clone().applyQuaternion(o.quaternion.clone().invert()):u,s=(Math.abs(w.x)+Math.abs(w.z))*partHalf(o.userData.id);m=Math.min(m,o.position.dot(u)+h*w.y-s*.98-h*Math.abs(w.y))}return m
}
function groundHeight(b,dir){
 let h=terrainHeightXYZ(dir.x*b.r,dir.y*b.r,dir.z*b.r,b.r);
 if(b.name==globeKey()){const l=localAt(dir.clone().multiplyScalar(b.r));if(l.y> -40&&Math.abs(l.x)<158&&Math.abs(l.z)<158)h+=dugAt(l.x,l.z)}
 if(b.name=='Earth')h=Math.max(h,SEA);const top=deckAt(b.name,dir,true);return top>-1e6?top:Math.max(h,deckAt(b.name,dir))
}
// How hard the air heats a craft. A heat shield keeps everything behind it whole. Without one a sturdy craft can come back from a low orbit, but not from the Moon.
let HOT=22;
function airDensity(b,h){return airy(b)&&h<AIR_TOP?(b.air||1)*Math.exp(-Math.max(0,h)/AIR_H)*Math.min(1,(AIR_TOP-h)/120):0}
// Drag, parachutes and heating. Returns true when the vehicle burns up.
// ---- Every part heats up by itself. What meets the air first gets the most heat, and what flies behind it is sheltered.
const TOUGH={antenna:.5,'solar array':.4,'solar panel':.4,'science sensor':.6,camera:.6,battery:.75,'reserve battery':.75,parachute:1.45,window:.8,'control lever':.8,fins:.9,'landing gear':.9,engine:1.6,'large engine':1.7,'heavy engine':1.8,hull:1.25,nose:1.5,cockpit:1.4,'space capsule':1.6,'pilot seat':1.3,'probe core':1.2,'guidance core':1.2,'heat shield':1.8,'wide heat shield':1.8,'starship nose':1.7,'starship tank':1.7,'starship engines':1.9,'booster engines':1.9,'grid fins':1.9,'landing leg':1.9,'wide methalox tank':1.3,'wide probe core':1.3,'wide guidance core':1.3};for(const k in SMALL)TOUGH[k]=(TOUGH[SMALL[k][3]]||1)*(SMALL[k][3]=='heat shield'?1:.65);for(const k of TALL)TOUGH[k]=TOUGH[plainId(k)]||1;
// Thin things burn when the air hits them, but not while something else is in front of them.
const toughAt=(id,k)=>k<.4?Math.max(1,TOUGH[id]||1):TOUGH[id]||1;
const GLOWS=[[.35,.05,0],[.6,.12,.02],[.9,.25,.05],[1.1,.5,.18]].map(c=>new T.MeshBasicMaterial({color:new T.Color(...c),transparent:true,opacity:.75,blending:T.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
// How much of the heat reaches each part, for air coming from one direction. The part in front pushes the hot air aside, and the space behind it widens,
// so things on the sides are sheltered too until the front is gone.
const bellyOf=o=>new V(0,0,1).applyQuaternion(o.quaternion),hasGrid=f=>f.set.some(o=>o.userData.id=='grid fins'),bellyShip=f=>f.set.some(o=>TILED.includes(o.userData.id))&&!f.set.some(o=>o.userData.id=='booster engines');
function shelter(f,rel){
 const d=rel.clone().normalize().applyQuaternion(modelQ(f).invert()),m=f.set.map(o=>new V(0,partH(o.userData.id)/2,0).applyQuaternion(o.quaternion).add(o.position)),on=f.ablator>0,tiled=f.set.map(o=>TILED.includes(o.userData.id)&&bellyOf(o).dot(d)>.35);
 // Planes, tiled ships and boosters with grid fins are made to meet the air. On anything else a bare engine or tank in front gets very hot. Cockpits, capsules and probe cores stand it better.
 // What only sticks out of the shelter gets about half of that.
 const bare=f.plane||hasGrid(f)||bellyShip(f)?1:1.7,deep=m.map(a=>a.dot(d)),lead=Math.max(...deep);
 return m.map((a,i)=>{const id_=f.set[i].userData.id;let k=bare==1?1:deep[i]<lead-.6?.9:engineSpec[id_]||tankSpec[id_]?bare:1;if(on&&isShield(f.set[i])||tiled[i])k=.13;
  for(let j=0;j<m.length;j++)if(j!=i){const id=f.set[j].userData.id,q=m[j].clone().sub(a),ahead=q.dot(d);if(ahead<.25)continue;const side=q.addScaledVector(d,-ahead).length(),big=/^(wide|large|heavy|star|boost|grid)/.test(plainId(id))?.6:0;if(tiled[j]&&side<1.6)k=Math.min(k,.13);
   if(on&&isShield(f.set[j])&&side<1.8+big+ahead*.3&&!(SMALL[id]&&partHalf(f.set[i].userData.id)>.3))k=Math.min(k,.1);else if(side<1.2+big+Math.min(1.2,ahead*.4))k=Math.min(k,ahead>2.5?.1:.18)}
  return k})
}
// Spreads the heat over the parts. Returns 'gone' when nothing of the craft is left.
function heatParts(f,rel,step,much){
 if(!f.shade||f.shade.n!=f.set.length||Math.abs(f.t-f.shade.t)>.25)f.shade={t:f.t,n:f.set.length,k:shelter(f,rel)};
 const cool=1-Math.min(1,step*.07);let top=0,worst=-1;
 f.set.forEach((o,i)=>{const u=o.userData;u.hot=Math.max(0,(u.hot??Math.min(80,f.heat||0))*cool+much*step*f.shade.k[i]/toughAt(u.id,f.shade.k[i]));if(u.hot>40){const q=Math.min(1,(u.hot-40)/45);if(q>(u.burnt||0)+.04){u.burnt=+q.toFixed(2);sootPart(o)}}if(u.hot>top){top=u.hot;worst=i}});
 f.heat=Math.min(100,top);if(G.view)glowParts(f);
 if(top<100||f.t<(f.burnAt||0))return false;
 f.burnAt=f.t+rnd(.15,.35);const o=f.set[worst],id=o.userData.id,name=f.name,mine=f===fly,full=!!tankSpec[id]&&f.fuel>1,boom=full||!!engineSpec[id],n=f.set.length,at=o.position.clone();
 // The blast heats what is next to it, and that is in front from now on.
 if(boom)for(const p of f.set){const d=p.position.distanceTo(at);if(p!==o&&d<2.6)p.userData.hot=Math.min(92,(p.userData.hot||0)+(full?30:20))}
 const left=breakCraft(f,worst,boom?9:5,rel.clone().multiplyScalar(-.02),true,true);
 if(left&&left.chute=='open'&&!left.chutes)left.chute=null;
 if(!left||!vehicles.includes(f))return 'gone';if(mine&&f===fly&&f.kind!='debris')notify(LABEL(id)[0].toUpperCase()+LABEL(id).slice(1)+(full?' burst in the heat':boom?' exploded in the heat':' burned off')+(n-f.set.length>1?', and took '+(n-f.set.length-1)+' more with it':''));return false
}
// Hot parts glow.
function glowParts(f){
 for(const o of f.set){const h=o.userData.hot||0,l=h<38?-1:Math.min(3,Math.floor((h-38)/16));if(l===(o.userData.glowing??-1))continue;o.userData.glowing=l;
  if(o.userData.glow)for(const m of o.userData.glow)m.parent?.remove(m);o.userData.glow=null;if(l<0)continue;const L=[];o.traverse(m=>{if(m.isMesh&&m.visible&&!m.material.transparent)L.push(m)});o.userData.glow=L.map(m=>{const g=new T.Mesh(m.geometry,GLOWS[l]);g.castShadow=false;g.raycast=()=>{};m.add(g);return g})}
}
// ---- Air turns a craft. Every part is pushed where the air meets it, around the point where the craft balances, and the heavy end leads.
// Steering works against that. What it can hold depends on reaction wheels, running engines and the size of the craft.
const DENSE={engine:1.8,'light engine':1.6,'heavy engine':1.9,'heat shield':2.6,'wide heat shield':2.6,battery:1.5,'reserve battery':1.5,'pilot seat':1.3,'reaction wheel':1.6,parachute:.5,antenna:.35,'solar panel':.4,'solar array':.5,beam:.5,nose:.6,'science sensor':.8};
function airTorque(f,rel,v,rho){
 const mq=modelQ(f),d=rel.clone().multiplyScalar(1/v).applyQuaternion(mq.clone().invert()),fill=f.tank?f.fuel/f.tank:0;
 if(!f.airSet||f.airSet.set!==f.set||f.airSet.length!==f.set.length){f.airSet=f.set.map(o=>{const id=o.userData.id,h=partH(id),w=partHalf(id)*2;return {c:new V(0,h/2,0).applyQuaternion(o.quaternion).add(o.position),y:axisOf(o),h,w,u:Math.max(.05,partUnits(id))*(DENSE[kin(id)]||1),tank:!!tankSpec[id],k:id=='fins'?5:id=='wing panel'?3:1}});f.airSet.set=f.set}
 const L=f.airSet,com=new V(),M=new V(),x=new V();let m=0,I=0,lead=L[0],most=-1e9;
 for(const a of L){const u=a.u*(a.tank?.35+1.15*fill:1);com.addScaledVector(a.c,u);m+=u;const q=a.c.dot(d);if(q>most){most=q;lead=a}}com.multiplyScalar(1/m);
 for(const a of L){const u=a.u*(a.tank?.35+1.15*fill:1),along=Math.abs(a.y.dot(d)),area=(a===lead?along*a.w*a.w:along*a.w*a.w*.15)+Math.sqrt(Math.max(0,1-along*along))*a.w*a.h*a.k;x.copy(a.c).sub(com);I+=u*(x.lengthSq()+.2);M.add(x.cross(d).multiplyScalar(-area))}
 I=Math.max(.03,I/8);
 // A bare capsule always wants its heat shield in front.
 if(f.exposed&&!f.engines)M.copy(new V(0,-1,0)).cross(d).multiplyScalar(I*1.4);
 return {w:M.applyQuaternion(mq).multiplyScalar(.0022*rho*v*v/I),I}
}
function airTurn(f,rel,v,rho,step){
 // The air is never quite smooth, so nothing balances on its nose for long.
 const g=v*.055;rel=rel.clone().add(new V(Math.sin(f.t*2.3),Math.sin(f.t*1.7+2),Math.sin(f.t*2.9+4)).multiplyScalar(g));
 const was=f.qWas,own=f.kind!='debris'&&f.capacity>0&&f.power>0;f.qWas=null;f.pushed=0;let w,I=1;
 if(f.plane){const n=new V(0,0,-1).applyQuaternion(f.q);w=n.cross(rel).multiplyScalar(1/v*.0022*rho*v*v*.5)}else ({w,I}=airTorque(f,rel,v,rho));
 // Close to lined up with the air there is little left to push on, whatever the speed.
 const nose=new V(0,0,-1).applyQuaternion(f.q),off=nose.cross(rel).length()/v,T=Math.min(w.length(),8*Math.max(.04,off));if(T<1e-4)return;w.normalize();
 const wheels=f.set.reduce((n,o)=>n+(kin(o.userData.id)=='reaction wheel'?1:0),0),C=own?(f.has?.brain?.12+((f.has.firm?.55:.38)+wheels*1.1)/Math.max(.2,I):0)+(f.fuel>0&&f.engines?1.9*f.engineThrottle:0)+(f.recover||f.auto=='land'?bellyShip(f)||hasGrid(f)?12:1.5:0)+(f.solidOn?1.9:0)+(f.plane?.0022*rho*v*v*.36:0):0,k=T/Math.max(C,1e-6);
 if(was&&f===fly){
  // Turning into the wind costs strength. Turning with it is free.
  const dq=f.q.clone().multiply(was.clone().invert());if(dq.w<0)dq.set(-dq.x,-dq.y,-dq.z,-dq.w);
  if(dq.x*w.x+dq.y*w.y+dq.z*w.z<0)f.q.copy(new T_Q().slerp(dq,1/(1+k*k*k)).multiply(was)).normalize()
 }
 const free=f===fly&&own&&f.sas===false&&!f.auto&&!f.steering?T*.5:0,over=Math.max(free,T-C);
 if(over>0){
  const last=f.airAxis,flip=last&&last.dot(w)<0;f.airCut=flip?Math.max(.05,(f.airCut||1)*.5):Math.min(1,(f.airCut||1)*1.15);f.airAxis=w.clone();
  f.q.premultiply(new T_Q().setFromAxisAngle(w,Math.min(1.7,over*.6)*step*f.airCut)).normalize();f.pushed=Math.min(1,over/T);
  if(f===fly&&own&&f.pushed>.25&&off>.25&&(f.steering||f.holding||f.auto)&&f.t>(f.airTold||0)){f.airTold=f.t+45;notify('The air is stronger than your steering here, and turns the craft. Reaction wheels and running engines help')}
 }
}
const T_Q=T.Quaternion;
// Every craft that leaves the air brings science home, the first one ever the most.
function reachSpace(f){
 f.spaced=true;if(SB||f.kind=='debris'||f.kind=='eva'||f.origin!='Earth')return;
 // A light plane can jump over the edge of the air for a moment. That is not a flight to space.
 if(f.plane&&!f.set.some(o=>engineSpec[o.userData.id]&&o.userData.id!='jet engine'))return;const n=S.space?3:10;S.space=(S.space||0)+1;S.inv.science+=n;baseCache=null;
 const t=(n>3?'You reached space for the first time':f.name+' reached space')+' · +'+n+' science';f===fly?notify(t):say(t)
}
// Rounding can leave a trillionth of a drop in a tank. That is empty, or a spent rocket would wait for its engine for ever and never open its parachute.
const soundTop=()=>Math.max(S.soundingBest||0,S.soundingTop||0);
function drained(n){return n>1e-6?n:0}
function aero(f,b,dist,step){
 const rho=airDensity(b,dist-b.r);f.dt=step;f.flux=0;if(f.ghost)f.heat=Math.max(0,(f.heat||0)*(1-Math.min(1,step*.07)));
 if(f.unguided){f.maxAlt=Math.max(f.maxAlt||0,dist-b.r);if(b.name=='Earth'&&!f.ghost&&f.maxAlt>(S.soundingTop||0)){const was=soundTop();S.soundingTop=f.maxAlt;for(const [h,i] of [[200,soundTech[1]],[700,11]])if(!SB&&was<h&&f.maxAlt>=h&&!has(i)){const t='Above '+h+' m. '+TECH[i][0]+' can be researched now';f===fly?notify(t):say(t)}}}
 if(!rho&&!f.ghost&&!f.spaced&&dist-b.r>=AIR_TOP&&b.name=='Earth')reachSpace(f);
 if(!rho){if(!f.ghost&&f.heat>0){f.heat*=1-Math.min(1,step*.07);if(f.heat<.5)f.heat=0;for(const o of f.set)o.userData.hot=(o.userData.hot||0)*(1-Math.min(1,step*.07));if(G.view)glowParts(f)}return false}
 const rel=f.v.clone().sub(b.v),v=rel.length();if(v<.01)return false;
 if(!f.ghost&&!f.unguided&&!f.dock&&!f.rolling&&f.chute!='open'&&v>8&&rho>.0004)airTurn(f,rel,v,rho,step);
 const nose=new V(0,0,-1).applyQuaternion(f.q),c=nose.dot(rel)/v,hang=f.plane?planeUp(f):nose;
 if(f.chute=='armed'&&(f.unguided?v<450&&rho>.015:v<115&&rho>.03)){f.chute='open';f.chuteK=0;f.spin=[0,0,0];if(f===fly)notify('Parachute open')}
 // Past the top a sounding rocket tumbles flat, slows down, and opens its parachute by itself.
 if(f===fly&&f.chutes&&!f.chute&&f.kind!='debris'&&!f.unguided&&f.engineThrottle<.02&&rel.dot(f.p.clone().sub(b.p))<-dist*4&&ctrlLoss(f)){f.chute='armed';notify('Nobody is steering, so the parachute opens by itself')}
 const falling=f.unguided&&f.fuel<=1e-6&&rel.dot(f.p.clone().sub(b.p))<-dist;if(falling&&!f.chute&&f.chutes)f.chute='armed';
 if(falling&&f.chute!='open')f.q.multiply(new T.Quaternion().setFromAxisAngle(new V(1,0,0),step*.9)).normalize();
 if(f.chute=='open'){
  f.chuteK=Math.min(1,(f.chuteK||0)+step*.45);const back=rel.clone().multiplyScalar(-1/v),a=hang.angleTo(back);
  if(a>.001)f.q.premultiply(new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(hang,back),Math.min(1,step*1.6))).normalize()
 }else if(f.unguided&&v>9&&!falling&&f.has&&!f.has.fins){
  // Without fins it tips over and corkscrews.
  f.q.multiply(new T.Quaternion().setFromAxisAngle(new V(Math.cos(f.t*.6),Math.sin(f.t*.6),.3).normalize(),step*Math.min(2.4,.25+rho*v*.03))).normalize()
 }else if(f.unguided&&v>9&&!falling){
  // Fins keep a sounding rocket pointed along its path.
  const dir=rel.clone().multiplyScalar(1/v),a=nose.angleTo(dir);if(a>.001)f.q.premultiply(new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(nose,dir),Math.min(1,step*(.15+rho*2.5)))).normalize()
 }else if(f.exposed&&!f.engines&&!f.steering&&!f.holding&&rho>.0012&&v>8){
  // A bare capsule swings its heat shield into the airflow.
  const back=rel.clone().multiplyScalar(-1/v),a=nose.angleTo(back);
  if(a>.001)f.q.premultiply(new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(nose,back),Math.min(1,step*Math.min(1.2,.25+rho*12)))).normalize()
 }
 const k=rho*((f.plane?(.00045-.00022*(1-smooth(170,320,v)))*(f.legK>.5?1.35:1)*(f.auto=='land'?1+2*smooth(58,75,v)*(1-smooth(170,240,v))+(f.airbrake?9*smooth(45,58,v)*(1-smooth(110,150,v)):0):1)*(1+(9-4*(1-smooth(170,320,v)))*(1-c*c))*(1+4*Math.min(3,f.brakes||0)*(f.flapK=(f.flapK||0)+((brakesOut(f)?1:0)-(f.flapK||0))*Math.min(1,step*3))):.006*(c>0&&!falling?1-.75*c*c:1)*(c<-.5&&(f.recover||hasGrid(f))||Math.abs(c)<.5&&bellyShip(f)?fallDrag(f):1))/Math.sqrt(f.mass)+(f.chute=='open'?.55*f.chutes/f.mass*f.chuteK**3:0));
 f.v.copy(b.v).addScaledVector(rel,1/(1+k*v*step));if(f.plane&&f.chute!='open')planeAero(f,rel,rho,v,step);
 f.flux=5*Math.sqrt(rho)*Math.pow(v/590,3);
 const shielded=f.ablator>0&&f.exposed&&c< -.35;
 if(shielded)f.ablator=Math.max(0,f.ablator-f.flux*step*3);
 if(!f.ghost){if(f.flux<.0005&&!f.heat)return false;return heatParts(f,rel,step,f.flux*(f.plane&&c>.25?1.9:HOT))}
 // The forecast follows the part that would go first.
 if(!f.shade||f.t-f.shade.t>.25)f.shade={t:f.t,k:Math.max(...shelter(f,rel).map((k,i)=>k/toughAt(f.set[i].userData.id,k)))};
 f.heat+=f.flux*step*(f.plane&&c>.25?1.9:HOT)*f.shade.k;
 return f.heat>=100
}
const canopyGeo=(()=>{const g=new T.SphereGeometry(1,24,8,0,Math.PI*2,0,Math.PI*.42),c=[],p=g.attributes.position;for(let i=0;i<p.count;i++){const a=Math.floor((Math.atan2(p.getZ(i),p.getX(i))/Math.PI+1)*6);const o=a%2?[.85,.16,.05]:[.9,.9,.88];c.push(...o)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g})();
const canopyMat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.9,flatShading:true}),lineMat=new T.LineBasicMaterial({color:0xdddddd});
// An astronaut's parachute: a small one jumps out of the pack, pulls the folded canopy up, and that fills with air.
function suitCanopy(f){
 if(!f.canopy){const g=f.canopy=new T.Group(),u=g.userData;u.pilot=mesh(canopyGeo,canopyMat,0,0,0,g);u.main=mesh(canopyGeo,canopyMat,0,0,0,g);
  u.lines=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(34*3),3)),lineMat);u.lines.frustumCulled=false;g.add(u.lines);spaceRoot.add(g)}
 const u=f.canopy.userData,k=f.chuteK||0,t=f.t??spaceClock,b=bodyState(bodyNameAt(f.p,t),t),up=f.p.clone().sub(b.p).normalize(),back=f.v.clone().sub(b.v).negate(),fast=back.length();
 back.normalize().lerp(up,1-smooth(1,6,fast)).addScaledVector(up,.15).normalize();
 const out=smooth(0,.24,k),pull=smooth(.2,.5,k),fill=smooth(.48,.95,k),puffed=fill+Math.sin(Math.min(1,Math.max(0,(k-.7)/.3))*Math.PI)*.12,flap=(1-fill)*.12*Math.sin(t*31);
 f.canopy.position.copy(f.p).addScaledVector(up,.3);
 f.canopy.quaternion.setFromUnitVectors(new V(0,1,0),back).multiply(new T.Quaternion().setFromEuler(new T.Euler(Math.sin(t*1.3)*.07*fill+flap,0,Math.cos(t*1.05)*.06*fill)));
 const w=.16+2.75*puffed+Math.abs(flap)*.5,h=.4+pull*2.6-fill*.9,y=.5+pull*4.1,rim=y+h*.25,top=y+h;
 u.main.visible=pull>.02;u.main.scale.set(w,h,w);u.main.position.y=y;
 const py=.4+out*4.6*(1-pull)+(top+1.1)*pull;u.pilot.scale.set(.34,.3,.34);u.pilot.position.y=py;u.pilot.visible=out>.05;
 const a=u.lines.geometry.attributes.position,s=Math.sin(Math.PI*.42);
 for(let i=0;i<16;i++){const q=i/16*6.2832;a.setXYZ(i*2,s*w*Math.cos(q),pull>.02?rim:0,s*w*Math.sin(q));a.setXYZ(i*2+1,Math.cos(q)>0?.17:-.17,0,.08)}
 a.setXYZ(32,0,pull>.02?top:0,0);a.setXYZ(33,0,py+.07,0);if(pull<=.02)for(let i=0;i<16;i++)a.setXYZ(i*2,0,0,.08);a.needsUpdate=true
}
function updateCanopy(f,b){
 if(f.chute!='open'||f.phase!='Flight'){if(f.canopy){spaceRoot.remove(f.canopy);f.canopy.userData.lines?.geometry.dispose();f.canopy=null}return}
 if(f.kind=='eva')return suitCanopy(f);
 if(!f.canopy){f.canopy=new T.Group();const n=Math.min(3,f.chutes);
  for(let i=0;i<n;i++){const g=new T.Group(),m=mesh(canopyGeo,canopyMat,0,0,0,g);m.castShadow=false;const pts=[];for(let k=0;k<12;k++){const a=k/12*6.2832,s=Math.sin(Math.PI*.42);pts.push(new V(s*Math.cos(a),Math.cos(Math.PI*.42),s*Math.sin(a)),new V(0,-1.75,0))}
   g.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(pts),lineMat));g.rotation.z=n>1?(i-(n-1)/2)*.55:0;g.userData.m=m;f.canopy.add(g)}spaceRoot.add(f.canopy)}
 const nose=new V(0,0,-1).applyQuaternion(f.q),w=2.8*(.18+.82*(f.chuteK||0));
 f.canopy.position.copy(f.p).addScaledVector(f.plane?planeUp(f):nose,f.plane?.6:f.top);f.canopy.quaternion.copy(uprightQ(f));
 f.canopy.children.forEach(g=>{g.scale.set(w,4.2,w);g.children.forEach(c=>c.position.y=1.75)})
}
// Sounding flights return data for each new height reached, once the rocket is back on the ground.
const SOUND_STEPS=[[200,3],[700,5],[1200,7]];
function soundingResult(f){
 const top=f.maxAlt||0;f.maxAlt=0;if(top<20)return '';const old=S.soundingBest||0;let n=0;for(const [h,sci] of SOUND_STEPS)if(top>=h&&old<h)n+=sci;
 S.soundingBest=Math.max(old,top);if(!SB)S.inv.science+=n;baseCache=null;return ' Peak '+kmText(top)+(n?' · +'+n+' science':'')
}
function touchDown(f,b,up,hard){
 // Settle upright on whatever is below.
 const mq=uprightQ(f),y=new V(0,1,0).applyQuaternion(mq);
 mq.premultiply(new T.Quaternion().setFromUnitVectors(y,up)).normalize();f.q.copy(mq);if(!f.plane)f.q.multiply(flightToShip);f.rolling=f.climbed=f.touched=false;
 f.phase='Landed';f.startup=0;f.throttle=f.engineThrottle=0;f.auto=null;f.spin=[0,0,0];f.warp=0;f.body=b.name;f.recover=false;f.chute=f.chutes?(f.chute=='open'?'used':f.chute):null;
 f.rel=up.clone().multiplyScalar(b.r+groundHeight(b,up)-lowest(f,up));f.p.copy(b.p).add(f.rel);f.v.copy(b.v);f.floating=overWater(b,up);f.restQ=f.keel=null;f.wetAt=f.t;if(f.floating)splash(f.p.clone().addScaledVector(up,lowest(f,up)),Math.max(1,f.size*.55));f.agl=0;f.orbitTime=0;f.flux=0;f.lit=false;if(!hard)careerLanded(f,b);f.note=f.unguided&&!hard?soundingResult(f):'';if(f.note&&f!==fly)say(f.name+' landed.'+f.note);
 if(f.kind!='debris'&&!hard){S.completedFlights||={};S.completedFlights[b.name]=true}
}
// Places a vehicle's parts in the world as ordinary, buildable parts.
function plantVehicle(f,b,wreck){unloadCargo(f);
 const up=(f.rel||f.p.clone().sub(b.p)).clone().normalize(),mq=uprightQ(f);
 let centre=f.rel&&f.rel.clone();
 if(f.phase!='Pad'){
  mq.premultiply(new T.Quaternion().setFromUnitVectors(new V(0,1,0).applyQuaternion(mq),up)).normalize();
  if(b.name==globeKey()){const l=frame.clone().invert().multiply(mq),a=Math.round(Math.atan2(2*(l.w*l.y+l.x*l.z),1-2*(l.y*l.y+l.x*l.x))/(Math.PI/2))*Math.PI/2;
   const snapped=frame.clone().multiply(new T.Quaternion().setFromAxisAngle(new V(0,1,0),a));if(snapped.angleTo(mq)<.9)mq.copy(snapped)}
  if(wreck)mq.multiply(new T.Quaternion().setFromAxisAngle(new V(0,0,1),1.15));
  if(f.plane)mq.multiply(planeTurnBack);
  centre=up.clone().multiplyScalar(b.r+groundHeight(b,up)-lowest(f,up,mq))
 }else if(f.plane)mq.multiply(planeTurnBack);
 const k=f.floating&&!wreck&&f.rel?keelOf(f):null;if(k)centre=centre.clone().addScaledVector(up,-k.deep);
 for(const o of f.set){
  const p=o.position.clone().applyQuaternion(mq).add(centre),e=[o.userData.id,0,0,0,0,worldId(b.name),null,o.userData.color||null,p.toArray(),mq.clone().multiply(o.quaternion).toArray(),o.userData.tilt||0,!!wreck];
  if(o.userData.burnt){e[12]||={};e[13]=o.userData.burnt}if(!wreck&&o.userData.st>0){e[12]||={};e[14]=o.userData.st}if(!wreck&&f.named){e[12]||={};e[15]=f.name}if(!wreck){storeState(f,e,o.userData.id)}if(k)(e[12]||={}).sea=[...centre.toArray(),k.deep,k.tall].map(x=>+x.toFixed(2));S.placed.push(e);spawn(e)
 }
 farBaseSig='';baseCache=null
}
function hidePlasma(){plasma.visible=sheath.visible=skinGlow.visible=sparks.visible=false}
function leaveFlight(){showCabin(null);if(fly){for(const o of fly.blocking||[])o.visible=true;for(const w of fly.views||[])if(w.part)w.part.visible=true}fly=0;flightUI.style.display='none';baseLabels.style.display='none';hidePlasma();hand.visible=hot[sel]=='tool'||hot[sel]=='pocket telemetry'}
// Moves the walking area to another place or world.
function reframe(body,q){
 for(const o of objs){const e=o.userData.e;e[8]=globalAt(o.position.x,o.position.y,o.position.z).toArray();e[9]=frame.clone().multiply(o.quaternion).toArray();sc.remove(o)}
 objs=[];nodes.forEach(n=>sc.remove(n));nodes=[];nodeKeys.clear();dropMeshes.splice(0).forEach(m=>sc.remove(m));
 here=S.here=worldId(body);moon=S.moon=here>0;surfaceR=WORLDS[here].r;frame.copy(q).normalize();S.frames||={};S.frames[body]=frame.toArray();
 loadDug();spawnAll();S.drops.forEach(showDrop);farBaseSig='';baseCache=grassAt=null;
 updateSpaceRoot();syncTrees()
}
function standBeside(f,b,exact){
 // Walk out next to the craft, moving the walking area only when it is far away.
 const up=f.p.clone().sub(b.p).normalize(),near=b.name==globeKey()&&localAt(up.clone().multiplyScalar(surfaceR)).length()<95;
 if(!near){const mq=uprightQ(f);mq.premultiply(new T.Quaternion().setFromUnitVectors(new V(0,1,0).applyQuaternion(mq),up));reframe(b.name,mq)}
 const l=localAt(up.multiplyScalar(surfaceR));pos.set(l.x,0,l.z+(exact?0:Math.min(9,f.size+3)));py=Math.max(surfaceY(pos.x,pos.z),seaAt(pos.x,pos.z))+1.7;vy=0;jet=false;yaw=0;pitch=0;roll=0
}
const refund=f=>{unloadCargo(f);if(f.unguided){if(!SB&&f.phase=='Pad'&&f.fuel>0)for(const [k,v] of Object.entries(solidCost(f.set)))S.inv[k]+=v}};
function exitHere(){
 if(!fly)return;const f=fly;if(f.kind=='debris'){canControl();return}
 if(!isCrewed(f)){notify('Nobody is aboard. Walk, swim, sail or fly to it. A marker shows the way');return}
 if(f.phase!='Landed'){notify('Land first, then you can walk around');return}
 const b=bodyState(f.body,f.t);leaveFlight();S.spaceTime=spaceClock=f.t;standBeside(f,b);removeVehicle(f);plantVehicle(f,b);refund(f);save();say(f.floating?'You are in the water next to '+f.name:'Standing on '+worldText(b.name))
}
// A way home from anywhere, so nobody is ever stuck without fuel on another world or adrift in space.
const farAway=()=>!air&&(fly?!fly.ride&&!fly.dock&&fly.phase!='Pad'&&(fly.kind=='eva'||isCrewed(fly))&&(fly.phase!='Landed'||fly.body!='Earth'):here>0);
function callHome(){
 if(!farAway())return;if(mapOpen)toggleMap();
 if(fly&&fly.phase=='Landed'&&fly.kind!='eva')exitHere();
 if(fly){const f=fly;f.auto=f.hold=null;f.throttle=f.engineThrottle=0;f.warp=0;S.spaceTime=spaceClock=f.t;leaveFlight();if(f.kind=='eva')removeVehicle(f);else f.vacant=true}
 reframe('Earth',new T.Quaternion().fromArray(S.frames?.Earth||[0,0,0,1]));let x=0,z=0;
 find:for(let d=0;d<60;d+=3)for(let a=0;a<8;a++){const X=Math.cos(a*.785)*d,Z=Math.sin(a*.785)*d;if(H(X,Z)>=seaAt(X,Z)&&!objs.some(o=>!RUNWAY.includes(o.userData.id)&&Math.hypot(o.position.x-X,o.position.z-Z)<2)){x=X;z=Z;break find}}
 pos.set(x,0,z);py=Math.max(surfaceY(x,z),seaAt(x,z))+1.7;vy=0;jet=false;pitch=roll=0;save();say('Your emergency capsule brought you home. Your craft stayed where it was')
}
let leaveArmed=0;
function backToGround(){
 if(!fly)return;const f=fly;
 if(f.phase=='Pad')return abortOnPad();
 if(f.kind=='eva'){notify('You are out here yourself. Land, or climb back into a ship');return}
 if(isCrewed(f)){if(f.phase=='Landed')return exitHere();notify('You are aboard this ship. Land it, or press Enter to leave the seat');return}
 if(f.auto=='land'&&!f.plane&&f.kind=='probe')f.recover=true;
 const b=nearBody(f),safe=f.recover||orbitInfo(f).pe>(airy(b)?AIR_TOP:30);
 if(f.phase=='Flight'&&f.kind=='probe'&&!safe&&performance.now()-leaveArmed>5000){leaveArmed=performance.now();notify(f.unguided?'The rocket is still flying. Press again to leave it. Its parachute opens by itself':'This probe is not in a stable orbit and will come down. Press again to leave it anyway');return}
 f.auto=null;f.throttle=f.engineThrottle=0;f.warp=0;f.spin=[0,0,0];S.spaceTime=spaceClock=f.t;leaveFlight();absorbTick=1;save();
 say(f.kind=='debris'?'Back at base':'Back at base. '+f.name+(f.phase=='Landed'?' stays where it landed':f.recover?' lands by itself':' carries on without you'))
}
function switchTo(f){
 if(fly||air||!vehicles.includes(f))return;if(f.kind=='crew'&&!hasCore(f)){say(f.name+' is empty and has no probe core, so it cannot be controlled from here');return}
 if(f.kind=='crew')f.vacant=true;if(mapOpen)toggleMap();
 f.moored=false;fly=f;f.t=spaceClock;f.warp=0;f.throttle=f.engineThrottle=0;f.auto=f.recover&&f.phase=='Flight'?'land':null;aimView(f);flightUI.style.display='block';
 notify(f.kind=='debris'?'Viewing '+f.name+'. Debris cannot be controlled':'Now controlling '+f.name);flightReadout(f);save()
}
// After an uncrewed craft is lost, the view stays where it happened until you go back.
let wreckCam=null;const wreckUI=document.createElement('div');wreckUI.id='wreckUI';wreckUI.className='p';wreckUI.style.cssText='display:none;left:50%;transform:translateX(-50%);top:calc(10px + env(safe-area-inset-top,0px));z-index:6;text-align:center;width:max-content;max-width:92%';
wreckUI.innerHTML='<b></b><small style="display:block;margin:2px 0 6px"></small><button>Back to the ground (F)</button>';document.body.appendChild(wreckUI);wreckUI.querySelector('button').onclick=()=>leaveWreck();
function watchWreck(f,b,why,part=null){
 const rel=f.p.clone().sub(b.p),speed=f.v.distanceTo(b.v);wreckCam={body:b.name,rel,f:part,x:f.lookX||0,y:viewOf(f)?.scope?f.lookY||0:-.25,size:Math.max(1.5,f.size)};
 wreckUI.children[0].textContent=f.name+' '+(why=='burn'?'burned up':part?'lost its controls':'crashed');wreckUI.children[1].textContent=worldText(b.name)+' · '+Math.round(speed)+' m/s'+(why=='burn'?' · '+kmText(Math.max(0,rel.length()-b.r))+' up':'')+' · drag to look around, scroll to zoom';wreckUI.style.display='block';hand.visible=false
}
function leaveWreck(){if(!wreckCam)return;wreckCam=null;wreckUI.style.display='none';hand.visible=hot[sel]=='tool'||CARRIED.includes(hot[sel]);if(!fly&&!air)say('Back at base')}
function wreckView(){
 const w=wreckCam,b=bodyState(w.body,spaceClock);if(w.f){if(vehicles.includes(w.f))w.rel.copy(w.f.p).sub(b.p);else w.f=null}
 const p=b.p.clone().add(w.rel),up=w.rel.clone().normalize();let ref=new V(0,0,1).addScaledVector(up,-up.z);if(ref.lengthSq()<.01)ref=new V(1,0,0).addScaledVector(up,-up.x);
 camQ.setFromRotationMatrix(new T.Matrix4().lookAt(new V(),ref.normalize(),up)).multiply(new T.Quaternion().setFromEuler(new T.Euler(w.y-.16,w.x,0,'YXZ')));
 const eye=p.addScaledVector(new V(0,0,1).applyQuaternion(camQ),(7+w.size*2)*zoom.o),e=eye.clone().sub(b.p),l=e.length();e.multiplyScalar(1/l);const low=Math.max(groundHeight(b,e),overWater(b,e)?SEA:-1e4)+1.2-(l-b.r);if(low>0)eye.addScaledVector(e,low);
 cam.position.copy(toScene(eye));cam.quaternion.copy(frameInv).multiply(camQ);hand.visible=false
}
function destroyVehicle(f,b,why){
 const active=fly===f,crew=isCrewed(f);if(active){if(!crew&&why!='station'&&f.kind!='eva')watchWreck(f,b,why);leaveFlight();S.spaceTime=spaceClock=f.t}
 removeVehicle(f);{const up=f.p.clone().sub(b.p).normalize(),hard=f.v.distanceTo(b.v),lit=why!='burn'&&f.fuel>1;if(why=='burn')shatter(f,f.set,new V());blast(f.p.clone(),why=='burn'?f.v:b.v,Math.min(4,f.size*.6+(lit?1:0)),why=='burn');if(why!='burn'){spray(f.p.clone().addScaledVector(up,.5),b.v,f.t,f.set.length*2+4,Math.min(26,5+hard*.35),up);hitLink.burst?.(f.p.clone().addScaledVector(up,.5),b.v,Math.min(24,f.set.length*2+4),Math.min(26,5+hard*.35),Math.min(4,f.size*.6))}}
 const keep=why=='crush'||why=='burn'&&!crew?[]:f.set.filter((o,i)=>['hull','ship wall','floor'].includes(o.userData.id)||i%4==0);
 if(crew&&active)standBeside(f,b);
 if(keep.length&&S.placed.length<4000){f.set=keep;f.phase='Flight';f.rel=null;plantVehicle(f,b,true)}
 if(active){save();say(why=='burn'?f.name+' burned up in the atmosphere':why=='station'?f.name+' hit the station':why=='crush'?f.name+' was crushed deep inside '+b.name:'Crash landing on '+b.name+' · recover parts with Z')}
 else if(f.kind!='debris')say('Signal lost: '+f.name+(why=='burn'?' burned up':why=='crush'?' was crushed by '+b.name:' crashed'))
}
// What the next press of the stage key would do: cuts are the decouplers that let go, to is the stage it starts. bad says why it cannot.
function splitStage(set,at=1){
 const plan=hasPlan(set),couplers=set.filter(o=>isDecoupler(o.userData.id));let to=at,mine=null;
 if(plan){to=Math.min(...set.filter(staged).map(stageOf).filter(n=>n>at));if(!Number.isFinite(to))return null;mine=couplers.filter(o=>stageOf(o)<=to);if(!mine.length)return {cuts:[],kept:set,detached:[],to}}
 if(!couplers.length)return null;
 const heavy=set.reduce((m,o)=>{const u=partUnits(o.userData.id);m.x+=o.position.x*u;m.z+=o.position.z*u;m.u+=u;return m},{x:0,z:0,u:1e-9}),aside=o=>Math.hypot(o.position.x-heavy.x/heavy.u,o.position.z-heavy.z/heavy.u)>.8?1:0;
 // A core in a side booster never takes over from one in the middle.
 const brains=set.filter(o=>['pilot seat','cockpit','space capsule','probe core','guidance core'].includes(kin(o.userData.id))).sort((a,b)=>aside(a)-aside(b)||b.position.y-a.position.y),control=brains.find(isSeat)||brains[0];
 if(!control)return {bad:'No control module'};
 const boxes=new Map(set.map(o=>[o,shipBox(o)])),far=o=>o.position.distanceTo(control.position),wide=o=>Math.hypot(o.position.x-control.position.x,o.position.z-control.position.z);
 const midOf=o=>boxes.get(o).getCenter(new V()),centre=midOf(control);
 // Something else still holds the two halves together, such as a tank or a beam that touches both. Then everything on the far side of the decoupler lets go.
 const breakBy=cuts=>{const gone=new Set();
  for(const d of cuts){const at=midOf(d),dir=axisOf(d);if(kin(d.userData.id)=='decoupler'&&/radial/.test(d.userData.id)){dir.set(at.x-heavy.x/heavy.u,0,at.z-heavy.z/heavy.u);if(dir.lengthSq()<1e-4)continue;dir.normalize()}
   if(centre.clone().sub(at).dot(dir)>0)dir.negate();const past=set.filter(o=>o!==d&&!cuts.includes(o)&&midOf(o).sub(at).dot(dir)>.05),near=past.filter(o=>joined(d,[d,o],boxes).length>1);for(const n of near)for(const o of joined(n,past,boxes))gone.add(o)}
  const kept=joined(control,set.filter(o=>!gone.has(o)),boxes,cuts);return {cuts,kept,detached:set.filter(o=>!kept.includes(o)),to,forced:true}};
 const cutting=cuts=>{const kept=joined(control,set,boxes,cuts),c={cuts,kept,detached:set.filter(o=>!kept.includes(o)),to};return c.detached.length>c.cuts.length?c:breakBy(cuts)};let c;
 if(plan)c=cutting(mine);else{
  // The farthest stage goes first, and side boosters at the same height go together so the craft stays balanced.
  // A stage that still carries another one waits until that one is gone.
  const left=couplers.sort((a,b)=>far(b)-far(a)).slice(),L=[];while(left.length){const a=left[0],same=left.filter(b=>b===a||wide(a)>.6&&b.userData.id==a.userData.id&&Math.abs(b.position.y-a.position.y)<.3&&Math.abs(wide(b)-wide(a))<.3);L.push(cutting(same));for(const o of same)left.splice(left.indexOf(o),1)}
  c=L.find(c=>!c.forced&&c.detached.length>c.cuts.length&&!c.detached.some(o=>isDecoupler(o.userData.id)&&!c.cuts.includes(o)))||L.find(c=>c.detached.length>c.cuts.length&&!c.detached.some(o=>isDecoupler(o.userData.id)&&!c.cuts.includes(o)))||L[0]
 }
 if(c.detached.length<=c.cuts.length)return {bad:'There is nothing left for this decoupler to drop'};
 const kept=c.kept;const core=kept.some(o=>isCore(o.userData.id)||kin(o.userData.id)=='space capsule');if(!core&&(!kept.some(o=>o.userData.id=='control lever')||!kept.some(o=>kin(o.userData.id)=='antenna'))||!kept.some(isBattery))return {bad:'Keep controls, antenna and battery on the active stage'};
 return c
}
// Every part that hangs together with this one when the cuts let go.
function joined(from,set,boxes,cuts=[]){
 function touching(a,b){
  const A=boxes.get(a),B=boxes.get(b);let overlap=0;
  for(const k of ['x','y','z']){
   const d=Math.min(A.max[k],B.max[k])-Math.max(A.min[k],B.min[k]);
   if(d<-.06)return false;if(d>.06)overlap++
  }return overlap>=2
 }
 const got=[from],left=new Set(set);left.delete(from);for(const o of cuts)left.delete(o);for(let i=0;i<got.length;i++)for(const o of left)if(touching(got[i],o)){got.push(o);left.delete(o)}
 return got
}
// What falls away in one go, piece by piece.
function piecesOf(gone,many){const out=[];if(!many)return gone.length?[gone]:out;const boxes=new Map(gone.map(o=>[o,shipBox(o)])),left=new Set(gone);while(left.size){const g=joined([...left][0],[...left],boxes);g.forEach(o=>left.delete(o));out.push(g)}return out}
// A dropped stage with a core and an engine flies itself down. LAND_DV is the speed it has to take away after the air has done its part.
const LAND_DV=300,landsItself=(g,prop)=>g.some(o=>isCore(o.userData.id))&&g.some(o=>engineSpec[o.userData.id]?.fuel==(prop||'fuel')&&engineSpec[o.userData.id].fuel!='solid')&&g.some(o=>tankSpec[o.userData.id]?.fuel==(prop||'fuel'));
function landFuel(g,prop){if(opts.landback===false||!landsItself(g,prop))return 0;const s=shipStats(g,prop),k=HEFT[prop||'fuel'],t=s.mass*s.accel;return t?Math.min(s.tank*.35,s.mass*(Math.exp(LAND_DV*s.burnRate*k/t)-1)/k):0}
function separateStage(){
 if(!canControl()||fly.phase=='Pad')return;if(fly.dock){notify('Undock before you drop a stage (G)');return}
 const f=fly,c=splitStage(f.set);
 if(!c){notify('No decoupler attached');return}if(c.bad){notify(c.bad);return}
 const {cuts,kept,detached,to}=c,plan=hasPlan(f.set),shift=()=>{if(plan)for(const o of kept)if(staged(o))o.userData.st=Math.max(1,stageOf(o)-to+1)};
 if(!cuts.length){shift();restat(f);weigh(f);f.stageAt=null;play('stage');save();notify('Next stage. More engines lit');return}
 if(vehicles.filter(v=>v.kind=='debris').length>=80){notify('Debris limit reached');return}
 const mq=f.q.clone().multiply(shipToFlight),mid=set=>{const b=new T.Box3();set.forEach(o=>b.union(shipBox(o)));return b.getCenter(new V())};
 const gone=detached.filter(o=>!cuts.includes(o)),ck=mid(kept),keep=Math.min(f.fuel,shipStats(kept,f.propellant,to).tank);for(const o of gone)o.userData.st=0;
 // Side boosters fall away one by one, each to its own side.
 const groups=piecesOf(gone,cuts.length>1);
 const some=groups.some(g=>landFuel(g,f.propellant)),tanks=groups.map(g=>some&&!landsItself(g,f.propellant)?0:shipStats(g,f.propellant).tank),all=sumUp(tanks),spare=Math.min(all,f.fuel-keep),news=[];play('stage');
 groups.forEach((gone,n)=>{
  const cd=mid(gone),away=cd.clone().sub(ck).normalize().applyQuaternion(mq),stats=shipStats(gone,f.propellant),d={...packVehicle({...f,set:gone}),id:Date.now()+'-'+Math.random(),name:'',kind:'debris',type:null,mark:null,cargo:null,fuel:all?spare*tanks[n]/all:0,recover:false,vacant:false,floating:false,throttle:0,engineThrottle:0,auto:null,hold:null,node:null,trip:null,missing:null,chute:null,unguided:false,camIndex:0,ablator:0,phase:'Flight',rel:null};
  d.p=f.p.clone().add(cd.clone().applyQuaternion(mq)).toArray();d.v=f.v.clone().addScaledVector(away,groups.length>1?3:1.4).toArray();
  d.parts.forEach(p=>p.p=vec(p.p).sub(cd).toArray());d.spin=[.12,.05,.03];
  const brain=gone.some(o=>isCore(o.userData.id)),smart=brain&&landsItself(gone,f.propellant)&&d.fuel>.5;
  // Anything with a core stays a craft of its own that you can fly.
  if(brain){d.kind='probe';d.recover=smart;d.spin=[0,0,0];d.power=stats.capacity;d.name=nextName(stats.engines?'Booster':'Probe');if(!smart&&stats.chutes&&airy(nearBody(f)))d.chute='armed'}else{d.name=nextName('Debris');if(stats.chutes)d.chute='armed'}
  news.push([d,smart,brain])
 });
 shift();f.missing=null;f.model.remove(...detached);kept.forEach(o=>o.position.sub(ck));f.p.add(ck.clone().applyQuaternion(mq));f.set=kept;
 f.fuel=keep;restat(f);weigh(f);if(f.phase=='Landed'){f.phase='Flight';f.rel=null}
 f.auto=null;f.throttle=f.engineThrottle=0;f.young=f.t+2;{const L=[f];for(const [d] of news){const v=unpackVehicle(d);v.young=f.t+2;L.push(v)}letApart(L)}save();const [d,smart,brain]=news[0];
 notify(news.length>1?news.length+' parts of the stage separated'+(news.some(x=>x[1])?'. They fly themselves back to the ground':news.some(x=>x[0].chute)?'. They come down on parachutes':''):'Stage separated. '+d.name+(smart?' is flying itself back to the ground':d.chute?' comes down on its parachute':brain?' is a probe now. Pick it on the map to fly it':' is now its own vehicle'))
}
// ---- Stage plans.
// The stages the game would choose, written down as numbers so they can be changed.
function planFrom(set,prop){
 for(const o of set)o.userData.st=0;const L=stagesOf(set,prop),st=new Map();
 L.forEach((g,i)=>{for(const o of g.fires)if(!st.has(o))st.set(o,i+1);for(const o of g.cuts)st.set(o,i+2)});
 for(const o of set)if(staged(o))o.userData.st=st.get(o)||(isDecoupler(o.userData.id)?L.length+1:1)
}
const countUp=L=>{const n=new Map();for(const o of L)n.set(o.userData.id,(n.get(o.userData.id)||0)+1);return [...n].map(([id,k])=>(k>1?k+' × ':'')+NAME(id)).join(', ')};
// One line for each stage: what it drops, what it lights and how much speed it gives.
function stageLines(set,prop,fuel){
 const L=stagesOf(set,prop),D=dvOf(L,fuel);let last=[];return L.map((g,i)=>{const lit=[...g.fires.filter(o=>!last.includes(o)),...(g.solids||[])],was=L[i-1],drop=was?was.cuts:[];last=g.fires;
  return 'Stage '+(i+1)+' · '+[drop.length&&'drops '+(was.gone-drop.length)+' parts',lit.length?'fires '+countUp(lit):g.fires.length&&i?'keeps burning':!g.fires.length&&'no engine burns',g.back>=.5&&'saves '+Math.round(g.back)+' to land by itself',D[i]>=1&&Math.round(D[i])+' m/s'].filter(Boolean).join(' · ')})
}
function planProblems(set,prop){
 if(!hasPlan(set))return [];const L=stagesOf(set,prop),W=[],lit=new Set(L.flatMap(g=>g.fires)),bad=L.find(g=>g.bad);
 if(!L[0].fires.length)W.push(['No engine burns in stage 1','It cannot lift off until you press Space again']);
 if(bad)W.push(['Stage '+(L.indexOf(bad)+2)+' cannot start',bad.bad]);
 const never=set.filter(o=>engineSpec[o.userData.id]?.fuel==(prop||'fuel')&&!lit.has(o));if(never.length&&!bad)W.push([countUp(never)+' never burns','It is dropped before its stage starts']);
 return W
}
// Which stage each engine and decoupler belongs to. Works on the ground and in flight.
function stagePanel(set,prop,fuel,o,back,changed){
 const draw=()=>{
  const add=panel(o,'Stages'),plan=hasPlan(set),low=Math.min(...set.map(p=>p.position.y)),mid=set.filter(p=>!staged(p)),cx=mid.length?sumUp(mid.map(p=>p.position.x))/mid.length:0,cz=mid.length?sumUp(mid.map(p=>p.position.z))/mid.length:0;
  const keepPlan=()=>{for(const p of set)if(p.userData.e){const e=p.userData.e;if(p.userData.st>0||e[14])e[14]=p.userData.st||0}changed?.();save()};
  add(plan?'Your own plan. Space starts the next stage: its decouplers let go first, then its engines light':'Automatic: the lowest stage goes first, side boosters go together, and upper engines wait for their turn');
  for(const t of stageLines(set,prop,fuel)){const r=add(t);r.className='stageRow'}
  warnRows(add,planProblems(set,prop));
  if(!plan)add('Make my own plan',()=>{planFrom(set,prop);keepPlan();draw()});else{
   // Parts of one kind at the same height and distance from the middle move together.
   const G=new Map();for(const p of set)if(staged(p)){const side=Math.hypot(p.position.x-cx,p.position.z-cz),k=[p.userData.id,stageOf(p),Math.round((p.position.y-low)*2),Math.round(side*2)].join();(G.get(k)||G.set(k,{at:stageOf(p),y:p.position.y-low,side,L:[]}).get(k)).L.push(p)}
   for(const g of [...G.values()].sort((a,b)=>a.at-b.at||a.y-b.y)){
    const r=document.createElement('div'),t=document.createElement('span'),n=document.createElement('b'),step=d=>{const b=document.createElement('button');b.textContent=d<0?'−':'+';const least=isDecoupler(g.L[0].userData.id)?2:1;b.disabled=g.at+d<least||g.at+d>12;b.setAttribute('aria-label',(d<0?'Earlier':'Later')+' stage');b.onclick=()=>{for(const p of g.L)p.userData.st=g.at+d;keepPlan();draw()};return b};
    r.className='stagePick';t.textContent=countUp(g.L)+' · '+(g.y<.6?'bottom':Math.round(g.y)+' m up')+(g.side>.6?', side':'');n.textContent='Stage '+g.at;r.append(t,step(-1),n,step(1));$('smelt').appendChild(r)}
   add('Back to automatic',()=>{for(const p of set)p.userData.st=0;keepPlan();draw()})
  }
  add('Done',back)
 };draw()
}
function flightStages(){const f=fly;if(!canControl())return;if(f.unguided||!f.set.some(staged)){notify('This craft has no stages');return}stagePanel(f.set,f.propellant||'fuel',f.fuel,null,closeSmelt,()=>{f.stageAt=null;restat(f);weigh(f)})}
// ---- Names. A craft without its own name is called Probe 1, Probe 2 and so on.
const cleanCraft=t=>String(t??'').replace(/[\x00-\x1f<>&"]/g,'').replace(/\s+/g,' ').trim().slice(0,24).trim();
// Two craft never share a name: the second one gets a number.
const freeName=(n,me)=>{const taken=t=>vehicles.some(v=>v!==me&&v.name==t);if(!taken(n))return n;for(let i=2;;i++){const t=n.slice(0,20).trim()+' '+i;if(!taken(t))return t}};
const nameFor=(kind,typed)=>{const n=cleanCraft(typed);return n?{name:freeName(n),named:true}:{name:nextName(kind)}};
const partsName=set=>{for(const o of set)if(o.userData.e?.[15])return cleanCraft(o.userData.e[15]);return ''};
// The name field in the flight check. The name stays with the parts until you launch.
function nameRow(add,set,kind){
 const row=add('');if(!row)return ()=>partsName(set);row.className='nameRow';const l=document.createElement('label'),i=document.createElement('input');l.textContent='Name';l.append(i);i.id='craftName';i.maxLength=24;i.autocomplete='off';i.spellcheck=false;i.placeholder=kind+' '+((S.names?.[kind]||0)+1);i.value=partsName(set);
 i.onkeydown=e=>{e.stopPropagation();if(e.code=='Enter'||e.code=='Escape'){e.preventDefault();i.blur()}};i.onkeyup=e=>e.stopPropagation();
 i.oninput=()=>{const n=cleanCraft(i.value);for(const o of set){const e=o.userData.e;if(n){e[12]||={};e[15]=n}else if(e[15])e[15]=null}};i.onchange=save;row.append(l);return ()=>i.value
}
const renameBox=document.createElement('div');renameBox.id='renameBox';renameBox.style.display='none';document.body.appendChild(renameBox);
const renaming=()=>renameBox.style.display!='none',closeRename=()=>{renameBox.style.display='none';renameBox.replaceChildren()};
function renameCraft(v,name){const n=cleanCraft(name);if(!n||!vehicles.includes(v))return false;v.name=freeName(n,v);v.named=true;save();if(v===fly)flightReadout(v);if(mapOpen){mapList();drawMap()}notify('It is now called '+v.name);return true}
function openRename(v){
 if(!v||v.kind=='eva')return;releaseMouse();const box=document.createElement('form'),h=document.createElement('b'),i=document.createElement('input'),row=document.createElement('div'),ok=document.createElement('button'),no=document.createElement('button');box.className='p';h.textContent=v.name;i.id='renameText';i.maxLength=24;i.autocomplete='off';i.spellcheck=false;i.value=v.name;ok.textContent='Save';ok.type='submit';no.textContent='Cancel';no.type='button';no.onclick=closeRename;
 box.onsubmit=e=>{e.preventDefault();if(!cleanCraft(i.value))return i.focus();v.type=type.value==auto?null:type.value;v.mark=mark.value=='auto'?null:mark.value;if(i.value!==v.name)renameCraft(v,i.value);else notify('Saved');save();if(mapOpen){mapList();drawMap()}closeRename()};renameBox.onkeydown=e=>{e.stopPropagation();if(e.code=='Escape'){e.preventDefault();closeRename()}};renameBox.onkeyup=e=>e.stopPropagation();
 const pickOne=(id,text,list,now)=>{const l=document.createElement('label'),q=document.createElement('select');l.textContent=text;q.id=id;for(const [k,t] of list)q.append(new Option(t,k,false,k==now));l.append(q);return [l,q]};
 const auto=typeOf({...v,type:null}),[tl,type]=pickOne('craftType','Type',Object.keys(CRAFT_TYPES).map(k=>[k,CRAFT_TYPES[k]+' '+k]),typeOf(v)),[ml,mark]=pickOne('craftMark','Marker',MARKS.map(k=>[k,MARK_TEXT[k]]),markFor(0,v));
 row.append(ok,no);box.append(h,i,tl,ml,row);renameBox.replaceChildren(box);renameBox.style.display='flex';i.focus();i.select()
}
const nextName=k=>{S.names||={};S.names[k]=(S.names[k]||0)+1;return k+' '+S.names[k]};
// Coasting vehicles keep moving while you are on the ground or flying something else.
function updateVehicles(t){
 for(const f of [...vehicles])try{
  if(f!==fly){
   if(f.moored)moor(f,t);else
   if(f.dock&&!f.dock.lead)dockPose(f,t);
   else if(grounded(f)){const b=bodyState(f.body,t);restAt(f,b,t);f.t=t}
   else{let left=Math.max(0,t-f.t),guard=0;
    while(left>1e-6&&guard++<4000){
     const name=bodyNameAt(f.p,f.t),b=bodyState(name,f.t),dist=f.p.distanceTo(b.p),alt=dist-b.r,step=Math.min(alt<AIR_TOP+100||f.recover?.05:Math.max(.5,coastStep(f,b,alt)),left);if(alt>=PEAKS)f.agl=alt;if(f.recover)recoverStep(f,b,step);
     if(alt>(airy(b)?AIR_TOP:200))glide(f,f.t,step);else{f.v.addScaledVector(gravityAt(f.p,f.t),step);f.p.addScaledVector(f.v,step)}f.t+=step;left-=step;
     const spin=vec(f.spin||[0,0,0]);if(spin.lengthSq()>1e-8)f.q.multiply(new T.Quaternion().setFromAxisAngle(spin.clone().normalize(),spin.length()*step)).normalize();
     const b2=bodyState(name,f.t);if(aero(f,b2,f.p.distanceTo(b2.p),step))break
     if(alt<PEAKS&&contact(f,b2))break
    }f.t=t;if(f.recover)f.auto=null}
  }
  if(vehicles.includes(f)){placeModel(f);updateCanopy(f);poseVehicle(f)}f.faults=0
 }catch(e){if(!f.faults)console.error(e);f.faults=(f.faults||0)+1;if(f.t<t)f.t=t;if(f.faults>8&&vehicles.includes(f))setCraftAside(f,e.message)}
}
function contact(f,b){
 const r=f.p.clone().sub(b.p),dist=r.length(),up=r.clone().multiplyScalar(1/dist),rel=f.v.clone().sub(b.v),vr=rel.dot(up);
 // A gas giant has no ground: the deeper you fall, the harder the clouds press.
 if(b.gas){const h=dist-b.r;if(h<520&&f.kind!='debris'&&!S.zogDive&&!f.ghost){S.zogDive=true;S.inv.science+=60;notify('First dive into the clouds of '+b.name+': +60 science');save()}if(h<330&&f===fly&&!f.creaks){f.creaks=true;notify('The hull creaks. The pressure crushes the ship if you go deeper')}else if(h>450)f.creaks=false;if(h>140)return false;destroyVehicle(f,b,'crush');return true}
 if(f.plane&&f.chute!='open')return planeContact(f,b,up,dist,rel);
 f.agl=dist+lowest(f,up)-b.r-groundHeight(b,up);if(f.lifting){if(f.agl>.6)f.lifting=false;else if(vr>-.4)return false}if(f.agl>0||vr>.2)return false;
 const side=rel.addScaledVector(up,-vr).length();
 const wet=overWater(b,up);if(Math.abs(vr)<=(wet?12:f.unguided&&f.chute=='open'&&f.chuteK>.9?Math.max(11,softLimit(f)):softLimit(f))&&side<=(wet?15:9)){touchDown(f,b,up);if(f===fly)notify((f.floating?'Splashdown':'Touchdown on '+worldText(b.name))+'.'+(f.note||'')+(f.kind=='debris'?'':' '+(isCrewed(f)?'Press Enter to step out':'Press B to go back to your base. A marker will lead you to it')));save()}
 else if(!wet||!seaCrash(f,b,up,Math.hypot(vr,side)))destroyVehicle(f,b,'crash');return true
}
// Water is softer than rock. The parts that hit first are lost, joints snap, and what is left floats as craft of their own.
function seaCrash(f,b,up,s){
 const N=f.set.length;if(f.kind=='eva'||s>130||N<2&&s>45)return false;
 const mq=modelQ(f),high=o=>new V(0,partH(o.userData.id)/2,0).applyQuaternion(o.quaternion).add(o.position).applyQuaternion(mq).dot(up)+(isSeat(o)?1e3:0),L=[...f.set].sort((a,b)=>high(a)-high(b)),lose=L.slice(0,Math.min(N-1,Math.round(N*Math.max(0,(s-12)/110)))),mine=f===fly,name=f.name,had=new Set(vehicles);
 let k=0;const joint=new Map(),snap=(a,b)=>{const id=[f.set.indexOf(a),f.set.indexOf(b)].sort((x,y)=>x-y).join();if(!joint.has(id))joint.set(id,(k+=.618034)%1<(s-18)/110);return joint.get(id)};
 f.v.copy(b.v);const left=lose.length||s>25?breakCraft(f,f.set.indexOf(L[0]),Math.min(60,s),null,false,false,lose,snap):f,pieces=vehicles.filter(v=>v===left||!had.has(v)&&v.kind!='eva');
 pieces.forEach((v,i)=>{const u=v.p.clone().sub(b.p).normalize();if(i){const a=i*2.4,x=new V(0,0,1).cross(u);if(x.lengthSq()<.01)x.set(1,0,0);x.normalize();u.multiplyScalar(b.r).addScaledVector(x,Math.cos(a)*(2+v.size+i)).addScaledVector(x.clone().cross(u).normalize(),Math.sin(a)*(2+v.size+i)).normalize()}
  if(v.kind=='debris'&&v!==f&&v.set.some(o=>isCore(o.userData.id))){v.kind='probe';v.name=nextName('Probe')}v.plane=v===f&&v.plane;touchDown(v,b,u,true)});
 save();const n=pieces.length,m=name+' hit the water at '+Math.round(s)+' m/s. '+(lose.length?lose.length+(lose.length==1?' part':' parts')+' lost, ':'')+(n==1?'the rest floats':n+' pieces float')+'. A recovery ship can lift them out';if(mine&&fly===f)notify(m);else if(mine||f.kind!='debris')say(m);return true
}
// Anything that comes to rest near your base becomes ordinary parts again.
let absorbTick=0;
function absorbLanded(){
 for(const f of [...vehicles]){if(f===fly||f.phase!='Landed'||f.body!=globeKey())continue;const l=localAt(f.rel);if(Math.hypot(l.x,l.z)>140||l.y< -60)continue;
  removeVehicle(f);plantVehicle(f,bodyState(f.body,spaceClock),false);refund(f);say(f.name+' is parked here')}
}
const stationModel=new T.Group();spaceRoot.add(stationModel);
// ---- The control room: a tracking module with a glass dome, where you can sit and fly probes.
let friendStation=null;const stationParts=()=>S.station?.length?S.station:friendStation||[];
const DOME=new V(0,0,14.2),domeAt=L=>DOME.clone().setX(Math.max(0,L.indexOf('tracking module'))*45),controlRoom=()=>S.station?.includes('tracking module');
function stationPoint(t,local){const s=stationState(t),w=Math.sqrt(E.mu/(E.r+STATION_ALT)**3),o=local.clone().applyAxisAngle(new V(0,0,1),s.a);return {p:s.p.clone().add(o),v:s.v.clone().add(new V(-o.y*w,o.x*w,0)),q:new T.Quaternion().setFromAxisAngle(new V(0,0,1),s.a)}}
// Someone at the controls: a suit with a lit tablet in both hands.
function controller(){const g=new T.Group(),a=make('astronaut');a.position.y=.96;g.add(a);const t=new T.Group();t.position.set(0,1.02,-.42);t.rotation.x=.6;mesh(box(.46,.03,.32),dark,0,0,0,t);const s=mesh(box(.4,.012,.26),new T.MeshBasicMaterial({color:0x7fe0ff}),0,.022,0,t);s.castShadow=false;g.add(t);return g}
let stationMan=null,groundMan=null;
const flyingRemote=()=>!!fly&&fly.kind!='eva'&&!isCrewed(fly);
function showController(dt){
 if(flyingRemote()&&!S.aboard&&!air){
  if(!groundMan){groundMan=controller();sc.add(groundMan)}
  const y=Math.max(H(pos.x,pos.z),seaAt(pos.x,pos.z)-1),l=localAt(fly.p.clone().sub(bodyState(globeKey(),spaceClock).p)),a=Math.atan2(-(l.x-pos.x),-(l.z-pos.z));groundMan.visible=true;groundMan.position.set(pos.x,y,pos.z);
  if(Math.hypot(l.x-pos.x,l.z-pos.z)>2){let d=(a-groundMan.rotation.y)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;groundMan.rotation.y+=d*Math.min(1,dt*2)}
 }else if(groundMan)groundMan.visible=false;
 if(stationMan)stationMan.visible=!!S.aboard
}
const nearStation=f=>{if(!f||!S.station?.length)return false;const a=f.kind=='eva'?stationPoint(f.t,domeAt(S.station)):stationPort(f.t);return f.p.distanceTo(a.p)<(f.kind=='eva'?45:40)&&f.v.distanceTo(a.v)<(f.kind=='eva'?7:3)};
function enterStation(){
 const f=fly;if(!f||!(f.kind=='eva'||isCrewed(f))||!nearStation(f))return false;
 if(!controlRoom()){notify('The station has no tracking module yet, so there is nowhere to sit');return f.kind!='eva'?false:true}
 if(f.dock){notify('Undock from the other ship first');return true}
 stopWork();if(f.kind=='eva'){leaveFlight();removeVehicle(f);S.aboard='suit'}else{f.auto=f.hold=f.node=f.trip=null;f.throttle=f.engineThrottle=0;f.warp=0;f.vacant=true;f.moored=true;f.spin=[0,0,0];leaveFlight();S.aboard=f.id}
 S.spaceTime=spaceClock=f.t;mapObj=null;save();toggleMap(true);notify('You are in the control room. Pick a probe to fly it from here');return true
}
function leaveStation(){
 if(!S.aboard||fly)return;const v=vehicles.find(v=>v.id===S.aboard&&v.moored);S.aboard=null;if(mapOpen)toggleMap();
 if(v){v.moored=false;v.vacant=false;v.kind='crew';v.t=spaceClock;v.warp=0;fly=v;notify('Back in the seat of '+v.name)}
 else{const a=stationPoint(spaceClock,domeAt(S.station||[]).add(new V(0,0,9)));fly=unpackVehicle({id:Date.now()+'-'+Math.random(),name:'You',kind:'eva',p:a.p.toArray(),v:a.v.toArray(),q:a.q.toArray(),rel:null,body:null,t:spaceClock,parts:[{id:'astronaut',p:[0,0,0],q:[0,0,0,1],c:null,tilt:0}],phase:'Flight',startup:0,orbitTime:0,engineThrottle:0,throttle:0,spin:[0,0,0],target:'Station',fuel:100,propellant:'suit',power:100,heat:0,ablator:0,chute:null,chuteK:0,origin:'Earth',sas:true,camIndex:0,auto:null,warp:0,hold:null});notify('You are outside the station in your suit')}
 aimView(fly);flightReadout(fly);flightUI.style.display='block';save()
}
// A ship tied up at the station moves along with it.
function moor(f,t){const L=(S.station?.length||1),a=stationPoint(t,new V(Math.max(0,L-1)*45+30+f.size,0,0));f.p.copy(a.p);f.v.copy(a.v);f.q.copy(a.q).multiply(new T.Quaternion().setFromUnitVectors(new V(0,0,-1),new V(-1,0,0)));f.t=t;f.agl=STATION_ALT}
let stationSig='';
function updateStation(t){
 const a=stationState(t),parts=stationParts();stationModel.visible=!!parts.length;
 stationModel.position.copy(a.p);stationModel.rotation.z=a.a;
 const sig=JSON.stringify(parts);if(sig==stationSig)return;stationSig=sig;
 while(stationModel.children.length)stationModel.remove(stationModel.children[0]);
 stationMan=null;if(!parts.length)return;
 const metal=mat(0xc6d0da,{metalness:.45,roughness:.4,flatShading:false,map:mt}),blue=mat(0x1f4d9c,{metalness:.6,roughness:.25}),lamp=new T.MeshBasicMaterial({color:0xffe9b0});
 parts.forEach((id,i)=>{
  const x=i*45;
  if(id=='solar array'){for(const z of [-22,22])for(let k=-1;k<=1;k++)mesh(box(5,.5,11),blue,x,0,z+k*12,stationModel);mesh(box(.8,.8,70),metal,x,0,0,stationModel);mesh(box(45,2,2),metal,x-20,0,0,stationModel)}
  else{mesh(cyl(12,12,38,32),metal,x,0,0,stationModel).rotation.z=Math.PI/2;
   for(const k of [-13,0,13])mesh(cyl(12.6,12.6,1.6,32),dark,x+k,0,0,stationModel).rotation.z=Math.PI/2;
   for(let k=0;k<8;k++)mesh(box(2,1,.4),lamp,x-7+(k%4)*4.6,k<4?3:-3,12,stationModel);
   mesh(box(10,4,4),metal,x+21,0,0,stationModel);
   if(id=='tracking module'){
    mesh(cyl(3.2,3.2,3,28),dark,x,0,12.2,stationModel).rotation.x=Math.PI/2;const glass=mesh(new T.SphereGeometry(3,28,16,0,Math.PI*2,0,Math.PI/2).rotateX(Math.PI/2),mat(0x9fdcff,{transparent:true,opacity:.22,metalness:.4,roughness:.1,flatShading:false,depthWrite:false}),x,0,13.7,stationModel);glass.castShadow=false;
    const dish=mesh(new T.SphereGeometry(5,24,10,0,Math.PI*2,0,Math.PI*.32),metal,x+9,0,-15,stationModel);dish.rotation.x=Math.PI/2;dish.material=dish.material.clone();dish.material.side=T.DoubleSide;mesh(cyl(.4,.4,6,10),metal,x+9,0,-13,stationModel).rotation.x=Math.PI/2;
    mesh(box(2.2,.5,.9),lamp,x,1.5,14.1,stationModel);
    if(!stationMan&&S.station?.length){stationMan=controller();stationMan.position.set(x,0,13.75);stationMan.rotation.x=Math.PI/2;stationMan.visible=!!S.aboard;stationModel.add(stationMan)}}}
 })
}
function stationPort(t){
 const s=stationState(t),w=Math.sqrt(E.mu/(E.r+STATION_ALT)**3),a=s.a;
 const d=Math.max(0,(S.station?.length||1)-1)*45+26;
 const offset=new V(Math.cos(a)*d,Math.sin(a)*d,0);
 return {p:s.p.clone().add(offset),v:s.v.clone().add(new V(-offset.y*w,offset.x*w,0))}
}
function dockStation(){
 if(!canControl())return;const f=fly,a=stationPort(f.t);
 if(!f.set.some(o=>o.userData.id=='docking collar')){notify('Install a docking collar');return}
 if(f.p.distanceTo(a.p)>4||f.v.distanceTo(a.v)>2){notify('Docking requires range under 4 m and relative speed under 2 m/s');return}
 const inward=stationState(f.t).p.clone().sub(a.p).normalize(),forward=new V(0,0,-1).applyQuaternion(f.q);
 if(forward.dot(inward)<.9){notify('Align the nose toward the docking port');return}
 const cargo=f.set.filter(o=>['station core','hab module','solar array','cargo module','tracking module'].includes(o.userData.id));
 if(!cargo.length){notify('No station modules aboard');return}
 if(!S.station?.length&&!cargo.some(o=>o.userData.id=='station core')){notify('Deliver a station core first');return}
 S.station||=[];cargo.sort((a,b)=>(b.userData.id=='station core')-(a.userData.id=='station core'));
 cargo.forEach(o=>{S.station.push(o.userData.id);f.set.splice(f.set.indexOf(o),1);f.model.remove(o)});
 restat(f);f.warp=0;save();notify('Modules attached to the station');
}
// Floors, walls and beams that lie under the engines are the pad, not the craft. They stay on the ground.
const PADDING=['ship wall','floor','partition','ceiling','beam'];
function shipFrom(c){
 const all=touching(c),rest=all.filter(o=>!PADDING.includes(o.userData.id));if(rest.length==all.length)return all;
 const down=o=>engineSpec[o.userData.id]&&!BACK_ENGINES.includes(o.userData.id)&&pushOf(o).dot(STRAIGHT)>.98,E=rest.filter(down);if(!E.length)return all;
 const low=Math.min(...rest.map(o=>shipBox(o).min.y)),first=E.sort((a,b)=>shipBox(a).min.y-shipBox(b).min.y)[0];if(shipBox(first).min.y>low+.06)return all;
 const pad=new Set(all.filter(o=>PADDING.includes(o.userData.id)&&shipBox(o).max.y<=low+.06));return pad.size?touching(pad.has(c)?first:c,pad):all
}
function touching(c,skip){
 const set=[c];
 for(let i=0;i<set.length;i++)for(const o of objs){
  if(!SHIP.includes(o.userData.id)||skip?.has(o)||set.includes(o))continue;
  const a=shipBox(set[i]),b=shipBox(o);
  if(['x','y','z'].every(k=>a.min[k]<=b.max[k]+.06&&b.min[k]<=a.max[k]+.06))set.push(o)
 }return set
}
// Exhaust, smoke, plasma and explosions.
const smokeTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');for(let i=0;i<46;i++){const a=i*2.4,d=Math.sqrt(i/46)*36,q=26-d*.32,u=64+Math.cos(a)*d,v=64+Math.sin(a)*d,l=205+(i*37)%50,g=x.createRadialGradient(u,v,0,u,v,q);g.addColorStop(0,`rgba(${l},${l},${l},.55)`);g.addColorStop(1,`rgba(${l},${l},${l},0)`);x.fillStyle=g;x.fillRect(0,0,128,128)}return new T.CanvasTexture(c)})();
const puffs=Array.from({length:FINE&&!COARSE?260:110},()=>{const p=new T.Sprite(new T.SpriteMaterial({map:gtex,transparent:true,depthWrite:false,fog:true}));p.visible=false;p.userData={life:0};spaceRoot.add(p);return p});let puffN=0;
function puff(p,v,size,grow,life,color,add,op=.5){const s=puffs[puffN=(puffN+1)%puffs.length];s.material.map=gtex;s.material.rotation=0;const b=add?T.AdditiveBlending:T.NormalBlending;s.material.blending=b;s.material.fog=!add;s.material.color.set(color);s.visible=true;s.position.copy(p);s.userData={v:v.clone(),life,max:life,size,grow,op}}
// Puffs that slow down in the air, rise or fall, and can start as fire and cool into smoke.
const FIRE=[[0,1,.93,.72],[.12,1,.62,.2],[.3,.95,.28,.05],[.48,.34,.1,.05],[.7,.1,.09,.085],[1,.2,.19,.18]].map(a=>[a[0],new T.Color(a[1],a[2],a[3])]);
function cloud(p,v,o){puff(p,v,o.size,o.grow,o.life,o.color??0xffffff,!!o.add,o.op??.6);const s=puffs[puffN],u=s.userData;if(!o.add)s.material.map=smokeTex;u.keep=!o.add;s.material.rotation=Math.random()*6.28;u.drag=o.drag||0;u.base=o.base?o.base.clone():null;u.pull=o.pull||null;u.fire=o.fire||0;u.turn=rnd(-.5,.5);return s}
function updatePuffs(dt){for(const s of puffs){if(!s.visible)continue;const u=s.userData;u.life-=dt;if(u.life<=0){s.visible=false;continue}
 if(u.pull)u.v.addScaledVector(u.pull,dt);if(u.drag){const q=Math.exp(-u.drag*dt);if(u.base)u.v.sub(u.base).multiplyScalar(q).add(u.base);else u.v.multiplyScalar(q)}if(u.turn)s.material.rotation+=u.turn*dt;
 if(u.fire){const k=Math.min(1,(1-u.life/u.max)*u.fire);let i=1;while(FIRE[i][0]<k)i++;const a=FIRE[i-1],b=FIRE[i];s.material.color.copy(a[1]).lerp(b[1],(k-a[0])/(b[0]-a[0]))}s.position.addScaledVector(u.v,dt);const k=1-u.life/u.max;s.scale.setScalar(u.size+u.grow*k*u.max);s.material.opacity=u.op*(u.keep?Math.min(1,k*9+.35)*(1-k*k)*(1-k*.35):(1-k)*(1-k))}}
const plasma=new T.Mesh(new T.SphereGeometry(1,32,24),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false,
 uniforms:{k:{value:0},time:U.time},
 vertexShader:'#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 q,n,w;void main(){q=position;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);w=normalize(-m.xyz);gl_Position=projectionMatrix*m;\n#include <logdepthbuf_vertex>\n}',
 fragmentShader:`#include <common>
#include <logdepthbuf_pars_fragment>
uniform float k,time;varying vec3 q,n,w;void main(){
 #include <logdepthbuf_fragment>
 float a=atan(q.y,q.x),f=.5+.5*sin(a*7.+sin(q.z*9.-time*31.)*1.6+time*13.),rim=1.-abs(dot(n,w));
 float tail=smoothstep(1.,-.75,q.z),front=smoothstep(.45,-.95,q.z);
 float i=k*(front*(.55+.8*rim)+tail*tail*(.25+.5*f)*(1.-.6*rim))*smoothstep(1.,.35,q.z);
 i*=pow(abs(dot(n,w)),1.4);vec3 c=mix(vec3(1.,.22,.05),vec3(1.,.72,.42),clamp(front*k*1.2,0.,1.));
 gl_FragColor=vec4(c*i*.62,1.);
}`}));plasma.visible=false;plasma.frustumCulled=false;plasma.renderOrder=3;spaceRoot.add(plasma);
// Re-entry in the style of film and the Firefly mod: a glow that follows the craft's own shape, long torn streaks, and sparks.
const FIRE_VERT='#include <common>\n#include <logdepthbuf_pars_vertex>\n',FIRE_FRAG='#include <common>\n#include <logdepthbuf_pars_fragment>\n',FIRE_NOISE=`
float h3(vec3 p){p=fract(p*.3183+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1)),f.x),f.y),f.z);}
vec3 heat(float s){vec3 c=mix(vec3(1.,.8,.62),vec3(1.,.4,.13),smoothstep(0.,.16,s));c=mix(c,vec3(.95,.17,.2),smoothstep(.12,.5,s));return mix(c,vec3(.42,.12,.62),smoothstep(.45,1.,s));}`;
const fireMat=(uniforms,vertexShader,fragmentShader)=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,side:T.DoubleSide,fog:false,uniforms:{k:{value:0},time:U.time,...uniforms},vertexShader:FIRE_VERT+vertexShader,fragmentShader:FIRE_FRAG+FIRE_NOISE+fragmentShader});
// Two streaming layers behind every part that meets the air. Parts behind others stay clear.
const LAYERS=G.view?2:1,MY_SHEATHS=[8,36,60,60][G.view],SHEATHS=MY_SHEATHS+[8,24,48,60][G.view],sheath=(()=>{const N=FINE?30:18,M=FINE?22:14,P=[],I=[];
 for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){const q=i/N*Math.PI*2;P.push(Math.cos(q),Math.sin(q),j<6?j/5*.12:.12+.88*Math.pow((j-5)/(M-5),1.35))}
 for(let j=0;j<M;j++)for(let i=0;i<N;i++){const c=j*(N+1)+i;I.push(c,c+N+1,c+1,c+1,c+N+1,c+N+2)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.setAttribute('e',new T.InstancedBufferAttribute(new Float32Array(SHEATHS*4),4));
 const m=fireMat({},`attribute vec4 e;uniform float time;varying vec4 ee;varying vec3 q,n,w;void main(){ee=e;q=position;float s=position.z,cs=min(s/.12,1.),t=max(0.,s-.12)/.88,a=atan(position.y,position.x);
 float r=sqrt(max(0.,1.-(1.-cs)*(1.-cs)))*mix(1.,.5,t*t)*(1.+.12*t*sin(a*3.+time*23.+e.w)+.07*t*sin(a*7.-time*37.+e.w*2.));
 vec4 p=vec4(position.xy*r,t+e.y*(cs-1.),1.);vec4 m=modelViewMatrix*instanceMatrix*p;mat3 I=mat3(instanceMatrix);vec3 nn=I*vec3(position.xy/vec2(dot(I[0],I[0]),dot(I[1],I[1])),0.);nn=normalize(nn)*cs-normalize(I[2])*(1.-cs);
 n=normalize(normalMatrix*nn);w=normalize(-m.xyz);gl_Position=projectionMatrix*m;
 #include <logdepthbuf_vertex>
 }`,`uniform float k,time;varying vec4 ee;varying vec3 q,n,w;void main(){
 #include <logdepthbuf_fragment>
 float t=max(0.,q.z-.12)/.88,cap=1.-min(q.z/.12,1.);vec2 d=normalize(q.xy+1e-5);vec3 o=vec3(ee.w*3.1,ee.w*1.7,0.);
 float fine=n3(vec3(d*6.5,t*2.6-time*11.)+o),big=n3(vec3(d*2.2,t*1.3-time*5.)+o.yxz),reach=.3+.75*n3(vec3(d*4.,time*3.1)+o.yxz);
 float torn=1.-smoothstep(reach*.35,reach,t),st=smoothstep(.28,.85,fine)*1.5+.35*big;
 float face=clamp(abs(dot(n,w)),.001,1.),side=pow(face,.75),i=k*ee.x*(torn*st*side*(1.-.45*t)*smoothstep(.1,.2,q.z)+(1.-smoothstep(.1,.2,q.z))*(.06+.8*pow(1.-face,1.5)*smoothstep(0.,.55,face)*(.35+fine)));
 vec3 c=heat(t*1.05+.1*(1.-fine)-cap*.1);gl_FragColor=vec4(c*i,min(.85,i*.55));
 }`);
 const o=new T.InstancedMesh(g,m,SHEATHS);o.visible=false;o.frustumCulled=false;o.renderOrder=3;o.castShadow=false;spaceRoot.add(o);return o})();
// The glow on the craft itself, drawn on a copy of its own surface.
const skinGlow=(()=>{const o=new T.Mesh(new T.BufferGeometry(),fireMat({wind:{value:new V()}},`attribute float hit;uniform vec3 wind;varying float hh,d;varying vec3 q,n,w;void main(){q=position;hh=hit;d=dot(normalize(normal),wind);vec4 m=modelViewMatrix*vec4(position+normal*.035,1.);n=normalize(normalMatrix*normal);w=normalize(-m.xyz);gl_Position=projectionMatrix*m;
 #include <logdepthbuf_vertex>
 }`,`uniform float k,time;varying float hh,d;varying vec3 q,n,w;void main(){
 #include <logdepthbuf_fragment>
 float f=n3(q*3.+vec3(time*4.,-time*7.,time*5.)),front=smoothstep(-.35,1.,d),rim=pow(1.-clamp(abs(dot(n,w)),0.,1.),2.),i=k*max(0.,hh)*(front*front*.8+rim*.55*(front+.25))*(.55+.7*f);
 gl_FragColor=vec4(heat(.55-.42*front*(.6+.5*f))*i,min(.8,i*.6));
 }`));o.visible=false;o.frustumCulled=false;o.renderOrder=3;o.castShadow=false;o.material.side=T.FrontSide;spaceRoot.add(o);return o})();
function wrapSkin(f){
 const inv=new T.Matrix4(),nm=new T.Matrix3(),v=new V();let total=0;const L=[];f.model.updateMatrixWorld(true);inv.copy(f.model.matrixWorld).invert();
 f.set.forEach((o,i)=>{(function walk(m){if(!m.visible&&m!==o||m.name=='flame'||m.name=='smoke'||m.userData.flame||m===o.userData.flame)return;if(m.isMesh&&!m.isInstancedMesh&&m.geometry.attributes.normal&&!(m.material.blending==T.AdditiveBlending)&&m.name!='core'){const n=m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count;if(total+n<180000){total+=n;L.push([m,i,n])}}m.children.forEach(walk)})(o)});
 const P=new Float32Array(total*3),N=new Float32Array(total*3),K=new Uint16Array(total);let at=0;
 for(const [m,i,n] of L){const M=inv.clone().multiply(m.matrixWorld),p=m.geometry.attributes.position,q=m.geometry.attributes.normal,ix=m.geometry.index;nm.getNormalMatrix(M);for(let j=0;j<n;j++){const a=ix?ix.getX(j):j;v.fromBufferAttribute(p,a).applyMatrix4(M).toArray(P,at*3);v.fromBufferAttribute(q,a).applyMatrix3(nm).normalize().toArray(N,at*3);K[at++]=i}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('hit',new T.BufferAttribute(new Float32Array(total),1));skinGlow.geometry.dispose();skinGlow.geometry=g;skinGlow.userData={set:f.set,n:f.set.length,part:K,goal:null}
}
// Sparks and glowing flakes that tear away and shoot past.
const SPARKS=[30,70,130,170][G.view],sparks=(()=>{const P=[],E=[];for(let i=0;i<SPARKS;i++){const s=[Math.random(),Math.random(),Math.random(),Math.random()];for(const c of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){P.push(c[0],c[1],0);E.push(...s)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('e',new T.Float32BufferAttribute(E,4));
 const o=new T.Mesh(g,fireMat({size:{value:new V(1,1,1)}},`attribute vec4 e;uniform float time,k;uniform vec3 size;varying vec2 u;varying float s,g;void main(){
 float run=fract(e.x+time*(.9+1.5*e.y)),a=e.z*6.2832,l=.035+.09*e.y;g=step(e.w,k*.9);s=run;u=position.xy;
 float r=size.x*sqrt(fract(e.w*7.31))*(1.+.5*run);vec3 p=vec3(cos(a)*r,sin(a)*r,(run-l*position.y)*size.z);p.xy+=.05*size.x*run*vec2(sin(time*19.+a*5.),cos(time*17.+a*3.));
 vec4 A=modelViewMatrix*vec4(p,1.),D=modelViewMatrix*vec4(0.,0.,1.,0.);vec2 side=normalize(vec2(-D.y,D.x)+1e-4);A.xy+=side*position.x*size.y*(.5+.8*e.y);gl_Position=projectionMatrix*A;
 #include <logdepthbuf_vertex>
 }`,`uniform float k;varying vec2 u;varying float s,g;void main(){
 #include <logdepthbuf_fragment>
 gl_FragColor=vec4(heat(.1+s*.6)*g*max(0.,1.-abs(u.x))*max(0.,1.-u.y)*max(0.,1.-s)*smoothstep(0.,.06,s)*2.2*min(1.,k*1.6),0.);
 }`));o.visible=false;o.frustumCulled=false;o.renderOrder=4;o.castShadow=false;spaceRoot.add(o);return o})();
// How much of each part the air reaches: 1 in front, near 0 right behind another part.
function windOn(f,d){
 const c=f.set.map(o=>new V(0,partH(o.userData.id)/2,0).applyQuaternion(o.quaternion).add(o.position)),h=f.set.map(o=>partHalf(o.userData.id)),q=new V();
 return c.map((a,i)=>{let open=1;for(let j=0;j<c.length;j++){if(j==i)continue;q.copy(c[j]).sub(a);const ahead=q.dot(d);if(ahead<.2)continue;const side=q.addScaledVector(d,-ahead).length(),cover=1-smooth(h[j]*.55,h[j]+h[i]*.9+ahead*.06,side);open=Math.min(open,1-cover*(h[j]<h[i]*.7?.5:.97))}return open})
}
const shM=new T.Matrix4(),shP=new V(),shX=new V(),shY=new V(),shZ=new V();
// extra: another craft than mine. n0: sheaths already in use. Returns how many are in use afterwards.
function wrapPlasma(f,rel,k,out,n0=0,extra=0){
 const mq=modelQ(f),d=rel.clone().applyQuaternion(mq.clone().invert());if(!f.wind||f.wind.n!=f.set.length||f.wind.d.angleTo(d)>.05){const old=f.wind&&f.wind.n==f.set.length?f.wind.k:null;f.wind={n:f.set.length,d,goal:windOn(f,d),k:null};f.wind.k=old||f.wind.goal.slice()}
 const W=f.wind;W.k.forEach((v,i)=>W.k[i]+=(W.goal[i]-v)*.15);const L=W.k.map((e,i)=>[e,i]).filter(a=>a[0]>.06).sort((a,b)=>b[0]-a[0]).slice(0,Math.floor((extra?Math.min(LAYERS*6,SHEATHS-n0):MY_SHEATHS)/LAYERS)),dim=1/Math.sqrt(Math.max(1,L.length*.4)),E_=sheath.geometry.attributes.e.array;
 // Each sheath is as wide as the part looks from the front, and streams back past the whole craft.
 let n=n0;shZ.copy(rel).negate();
 for(const [e,i] of L){
  const o=f.set[i],id=o.userData.id,h=partH(id),w=partHalf(id),A=axisOf(o).applyQuaternion(mq),y=Math.abs(A.dot(rel)),flat=Math.sqrt(Math.max(0,1-y*y));shX.copy(A).addScaledVector(rel,-A.dot(rel));if(shX.lengthSq()<1e-4)shX.set(rel.y,rel.z,-rel.x).cross(rel);shX.normalize();shY.crossVectors(shZ,shX);
  const wx=h/2*flat+w*y*1.02+.03,wy=w*1.02+.03,deep=h/2*y+w*flat,len=(f.size*2.3+5)*(.55+1.1*Math.min(1.2,k))*(.7+.3*e);
  shP.set(0,h/2,0).applyQuaternion(o.quaternion).add(o.position).applyQuaternion(mq).add(f.p).addScaledVector(rel,deep*.75);
  for(let j=0;j<LAYERS;j++){const g=1.04+j*.3,cap=Math.min(wx,wy)*(.55+.25*j),ln=len*(1-j*.25);shM.set(shX.x*wx*g,shY.x*wy*g,shZ.x*ln,shP.x,shX.y*wx*g,shY.y*wy*g,shZ.y*ln,shP.y,shX.z*wx*g,shY.z*wy*g,shZ.z*ln,shP.z,0,0,0,1);sheath.setMatrixAt(n,shM);E_[n*4]=e*dim*(j?.55:1)*(extra||1);E_[n*4+1]=cap/ln;E_[n*4+2]=0;E_[n*4+3]=i*1.37+j*4.1;n++}
 }
 sheath.count=n;sheath.instanceMatrix.needsUpdate=true;sheath.geometry.attributes.e.needsUpdate=true;if(extra)return n;
 skinGlow.visible=out&&G.view>0;if(skinGlow.visible){const u=skinGlow.userData;if(u.set!==f.set||u.n!==f.set.length)wrapSkin(f);const c=skinGlow.userData;if(c.goal!==W.goal){c.goal=W.goal;const a=skinGlow.geometry.attributes.hit;for(let i=0;i<a.count;i++)a.array[i]=W.goal[c.part[i]];a.needsUpdate=true}skinGlow.position.copy(f.p);skinGlow.quaternion.copy(mq);skinGlow.material.uniforms.wind.value.copy(d)}
 sparks.visible=true;sparks.position.copy(f.p).addScaledVector(rel,f.size*.45);sparks.quaternion.setFromUnitVectors(new V(0,0,1),shZ);sparks.material.uniforms.size.value.set(Math.min(f.size*.8,2.6)+.3,.018+f.size*.004,f.size*4+10);return n
}
// The same fire around every other craft and dropped stage in the air, friends' too, nearest first.
function otherFires(mine,n,strength){
 const eye=toInertial(cam.position),L=[];for(const f of [...vehicles,...(Net_on()?ghosts.values():[])]){if(f===mine||f.phase!='Flight'||f.ghostly||f.live===false||!f.set.length||!f.size)continue;const d=f.p.distanceTo(eye);if(d>6000)continue;const b=nearBody(f),rho=airDensity(b,f.p.distanceTo(b.p)-b.r);if(!rho)continue;const rel=f.v.clone().sub(b.v),v=rel.length(),k=Math.min(1.3,6.25*Math.sqrt(rho)*Math.pow(v/590,3)-.1);if(k>.02)L.push([d,f,rel.multiplyScalar(1/v),k])}
 if(!L.length)return n;L.sort((a,b)=>a[0]-b[0]);if(!strength)sheath.material.uniforms.k.value=strength=1;for(const [,f,rel,k] of L.slice(0,8)){if(SHEATHS-n<LAYERS)break;n=wrapPlasma(f,rel,k,false,n,k*.8/strength)}sheath.visible=n>0;return n
}
function shipEffects(f,b,dt){
 jetWash(f,b,dt);
 const mq=f.q.clone().multiply(shipToFlight),down=new V(0,0,1).applyQuaternion(f.q),rho=airDensity(b,f.p.distanceTo(b.p)-b.r);
 for(const o of f.set){const fl=o.userData.flame;if(!fl)continue;const sb=SOLIDS[o.userData.id],on=sb?o.userData.lit&&grainOf(o)>0:f.engineThrottle>.02&&f.fuel>0&&!o.userData.idle&&!(f.choked&&o.userData.id=='jet engine');setPlume(fl,on?sb?1:f.engineThrottle:0,rho);if(on){
  if(rho>.05&&f.warp<2&&Math.random()<dt*28){const p=o.position.clone().add(new V(0,-Math.min(4,fl.userData.r*5),0)).applyQuaternion(mq).add(f.p),low=f.agl<14;
   puff(p,b.v.clone().addScaledVector(down,low?3:9).add(new V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(low?6:1.2)),.8,low?3.2:1.8,rnd(1.2,2.6),0xd9d4cc,false,.42*rho+.1)}}}
 const k=Math.min(1.3,(f.flux||0)*1.25-.1);plasma.visible=k>.02;
 let used=0;sheath.visible=plasma.visible;if(plasma.visible){const rel=f.v.clone().sub(b.v).normalize(),w=f.size*.62+.7,l=f.size*2.4+2;const out=!!viewOf(f).scope;plasma.material.uniforms.k.value=out?0:k*.12;sheath.material.uniforms.k.value=k*(out?.8:.4);skinGlow.material.uniforms.k.value=k*.85;sparks.material.uniforms.k.value=k;used=wrapPlasma(f,rel,k,out);plasma.scale.set(w,w,l);
  plasma.quaternion.setFromUnitVectors(new V(0,0,-1),rel);plasma.position.copy(f.p).addScaledVector(rel,-l*.62+f.size*.3)}else skinGlow.visible=sparks.visible=false;
 otherFires(f,used,plasma.visible?sheath.material.uniforms.k.value:0)
}
// ---- Collisions. Every craft is a set of balls, and the whole path since the last frame is checked, so nothing slips through at high speed.
const hitLink={others:null,tell:null,burst:null,undock:null};let hitClock=null,shakeK=0;
const DEBRIS_MAX=40,SHARD_MAX=()=>[90,150,220,220][G.view],SHARD_LIFE=7200;
function ballsOf(f){
 if(f.balls&&f.ballSet===f.set&&f.balls.n===f.set.length)return f.balls;
 const L=[];f.set.forEach((o,i)=>{const id=o.userData.id,h=partH(id),r=partHalf(id)*.94,n=Math.max(1,Math.round(h/(2*r))),up=axisOf(o),mid=new V(0,h/2,0).applyQuaternion(o.quaternion).add(o.position);
  for(let k=0;k<n;k++){const c=mid.clone().addScaledVector(up,h*((k+.5)/n-.5));L.push([c.x,c.y,c.z,r,i])}});
 L.n=f.set.length;f.ballSet=f.set;return f.balls=L
}
function worldBalls(f){const mq=modelQ(f),c=new V();return ballsOf(f).map(b=>{c.set(b[0],b[1],b[2]).applyQuaternion(mq);return [c.x,c.y,c.z,b[3],b[4]]})}
// When two moving craft first touched during the last D seconds, and where. null if they did not.
function meet(a,b,D){
 const rx=a.p.x-b.p.x,ry=a.p.y-b.p.y,rz=a.p.z-b.p.z,ux=a.v.x-b.v.x,uy=a.v.y-b.v.y,uz=a.v.z-b.v.z,uu=ux*ux+uy*uy+uz*uz,R=a.size+b.size;
 let t=uu>1e-9?Math.max(-D,Math.min(0,-(rx*ux+ry*uy+rz*uz)/uu)):0;
 if((rx+ux*t)**2+(ry+uy*t)**2+(rz+uz*t)**2>R*R)return null;
 const A=worldBalls(a),B=worldBalls(b);let hit=null;
 for(const i of A)for(const j of B){
  const x=rx+i[0]-j[0],y=ry+i[1]-j[1],z=rz+i[2]-j[2],s=i[3]+j[3],c=x*x+y*y+z*z-s*s;let w;
  if(uu<1e-9){if(c>0)continue;w=0}else{const q=x*ux+y*uy+z*uz,d=q*q-uu*c;if(d<0)continue;const e=Math.sqrt(d),from=(-q-e)/uu,to=(-q+e)/uu;if(from>0||to<-D)continue;w=Math.max(from,-D)}
  if(!hit||w<hit.t)hit={t:w,i:i[4],j:j[4],n:new V(x+ux*w,y+uy*w,z+uz*w),at:new V(j[0],j[1],j[2])}
 }
 if(!hit)return null;if(hit.n.lengthSq()<1e-6)hit.n.set(rx,ry,rz);if(hit.n.lengthSq()<1e-6)hit.n.set(0,1,0);hit.n.normalize();
 hit.at.add(b.p).addScaledVector(hit.n,.47);hit.u=new V(ux,uy,uz);hit.speed=Math.sqrt(uu);hit.closing=-hit.u.dot(hit.n);return hit
}
// ---- Shrapnel. Small, cheap pieces that keep orbiting, can hit craft, and make more shrapnel.
const shards=[],shardMat=new T.MeshStandardMaterial({color:0xffffff,emissive:0x3a3c40,roughness:.6,metalness:.1,flatShading:true}),shardMesh=new T.InstancedMesh(new T.TetrahedronGeometry(1).scale(1,.3,.65),shardMat,220);
shardMesh.frustumCulled=false;shardMesh.castShadow=false;shardMesh.count=0;shardMesh.visible=false;shardMesh.setColorAt(0,new T.Color(1,1,1));spaceRoot.add(shardMesh);
function addShard(p,v,t,size,hot=1){while(shards.length>=SHARD_MAX())shards.shift();shards.push({x:p.x,y:p.y,z:p.z,a:v.x,b:v.y,c:v.z,t0:t,size,hot,r:Math.random()*6.28,k:rnd(1,7),rest:0})}
const anyDir=()=>{const d=new V(rnd(-1,1),rnd(-1,1),rnd(-1,1));return d.lengthSq()>.01?d.normalize():new V(0,1,0)};
function spray(p,v,t,n,speed,up){
 n=Math.min(n,[14,24,36,44][G.view]);for(let i=0;i<n;i++){const d=anyDir();if(up&&d.dot(up)<0)d.addScaledVector(up,-2*d.dot(up));addShard(p.clone().addScaledVector(d,rnd(.1,.7)),v.clone().addScaledVector(d,speed*rnd(.25,1)),t,rnd(.07,.2))}
}
function stepShards(D,t){
 if(!shards.length)return;const cap=SHARD_MAX();
 for(let i=shards.length-1;i>=0;i--){
  const s=shards[i];if(t-s.t0>SHARD_LIFE||s.rest&&t>s.rest||i>=cap){shards.splice(i,1);continue}
  s.hot=Math.max(0,s.hot-D*.6);let left=D,guard=0,gone=false;
  while(left>1e-6&&guard++<120){
   const now=t-left,m=moonState(now),R=Math.hypot(s.x,s.y,s.z),mx=s.x-m.p.x,my=s.y-m.p.y,mz=s.z-m.p.z,L=Math.hypot(mx,my,mz),low=R<E.r+AIR_TOP||L<M.r+300,xs=EXTRAS.filter(w=>!w.sun).map(w=>{const c=addedState(w,now),d=new V(s.x,s.y,s.z).sub(c.p);return {w,c,d,l:d.length()}}),by=xs.find(x=>x.l<x.w.r+300),h=Math.min(left,low||by?Math.max(.05,D/80):.5);
   if(R>1e6){gone=true;break}
   if(s.rest){if(L<M.soi){s.a=m.v.x;s.b=m.v.y;s.c=m.v.z}else if(by){s.a=by.c.v.x;s.b=by.c.v.y;s.c=by.c.v.z}else s.a=s.b=s.c=0}
   else{const g=-E.mu/Math.max(R,E.r*.98)**3,k=-M.mu/Math.max(L,M.r*.98)**3,w=-M.mu/distance**3;s.a+=(g*s.x+k*mx+w*m.p.x)*h;s.b+=(g*s.y+k*my+w*m.p.y)*h;s.c+=(g*s.z+k*mz+w*m.p.z)*h;for(const x of xs){const k=-x.w.mu/Math.max(x.l,x.w.r*.98)**3*h,w=-x.w.mu/x.w.far**3*h;s.a+=k*x.d.x+w*x.c.p.x;s.b+=k*x.d.y+w*x.c.p.y;s.c+=k*x.d.z+w*x.c.p.z}}
   if(!s.rest&&R<E.r+AIR_TOP){const rho=airDensity(E,R-E.r),v=Math.hypot(s.a,s.b,s.c),f=1/(1+rho*.012*v*h);s.a*=f;s.b*=f;s.c*=f;if(v>360&&rho>.003){s.hot=1;s.burn=(s.burn||0)+h*v*rho*.05;if(s.burn>1){gone=true;break}}}
   s.x+=s.a*h;s.y+=s.b*h;s.z+=s.c*h;left-=h;
   if((low||by)&&!s.rest){const b=by?bodyState(by.w.name,now+h):L<M.r+300?bodyState('Moon',now+h):bodyState('Earth',now+h),q=new V(s.x,s.y,s.z).sub(b.p),d=q.length();if(d-b.r<PEAKS){q.multiplyScalar(1/d);const g=b.r+groundHeight(b,q);if(d<g+.05){q.multiplyScalar(g+.05).add(b.p);s.x=q.x;s.y=q.y;s.z=q.z;s.rest=t+rnd(5,10)}}}
  }
  if(gone)shards.splice(i,1)
 }
}
const shardM=new T.Matrix4(),shardQ=new T.Quaternion(),shardAxis=new V(.48,.6,.64).normalize(),shardC=new T.Color(),shardP=new V(),shardS=new V();
function drawShards(){
 const n=Math.min(220,shards.length);shardMesh.visible=n>0;shardMesh.count=n;if(!n)return;
 for(let i=0;i<n;i++){const s=shards[i];shardQ.setFromAxisAngle(shardAxis,s.r+(s.rest?0:time*s.k));shardMesh.setMatrixAt(i,shardM.compose(shardP.set(s.x,s.y,s.z),shardQ,shardS.setScalar(s.size)));shardMesh.setColorAt(i,shardC.setRGB(.8+s.hot*2.6,.82+s.hot*.6,.86-s.hot*.5))}
 shardMesh.instanceMatrix.needsUpdate=shardMesh.instanceColor.needsUpdate=true
}
// ---- Explosions: a flash, fire, sparks, and smoke where there is air to hold it.
function rumble(vol,dull){burst(dull?.5:.8,Math.min(.5,vol),dull?320:1400,70,'lowpass',.8,0,.004,dull);thud(Math.min(.3,vol),75)}
// A thin ring along the ground, or a shell in the open, that spreads and fades.
const shocks=[0,1,2,3].map(()=>{const m=new T.Mesh(new T.RingGeometry(.82,1,48),new T.MeshBasicMaterial({color:0xfff1dc,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));m.visible=false;m.userData={life:0};spaceRoot.add(m);return m});let shockN=0;
function shock(p,v,up,size,air){const m=shocks[shockN=(shockN+1)%4];m.visible=true;m.position.copy(p);m.userData={life:air?.38:.7,max:air?.38:.7,v:v.clone(),up,r:size*(air?13:19)};if(up)m.quaternion.setFromUnitVectors(new V(0,0,1),up)}
function updateShocks(dt){for(const m of shocks){if(!m.visible)continue;const u=m.userData;u.life-=dt;if(u.life<=0){m.visible=false;continue}const k=1-u.life/u.max;m.position.addScaledVector(u.v,dt);if(!u.up)m.quaternion.copy(spaceRoot.quaternion).invert().multiply(cam.quaternion);m.scale.setScalar(.2+u.r*Math.sqrt(k));m.material.opacity=.42*(1-k)**2}}
const DUST={Earth:[0xb3a184,0x9c8b70],Moon:[0xa9a9a6,0x8f8f8d]};
// Dust runs outward along the ground and settles. Without air it flies in flat arcs instead of hanging. Over water it is spray.
function kickUp(b,p,up,wide,n,speed,wet){
 const base=b.p.clone().addScaledVector(up,b.r+groundHeight(b,up)+.15),g=b.mu/(b.r*b.r),air=airy(b),x=new V(0,0,1).cross(up);if(x.lengthSq()<.01)x.set(1,0,0);x.normalize();const y=up.clone().cross(x),C=wet?[0xf2f8ff,0xd5e6f2]:DUST[b.name]||[0xa98d72,0x8f765f];
 for(let i=0;i<n;i++){const a=Math.random()*6.283,o=x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y,Math.sin(a)),w=speed*rnd(.45,1);
  cloud(base.clone().addScaledVector(o,wide*rnd(.2,.8)),b.v.clone().addScaledVector(o,w).addScaledVector(up,w*rnd(.04,air?.22:.3)),{size:rnd(.5,1)*(air?1:.6),grow:air?rnd(1.1,2):rnd(.4,.8),life:air?rnd(1.4,3):rnd(.8,1.8),color:C[i&1],op:air?.42:.34,drag:air?1.7:0,base:b.v,pull:up.clone().multiplyScalar(air?wet?-3:.12:-g)})}
}
// Running engines close to the ground blow dust away and scorch what is under them.
function jetWash(f,b,dt){
 if(!dt||!(f.engineThrottle>.04)||f.fuel<=0||f.warp>1)return;const up=f.p.clone().sub(b.p).normalize(),h=grounded(f)?0:f.agl??1e9,push=f.accel*f.mass*f.engineThrottle,reach=4+2.2*Math.sqrt(push);if(h>reach)return;
 const out=new V(0,0,1).applyQuaternion(f.q),aim=-out.dot(up);if(aim<.45)return;
 // Where the jet meets the ground.
 const hit=f.p.clone().sub(b.p).addScaledVector(out,(h+f.size*.5)/aim).normalize(),k=(1-h/reach)*Math.min(1,.35+f.engineThrottle),wet=overWater(b,hit),paved=!wet&&deckAt(b.name,hit,true)>-1e6;
 f.wash=(f.wash||0)+dt*k*(paved?9:[16,30,44,60][G.view]);const n=Math.min(6,Math.floor(f.wash));f.wash-=n;if(n)kickUp(b,f.p,hit,.7+Math.sqrt(push)*.12,n,4+Math.sqrt(push)*1.5*k,wet);
 if(!wet&&h<1.2+Math.sqrt(push)*.55)burnMark(b,hit,.8+Math.sqrt(push)*.2,dt*.55*k)
}
// The marks: [world, direction from its centre, size, strength]. The oldest go first.
const BURN_MAX=40,burnMeshes=new Map();S.burns=Array.isArray(S.burns)?S.burns.filter(m=>Array.isArray(m)&&m.length==6&&WORLDS.some(w=>w.name==m[0])&&m.slice(1).every(Number.isFinite)).slice(-BURN_MAX):[];
const burnTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,4,64,64,60);g.addColorStop(0,'rgba(10,8,7,.95)');g.addColorStop(.45,'rgba(18,14,11,.8)');g.addColorStop(.75,'rgba(30,23,17,.35)');g.addColorStop(1,'rgba(30,23,17,0)');x.fillStyle=g;x.fillRect(0,0,128,128);x.translate(64,64);for(let i=0;i<64;i++){x.rotate(2.39996);const l=30+(i*17)%32;const s=x.createLinearGradient(14,0,l,0);s.addColorStop(0,'rgba(12,9,8,.5)');s.addColorStop(1,'rgba(12,9,8,0)');x.fillStyle=s;x.beginPath();x.moveTo(12,-2.4);x.lineTo(l,0);x.lineTo(12,2.4);x.fill()}return new T.CanvasTexture(c)})();
function burnMark(b,dir,size,a){
 let m=null,best=1e9;for(const q of S.burns)if(q[0]==b.name){const d=Math.hypot(q[1]-dir.x,q[2]-dir.y,q[3]-dir.z)*b.r;if(d<Math.max(q[4],size)*.45&&d<best){best=d;m=q}}
 if(m){m[5]=Math.min(1,m[5]+a);if(size>m[4]*1.15){m[4]=+size.toFixed(2);dropBurn(m)}return}
 S.burns.push([b.name,+dir.x.toFixed(7),+dir.y.toFixed(7),+dir.z.toFixed(7),+size.toFixed(2),Math.min(1,a)]);while(S.burns.length>BURN_MAX)dropBurn(S.burns.shift())
}
function dropBurn(m){const o=burnMeshes.get(m);if(o){spaceRoot.remove(o);o.geometry.dispose();o.material.dispose();burnMeshes.delete(m)}}
let burnTick=0;
function updateBurns(){
 const eye=cam.position.clone().sub(spaceRoot.position).applyQuaternion(spaceRoot.quaternion.clone().invert());burnTick++;
 for(const m of S.burns){const b=bodyState(m[0],mapTime()),up=new V(m[1],m[2],m[3]);let o=burnMeshes.get(m);const c=up.clone().multiplyScalar(b.r).add(b.p),near=c.distanceTo(eye)<500;if(!near){if(o)o.visible=false;continue}
  if(!o){
   const N=8,g=new T.PlaneGeometry(2,2,N,N),P=g.attributes.position,x=new V(0,0,1).cross(up);if(x.lengthSq()<.01)x.set(1,0,0);x.normalize();const y=up.clone().cross(x),h0=b.r+groundHeight(b,up),d=new V();
   for(let i=0;i<P.count;i++){d.copy(up).multiplyScalar(h0).addScaledVector(x,P.getX(i)*m[4]*1.5).addScaledVector(y,P.getY(i)*m[4]*1.5).normalize();d.multiplyScalar(b.r+groundHeight(b,d)+.05).addScaledVector(up,-h0);P.setXYZ(i,d.x,d.y,d.z)}
   g.computeBoundingSphere();o=new T.Mesh(g,new T.MeshBasicMaterial({map:burnTex,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));o.userData.h=h0;o.raycast=()=>{};spaceRoot.add(o);burnMeshes.set(m,o)
  }
  o.visible=true;o.position.copy(up).multiplyScalar(o.userData.h).add(b.p);o.material.opacity=Math.min(.92,m[5])
 }
}
// ---- A part that burns up falls apart into small pieces of itself: its own shape and colours, glowing, each with a tail of fire.
// They are only for show. Positions and speeds count from the middle of the planet.
const FRAGS=()=>[45,100,180,240][G.view],frags=[];
const fragMesh=(()=>{const g=new T.BoxGeometry(1,1,1,2,1,2).toNonIndexed(),P=g.attributes.position,seen=new Map();for(let i=0;i<P.count;i++){const k=[P.getX(i),P.getY(i),P.getZ(i)].join();if(!seen.has(k))seen.set(k,[P.getX(i)*rnd(.6,1.1),P.getY(i)*rnd(.7,1.1)+(P.getX(i)?-.5:.35),P.getZ(i)*rnd(.6,1.1)]);P.setXYZ(i,...seen.get(k))}g.computeVertexNormals();
 // A colour above one glows by itself.
 const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.55,metalness:.25,flatShading:true});m.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n#ifdef USE_COLOR\ntotalEmissiveRadiance+=max(vColor-vec3(1.),vec3(0.));diffuseColor.rgb=min(diffuseColor.rgb,vec3(1.));\n#endif')};
 const o=new T.InstancedMesh(g,m,240);o.setColorAt(0,new T.Color(1,1,1));o.count=0;o.visible=o.frustumCulled=o.castShadow=false;spaceRoot.add(o);return o})();
const fragTail=(()=>{const g=new T.ConeGeometry(1,1,9,6,true).translate(0,.5,0);
 // Soft at the edges and fading from yellow through orange to dark red, so it reads as fire and not as a cone.
 const m=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false,
  vertexShader:'#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 n,w;varying float y,h;void main(){y=position.y;h=instanceColor.r;mat4 I=modelViewMatrix*instanceMatrix;vec4 m=I*vec4(position,1.);vec3 a=normalize((I*vec4(0.,1.,0.,0.)).xyz),o=m.xyz-(I*vec4(0.,position.y,0.,1.)).xyz;n=normalize(o+a*1e-4);w=normalize(-m.xyz);w=normalize(w-a*dot(w,a)*.96);gl_Position=projectionMatrix*m;\n#include <logdepthbuf_vertex>\n}',
  fragmentShader:'#include <common>\n#include <logdepthbuf_pars_fragment>\nvarying vec3 n,w;varying float y,h;void main(){\n#include <logdepthbuf_fragment>\nfloat e=pow(abs(dot(normalize(n),normalize(w))),2.2),k=pow(1.-y,1.7)*smoothstep(0.,.05,y);vec3 c=mix(vec3(.75,.1,.015),vec3(1.,.5,.13),pow(1.-y,2.5));gl_FragColor=vec4(c*e*k*h*.85,1.);}'});
 const o=new T.InstancedMesh(g,m,240);o.setColorAt(0,new T.Color(1,1,1));o.count=0;o.visible=o.frustumCulled=o.castShadow=false;o.renderOrder=3;spaceRoot.add(o);return o})();
function addFrag(b,p,v,color,size){
 const cap=FRAGS();while(frags.length>=cap)frags.shift();const kind=Math.random(),q=kind<.55?[1,.1,rnd(.5,.9)]:kind<.8?[.14,.14,1.3]:[.5,.4,.5],life=rnd(2.2,5);
 frags.push({b:b.name,p,v,c:color,s:size,q,life,max:life,hot:1,k:rnd(.0005,.0022),ax:anyDir(),r:Math.random()*6.28,w:rnd(3,13)*(Math.random()<.5?-1:1),smoke:frags.reduce((n,f)=>n+(f.smoke?1:0),0)<[3,6,9,12][G.view]&&size>.13?.02:0})
}
// Takes points and colours from the real part, so a white tank leaves white plates and a gold shield gold ones.
function shatter(f,parts,hit,burst){
 const b=bodyState(bodyNameAt(f.p,f.t),f.t),mq=modelQ(f),n=Math.max(5,Math.min(26,Math.round(FRAGS()*.55/parts.length)));if(toScene(f.p).distanceTo(cam.position)>3000)return;
 f.model.updateMatrixWorld(true);const inv=f.model.matrixWorld.clone().invert(),o0=f.p.clone().sub(b.p),v0=f.v.clone().sub(b.v),M=new T.Matrix4(),x=new V();
 for(const o of parts){const L=[];o.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh&&m.material.isMeshStandardMaterial&&!m.material.transparent&&m.geometry.attributes.position)L.push(m)});if(!L.length)continue;const big=Math.min(1.7,partHalf(o.userData.id)*2)*(burst?1.2:1);
  for(let i=0;i<n;i++){const m=L[Math.floor(Math.random()*L.length)],A=m.geometry.attributes,j=Math.floor(Math.random()*A.position.count),c=m.material.color.clone();if(A.color&&m.material.vertexColors)c.multiply(new T.Color(A.color.getX(j),A.color.getY(j),A.color.getZ(j)));
   x.fromBufferAttribute(A.position,j).applyMatrix4(M.multiplyMatrices(inv,m.matrixWorld));const d=x.clone().sub(hit).applyQuaternion(mq);if(d.lengthSq()<.01)d.copy(anyDir());d.normalize().addScaledVector(anyDir(),.6);
   addFrag(b,o0.clone().add(x.applyQuaternion(mq)),v0.clone().addScaledVector(d,rnd(2,burst?24:11)),c,rnd(.07,.3)*big)}}
}
// Another player's craft breaking up in the air: the same picture without knowing its parts.
function shatterAt(p,v,n){const b=bodyState(bodyNameAt(p,spaceClock),spaceClock),P=p.clone().sub(b.p),W=v.clone().sub(b.v);if(W.length()<300||airDensity(b,P.length()-b.r)<.002)return;for(let i=0;i<Math.min(n*2,40);i++){const d=anyDir();addFrag(b,P.clone().addScaledVector(d,rnd(.1,.6)),W.clone().addScaledVector(d,rnd(2,12)),new T.Color([0xd9dde2,0x8b939d,0x3a3f46,0xc9803a][i%4]),rnd(.07,.26))}}
const fragM=new T.Matrix4(),fragQ=new T.Quaternion(),fragC=new T.Color(),fragP=new V(),fragS=new V(),fragD=new V(),fragUp=new V(0,1,0);
function updateFrags(dt){
 fragMesh.visible=fragTail.visible=frags.length>0;if(!frags.length)return;const B={},body=n=>B[n]||=bodyState(n,fly?fly.t:spaceClock);
 for(let i=frags.length-1;i>=0;i--){const g=frags[i],b=body(g.b),R=g.p.length(),h=R-b.r,rho=airDensity(b,h),v=g.v.length();g.life-=dt;
  if(g.life<=0||h<PEAKS&&h<groundHeight(b,fragD.copy(g.p).multiplyScalar(1/R))){frags.splice(i,1);continue}
  // The thin pieces slow down much faster than the craft, so they stream away behind it.
  g.v.multiplyScalar(1/(1+rho*g.k*8*v*dt)).addScaledVector(g.p,-b.mu/R**3*dt);g.p.addScaledVector(g.v,dt);g.r+=g.w*dt;const lit=Math.min(1,rho*(v/260)**3*1.5);g.hot+=((lit>g.hot?1:.45)*(lit-g.hot))*Math.min(1,dt*1.6);g.fast=v;
  if(g.smoke&&(g.smoke-=dt)<=0&&g.hot>.12){g.smoke=.085;cloud(g.p.clone().add(b.p),g.v.clone().multiplyScalar(.93).add(b.v),{size:g.s*2.4,grow:g.s*5,life:rnd(.5,1),fire:1.7,op:.6,drag:1.8,base:b.v})}
 }
 const n=frags.length;fragMesh.count=fragTail.count=n;if(!n){fragMesh.visible=fragTail.visible=false;return}
 // Counted from one of the pieces, so they do not shake far from the middle of the world.
 const o=frags[0].p.clone().add(body(frags[0].b).p);fragMesh.position.copy(o);fragTail.position.copy(o);
 for(let i=0;i<n;i++){const g=frags[i],k=Math.min(1,g.life/g.max*2.2),h=g.hot;fragP.copy(g.p).add(body(g.b).p).sub(o);
  fragMesh.setMatrixAt(i,fragM.compose(fragP,fragQ.setFromAxisAngle(g.ax,g.r),fragS.set(g.q[0],g.q[1],g.q[2]).multiplyScalar(g.s*k)));fragMesh.setColorAt(i,fragC.copy(g.c).multiplyScalar(1-h*.45).addScalar(0).setRGB(fragC.r+h*1.05,fragC.g+h*h*.42,fragC.b+h*h*.06));
  const l=h*k*Math.min(1,g.fast/500);fragQ.setFromUnitVectors(fragUp,fragD.copy(g.v).multiplyScalar(-1/Math.max(g.fast,1e-3)));fragTail.setMatrixAt(i,fragM.compose(fragP,fragQ,fragS.set(g.s*.62*(.3+l),Math.max(.001,g.s*20*l*(.8+.3*Math.sin(g.r*5))),g.s*.62*(.3+l))));fragTail.setColorAt(i,fragC.setRGB(l,l,l))}
 for(const m of [fragMesh,fragTail])m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
}
function blast(p,v,size,streaming){
 const b=bodyState(bodyNameAt(p,spaceClock),spaceClock),rho=airDensity(b,p.distanceTo(b.p)-b.r),far=toScene(p).distanceTo(cam.position);{const h=p.distanceTo(b.p)-b.r;if(h<400){const up=p.clone().sub(b.p).normalize();if(h-groundHeight(b,up)<size*3+1.5&&!overWater(b,up))burnMark(b,up,size*1.25,.85)}}if(far<4000){
 const up=p.clone().sub(b.p).normalize(),h=p.distanceTo(b.p)-b.r-(rho>.02||p.distanceTo(b.p)-b.r<60?groundHeight(b,up):0),low=h<size*3+1.5,wet=low&&overWater(b,up),R=Math.sqrt(size),g=b.mu/p.distanceToSquared(b.p),fall=up.clone().multiplyScalar(-g),q=[.5,.8,1][G.view];
 // A blinding flash, then a ring or shell racing outward.
 cloud(p,v,{size:size*2.2,grow:size*14,life:.16,color:0xfff4d8,add:true,op:1});cloud(p,v,{size:size*4.5,grow:size*3,life:.45,color:0xffa850,add:true,op:.55});if(!streaming)shock(p,v,low&&!wet?up:null,size,rho>.02);
 if(rho>.02){const air=b.v;
  // The fireball rolls upward and cools from white through orange into black smoke.
  for(let i=0;i<20*q;i++){const d=anyDir();if(low&&d.dot(up)<0)d.addScaledVector(up,-2*d.dot(up));cloud(p.clone().addScaledVector(d,size*rnd(.05,.45)),v.clone().addScaledVector(d,rnd(3,10)*R),{size:size*rnd(.9,1.5),grow:size*rnd(.45,.8),life:rnd(2,4),fire:rnd(1.1,1.6),op:1,drag:2.6,base:air,pull:up.clone().multiplyScalar(rnd(1.5,4))})}
  for(let i=0;i<9*q;i++)cloud(p.clone().addScaledVector(up,size*rnd(.2,.9)),air.clone().addScaledVector(anyDir(),rnd(.4,1.6)).addScaledVector(up,rnd(1,3)),{size:size*rnd(1.2,1.9),grow:size*rnd(.3,.5),life:rnd(4.5,8),color:[0x2a2725,0x3b3733,0x55504b][i%3],op:.8,drag:.7,base:air,pull:up.clone().multiplyScalar(.5)});
  // Burning bits arc away and trail smoke.
  for(let i=0;i<8*q;i++){const d=anyDir();if(d.dot(up)<0)d.addScaledVector(up,-1.6*d.dot(up));const w=v.clone().addScaledVector(d,rnd(9,22)*Math.min(1.6,R));for(let k=0;k<4;k++)cloud(p.clone().addScaledVector(d,k*.25),w.clone().sub(air).multiplyScalar(1-k*.17).add(air),{size:.2+size*.09*(1-k*.15),grow:.35,life:rnd(1,1.7)-k*.12,fire:1.5+k*.35,op:.9,drag:.55,base:air,pull:fall})}
 }else for(let i=0;i<16*q;i++)cloud(p.clone(),v.clone().addScaledVector(anyDir(),rnd(3,16)*R),{size:size*rnd(.4,.8),grow:size*rnd(1.6,3),life:rnd(.5,1.2),fire:.75,color:0xffc070,add:true,op:.55});
 for(let i=0;i<26*q;i++)cloud(p.clone(),v.clone().addScaledVector(anyDir(),rnd(14,46)),{size:rnd(.1,.2),grow:-.04,life:rnd(.5,1.6),color:0xffd890,add:true,op:1,drag:rho>.02?.9:0,base:b.v,pull:h<400?fall:null});
 if(low){kickUp(b,p,up,size*1.4,Math.round(16*q),6+5*R,wet);}}
 // Space is silent, unless it happens right beside you.
 if(rho>.02||far<90)boomSound(size,far,rho>.02);shakeK=Math.max(shakeK,Math.min(1,size*5/(far+8))*(far<250?1:0))
}
const boom=(p,size)=>blast(p,bodyState(bodyNameAt(p,spaceClock),spaceClock).v,size);
function thrownOut(f,p,v){
 // The pilot survives in the suit and floats free, with some gas and a parachute.
 leaveFlight();const e=unpackVehicle({id:Date.now()+'-'+Math.random(),name:'You',kind:'eva',p:p.toArray(),v:v.toArray(),q:f.q.toArray(),rel:null,body:null,t:f.t,
  parts:[{id:'astronaut',p:[0,0,0],q:[0,0,0,1],c:null,tilt:0}],phase:'Flight',startup:0,orbitTime:0,engineThrottle:0,throttle:0,spin:[0,0,0],target:'Earth',fuel:100,propellant:'suit',power:100,heat:0,ablator:0,chute:null,chuteK:0,origin:nearBody(f).name,sas:true,camIndex:0,auto:null,warp:0,hold:null});
 fly=e;e.agl=f.agl;aimView(e);flightReadout(e);return e
}
const BRAINS=['space capsule','pilot seat','cockpit','light cockpit','spaceplane cockpit','probe core','guidance core','small probe core','starship nose',...BIG_CORES];
// Breaks a craft at one part. Lost parts turn into shrapnel, loose groups drift away as debris, and what still holds the controls flies on.
function breakCraft(f,i,s,push,small,hot,lose,snap){
 const t=f.t,mine=f===fly,crew=isCrewed(f),name=f.name,mq=modelQ(f),mids=f.set.map(o=>new V(0,partH(o.userData.id)/2,0).applyQuaternion(o.quaternion).add(o.position)),hit=mids[Math.min(i,mids.length-1)];
 if(f.dock)hitLink.undock?.(f);
 const burst=!!tankSpec[f.set[Math.min(i,mids.length-1)].userData.id]&&f.fuel>1&&s>8,radius=(small?s>60?1.1:.35:s<12?.35:.9+s*.03)+(burst&&!hot?1.2:0);
 let lost=new Set(f.set.filter((o,k)=>mids[k].distanceTo(hit)<=radius));if(!small&&s>170||lost.size>f.set.length*.75)lost=new Set(f.set);if(lose)lost=new Set(lose);
 const rest=f.set.filter(o=>!lost.has(o)),box=new Map(rest.map(o=>[o,shipBox(o)])),near=(a,b)=>{if(snap&&snap(a,b))return false;const A=box.get(a),B=box.get(b);let n=0;for(const k of ['x','y','z']){const d=Math.min(A.max[k],B.max[k])-Math.max(A.min[k],B.min[k]);if(d<-.06)return false;if(d>.06)n++}return n>=2};
 const groups=[],left=new Set(rest);while(left.size){const g=[left.values().next().value];left.delete(g[0]);for(let k=0;k<g.length;k++)for(const o of [...left])if(near(g[k],o)){left.delete(o);g.push(o)}groups.push(g)}
 const worth=g=>(crew&&g.some(isSeat)?1e4:0)+(g.some(o=>BRAINS.includes(o.userData.id))?1e3:0)+g.length;groups.sort((a,b)=>worth(b)-worth(a));
 const v0=f.v.clone(),at=f.p.clone().add(hit.clone().applyQuaternion(mq)),middle=g=>{const b=new T.Box3();g.forEach(o=>b.union(box.get(o)));return b.getCenter(new V())},oldTank=f.tank,oldP=f.p.clone(),kick=Math.min(9,.6+s*.06);
 const b=bodyState(bodyNameAt(at,t),t),ground=at.distanceTo(b.p)-b.r-groundHeight(b,at.clone().sub(b.p).normalize())<4?at.clone().sub(b.p).normalize():null;
 blast(at,v0.clone().addScaledVector(push||new V(),.5),burst?2+Math.min(3,f.fuel/40):hot?(s>8?1.8:Math.min(1.8,.75+lost.size*.12)):small?.5:.7+Math.min(1.6,lost.size*.15),hot);
if(hot)shatter(f,[...lost],hit,burst||s>8);
 let bits=Math.round(lost.size*3.5+(burst?8:0)+3);let room=Math.max(0,Math.min([3,5,7,7][G.view],DEBRIS_MAX-vehicles.filter(v=>v.kind=='debris').length));
 const main=groups.shift();
 for(const g of groups){
  if(room<=0){bits+=g.length;continue}room--;
  const c=middle(g),d={...packVehicle({...f,set:g}),id:Date.now()+'-'+Math.random(),name:nextName('Debris'),kind:'debris',type:null,mark:null,cargo:null,fuel:0,power:0,recover:false,vacant:false,floating:false,plane:false,unguided:false,throttle:0,engineThrottle:0,auto:null,hold:null,node:null,trip:null,missing:null,chute:null,camIndex:0,ablator:0,phase:'Flight',rel:null,body:null,high:true};
  const w=c.clone().sub(hit).applyQuaternion(mq);if(w.lengthSq()<.01)w.copy(anyDir());w.normalize();
  d.p=oldP.clone().add(c.clone().applyQuaternion(mq)).toArray();d.v=v0.clone().addScaledVector(push||new V(),rnd(.1,.5)).addScaledVector(w,kick*rnd(.5,1.2)).toArray();d.parts.forEach(p=>p.p=vec(p.p).sub(c).toArray());d.spin=[rnd(-1,1)*kick*.1,rnd(-1,1)*kick*.1,rnd(-1,1)*kick*.1];unpackVehicle(d).young=t+2
 }
 const sv=v0.clone().addScaledVector(push||new V(),small?.12:.5),fling=Math.min(45,5+s*.22);spray(at,sv,t,bits,fling,ground);
 hitLink.burst?.(at,sv,Math.min(bits,24),fling,burst?2.5:1);
 const seatGone=!main||!main.some(isSeat);let out=null;
 if(mine&&crew&&seatGone){const away=anyDir();if(ground)away.addScaledVector(ground,1.5);away.normalize();out=thrownOut(f,oldP.clone().addScaledVector(away,1.5),v0.clone().addScaledVector(push||new V(),.2).addScaledVector(away,2.5));out.young=t+3}
 if(!main){
  if(mine&&!out){if(!crew)watchWreck(f,b,hot?'burn':'crash');leaveFlight();S.spaceTime=spaceClock=t}removeVehicle(f);save();
  if(out)notify(name+' broke apart. You are floating free. Fall into the air to land by parachute, or press F near a ship');else if(mine)say('Signal lost: '+name+(hot?' burned up':' was destroyed'));else if(f.kind!='debris')say(name+(hot?' burned up':' was destroyed'));return null
 }
 const c=middle(main),kept=new Set(main);f.missing=[...(f.missing||[]).map(d=>({...d,p:vec(d.p).sub(c).toArray()})),...f.set.filter(o=>!kept.has(o)).map(o=>({id:o.userData.id,p:o.position.clone().sub(c).toArray(),q:o.quaternion.toArray(),c:o.userData.color||null,tilt:o.userData.tilt||0}))].slice(-60);f.model.remove(...f.set.filter(o=>!main.includes(o)));main.forEach(o=>o.position.sub(c));f.p.add(c.clone().applyQuaternion(mq));f.set=main;
 if(f.phase!='Flight'){f.phase='Flight';f.rel=null;f.floating=false;f.rolling=false}
 const alive=main.some(o=>BRAINS.includes(o.userData.id));restat(f);f.geared=undefined;f.fuel=oldTank?f.fuel*f.tank/oldTank:0;f.young=t+2;f.high=true;f.warp=0;
 if(push)f.v.addScaledVector(push,small?.02:.45);const sp=vec(f.spin||[0,0,0]);sp.add(anyDir().multiplyScalar(Math.min(.7,s*(small?.004:.015))));f.spin=sp.toArray();
 if(out||seatGone&&f.kind=='crew'&&!hasCore(f))f.vacant=true;
 if(!alive&&f.kind!='debris'){f.recover=false;f.auto=null;f.throttle=f.engineThrottle=0;if(mine&&!out){if(!crew)watchWreck(f,b,hot?'burn':'crash',f);leaveFlight()}f.kind='debris';f.name=nextName('Debris')}
 placeModel(f);save();
 const n=lost.size;if(out)notify('Your seat was torn off '+name+'. You are floating free. Press F near a ship, or fall into the air to land by parachute');
 else if(mine&&!alive)say('Signal lost: '+name+(hot?' burned up':' lost its controls'));else if(mine&&!hot)notify((small?'Shrapnel hit! ':'Collision! ')+(n==1?'1 part':n+' parts')+' destroyed'+(groups.length?' and pieces broke off':''));
 else if(alive&&f.kind!='debris'&&!(mine&&hot))notify(name+(hot?' is burning up and lost ':small?' was hit by shrapnel and lost ':' was hit and lost ')+(n==1?'a part':n+' parts'));
 return f
}
// Pieces that just let go of each other still touch. They ignore each other until there is a gap, and can crash into each other from then on.
function letApart(L){for(const a of L){a.apart||=new WeakMap();for(const b of L)if(b!==a)a.apart.set(b,1)}}
function stillTouch(a,b){const x=a.p.x-b.p.x,y=a.p.y-b.p.y,z=a.p.z-b.p.z,B=worldBalls(b);return worldBalls(a).some(i=>B.some(j=>(x+i[0]-j[0])**2+(y+i[1]-j[1])**2+(z+i[2]-j[2])**2<(i[3]+j[3]+.12)**2))}
const heavy=f=>grounded(f)?1e6:Math.max(.05,f.mass||.1);
function strike(a,b,h,friend){
 // a is always ours. A friend's craft is only moved and damaged by its own player.
 if(h.closing<=.05)return false;const evil=a.kind=='eva'||b.kind=='eva',s=Math.max(h.closing,h.speed*.6),wa=heavy(b)/(heavy(a)+heavy(b));
 if(s<2.5||evil){
  const e=1.25*h.closing;if(!grounded(a)){a.v.addScaledVector(h.n,e*wa);a.p.addScaledVector(h.n,.02)}if(!friend&&!grounded(b)){b.v.addScaledVector(h.n,-e*(1-wa));b.p.addScaledVector(h.n,-.02)}
  if((a===fly||b===fly)&&s>.35){rumble(.12,true);if(evil&&fly.kind=='eva'&&s>12){fly.fuel=Math.max(0,fly.fuel-15);notify('Hard knock. Your suit lost some gas')}}return false
 }
 if(fly)fly.warp=0;groundWarp=0;
 // Go back to how they stood when they touched. Only the motion between them counts, not the speed of the orbit they share.
 const held=friend||grounded(b),both=held?b.v.clone():grounded(a)?a.v.clone():a.v.clone().add(b.v).multiplyScalar(.5);
 if(!grounded(a))a.p.addScaledVector(a.v.clone().sub(both),h.t);if(!held)b.p.addScaledVector(b.v.clone().sub(both),h.t);
 const pa=h.u.clone().multiplyScalar(-wa),pb=h.u.clone().multiplyScalar(1-wa);
 if(friend)hitLink.tell?.(b,h.j,s,pb);
 breakCraft(a,h.i,s,pa);if(!friend&&vehicles.includes(b))breakCraft(b,h.j,s,pb);return true
}
// Buildings count once a craft has properly left the ground, so a launch tower never harms its own rocket.
let siteT=-9,site=[];
function hitBuildings(f,D){
 if(f.phase!='Flight'||f.kind=='eva'||f.rolling)return false;if(!f.high){if(f.agl>25)f.high=true;return false}if(!(f.agl<40))return false;
 const b=nearBody(f),r=f.p.clone().sub(b.p),u=f.v.clone().sub(b.v),sp=u.length();if(sp<6.5)return false;
 if(Math.abs(spaceClock-siteT)>1||site.for!==f){siteT=spaceClock;site=[];site.for=f;for(const e of S.placed){if(WORLDS[e[5]||0].name!=b.name||RUNWAY.includes(e[0]))continue;const g=globalOf(e);if(g.distanceTo(r)<140){const h=e[0]=='wall'?2:partH(e[0]);site.push({e,c:g.addScaledVector(g.clone().normalize(),h/2),r:Math.max(h/2,partHalf(e[0]))*.92})}}}
 if(!site.length)return false;const A=worldBalls(f),uu=sp*sp;
 for(const k of site)for(const i of A){const x=r.x+i[0]-k.c.x,y=r.y+i[1]-k.c.y,z=r.z+i[2]-k.c.z,s=i[3]+k.r,t=Math.max(-D,Math.min(0,-(x*u.x+y*u.y+z*u.z)/uu));
  if((x+u.x*t)**2+(y+u.y*t)**2+(z+u.z*t)**2<s*s){
   const near=site.filter(o=>o.c.distanceTo(k.c)<1+Math.min(2,sp*.02)).slice(0,6);for(const o of near){o.e[11]=true;const m=objs.find(m=>m.userData.e===o.e);if(m)scorch(m)}
   site=[];f.p.addScaledVector(f.v,t);destroyVehicle(f,b,'crash');return true}}
 return false
}
function scorch(o){o.traverse(c=>{if(!c.isMesh||c.userData.burnt)return;c.userData.burnt=true;const dim=m=>{const n=m.clone();n.color?.multiplyScalar(.35);return n};c.material=Array.isArray(c.material)?c.material.map(dim):dim(c.material)})}
function hitStation(f,b,st,local){
 const away=new V(0,local.y,local.z);if(away.lengthSq()<.01)away.set(0,1,0);away.normalize().applyAxisAngle(new V(0,0,1),st.a);
 const u=f.v.clone().sub(st.v),closing=-u.dot(away),s=Math.max(closing,u.length()*.6);if(closing<=0&&u.length()<40)return false;
 if(s<2.5){f.v.addScaledVector(away,closing*1.3);return false}
 const push=u.clone().negate().addScaledVector(away,Math.max(3,s*.3)),out=f.p.clone().sub(st.p).normalize(),i=f.set.map((o,k)=>[o.position.clone().applyQuaternion(f.q.clone().multiply(shipToFlight)).dot(away),k]).sort((a,b)=>a[0]-b[0])[0][1];
 f.p.addScaledVector(away,1);const kept=breakCraft(f,i,s,push);if(kept)kept.v.copy(st.v).addScaledVector(away,Math.max(3,s*.3));say(f.name+' hit the station');return true
}
function collide(t){
 let D=hitClock==null?0:t-hitClock;hitClock=t;if(!(D>0)||D>30){if(shards.length)drawShards();return}
 stepShards(D,t);
 const list=vehicles.filter(f=>!f.ride&&!f.moored&&!f.grip);
 for(let i=0;i<list.length;i++){const a=list[i];if(!vehicles.includes(a))continue;if(hitBuildings(a,D))continue;
  for(let j=i+1;j<list.length;j++){const b=list[j];if(grounded(a)&&grounded(b))continue;const kinK=a.apart?.get(b);if(kinK==1){if(stillTouch(a,b))continue;a.apart.set(b,2);b.apart?.set(a,2)}else if(!kinK&&a.young>t&&b.young>t)continue;
   const dx=a.p.x-b.p.x,dy=a.p.y-b.p.y,dz=a.p.z-b.p.z,w=a.size+b.size+(Math.abs(a.v.x-b.v.x)+Math.abs(a.v.y-b.v.y)+Math.abs(a.v.z-b.v.z))*D;if(dx*dx+dy*dy+dz*dz>w*w||!vehicles.includes(b))continue;
   const h=meet(a,b,D);if(h){strike(a,b,h);if(!vehicles.includes(a))break}}
 }
 if(hitLink.others)for(const g of hitLink.others())for(const a of [...vehicles]){if(a.ride||a.dock&&a.dock.key===g.key||grounded(a)&&g.phase!='Flight'||a.young>t||a.p.distanceTo(g.p)>a.size+g.size+a.v.distanceTo(g.v)*D)continue;const h=meet(a,g,D);if(h&&strike(a,g,h,true))a.young=t+2}
 // Shrapnel against craft. During time warp a near miss counts as a hit, because the steps are long.
 if(shards.length){const slack=D>.25?5:.12;for(const f of [...vehicles]){if(f.kind=='eva'||f.ride||f.moored||f.young>t)continue;let balls=null;
  for(let i=shards.length-1;i>=0;i--){const s=shards[i];if(!s||s.rest||t-s.t0<.04)continue;
   const x=s.x-f.p.x,y=s.y-f.p.y,z=s.z-f.p.z,ux=s.a-f.v.x,uy=s.b-f.v.y,uz=s.c-f.v.z,uu=ux*ux+uy*uy+uz*uz,w=uu>1e-9?Math.max(-D,Math.min(0,-(x*ux+y*uy+z*uz)/uu)):0,cx=x+ux*w,cy=y+uy*w,cz=z+uz*w;if(cx*cx+cy*cy+cz*cz>(f.size+slack)**2)continue;
   balls||=worldBalls(f);let best=null,gap=slack;for(const b of balls){const px=x-b[0],py=y-b[1],pz=z-b[2],k=uu>1e-9?Math.max(-D,Math.min(0,-(px*ux+py*uy+pz*uz)/uu)):0,d=Math.hypot(px+ux*k,py+uy*k,pz+uz*k)-b[3];if(d<gap){gap=d;best=b}}
   if(!best)continue;const v=Math.sqrt(uu);if(v<6){s.a-=ux*1.4;s.b-=uy*1.4;s.c-=uz*1.4;s.t0+=0;s.x=f.p.x+best[0]+(x-best[0])*1.05;s.y=f.p.y+best[1]+(y-best[1])*1.05;s.z=f.p.z+best[2]+(z-best[2])*1.05;continue}
   shards.splice(i,1);if(fly)fly.warp=0;groundWarp=0;breakCraft(f,best[4],v,new V(ux,uy,uz),true);break}}}
 drawShards()
}
const airUI=document.createElement('div');airUI.className='p';airUI.style.cssText='display:none;position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:5;text-align:center';
airUI.innerHTML='<b id="airRead"></b><small id="airHelp"></small><button id="boatExit" style="display:none;margin-top:6px">Get out (F)</button>';
document.body.appendChild(airUI);
const boatExit=$('boatExit');boatExit.onclick=()=>{if(air&&air.boat)leaveBoat()};
const airCab=new T.Group();cam.add(airCab);airCab.visible=false;
mesh(box(1.8,.22,.38),dark,0,-.65,-1.05,airCab);
mesh(box(1.7,.035,.28),glow,0,-.53,-1.05,airCab);
for(const x of[-1,1])mesh(box(.05,1.7,.06),steel,x,0,-1.1,airCab);
// Problems never stop a launch any more. They are listed with what they will do, and launching takes a second press.
function warnRows(add,L){if(!L.length)return;const h=add(L.length==1?'1 problem':L.length+' problems');if(h)h.className='warnHead';for(const [what,then] of L){const r=add('⚠ '+what+'. '+then);if(r)r.className='warnRow'}}
function launchButton(add,label,L,go){
 if(!L.length){const b=add(label,go);b.classList.add('go');return b}let armed=-1e9;const b=add(label+' anyway',()=>{if(performance.now()-armed>5000){armed=performance.now();b.textContent='Press again to launch with '+(L.length==1?'1 problem':L.length+' problems');return}go()});b.classList.add('go');return b
}
const noFuelRow={total:()=>0,pay(){}};
function planePanel(o,set){
 const n=id=>set.filter(p=>p.userData.id==id).length,add=panel(o,'Aircraft flight check');
 const pod=n('space capsule')||n('light cockpit')||n('spaceplane cockpit'),wings=n('wing panel')||set.some(p=>LIFT[p.userData.id]?.[1]==-1)&&set.some(p=>LIFT[p.userData.id]?.[1]==1),seat=n('pilot seat')||n('cockpit')||pod,lever=n('control lever')||pod,cell=pod||n('battery')||n('reserve battery')||n('probe battery')||n('radial battery'),tank=set.some(p=>tankSpec[p.userData.id]?.fuel=='fuel'),W=[];
 if(!wings)W.push(['No wings','It drives along the ground but never takes off']);if(!seat)W.push(['No pilot seat','You hang on to the outside, and it turns slowly']);if(!lever)W.push(['No control lever','You cannot turn it']);if(!cell)W.push(['No battery','The propeller does not start']);if(!tank)W.push(['No conventional fuel tank','There is nowhere to put fuel']);else if(S.inv.fuel<1&&!SB)W.push(['No fuel','The propeller does not start']);
 const bad=set.some(p=>p.userData.e[11])?'Deconstruct wrecked parts before flying':'';warnRows(add,W);
 if(bad)add(bad);else launchButton(add,'Take off in first person',W,()=>{
  const fuel=!tank||!cell?0:SB?8:Math.min(8,S.inv.fuel);
  if(!SB)S.inv.fuel-=fuel;
  const anchor=set.find(p=>isSeat(p))||o;
  air={set,anchor,fuel:Math.min(fuel,8),throttle:0,speed:0,vertical:0,grounded:true,heading:anchor.rotation.y,attitude:0,viewYaw:0,viewPitch:0,bank:0,noWing:!wings,steer:lever?seat?1:.4:0};
  pos.x=anchor.position.x;pos.z=anchor.position.z;py=surfaceY(pos.x,pos.z)+1.7;yaw=air.heading;pitch=0;roll=0;
  set.forEach(p=>p.visible=false);
  closeSmelt();airUI.style.display='block';$('airHelp').textContent=(opts.wUp?'W/S':'S/W')+' nose up/down · A/D turn · Shift/C throttle · Z full · X cut, and park when stopped';airCab.visible=true;hand.visible=false;
  vy=0;say('Aircraft ready to taxi')
 });add('Close',closeSmelt)
}
function airStep(dt){
 const a=air;if(!a)return;
 a.throttle=Math.max(0,Math.min(1,a.throttle+((keys.ShiftLeft?1:0)-(lowKey()?1:0))*dt*.5));if(keys.KeyZ)a.throttle=1;if(keys.KeyX)a.throttle=0;
 const turn=((keys.KeyA?1:0)-(keys.KeyD?1:0))*(a.steer??1),pitchInput=noseKey()*(a.steer??1);
 if(a.fuel<=0)a.throttle=0;
 a.speed=Math.max(0,Math.min(115,a.speed+(a.throttle*2.8-a.speed*a.speed*.0012-(a.grounded?1:0))*dt));
 a.heading+=turn*dt*(a.grounded?.4:.55);
 if(!a.grounded||a.speed>22)a.attitude=Math.max(-.55,Math.min(.55,a.attitude+pitchInput*dt*.45));
 if(a.grounded&&a.speed>27&&a.attitude>.06&&!a.noWing){a.grounded=false;a.vertical=1;a.climbing=1}
 a.climbing=Math.max(0,(a.climbing||0)-dt);
 a.bank+=((a.grounded?0:turn*.12)-a.bank)*(1-Math.exp(-dt*3));
 const blend=1-Math.exp(-dt*7);
 a.smoothYaw=(a.smoothYaw||0)+(a.viewYaw-(a.smoothYaw||0))*blend;
 a.smoothPitch=(a.smoothPitch||0)+(a.viewPitch-(a.smoothPitch||0))*blend;
 yaw=a.heading+a.smoothYaw;pitch=a.attitude+a.smoothPitch;roll=a.bank;
 const speed=a.speed,dx=-Math.sin(a.heading)*Math.cos(a.attitude)*speed*dt,dz=-Math.cos(a.heading)*Math.cos(a.attitude)*speed*dt;
 pos.x=Math.max(-150,Math.min(150,pos.x+dx));pos.z=Math.max(-150,Math.min(150,pos.z+dz));
 const ground=Math.max(surfaceY(pos.x,pos.z),seaAt(pos.x,pos.z))+1.7;
 if(a.grounded){py=ground;a.vertical=0}
 else{
  const lift=Math.min(1,speed/25),desired=speed*Math.sin(a.attitude)-(1-lift)*9;
  a.vertical+=(desired-a.vertical)*(1-Math.exp(-dt*2));py+=a.vertical*dt;
  if(py<=ground&&a.climbing>0){py=ground;a.vertical=Math.max(1,a.vertical)}
  else if(py<=ground){
   py=ground;
   if(a.vertical< -5||speed>60){crashPlane();return}
   landPlane();return
  }
 }
 a.fuel=Math.max(0,a.fuel-a.throttle*.3*dt);
 $('airRead').textContent='Aircraft · '+Math.round(speed)+' m/s · V '+a.vertical.toFixed(1)+' m/s · Fuel '+a.fuel.toFixed(1)+(a.grounded?' · Taxi':'');
 if(a.grounded&&a.speed<.5&&a.throttle==0&&keys.KeyX)landPlane()
}
function crashPlane(){landPlane(true)}
function landPlane(wreck=false){
 if(!air)return;const a=air;air=0;if(a.home)for(const h of a.home){h.p.position.copy(h.pos);h.p.quaternion.copy(h.q)}airUI.style.display='none';airCab.visible=false;hand.visible=true;
 const anchor=a.anchor.position.clone(),base=surfaceY(pos.x,pos.z);
 for(const [index,p] of a.set.entries()){
  if(wreck&&index%3!==0){
   sc.remove(p);const oi=objs.indexOf(p);if(oi>=0)objs.splice(oi,1);
   const ei=S.placed.indexOf(p.userData.e);if(ei>=0)S.placed.splice(ei,1);continue
  }
  const offset=p.position.clone().sub(anchor);p.position.set(pos.x+offset.x,base+offset.y,pos.z+offset.z);
  p.visible=true;const e=p.userData.e;e[1]=p.position.x;e[2]=p.position.y;e[3]=p.position.z;delete e[8];delete e[9];e[11]=wreck;
  p.updateMatrixWorld(true);if(p.userData.box)p.userData.box.setFromObject(p)
 }
 if(!SB&&!wreck)S.inv.fuel+=a.fuel;py=base+1.7;vy=0;pitch=0;save();say(wreck?'Crash landing · recover parts with Z':'Aircraft landed')
}
let launchAt=null;
function launchPanel(own){
 if(fly)return;if(Net.on&&own!==true&&mateAtPad())return;if(wreckCam)return leaveWreck();ray.setFromCamera(center,cam);ray.far=12;const h=ray.intersectObjects(objs,true)[0];ray.far=5;let o=launchAt||h&&h.object;launchAt=null;while(o&&o.parent!=sc)o=o.parent;
 if(!o||!SHIP.includes(o.userData.id)){
  o=objs.filter(p=>SHIP.includes(p.userData.id)&&Math.hypot(p.position.x-pos.x,p.position.z-pos.z)<16)
   .sort((a,b)=>a.position.distanceTo(pos)-b.position.distanceTo(pos))[0];
  if(!o)return say('Stand near a spacecraft, or aim at one')
 }
 const set=shipFrom(o);
 if(set.some(p=>isHelm(p.userData.id)))return boatPanel(o,set);
 if(set.some(p=>p.userData.id=='propeller')&&!set.some(p=>!!engineSpec[p.userData.id]))return planePanel(o,set);
 if(set.some(p=>kin(p.userData.id)=='spaceplane cockpit'))return spaceplanePanel(o,set);
 if(set.some(p=>engineSpec[p.userData.id]?.fuel=='solid'))return soundingPanel(o,set);
 const n=id=>set.filter(p=>kin(p.userData.id)==id).length,add=panel(o,'Spacecraft flight check');
 const tanks=set.map(p=>tankSpec[p.userData.id]).filter(Boolean),engines=set.map(p=>engineSpec[p.userData.id]).filter(Boolean);
 const prop=(engines.find(e=>tanks.some(t=>t.fuel==e.fuel))||engines[0]||tanks[0])?.fuel||'fuel',capacity=tanks.reduce((a,t)=>a+(t.fuel==prop?t.cap:0),0),pk=parkedState(set,prop),st=shipStats(set,prop),g=WORLDS[here].g;
 const boosters=solidsOf(set),load=loadSolids(set,pk.load||!pk.flown),okLoad=SB||can(load.c);if(!okLoad)for(const o of boosters)o.userData.grain=o.userData.e[12]?.grain??0;st.accel=(st.accel*st.mass+(prop&&boosters.length?solidsDue(set).reduce((a,o)=>a+(grainOf(o)>0?SOLIDS[o.userData.id].thrust:0),0):0))/(st.mass+capacity*heftOf(set,prop)+solidMass(set));
 const bad=set.some(o=>o.userData.e[11])?'Deconstruct wrecked parts before launching':!has(flightTech[6])?'Research orbital navigation':'';
 const pod=n('space capsule'),remote=!n('pilot seat')&&!n('cockpit')&&!pod;
 const named=nameRow(add,set,remote?'Probe':'Ship');
 add((remote?'Uncrewed probe':'Crewed ship')+' · '+set.length+' parts · '+engines.length+' engines · '+capacity+' '+prop+' capacity');
 if(engines.length||boosters.length)add('Thrust to weight · '+(st.accel/g).toFixed(1)+(st.accel<g*1.02?' · too heavy to lift off':st.accel<g*1.4?' · slow climb':' · good'));
 if(boosters.length)add('Solid boosters · '+boosters.length+' · '+(okLoad&&load.c.wood?'propellant from '+need(load.c):'loaded')+'. They burn to the end once they are lit');
 if(st.capacity)add('Power · '+(set.some(isBattery)?st.power??st.capacity:0).toFixed(0)+' of '+st.capacity+(st.solar*.8>=.15?' · the solar panels make all it needs':st.solar*.8>=.05?' · solar panels keep it going, steering uses a little more':' · lasts about '+Math.round(st.capacity/(.15-st.solar*.8)/60)+' to '+Math.round(st.capacity/(.05-st.solar*.8)/60)+' min without more solar panels'));
 add(st.shields||n('parachute')?'Return gear · '+[st.shields&&'heat shield',n('parachute')&&(n('parachute')>1?n('parachute')+' parachutes':'parachute')].filter(Boolean).join(', ')+(n('parachute')&&st.mass/st.chutes>2.2?' · add more parachutes for this weight':''):'No heat shield or parachute');if(!st.shields&&set.some(p=>TILED.includes(p.userData.id)))add('Heat tiles · they protect the ship when it falls with its black side first');else if(!st.shields)add('No heat shield · it burns up if it falls back from orbit').className='noteRow';
 const W=[],off=set.some(o=>engineSpec[o.userData.id]&&pushOf(o).dot(STRAIGHT)<.98);
 if(boosters.some(o=>grainOf(o)<=0))W.push(['Empty solid boosters',okLoad?'They get new propellant at a launch pad or oil refinery':'They need '+need(load.c)]);if(!engines.length&&!boosters.length)W.push(['No engine','It cannot lift off']);else if(!off&&(st.engines||boosters.length)&&st.accel<g*1.02)W.push(['Too heavy for its engines','It will not lift off, or only after burning some fuel']);
 if(!tanks.length&&engines.length)W.push(['No tank','There is no fuel for the engines']);else if(engines.length&&!capacity)W.push(['No tank for '+prop,'The engines have nothing to burn']);
 else if(engines.some(e=>e.fuel!=prop)||tanks.some(t=>t.fuel!=prop))W.push(['Mixed propellants','Only the '+prop+' engines and tanks work. The rest is dead weight']);
 if(capacity&&pk.load&&pk.fuel+(SB?1e9:S.inv[prop])<1)W.push(['No '+prop,'The tanks are empty']);else if(capacity&&!pk.load&&pk.fuel<.5)W.push(['Empty tanks',NO_LOAD(moon)]);
 if(!st.capacity)W.push(['No battery','It cannot be steered, and SAS and the assists do not work']);else if(pk.power<=0)W.push(['Empty batteries','The engines stay off until solar panels charge them']);
 if(remote&&!n('guidance core')&&!n('probe core'))W.push(['No pilot seat, probe core or guidance core','Nobody can steer it or stop the engines']);
 const core=set.some(p=>isCore(p.userData.id));if(!n('control lever')&&!core&&!pod)W.push(['No control lever','It cannot be steered']);
 if(!n('antenna')&&(core||pod))add('Antenna · only the small one in the '+(pod?'capsule':'core')+', which reaches about halfway to the Moon');else if(!n('antenna'))W.push(['No antenna',remote?'You lose contact above 600 m. Two or more antennas reach further than one':'You cannot send science home']);
 if(!remote&&!pod&&!n('oxygen pump'))W.push(['No oxygen pump','The pilot passes out after 5 minutes above 500 m']);
 const split=splitStage(set);if(split?.bad&&!hasPlan(set)&&firing(set).length<set.filter(o=>engineSpec[o.userData.id]).length)W.push(['The stages cannot separate',split.bad+'. The upper engine stays off']);
 if(off)W.push(['An engine points sideways','It pushes the wrong way and makes the craft spin']);
 W.push(...planProblems(set,prop));warnRows(add,W);
 const dv=(st.engines||hasPlan(set))&&capacity&&dvBox(set,prop),row=bad?null:capacity?fuelRow(add,pk,prop,capacity,dv):noFuelRow;if(bad&&dv)dv(capacity);
 if(engines.length&&(hasPlan(set)||set.some(o=>isDecoupler(o.userData.id))||engines.length>1)){for(const t of stageLines(set,prop,row?row.total():capacity))add(t).className='stageRow';add('Change the stages',()=>stagePanel(set,prop,capacity,o,()=>{launchAt=o;launchPanel(true)}))}
 add(n('camera')?'Cameras · '+n('camera')+(remote?'':' and the pilot seat'):remote?'No camera mounted, only the basic core camera':'View from the pilot seat');
 if(bad)add(bad);else launchButton(add,'Launch',W,()=>{
  startFlight(set,()=>{row.pay();if(okLoad&&!SB)pay(load.c)},{...nameFor(remote?'Probe':'Ship',named()),kind:remote?'probe':'crew',fuel:row.total(),propellant:prop,ablator:pk.ablator,power:pk.power,flown:pk.flown});
  notify(W.length?'Press Space to start the engines, or B to cancel. Good luck':'Press L for auto orbit, or Space to start the engines and fly it yourself')
 });packRow(add,set);add('Close',closeSmelt)
}
// Turns parts standing on the ground into a vehicle on the pad.
function startFlight(set,charge,extra,facing){
 if(caveN&&set.some(o=>caveAt(o.position.x,o.position.z,o.position.y-.3)?.roof!=null))return say('Launch from the open air, not from a cave');
 save();try{localStorage[KEY+'_revert']=JSON.stringify(S)}catch(e){}
 charge();
 const t=spaceClock,b=bodyState(globeKey(),t),bx=new T.Box3();set.forEach(o=>bx.union(shipBox(o)));const c=bx.getCenter(new V()),rel=globalAt(c.x,c.y,c.z);
 const turn=facing?planeTurn.clone().multiply(facing.clone().invert()):new T.Quaternion();
 const f=unpackVehicle({id:Date.now()+'-'+Math.random(),p:rel.clone().add(b.p).toArray(),v:b.v.toArray(),q:frame.clone().multiply(facing||flightToShip).toArray(),rel:rel.toArray(),body:b.name,t,
  parts:set.map(o=>({id:o.userData.id,p:o.position.clone().sub(c).applyQuaternion(turn).toArray(),q:turn.clone().multiply(o.quaternion).toArray(),c:o.userData.e[7]||null,tilt:o.userData.tilt||0,...(o.userData.e[13]?{b:o.userData.e[13]}:{}),...(SOLIDS[o.userData.id]?{g:grainOf(o)}:{}),...(o.userData.st>0?{s:o.userData.st}:{})})),
  phase:'Pad',startup:0,orbitTime:0,engineThrottle:0,throttle:0,spin:[0,0,0],target:b.name,heat:0,ablator:0,chute:null,chuteK:0,origin:b.name,sas:true,camIndex:0,auto:null,warp:0,...extra});
 const gone=new Set(set.map(o=>o.userData.e));S.placed=S.placed.filter(e=>!gone.has(e));for(const o of set){sc.remove(o);objs.splice(objs.indexOf(o),1)}
 if(set.some(o=>o.userData.e[12]?.sea)){const up=f.rel.clone().normalize();if(overWater(b,up)){f.floating=true;f.rel.copy(up.multiplyScalar(b.r+groundHeight(b,up)-lowest(f,up)))}}
 closeSmelt();fly=f;f.agl=0;aimView(f);flightUI.style.display='block';save()
}
// Sounding rockets: solid fuel, no guidance, straight up and back under a parachute.
function solidCost(set){const c={wood:0,stone:0};for(const o of set)if(engineSpec[o.userData.id]?.fuel=='solid'){const k=tankSpec[o.userData.id].cap;c.wood+=Math.round(k*1.6);c.stone+=Math.round(k*.6)}return c}
function soundingPeak(st){let h=0,v=0,fuel=st.tank;for(let t=0;t<200;t+=.05){const on=fuel>0;if(on)fuel-=st.burnRate*.05;const rho=h<AIR_TOP?Math.exp(-h/AIR_H):0;v+=((on?st.accel:0)-E.g*(R_EARTH/(R_EARTH+h))**2)*.05;v/=1+rho*.0015/Math.sqrt(st.mass)*Math.abs(v)*.05;h=Math.max(0,h+v*.05);if(!on&&v<0)break}return h}
function soundingPanel(o,set){
 const n=id=>set.filter(p=>p.userData.id==id).length,add=panel(o,'Sounding rocket check'),st=shipStats(set,'solid'),cost=solidCost(set);
 const bad=set.some(o=>o.userData.e[11])?'Deconstruct wrecked parts before launching':'',W=[],paid=can(cost);
 if(!airy(WORLDS[here]))W.push(['No air on '+worldText(globeKey()),'Fins and parachute do nothing here, so it will crash']);if(set.some(p=>engineSpec[p.userData.id]&&engineSpec[p.userData.id].fuel!='solid'))W.push(['Mixed with a liquid engine','Only the solid motors burn']);
 if(!n('instrument nose'))W.push(['No instrument nose','There is no parachute'+(n('parachute')?' in the nose':', so it will crash')]);if(!n('fins'))W.push(['No fins','It tumbles instead of flying straight']);
 if(set.some(p=>engineSpec[p.userData.id]&&leanOf(p.userData.tilt)))W.push(['The motor lies on its side','It pushes sideways']);if(st.accel<E.g*1.05)W.push(['Too heavy for this motor','It may never leave the ground']);
 if(st.chutes&&st.mass/st.chutes>2.2)W.push(['Too heavy for its parachute','It lands too hard']);if(!paid)W.push(['No solid propellant','It needs '+need(cost)]);
 const named=nameRow(add,set,'Sounding');
 add('Unguided · instruments, parachute and camera are in the nose');add('Expected height · about '+kmText(Math.round(soundingPeak(st)/10)*10));
 add('Best so far · '+(S.soundingBest?kmText(S.soundingBest):'none'));if(!SB)add('Propellant · '+need(cost));
 warnRows(add,W);
 if(bad)add(bad);else launchButton(add,'Launch',W,()=>{startFlight(set,()=>{if(paid)pay(cost)},{...nameFor('Sounding',named()),kind:'probe',unguided:true,lit:false,maxAlt:0,fuel:paid?st.tank:0,propellant:'solid'});notify('Press Space to ignite the motor')});
 packRow(add,set);
 add('Close',closeSmelt)
}
function igniteMotor(){const f=fly;if(!f||!f.unguided||f.lit)return;if(f.phase!='Pad'){notify(f.fuel>0?'The motor is already burning':'The motor is spent. Go to the rocket to load a new charge');return}f.lit=true;notify('Ignition sequence started')}
function abortOnPad(){
 if(!fly||fly.phase!='Pad')return;
 const f=fly;leaveFlight();S.spaceTime=spaceClock=f.t;removeVehicle(f);plantVehicle(f,bodyState(f.body,f.t));refund(f);save();say('Launch aborted on the pad')
}
// Flight assists: a simple closed-loop guidance used by auto orbit and auto land.
function nearBody(f){return bodyState(bodyNameAt(f.p,f.t),f.t)}
function orbitInfo(f){
 const b=nearBody(f),r=f.p.clone().sub(b.p),v=f.v.clone().sub(b.v);
 const h=r.clone().cross(v).length(),en=v.lengthSq()/2-b.mu/r.length();
 const e=Math.sqrt(Math.max(0,1+2*en*h*h/(b.mu*b.mu)));
 return {pe:h*h/(b.mu*(1+e))-b.r,ap:en<0?-b.mu/(2*en)*(1+e)-b.r:Infinity}
}
function setAuto(mode){
 if(fly&&fly.unguided&&mode=='orbit'){igniteMotor();return}
 if(!canControl())return;const f=fly;
 if(f.auto==mode){f.auto=null;f.throttle=0;notify('Assist off');return}
 if(mode=='burn'){if(!f.node||burnSize(f)<.05){notify('Plan a burn first');return}if(f.push||!f.engines||f.fuel<=0||f.power<=0){notify('The burn needs a working engine, fuel and power');return}f.auto='burn';f.hold=null;notify('The ship turns and burns by itself. Time warp still works until then');return}
 if(f.push||f.plane&&(f.lean||f.tailless)){notify(f.push?'The assist needs engines that point straight back':'The assist needs matching wings and a tail');return}if(!f.capacity){notify('The assist needs a battery');return}
 const b=nearBody(f),g=b.mu/(b.r*b.r);
 if(mode=='land'&&b.gas){notify('There is nothing to land on. '+b.name+' is cloud all the way down');return}
 if(mode=='land'&&grounded(f)){notify('Already on the ground');return}
 if(mode=='land'&&f.accel<g*1.15&&f.chutes&&airy(b)){if(f.chute!='armed'&&f.chute!='open')useChute();else notify('No engine left. The parachute will do the landing');return}
 if(f.plane&&mode=='land'&&b.name=='Earth'){const h=f.p.distanceTo(b.p)-b.r;if(h>AIR_TOP-20){notify('Come down first: press 3, burn until Low says ground, then press O inside the air');return}f.auto='land';f.warp=0;f.hold=null;f.climbed=f.touched=false;notify('Landing assist on. It glides down and brakes to a stop');return}
 if(f.accel<g*1.15){notify('Thrust is too weak for this assist. Add an engine or remove parts');return}
 if(f.fuel<=0||f.power<=0){notify('Out of fuel or power');return}
 f.auto=mode;f.warp=0;f.hold=null;
 const soft=airy(b)&&bellyShip(f),need=soft?fuelFor(f,LAND_DV+(orbitInfo(f).pe>120?90:0)):fuelFor(f,f.v.clone().sub(b.v).length()*1.35)+6*(f.burnRate||1);
 if(mode=='land'&&f.fuel<need){notify('Warning: fuel may run out before touchdown');return}
 notify(mode=='orbit'?'Auto orbit engaged. Any flight control takes over':soft?'Auto land engaged. The ship falls belly first and lights its engines low over the ground':'Auto land engaged. Any flight control takes over')
}
// Lands with as little fuel as possible: lets the air brake, and lights the engines at the last moment.
// A Starship falls with its belly first and swings upright for the landing burn. Other stages fall with their engines first.
const pointCraft=(f,q,rate)=>{const a=f.q.angleTo(q);if(a>1e-4)f.q.slerp(q,Math.min(1,rate/a)).normalize()};
// Falls ahead in thought and tries the burn from there. True when waiting any longer is too late.
// How much harder the air brakes a craft that falls the right way: grid fins, a wide belly, or a stage that flies itself home with its flat end first.
const fallDrag=f=>hasGrid(f)?10:bellyShip(f)?8:f.recover?5:1;
function mustBurn(f,b,g,h,vr,vt,belly){
 const R=b.r+h,K0=.006/Math.sqrt(f.mass),wide=fallDrag(f),A=f.accel*(belly?.78:.75);let K=K0*wide;const rho=y=>airDensity(b,y+Math.max(0,(f.high0||0))),air=(y,x,z,d)=>1/(1+K*rho(y)*Math.hypot(x,z)*d),flip=belly?1.4:.3;
 const stops=(y,x,z)=>{K=belly?K0:K0*wide;for(let t=0;t<flip;t+=.1){x-=(g-z*z/R)*.1;const q=air(y,x,z,.1);x*=q;z*=q;y+=x*.1}for(let n=0;n<600;n++){if(x>-2)return y>8;const v=Math.hypot(x,z);x+=(-x/v*A-g+z*z/R)*.1;z-=z/v*A*.1;const q=air(y,x,z,.1);x*=q;z*=q;y+=x*.1;if(y<8)return x>-6}return false};
 for(let t=0,y=h,x=vr,z=vt;t<240&&y>0;){const d=y>900?1:.25;x-=(g-z*z/R)*d;const q=air(y,x,z,d);x*=q;z*=q;y+=x*d;t+=d;const ok=x>0||y>0&&stops(y,x,z);K=K0*wide;if(ok)return false}
 return true
}
// The highest ground under the craft and a little way ahead of it.
function groundAhead(b,up,side,dist){let m=groundHeight(b,up);const v=side.length();if(v>6)for(const t of [.5,1.2,2.2,3.5]){const l=Math.min(v*t,900),q=up.clone().addScaledVector(side,l/v/dist).normalize();m=Math.max(m,groundHeight(b,q)-l*.02)}return m}
function glideLand(f,b,step){
 const r=f.p.clone().sub(b.p),dist=r.length(),up=r.multiplyScalar(1/dist),rel=f.v.clone().sub(b.v),v=rel.length(),vr=rel.dot(up),side=rel.clone().addScaledVector(up,-vr),g=b.mu/(dist*dist),high=dist-b.r,h=high<1500?Math.max(0,high-groundAhead(b,up,side,dist)+lowest(f,up)):high,nose=new V(0,0,-1).applyQuaternion(f.q),belly=bellyShip(f);
 const aim=(want,rate=1.6)=>{pointCraft(f,new T.Quaternion().setFromUnitVectors(nose,want).multiply(f.q),step*rate);return new V(0,0,-1).applyQuaternion(f.q).dot(want)},burn=x=>f.throttle=f.engineThrottle=Math.max(0,Math.min(1,x));
 f.spin=[0,0,0];if(grounded(f)){burn(1);return}
 const back=v>1?rel.clone().multiplyScalar(-1/v):up.clone();
 // From an orbit it first slows down until it falls into the air.
 if(high>AIR_TOP&&orbitInfo(f).pe>120){f.belly=false;f.landing=false;const c=aim(back);burn(c>.995?1:0);return}
 const spare=Math.max(.5,f.accel*.9-g);f.high0=high-h;if(!f.landing&&vr<0&&high<AIR_TOP+(belly?300:1500)&&(!belly||h<350||v<250)&&!(f.tryAt>f.t)){f.tryAt=f.t+.2;f.landing=mustBurn(f,b,g,h,vr,side.length(),belly)}if(f.landing&&h>250&&vr>-3)f.landing=false;
 if(!f.landing){
  burn(0);if(!belly){f.belly=false;aim(high>AIR_TOP+200&&vr>0?up:back);return}
  // Belly to the wind, nose as close to the sky as that allows.
  const d=back.clone().multiplyScalar(-1);let n=up.clone().addScaledVector(d,-up.dot(d));if(n.lengthSq()<.02)n=nose.clone().addScaledVector(d,-nose.dot(d));if(n.lengthSq()<.02)n=new V(1,0,0).addScaledVector(d,-d.x);n.normalize();
  const o=f.set.find(o=>TILED.includes(o.userData.id)),k=bellyOf(o).applyQuaternion(shipToFlight).normalize(),basis=(n,k)=>new T.Matrix4().makeBasis(n,k,n.clone().cross(k));
  const q=new T.Quaternion().setFromRotationMatrix(basis(n,d).multiply(basis(new V(0,0,-1),k).transpose()));pointCraft(f,q,step*1.2);f.belly=true;return
 }
 f.belly=false;
 // Fast: straight against the motion, with just the thrust that stops it above the ground.
 if(v>38&&h>14){const path=Math.max(2,h-10)*v/Math.max(-vr,v*.12),drag=airDensity(b,high)*.006/Math.sqrt(f.mass)*(belly?1:fallDrag(f))*v*v,need=Math.max(0,v*v/(2*path)+g*Math.min(1,-vr/v+.15)-drag*.6),c=aim(back.clone().addScaledVector(up,.12+.3*(1-Math.min(1,-vr/v))).normalize(),2.4);burn(need/f.accel*1.08*Math.max(0,Math.min(1,(c-.7)/.25)));return}
 const brake=spare*.6,vt=side.length(),slow=Math.max(3,Math.sqrt(Math.max(1,f.accel*f.accel*.8-g*g))),vd=-Math.min(Math.sqrt(2*brake*Math.max(0,h-3))+1.6,vt>5?Math.max(0,h-3)/(vt/slow+.6)+.5:1e9);
 const av=Math.max(g*.35,Math.min(f.accel,(vd-vr)*2.5+g+(h>3?brake*Math.min(1,vr/vd):0))),room=Math.sqrt(Math.max(0,f.accel*f.accel-av*av)),ah=side.multiplyScalar(-1.1).clampLength(0,Math.min(room,vt>12?1e9:av*.6)),need=up.clone().multiplyScalar(av).add(ah),mag=need.length(),c=aim(need.normalize(),2.2);
 burn(mag/f.accel*Math.max(0,Math.min(1,(c-.8)/.2)))
}
function autopilot(f,b,step){
 if(f.auto=='burn')return burnPilot(f,step);
 if(f.plane&&planePilot(f,b,step))return;
 if(f.auto=='land'&&airy(b)&&(f.recover||bellyShip(f)))return glideLand(f,b,step);
 const r=f.p.clone().sub(b.p),dist=r.length(),up=r.clone().normalize(),rel=f.v.clone().sub(b.v),earth=airy(b);
 const vr=rel.dot(up),side=rel.clone().addScaledVector(up,-vr),vt=side.length(),g=b.mu/(dist*dist),alt=f.auto=='land'?Math.max(0,f.agl??0):dist-b.r;
 let dir=side.clone();
 if(vt<3){dir=new V(0,0,1).cross(up);if(dir.lengthSq()<.01)dir=new V(1,0,0).cross(up)}
 dir.normalize();
 let vd,wantSide;const thick=airy(b),target=thick?AIR_TOP+170:b.name=='Moon'?220:300,vc=Math.sqrt(b.mu/dist);
 if(f.auto=='orbit'){
  vd=Math.max(-20,Math.min(thick?62:30,(target-alt)*.14));
  let climb=thick?smooth(90,560,alt):smooth(15,110,alt);if(f.plane)climb=Math.max(climb,Math.min(1,vt/vc+.3));
  wantSide=dir.clone().multiplyScalar(vc*climb);
  if(f.plane&&earth)vd=Math.min(vd,vr+4);
  // Done only when the lowest point of the whole orbit is well above the air.
  if(Math.abs(alt-target)<12&&Math.abs(vr)<1.2&&Math.abs(vt-vc)<.8&&(!thick||orbitInfo(f).pe>AIR_TOP+80)){
   f.auto=null;f.throttle=f.engineThrottle=0;f.spin=[0,0,0];
   notify('Orbit reached. Press ] to warp through one full lap, or B to go back to your base');return
  }
 }else{
  const brake=Math.max(.8,(f.accel-g)*.3);
  vd=-Math.min(48,Math.sqrt(2*brake*Math.max(0,alt-2))+1.4,alt*.45+1.4);
  if(vt>12)vd=Math.max(vd,-Math.max(2,(alt-10)*.05));
  if(vt>6&&alt<15)vd=Math.max(vd,(12-alt)*.6);
  wantSide=new V()
 }
 // Vertical control comes first; sideways correction uses the thrust left over.
 let av=(vd-vr)*(f.auto=='land'?2.5:1.4)+g-vt*vt/dist;av=Math.max(-f.accel,Math.min(f.accel,av));
 const room=Math.sqrt(Math.max(0,f.accel*f.accel-av*av));
 const ah=wantSide.sub(side).multiplyScalar(.9).clampLength(0,room);
 const need=up.clone().multiplyScalar(av).add(ah),mag=need.length();
 if(grounded(f)){f.throttle=1;return}
 if(mag<.05){f.throttle=0;return}
 const want=need.normalize(),nose=new V(0,0,-1).applyQuaternion(f.q),angle=nose.angleTo(want);
 if(f.plane&&Math.abs(want.dot(up))<.95)turnPlane(f,want,up,step*1.6);
 else if(angle>1e-4)f.q.premultiply(new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(nose,want),Math.min(1,step*1.6/angle))).normalize();
 f.spin=[0,0,0];
 const aligned=Math.max(0,Math.min(1,(new V(0,0,-1).applyQuaternion(f.q).dot(want)-.85)/.15));
 f.throttle=f.engineThrottle=Math.min(1,mag/f.accel)*aligned
}
function cancelAuto(){if(fly)fly.recover=false;if(fly&&fly.auto){fly.auto=null;fly.throttle=fly.engineThrottle=0;notify('Manual control')}}
function toggleSAS(){if(!canControl())return;fly.sas=fly.sas===false;if(!fly.sas)fly.hold=null;notify('Stability assist '+(fly.sas?'on':'off'))}
function nextCamera(){if(!fly)return;const f=fly;if(f.views.length<2){aimView(f);notify(viewOf(f).name+' is the only view'+(f.kind=='debris'?'':'. Mount more cameras to add views'));return}f.camIndex=((f.camIndex||0)+1)%f.views.length;aimView(f);notify(viewOf(f).name)}
function useChute(){
 if(!canControl())return;const f=fly;
 if(!f.chutes){notify('No parachute on this craft');return}
 if(!airy(nearBody(f))){notify('There is no air here for a parachute');return}
 if(grounded(f)){notify('Already on the ground');return}
 if(f.chute=='open'){f.chute='used';notify('Parachute cut away');return}
 if(f.chute=='used'){notify('The parachute has already been used');return}
 f.chute=f.chute=='armed'?null:'armed';notify(f.chute?'Parachute armed. It opens by itself once the craft is slow enough':'Parachute disarmed')
}
let revertArmed=0;
function revertLaunch(){
 let snap;try{snap=localStorage[KEY+'_revert']}catch(e){}
 if(!snap){say('No launch to return to');notify('No launch to return to');return}
 if(performance.now()-revertArmed>3000){revertArmed=performance.now();say('Press revert again to return to the pad');notify('Press revert again to return to the pad');return}
 noSave=true;try{localStorage[KEY]=snap;sessionStorage.le_resume=(SB?'sand':'camp')+':'+Solo.id}catch(e){}location.reload()
}
const flightBar=document.createElement('div');flightBar.id='flightBar';document.body.appendChild(flightBar);
const stick=document.createElement('div');stick.id='stick';document.body.appendChild(stick);
// The key is part of the label, but hidden on a touch screen.
function setLabel(b,t){if(b._t===t)return;b._t=t;const m=/^(.*?)( \([^)]+\))$/.exec(t);b.textContent=m?m[1]:t;if(m){const k=document.createElement('span');k.className='key';k.textContent=m[2];b.append(k)}}
function barButton(parent,label,fn,hold){
 const b=document.createElement('button');setLabel(b,label);if(/^(Stage \(|Throttle|Cut)/.test(label))b.classList.add('keysOnly');if(/^(Warp|Map)/.test(label))b.classList.add('soon');parent.appendChild(b);
 if(hold){
  const off=()=>keys[hold]=0;
  b.onpointerdown=e=>{e.preventDefault();if(!canControl())return;cancelAuto();if(fly)fly.warp=0;keys[hold]=1};
  b.onpointerup=b.onpointerleave=b.onpointercancel=off
 }else b.onclick=()=>{if(fly)fn();b.blur()};
 return b
}
const groundBtn=barButton(flightBar,'Back to ground (B)',backToGround);groundBtn.id='groundBtn';
const exitBtn=barButton(flightBar,'Exit seat (Enter)',exitSeat),gripBtn=barButton(flightBar,'Grab the ladder (G)',()=>grabLadder()),workBtn=barButton(flightBar,'Work on the ship (R)',()=>{if(fly?.grip)letGo();openWork()}),roomBtn=barButton(flightBar,'Enter the station',()=>enterStation());roomBtn.className='on';
const ctl=[];const C1=(...a)=>{const b=barButton(flightBar,...a);ctl.push(b);return b};
const autoOrbitBtn=C1('Auto orbit (L)',()=>setAuto('orbit'));
const autoLandBtn=C1('Auto land (O)',()=>setAuto('land'));
const chuteBtn=C1('Parachute (P)',useChute),gearBtn=C1('Gear (H)',toggleGear);
C1('Stage (Space)',stageNext);C1('Stages',flightStages);
const sasBtn=C1('SAS (T)',toggleSAS);
const camBtn=barButton(flightBar,'Camera (V)',nextCamera);
C1('Throttle −',null,'KeyC');C1('Throttle +',null,'ShiftLeft');
C1('Cut',()=>{cancelAuto();fly.throttle=fly.engineThrottle=0;fly.warp=0});
barButton(flightBar,'Warp −',()=>warpStep(-1));barButton(flightBar,'Warp +',()=>warpStep(1));
barButton(flightBar,'Map (M)',()=>toggleMap());C1('Target (N)',cycleTarget);
C1('Survey (Y)',collectScience);C1('Send (U)',transmitScience);
C1('Dock (G)',()=>{if(!(Net.on&&mpDock()))dockStation()});C1('Transfer (R)',openTransfer);
barButton(flightBar,'Pause (Esc)',()=>pauseGame());
const sasPanel=document.createElement('div');sasPanel.id='sasPanel';sasPanel.className='p';document.body.appendChild(sasPanel);
const sasHead=document.createElement('b');sasHead.textContent='SAS';sasPanel.appendChild(sasHead);
const holdBtns=HOLDS.map(([id,label,key])=>{const b=barButton(sasPanel,'',()=>setHold(id));b.innerHTML='<i>'+key+'</i>'+label;return b});
const sasInfo=document.createElement('small');sasPanel.appendChild(sasInfo);
function sasReadout(f){
 sasPanel.style.visibility=f.kind=='debris'||f.kind=='eva'||f.unguided?'hidden':'';const on=f.sas!==false&&!f.auto;
 HOLDS.forEach(([id],i)=>{holdBtns[i].className=on&&(f.hold||'')==id?'on':'';if(id=='node')holdBtns[i].style.display=f.node?'':'none'});
 const d=on&&f.hold&&f.phase=='Flight'&&f.chute!='open'?holdDirection(f,f.hold):null,a=d?new V(0,0,-1).applyQuaternion(f.q).angleTo(d)*180/Math.PI:0;
 const s=f.auto?'Autopilot is steering':f.sas===false?'Off (T)':!f.hold?'Steady':f.phase!='Flight'?'Starts after liftoff':f.chute=='open'?'Parachute is steering':f.power<=0?'No power':!d?(f.hold=='match'?'Speed matched':'Too slow to aim'):a<1.5?'Aligned':'Turning · '+Math.round(a)+'°';
 if(sasInfo.textContent!==s)sasInfo.textContent=s
}
for(const [label,key] of [['Roll ↺','KeyQ'],['Nose ▲','NoseUp'],['Roll ↻','KeyE'],['Yaw ◀','KeyA'],['Nose ▼','NoseDown'],['Yaw ▶','KeyD']])barButton(stick,label,null,key);

const stageDry=f=>f.fuel<=(f.reserve||0)+1e-6;
// Pushes with every burning booster, and returns that push for this step.
function burnSolids(f,go,step){
 const out=new V();f.solidOn=false;if(!f.solids?.length)return out;if(go)for(const o of solidsDue(f.set))if(!o.userData.lit&&grainOf(o)>0){o.userData.lit=true;f.solidTold=null}
 for(const o of f.solids){const s=SOLIDS[o.userData.id],g=grainOf(o);if(!o.userData.lit||g<=0)continue;o.userData.grain=Math.max(0,g-step/s.time);if(o.userData.grain<1e-6)o.userData.grain=0;f.solidOn=true;out.add(pushOf(o).multiplyScalar(s.thrust*Math.min(1,g*14+.15)))}
 return out.multiplyScalar(1/(f.mass+(f.extra||0))).applyQuaternion(f.q)
}
// Burnt-out boosters drop when nothing else on their piece still works.
function solidsSpent(f){
 if(f.solidOn||!f.solids?.length||f.solidTold===f.set||!f.solids.some(o=>o.userData.lit&&grainOf(o)<=0))return false;
 const c=splitStage(f.set);if(!c||c.bad||!c.cuts.length)return false;const L=solidsOf(c.detached);return L.length>0&&L.every(o=>grainOf(o)<=0)&&(!c.detached.some(o=>engineSpec[o.userData.id]?.fuel==(f.propellant||'fuel'))||stageDry(f))
}
function flyStep(dt){
 if(fly.dock&&!fly.dock.lead)return dockStep(fly,dt);
 if(fly.kind=='eva')return evaStep(fly,dt);
 const f=fly,lost=!!ctrlLoss(f),own=f.kind!='debris'&&!f.unguided,key=k=>own&&!lost&&keys[k]?1:0;const deaf=lost&&!!f.has.brain&&f.has.lever&&!f.fainted&&!!noSignal(f);if(lost&&!deaf)f.auto=f.hold=null;if(f.remote&&f.deaf!==deaf){if(f.deaf!==undefined&&f.kind!='debris')notify(deaf?noSignal(f):'Signal is back');f.deaf=deaf}
 if(f.warp>1&&f.phase=='Flight'){const b=nearBody(f);if(airDensity(b,f.p.distanceTo(b.p)-b.r)>.0005)f.warp=1}
 if(f.trip&&!f.node)tripStep(f);if(f.node)nodeWarp(f,dt);if(f.stopAt)stopWarp(f,dt);
 let duration=dt*warps[f.warp],long=.05;if(f.phase=='Flight'&&f.warp>3&&f.engineThrottle<.01&&!f.auto){const b=nearBody(f),h=f.p.distanceTo(b.p)-b.r;if(h>(airy(b)?AIR_TOP+20:400)){long=coastStep(f,b,h);if(f.warp>8)duration=Math.min(duration,Math.max(dt*256,long*60))}}
 const steps=Math.max(1,Math.ceil(duration/long)),step=duration/steps;
 f.throttle=own?Math.max(0,Math.min(1,f.throttle+(key('ShiftLeft')-(own&&!lost&&lowKey()?1:0))*duration*.8)):0;
 if(f.unguided){if(f.phase=='Pad'&&keys.ShiftLeft&&!f.lit)igniteMotor();f.throttle=f.lit&&f.fuel>0?1:0}
 for(let j=0;j<steps&&fly===f;j++){
  const name=f.phase=='Flight'?bodyNameAt(f.p,f.t):f.body,b=bodyState(name,f.t),r=f.p.clone().sub(b.p),dist=r.length(),up=r.clone().multiplyScalar(1/dist),rel=f.v.clone().sub(b.v),grav=gravityAt(f.p,f.t),still=grounded(f);
  weigh(f);f.qWas=still?null:f.q.clone();if(f.auto)autopilot(f,b,step);
  if(still)f.startup=Math.max(0,Math.min(3,(f.startup||0)+(f.throttle>0?step:-step*.5)));
  const demand=still&&f.startup<3?0:f.throttle,change=demand-f.engineThrottle;
  f.engineThrottle+=Math.sign(change)*Math.min(Math.abs(change),step*(f.auto?4:still?.5:1.5));
  // The lower tanks are dry. The autopilot drops them and goes on, otherwise it is up to the pilot.
  if(own&&(f.reserve?stageDry(f):!f.engines&&f.fuel>0&&hasPlan(f.set)&&!!splitStage(f.set))&&f.throttle>0&&f.stageAt!==f.set){f.stageAt=f.set;if(!still&&(f.auto||opts.autostage)&&!lost){const {auto,hold,node,trip,throttle}=f,was=f.set;separateStage();if(f.set!==was||!f.stageAt){Object.assign(f,{auto,hold,node,trip,throttle});continue}}else notify(still?'There is no fuel for the lower stage. Load more, the rest belongs to the upper stage':'The lower stage is empty. Press Space to drop it and light the next one')}
  if(own&&!still&&solidsSpent(f)){f.solidTold=f.set;if((f.auto||opts.autostage)&&!lost){const {auto,hold,node,trip,throttle,engineThrottle}=f,was=f.set;separateStage();if(f.set!==was){Object.assign(f,{auto,hold,node,trip,throttle,engineThrottle});continue}}else notify('The boosters are burnt out. Press Space to drop them')}
  if(!f.unguided&&f.capacity>0&&f.power<=0||stageDry(f)||!f.engines)f.engineThrottle=0;else if(f.unguided)f.engineThrottle=demand;
  let actual=f.engineThrottle;const rcs=new V(),torque=new V();f.steering=f.holding=false;
  if(!still){
   const spin=vec(f.spin);
   torque.set(own&&!lost?noseKey():0,key('KeyA')-key('KeyD'),key('KeyQ')-key('KeyE'));f.steering=torque.lengthSq()>0;
   if(f.power>0)spin.addScaledVector(torque,step*.65).clampLength(0,.8);
   if(f.twist&&f.fuel>0)spin.addScaledVector(f.twist,f.engineThrottle*step).clampLength(0,4);
   if(f.plane&&(f.lean||f.tailless)&&!f.rolling){const q=airDensity(b,dist-b.r)*Math.min(1,rel.lengthSq()/9000)*step;spin.z+=f.lean*q*1.4;if(f.tailless){spin.y+=Math.sin(f.t*1.7)*q*2.2;spin.x+=Math.sin(f.t*1.1+1)*q*1.2}}
   if(own&&(!lost||deaf)&&f.sas!==false&&f.power>0&&!f.steering)spin.multiplyScalar(Math.exp(-step*3));
   // Direction hold. Steering keys take over while pressed, then the hold resumes.
   if(own&&f.hold&&f.sas!==false&&f.power>0&&!f.auto&&!f.steering&&f.chute!='open'){
    const want=holdDirection(f,f.hold);
    if(want){
     f.holding=true;const nose=new V(0,0,-1).applyQuaternion(f.q),angle=nose.angleTo(want);spin.multiplyScalar(Math.exp(-step*6));if(spin.lengthSq()<1e-5)spin.set(0,0,0);
     f.holdRate=Math.min(.9,angle*2.2+.02,(f.holdRate||0)+step*.9);
     // Planes keep their belly toward the ground while they turn.
     if(f.plane&&Math.abs(want.dot(up))<.95)turnPlane(f,want,up,step*Math.max(f.holdRate,.35));
     else if(angle>1e-4)f.q.premultiply(new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(nose,want),Math.min(1,step*f.holdRate/angle))).normalize()
    }
   }else f.holdRate=0;
   if(spin.lengthSq()>1e-10)f.q.multiply(new T.Quaternion().setFromAxisAngle(spin.clone().normalize(),spin.length()*step)).normalize();
   f.spin=spin.toArray();
   if(f.power>0&&f.fuel>0){
    rcs.set(key('ArrowRight')-key('ArrowLeft'),key('ArrowUp')-key('ArrowDown'),key('PageDown')-key('PageUp'));
    if(rcs.lengthSq()>0)rcs.normalize().applyQuaternion(f.q).multiplyScalar(1.5)
   }
  }
  const thin=airDensity(b,dist-b.r)<.03;jetsBreathe(f,!thin);const air_=(f.airShare||f.jetPush)&&!thin;
  const thrust=(f.push||STRAIGHT).clone().applyQuaternion(f.q).multiplyScalar(f.accel*actual),solid=burnSolids(f,own&&f.throttle>0&&(!still||f.startup>=3),step);if(own&&!still)cabinAir(f,b,step);
 f.breathing=!!air_&&actual>.02;
  const main=actual*f.burnRate*(air_?1-.8*f.airShare:1)*step,scale=main>0?Math.min(1,Math.max(0,f.fuel-(f.reserve||0))/main):1,side=rcs.lengthSq()>0?.05*step:0,left=f.fuel-main*scale,sideScale=side?Math.min(1,left/side):1;
  f.fuel=drained(left-side*sideScale);thrust.multiplyScalar(scale).add(solid);rcs.multiplyScalar(sideScale);
  if(own)f.power=Math.max(0,Math.min(f.capacity,f.power+step*(f.solar*.8-(still?0:.05)-(f.steering||rcs.lengthSq()>0?.1:0))));
  f.t+=step;
  if(still){
   if(f.plane&&name!='Earth'&&f.throttle>0){
    // No air to climb on: tip the nose up before liftoff.
    const nose=planeNose(f),a=nose.angleTo(up);if(a>.01)f.q.premultiply(new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(nose,up),Math.min(1,step*.7/a))).normalize();
    f.rel=up.clone().multiplyScalar(b.r+groundHeight(b,up)-lowest(f,up))
   }
   if(f.plane&&name=='Earth'&&actual>.05){f.phase='Flight';f.rel=null;f.floating=false;f.rolling=true}
   else if(thrust.dot(up)+grav.dot(up)<=0){restAt(f,bodyState(name,f.t),f.t);f.agl=0;continue}
   f.phase='Flight';f.rel=null;f.floating=false;f.lifting=!f.plane;if(f.plane&&name!='Earth')f.v.addScaledVector(up,.4);if(f.unguided){const a=Math.random()*6.28,x=new V(Math.cos(a),.2,Math.sin(a)).cross(up).normalize();f.v.addScaledVector(x,.7)}if(f.chute=='used')f.chute=null
  }
  if(f.node)nodeStep(f,thrust.clone().add(rcs),step);
  if(dist-b.r>(airy(b)?AIR_TOP:200)){f.v.addScaledVector(thrust,step).addScaledVector(rcs,step);glide(f,f.t-step,step)}else{f.v.addScaledVector(grav,step).addScaledVector(thrust,step).addScaledVector(rcs,step);f.p.addScaledVector(f.v,step)}
  const b2=bodyState(name,f.t);
  if(aero(f,b2,f.p.distanceTo(b2.p),step))break
  if(f.p.distanceTo(b2.p)-b2.r<PEAKS||f.auto=='land'){if(contact(f,b2)){if(fly!==f)break;continue}}else f.agl=f.p.distanceTo(b2.p)-b2.r;
  // Recognize a completed orbit from the actual trajectory, with no guidance.
  if(name=='Earth'&&own){
   const h=r.clone().cross(rel).length(),energy=rel.lengthSq()/2-E.mu/dist;
   const ecc=Math.sqrt(Math.max(0,1+2*energy*h*h/(E.mu*E.mu)));
   const peri=h*h/(E.mu*(1+ecc)),apo=energy<0?-E.mu/(2*energy)*(1+ecc):Infinity;
   if(peri>E.r+350&&apo<E.r+100000){
    f.orbitTime=(f.orbitTime||0)+step;
    const period=2*Math.PI*Math.sqrt(Math.pow((peri+apo)/2,3)/E.mu),k=f.remote?'orbit':'crewOrbit';
    if(f.orbitTime>=period){S.completedFlights||={};if(!S.completedFlights[k])notify('Full orbit recorded');S.completedFlights[k]=true}
   }else f.orbitTime=0
  }else f.orbitTime=0;
  if(S.station?.length){
   const st=stationState(f.t),local=f.p.clone().sub(st.p).applyAxisAngle(new V(0,0,1),-st.a);
   if(S.station.some((id,i)=>id=='solar array'?Math.abs(local.x-i*45)<2&&Math.abs(local.y)<2&&Math.abs(local.z)<35:Math.abs(local.x-i*45)<19&&local.y*local.y+local.z*local.z<144)&&hitStation(f,b2,st,local))break
  }
 }
}
const camQ=new T.Quaternion();
// In a vehicle the mouse stays free: hold either button to look around, scroll to zoom.
const riding=()=>!!(fly||air||wreckCam),zoom={out:1,near:1,o:1,n:1},pointer=new T.Vector2();let wasRiding=false;
const outside=()=>fly?!!viewOf(fly).scope:wreckCam?true:!!(air&&opts.third);
function zoomView(k){if(outside())zoom.out=Math.max(.35,Math.min(8,zoom.out*k));else zoom.near=Math.max(1,Math.min(6,zoom.near/k))}
function rideMouse(dt){
 const r=riding(),e=1-Math.exp(-dt*10);
 if(!r||uiModalOpen())endHold();if(r){if(document.pointerLockElement&&!holdLook){wantUnlock=performance.now();document.exitPointerLock()}if(mouseFree)setMouseFree(false)}
 else if(wasRiding){drag=null;zoom.near=zoom.n=1;pointer.set(0,0);if(!COARSE&&!uiModalOpen()&&!paused&&document.hasFocus())lockMouse()}
 wasRiding=r;zoom.o+=(zoom.out-zoom.o)*e;zoom.n+=((r&&!outside()?zoom.near:1)-zoom.n)*e;
 const fov=opts.fov/zoom.n;if(Math.abs(cam.fov-fov)>.02){cam.fov=fov;cam.updateProjectionMatrix()}
}
// Holding a mouse button in a vehicle keeps the pointer where it is, and it is still there when the button is let go.
let holdLook=0,holdMoved=0,holdPart=null,pressing=0;const holdPointer=()=>{if(!opts.hold){document.body.classList.add('turning');return}try{const p=el.requestPointerLock();p&&p.catch(()=>{})}catch(_){}};
function endHold(){if(!holdLook)return;holdLook=0;drag=null;document.body.classList.remove('turning');if(document.pointerLockElement){wantUnlock=performance.now();document.exitPointerLock()}}
function lockMouse(){if(!riding())try{const p=el.requestPointerLock();p&&p.catch(()=>{})}catch(e){}}
// ---- A small panel about one part of the craft you fly, opened with a right click or a long press.
const partRay=new T.Raycaster();
function partAt(){
 if(!fly?.model)return null;partRay.setFromCamera(pointer,cam);const h=partRay.intersectObjects(fly.set,true).find(h=>h.object.isMesh&&h.object.material?.opacity!==0&&h.object.name!='flame');if(!h)return null;
 for(let o=h.object;o;o=o.parent)if(fly.set.includes(o))return o;return null
}
// All tanks share one supply. Stages that drop first are emptied first, so that is how the fuel is shown.
function tankLevels(f){
 const out=new Map(),prop=f.propellant||'fuel',tanks=set=>set.filter(o=>tankSpec[o.userData.id]&&(tankSpec[o.userData.id].fuel==prop)),cap=set=>tanks(set).reduce((a,o)=>a+tankSpec[o.userData.id].cap,0);
 const fill=(set,left,at,n)=>{
  const c=n<12?splitStage(set,at):null;if(c&&!c.bad&&c.kept.length<set.length){const keep=Math.min(left,cap(c.kept));fill(c.kept,keep,c.to,n+1);set=set.filter(o=>!c.kept.includes(o));left-=keep}else if(c&&!c.bad&&!c.cuts.length)return fill(set,left,c.to,n+1);
  const all=cap(set);for(const o of tanks(set))out.set(o,all?Math.min(1,Math.max(0,left/all))*tankSpec[o.userData.id].cap:0)
 };fill(f.set,Math.min(f.fuel||0,cap(f.set)),1,0);return out
}
function partFacts(f,o){
 const u=o.userData,t=tankSpec[u.id],e=engineSpec[u.id],prop=f.propellant||'fuel',L=[],word=k=>({fuel:'Fuel',methalox:'Methalox',hydrolox:'Hydrolox',hydrogen:'Hydrogen',xenon:'Xenon',solid:'Solid fuel'})[k]||k;let load=0,bar=null;
 if(t){load=tankLevels(f).get(o)??0;bar=load/t.cap;if(t.fuel!=prop)L.push([word(t.fuel),'Not used by these engines']);else{L.push([word(t.fuel),load.toFixed(1)+' / '+t.cap+' ('+Math.round(bar*100)+'%)']);const all=f.set.filter(p=>tankSpec[p.userData.id]?.fuel==prop).length;if(all>1)L.push(['All '+all+' tanks',f.fuel.toFixed(1)+' / '+f.tank]);
  if(f.engineThrottle>.02&&f.fuel>0&&f.burnRate>0)L.push(['Whole craft lasts',clock(f.fuel/(f.burnRate*f.engineThrottle*(f.breathing?1-.8*f.airShare:1)))])}}
 if(e){const on=f.engineThrottle>.02&&f.fuel>0&&!u.idle&&!(f.choked&&u.id=='jet engine');L.push(['Engine',on?'Burning at '+Math.round(f.engineThrottle*100)+'%':u.idle?'Waits for its stage':f.choked&&u.id=='jet engine'?'No air':f.fuel>0?'Off':'No fuel'],['Full thrust',String(e.thrust)],['Fuel use',e.rate+' /s']);if(u.st>0)L.push(['Stage',String(u.st)])}
 if(isBattery(o)&&f.capacity)L.push(['Charge',(cellPower(o)*f.power/f.capacity).toFixed(0)+' / '+cellPower(o)]);
 if(u.id=='mining drill')L.push(['Drill',f.mining?'Digging':mineWhy(f)||'Starting'],['Best here',f.phase=='Landed'&&f.rel&&!f.floating?LABEL(mineMix(f).best):'—'],['Load',cargoText(f.cargo||{})||'empty']);
 if(kin(u.id)=='parachute')L.push(['Parachute',f.chute=='open'?'Open':f.chute=='armed'?'Ready':'Packed']);if(isDecoupler(u.id)&&hasPlan(f.set))L.push(['Stage',String(stageOf(o))]);
 if(LIFT[u.id])L.push(['Lift',LIFT[u.id][0]+' × a delta wing']);
 L.push(['Weight',(partUnits(u.id)/8+load*(f.heft||0)).toFixed(2)+' t']);const hot=Math.min(100,Math.round(u.hot||0));L.push(['Heat',hot+'%'+(hot>70?' · about to burn up':hot>38?' · glowing':'')]);return {L,bar}
}
const partBox=document.createElement('div');partBox.id='partBox';partBox.className='p';partBox.style.display='none';document.body.append(partBox);let partOpen=null;
function closePart(){if(!partOpen)return;clearInterval(partOpen.timer);partOpen=null;partBox.style.display='none'}
function drawPart(){
 const P=partOpen;if(!P)return;if(fly!==P.f||!P.f.set.includes(P.o)||mapOpen)return closePart();const {L,bar}=partFacts(P.f,P.o);
 P.body.innerHTML=(bar==null?'':'<i class="bar"><b style="width:'+(bar*100).toFixed(1)+'%"></b></i>')+L.map(([a,b])=>'<div><span></span><em></em></div>').join('');P.body.querySelectorAll('div').forEach((d,i)=>{d.children[0].textContent=L[i][0];d.children[1].textContent=L[i][1]})
}
function showPart(o,x=(pointer.x+1)/2*innerWidth,y=(1-pointer.y)/2*innerHeight){
 closePart();const id=o.userData.id,head=document.createElement('header'),name=document.createElement('strong'),x_=document.createElement('button'),body=document.createElement('section');name.textContent=id[0].toUpperCase()+id.slice(1);x_.textContent='✕';x_.title='Close';x_.onclick=closePart;head.append(name,x_);partBox.replaceChildren(head,body);
 partOpen={f:fly,o,body,timer:setInterval(drawPart,200)};partBox.style.display='block';drawPart();if(!partOpen)return;const r=partBox.getBoundingClientRect();partBox.style.left=Math.max(6,Math.min(innerWidth-r.width-6,x+16))+'px';partBox.style.top=Math.max(6,Math.min(innerHeight-r.height-6,y-20))+'px'
}
function flightCamera(f,dt){
 const b=nearBody(f),up=f.p.clone().sub(b.p).normalize(),ease=1-Math.exp(-dt*9);
 f.viewX=(f.viewX||0)+(f.lookX-(f.viewX||0))*ease;f.viewY=(f.viewY||0)+(f.lookY-(f.viewY||0))*ease;
 let eye;if(f.kind=='eva')f.model.visible=!viewOf(f).helmet;const view=viewOf(f),mq=f.q.clone().multiply(shipToFlight);
 if(view.scope){
  let ref=new V(0,0,1).addScaledVector(up,-up.z);if(ref.lengthSq()<.01)ref=new V(1,0,0).addScaledVector(up,-up.x);
  camQ.setFromRotationMatrix(new T.Matrix4().lookAt(new V(),ref.normalize(),up)).multiply(new T.Quaternion().setFromEuler(new T.Euler(f.viewY-.16,f.viewX,0,'YXZ')));
  eye=f.p.clone().addScaledVector(new V(0,0,1).applyQuaternion(camQ),Math.max(f.size*.9+1.6,(5+f.size*1.9)*zoom.o));
  const e=eye.clone().sub(b.p),el=e.length();e.multiplyScalar(1/el);if(el-b.r<PEAKS){const low=groundHeight(b,e)+1-(el-b.r);if(low>0)eye.addScaledVector(e,low)}
 }else if(view.helmet){
  camQ.copy(evaFrame(b,f.p).q).multiply(new T.Quaternion().setFromEuler(new T.Euler(f.viewY,f.viewX,0,'YXZ')));eye=f.p.clone().addScaledVector(up,.7)
 }else if(view.out){
  // Mounted camera on a gimbal: starts by looking down along the hull, and can be turned freely.
  camQ.copy(mq).multiply(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(new V(),view.out,new V(0,1,0)))).multiply(new T.Quaternion().setFromEuler(new T.Euler(f.viewY,f.viewX,0,'YXZ')));
  eye=f.p.clone().add(view.eye.clone().applyQuaternion(mq))
 }else{
  camQ.copy(f.q).multiply(new T.Quaternion().setFromEuler(new T.Euler(f.viewY,f.viewX,0,'YXZ')));
  eye=f.p.clone().add(view.eye.clone().applyQuaternion(mq))
 }
 for(const o of f.blocking)o.visible=!view.fixed;for(const w of f.views)if(w.part)w.part.visible=w!==view;
 const shake=(f.flux>.12?Math.min(.05,f.flux*.05):0)+((f.engineThrottle>.3||f.solidOn)&&f.agl<120?.008:0);
 cam.position.copy(toScene(eye));cam.quaternion.copy(frameInv).multiply(camQ);
 if(shake)cam.position.add(new V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(shake))
}
function flightReadout(f){
 const b=nearBody(f),radial=f.p.clone().sub(b.p).normalize(),relative=f.v.clone().sub(b.v),vertical=relative.dot(radial),lateral=relative.addScaledVector(radial,-vertical).length();
 const alt=f.phase=='Flight'?Math.max(0,f.agl??0):0,own=f.kind!='debris'&&!f.unguided&&f.kind!='eva';
 const status=f.kind=='debris'?'View only':f.grip?'On the ladder':f.phase!='Landed'&&ctrlLoss(f)?(f.fainted?'Pilot passed out':noSignal(f)?'No signal':'No control'):f.kind=='eva'?(f.ride?'Passenger':f.chute=='open'?'Under parachute':'Spacewalk'):f.unguided&&f.phase=='Flight'?(f.chute=='open'?'Under parachute':f.fuel>0?'Motor burning':vertical>0?'Coasting up':'Falling back'):f.auto?(f.auto=='orbit'?'Auto orbit':f.auto=='burn'?'Planned burn':'Auto land'):f.phase=='Pad'?(f.throttle<=0||f.unguided&&!f.lit?'On the pad':f.startup<3?'Ignition in '+(3-f.startup).toFixed(1)+' s':'Liftoff'):f.phase=='Landed'?(f.floating?'Floating':'Landed'):f.chute=='open'?'Under parachute':f.chute=='armed'?'Parachute armed':f.plane?(f.rolling?'On the wheels':f.breathing?'Air-breathing':f.engineThrottle>.02?'Rocket mode':airDensity(b,f.p.distanceTo(b.p)-b.r)>0?'Gliding':'Coasting'):f.remote?'Remote control':'Pilot view';
 const oi=orbitInfo(f),fmt=v=>!isFinite(v)?'escape':v<0?'ground':kmText(v);
 const lap=2*Math.PI*Math.sqrt(Math.pow(b.r+Math.max(0,(oi.pe+(isFinite(oi.ap)?oi.ap:oi.pe))/2),3)/b.mu);
 $('renameBtn').style.display=f.kind=='eva'?'none':'';
 $('flightName').textContent=f.name+' · '+status+(f.dock?' · docked':'')+(f.warp?' · Warp ×'+warps[f.warp]:'');
 const g=[['Altitude',kmText(alt)],['Vertical',vertical.toFixed(1)+' m/s'],['Sideways',lateral.toFixed(1)+' m/s']];
 if(f.unguided)g.push(['Motor',Math.round(f.fuel/f.tank*100)+'%'],['Peak',kmText(f.maxAlt||0)]);
 if(f.kind=='eva'){const n=f.ride?null:boardable(f);g.push(['Suit gas',Math.round(f.fuel)+'%']);if(n&&n.gap<3000)g.push(['Ship',kmText(Math.max(0,n.gap))],['Closing',n.speed.toFixed(1)+' m/s'])}
 if(own&&commMode()&&f.has?.antenna&&f.phase!='Pad'){const n=signalOf(f);g.push(['Signal',n?Math.max(1,Math.round(n.q*100))+'%'+(n.via&&n.via.id?' · relay':''):inEarshot(f)?'near home':'none'])}if(cargoCap(f)&&(drillsOf(f)||cargoSum(f)>=.5))g.push([f.mining?'Mining':'Cargo',Math.round(cargoSum(f))+' / '+cargoCap(f),cargoSum(f)/cargoCap(f)+.2]);if(own&&f.air<CABIN_AIR)g.push(['Air',Math.ceil(f.air)+' s']);if(own&&f.node)g.push(f.node.w?['Burn left',vec(f.node.w).length().toFixed(1)+' m/s']:['Burn in',clock(burnStart(f)-f.t)]);if(own&&f.engines&&f.tank){const L=dvLeft(f);if(L.filter(v=>v>=1).length>1)g.push(['Stage',Math.round(L[0])+' m/s']);g.push(['Delta-v',Math.round(sumUp(L))+' m/s'])}if(own)g.push(['Fuel',f.fuel.toFixed(1),f.tank?f.fuel/f.tank:0],['Throttle',Math.round(f.engineThrottle*100)+'%',f.engineThrottle],['Power',Math.round(f.power)+(!f.capacity||f.phase!='Flight'?'':f.solar*.8>.05&&f.power<f.capacity-.5?' ▲':f.solar*.8<.05?' ▼':''),f.capacity?f.power/f.capacity:0]);
 const html=g.map(([k,v,p])=>`<span><i>${k}</i>${v}${p==null?'':`<u class="${k!='Throttle'&&p<.15?'low':''}"><s style="width:${Math.round(Math.max(0,Math.min(1,p))*50)*2}%"></s></u>`}</span>`).join('');if($('gauges')._h!==html)$('gauges').innerHTML=$('gauges')._h=html;
 read.textContent=b.name+(f.phase!='Flight'?'':' · High '+fmt(oi.ap)+' · Low '+fmt(oi.pe))+(f.orbitTime>0&&f.orbitTime<lap?' · Lap '+Math.floor(f.orbitTime/lap*100)+'%':'');
 const heat=Math.round(f.heat||0);$('heat').style.display=heat>1||f.flux>.05?'block':'none';$('heat').firstChild.style.width=Math.min(100,heat)+'%';$('heat').firstChild.style.background=heat>65?'#ff4a2a':heat>35?'#ff9a3a':'#ffd45a';
 $('heat').lastChild.textContent='Heat '+heat+'%'+(f.shields?' · Shield '+Math.round(f.ablator/(f.shields||1))+'%':'')+(heat>65?' · parts will burn off, slow down or point the shield forward':'');
 autoOrbitBtn.className=f.auto=='orbit'?'on':'';autoLandBtn.className=f.auto=='land'?'on':'';sasBtn.className=f.sas!==false?'on':'';chuteBtn.className=f.chute=='armed'||f.chute=='open'?'on':'';
 ctl.forEach(b=>b.style.display=own?'':'none');chuteBtn.style.display=own&&f.chutes?'':'none';gearBtn.style.display=own&&(f.geared??=hasGear(f))?'':'none';
 const ig=f.unguided&&f.phase=='Pad'&&!f.lit;if(f.unguided)autoOrbitBtn.style.display=ig?'':'none';setLabel(autoOrbitBtn,f.unguided?'Ignite (Space)':'Auto orbit (L)');setLabel(camBtn,f.views.length>1?viewOf(f).name+' (V)':'Reset view (V)');camBtn.title=viewOf(f).name;
 exitBtn.style.display=isCrewed(f)&&f.phase!='Pad'||f.kind=='eva'?'':'none';setLabel(exitBtn,f.ride?'Get out (F)':f.kind=='eva'?'Climb in (F)':'Exit seat (Enter)');
 roomBtn.style.display=controlRoom()&&(f.kind=='eva'||isCrewed(f))&&nearStation(f)?'':'none';workBtn.style.display=f.kind=='eva'&&reachable(f)?'':'none';gripBtn.style.display=f.kind=='eva'&&!f.ride&&(f.grip||ladderNear(f))?'':'none';setLabel(gripBtn,f.grip?'Let go (G)':'Grab the ladder (G)');
 groundBtn.style.display=f.kind=='eva'||isCrewed(f)&&f.phase=='Flight'?'none':'';setLabel(groundBtn,f.phase=='Pad'?'Cancel launch (B)':S.aboard?'Back to the station (B)':'Back to ground (B)');stick.style.visibility=own?'':'hidden';
 sasReadout(f);
 if(!own){$('navRead').textContent='';return}
 const goal=targetState(f);
 const bearing=goal.p.clone().sub(f.p),navRange=bearing.length(),rv=goal.v.clone().sub(f.v).length();
 bearing.normalize().applyQuaternion(f.q.clone().invert());
 $('navRead').textContent='Target '+goal.name+' · '+kmText(navRange)+' · relative '+rv.toFixed(1)+' m/s · bearing '+
  Math.round(Math.atan2(bearing.x,-bearing.z)*180/Math.PI)+'° / '+Math.round(Math.asin(Math.max(-1,Math.min(1,bearing.y)))*180/Math.PI)+'°';
}
// ---- Spaceplanes: wings, wheels, and an engine that breathes air low down and burns as a rocket above it.
// A plane's build frame matches the flight frame: nose along -Z, up along +Y.
const planeTurn=new T.Quaternion().setFromAxisAngle(new V(1,0,0),Math.PI/2),planeTurnBack=planeTurn.clone().invert();
const uprightQ=f=>f.plane?f.q.clone():f.q.clone().multiply(shipToFlight);
const planeUp=f=>new V(0,1,0).applyQuaternion(f.q),planeNose=f=>new V(0,0,-1).applyQuaternion(f.q);
function turnPlane(f,fwd,up,amount){
 const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(new V(),fwd,up)),a=f.q.angleTo(q);if(a>1e-4)f.q.slerp(q,Math.min(1,amount/a)).normalize()
}
// Air brakes stand up when the wheels are out and the throttle is closed. The landing assist opens them for the last stretch.
const brakesOut=f=>!!f.brakes&&(f.rolling?f.throttle<.02:f.auto=='land'?!!f.airbrake:f.legK>.5&&f.throttle<.02&&!f.auto);
const liftFactor=f=>.036*(f.wings||1)/f.mass,restLift=v=>.08+.08*(1-smooth(100,180,v));
function planeAero(f,rel,rho,v,step){
 // Lift removes motion through the wing's flat side; the small extra term is lift at zero angle.
 const up=planeUp(f),nose=planeNose(f),right=new V(1,0,0).applyQuaternion(f.q),k=rho*liftFactor(f)*v;
 const a=Math.max(-55,Math.min(55,k*(-rel.dot(up)+restLift(v)*Math.max(0,rel.dot(nose))))),s=Math.max(-25,Math.min(25,-k*.6*rel.dot(right)));
 f.v.addScaledVector(up,a*step).addScaledVector(right,s*step);
 if(v>12&&!f.steering&&!f.auto&&!f.holding){const d=rel.clone().multiplyScalar(1/v),t=nose.angleTo(d);if(t>.01)f.q.premultiply(new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(nose,d),Math.min(1,step*Math.min(.6,rho*v*.0018)))).normalize()}
}
// Wheels on the ground. Returns true only when the plane has come to rest or crashed.
function planeContact(f,b,up,dist,rel){
 const ground=groundHeight(b,up);f.agl=dist+lowest(f,up)-b.r-ground;
 // On a runway with the throttle closed the wings let go, so the wheels stay down and brake.
 const hold=f.rolling&&f.throttle<.02&&f.agl<.4&&deckAt(b.name,up,true)>-1e6;if(f.agl>0&&!hold){f.rolling=false;return false}
 const ahead=f.p.clone().sub(b.p).addScaledVector(rel,.1).normalize(),slope=(groundHeight(b,ahead)-ground)/.1,vr=rel.dot(up),closing=slope-vr,flat=rel.clone().addScaledVector(up,-vr),speed=flat.length();
 if(b.name!='Earth'){if(vr>.2)return false;if(Math.abs(vr)<=(f.has?.heavy?9:6.5)&&speed<=(f.has?.heavy?13:9)){touchDown(f,b,up);if(f===fly)notify('Touchdown on '+worldText(b.name)+'. Press Enter to step out');save();return true}destroyVehicle(f,b,'crash');return true}
 const hard=f.has?.heavy?5:0;if(!f.rolling&&(-vr>9+hard||closing>9+hard+speed*.24||planeUp(f).dot(up)<.75)){if(!overWater(b,up)||!seaCrash(f,b,up,Math.hypot(vr,speed)))destroyVehicle(f,b,'crash');return true}
 if(f.has&&!f.has.gear&&speed>44){if(!overWater(b,up)||!seaCrash(f,b,up,Math.hypot(vr,speed)))destroyVehicle(f,b,'crash');return true}
 f.rolling=true;f.p.addScaledVector(up,f.agl<-.05&&overWater(b,up)?Math.min(-f.agl,(f.dt||.05)*1.5):-f.agl);f.agl=0;
 if(vr<slope||hold)f.v.addScaledVector(up,slope-vr);
 // Tyres grip sideways, and the brakes work whenever the throttle is closed.
 let nose=planeNose(f);let head=nose.clone().addScaledVector(up,-nose.dot(up)).normalize();
 const st=f.dt||.05,side=flat.clone().addScaledVector(head,-flat.dot(head));f.v.addScaledVector(side,-Math.min(1,st*5));
 const brake=(f.throttle<.02&&f.engineThrottle<.05?7:f.has&&!f.has.gear?6:.35)*(deckAt(b.name,up,true)>-1e6&&f.throttle<.02?2:1)*(f.throttle<.02?1+.25*Math.min(3,f.brakes||0):1)*st;f.v.addScaledVector(head,-Math.sign(flat.dot(head))*Math.min(Math.abs(flat.dot(head)),brake));
 const pitch=speed<30?0:Math.max(0,Math.min(.3,Math.asin(Math.max(-1,Math.min(1,nose.dot(up))))));
 turnPlane(f,head.multiplyScalar(Math.cos(pitch)).addScaledVector(up,Math.sin(pitch)),up,st*2.5);
 if(speed<.7&&f.throttle<.02){touchDown(f,b,up);if(f===fly)notify('Landed. Press Enter to step out');save();return true}
 return false
}
// The runway ahead that the landing assist can line up with, and where the plane is on its approach.
function approach(f,b,head,up){
 const me=f.p.clone().sub(b.p);let best=null;
 for(const r of runwayList()){if(r.body!=b.name||r.length<140)continue;for(const [N,Z] of [r.ends,[r.ends[1],r.ends[0]]]){
  const to=N.clone().sub(me),h=-to.dot(up);to.addScaledVector(up,h);const d=to.length(),c=Z.clone().sub(N);c.addScaledVector(up,-c.dot(up)).normalize();const along=to.dot(c),side=to.clone().addScaledVector(c,-along);
  const over=along<=0&&along>-r.length&&side.length()<25;if(!over&&(d>9000||along<=0||to.dot(head)<d*.55||along<d*.6)||c.dot(head)<.5)continue;
  if(!best||d<best.d)best={d,along,side,c,h:me.length()-N.length(),over,name:r.name,left:r.length+Math.min(0,along)}}}
 return best
}
// Autopilot for the parts of flight that need wings. Returns false when rocket guidance should take over.
// How steeply a plane must climb to clear the ground ahead, and which way to turn when that is too steep.
function ridgeAhead(f,b,up,head,v,alt,agl,can){
 const d0=f.p.clone().sub(b.p).normalize(),room=Math.min(30,agl*.5),need=a=>{const h=head.clone().applyAxisAngle(up,a);let m=-1;for(const s of [60,130,220,330,460,620,800]){const g=groundHeight(b,d0.clone().addScaledVector(h,s/b.r).normalize());m=Math.max(m,(g+room-alt)/s)}return m};
 const n0=need(0);if(n0<=can)return {climb:n0,turn:0};
 let best=n0,turn=0,cost=1e9;for(const a of [.3,-.3,.7,-.7,1.2,-1.2,1.8,-1.8,2.6,-2.6]){const n=need(a),c=Math.max(0,n-can)*6+Math.abs(a)*.12+((f.dodge||0)*a<0?.25:0);if(c<cost){cost=c;turn=a;best=n}}
 f.dodge=Math.sign(turn);return {climb:Math.max(best,Math.min(n0,can)),turn}
}
function planePilot(f,b,step){
 const r=f.p.clone().sub(b.p),dist=r.length(),up=r.multiplyScalar(1/dist),rel=f.v.clone().sub(b.v),v=rel.length(),alt=dist-b.r,rho=airDensity(b,alt),vr=rel.dot(up);
 if(b.name!='Earth')return false;
 let head=rel.clone().addScaledVector(up,-vr);if(head.length()<8)head=planeNose(f).addScaledVector(up,-planeNose(f).dot(up));head.normalize();
 const aim=(p,rate)=>turnPlane(f,head.clone().multiplyScalar(Math.cos(p)).addScaledVector(up,Math.sin(p)),up,step*rate);
 if(f.auto=='orbit'){
  if(grounded(f)){f.throttle=1;return true}
  if(!f.climbed&&(alt<330||v<70)){f.throttle=f.engineThrottle=1;f.spin=[0,0,0];const w=alt<PEAKS&&v>46&&(f.agl??99)>12?ridgeAhead(f,b,up,head,v,alt,f.agl??alt,.3):null;if(w?.turn)head.applyAxisAngle(up,Math.max(-.6,Math.min(.6,w.turn)));aim(v<46?0:v<90?.24:Math.max(.4,Math.min(.6,(w?.climb||0)*1.4)),.5);return true}
  f.climbed=true;return false
 }
 // Landing: hold a gentle glide, bleed off speed, then settle onto the wheels.
 const agl=Math.max(0,f.agl??alt),fast=v>78;let sink=agl>25?-Math.min(15,agl*.1+1):-Math.max(.9,agl*.13);if(fast)sink=Math.max(-15,Math.min(3,-(agl-45)*.12));
 // Follow the shape of the ground ahead.
 if(agl<90&&v>15){const at=t=>groundHeight(b,f.p.clone().sub(b.p).addScaledVector(rel,t).normalize()),g0=at(0),rise=Math.max((at(.7)-g0)/.7,(at(1.6)-g0)/1.6,agl>20?(at(3)-g0)/3:-9);sink+=Math.max(-9,Math.min(16,rise>0?rise*.9:rise))}
 const way=f.touched||f.rolling?null:approach(f,b,head,up);
 f.airbrake=!!way&&way.along<1300;
 if(way){
  if(f.toRunway!=way.name){f.toRunway=way.name;if(f===fly)notify('Landing assist: lined up for '+way.name)}
  // Come in along the middle line, down a gentle slope, then settle early on the first pieces.
  const want=way.c.clone().multiplyScalar(Math.max(140,way.along*.45)).add(way.side).normalize(),turn=Math.atan2(head.clone().cross(want).dot(up),head.dot(want));head.applyAxisAngle(up,Math.max(-.3,Math.min(.3,turn*2)));
  if(way.over||way.along<30)sink=-Math.max(.8,Math.min(3.5,agl*.55));
  else{sink=Math.max(-14,Math.min(5,(way.along*.07+1.5-way.h)*.35-v*.07));if(way.along>250&&agl<22)sink=Math.max(sink,(22-agl)*.4)}
 }
 // High ground ahead: climb over it with full power, or turn away in time.
 let push=false;if(!f.rolling&&!f.touched&&agl>12&&!(way&&way.along<900)){const w=ridgeAhead(f,b,up,head,v,alt,agl,.14);if(w.turn)head.applyAxisAngle(up,Math.max(-.5,Math.min(.5,w.turn)));if(w.climb>.03){push=true;sink=Math.max(sink,Math.min(v*.3,v*w.climb*1.25+2))}}
 if(f.rolling){f.touched=true;f.throttle=f.engineThrottle=0;f.spin=[0,0,0];aim(0,.8);return true}
 const want=E.g*(b.r/dist)**2-v*v/dist+(sink-vr)*1.3,aoa=Math.max(-.12,Math.min(.38,want/Math.max(.5,rho*liftFactor(f)*v*v)-restLift(v)));
 f.spin=[0,0,0];aim(Math.asin(Math.max(-.9,Math.min(.9,vr/Math.max(v,1))))+aoa,1.1);
 const target=push?80:agl<6?46:way&&way.along<900?49:56;f.throttle=f.engineThrottle=f.touched?0:Math.max(0,Math.min(1,(target-v)*.09+(v<target+6?.22:0)));return true
}
function spaceplanePanel(o,set){
 const n=id=>set.filter(p=>p.userData.id==id).length,light=!set.some(p=>['spaceplane cockpit','hybrid engine'].includes(p.userData.id)),kind_=light?'Plane':'Spaceplane',add=panel(o,kind_+' flight check'),named=nameRow(add,set,kind_),st=shipStats(set,'fuel'),pk=parkedState(set,'fuel'),seat=set.find(p=>kin(p.userData.id)=='spaceplane cockpit');
 const faces=set.filter(p=>[...BACK_ENGINES,...TAILS,...Object.keys(LIFT)].includes(p.userData.id)&&p.quaternion.angleTo(seat.quaternion)>.15);
 const bad=set.some(o=>o.userData.e[11])?'Deconstruct wrecked parts before flying':!has(light?lightTech[0]:planeTech[0])?'Research '+(light?'Light aircraft':'Spaceplanes'):n('spaceplane cockpit')+n('light cockpit')>1?'Use one cockpit':'',W=[];
 const jets=n('jet engine'),onlyJets=jets&&!n('hybrid engine'),lift=s=>set.reduce((a,p)=>{const q=LIFT[p.userData.id];return a+(q&&q[1]==s?q[0]:0)},0),noAir=!airy(WORLDS[here]);
 if(!n('hybrid engine')&&!jets)W.push(['No plane engine','Nothing pushes it forward. Add a '+(light?'jet engine':'hybrid or jet engine')]);if(onlyJets&&noAir)W.push(['Jet engines need air','There is none here, so nothing pushes it']);if(set.some(p=>engineSpec[p.userData.id]&&!BACK_ENGINES.includes(p.userData.id)))W.push(['A rocket engine on a plane','It pushes up instead of forward, and may flip the plane']);
 if(set.some(p=>tankSpec[p.userData.id]&&tankSpec[p.userData.id].fuel!='fuel'))W.push(['The wrong kind of tank','Only conventional fuel is used. The rest is dead weight']);if(!st.tank)W.push(['No plane fuselage','There is nowhere to put fuel']);
 if(!lift(-1)&&!lift(1))W.push(['No wings','There is no lift']);else if(Math.abs(lift(-1)-lift(1))>.01)W.push(['Wings do not match','It rolls over to one side']);if(!n('tail fin')&&!n('tailplane'))W.push(['No tail','The nose swings around by itself']);
 if(!n('landing gear')&&!n('heavy landing gear'))W.push(['No landing gear','It scrapes along the ground, and breaks up at speed']);if(faces.length)W.push(['Parts face the wrong way','Turned wings give no lift, and turned engines push the wrong way. Turn them with R']);
 if(st.tank&&pk.load&&pk.fuel+(SB?1e9:S.inv.fuel)<1)W.push(['No fuel','The tanks are empty']);else if(st.tank&&!pk.load&&pk.fuel<.5)W.push(['Empty tanks',NO_LOAD(moon)]);
 add('Crewed '+kind_.toLowerCase()+' · '+set.length+' parts · '+st.tank+' fuel capacity');add('Thrust to weight · '+(st.accel/E.g).toFixed(1)+(onlyJets?' · in the air only':st.accel*(1-st.jetPush)<E.g*1.17?' · too heavy to reach orbit':' · good'));
 add('Wing area · '+st.wings.toFixed(1)+(st.wings/st.mass<.5?' · too small for this weight':' · good'));add(onlyJets?'Jets use very little fuel but stop in thin air, so this plane cannot reach orbit':jets?'The jets help in the air and stop above it. The hybrid engine goes on to orbit':'Uses little fuel in the air, and flies as a rocket above it');
 warnRows(add,W);const row=bad?null:st.tank?fuelRow(add,pk,'fuel',st.tank,st.engines&&!onlyJets?dvBox(set,'fuel',false):null):noFuelRow;
 if(bad)add(bad);else launchButton(add,'Launch',W,()=>{
  startFlight(set,row.pay,{...nameFor(kind_,named()),kind:'crew',plane:true,fuel:row.total(),power:pk.power,flown:pk.flown,propellant:'fuel',chase:false},seat.quaternion.clone());
  notify(onlyJets?'Press Z for full throttle, then hold '+(opts.wUp?'W':'S')+' above 50 m/s. O lands it for you':moon?'Press L for auto orbit. The plane tips up by itself where there is no air':'Press L for auto orbit. By hand: press Z for full throttle, then hold '+(opts.wUp?'W':'S')+' above 50 m/s')});
 packRow(add,set);
 add('Close',closeSmelt)
}
let onLadder=false;
// The ladder within reach of someone standing here, or null.
function ladderAt(x,feet,z){
 let best=null,d0=1.1;for(const o of typeof solidObjs=='function'?solidObjs():objs){if(o.userData.id!='access ladder')continue;const p=o.position,d=Math.hypot(p.x-x,p.z-z);if(d<d0&&feet>p.y-1.9&&feet<p.y+1.12){d0=d;best=p}}return best
}
// ---- Jetpack, for working on tall rockets.
const JET_CAP=200;let jet=false,jetV=0;
function toggleJet(){
 if(fly||air)return;if(!(S.items.jetpack>0))return say(unlocked('jetpack')?'Craft a jetpack in the bag first (Machines)':'Research Solid propellant to unlock the jetpack');
 jet=!jet;jetV=0;vy=0;if(jet)py+=.15;say(jet?'Jetpack on · Shift up, C down, J off':'Jetpack off');beep(jet?300:180,.15)
}
function jetStep(dt,floor){
 const want=uiModalOpen()?0:((keys.Space||keys.ShiftLeft?1:0)-(lowKey()?1:0))*(py-floor>25?18:8);
 jetV+=(want-jetV)*(1-Math.exp(-dt*7));vy=0;
 const top=Math.max(H(pos.x,pos.z),seaAt(pos.x,pos.z))+JET_CAP;
 py=Math.max(floor,Math.min(top,py+jetV*dt));if(py>=top||py<=floor)jetV=Math.min(jetV,0)*(py<=floor?0:1);
 if(Math.random()<dt*(jetV>1?26:9)&&py>floor+.2){const p=toInertial(new V(pos.x+rnd(-.25,.25),py-1.5,pos.z+rnd(-.25,.25)));puff(p,bodyState(globeKey(),spaceClock).v.add(new V(0,-3,0).applyQuaternion(frame)),.18,.7,.5,0xffa860,true,.35)}
}
// ---- Spacewalks. Leaving the seat in flight makes the pilot a small vehicle of their own.
const isCrewed=f=>f.kind=='crew'&&!f.vacant,hasCore=f=>f.set.some(o=>['probe core','guidance core'].includes(kin(o.userData.id))),hasSeat=f=>f.set.some(isSeat);
function exitSeat(){
 if(!fly)return;const f=fly;
 if(f.kind=='eva')return boardNearest();
 if(!isCrewed(f)){exitHere();return}if(controlRoom()&&nearStation(f)&&enterStation())return;
 if(f.phase!='Flight')return exitHere();
 if(f.plane&&f.rolling){notify('Stop on the ground first, then step out');return}
 const right=new V(1,0,0).applyQuaternion(f.q),b=nearBody(f);
 f.auto=null;f.throttle=f.engineThrottle=0;f.warp=0;f.vacant=true;
 for(const o of f.blocking)o.visible=true;for(const w of f.views)if(w.part)w.part.visible=true;
 const e=unpackVehicle({id:Date.now()+'-'+Math.random(),name:'You',kind:'eva',p:f.p.clone().addScaledVector(right,Math.min(4,f.size*.5)+1.6).toArray(),v:f.v.clone().addScaledVector(right,.7).toArray(),q:f.q.toArray(),rel:null,body:null,t:f.t,
  parts:[{id:'astronaut',p:[0,0,0],q:[0,0,0,1],c:null,tilt:0}],phase:'Flight',startup:0,orbitTime:0,engineThrottle:0,throttle:0,spin:[0,0,0],target:f.id,fuel:100,propellant:'suit',power:100,heat:0,ablator:0,chute:null,chuteK:0,origin:b.name,sas:true,camIndex:0,auto:null,warp:0,hold:null});
 fly=e;e.agl=f.agl;aimView(e);flightReadout(e);save();notify('You left the seat. WASD moves you, Shift goes up and C down. Press R beside the ship to repair or change it, and F to climb back in')
}
function boardable(f){let best=null,d0=1e9;for(const v of vehicles){if(v===f||!hasSeat(v)||v.phase!='Flight')continue;const d=v.p.distanceTo(f.p)-v.size;if(d<d0){d0=d;best=v}}return best&&{v:best,gap:d0,speed:best.v.distanceTo(f.v)}}
function boardNearest(){
 if(Net.on&&boardMate())return;
 const f=fly,n=boardable(f);if((!n||n.gap>4)&&nearStation(f)&&enterStation())return;if(!n||n.gap>400){notify('No ship nearby');return}
 if(n.gap>4){notify('Get closer to '+n.v.name+' · '+kmText(n.gap));return}if(n.speed>5){notify('Slow down first · '+n.speed.toFixed(1)+' m/s relative');return}
 stopWork();removeVehicle(f);const v=n.v;v.vacant=v.moored=false;v.kind='crew';v.t=f.t;v.warp=0;v.throttle=v.engineThrottle=0;fly=v;aimView(v);flightReadout(v);save();notify('Back in the seat of '+v.name)
}
const evaFrame=(b,p)=>{const up=p.clone().sub(b.p).normalize();let ref=new V(0,0,1).addScaledVector(up,-up.z);if(ref.lengthSq()<.01)ref=new V(1,0,0).addScaledVector(up,-up.x);return {up,q:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(new V(),ref.normalize(),up))}};
// ---- Ladders on a spacewalk: hold on to one and climb along the ship.
const GRAB=2.2,rungsOf=v=>v.set.filter(o=>o.userData.id=='access ladder');
function ladderNear(f){
 let best=null,d0=GRAB;for(const v of vehicles){if(v===f||v.kind=='eva'||v.phase!='Flight'||gapTo(f,v)>GRAB)continue;const back=modelQ(v).invert(),me=f.p.clone().sub(v.p).applyQuaternion(back);
  for(const o of rungsOf(v)){const ax=new V(0,1,0).applyQuaternion(o.quaternion),l=me.clone().sub(o.position),along=Math.max(0,Math.min(1,l.dot(ax))),d=l.addScaledVector(ax,-along).length();if(d<d0){d0=d;best={v,o,along,ax,me}}}}
 return best
}
function grabLadder(){
 const f=fly;if(f.grip){letGo();return}const n=ladderNear(f);if(!n){notify('No ladder within reach');return}if(n.v.v.distanceTo(f.v)>4){notify('Slow down first · '+n.v.v.distanceTo(f.v).toFixed(1)+' m/s relative');return}
 if(f.chute=='open'){notify('Not while your parachute is open');return}
 stopWork();const side=n.me.clone().sub(n.o.position).dot(new V(0,0,1).applyQuaternion(n.o.quaternion))>0?1:-1,view=evaFrame(nearBody(f),f.p).up;
 f.grip={v:n.v,o:n.o,along:n.along,side,way:n.ax.clone().applyQuaternion(modelQ(n.v)).dot(view)<-.05?-1:1};f.warp=0;play('clank',.4);notify('Holding on. W climbs up, S climbs down, G lets go')
}
function letGo(why){const f=fly;if(!f?.grip)return;const {v,o,side}=f.grip;f.grip=null;if(vehicles.includes(v))f.v.copy(v.v).addScaledVector(new V(0,0,side).applyQuaternion(o.quaternion).applyQuaternion(modelQ(v)),.3);if(why)notify(why)}
const gripOK=f=>vehicles.includes(f.grip.v)&&f.grip.v.phase=='Flight'&&f.grip.v.set.includes(f.grip.o);
// Moves along the rungs, and on to the next ladder where two meet.
function gripClimb(f,dt){
 const g=f.grip,k=uiModalOpen()?0:((keys.KeyW||keys.Space||keys.ShiftLeft?1:0)-(keys.KeyS||lowKey()?1:0))*g.way;if(!k)return;g.along+=k*1.6*dt;if(g.along>=0&&g.along<=1)return;
 const end=k>0?1:0,ax=new V(0,1,0).applyQuaternion(g.o.quaternion),tip=g.o.position.clone().addScaledVector(ax,end),out=new V(0,0,g.side).applyQuaternion(g.o.quaternion);
 for(const o of rungsOf(g.v)){if(o===g.o)continue;const a=new V(0,1,0).applyQuaternion(o.quaternion),same=a.dot(ax);if(Math.abs(same)<.9)continue;const from=same>0==k>0?0:1;
  if(o.position.clone().addScaledVector(a,from).distanceTo(tip)>.35)continue;g.o=o;g.along=from;if(same<0)g.way=-g.way;g.side=new V(0,0,1).applyQuaternion(o.quaternion).dot(out)>=0?1:-1;return}
 g.along=end
}
// Keeps the astronaut on the ladder. Runs after the ships have moved, so there is no lag.
function gripHold(){
 const f=fly;if(!f||!f.grip)return;if(!gripOK(f)){f.grip=null;notify('You lost hold of the ladder');return}
 const g=f.grip,v=g.v,q=modelQ(v),at=g.o.position.clone().addScaledVector(new V(0,1,0).applyQuaternion(g.o.quaternion),g.along).addScaledVector(new V(0,0,g.side).applyQuaternion(g.o.quaternion),.7).applyQuaternion(q);
 f.p.copy(v.p).add(at);f.v.copy(v.v);f.q.copy(q).multiply(g.o.quaternion);if(g.way<0)f.q.multiply(new T.Quaternion(0,0,1,0));if(g.side<0)f.q.multiply(new T.Quaternion(0,1,0,0));placeModel(f)
}
function evaStep(f,dt){
 if(f.ride&&rideStep(f,dt))return;
 if(f.grip){if(!gripOK(f))letGo('You lost hold of the ladder');else{gripClimb(f,dt);const d=dt*warps[f.warp],b=nearBody(f),{q}=evaFrame(b,f.p);f.v.copy(f.grip.v.v);f.p.addScaledVector(f.v,d);f.t+=d;f.q.copy(q).multiply(new T.Quaternion().setFromAxisAngle(new V(0,1,0),f.lookX));f.flux=0;f.agl=f.p.distanceTo(b.p)-b.r;return}}
 const duration=dt*warps[f.warp],steps=Math.max(1,Math.ceil(duration/.05)),step=duration/steps;
 for(let j=0;j<steps&&fly===f;j++){
  const name=bodyNameAt(f.p,f.t),b=bodyState(name,f.t),dist=f.p.distanceTo(b.p),{up,q}=evaFrame(b,f.p);
  const look=q.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(f.lookY,f.lookX,0,'YXZ')));
  const push=new V((keys.KeyD?1:0)-(keys.KeyA?1:0),0,(keys.KeyS?1:0)-(keys.KeyW?1:0)).applyQuaternion(look).addScaledVector(up,(keys.Space||keys.ShiftLeft?1:0)-(lowKey()?1:0));
  if(push.lengthSq()>.01&&f.fuel>0&&f.chute!='open'){f.v.addScaledVector(push.normalize(),4*step);f.fuel=Math.max(0,f.fuel-step*.6)}
  if(work.on)workHold(f,push,step);
  f.v.addScaledVector(gravityAt(f.p,f.t),step);f.p.addScaledVector(f.v,step);f.t+=step;
  const b2=bodyState(name,f.t),rho=airDensity(b2,dist-b.r),rel=f.v.clone().sub(b2.v),v=rel.length();
  if(rho>.05&&v>16&&f.chute!='open'&&rel.dot(up)<0){f.chute='open';f.chuteK=0;notify('Your parachute is opening')}
  if(f.chute=='open')f.chuteK=Math.min(1,f.chuteK+step*.36);
  f.v.copy(b2.v).addScaledVector(rel,1/(1+rho*(.004+(f.chute=='open'?.35*f.chuteK**3:0))*v*step));f.flux=0;
  f.q.copy(q).multiply(new T.Quaternion().setFromAxisAngle(new V(0,1,0),f.lookX));
  const d2=f.p.distanceTo(b2.p),dir=f.p.clone().sub(b2.p).multiplyScalar(1/d2);f.agl=d2-1-b2.r-(d2-b2.r<300?groundHeight(b2,dir):0);
  if(f.agl<=0){
   const hard=f.v.distanceTo(b2.v)>14;S.spaceTime=spaceClock=f.t;leaveFlight();f.plane=true;standBeside(f,b2,true);removeVehicle(f);save();
   say(hard?'Rough landing, but you are all right':'You landed on '+worldText(b2.name))
  }
 }
}
// ---- Working on a ship during a spacewalk: take parts off, add new ones, and put lost ones back.
const NOT_IN_SPACE=['tracking module','station core','hab module','solar array','cargo module','service arm'];
const work={on:false,tool:'',ship:null,ghost:null,spot:null,tilt:0,box:null};
const workHint=document.createElement('div');workHint.id='workHint';document.body.appendChild(workHint);
const spaceParts=()=>SHIP.filter(id=>!NOT_IN_SPACE.includes(id)&&!BOAT_PARTS.includes(id)&&(S.items[id]>0||unlocked(id)&&PARTS[id]));
const reachable=f=>vehicles.filter(v=>v!==f&&v.kind!='eva'&&v.phase=='Flight'&&!v.dock&&gapTo(f,v)<9).sort((a,b)=>gapTo(f,a)-gapTo(f,b))[0];
function clearGhost(){if(work.ghost){work.ghost.parent?.remove(work.ghost);work.ghost=null}work.spot=null;if(work.box)work.box.visible=false}
function stopWork(){if(!work.on)return;work.on=false;clearGhost();workHint.textContent='';workHint.style.display='none'}
function openWork(){
 const f=fly;if(!f||f.kind!='eva')return;const v=reachable(f);if(!v){notify('Get within a few metres of a ship to work on it');return}
 const add=panel(null,'Work on '+v.name),go=tool=>{closeSmelt();clearGhost();Object.assign(work,{on:true,tool,ship:v,tilt:0});f.camIndex=Math.max(0,f.views.findIndex(w=>w.helmet));aimAt(f,v);workHint.style.display='block';notify('The suit holds you beside the ship. WASD moves you slowly')};
 if(v.missing?.length)add('Put back lost parts · '+v.missing.length+' missing',()=>go('repair'));
 add('Take parts off',()=>go('remove'));if(work.on)add('Stop working',()=>{closeSmelt();stopWork()});
 const L=spaceParts(),have=L.filter(id=>S.items[id]>0),make=L.filter(id=>!(S.items[id]>0));
 if(have.length)add('In your bag');for(const id of have)add('Add '+NAME(id)+' · '+S.items[id],()=>go(id));
 if(make.length)add('Made on the spot');for(const id of make)add('Add '+NAME(id)+(SB?'':' · '+need(PARTS[id])),()=>go(id));add('Close',closeSmelt)
}
function aimAt(f,v){const e=evaFrame(nearBody(f),f.p),d=v.p.clone().sub(f.p).applyQuaternion(e.q.clone().invert()).normalize();f.lookX=f.viewX=Math.atan2(-d.x,-d.z);f.lookY=f.viewY=Math.asin(Math.max(-.99,Math.min(.99,d.y)))}
// Boxes of two parts, both seen from the first part's own directions.
function boxFrom(ref,p,id,t=0,pq=ref.quaternion){const q=ref.quaternion.clone().invert();return partBoxAt(id,p.clone().sub(ref.position).applyQuaternion(q),t,q.multiply(pq))}
const boxSeen=(ref,o)=>boxFrom(ref,o.position,o.userData.id,o.userData.tilt,o.quaternion),boxLost=(ref,d)=>boxFrom(ref,vec(d.p),d.id,d.tilt,new T.Quaternion().fromArray(d.q));
const touchBox=(A,B)=>{let n=0;for(const k of ['x','y','z']){const d=Math.min(A.max[k],B.max[k])-Math.max(A.min[k],B.min[k]);if(d<-.06)return false;if(d>.06)n++}return n>=2},insideBox=(A,B)=>['x','y','z'].every(k=>Math.min(A.max[k],B.max[k])-Math.max(A.min[k],B.min[k])>.1);
function pieces(set){let n=0;const left=new Set(set);while(left.size){const g=[left.values().next().value];left.delete(g[0]);n++;for(let k=0;k<g.length;k++){const A=boxSeen(g[k],g[k]);for(const o of [...left])if(touchBox(A,boxSeen(g[k],o))){left.delete(o);g.push(o)}}}return n}
function ghostPart(d,ship,color=0x66ff99){const g=make(d.id);tiltPart(g,d.tilt||0);g.traverse(o=>{if(o.isLight)o.visible=false;if(o.isMesh)o.material=new T.MeshBasicMaterial({color,transparent:true,opacity:.45,depthWrite:false})});ship.model.add(g);return g}
function workAim(){
 const f=fly,v=work.ship;if(!work.on)return;
 if(!f||f.kind!='eva'||!vehicles.includes(v)||v.phase!='Flight'||gapTo(f,v)>14){stopWork();return}
 if(!work.box){work.box=new T.BoxHelper(new T.Object3D(),0xffb84d);sc.add(work.box)}work.box.visible=false;work.spot=null;let text='';
 v.model.updateWorldMatrix(true,true);ray.setFromCamera(pointer,cam);
 if(work.tool=='repair'){
  if(!v.missing?.length){stopWork();notify(v.name+' is whole again');return}
  let best=null,d0=.5;for(const d of v.missing){const h=partH(d.id)/2,p=v.model.localToWorld(new V(0,h,0).applyQuaternion(new T.Quaternion().fromArray(d.q)).add(vec(d.p))),to=p.clone().sub(ray.ray.origin),l=to.length();if(l>8)continue;const a=to.angleTo(ray.ray.direction)*l/Math.max(1,h*2);if(a<d0*2){d0=a/2;best=d}}
  if(!best)best=v.missing.map(d=>[v.model.localToWorld(vec(d.p)).distanceTo(ray.ray.origin),d]).sort((a,b)=>a[0]-b[0])[0][1];
  if(work.ghost?.userData.for!==best){clearGhost();work.ghost=ghostPart(best,v,0x7fc8ff);work.ghost.userData.for=best}
  work.ghost.position.copy(vec(best.p));work.ghost.quaternion.fromArray(best.q);
  const far=v.model.localToWorld(vec(best.p)).distanceTo(ray.ray.origin)>9,holds=v.set.some(o=>touchBox(boxSeen(o,o),boxLost(o,best))),full=v.set.some(o=>insideBox(boxSeen(o,o),boxLost(o,best))),ok=S.items[plainId(best.id)]>0||can(PARTS[best.id]||{});
  text=NAME(best.id)+(full?' · something else is in its place':far?' · move closer':!holds?' · put back the part next to it first':!ok?' · needs '+need(PARTS[best.id]):' · click or E to put it back');
  if(full||!far&&holds&&ok)work.spot={repair:best,full}
 }else{
  ray.far=8;const h=ray.intersectObjects(v.set,true).find(h=>h.object.isMesh);ray.far=5;let o=h&&h.object;while(o&&o.parent!==v.model)o=o.parent;
  if(work.ghost)work.ghost.visible=false;
  if(work.tool=='remove'){text=o?NAME(o.userData.id)+' · click or E to take it off':'Aim at a part to take it off';if(o){work.box.setFromObject(o);work.box.visible=true;work.spot={part:o}}}
  else{
   const id=work.tool,has1=S.items[id]>0||can(PARTS[id]||{});text='Adding '+NAME(id)+' · '+(has1?'aim at the ship · V tilts it':'needs '+need(PARTS[id]));
   if(o&&has1){
    if(!work.ghost){work.ghost=ghostPart({id,tilt:work.tilt},v)}
    // Snap to the side of the part you aim at.
    const l=o.worldToLocal(h.point.clone()),A=boxSeen(o,o),N=boxFrom(o,o.position,id,work.tilt),c=A.getCenter(new V()),r=A.getSize(new V()).multiplyScalar(.5),k=['x','y','z'].sort((a,b)=>Math.abs(l[b]-c[b])/r[b]-Math.abs(l[a]-c[a])/r[a])[0],at=new V();
    for(const n of ['x','z'])at[n]=slideOn(A.min[n],A.max[n],l[n]);at.y=A.min.y-N.min.y+Math.max(0,Math.min(Math.ceil(2*r.y-.01)-1,Math.floor(l.y-A.min.y)));if(RADIAL.includes(id)&&k!='y')at.y=A.min.y+Math.max(0,Math.min(2*r.y-.5,Math.round((l.y-A.min.y-.25)*4)/4));at[k]=l[k]>c[k]?A.max[k]-N.min[k]:A.min[k]-N.max[k];
    at.applyQuaternion(o.quaternion).add(o.position);const g=work.ghost;g.visible=true;g.position.copy(at);g.quaternion.copy(o.quaternion);if(RADIAL.includes(id)&&k!='y')g.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new V(0,1,0),k=='x'?l.x>c.x?-Math.PI/2:Math.PI/2:l.z>c.z?Math.PI:0));
    const blocked=v.set.some(s=>insideBox(boxSeen(s,s),boxFrom(s,at,id,work.tilt,o.quaternion)));g.traverse(m=>{if(m.isMesh)m.material.color.set(blocked?0xff6655:0x66ff99)});
    text=blocked?'No room for it there':NAME(id)+' · click or E to attach it · V tips it over, Shift+V rolls it';if(!blocked)work.spot={id,p:at.toArray(),q:g.quaternion.toArray(),tilt:work.tilt}
   }
  }
 }
 text+=' · R for other jobs';if(workHint.textContent!==text)workHint.textContent=text
}
// The craft may have become something else: a wreck with a new seat is a ship again.
function rebuilt(v){
 const b=new T.Box3();v.set.forEach(o=>b.union(shipBox(o)));const c=b.getCenter(new V());v.set.forEach(o=>o.position.sub(c));v.p.add(c.clone().applyQuaternion(v.q.clone().multiply(shipToFlight)));
 if(v.missing)v.missing.forEach(d=>d.p=vec(d.p).sub(c).toArray());
 const tanks=v.set.map(o=>tankSpec[o.userData.id]?.fuel).filter(Boolean),burns=v.set.map(o=>engineSpec[o.userData.id]?.fuel).filter(Boolean),prop=v.propellant||'fuel';
 if(!v.unguided&&!tanks.includes(prop)&&tanks.length||v.fuel<.05&&burns.length&&!burns.includes(prop)){v.propellant=tanks.find(t=>burns.includes(t))||tanks[0]||burns[0];v.fuel=0}
 const shields=v.shields||0;v.set=[...v.set];restat(v);v.balls=null;v.geared=undefined;v.fuel=Math.min(v.fuel||0,v.tank);v.ablator=Math.max(0,Math.min(v.shields*100,(v.ablator||0)+Math.max(0,v.shields-shields)*100));
 const seat=v.set.some(isSeat),core=hasCore(v),was=v.kind;
 if(!v.unguided){v.kind=seat?'crew':core?'probe':'debris';if(seat)v.vacant=true;if(was=='debris'&&v.kind!='debris'){v.name=nextName(seat?'Ship':'Probe');notify('This wreck can fly again. It is now '+v.name)}else if(was!='debris'&&v.kind=='debris')v.name=nextName('Debris')}
 v.throttle=v.engineThrottle=0;v.auto=null;v.node=v.trip=null;placeModel(v);save()
}
function doWork(){
 const s=work.spot,v=work.ship,f=fly;if(!work.on||!s||!f||f.kind!='eva')return;
 if(s.part){
  const o=s.part,rest=v.set.filter(x=>x!==o);if(!rest.length){notify('This is the last part. Take the whole craft home instead');return}
  if(pieces(rest)>pieces(v.set)){notify('That would cut the ship in two. Start from the ends');return}
  v.model.remove(o);v.set=rest;give(o.userData.id,1);rebuilt(v);play('remove');notify(NAME(o.userData.id)+' is in your bag');bar();return
 }
 const d=s.repair||s;if(s.full){v.missing=v.missing.filter(x=>x!==d);clearGhost();notify('That place is taken, so it is off the list');return}
 if(S.items[plainId(d.id)]>0)S.items[plainId(d.id)]--;else if(can(PARTS[d.id]||{}))pay(PARTS[d.id]||{});else return;
 const g=make(d.id);tiltPart(g,d.tilt||0);const color=s.repair?d.c:paintColor||null;tintShip(g,color);g.userData.color=color;g.position.fromArray(d.p);g.quaternion.fromArray(d.q);g.traverse(o=>{if(o.isLight)o.visible=false});v.model.add(g);v.set.push(g);
 if(s.repair)v.missing=v.missing.filter(x=>x!==d);clearGhost();rebuilt(v);play('clank');notify(NAME(d.id)+(s.repair?' is back in place':' attached')+(tankSpec[d.id]?'. The new tank is empty':''));bar()
}
// The suit steadies you and the ship while you work.
function workHold(f,push,step){
 const v=work.ship;if(!work.on||!vehicles.includes(v))return;const rel=f.v.clone().sub(v.v);
 if(push.lengthSq()<.01)rel.multiplyScalar(Math.exp(-step*3.5));else rel.clampLength(0,2.2);f.v.copy(v.v).add(rel);if(v.spin)v.spin=vec(v.spin).multiplyScalar(Math.exp(-step*2)).toArray()
}
// ---- Markers while walking: bases, parked craft and landed vehicles, with the way there even past the horizon.
function walkMarkers(){
 if(mapOpen)return null;const t=spaceClock,b=bodyState(globeKey(),t),me=globalAt(pos.x,py,pos.z),here=me.clone().normalize(),out=[];
 const add=(p,text,cls,key,v)=>{const how=markFor(key,v),always=how=='always';if(how=='never'||!always&&opts.markers===false)return;const u=p.clone().normalize(),arc=u.angleTo(here)*b.r,d=Math.max(arc,p.distanceTo(me));if(d<14)return;
  let q=p.clone();if(arc>260){const side=u.clone().addScaledVector(here,-u.dot(here)).normalize();q=me.clone().addScaledVector(side,240).addScaledVector(here,-1)}else q.addScaledVector(u,3);out.push([q.add(b.p),text,cls,d,always])};
 for(const m of baseList())if(m.body==b.name)add(m.p,'▲ '+m.name,'base',m);for(const [p,text] of jobMarks(b.name))add(p,text,'job');
 for(const v of vehicles)if(v.phase!='Flight'&&v.body==b.name)add(v.rel,craftIcon(v)+' '+v.name,v.kind,0,v);else if(v.phase=='Flight'){const how=markFor(0,v),always=how=='always',d=v.p.distanceTo(me.clone().add(b.p));if(always||how=='auto'&&opts.markers!==false&&d<4000)out.push([v.p,craftIcon(v)+' '+v.name+' (flying)',v.kind,d,always])}
 for(const c of parkedList())if(c.body==b.name)add(c.p,'◆ '+c.name,'parked',c);
 for(const r of runwayList())if(r.body==b.name){const e=r.ends[0].distanceTo(me)<r.ends[1].distanceTo(me)?0:1;if(!(deckY(pos.x,pos.z,true)>-1e6))add(r.ends[e],'▬ '+r.name+' ('+r.length+' m)','runway',r)}
 return out
}
// ---- Water: swimming, diving and splashdowns.
let swimming=false,wasWet=false;
const overWater=(b,dir)=>b.name=='Earth'&&terrainHeightXYZ(dir.x*b.r,dir.y*b.r,dir.z*b.r,b.r)<SEA-.4;
function splash(p,size){
 const b=bodyState(bodyNameAt(p,spaceClock),spaceClock),{up,q}=evaFrame(b,p);
 for(let i=0;i<Math.min(46,16+size*8);i++){const a=Math.random()*6.283,s=rnd(.6,2.2)*size,d=new V(Math.cos(a),0,Math.sin(a)).applyQuaternion(q);
  puff(p.clone().addScaledVector(d,size*.4),b.v.clone().addScaledVector(d,s).addScaledVector(up,rnd(1.5,4.5)*Math.sqrt(size)),.35*size,rnd(.6,1.5)*size,rnd(.7,1.7),0xeaf6fa,false,.55)}
 const far=toScene(p).distanceTo(cam.position);if(far<220&&size>.8)play('splash',.4)
}
// ---- Floating. A craft on the water sinks in part of its height, bobs and rocks. since counts from the splashdown.
function swell(rel,t,tall,deep,since){
 const up=rel.clone().normalize(),a=new V(0,0,1).cross(up);if(a.lengthSq()<.01)a.set(1,0,0).cross(up);a.normalize();const b=up.clone().cross(a);
 const w=1.5/Math.sqrt(Math.max(.6,Math.min(2.4,tall/4))),ph=(rel.x*.37+rel.y*.29+rel.z*.21)%TAU,calm=1-Math.exp(-since),amp=Math.min(1,deep/.7)*calm,dive=Math.min(1,since)*Math.exp(-since*.45);
 return {up,h:amp*(.17*Math.sin(t*w+ph)+.08*Math.sin(t*w*1.73+ph*2))+deep*Math.exp(-since*.6)*Math.cos(since*w*1.6),
  turn:new T.Quaternion().setFromAxisAngle(a,amp*.045*Math.sin(t*w*.8+ph)+.13*dive*Math.sin(since*w*1.3)).multiply(new T.Quaternion().setFromAxisAngle(b,amp*.032*Math.sin(t*w*.61+ph*3)+.07*dive*Math.sin(since*w)))}
}
// How deep it sits: about four tenths of its height, but never through the bottom.
function keelOf(f){
 if(f.keel?.set===f.set&&f.restQ)return f.keel;f.restQ||=f.q.clone();const up=f.rel.clone().normalize(),mq=f.restQ.clone().multiply(shipToFlight),tall=-lowest(f,up,mq)-lowest(f,up.clone().negate(),mq),r=WORLDS[0].r;
 return f.keel={set:f.set,tall,deep:Math.max(.3,Math.min(.28+tall*.4,3.8,SEA-terrainHeightXYZ(up.x*r,up.y*r,up.z*r,r)))}
}
// Where a resting vehicle sits.
function restAt(f,b,t){
 f.p.copy(b.p).add(f.rel);f.v.copy(b.v);if(!f.floating)return;
 const k=keelOf(f),s=swell(f.rel,t,k.tall,k.deep,f.wetAt==null?99:Math.max(0,t-f.wetAt));f.p.addScaledVector(s.up,s.h-k.deep);f.q.copy(s.turn).multiply(f.restQ)
}
// Parts left on the water move with it too. Only the picture moves, so building and saving still use the calm place.
let floaters=[],floatT=9;
function bobParts(dt){
 if((floatT+=dt)>.5){floatT=0;floaters=objs.filter(o=>o.userData.e[12]?.sea);
  // Something built onto a floating craft floats along.
  if(floaters.length)for(const o of objs){if(o.userData.e[12]?.sea||!SHIP.includes(o.userData.id))continue;const n=floaters.find(q=>q.position.distanceToSquared(o.position)<6);if(n){(o.userData.e[12]||={}).sea=n.userData.e[12].sea;floaters.push(o)}}}
 const seen=new Map();
 for(const o of floaters){
  const e=o.userData.e;if(air&&air.set.includes(o)){delete e[12].sea;o.matrixAutoUpdate=true;floatT=9;continue}if(!o.parent)continue;
  const c=e[12].sea,key=c.join();let m=seen.get(key);
  if(!m){const rel=new V(c[0],c[1],c[2]),w=swell(rel,spaceClock,c[4],c[3],99),at=localAt(rel),back=frame.clone().invert(),up=w.up.clone().applyQuaternion(back),q=back.clone().multiply(w.turn).multiply(frame);
   m=new T.Matrix4().makeTranslation(at.x+up.x*w.h,at.y+up.y*w.h,at.z+up.z*w.h).multiply(new T.Matrix4().makeRotationFromQuaternion(q)).multiply(new T.Matrix4().makeTranslation(-at.x,-at.y,-at.z));seen.set(key,m)}
  o.userData.still=[];o.matrixAutoUpdate=false;o.matrix.compose(o.position,o.quaternion,o.scale).premultiply(m);o.matrixWorldNeedsUpdate=true
 }
}
function swimStep(dt,sea,bottom){
 const go=uiModalOpen()?0:1,fwd=go*((keys.KeyW?1:0)-(keys.KeyS?1:0));
 let want=.75;if(fwd&&Math.abs(pitch)>.3)want=Math.sin(pitch)*fwd*3.6;if(go&&keys.Space)want=3.4;
 vy+=(want-vy)*(1-Math.exp(-dt*3));const top=sea+.32+Math.sin(time*1.7)*.05;
 py=Math.min(Math.max(bottom+.55,py+vy*dt),Math.max(top,py-dt*2.5));if(py>=top)vy=Math.min(vy,0)
}
function underwaterLook(){
 const deep=!moon&&!fly?seaAt(cam.position.x,cam.position.z)-cam.position.y:-1,under=deep>0;
 if(under){sc.fog.density=.055;const k=Math.max(.12,1-deep*.05)*(.25+.75*updateSky.day);sc.fog.color.setRGB(.012*k,.115*k,.15*k);R.setClearColor(sc.fog.color.clone().convertLinearToSRGB());
  for(const w of Object.values(terrainWorlds))w.group.visible=false;for(const g of Object.values(globes))g.visible=false}
 sky.visible=orb.visible=!under;clouds.visible=!under&&G.clouds>0;return under
}
// ---- Electric boats. A boat borrows the propeller plane's driving mode, but stays on the water.
const FLOAT_Y=-.36,cellInfo=e=>e[12]||(e[12]={});
const headingOf=o=>{const d=new V(0,0,-1).applyQuaternion(o.quaternion);return Math.atan2(-d.x,-d.z)};
const chargeOf=set=>{const L=set.filter(isBattery);return {cap:L.reduce((a,o)=>a+cellPower(o),0),now:L.reduce((a,o)=>a+(o.userData.e[12]?.pw??100)*cellSize(o.userData.id),0),L}};
function setCharge(L,total){const each=Math.max(0,total*100/Math.max(1,L.reduce((a,o)=>a+cellPower(o),0)));for(const o of L)cellInfo(o.userData.e).pw=each}
function boatPanel(o,set){
 const n=id=>set.filter(p=>p.userData.id==id).length,add=panel(o,'Electric boat'),helm=set.find(p=>isHelm(p.userData.id)),c=chargeOf(set),motors=set.reduce((a,p)=>a+motorOf(p.userData.id),0),engines=n('electric motor')+n('ship engine');
 const wet=set.every(p=>H(p.position.x,p.position.z)<seaAt(p.position.x,p.position.z)-.38)&&!moon;
 const bad=set.some(p=>p.userData.e[11])?'Deconstruct wrecked parts first':n('boat helm')+n('ship bridge')>1?'Use one helm or bridge':!wet?'A boat has to be in the water':'',W=[];
 if(!motors)W.push(['No electric motor','It only floats']);if(!c.cap)W.push(['No marine battery','The motor has no power']);
 add(set.length+' parts · '+engines+' motor'+(engines==1?'':'s')+(n('recovery crane')?' · recovery crane':''));add('Battery · '+Math.round(c.now/Math.max(1,c.cap)*100)+'%'+(c.now<3?' · it charges near a generator, or with a solar panel':''));
 add('Range on this charge · about '+kmText(Math.round(c.now/(.2*Math.max(1,motors))*13/100)*100));
 warnRows(add,W);if(bad)add(bad);else launchButton(add,'Get in',W,()=>{
  const h0=headingOf(helm),back=new T.Quaternion().setFromAxisAngle(new V(0,1,0),-h0);jet=false;
  air={boat:true,set,anchor:helm,motors,crane:set.find(p=>p.userData.id=='recovery crane')||null,high:helm.userData.id=='ship bridge'?3.25:1.42,solar:n('solar panel'),power:c.now,cap:c.cap,cells:c.L,mass:Math.max(1,set.reduce((a,p)=>a+(BIG_BOAT.includes(p.userData.id)?1.5:.25),0)),throttle:0,speed:0,vertical:0,grounded:true,heading:h0,attitude:0,viewYaw:0,viewPitch:0,bank:0,turn:0,
   offs:set.map(p=>({p,off:p.position.clone().sub(helm.position).applyQuaternion(back),q:back.clone().multiply(p.quaternion)}))};
  pos.x=helm.position.x;pos.z=helm.position.z;yaw=h0;pitch=0;roll=0;vy=0;closeSmelt();airUI.style.display='block';$('airHelp').textContent='W/S drive and reverse · A/D steer · F gets out'+(set.some(p=>p.userData.id=='recovery crane')?' · G lifts a floating craft aboard':'');boatExit.style.display='';hand.visible=false;keys.KeyF=keys.Enter=0
 });packRow(add,set);add('Close',closeSmelt)
}
function boatStep(dt){
 const a=air,go=(keys.KeyW?1:0)-(keys.KeyS?1:0),turn=(keys.KeyA?1:0)-(keys.KeyD?1:0);
 a.throttle+=(go-a.throttle)*(1-Math.exp(-dt*3));if(a.power<=0)a.throttle=0;
 const push=a.throttle*(a.throttle<0?1.4:3.6)*a.motors/Math.sqrt(a.mass);
 a.speed+=(push-a.speed*Math.abs(a.speed)*.0135-a.speed*.05)*dt;a.power=Math.min(a.cap,Math.max(0,a.power-Math.abs(a.throttle)*.2*a.motors*dt+a.solar*.35*updateSky.day*dt));
 a.turn+=(turn-a.turn)*(1-Math.exp(-dt*4));a.heading+=a.turn*.85*Math.max(-1,Math.min(1,a.speed/5))*dt;
 const dx=-Math.sin(a.heading),dz=-Math.cos(a.heading),reach=Math.sign(a.speed||1)*Math.max(...a.offs.map(o=>-o.off.z*Math.sign(a.speed||1)+partHalf(o.p.userData.id)+.2)),wide=Math.max(0,...a.offs.map(o=>BIG_BOAT.includes(o.p.userData.id)?Math.abs(o.off.x)+1.4:0)),shallow=(x,z)=>H(x,z)>seaAt(x,z)-.38;
 const nx=pos.x+dx*a.speed*dt,nz=pos.z+dz*a.speed*dt;
 if(Math.abs(a.speed)>.05&&(shallow(nx+dx*reach,nz+dz*reach)||wide&&[-1,1].some(k=>shallow(nx+dx*reach*.8-dz*wide*k,nz+dz*reach*.8+dx*wide*k))||objs.some(o=>!a.set.includes(o)&&Math.hypot(o.position.x-nx-dx*reach,o.position.z-nz-dz*reach)<(wide?1.6:.9)&&Math.abs(o.position.y-seaAt(nx,nz))<1.6))){if(Math.abs(a.speed)>3)beep(90,.2,'sawtooth',.06);if(Math.abs(a.speed)>1)say('Shallow water. Reverse out');a.speed*=-.25}
 else{pos.x=Math.max(-150,Math.min(150,nx));pos.z=Math.max(-150,Math.min(150,nz))}
 craneInfo(a);const sea=seaAt(pos.x,pos.z),bob=Math.sin(time*1.4)*.05+Math.sin(time*2.3+1)*.025;a.bank+=(a.turn*a.speed*.011-a.bank)*(1-Math.exp(-dt*3));
 const trim=Math.min(.09,Math.max(0,a.speed)*.006)+Math.sin(time*1.1)*.008;poseBoat(a,sea+FLOAT_Y+bob,trim);
 const k=1-Math.exp(-dt*9);a.smoothYaw=(a.smoothYaw||0)+(a.viewYaw-(a.smoothYaw||0))*k;a.smoothPitch=(a.smoothPitch||0)+(a.viewPitch-(a.smoothPitch||0))*k;
 py=sea+bob+a.high;yaw=a.heading+a.smoothYaw;pitch=trim*.6+a.smoothPitch;roll=a.bank*.5;
 if(Math.abs(a.speed)>2&&Math.random()<dt*Math.abs(a.speed)*3){const s=Math.max(...a.offs.map(o=>o.off.z+partHalf(o.p.userData.id)))+.2,p=toInertial(new V(pos.x-dx*s+rnd(-.5,.5),sea+.08,pos.z-dz*s+rnd(-.5,.5)));puff(p,new V(rnd(-1,1),.6,rnd(-1,1)).applyQuaternion(frame),.35,1.1,rnd(.8,1.8),0xeaf6fa,false,.4)}
 $('airRead').textContent='Boat · '+Math.abs(a.speed*3.6).toFixed(0)+' km/h'+(a.speed<-.3?' reverse':'')+' · Battery '+Math.round(a.power/a.cap*100)+'%'+(a.power<=0?' · empty':'');
}
// ---- The recovery crane lifts craft that float in the sea onto the deck, and puts them down on land again. They keep their fuel and their name.
const CRANE_REACH=22,HOLD_MAX=3,holdOf=o=>{const c=cellInfo(o.userData.e);return c.hold=Array.isArray(c.hold)?c.hold:[]};
const holdName=set=>{const e=set.map(o=>o.userData.e).find(e=>e[15]);return e?e[15]:set.length+' part'+(set.length==1?'':'s')};
function craneFind(a){
 let best=null,d0=CRANE_REACH;for(const o of objs){if(a.set.includes(o)||!SHIP.includes(o.userData.id)||BOAT_PARTS.includes(o.userData.id)||!o.userData.e[12]?.sea)continue;const d=Math.hypot(o.position.x-pos.x,o.position.z-pos.z);if(d<d0){d0=d;best=o}}
 if(!best)return null;const set=shipFrom(best).filter(o=>!a.set.includes(o));return set.some(o=>BOAT_PARTS.includes(o.userData.id))?null:set
}
// Dry, fairly level ground near the ship with room for the craft.
function shoreSpot(a,h){
 const R=Math.max(...h.parts.map(p=>Math.hypot(p.p[0],p.p[2])))+1;for(let d=5;d<=45;d+=2)for(let k=0;k<16;k++){const g=a.heading+k*Math.PI/8,x=Math.round(pos.x-Math.sin(g)*d),z=Math.round(pos.z-Math.cos(g)*d);if(Math.abs(x)>145||Math.abs(z)>145)continue;
  const y=[[0,0],[R,0],[-R,0],[0,R],[0,-R]].map(q=>H(x+q[0],z+q[1]));if(Math.min(...y)<seaAt(x,z)+.25||Math.max(...y)-Math.min(...y)>1.4)continue;if(objs.some(o=>Math.hypot(o.position.x-x,o.position.z-z)<R+1.4+partHalf(o.userData.id)))continue;return {x,z,y:Math.max(...y)}}
 return null
}
let craneT=0,craneNow=null;
function craneInfo(a){
 if(!a.crane){craneBtn.style.display='none';return}if(time-craneT<.4&&time>=craneT)return;craneT=time;const hold=holdOf(a.crane),set=hold.length<HOLD_MAX?craneFind(a):null,land=!set&&hold.length?shoreSpot(a,hold.at(-1)):null;
 craneNow=set?{set}:land?{land}:null;craneBtn.style.display='';craneBtn.disabled=!craneNow;craneBtn.textContent=set?'Lift '+holdName(set)+' aboard (G)':land?'Put '+hold.at(-1).name+' ashore (G)':hold.length?hold.length+' of '+HOLD_MAX+' aboard. Sail close to a shore to put '+(hold.length>1?'them':'it')+' down':'Crane: sail close to a floating craft'
}
function useCrane(){
 const a=air;if(!a?.boat||!a.crane)return;craneT=-9;craneInfo(a);const hold=holdOf(a.crane);if(!craneNow)return say(hold.length?'Sail close to a low, dry shore':'No floating craft within '+CRANE_REACH+' m');
 if(craneNow.set){const set=craneNow.set,b=new T.Box3();set.forEach(o=>b.union(shipBox(o)));const c=b.getCenter(new V()).setY(b.min.y),name=holdName(set);
  hold.push({name,parts:set.map(o=>{const e=[...o.userData.e];if(e[12]){e[12]={...e[12]};delete e[12].sea}e[8]=e[9]=null;return {e,p:o.position.clone().sub(c).toArray(),q:o.quaternion.toArray()}})});
  for(const o of set){sc.remove(o);objs.splice(objs.indexOf(o),1);const j=S.placed.indexOf(o.userData.e);if(j>=0)S.placed.splice(j,1)}floatT=9;say(name+' is aboard. Take it to a shore and press G')}
 else{const h=hold.pop(),l=craneNow.land;for(const k of h.parts){const e=k.e,p=vec(k.p).add(new V(l.x,l.y,l.z));e[1]=p.x;e[2]=p.y;e[3]=p.z;e[5]=here;e[8]=globalAt(p.x,p.y,p.z).toArray();e[9]=frame.clone().multiply(new T.Quaternion().fromArray(k.q)).toArray();S.placed.push(e);spawn(e)}say(h.name+' is ashore. You can use it again')}
 play('place');showHold(a.crane);farBaseSig='';baseCache=null;craneT=-9;save()
}
// What lies on the deck, in small if it is long.
function showHold(o){
 const hold=Array.isArray(o.userData.e[12]?.hold)?o.userData.e[12].hold:[],sig=hold.map(h=>h.name+h.parts.length).join();if(o.userData.holdSig===sig)return;o.userData.holdSig=sig;if(o.userData.load)o.remove(o.userData.load);const L=o.userData.load=new T.Group();o.add(L);
 hold.forEach((h,i)=>{const g=new T.Group(),b=new T.Box3();for(const k of h.parts){const m=make(k.e[0]);tiltPart(m,k.e[10]||0);tintShip(m,k.e[7]);m.position.fromArray(k.p);m.quaternion.fromArray(k.q);m.userData={};g.add(m)}b.setFromObject(g);const s=b.getSize(new V()),q=Math.min(1,2.7/Math.max(s.y,.1),.95/Math.max(s.x,s.z,.1));g.scale.setScalar(q);g.rotation.x=-Math.PI/2;g.position.set(-.35+i*.85,1.52+Math.max(s.x,s.z)*q/2,s.y*q/2);L.add(g)})
}
const emptyHold=e=>{for(const h of Array.isArray(e[12]?.hold)?e[12].hold:[])for(const k of h.parts)give(k.e[0],1)};
const craneBtn=document.createElement('button');craneBtn.id='craneBtn';craneBtn.style.cssText='display:none;margin:6px 0 0 6px';craneBtn.onclick=()=>{craneBtn.blur();useCrane()};airUI.appendChild(craneBtn);
function poseBoat(a,y,trim){
 const q=new T.Quaternion().setFromEuler(new T.Euler(trim,a.heading,a.bank,'YXZ')),o0=new V(pos.x,y,pos.z);
 for(const o of a.offs){o.p.position.copy(o.off).applyQuaternion(q).add(o0);o.p.quaternion.copy(q).multiply(o.q)}
}
function storeBoat(a){
 for(const o of a.offs){const e=o.p.userData.e,p=o.p.position;e[1]=p.x;e[2]=p.y;e[3]=p.z;e[8]=globalAt(p.x,p.y,p.z).toArray();e[9]=frame.clone().multiply(o.p.quaternion).toArray()}
 setCharge(a.cells,a.power)
}
function leaveBoat(){
 const a=air;a.bank=0;a.speed=0;poseBoat(a,seaAt(pos.x,pos.z)+FLOAT_Y,0);storeBoat(a);
 for(const o of a.offs){o.p.updateMatrixWorld(true);o.p.userData.box=new T.Box3().setFromObject(o.p)}
 air=0;airUI.style.display='none';boatExit.style.display=craneBtn.style.display='none';hand.visible=hot[sel]=='tool'||CARRIED.includes(hot[sel]);keys.KeyF=keys.Enter=0;
 yaw=a.heading;pitch=0;py=seaAt(pos.x,pos.z)+2.2;vy=0;baseCache=null;save();say('You are out of the boat. Press F to get back in')
}
// Parked batteries fill up near a base that has power, or slowly from a solar panel next to them.
// ---- Power at the base. Machines close together share one network, and cables show who is connected.
const MAKES={6:60,17:120,15:25},USES={5:6,13:4,8:12,16:10,'water pump':8,electrolyzer:25,workshop:30,'shock tower':8,'repair post':6},CRAFT_KW=8,GRID_REACH=22,POLE_REACH=48,CHARGE_REACH=45,BANK=3000;
const powerWord={6:'Steam engine',17:'Generator',15:'Windmill'};
function onGrid(id){return id in MAKES||id in USES||['10','tracking station','power pole','base battery','boat dock'].includes(id)}
// Machines without a screen of their own open the power screen.
function powerUse(id){return id in MAKES||['5','13','power pole','base battery','water pump','shock tower','repair post'].includes(id)}
function powerAt(o){return o.userData.grid?.k||0}
let grids=[],gridSig='',gridT=0,cables=null,cableEnds=[];
const cableMat=new T.LineBasicMaterial({color:0x15191f});
function hangCable(P,A,B){const sagK=Math.min(1.4,A.distanceTo(B)*.045);let last=A;for(let i=1;i<=10;i++){const u=i/10,q=A.clone().lerp(B,u);q.y-=sagK*4*u*(1-u);P.push(last.x,last.y,last.z,q.x,q.y,q.z);last=q}}
const windNow=()=>moon?0:.8+.25*Math.sin(time*.05)+.2*Math.sin(time*.017+1);
function linkGrid(){
 const N=objs.filter(o=>onGrid(o.userData.id)&&!o.userData.e[11]),sig=here+N.map(o=>o.userData.id+o.uuid.slice(0,8)+o.position.x.toFixed(1)+','+o.position.y.toFixed(1)+','+o.position.z.toFixed(1)).join(),S_=objs.filter(o=>['solar panel','solar array'].includes(kin(o.userData.id)));
 if(sig!=gridSig){
  gridSig=sig;const root=N.map((o,i)=>i),find=i=>{while(root[i]!=i)i=root[i]=root[root[i]];return i},E_=[],lines=[];
  for(let i=0;i<N.length;i++)for(let j=0;j<i;j++){const pole=N[i].userData.id=='power pole'||N[j].userData.id=='power pole',d=N[i].position.distanceTo(N[j].position);if(d<(pole?POLE_REACH:GRID_REACH))E_.push([pole?d*.6:d,i,j])}
  // The shortest cables that join everything.
  E_.sort((a,b)=>a[0]-b[0]);for(const [,i,j] of E_){const a=find(i),b=find(j);if(a!=b){root[a]=b;lines.push([N[i],N[j]])}}
  const by=new Map();N.forEach((o,i)=>{const r=find(i);if(!by.has(r))by.set(r,{nodes:[],k:0,make:0,want:0,stored:0,cap:0,flow:0});by.get(r).nodes.push(o);o.userData.grid=by.get(r)});grids=[...by.values()];
  if(cables){sc.remove(cables);cables.geometry.dispose()}
  const P=[],top=o=>o.position.clone().add(new V(0,o.userData.id=='power pole'?4.45:o.userData.id=='boat dock'?1.3:Math.min(2.6,(o.children[0].geometry?.parameters?.height||1.5)+.05),0));
  cableEnds=lines.map(([a,b])=>[top(a),top(b)]);for(const [A,B] of cableEnds)hangCable(P,A,B);
  cables=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(P,3)),cableMat);cables.frustumCulled=false;if(P.length)sc.add(cables)
 }
 for(const g of grids){g.sun=0;g.craft=[]}
 const nearest=(o,r)=>{let best=null,d0=r;for(const n of N){const d=n.position.distanceTo(o.position);if(d<d0){d0=d;best=n}}return best?.userData.grid};
 for(const o of S_){const g=nearest(o,GRID_REACH);if(g)g.sun+=(o.userData.id=='solar array'?30:8*worth(o.userData.id))}
 for(const o of objs)if(isBattery(o)){o.userData.plug=null;if(o.userData.e[12]?.pw<100&&!(air&&air.set.includes(o))){const g=nearest(o,CHARGE_REACH);if(g){o.userData.plug=g;g.craft.push(o)}}}
}
function powerStep(dt){
 if((gridT+=dt)<.5)return;const step=Math.min(gridT,2);gridT=0;linkGrid();
 for(const g of grids){
  g.make=g.sun*Math.max(0,updateSky.day||0);g.want=0;g.cap=0;g.stored=0;const banks=[];
  for(const o of g.nodes){const id=o.userData.id;if(id in MAKES)g.make+=id=='15'?25*windNow():MAKES[id];if(id in USES&&!moon&&(id!='16'||data(o.userData.e).n>0)&&(id!='electrolyzer'||elOf(o).w>0)&&(id!='workshop'||shopOf(o).q.length>0))g.want+=USES[id];if(id=='16'&&moon&&data(o.userData.e).n>0)g.want+=USES[16];if(id=='base battery'){banks.push(o);g.cap+=BANK;g.stored+=cellInfo(o.userData.e).kw||0}}
  g.want+=g.craft.length*CRAFT_KW;const spare=(g.make-g.want)*step,left=Math.max(0,Math.min(g.cap,g.stored+spare));
  g.k=g.want?Math.min(1,(g.make+Math.max(0,g.stored-left)/step)/g.want):g.make>0||g.stored>0?1:0;g.flow=(left-g.stored)/step;g.stored=left;for(const o of banks)o.userData.e[12].kw=left/banks.length
 }
 if(cur?.userData&&$('smelt').style.display=='block'&&$('gridText'))$('gridText').textContent=gridText(cur.userData.grid)
}
// How many machines of each kind run on power right now.
function powered(){const n={5:0,8:0,13:0};for(const g of grids)for(const o of g.nodes)if(o.userData.id in n)n[o.userData.id]+=g.k;return n}
const chargeAt=o=>o.userData.plug?.k||0;
const kw=v=>Math.round(v)+' kW';
function powerNote(o){
 const id=o.userData.id,g=o.userData.grid;if(!g)return 'no power yet';
 if(id=='base battery')return Math.round((o.userData.e[12]?.kw||0)/BANK*100)+'% full'+(g.flow>.5?', charging':g.flow<-.5?', in use':'');
 if(id in MAKES)return 'makes '+kw(id=='15'?25*windNow():MAKES[id]);
 return !g.make&&!g.stored?'no power':g.k>.99?'full power':Math.round(g.k*100)+'% power'
}
function gridText(g){
 if(!g)return 'Not connected yet';const n=new Map(),L=[];for(const o of g.nodes)n.set(o.userData.id,(n.get(o.userData.id)||0)+1);const many=(id,x)=>n.get(id)+' × '+NAME(id)+(x?' · '+x:'');
 L.push('Made · '+kw(g.make)+'     Needed · '+kw(g.want));
 L.push(!g.want?(g.make?'Nothing uses the power yet. Put an auto miner, sawmill or refinery close by':'Nothing makes power here'):g.k>.99?'Everything runs at full power':g.make||g.stored?'Too little power: machines get '+Math.round(g.k*100)+'% of it. Add a generator, windmill or solar panels':'No power: machines run at their basic speed. Add a windmill, steam engine or generator close by');
 if(g.cap)L.push('Stored · '+Math.round(g.stored/g.cap*100)+'% of '+g.cap/BANK+' batter'+(g.cap>BANK?'ies':'y')+(g.flow>.5?g.stored<g.cap-1?' · full in '+clock((g.cap-g.stored)/g.flow):'':g.flow<-.5?' · lasts '+clock(g.stored/-g.flow):''));
 else if(g.make>g.want+5)L.push('A base battery would save the '+kw(g.make-g.want)+' left over');
 L.push('');for(const id in MAKES)if(n.get(id))L.push(many(id,'makes '+kw(n.get(id)*(id==15?25*windNow():MAKES[id]))));if(g.sun)L.push('Solar panels · make '+kw(g.sun*(updateSky.day||0))+(updateSky.day<.2?' (night)':''));
 for(const id in USES)if(n.get(id))L.push(many(id,'uses '+kw(id==16?g.nodes.filter(o=>o.userData.id=='16'&&data(o.userData.e).n>0).length*10:n.get(id)*USES[id])));if(g.craft.length)L.push(g.craft.length+' × vehicle battery · uses '+kw(g.craft.length*CRAFT_KW)+' to charge');
 if(n.get('power pole'))L.push(many('power pole'));L.push('');L.push('Machines connect by themselves up to '+GRID_REACH+' m apart. A power pole reaches '+POLE_REACH+' m.');return L.join('\n')
}
function openPower(o){linkGrid();const add=panel(o,NAME(o.userData.id)+' · Power'),t=add('');t.id='gridText';t.style.whiteSpace='pre-line';t.textContent=gridText(o.userData.grid);if(isMaker(o.userData.id))pipeRows(o,()=>openPower(o));add('Close',closeSmelt)}
function powerChip(){let m=0,w=0,c=0,s=0,any=false,low=false;for(const g of grids){m+=g.make;w+=g.want;c+=g.cap;s+=g.stored;if(g.make||g.stored)any=true;if(g.want&&g.k<.99&&(g.make||g.stored))low=true}
 return any?` <span title="Power made and needed"><i style="background:${low?'#ff6a4a':'#ffe14a'}"></i>Power <b>${Math.round(m)} / ${Math.round(w)} kW${c?' · '+Math.round(s/c*100)+'%':''}</b></span>`:''}
// ---- The boat dock builds ready boats in the water next to it, and charges them when it has power.
const BOATS=[['Small boat','quick and cheap',[['boat bow',0,-2],['boat helm',0,-1],['marine battery',0,0],['electric motor',0,1]]],
 ['Long-range boat','three batteries and a solar panel each side',[['boat bow',0,-3],['boat hull',0,-2],['boat helm',0,-1],['marine battery',0,0],['marine battery',0,1],['marine battery',0,2],['electric motor',0,3],['solar panel',-1,1],['solar panel',1,1]]],
 ['Speedboat','three motors',[['boat bow',0,-2],['boat helm',0,-1],['marine battery',0,0],['marine battery',0,1],['electric motor',-1,1],['electric motor',0,2],['electric motor',1,1]]],
 ['Cargo ship','15 m long, with a wide deck you can build on',[['ship bow',0,-6],['ship hull',0,-3],['ship hull',0,0],['ship bridge',0,3],['ship engine',0,6]]],
 ['Recovery ship','its crane lifts craft and wreckage out of the sea',[['ship bow',0,-6],['ship hull',0,-3],['recovery crane',0,0],['ship bridge',0,3],['ship engine',0,6]]]];
const deepAt=(x,z,d=.62)=>Math.abs(x)<150&&Math.abs(z)<150&&H(x,z)<seaAt(x,z)-d;
function aimDock(p){
 if(moon||seaAt(p.x,p.z)<-1e3||H(p.x,p.z)>seaAt(p.x,p.z)+.7)return null;
 let best=null,most=0;for(let i=0;i<8;i++){const a=i*Math.PI/4;let n=0;for(let d=4;d<=16;d+=1.5)if(deepAt(p.x-Math.sin(a)*d,p.z-Math.cos(a)*d))n++;if(n>most){most=n;best=a}}
 return most<4?null:best+rot
}
function boatCost(kit){const c={},left={...S.items};for(const [id] of kit){if(left[id]>0){left[id]--;continue}for(const k in PARTS[id])c[k]=(c[k]||0)+PARTS[id][k]}return c}
// The nearest free water with room for the whole boat, in front of the dock first. Open water ahead of the bow counts more than being near, so a boat in a river starts along it.
function boatSpot(o,kit){
 const a0=headingOf(o),big=kit.some(k=>BIG_BOAT.includes(k[0])),free=(id,x,z)=>deepAt(x,z)&&(!BIG_BOAT.includes(id)||[[-1.4,-1.4],[1.4,-1.4],[-1.4,1.4],[1.4,1.4]].every(q=>deepAt(x+q[0],z+q[1],.5)));let best=null,d0=1e9;
 for(let d=big?9:3;d<=(big?100:45);d+=big?3:1.5)for(const q of [0,.5,-.5,1,-1,1.6,-1.6,2.4,-2.4,3.1]){const cost=d+Math.abs(q)*5;if(cost>=d0)continue;const a=a0+q,cx=Math.round(o.position.x-Math.sin(a)*d),cz=Math.round(o.position.z-Math.cos(a)*d);
  for(const t of [0,1,-1,2]){const r=Math.round(a/(Math.PI/2))*Math.PI/2+t*Math.PI/2,s=Math.round(Math.sin(r)),c=Math.round(Math.cos(r)),at=kit.map(([id,x,z])=>[id,cx+x*c+z*s,cz-x*s+z*c]);
   if(at.every(p=>free(p[0],p[1],p[2]))&&deepAt(cx-s*(big?14:7),cz-c*(big?14:7),.5)&&!objs.some(k=>at.some(p=>Math.hypot(k.position.x-p[1],k.position.z-p[2])<(big?k==o?5:3.4:k==o?3.6:1.8)))){let ahead=3;while(ahead<20&&deepAt(cx-s*ahead,cz-c*ahead,.5)&&!objs.some(k=>k!==o&&Math.hypot(k.position.x-cx+s*ahead,k.position.z-cz+c*ahead)<2.2))ahead++;const all=cost+(20-ahead)*3+t*t*.1;if(all<d0){best={at,r};d0=all}}}}
 return best
}
function buildAt(o,name,kit){
 const c=boatCost(kit);if(!can(c))return say('Needs '+need(c));const s=boatSpot(o,kit);if(!s)return say('No room for this boat nearby. It needs open, deep water');pay(c);
 for(const [id,x,z] of s.at){if(S.items[id]>0)S.items[id]--;const e=[id,x,seaAt(x,z)+FLOAT_Y,z,s.r,here];if(paintColor){e[6]=null;e[7]=paintColor}if(id=='marine battery'||id=='ship engine')e[12]={pw:100};S.placed.push(e);spawn(e)}
 closeSmelt();gridT=1;save();bar();play('bell');say(name+' built. Go to it and press F to get in')
}
// ---- A whole Starship, put together on a launch pad.
const SHIP_ONLY=[['starship engines',0],['starship tank',2],['starship tank',6],['starship nose',10]],BOOSTER=[['booster engines',0],['wide methalox tank',2],['wide methalox tank',6],['wide methalox tank',10],['wide probe core',14],['grid fins',15],['wide decoupler',16],...[[1.5,0],[-1.5,0],[0,1.5],[0,-1.5]].map(([x,z])=>['landing leg',0,x,z,Math.atan2(-x,-z)])];
const PAD_CRAFT=[['Starship with its booster','29 m tall, flies to orbit, and both parts land again',[...BOOSTER,...SHIP_ONLY.map(([id,y])=>[id,y+16.4])]],['Starship alone','13 m tall, for hops, or for the Moon and other light worlds',SHIP_ONLY],['Booster alone','16 m tall, to carry your own upper stage',BOOSTER]];
function padTop(o){let y=o.position.y;o.updateMatrixWorld(true);ray.set(new V(o.position.x+.6,o.position.y+30,o.position.z+.6),new V(0,-1,0));ray.far=60;const h=ray.intersectObject(o,true).filter(h=>h.object.visible&&h.point.y<o.position.y+2)[0];ray.far=5;return h?Math.max(y,h.point.y):y}
function buildOnPad(o,name,kit){
 const c=boatCost(kit);if(!can(c))return say('Needs '+need(c));const y0=padTop(o),x0=o.position.x,z0=o.position.z;
 const boxes=kit.map(([id,y,x=0,z=0])=>partBoxAt(id,new V(x0+x,y0+y,z0+z),0,new T.Quaternion()).expandByScalar(-.02));if(objs.some(q=>q!==o&&(SHIP.includes(q.userData.id)||padBlock(q.userData.id))&&boxes.some(b=>b.intersectsBox(shipBox(q)))))return say('Something already stands on this pad. Launch it or pack it up first');
 pay(c);for(const [id,y,x=0,z=0,t=0] of kit){if(S.items[id]>0)S.items[id]--;const e=[id,x0+x,y0+y,z0+z,t,here];if(paintColor){e[6]=null;e[7]=paintColor}S.placed.push(e);spawn(e)}
 closeSmelt();save();bar();play('bell');say(name+' is ready. Aim at it and press F for the flight check')
}
function openPad(o){
 const add=panel(o,'Launch pad');add('Build your own craft here piece by piece, or put together a whole one. Parts in your bag are used first.');
 for(const [name,text,kit] of PAD_CRAFT){const lock=kit.find(k=>!unlocked(k[0])),c=boatCost(kit),b=add(name+' · '+text+(lock?' · research '+(Object.hasOwn(STAR_NEEDS,lock[0])?TECH[starTech[STAR_NEEDS[lock[0]]]][0].toLowerCase():'heavier rockets')+' first':Object.keys(c).length&&!SB?' · '+need(c):''),()=>buildOnPad(o,name,kit));b.disabled=!!lock||!can(c)}
 add('It flies on methalox, which an oil refinery makes from fuel and stone.');add('Close',closeSmelt)
}
function openDock(o){
 const add=panel(o,'Boat dock');add('Choose a boat. It is put together in the water next to the dock, fully charged. Parts in your bag are used first.');
 for(const [name,text,kit] of BOATS){const c=boatCost(kit),lock=!SB&&kit.some(k=>!unlocked(k[0])&&!(S.items[k[0]]>0)),b=add(name+' · '+text+(lock?' · research the steam engine and the computer first':Object.keys(c).length&&!SB?' · '+need(c):''),()=>buildAt(o,name,kit));b.disabled=lock||!can(c)}
 add('Charging boats here · '+powerNote(o));add('Close',closeSmelt)
}
function chargeParked(dt){
 for(const o of objs){if(!isBattery(o)||o.userData.e[12]?.pw==null||o.userData.e[12].pw>=100||air&&air.set.includes(o))continue;
  const near=(ids,r)=>objs.some(k=>ids.includes(k.userData.id)&&k.position.distanceTo(o.position)<r);
  const rate=2.5*chargeAt(o)+(near(['solar panel','solar array','probe solar panel','radial solar panel'],7)?.5*updateSky.day:0);if(rate)o.userData.e[12].pw=Math.min(100,o.userData.e[12].pw+rate*dt)}
}
// ---- Fuel, power and heat shields stay in the vehicle. They are stored on its parts while it is parked.
// Fuel that no longer fits in a parked craft's tank goes back to the bag.
for(const e of S.placed||[]){const c=e[12],t=tankSpec[e[0]];if(c&&t&&c.fuel>t.cap){const k=c.prop||'fuel';S.inv[k]=(S.inv[k]||0)+c.fuel-t.cap;c.fuel=t.cap}}
const DEPOT_RANGE=60,tankOf=id=>tankSpec[id]&&tankSpec[id].fuel!='solid'?tankSpec[id]:null;
const nearDepot=set=>Net.on&&mateDepot(set)||objs.some(o=>['8','10'].includes(o.userData.id)&&set.some(p=>p.position.distanceTo(o.position)<DEPOT_RANGE));
// Fresh boosters come loaded with propellant from your bag. Burnt ones get a new load at a launch pad or refinery.
function loadSolids(set,ready){const c={wood:0,stone:0};let empty=0;for(const o of solidsOf(set)){const s=SOLIDS[o.userData.id],h=o.userData.e[12]?.grain??(o.userData.e[12]?.flown?1:0),fill=ready?1:h;o.userData.grain=fill;if(fill>h){c.wood+=Math.round(s.wood*(fill-h));c.stone+=Math.round(s.stone*(fill-h))}if(fill<=0)empty++}return {c,empty}}
function parkedState(set,prop){
 let fuel=0,pw=0,cells=0,abl=0,shields=0,flown=0;
 for(const o of set){const id=o.userData.id,c=o.userData.e[12]||{};flown=Math.max(flown,c.flown||0);
  if(tankOf(id)&&c.fuel>0&&(c.prop||'fuel')==prop)fuel+=c.fuel;if(isBattery(o)){cells+=cellSize(id);pw+=(c.pw??100)*cellSize(id)}if(isShield(o)){const n=shieldOf(id);shields+=n;abl+=n*(c.abl??100)}}
 const depot=nearDepot(set),load=depot||!flown&&!moon;
 return {fuel,power:depot?cells*100:pw,cap:cells*100,ablator:depot?shields*100:abl,shields,flown,depot,load}
}
function storeState(f,e,id){
 const c={};if(f.unguided){return}const flown=(f.flown||0)+(f.phase=='Pad'?0:1);if(flown)c.flown=flown;
 if(tankOf(id)&&tankOf(id).fuel==(f.propellant||'fuel')){c.fuel=f.tank?f.fuel*tankSpec[id].cap/f.tank:0;c.prop=f.propellant||'fuel'}
 if(SOLIDS[id]){const o=f.set.find(o=>o.userData.id==id&&!o.userData.told);if(o){o.userData.told=true;if(grainOf(o)<1)c.grain=+grainOf(o).toFixed(3)}}
 if(isCell(id))c.pw=f.capacity?Math.max(0,f.power)*100/f.capacity:0;
 if(shieldOf(id))c.abl=f.shields?(f.ablator||0)/f.shields:0;
 if(Object.keys(c).length)e[12]=c
}
const NO_LOAD=moonHere=>'No fuel supply here. Place a launch pad or oil refinery within '+DEPOT_RANGE+' m'+(moonHere?'':', or transfer fuel from another ship');
// The delta-v calculator: what each stage gives, and which trips that is enough for. It follows the fuel slider.
function dvBox(set,prop,trips=true){
 const box=document.createElement('div'),stages=stagesOf(set,prop),s0=stages[0],w=WORLDS[here];box.className='dvbox';$('smelt').appendChild(box);
 return load=>{const L=dvOf(stages,load),all=sumUp(L),costs=trips?tripCosts(w,s0.thrust/(s0.dry+load*s0.k)/(w.mu/w.r/w.r)).filter(([n])=>WORLDS.every(k=>worldKnown(k.name)||!n.includes(k.name))):[];box.innerHTML='<b>Delta-v · '+Math.round(all)+' m/s</b>'+(L.filter(v=>v>=1).length>1?'<small>'+L.map((v,i)=>'Stage '+(i+1)+': '+Math.round(v)).join(' · ')+'</small>':'')+costs.map(([n,c])=>'<span class="'+(all>=c?'yes':'no')+'"><i>'+(all>=c?'✓':'✗')+'</i>'+n+'<em>'+Math.ceil(c/5)*5+'</em></span>').join('')+(trips?'<small>About how many m/s each trip takes from here</small>':'')}
}
// Adds the propellant slider to a flight check, and returns what the choice costs.
function fuelRow(add,st,prop,capacity,on){
 const have=Math.min(capacity,st.fuel),max=st.load?Math.min(capacity,have+(SB?capacity:Math.floor(S.inv[prop]*10)/10)):have;let load=max;
 if(st.flown)add('Flown '+st.flown+(st.flown>1?' times':' time')+' · '+(st.depot?'refuelled and serviced here':'no launch pad or refinery nearby, so it flies on what is left'));
 if(max>have+.05){
  const row=document.createElement('div'),label=document.createElement('label'),slider=document.createElement('input'),show=()=>label.textContent='Fuel at launch · '+load.toFixed(1)+' / '+capacity+(have>.05?' · '+have.toFixed(1)+' already in the tanks':'');
  slider.type='range';slider.min=have;slider.max=max;slider.step='0.1';slider.value=max;slider.style.width='90%';slider.oninput=()=>{load=Number(slider.value);show();on?.(load)};show();row.append(label,slider);$('smelt').appendChild(row)
 }else add('Fuel in the tanks · '+have.toFixed(1)+' / '+capacity);
 on?.(load);return {total:()=>load,pay:()=>{if(!SB)S.inv[prop]=Math.max(0,S.inv[prop]-Math.max(0,load-have))},max}
}
// ---- Moving fuel and power between two vehicles that are close together.
const HOSE=12,propOf=f=>{const t=f.set.map(o=>tankOf(o.userData.id)).find(Boolean);return t?t.fuel:null},gapTo=(f,v)=>Math.max(0,f.p.distanceTo(v.p)-f.size-v.size);
function transferPartner(f){return vehicles.filter(v=>v!==f&&v.kind!='eva'&&!v.unguided&&gapTo(f,v)<=HOSE&&f.v.distanceTo(v.v)<3).sort((a,b)=>gapTo(f,a)-gapTo(f,b))[0]}
function openTransfer(){
 if(!canControl()||Net.on&&mateTransfer(fly))return;const f=fly,v=transferPartner(f);
 if(!v){const n=vehicles.filter(o=>o!==f&&o.kind!='eva').sort((a,b)=>gapTo(f,a)-gapTo(f,b))[0];closeSmelt();notify(n&&gapTo(f,n)<3000?'Too far or too fast for a transfer · '+n.name+' is '+kmText(gapTo(f,n))+' away, get within '+HOSE+' m and under 3 m/s':'No vehicle nearby to share with');return}
 const add=panel(null,'Transfer with '+v.name),same=propOf(f)&&propOf(f)==propOf(v),name=propOf(f);
 const move=(a,b,k,cap,n)=>{const q=Math.max(0,Math.min(n,a[k],b[cap]-b[k]));a[k]-=q;b[k]+=q;if(k=='fuel')b.propellant=a.propellant||'fuel';save();openTransfer();notify(q<.05?(a[k]<.05?a.name+' has none left':b.name+' is full'):'Moved '+q.toFixed(1)+' '+(k=='fuel'?name:'power')+' to '+b.name)};
 if(same){add(name[0].toUpperCase()+name.slice(1)+' · '+f.name+' '+f.fuel.toFixed(1)+'/'+f.tank+' · '+v.name+' '+v.fuel.toFixed(1)+'/'+v.tank);
  add('Give 10 '+name,()=>move(f,v,'fuel','tank',10));add('Give as much as fits',()=>move(f,v,'fuel','tank',1e9));add('Take 10 '+name,()=>move(v,f,'fuel','tank',10));add('Take as much as fits',()=>move(v,f,'fuel','tank',1e9))}
 else add(propOf(f)&&propOf(v)?'These ships use different propellants':'Both vehicles need a tank to move fuel');
 if(f.capacity&&v.capacity){add('Power · '+f.name+' '+Math.round(f.power)+'/'+f.capacity+' · '+v.name+' '+Math.round(v.power)+'/'+v.capacity);add('Give 25 power',()=>move(f,v,'power','capacity',25));add('Take 25 power',()=>move(v,f,'power','capacity',25))}
 else add('Both vehicles need a battery to move power');
 cargoRows(f,v,add);
 add('Close',closeSmelt)
}
// ---- Reusable stages.
// A dropped stage with a probe or guidance core, a battery, an engine and fuel lands itself. One with a parachute floats down.
function recoverStep(f,b,step){
 if(f.fuel<=0||f.power<=0||!f.engines){if(f.chutes&&!f.chute&&airy(b))f.chute='armed';f.engineThrottle=0;return}
 weigh(f);f.auto='land';autopilot(f,b,step);const want=f.fuel>0?f.throttle:0,used=Math.min(f.fuel,want*f.burnRate*step);f.engineThrottle=want;f.fuel=drained(f.fuel-used);
 f.v.addScaledVector(new V(0,0,-1).applyQuaternion(f.q),f.accel*want*step)
}
const legs=f=>f.set.filter(o=>o.userData.id=='landing leg');
const softLimit=f=>6.5+(f.legK<.5?0:Math.min(4,legs(f).length))+(f.set.some(o=>o.userData.id=='starship engines')?3:0);
const hasGear=f=>f.set.some(o=>o.userData.leg||o.userData.strut);
// Legs and wheels fold away in flight and come out for landing. H overrides that, but nobody lands on folded wheels by accident.
function gearOut(f){
 if(f.phase!='Flight'||f.rolling){f.gear=null;return true}
 const t=f.t??spaceClock,b=bodyState(bodyNameAt(f.p,t),t),up=f.p.clone().sub(b.p),d=up.length();up.multiplyScalar(1/d);
 const agl=f.agl??(d-b.r<PEAKS?d-b.r-groundHeight(b,up):1e6),rel=f.v.clone().sub(b.v),vr=rel.dot(up);
 if(f.gear===false){if(agl>(f.plane?14:30)||vr>=0)return false;f.gear=null;if(f===fly)notify('Low over the ground, so the landing gear came out by itself');return true}
 return f.gear===true||agl<12||agl<70&&vr<1&&(!f.plane||rel.length()<95)
}
function toggleGear(){
 const f=fly;if(!f||!canControl())return;if(!hasGear(f)){notify('This craft has no landing gear or legs');return}
 if(f.phase!='Flight'||f.rolling){notify('The landing gear stays out on the ground');return}
 f.gear=!gearOut(f);beep(f.gear?170:230,.25,'sawtooth',.025);notify(f.gear?'Landing gear out':'Landing gear folded')
}
function poseVehicle(f){
 if(f.geared??=hasGear(f))f.gearOut=gearOut(f);const out=f.gearOut;f.legK=(f.legK??(out?1:0))+((out?1:0)-(f.legK??0))*.06;
 for(const o of f.set){const l=o.userData.leg;if(l)l.rotation.x=(1-f.legK)*2.35;const w=o.userData.strut;if(w)w.rotation.x=(1-f.legK)*1.5;const F=o.userData.fins;if(F)for(const x of F)x.rotation.z+=((f.belly&&f.phase=='Flight'?x.userData.s*(.55+.18*Math.sin((f.t||0)*1.9+x.userData.n)):0)-x.rotation.z)*.12;const p=o.userData.flap;if(p){const k=brakesOut(f)?1:0;p.rotation.x+=(-k*1.05-p.rotation.x)*.08}
  const fl=o.userData.flame;if(fl&&f!==fly){const on=!SOLIDS[o.userData.id]&&f.recover&&f.phase=='Flight'&&f.engineThrottle>.03&&!o.userData.idle&&!(f.choked&&o.userData.id=='jet engine');setPlume(fl,on?f.engineThrottle:0,on?airDensity(nearBody(f),f.agl||0):0)}}
 if(f!==fly&&f.recover&&f.phase=='Flight'&&f.engineThrottle>.04&&f.agl<40&&!paused)jetWash(f,nearBody(f),Math.min(.05,Math.max(0,performance.now()/1000-(f.washAt||1e12))));f.washAt=performance.now()/1000
}
// Takes a whole parked craft apart in one go.
function packCraft(set){
 let fuel=0;for(const o of set){const e=o.userData.e,c=e[12];emptyHold(e);if(c&&c.fuel>0){fuel+=c.fuel;if(!SB)S.inv[c.prop||'fuel']+=c.fuel}sc.remove(o);const i=objs.indexOf(o);if(i>=0)objs.splice(i,1);const j=S.placed.indexOf(e);if(j>=0)S.placed.splice(j,1);give(o.userData.id,1)}
 closeSmelt();baseCache=null;farBaseSig='';save();bar();say('Packed '+set.length+' parts into your bag'+(fuel>.5?' and drained '+Math.round(fuel)+' fuel':''))
}
// Outside view for boats and propeller planes.
function followCamera(){
 const a=air;if(!a.boat){a.home||=a.set.map(p=>({p,pos:p.position.clone(),q:p.quaternion.clone()}));
  if(!a.offs){const back=new T.Quaternion().setFromAxisAngle(new V(0,1,0),-headingOf(a.anchor)),o=a.anchor.position.clone();a.offs=a.set.map(p=>({p,off:p.position.clone().sub(o).applyQuaternion(back),q:back.clone().multiply(p.quaternion)}))}
  a.set.forEach(p=>p.visible=true);airCab.visible=false;poseBoat(a,py-1.7,a.attitude)}
 const y=a.heading+(a.smoothYaw||0),p=(a.smoothPitch||0)-.24,d=(a.boat?a.high>2?15:6.5:9)*Math.max(.5,zoom.o);cam.rotation.set(p,y,0);
 cam.position.set(pos.x+Math.sin(y)*Math.cos(p)*d,py-Math.sin(p)*d+.2,pos.z+Math.cos(y)*Math.cos(p)*d);
 cam.position.y=Math.max(cam.position.y,Math.max(H(cam.position.x,cam.position.z),seaAt(cam.position.x,cam.position.z))+.6)
}
let packArmed=0;
function packRow(add,set){const b=add('Pack into bag · '+set.length+' parts',()=>{if(performance.now()-packArmed>3000){packArmed=performance.now();const el=[...$('smelt').querySelectorAll('button')].find(x=>x.textContent.startsWith('Pack into bag'));if(el)el.textContent='Press again to take it all apart';return}packArmed=0;packCraft(set)})}
// Gravity and orbits have changed between versions, and a planet can move when mods are switched. Craft saved before that keep their paths: around Earth they get the matching speed, and near the Moon, another planet or the station they move along with it.
const skyOf=m=>[m.far,m.w.mu,m.k,m.l,m.w.soi];
function carryOrbits(list,shards){
 const mu0=(S.gravE||9.8)*E.r**2,was=m=>S.sky?.[m.w.name]||(S.sky?null:m.w===M?[6e4,1.62*M.r**2,1,0,12000]:m.w.was?[m.w.was,m.w.mu,m.k,m.l,m.w.was*Math.pow(m.w.mu/E.mu,.4)]:null),moved=MOVERS.map(m=>[m,was(m)]).filter(x=>x[1]);
 if(mu0===E.mu&&moved.every(([m,o])=>skyOf(m).every((v,i)=>Math.abs(v-o[i])<1e-6*Math.max(1,Math.abs(v)))))return;const q=Math.sqrt(E.mu/mu0),Z=new V(0,0,1),R=E.r+STATION_ALT;
 const at=([far,mu,k,l],ph,mE,t)=>{const n=Math.sqrt((mE+mu)/far**3),a=t*n+ph,c=Math.cos(a)*far,s=Math.sin(a)*far;return [new V(c,s*k,s*l),new V(-s*n,c*n*k,c*n*l)]};
 const move=(p,v,t)=>{
  for(const [m,o] of moved){const a=at(o,m.ph,mu0,t);if(p.distanceTo(a[0])<o[4]){const b=at(skyOf(m),m.ph,E.mu,t);p.sub(a[0]).add(b[0]);v.sub(a[1]).multiplyScalar(Math.sqrt(m.w.mu/o[1])).add(b[1]);return}}
  v.multiplyScalar(q);const w0=Math.sqrt(mu0/R**3),a0=t*w0+1.2;if(p.distanceTo(new V(R*Math.cos(a0),R*Math.sin(a0),0))<3000){const turn=t*w0*(q-1);p.applyAxisAngle(Z,turn);v.applyAxisAngle(Z,turn)}
 };
 for(const d of list)try{if(d.phase!='Flight'||d.moored)continue;const p=vec(d.p),v=vec(d.v);move(p,v,d.t??spaceClock);d.p=p.toArray();d.v=v.toArray();d.node=d.trip=null}catch(e){}
 for(const a of shards)if(Array.isArray(a)&&a.length==8&&a.every(Number.isFinite)){const p=new V(a[0],a[1],a[2]),v=new V(a[3],a[4],a[5]);move(p,v,spaceClock);a.splice(0,6,p.x,p.y,p.z,v.x,v.y,v.z)}
}
if(S.grown)delete S.grown;else carryOrbits(S.vehicles,Array.isArray(S.shards)?S.shards:[]);S.gravE=E.g;S.sky=Object.fromEntries(MOVERS.map(m=>[m.w.name,skyOf(m)]));
for(const d of S.vehicles){const n=spaceRoot.children.length,m=vehicles.length;try{unpackVehicle(d)}catch(e){console.error(e);while(spaceRoot.children.length>n)spaceRoot.remove(spaceRoot.children[spaceRoot.children.length-1]);vehicles.length=Math.min(vehicles.length,m);Recover.put(S,'craft',d,e.message)}}
if(Array.isArray(S.shards))for(const d of S.shards.slice(-220))if(Array.isArray(d)&&d.length==8&&d.every(Number.isFinite))addShard({x:d[0],y:d[1],z:d[2]},{x:d[3],y:d[4],z:d[5]},d[6],d[7],0);
fly=vehicles.find(v=>v.id===S.activeVehicle)||0;if(fly){aimView(fly);if(!fly.auto)fly.throttle=fly.engineThrottle=0;flightUI.style.display='block'}
updateSpaceRoot();syncTrees();
let deconstruct=false;setTimeout(()=>{barReady=true;bar()});
const outline=new T.BoxHelper(new T.Object3D(),0xffb84d);outline.visible=false;sc.add(outline);
// R turns a part like a compass needle, V tips it over, Shift+V rolls it around its own length. Each press is an eighth of a turn.
function nextTurn(t,spin){const n=Math.round(leanOf(t)/(Math.PI/4)),s=spinOf(t);return (spin?n:(n+1)%8)*Math.PI/4+(spin?(s+1)%8:s)*10}
function turnText(t){const n=Math.round(leanOf(t)/(Math.PI/4)),s=spinOf(t);return (n==0?'Upright':n==4?'Upside down':n%4==2?'On its side':'Tipped '+(n<4?n*45:360-n*45)+'°')+(s?' · rolled '+s*45+'°':'')}
function toggleTilt(spin=false){
 if(!ghost||!SHIP.includes(hot[sel]))return;
 turnPart(spin?'s':'x');say(turnText(tilt))
}
for(const [t,k] of [['Up','Space'],['Down','KeyC']]){const b=document.createElement('button');b.textContent='Jet '+t.toLowerCase();b.className='jetBtn';b.onpointerdown=()=>keys[k]=1;b.onpointerup=b.onpointerleave=b.onpointercancel=()=>keys[k]=0;$('act').appendChild(b)}
// The guide for turning the part you hold: three rings around it, and a button in the same colour for each.
const TURNS=[['R','Turn',0x2f8cff,()=>turnPart('y')],['V','Tip over',0xff8a1c,()=>turnPart('x')],['Shift V','Roll',0x2fdc6a,()=>turnPart('s')],['T','Straighten',0xffffff,()=>straighten()],['L','Off the grid',0xffd45a,()=>toggleLoose()]];
const turnBox=document.createElement('div');turnBox.id='turnBox';turnBox.className='p';turnBox.style.display='none';{const h=document.createElement('b');turnBox.append(h);for(const [key,name,color,fn] of TURNS){const b=document.createElement('button'),k=document.createElement('kbd');k.textContent=key;b.append(k,name);b.style.setProperty('--ring','#'+color.toString(16).padStart(6,'0'));b.onclick=()=>{b.blur();fn()};turnBox.append(b)}}document.body.appendChild(turnBox);
const turnRings=new T.Group();turnRings.visible=false;sc.add(turnRings);let turnFlash=[0,0,0];
{const line=c=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:.9,depthTest:false,depthWrite:false,fog:false,toneMapped:false});
 // Each ring lies flat, so it turns around the upright line through its middle.
 for(let i=0;i<3;i++){const g=new T.Group(),m=line(TURNS[i][2]),a=new T.Mesh(new T.TorusGeometry(1,.03,8,56,Math.PI*1.7).rotateX(Math.PI/2),m),c=new T.Mesh(new T.ConeGeometry(.1,.24,12).rotateX(-Math.PI/2),m);c.position.set(1,0,-.02);a.renderOrder=c.renderOrder=20;g.add(a,c);g.userData.m=m;turnRings.add(g)}
 const g=new T.Group(),m=line(0xffffff),a=new T.Mesh(new T.CylinderGeometry(.022,.022,1,8).translate(0,.5,0),m),c=new T.Mesh(new T.ConeGeometry(.07,.18,12),m);c.position.y=1.05;a.renderOrder=c.renderOrder=20;g.add(a,c);turnRings.add(g)}
const turnable=()=>!!ghost&&!fly&&!air&&!mapOpen&&SHIP.includes(hot[sel]);
function turnPart(axis,back=1){
 if(!ghost)return;if(axis=='y'){rot+=back*Math.PI/(loose?24:4);turnFlash[0]=1}else{if(!SHIP.includes(hot[sel]))return;for(let i=0;i<(back<0?7:1);i++)tilt=nextTurn(tilt,axis=='s');tiltPart(ghost,tilt);turnFlash[axis=='s'?2:1]=1}turnUI()
}
function straighten(){if(!ghost)return;rot=0;if(SHIP.includes(hot[sel])){tilt=0;tiltPart(ghost,0)}turnUI();say('Straight again')}
function turnUI(){const on=turnable();turnBox.style.display=on?'':'none';if(on){turnBox.firstChild.textContent=turnText(tilt);const b=turnBox.lastElementChild;b.lastChild.textContent=loose?'Off the grid: on':'Off the grid: off';b.classList.toggle('go',loose)}}
function turnGuide(dt){
 const on=turnable()&&ghost.visible&&!uiModalOpen();turnRings.visible=on;for(let i=0;i<3;i++)turnFlash[i]=Math.max(0,turnFlash[i]-dt*1.6);if(on!=(turnBox.style.display!='none')&&!turnable())turnUI();if(!on)return;
 const id=hot[sel],h=partH(id),own=new T.Quaternion().setFromAxisAngle(new V(0,1,0),ghost.rotation.y),lean=own.clone().multiply(turnQ(tilt)),size=Math.max(partHalf(id),h/2)+.22,[yaw_,tip,roll_,top]=turnRings.children;
 turnRings.position.copy(ghost.position);turnRings.position.y+=h/2;yaw_.quaternion.set(0,0,0,1);tip.quaternion.copy(own).multiply(new T.Quaternion().setFromAxisAngle(new V(0,0,1),-Math.PI/2));roll_.quaternion.copy(lean);top.quaternion.copy(lean);
 yaw_.scale.setScalar(size*1.12);tip.scale.setScalar(size);roll_.scale.setScalar(partHalf(id)+.12);top.scale.setScalar(h/2+.35);[yaw_,tip,roll_].forEach((g,i)=>g.userData.m.opacity=.72+.28*turnFlash[i])
}
const deconButton=$('xb');deconButton.textContent='Deconstruct';deconButton.title='Toggle deconstruction (Z)';
function toggleDeconstruct(){
 if(fly||air)return;deconstruct=!deconstruct;deconButton.textContent=deconstruct?'Deconstruct ON':'Deconstruct';
 deconButton.style.borderColor=deconstruct?'#ffb84d':'';
 if(deconstruct){if(open)toggle();if(cur)closeSmelt();pick(0);say('Aim at a part and click or press E to recover it')}
 else{outline.visible=false;say('Deconstruction off')}
}
function deconAim(){
 outline.visible=false;if(!deconstruct||fly||open||cur||mapOpen)return;
 ray.setFromCamera(center,cam);const h=ray.intersectObjects(objs,true)[0];if(!h)return;
 let o=h.object;while(o.parent!=sc)o=o.parent;
 outline.setFromObject(o);outline.visible=true
}
function hit(){if(work.on&&!uiModalOpen()){doWork();return}if(open||cur||fly||air||mapOpen||wreckCam)return;if(deconstruct){take();return}
if(hot[sel]=='pocket telemetry')return toggleMap();if(hot[sel]=='jetpack')return toggleJet();
if(hot[sel]=='pipe')return usePipe();if(hot[sel]!='tool')return place();if(toolHit())return;ray.setFromCamera(center,cam);let m=ray.intersectObjects(objs,true)[0];if(m){let o=m.object;while(o.parent!=sc)o=o.parent;if(o.userData.id=='tracking station'){mapObj=o;return toggleMap(true)}if(o.userData.id=='boat dock')return openDock(o);if(o.userData.id=='10')return openPad(o);if(powerUse(o.userData.id))return openPower(o);if(o.userData.id=='8')return openRefinery(o);if(smelter(o.userData.id))return openSmelt(o);if(isSplitter(o.userData.id))return openElectro(o);if(o.userData.id=='workshop')return openShop(o);if(o.userData.id=='chest')return openChest(o);if(RUNWAY.includes(o.userData.id))return}if(swing>0)return;swing=.3;ray.setFromCamera(center,cam);const h=ray.intersectObjects(nodes,true)[0];if(!h){digAt();return}if(caveN){const g=ray.intersectObjects(rocks_()).find(realHit);if(g&&g.distance<h.distance-1.2){digAt();return}}
const n=h.object.parent,d=n.userData,k=d.type;if(['iron','copper','gold','platinum'].includes(k)&&!has(2))return say('You need a pickaxe first');
const q=Math.round((has(7)?3:has(0)?2:1)+(has(14)?1:0)+bonus('h'));const got={iron:'hematite',copper:'malachite',gold:'goldore',platinum:'platinumore'}[k]||k;S.inv[got]+=q;say('+'+q+' '+LABEL(got));play(k=='wood'?d.hp<=1?'fell':'wood':k=='stone'?'stone':'ore');const z=d.temp?.6:d.size||1;n.scale.setScalar(z*.85);setTimeout(()=>n.scale.setScalar(z),90);
d.hp--;if(d.key&&d.type!='wood')(S.ore||={})[d.key]=d.hp;if(d.hp<=0){if(d.type=='wood'&&d.key){
 // A felled tree is gone for good, near and far.
 (S.cut||={})[d.key]=1;nodeKeys.delete(d.key);sc.remove(n);nodes.splice(nodes.indexOf(n),1);hideFarTree(d.key);save();return}// So is a rock or a deposit.
 sc.remove(n);nodes.splice(nodes.indexOf(n),1);if(d.key){oreKeys.delete(d.key);if(k!='stone')say('+'+q+' '+LABEL(got)+' · this deposit is used up')}save()}}
// System map: every planet, moon, base and vehicle at true scale. Distances are in Earth radii.
let mapOpen=false,mapStation=false,mapFocus='Earth',mapQ=new T.Quaternion(),mapDrag=null,mapDist=3.4;
const mapPanel=document.createElement('div');mapPanel.id='mapPanel';
mapPanel.innerHTML='<div id="globeCanvas"></div><div id="mapMarks"></div><div id="mapHead"><b>System map</b><small id="mapHint"></small></div><div id="mapSide" class="p"></div><button id="mapClose">Close (M)</button>';
document.body.appendChild(mapPanel);
const gcMap=$('globeCanvas'),mapMarks=$('mapMarks'),mapSide=$('mapSide');
let mapSun=null,mapSharp=0,mapRenderer=null,mapScene,mapCamera,mapBodies={},mapPaths,mapLight;
const shardDots=new T.PointsMaterial({color:0xffa15c,size:2.5,sizeAttenuation:false});
const orbitMaterials=Object.fromEntries(Object.entries({probe:0x65d8ff,crew:0x70ff91,eva:0xffffff,debris:0x8e98a5,station:0xffcf68,moon:0x5c6b80,plan:0xffa63d,fall:0xff6a5a,link:0x57e389}).map(([k,color])=>[k,new T.LineBasicMaterial({color,transparent:true,opacity:k=='moon'?.6:k=='link'?.55:.9})]));
// The air around a planet on the map: the same light scattering as in the sky, looked at from outside.
function mapAir(b){
 const k=R_EARTH/b.r,home=b.name=='Earth',sky=b.sky||[.25,.55,1],top=Math.max(...sky);
 const m=new T.Mesh(new T.SphereGeometry((R_EARTH+AIR_TOP)/R_EARTH*b.r/E.r,96,64),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,defines:{AIR_N:FINE?12:7},
  uniforms:{aC:{value:new V(0,0,1e5)},aR:{value:1e5},aCam:{value:new V()},sd:{value:new V(1,0,0)},tint:{value:new V(...sky.map(v=>v/top))},own:{value:home?0:1},much:{value:home?1:Math.min(.9,.2+(b.air||0)*.55)}},
  vertexShader:'#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;\n#include <logdepthbuf_vertex>\n}',
  fragmentShader:'#include <common>\n#include <logdepthbuf_pars_fragment>\nvarying vec3 w;uniform vec3 tint;uniform float own,much;'+AIR_GLSL+`
void main(){
 #include <logdepthbuf_fragment>
 vec3 rd=normalize(w),L,Tr;float b=dot(aC,rd),q=b*b-(aR-${R_EARTH}.)*(aR+${R_EARTH}.),tm=1e9;if(q>0.&&b<0.)tm=max(0.,-b-sqrt(q));
 airMarch(rd,tm,L,Tr);L=mix(L,dot(L,vec3(.25,.45,.3))*tint*1.5,own)*much;L=1.-exp(-L*mix(1.,.34,step(.5,tm<1e8?1.:0.)));
 gl_FragColor=vec4(L,(1.-dot(Tr,vec3(.333)))*much*.35);
 #include <encodings_fragment>
}`}));m.renderOrder=3;m.userData.k=k*E.r;return m
}
// The clouds on the map are one flat painted layer. With 3D clouds on it is painted from those, so it shows the same clouds in the same places.
let mapClouds=null,mapCloudKind='';
function mapCloudLayer(){
 const m=new T.Mesh(new T.SphereGeometry((E.r+CLOUD_ALT)/E.r,128,80),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{map:{value:null},time:U.time,puffy:{value:0},sd:{value:new V(1,0,0)}},
  vertexShader:'#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec2 vUv;varying vec3 n;void main(){vUv=uv;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}',
  fragmentShader:`#include <common>
#include <logdepthbuf_pars_fragment>
uniform sampler2D map;uniform float time,puffy;uniform vec3 sd;varying vec2 vUv;varying vec3 n;
void main(){
 #include <logdepthbuf_fragment>
 vec4 c=texture2D(map,vUv);float a=c.r,high=c.g;
 if(puffy<.5){float d1=texture2D(map,vUv*9.+time*.0006).r,d2=texture2D(map,vUv*37.-time*.0011).r;a=smoothstep(.16,.8,c.r*.95+(d1-.4)*.42+(d2-.4)*.2)*.93;high=1.-c.r*.6;}
 if(a<.004)discard;
 float mu=dot(normalize(n),sd);vec3 warm=mix(vec3(1.2,.62,.36),vec3(1.),smoothstep(0.,.35,mu));
 gl_FragColor=vec4(warm*smoothstep(-.14,.3,mu)*(.62+.38*high)+vec3(.012,.016,.028),a);
 #include <encodings_fragment>
}`}));m.renderOrder=2;return m
}
function mapSky(){
 const sunAt=mapLight.position.clone().normalize();
 for(const b of WORLDS){const g=mapBodies[b.name],m=g.userData.air;if(!m)continue;const u=m.material.uniforms;u.aC.value.copy(mapCamera.position).sub(g.position).multiplyScalar(m.userData.k);const r=u.aR.value=u.aC.value.length(),inside=r<R_EARTH+AIR_TOP+20;u.sd.value.copy(sunAt);m.material.side=inside?T.BackSide:T.FrontSide;m.material.depthTest=!inside}
 const c=mapClouds,on=G.clouds>0,u=c.material.uniforms;c.visible=on;if(!on)return;const kind=puffyOn()&&picture?'puffy':'flat';
 if(kind!=mapCloudKind){mapCloudKind=kind;u.map.value?.dispose();let t;
  if(kind=='puffy'){picture.S.wOn.value=opts.weather?1:0;picture.S.wp.value.fromArray(CLOUDS.phases(solarTime));const w=FINE?2048:1024;t=new T.DataTexture(picture.flat(w,w/2),w,w/2,T.RGBAFormat);t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true}
  else t=new T.CanvasTexture(clouds.material.uniforms.map.value.image);
  t.wrapS=T.RepeatWrapping;t.wrapT=kind=='puffy'?T.ClampToEdgeWrapping:T.RepeatWrapping;t.anisotropy=4;t.needsUpdate=true;u.map.value=t;u.puffy.value=kind=='puffy'?1:0}
 if(kind=='puffy'&&opts.weather&&Math.abs(solarTime-(wx.mapped??-1e9))>40&&performance.now()-(wx.mapMs||0)>12000){const old=wx.mapped!=null&&c.userData.fresh==u.map.value;wx.mapped=solarTime;wx.mapMs=performance.now();if(old){picture.S.wOn.value=1;picture.S.wp.value.fromArray(CLOUDS.phases(solarTime));u.map.value.image.data.set(picture.flat(u.map.value.image.width,u.map.value.image.height));u.map.value.needsUpdate=true}c.userData.fresh=u.map.value}
 if(kind=='puffy')c.rotation.set(0,0,-time*.00006);else c.quaternion.copy(clouds.quaternion);u.sd.value.copy(sunAt)
}
function initGlobeModel(){
 if(mapRenderer)return;
 mapRenderer=new T.WebGLRenderer({antialias:FINE,alpha:true,logarithmicDepthBuffer:true});
 mapRenderer.setPixelRatio(Math.min(devicePixelRatio,FINE?1.5:1));mapRenderer.outputEncoding=T.sRGBEncoding;
 mapRenderer.domElement.style.cssText='position:static;width:100%;height:100%;display:block;touch-action:none';
 gcMap.appendChild(mapRenderer.domElement);
 mapScene=new T.Scene();mapCamera=new T.PerspectiveCamera(42,1,.0005,6000);
 mapScene.add(new T.HemisphereLight(0xcce3ff,0x354251,.55));mapLight=new T.DirectionalLight(0xffefd7,1.3);mapScene.add(mapLight);
 for(const b of WORLDS){const name=b.name,g=new T.Group();const ball=new T.MeshStandardMaterial({map:globeMaps[name],roughness:.95});g.add(new T.Mesh(new T.SphereGeometry(b.r/E.r,192,128),ball));
  try{sharpGlobe(name,t=>{ball.map=t;mapSharp++;drawMap()})}catch(e){}
  if(airy(b))g.add(g.userData.air=mapAir(b));if(name=='Earth')g.add(mapClouds=mapCloudLayer());
  mapBodies[name]=g;mapScene.add(g)}
 mapPaths=new T.Group();mapScene.add(mapPaths);
 mapSun=new T.Mesh(new T.SphereGeometry(SUN.r/E.r,48,32),new T.MeshBasicMaterial({color:0xfff0c4}));for(const [c,s,o] of [[0xffdf9a,7,.8],[0xffa850,17,.3]])mapSun.add(sprite(c,SUN.r/E.r*s,o,true));mapScene.add(mapSun)
}
// Two-body trajectory around one body, in map units around that body's position.
function addOrbit(r,v,b,at,material){
 const h=r.clone().cross(v),h2=h.lengthSq(),len=r.length();if(h2<1e-6||len<1)return;
 const ecc=v.clone().cross(h).multiplyScalar(1/b.mu).sub(r.clone().normalize()),e=ecc.length();
 const x=e>1e-5?ecc.normalize():r.clone().normalize(),z=h.normalize(),y=z.clone().cross(x).normalize();
 const p=h2/b.mu,max=b.name=='Sun'?1e8:b.soi?b.soi*1.2:E_SOI*1.1;let points=[];
 const flush=()=>{if(points.length>1){const l=new T.Line(new T.BufferGeometry().setFromPoints(points),material);l.position.copy(at);mapPaths.add(l)}points=[]};
 for(let i=0;i<=720;i++){
  const a=-Math.PI+Math.PI*i/360,den=1+e*Math.cos(a),d=den>0?p/den:Infinity;
  if(d<b.r*.998||d>max){flush();continue}
  points.push(x.clone().multiplyScalar(d*Math.cos(a)/E.r).addScaledVector(y,d*Math.sin(a)/E.r))
 }flush()
}
const mapTime=()=>fly?fly.t:spaceClock;
function focusPoint(){const t=mapTime();if(mapFocus=='Sun')return sunState(t).p;if(isWorld(mapFocus))return bodyState(mapFocus,t).p;const v=vehicles.find(v=>v.id==mapFocus)||Net.on&&ghostById(mapFocus);if(v)return v.p.clone();if(mapFocus=='Station')return stationState(t).p;return new V()}
const vehicleStatus=v=>(v.kind=='crew'&&v.vacant?'empty · ':'')+vehiclePlace(v)+(v.kind!='debris'&&v.kind!='eva'&&noSignal(v)?' · no signal':'')+mineStatus(v);
const vehiclePlace=v=>v.phase=='Pad'?'on the pad':v.phase=='Landed'?'landed on '+v.body:(v.kind=='debris'?'drifting near ':'flying near ')+bodyNameAt(v.p,v.t)+' · '+kmText(Math.max(0,v.p.distanceTo(nearBody(v).p)-nearBody(v).r));
function drawMap(){
 if(!mapOpen)return;initGlobeModel();
 const w=Math.max(1,gcMap.clientWidth),h=Math.max(1,gcMap.clientHeight),t=mapTime(),origin=focusPoint().multiplyScalar(1/E.r),put=p=>p.clone().multiplyScalar(1/E.r).sub(origin);
 mapRenderer.setSize(w,h,false);mapCamera.aspect=w/h;if(w>700)mapCamera.setViewOffset(w,h,S.planShut?130:0,0,w,h);else mapCamera.clearViewOffset();mapCamera.updateProjectionMatrix();
 mapCamera.quaternion.copy(mapQ);mapCamera.position.set(0,0,mapDist).applyQuaternion(mapQ);mapCamera.updateMatrixWorld();mapCamera.matrixWorldInverse.copy(mapCamera.matrixWorld).invert();
 {const S0=sunState(t).p,k=smooth(12,60,mapDist);mapLight.position.copy(sunDirAt(focusPoint(),t).lerp(S0.clone().sub(focusPoint()).normalize(),k)).normalize();if(mapFocus=='Sun')mapLight.position.copy(S0).negate().normalize();mapSun.position.copy(put(S0));mapSun.visible=mapDist>20}
 const mp=moonState(t);mapBodies.Earth.position.copy(put(new V()));mapBodies.Moon.position.copy(put(mp.p));const seesMoon=worldKnown('Moon');mapBodies.Moon.visible=seesMoon;for(const w of EXTRAS)mapBodies[w.name].visible=worldKnown(w.name);const xs=EXTRAS.filter(w=>worldKnown(w.name)).map(w=>[w,addedState(w,t)]);for(const [w,s] of xs)mapBodies[w.name].position.copy(put(s.p));mapSky();
 while(mapPaths.children.length){const o=mapPaths.children[0];o.geometry.dispose();mapPaths.remove(o)}
 if(seesMoon)addOrbit(mp.p,mp.v,E,put(new V()),orbitMaterials.moon);for(const [w,s] of xs)if(!w.sun)addOrbit(s.p,s.v,E,put(new V()),orbitMaterials.moon);
 if(RINGS.length&&(mapDist>20||mapFocus!='Earth')){const S0=sunState(t),B={...SUN,...S0};addOrbit(S0.p.clone().negate(),S0.v.clone().negate(),B,put(S0.p),orbitMaterials.moon);for(const [w,s] of xs)if(w.sun)addOrbit(s.p.clone().sub(S0.p),s.v.clone().sub(S0.v),B,put(S0.p),orbitMaterials.moon)}
 if(shards.length&&!S.hideJunk)mapPaths.add(new T.Points(new T.BufferGeometry().setFromPoints(shards.map(s=>put(new V(s.x,s.y,s.z)))),shardDots));
 const marks=[...(mapDist>20?[['Sun',sunState(t).p,'body','Sun',SUN.r]]:[]),['Earth',new V(0,0,0),'body','Earth',E.r],...(seesMoon?[['Moon',mp.p,'body','Moon',M.r]]:[]),...xs.map(([w,s])=>[w.name,s.p,'body',w.name,w.r])];
 for(const v of vehicles){if(junkHidden(v)||offMap(v.id,0,v))continue;const b=nearBody(v);if(v.phase=='Flight'&&!(way?.now&&way.id==v.id))addOrbit(v.p.clone().sub(b.p),v.v.clone().sub(b.v),b,put(b.p),orbitMaterials[v.kind]);marks.push([(v.type?craftIcon(v)+' ':'')+v.name,v.p,v.kind,v.id])}
 if(S.station?.length&&!offMap('Station','Station')){const s=stationState(t);addOrbit(s.p,s.v,E,put(new V()),orbitMaterials.station);marks.push(['Station',s.p,'station','Station'])}
 for(const b of baseList())if(!offMap(null,b))marks.push([b.name,b.p.clone().add(bodyState(b.body,t).p),'base',null]);
 for(const r of runwayList())if(!offMap(null,r))marks.push([r.name,r.p.clone().add(bodyState(r.body,t).p),'base',null]);
 for(const p of parkedList())if(!offMap(null,p))marks.push([p.name,p.p.clone().add(bodyState(p.body,t).p),'parked',null]);
 if(commMode()){const N=signalNet(),L=[];for(const n of N.list)if(n.via){const a=n.via,e=a.own===0?n.p.clone().setLength(E.r):a.p;L.push(put(n.p),put(e))}if(L.length)mapPaths.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(L),orbitMaterials.link))}
 drawPlan(put,marks);
 if(S.aboard)marks.push(['You',stationPoint(t,domeAt(S.station||[])).p,'you',null]);else if(!fly||!isCrewed(fly)&&fly.kind!='eva')marks.push(['You',globalAt(pos.x,(air?py:H(pos.x,pos.z))+3,pos.z).add(bodyState(globeKey(),t).p),'you',null]);
 drawGiz(put,w,h);
 if(Net.on)for(const p of Net.players.values()){const m=mates.get(p.id);if(m&&m.at)marks.push([p.name,m.at,'mate',null])}if(Net.on)for(const g of friendCraft()){if(g.phase=='Flight'){const b=nearBody(g);addOrbit(g.p.clone().sub(b.p),g.v.clone().sub(b.v),b,put(b.p),orbitMaterials.mate)}if(Net.players.get(g.pid)?.active!==g.vid)marks.push([g.name,g.p,'mate',g.key])}
 mapRenderer.render(mapScene,mapCamera);
 const eye=mapCamera.position.clone().add(origin).multiplyScalar(E.r);let n=0;const used=[];
 for(const [text,p,cls,focus,r] of marks){
  if(!r&&hiddenByPlanet(eye,p,t,true))continue;const v=put(p).project(mapCamera);if(v.z>1||v.z< -1||Math.abs(v.x)>1||Math.abs(v.y)>1)continue;
  let el=mapMarks.children[n++];if(!el){el=document.createElement('button');mapMarks.appendChild(el);el.onclick=()=>{if(el._f)focusMap(el._f)}}
  let sx=(v.x+1)*w/2,sy=(1-v.y)*h/2;
  if(r){const rad=r/E.r/Math.max(.01,put(p).distanceTo(mapCamera.position))/Math.tan(mapCamera.fov*Math.PI/360)*h/2;sy+=Math.min(rad,h*.42)+8}
  let shift=0;while(used.some(u=>Math.abs(u[0]-sx)<90&&Math.abs(u[1]-(sy+shift))<15))shift+=15;used.push([sx,sy+shift]);
  el.style.display='';el.className=cls;el._f=focus;el.style.transform=`translate(${sx}px,${sy}px)`;const html=`<i></i><span style="top:${shift-9}px">${text}</span>`;if(el._h!==html)el.innerHTML=el._h=html
 }
 for(;n<mapMarks.children.length;n++)mapMarks.children[n].style.display='none'
}
function mapList(){
 mapSide.innerHTML='';const add=(tag,text,parent=mapSide)=>{const e=document.createElement(tag);e.textContent=text;parent.appendChild(e);return e};
 const row=(name,info,id,extra,mine)=>{const d=add('div','');d.className='row'+(mapFocus==id?' on':'');const l=add('button',name,d);add('small',info,l);l.onclick=()=>focusMap(id);if(mine){const b=add('button','✎',d);b.className='ren';b.title='Name, type and marker of '+name;b.setAttribute('aria-label',b.title);b.onclick=()=>openRename(mine)}if(extra){const b=add('button',extra[0],d);b.className='go';b.onclick=extra[1]}return l};
 const craft=vehicles.filter(v=>!isJunk(v)&&v.kind!='eva'),junk=vehicles.filter(isJunk),aim=id=>fly&&fly.kind!='debris'&&fly.id!==id?[(fly.target||'Earth')==id?'Targeted':'Target',()=>{setTarget(id);mapList()}]:null,act=v=>v===fly?['Active',()=>toggleMap()]:fly?aim(v.id):v.kind=='crew'&&!hasCore(v)?null:mapStation&&!fly&&!air?[v.kind=='debris'?'View':'Switch to',()=>switchTo(v)]:null;
 add('b','Planets and moons');{const R=RINGS.filter(w=>worldKnown(w.name));row('Sun',R.length?'Earth and '+R.map(w=>w.name).join(', ')+' go around it':'Earth goes around it','Sun')}row('Earth','Planet · '+E.r/1000+' km radius','Earth',aim('Earth'));if(worldKnown('Moon'))row('Moon','Moon of Earth · '+M.r/1000+' km radius','Moon',aim('Moon'));
 {const lost=WORLDS.slice(1).filter(w=>!worldKnown(w.name));if(lost.length){const n=skyNext();add('small',(lost.length==1?'1 world is':lost.length+' worlds are')+' still unknown. Satellites to find the next one: '+skyText(n)+'. A satellite needs an antenna, power and no crew.').className='unknown'}}
 for(const w of EXTRAS)if(worldKnown(w.name))row(w.name,'Planet · '+w.r/1000+' km radius · gravity '+(w.g/9.8).toFixed(2)+(w.gas?' · all cloud, nothing to land on':w.air?' · has air':''),w.name,aim(w.name));
 if(S.station?.length){add('b','Station');row('Orbital station',S.station.length+' modules','Station',aim('Station'))}
 add('b','Vehicles');if(!craft.length)add('small','No vehicles in flight. Launch a probe and it will be listed here.');for(const v of craft)row(craftIcon(v)+' '+v.name,vehicleStatus(v),v.id,act(v),v);
 if(junk.length||shards.length>5){add('b','Debris');const b=add('button',S.hideJunk?'Show '+(junk.length||'')+' debris on the map':'Hide debris on the map');b.id='junkBtn';b.onclick=()=>{S.hideJunk=!S.hideJunk;save();mapList();drawMap()};if(!S.hideJunk){if(shards.length>5)add('small',shards.length+' pieces of shrapnel in space, shown as orange dots');for(const v of junk)row(v.name,vehicleStatus(v),v.id,act(v),v)}}
 {const P=parkedList(),L=[...baseList(),...runwayList(),...['Parked craft','Boat'].filter(n=>P.some(p=>p.name==n)).map(n=>({name:n,all:n=='Boat'?'All boats':'All parked craft',body:P.find(p=>p.name==n).body})),...(S.station?.length?[{name:'Station',body:'Earth'}]:[])],next={auto:'always',always:'never',never:'auto'};if(L.length){add('b','Markers');for(const m of L){const how=markFor(m);row(m.all||m.name,m.name=='Station'?'in orbit':'on '+m.body,'@'+m.name,[{auto:'Automatic',always:'Always',never:'Never'}[how],()=>{setMark(m,next[how]);mapList();drawMap()}]).onclick=()=>focusMap(m.name=='Station'?'Station':m.body)}}}
 if(Net.on&&friendCraft().length){add('b','Friends’ vehicles');for(const g of friendCraft())row(g.name,vehiclePlace(g),g.key,aim(g.key))}
 if(!mapStation&&vehicles.length)add('small','To switch vehicles, open this map from a tracking station.');
 $('mapHint').textContent='Drag to rotate · scroll to zoom · click a name to centre it, or your orbit to plan a burn'
}
function focusMap(id){
 if(!worldKnown(id))id='Earth';
 mapFocus=id;mapDist=id=='Earth'?3.4:id=='Sun'?900:isWorld(id)?bodyState(id,0).r/E.r*4.4:Math.max(.15,Math.min(mapDist,3));
 if(isWorld(id)){const u=new V(0,1,0).applyQuaternion(new T.Quaternion().fromArray(S.frames?.[id]||[0,0,0,1]));mapQ.setFromUnitVectors(new V(0,0,1),u.lerp(new V(.35,.1,.8),.45).normalize())}
 mapList();drawMap()
}
function toggleMap(stationAccess=false){
 if(!mapOpen&&!stationAccess&&!(S.items['pocket telemetry']>0)){notify('Craft pocket telemetry, or use a tracking station with E');return}
 mapOpen=!mapOpen;mapRun=mapOpen;groundWarp=0;$('mapNote').textContent='';mapStation=mapOpen&&stationAccess===true;mapPanel.style.display=mapOpen?'block':'none';if(!mapOpen&&mapRenderer)mapRenderer.setSize(1,1,false);
 if(mapOpen){releaseMouse();S.planShut??=innerWidth<700;mapPanel.querySelector('#mapHead b').textContent=S.aboard&&!fly?'Station control room':mapStation?'Tracking station':'System map';$('mapClose').textContent=S.aboard&&!fly?'Leave the station':'Close (M)';
  if(fly)updateVehicles(fly.t);fall=fallShown=meetInfo=way=null;fallT=9;planSig='';planUI();focusMap(fly&&fly.phase=='Flight'?fly.id:globeKey());if(fly&&fly.phase=='Flight'){mapDist=3.6;drawMap()}}
}
$('mapClose').onclick=()=>S.aboard&&!fly?leaveStation():toggleMap();
const mapTouch=new Map();let mapPinch=0;
const zoomMap=k=>{mapDist=Math.max(mapFocus=='Sun'?8:isWorld(mapFocus)?bodyState(mapFocus,0).r/E.r*(mapFocus=='Earth'?1.03:1.3):.01,Math.min(1500,mapDist*k));drawMap()};
let mapMoved=0;gcMap.onpointerdown=e=>{mapMoved=mapTouch.size?99:0;mapTouch.set(e.pointerId,[e.clientX,e.clientY]);mapPinch=0;gcMap.setPointerCapture(e.pointerId)};
gcMap.onpointermove=e=>{const a=mapTouch.get(e.pointerId);if(!a)return;const dx=e.clientX-a[0],dy=e.clientY-a[1];mapMoved+=Math.abs(dx)+Math.abs(dy);mapTouch.set(e.pointerId,[e.clientX,e.clientY]);
 if(mapTouch.size>1){const [p,q]=[...mapTouch.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(mapPinch)zoomMap(mapPinch/d);mapPinch=d;return}
 const s=Math.min(.006,.004*Math.max(.12,mapDist-(mapFocus=='Sun'?SUN.r/E.r:isWorld(mapFocus)?bodyState(mapFocus,0).r/E.r:0)));mapQ.multiply(new T.Quaternion().setFromEuler(new T.Euler(-dy*s,-dx*s,0))).normalize();drawMap()};
gcMap.onpointerup=gcMap.onpointercancel=e=>{if(e.type=='pointerup'&&mapMoved<6)pickOrbit(e.clientX,e.clientY);mapTouch.delete(e.pointerId);mapPinch=0};
mapPanel.onwheel=e=>{if(e.target.closest('#mapSide,#mapPlan')){e.stopPropagation();return}e.preventDefault();e.stopPropagation();zoomMap(Math.exp(Math.sign(e.deltaY)*.17))};
// ---- Orbit planning: highest and lowest points, planned burns, closest approach, and the path down through the air.
const clock=s=>{s=Math.max(0,Math.round(s));return s>=3600?Math.floor(s/3600)+' h '+Math.floor(s%3600/60)+' min':Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
// Where something on a two-body orbit will be after dt seconds. Works for every kind of orbit.
function kepler(r0,v0,mu,dt){
 const r=r0.length(),rv=r0.dot(v0),al=2/r-v0.lengthSq()/mu,sm=Math.sqrt(mu);if(al>1e-9)dt%=TAU/(sm*al**1.5);
 if(Math.abs(dt)<1e-9)return {p:r0.clone(),v:v0.clone()};
 const st=x=>{const z=al*x*x;if(z>1e-6){const q=Math.sqrt(z);return [(1-Math.cos(q))/z,(q-Math.sin(q))/(q*z)]}if(z<-1e-6){const q=Math.min(300,Math.sqrt(-z));return [(Math.cosh(q)-1)/-z,(Math.sinh(q)-q)/(q*-z)]}return [.5-z/24,1/6-z/120]};
 const F=x=>{const [C,Q]=st(x);return rv/sm*x*x*C+(1-al*r)*x**3*Q+r*x-sm*dt},sg=Math.sign(dt);
 let lo=0,hi=sg*Math.sqrt(r),n=0;while(F(hi)*sg<0&&n++<80){lo=hi;hi*=1.6}
 let x=(lo+hi)/2;for(n=0;n<70;n++){const f=F(x);if(f*sg>0)hi=x;else lo=x;const [C,Q]=st(x),d=rv/sm*x*(1-al*x*x*Q)+(1-al*r)*x*x*C+r;let y=x-f/d;if(!(y>Math.min(lo,hi)&&y<Math.max(lo,hi)))y=(lo+hi)/2;if(Math.abs(y-x)<1e-9*Math.max(1,Math.abs(x))){x=y;break}x=y}
 const [C,Q]=st(x),f=1-x*x*C/r,g=dt-x**3*Q/sm,p=r0.clone().multiplyScalar(f).addScaledVector(v0,g),R=p.length();
 return {p,v:r0.clone().multiplyScalar(sm/(R*r)*x*(al*x*x*Q-1)).addScaledVector(v0,1-x*x*C/R)}
}
// Shape and timing of an orbit, from a position and speed relative to its planet.
function orbitOf(r,v,mu){
 const len=r.length(),en=v.lengthSq()/2-mu/len,h2=r.clone().cross(v).lengthSq(),ev=v.clone().cross(r.clone().cross(v)).multiplyScalar(1/mu).sub(r.clone().multiplyScalar(1/len)),e=ev.length(),a=-mu/(2*en),rv=r.dot(v),pe=h2/(mu*(1+e)),dir=e>1e-6?ev.multiplyScalar(1/e):r.clone().multiplyScalar(1/len);
 if(en<0){const n=Math.sqrt(mu/a**3),E0=Math.atan2(rv/Math.sqrt(mu*a),1-len/a),M0=E0-e*Math.sin(E0);
  return {e,a,n,pe,ap:a*(1+e),dir,period:TAU/n,toPe:((TAU-M0)%TAU+TAU)%TAU/n,toAp:((Math.PI-M0)%TAU+TAU)%TAU/n,before:R=>{const k=(1-R/a)/e;if(k<=-1)return Infinity;if(k>=1)return 0;const x=Math.acos(k);return (x-e*Math.sin(x))/n}}}
 const n=Math.sqrt(mu/Math.abs(a)**3),F0=Math.asinh(rv/(e*Math.sqrt(mu*Math.abs(a)))),toPe=-(e*Math.sinh(F0)-F0)/n;
 return {e,a,n,pe,ap:Infinity,dir,period:Infinity,toPe,toAp:Infinity,before:R=>{const x=Math.acosh(Math.max(1,(1-R/a)/e));return (e*Math.sinh(x)-x)/n}}
}
const relOf=f=>{const b=nearBody(f);return {b,r:f.p.clone().sub(b.p),v:f.v.clone().sub(b.v)}};
const burnAxes=(r,v)=>{const pro=v.clone().normalize(),up=r.clone().normalize(),normal=up.clone().cross(pro).normalize();return [pro,normal,up.addScaledVector(pro,-up.dot(pro)).normalize()]};
const burnSize=f=>Math.hypot(...f.node.d),burnTime=f=>burnSize(f)/Math.max(.1,f.accel),burnStart=f=>f.node.t-burnTime(f)/2;
// ---- The path ahead, worked out with the same pull from every planet as the real flight.
// One step of flight without engines. s is [x,y,z,vx,vy,vz,t].
function glideStep(s,h){
 const [x,y,z,u,v,w,t]=s,P=pulled,H2=h/2;pullAt(x,y,z,t);const a=P[0],b=P[1],c=P[2];
 pullAt(x+u*H2,y+v*H2,z+w*H2,t+H2);const a2=P[0],b2=P[1],c2=P[2],u2=u+a*H2,v2=v+b*H2,w2=w+c*H2;
 pullAt(x+u2*H2,y+v2*H2,z+w2*H2,t+H2);const a3=P[0],b3=P[1],c3=P[2],u3=u+a2*H2,v3=v+b2*H2,w3=w+c2*H2,u4=u+a3*h,v4=v+b3*h,w4=w+c3*h;
 pullAt(x+u3*h,y+v3*h,z+w3*h,t+h);const h6=h/6;
 s[0]=x+h6*(u+2*u2+2*u3+u4);s[1]=y+h6*(v+2*v2+2*v3+v4);s[2]=z+h6*(w+2*w2+2*w3+w4);
 s[3]=u+h6*(a+2*a2+2*a3+P[0]);s[4]=v+h6*(b+2*b2+2*b3+P[1]);s[5]=w+h6*(c+2*c2+2*c3+P[2]);s[6]=t+h
}
function glide(f,t,h){const s=[f.p.x,f.p.y,f.p.z,f.v.x,f.v.y,f.v.z,t];glideStep(s,h);f.p.set(s[0],s[1],s[2]);f.v.set(s[3],s[4],s[5])}
const paceAt=s=>{pullAt(s[0],s[1],s[2],s[6]);return Math.min(pulled[4]<0||RINGS.includes(WORLDS[pulled[4]])?400:100,Math.max(.05,.045*Math.sqrt(pulled[3])))};
function coast(p,v,t0,t1){const s=[p.x,p.y,p.z,v.x,v.y,v.z,t0];let n=0;while(s[6]<t1-1e-6&&n++<20000)glideStep(s,Math.min(paceAt(s),t1-s[6]));return {p:new V(s[0],s[1],s[2]),v:new V(s[3],s[4],s[5])}}
// Follows a path from planet to planet. Each leg belongs to one planet. Returns null when the path just goes round.
function trip(p,v,t0){
 const w0=bodyState(bodyNameAt(p,t0),t0),o=orbitOf(p.clone().sub(w0.p),v.clone().sub(w0.v),w0.mu),reach=w0.name=='Sun'?0:w0.soi?w0.soi*.9:Math.min(...MOVERS.map(m=>m.far-m.w.soi));
 if(o.ap<reach||o.pe<w0.r&&o.toPe>0&&o.toPe<o.toAp)return null;
 const span=Math.min(16000,isFinite(o.period)?Math.max(o.period*1.1,w0.soi?9000:0):16000),s=[p.x,p.y,p.z,v.x,v.y,v.z,t0],legs=[];let leg=null,n=0,end='far',was=0;
 while(s[6]<t0+(leg&&(leg.b===SUN||leg.b.sun&&legs.length>1)?3.2e5:span)&&n++<9000){
  const h=paceAt(s),b=pulledWorld(),c=bodyState(b.name,s[6]),r=new V(s[0],s[1],s[2]).sub(c.p),u=new V(s[3],s[4],s[5]).sub(c.v),d=r.length(),rv=r.dot(u);
  if(!leg||leg.b!==b){if(leg)leg.t1=s[6];if(legs.length>=4)break;const e=orbitOf(r,u,b.mu);leg={b,t0:s[6],t1:s[6],pts:[],pe:null,guess:e.pe,ga:e.a,peT:s[6]+Math.max(0,e.toPe)};legs.push(leg);was=rv}
  leg.pts.push([r,s[6]]);leg.t1=s[6];
  if(legs.length>1||b!==WORLDS[0]){if(was<0&&rv>=0||d<b.r+(airy(b)?AIR_TOP*.5:0)){const e=orbitOf(r,u,b.mu);leg.pe??=e.pe;leg.a??=e.a;leg.peT=s[6]+(Math.abs(e.toPe)<h*3?e.toPe:isFinite(e.period)&&e.period-e.toPe<h*3?e.toPe-e.period:0)}if(leg.pe!=null&&b===WORLDS[0]&&legs.length>1&&rv>0){end='pass';break}}
  if(d<b.r+(airy(b)?AIR_TOP*.5:0)){end=leg.pe<b.r?'hit':'air';break}
  was=rv;glideStep(s,h)
 }
 if(legs.length==1&&legs[0].b===SUN)return null;return {legs,end}
}
let way=null;
// Where the craft will be when the planned burn is due. Kept for a moment, because it is asked for in every step.
function nodeAt(f){
 const n=f.node,c=f.ahead;if(c&&c.n===n&&c.t===n.t&&f.t>=c.from&&f.t-c.from<Math.max(.5,(n.t-f.t)*.04)&&c.calm===f.calm)return c;
 const k=n.t>f.t?coast(f.p,f.v,f.t,n.t):{p:f.p.clone(),v:f.v.clone()},b=bodyState(bodyNameAt(k.p,n.t),n.t);return f.ahead={n,t:n.t,from:f.t,calm:f.calm,b,r:k.p.sub(b.p),v:k.v.sub(b.v)}
}
function lookAhead(f){
 if(!f||f.phase!='Flight'){way=null;return}const x={id:f.id,then:{},now:trip(f.p,f.v,f.t),plan:null};
 if(f.node&&!f.node.w&&f===fly){const q=nodeAt(f);if(burnSize(f)>.02){const n=planned(f);x.plan=trip(n.r.clone().add(n.b.p),n.v.clone().add(n.b.v),n.t)}x.then[q.b.name]=f.node.t}
 for(const w of [x.now,x.plan])if(w)for(const l of w.legs.slice(1))x.then[l.b.name]=l.pe!=null?l.peT:l.t0;way=x
}
// Where to draw a planet that the path reaches later. The one you look at, or fly at, stays where it is now.
const drawnAt=(name,f)=>bodyState(name,name==mapFocus||name==nearBody(f).name||!way?.then[name]?f.t:way.then[name]).p;
// The orbit after the planned burn: where it starts, and with which speed.
function planned(f){
 const n=f.node;if(n.w){const {b,r,v}=relOf(f);return {b,r,v:v.add(vec(n.w)),t:f.t,push:vec(n.w)}}
 const k=nodeAt(f),ax=burnAxes(k.r,k.v),push=new V();ax.forEach((a,i)=>push.addScaledVector(a,n.d[i]));return {b:k.b,r:k.r.clone(),v:k.v.clone().add(push),t:n.t,push}
}
function clearNode(f,why,keep){f.node=null;if(!keep)f.trip=null;if(f.hold=='node')f.hold=null;if(f.auto=='burn'){f.auto=null;f.throttle=f.engineThrottle=0}if(why&&f===fly)notify(why)}
// Runs in every flight step. From the start of the burn, w holds the change of speed that is still left to do.
function nodeStep(f,push,step){
 const n=f.node;if(push.lengthSq()>1e-6)f.calm=(f.calm||0)+1;if(!n)return;if(grounded(f))return clearNode(f);
 if(!n.w){if(burnSize(f)<.05){if(f.t>n.t)clearNode(f,'The planned burn was empty, so it was removed');return}if(f.t<burnStart(f)-4&&!(push.lengthSq()>.01&&f.t>burnStart(f)-20))return;n.w=planned(f).push.toArray();n.full=burnSize(f)}
 const w=vec(n.w);w.addScaledVector(push,-step);const left=w.length();n.w=w.toArray();
 if(left<(f.auto=='burn'?.03:.12)||left<n.full*.05&&w.dot(push)<0){const T=f.trip;if(T)T.fly=f.auto=='burn';clearNode(f,T?'':'Planned burn done',true)}else if(f.t>n.t+burnTime(f)+240)clearNode(f,'The planned burn was missed')
}
// Time warp slows down by itself before a burn.
function nodeWarp(f,dt){if(!f.warp)return;if(f.node.w){f.warp=0;return}const left=burnStart(f)-15-f.t;if(left<-10)return;while(f.warp>0&&dt*warps[f.warp]>Math.max(0,left)*.5)f.warp--;if(!f.warp)notify('Time runs normally again. The planned burn starts in '+clock(burnStart(f)-f.t))}
function warpTo(t,name){const f=fly;if(!f)return;f.stopAt={t,name};f.warp=0;for(let i=0;i<12;i++){const w=f.warp;warpStep(1);if(f.warp==w)break}if(!f.warp)f.stopAt=null;else notify('Speeding up time until '+name)}
function stopWarp(f,dt){const s=f.stopAt,left=s.t-f.t;if(!f.warp||left<=0){if(f.warp&&left<=0){f.warp=0;notify('Time runs normally: '+s.name)}f.stopAt=null;return}while(f.warp>0&&dt*warps[f.warp]>left*.5)f.warp--}
function burnPilot(f,step){
 if(!f.node){f.auto=null;return}if(f.fuel<=0||f.power<=0){clearNode(f,'The burn stopped. No fuel or power');return}
 const n=f.node,want=(n.w?vec(n.w):planned(f).push),left=want.length();if(left<.001)return;want.multiplyScalar(1/left);
 const nose=new V(0,0,-1).applyQuaternion(f.q),a=nose.angleTo(want);if(a>1e-4)f.q.premultiply(new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(nose,want),Math.min(1,step*1.2/a))).normalize();f.spin=[0,0,0];
 f.throttle=f.engineThrottle=n.w&&f.t>=burnStart(f)&&a<.06?Math.max(.02,Math.min(1,left/(f.accel*.6))):0
}
function setNode(f,t,d){f.trip=null;f.node={t,d:d||f.node?.d||[0,0,0]};if(f.auto)cancelAuto();lookAhead(f);planUI(true);drawMap()}
const planCraft=()=>{const f=fly;return f&&f.phase=='Flight'&&!['debris','eva'].includes(f.kind)&&!f.unguided&&!ctrlLoss(f)?f:null};
// Where a target will be at time t, or null when it has no orbit.
function targetAt(f){
 const id=f.target;if(id=='Moon')return {name:'the Moon',r:M.r,at:t=>moonState(t).p};const w_=EXTRAS.find(w=>w.name==id);if(w_)return {name:id,r:w_.r,at:t=>addedState(w_,t).p};if(id=='Station'&&S.station?.length)return {name:'the station',r:0,at:t=>stationPort(t).p};
 let v=vehicles.find(v=>v.id===id&&v!==f),name=v&&v.name;if(!v&&mapFriend)v=mapFriend(id),name=v&&v.name;if(!v||v.phase!='Flight')return null;const {b,r,v:u}=relOf(v),t0=v.t;return {name,r:0,at:t=>kepler(r,u,b.mu,t-t0).p.add(bodyState(b.name,t).p)}
}
let mapFriend=null,meetInfo=null;
function closest(f){
 const g=targetAt(f);if(!g)return null;const o=f.node?planned(f):{...relOf(f),t:f.t};if(RINGS.some(w=>w.name==f.target)&&o.b.name!='Sun'&&o.b.name!=f.target)return null;const el=orbitOf(o.r,o.v,o.b.mu),span=Math.min(o.b.name=='Sun'?4e5:16000,isFinite(el.period)?el.period*1.6:9000),at=t=>kepler(o.r,o.v,o.b.mu,t-o.t).p.add(bodyState(o.b.name,t).p),gap=t=>at(t).distanceTo(g.at(t));
 let best=o.t,d=1e12;const n=G.view?260:140;for(let i=0;i<=n;i++){const t=o.t+span*i/n,x=gap(t);if(x<d){d=x;best=t}}
 let h=span/n;for(let i=0;i<24;i++){h*=.6;for(const t of [best-h,best+h])if(t>=o.t){const x=gap(t);if(x<d){d=x;best=t}}}
 return {name:g.name,t:best,d:Math.max(0,d-g.r),p:at(best),q:g.at(best)}
}
// ---- Path down through the air, worked out a little at a time.
const STATION2={iron:50,copper:50,stone:20},POCKET2={iron:20,copper:40};
const airPathOpen=()=>SB||controlRoom()||S.telemetry2&&S.items['pocket telemetry']>0||S.placed.some(e=>e[0]=='tracking station'&&e[12]?.tier==2&&!e[11]);
let fall=null,fallShown=null,fallT=0,mapObj=null;
function fallStart(f){
 const o=f.node?planned(f):{...relOf(f),t:f.t},b={...o.b,p:new V(),v:new V()},el=orbitOf(o.r,o.v,b.mu),air=airy(b),top=b.r+(air?AIR_TOP:400);
 if(el.pe>b.r+(air?AIR_TOP-60:0)||!isFinite(el.pe)||o.r.length()>top&&el.toPe<0)return {done:true,none:air?'This orbit stays above the air':'This orbit does not touch the ground'};
 let r=o.r,v=o.v,t=o.t;if(r.length()>top){const k=el.toPe-el.before(top);if(k>0){const s=kepler(r,v,b.mu,k);r=s.p;v=s.v;t+=k}}
 return {b,air,top,g:{...f,ghost:true,shade:null,name:'',p:r.clone(),v:v.clone(),q:f.q.clone(),spin:[0,0,0],t,phase:'Flight',throttle:0,engineThrottle:0,auto:null,node:null},pts:[r.clone()],n:0,hot:0}
}
function fallStep(F,ms){
 const g=F.g,b=F.b,end=performance.now()+ms,h=.1;
 while(!F.done){
  for(let i=0;i<20&&!F.done;i++){
   const d=g.p.length(),up=g.p.clone().multiplyScalar(1/d);g.v.addScaledVector(up,-b.mu/(d*d)*h);g.p.addScaledVector(g.v,h);g.t+=h;
   if(F.air){if(g.hold=='prograde'||g.hold=='retrograde'){const n=new V(0,0,-1).applyQuaternion(g.q),w=g.v.clone().normalize();if(g.hold=='retrograde')w.negate();g.q.premultiply(new T.Quaternion().setFromUnitVectors(n,w)).normalize()}if(aero(g,b,g.p.length(),h)){F.done=true;F.end='burn'}F.hot=Math.max(F.hot,g.heat)}
   if(++F.n%5==0)F.pts.push(g.p.clone());const D=g.p.length();
   if(D-b.r<PEAKS){const gr=b.r+groundHeight(b,g.p.clone().multiplyScalar(1/D));if(D<gr){F.done=true;F.end='land'}}
   if(D>F.top+5&&g.p.dot(g.v)>0){F.done=true;F.end='skip'}if(F.n>9000){F.done=true;F.end='long'}
  }
  if(performance.now()>end)break
 }
 if(F.done&&!F.none){F.pts.push(g.p.clone());F.speed=g.v.length();F.t=g.t}
}
function planTick(dt){
 const f=planCraft()||mapPick();if((fallT+=dt)>1){fallT=0;lookAhead(f);meetInfo=f&&f===planCraft()?closest(f):null;planUI()}
 if(!S.mapFall||!airPathOpen()||!f||f.phase!='Flight'){fall=fallShown=null;return}
 if(!fall||fall.id!==f.id||fall.done&&performance.now()-fall.at>2500){fall=fallStart(f);fall.id=f.id;fall.at=performance.now()}
 if(!fall.done)fallStep(fall,FINE?4:2.5);if(fall.done&&fallShown!==fall){fallShown=fall;fall.at=performance.now()}
}
const mapPick=()=>{const v=vehicles.find(v=>v.id==mapFocus)||fly;return v&&v.phase=='Flight'&&v.kind!='debris'?v:null};
// Extra lines and marks for the chosen craft.
function drawPlan(put,marks){
 const f=mapPick();if(!f)return;const {b,r,v}=relOf(f),o=orbitOf(r,v,b.mu),mark=(text,rel,cls)=>marks.push([text,rel.clone().add(b.p),cls,null]);
 const ends=(o,t0,tag,cls)=>{if(o.pe>b.r-1&&(o.toPe>0||isFinite(o.period)))mark(tag+'Pe '+kmText(o.pe-b.r)+' · '+clock(t0+o.toPe-f.t),o.dir.clone().multiplyScalar(o.pe),'pe'+cls);if(isFinite(o.ap)&&o.ap<roam(b))mark(tag+'Ap '+kmText(o.ap-b.r)+' · '+clock(t0+o.toAp-f.t),o.dir.clone().multiplyScalar(-o.ap),'ap'+cls)};
 if(!way||way.id!=f.id)lookAhead(f);const now=way?.now,plan=way?.plan,at=(name,rel)=>rel.clone().add(drawnAt(name,f));
 const legs=(w,mat,tag,cls)=>w.legs.forEach((l,i)=>{
  if(l.pts.length>1){const g=new T.Line(new T.BufferGeometry().setFromPoints(l.pts.map(q=>q[0].clone().multiplyScalar(1/E.r))),mat);g.position.copy(put(drawnAt(l.b.name,f)));mapPaths.add(g)}
  const name=l.b.name=='Moon'?'the Moon':l.b.name;if(l.b===SUN){marks.push([tag+(w.legs[i-1]?'Leaves '+worldText(w.legs[i-1].b.name)+' · ':'')+clock(l.t0-f.t),at('Sun',l.pts[0][0]),'meet',null]);return}
  if(!i){if(l.b.name!='Earth'&&w.legs[1]&&w.legs[1].b!==SUN)marks.push([tag+'Leaves '+name+' · '+clock(l.t1-f.t),at(l.b.name,l.pts[l.pts.length-1][0]),'meet',null]);return}
  if(l.b.name!='Earth'||w.legs[i-1].b===SUN)marks.push([tag+'Meets '+name+' · '+clock(l.t0-f.t),at(l.b.name,l.pts[0][0]),'meet',null]);
  if(l.pe!=null){let q=l.pts[0],d=1e12;for(const z of l.pts)if(Math.abs(z[1]-l.peT)<d){d=Math.abs(z[1]-l.peT);q=z}marks.push([l.pe<l.b.r?tag+'Hits '+name+' · '+clock(l.peT-f.t):tag+name.replace('the ','')+' Pe '+kmText(l.pe-l.b.r)+' · '+clock(l.peT-f.t),at(l.b.name,q[0]),'pe'+cls,null])}
  if(l.b.name!='Earth'&&l.b.name!=mapFocus&&l.b.name!=b.name){const m=new T.Mesh(new T.SphereGeometry(l.b.r/E.r,32,20),thenMaterial);m.position.copy(put(drawnAt(l.b.name,f)));mapPaths.add(m)}
 });
 if(now)legs(now,orbitMaterials[f.kind]||orbitMaterials.probe,'','');
 if(!now||['Earth','Sun'].includes(now.legs[0].b.name))ends(now?{...o,ap:Infinity}:o,f.t,'','');
 if(f.node){const n=planned(f),c=drawnAt(n.b.name,f),e=orbitOf(n.r,n.v,n.b.mu);if(burnSize(f)>.02){if(plan&&!f.node.w)legs(plan,orbitMaterials.plan,'New: ',' plan');else{addOrbit(n.r,n.v,n.b,put(c),orbitMaterials.plan);
   if(e.pe>n.b.r-1&&isFinite(e.period))marks.push(['New Pe '+kmText(e.pe-n.b.r)+' · '+clock(n.t+e.toPe-f.t),e.dir.clone().multiplyScalar(e.pe).add(c),'pe plan',null]);if(isFinite(e.ap)&&e.ap<roam(n.b))marks.push(['New Ap '+kmText(e.ap-n.b.r)+' · '+clock(n.t+e.toAp-f.t),e.dir.clone().multiplyScalar(-e.ap).add(c),'ap plan',null])}}
  marks.push([f.node.w?'Burn now':'Burn · '+clock(burnStart(f)-f.t),n.r.clone().add(c),'node',null])}
 if(f===fly)for(const q of planeCross(f)||[])marks.push([(q.up?'AN ':'DN ')+q.deg.toFixed(1)+'°',at(b.name,q.r),'cross',null]);
 if(meetInfo&&f===fly&&meetInfo.t>f.t&&meetInfo.d<15000){marks.push(['Closest · '+kmText(meetInfo.d),meetInfo.p.clone(),'near',null]);if(meetInfo.d>40)marks.push([meetInfo.name+' then',meetInfo.q.clone(),'near',null])}
 if(fallShown&&fallShown.id==f.id&&!fallShown.none){const F=fallShown,l=new T.Line(new T.BufferGeometry().setFromPoints(F.pts.map(p=>p.clone().multiplyScalar(1/E.r*1.0004))),orbitMaterials.fall);l.position.copy(put(b.p));mapPaths.add(l);
  mark(F.end=='burn'?'Starts to burn up here':F.end=='skip'?'Leaves the air again':F.end=='long'?'Still flying here':'Comes down here · '+clock(F.t-f.t),F.pts[F.pts.length-1],'fall')}
}
const thenMaterial=new T.MeshBasicMaterial({color:0xb9a6ff,transparent:true,opacity:.28,depthWrite:false}),netPlay=()=>typeof Net=='object'&&Net.on;
const wayText=(w,f)=>!w?'':w.legs.slice(1).map(l=>{if(l.b===SUN)return 'Leaves for an orbit around the sun in '+clock(l.t0-f.t)+'. ';const n=l.b.name=='Moon'?'the Moon':l.b.name;return (l.b.name=='Earth'?'Back near Earth':'Reaches '+n)+' in '+clock(l.t0-f.t)+(l.pe==null?'':l.pe<l.b.r?' and hits it':', passing '+kmText(l.pe-l.b.r)+' above it'+(airy(l.b)&&l.pe<l.b.r+AIR_TOP?', inside the air':''))+'. '}).join('');
// The two places where your orbit crosses the target's orbit, and how far apart they lean.
function planeCross(f){
 const g=f.target&&targetAt(f);if(!g)return null;const {b,r,v}=relOf(f),o=orbitOf(r,v,b.mu);if(isWorld(f.target)&&b.name!=(RINGS.some(w=>w.name==f.target)||f.target=='Earth'?'Sun':'Earth')||!isFinite(o.period)||f.target==b.name)return null;
 const c=t=>g.at(t).sub(bodyState(b.name,t).p),n2=c(f.t).cross(c(f.t+20)),n1=r.clone().cross(v);if(n2.lengthSq()<1||n1.lengthSq()<1)return null;n1.normalize();n2.normalize();
 const deg=n1.angleTo(n2)*180/Math.PI;if(deg<.3||deg>179.7)return null;const line=n2.clone().cross(n1).normalize(),y=n1.clone().cross(o.dir),P=o.pe*(1+o.e);
 return [1,-1].map(k=>{const u=line.clone().multiplyScalar(k),th=Math.atan2(u.dot(y),u.dot(o.dir)),A=2*Math.atan(Math.sqrt((1-o.e)/(1+o.e))*Math.tan(th/2)),M=A-o.e*Math.sin(A);return {up:k>0,deg,r:u.multiplyScalar(P/(1+o.e*Math.cos(th))),t:f.t+((o.toPe+M/o.n)%o.period+o.period)%o.period,n2}})
}
function matchPlane(f){
 const c=planeCross(f);if(!c)return;const q=c.filter(x=>x.t>f.t+15).sort((a,b)=>a.t-b.t)[0];if(!q){notify('Wait a moment, the crossing is right here');return}
 f.node={t:q.t,d:[0,0,0]};const k=nodeAt(f),up=k.r.clone().normalize(),sink=k.v.dot(up),flat=k.v.clone().addScaledVector(up,-sink),want=q.n2.clone().cross(up).normalize();
 const push=want.multiplyScalar(flat.length()).sub(flat);setNode(f,q.t,burnAxes(k.r,k.v).map(a=>+push.dot(a).toFixed(2)))
}
// Speed needed to fly from r1 to r2 in a given time.
function lambert(r1,r2,dt,mu,side){
 const a=r1.length(),b=r2.length();let th=r1.angleTo(r2);if(r1.clone().cross(r2).dot(side)<0)th=TAU-th;const A=Math.sin(th)*Math.sqrt(a*b/(1-Math.cos(th)));if(Math.abs(A)<1e-3)return null;
 const st=z=>{if(z>1e-6){const q=Math.sqrt(z);return [(1-Math.cos(q))/z,(q-Math.sin(q))/(q*z)]}if(z<-1e-6){const q=Math.sqrt(-z);return [(Math.cosh(q)-1)/-z,(Math.sinh(q)-q)/(q*-z)]}return [.5-z/24,1/6-z/120]},yOf=z=>{const [C,Q]=st(z);return a+b+A*(z*Q-1)/Math.sqrt(C)};
 let lo=-120,hi=TAU*TAU-.01;for(let i=0;i<60;i++){const z=(lo+hi)/2,y=yOf(z),[C,Q]=st(z);if(y<0||(y/C)**1.5*Q+A*Math.sqrt(y)<Math.sqrt(mu)*dt)lo=z;else hi=z}
 const y=yOf((lo+hi)/2),g=A*Math.sqrt(y/mu);if(!(y>0)||!isFinite(g))return null;return r2.clone().addScaledVector(r1,-(1-y/a)).multiplyScalar(1/g)
}
// The same, for a flight that goes round n times first. Gives up to two answers: a lower and a higher path.
function lambertRound(r1,r2,dt,mu,side,n){
 const a=r1.length(),b=r2.length();let th=r1.angleTo(r2);if(r1.clone().cross(r2).dot(side)<0)th=TAU-th;const A=Math.sin(th)*Math.sqrt(a*b/(1-Math.cos(th)));if(!(Math.abs(A)>a*.02))return [];
 const yOf=z=>{const q=Math.sqrt(z),C=(1-Math.cos(q))/z;return a+b+A*(z*(q-Math.sin(q))/(q*z)-1)/Math.sqrt(C)},time=z=>{const q=Math.sqrt(z),y=yOf(z);return y<=0?1e12:((y/((1-Math.cos(q))/z))**1.5*(q-Math.sin(q))/(q*z)+A*Math.sqrt(y))/Math.sqrt(mu)};
 const z0=(TAU*n)**2*1.0002,z1=(TAU*(n+1))**2*.9998;let lo=z0,hi=z1;for(let i=0;i<26;i++){const p=lo+(hi-lo)/3,q=hi-(hi-lo)/3;if(time(p)<time(q))hi=q;else lo=p}const mid=(lo+hi)/2;if(time(mid)>dt)return [];
 return [[z0,mid,-1],[mid,z1,1]].map(([lo,hi,k])=>{for(let i=0;i<34;i++){const z=(lo+hi)/2;if((time(z)-dt)*k<0)lo=z;else hi=z}const y=yOf((lo+hi)/2),g=A*Math.sqrt(y/mu);return y>0&&Math.abs(g)>1e-6?r2.clone().addScaledVector(r1,-(1-y/a)).multiplyScalar(1/g):null}).filter(Boolean)
}
// Which planets the planner can reach from the orbit you are in.
function tripTo(f){const b=nearBody(f),id=f.target||'Earth';if(!isWorld(id)||id==b.name)return '';const {r,v}=relOf(f),o=orbitOf(r,v,b.mu);return isFinite(o.period)&&o.ap<roam(b)*.8&&o.pe>b.r?(id=='Moon'?'the Moon':id):''}
const peWanted=w=>w.r+(airy(w)?AIR_TOP+(w===WORLDS[0]?300:150):400);
// Tries a burn and tells how close to the middle of the goal it passes.
const closeTo=(goal,want)=>goal.name=='Earth'?250:want*.25,ringed=n=>n=='Earth'||RINGS.some(w=>w.name==n);
function tryBurn(f,t,d,goal){
 const k=(f.trial&&f.trial.t===t?f.trial:f.trial={t,...(c=>{const b=bodyState(bodyNameAt(c.p,t),t);return {b,r:c.p.clone().sub(b.p),v:c.v.clone().sub(b.v)}})(coast(f.p,f.v,f.t,t))}),v=k.v.clone();burnAxes(k.r,k.v).forEach((a,i)=>v.addScaledVector(a,d[i]));
 const home=goal.name=='Earth';if(home&&k.b.name=='Earth')return orbitOf(k.r,v,k.b.mu).pe;const w=trip(k.r.clone().add(k.b.p),v.clone().add(k.b.v),t);if(!w)return 1e9;const l=w.legs.slice(1).find(l=>l.b.name==goal.name);if(l)return l.pe??l.guess;if(home)return 1e9;
 let m=1e9;for(const l of w.legs)for(const [r,q] of l.pts)m=Math.min(m,r.clone().add(bodyState(l.b.name,q).p).distanceTo(bodyState(goal.name,q).p));return m
}
// Corrects a burn at time T until the path really comes to a place at time ta. Returns null when it does not get close.
function aimBurn(f,T0,d,ta,place,tol,tries=14){
 const k=coast(f.p,f.v,f.t,T0),b=bodyState(bodyNameAt(k.p,T0),T0),ax=burnAxes(k.p.clone().sub(b.p),k.v.clone().sub(b.v)),run=d=>{const v=k.v.clone();ax.forEach((a,i)=>v.addScaledVector(a,d[i]));return coast(k.p,v,T0,ta).p.sub(place)};
 let e=run(d),m=e.length();
 for(let n=0;n<tries&&m>tol;n++){
  const h=.01,c=[0,1,2].map(i=>{const q=d.slice();q[i]+=h;return run(q).sub(e).multiplyScalar(1/h)}),M=new T.Matrix3().set(c[0].x,c[1].x,c[2].x,c[0].y,c[1].y,c[2].y,c[0].z,c[1].z,c[2].z);if(Math.abs(M.determinant())<1e-9)break;
  const go=e.clone().applyMatrix3(M.invert()).negate().clampLength(0,12);let k=1,better=false;for(let i=0;i<6;i++,k/=2){const q=[d[0]+go.x*k,d[1]+go.y*k,d[2]+go.z*k],x=run(q);if(x.length()<m){d=q;e=x;m=x.length();better=true;break}}if(!better)break
 }
 return {d,miss:m}
}
// Brings a path that comes near a planet to the wanted height above it.
function finishAim(f,T0,d,goal,want){
 let m=tryBurn(f,T0,d,goal),h=1;
 for(let i=0;i<60&&m>want&&h>.01;i++){let moved=false;for(let q=0;q<3&&m>want;q++)for(const g of [h,-h]){const e=d.slice();e[q]+=g;const x=tryBurn(f,T0,e,goal);if(x<m){m=x;d=e;moved=true;break}}if(!moved)h/=2}
 // Now it passes too low or hits, so open the path until it passes at the wanted height.
 if(m<=want){let ok=null;for(const g of [1,-1]){let lo=0,hi=.05;const at=x=>tryBurn(f,T0,[d[0]+g*x,d[1],d[2]],goal);while(hi<6&&at(hi)<want)hi*=1.6;if(hi>=6)continue;for(let i=0;i<14;i++){const x=(lo+hi)/2;if(at(x)<want)lo=x;else hi=x}const e=at(hi);if(e<(goal.soi||E_SOI)&&(!ok||Math.abs(e-want)<Math.abs(ok.e-want)))ok={e,d:[d[0]+g*hi,d[1],d[2]]}}if(ok){d=ok.d;m=ok.e}}
 return m<(goal.soi||E_SOI)?{t:T0,d}:null
}
// Tries small steps around the cheapest place found in a grid.
function settle(best,cost,a,z,t0,z0){for(let i=0;i<22;i++){let moved=false;for(const [x,y] of [[a,0],[-a,0],[0,z],[0,-z]]){const c=best.t+x>t0&&best.dt+y>z0&&cost(best.t+x,best.dt+y);if(c&&c.c<best.c){best=c;moved=true}}if(!moved){a/=2;z/=2}}return best}
// From one planet or moon to another: wait for a good moment, leave in the right direction, then correct with the real pull.
function crossTrip(f,b,o,r,v,goal,want){
 // Either both circle Earth, or both circle the sun.
 const deep=ringed(b.name)&&ringed(goal.name),MU=deep?SUN.mu:E.mu,ringAt=(n,t)=>{const q=bodyState(n,t);if(deep){const S0=sunState(t);q.p.sub(S0.p);q.v.sub(S0.v)}return q},fa=b.name=='Earth'?SUN.far:b.far,fg=goal.name=='Earth'?SUN.far:goal.far,rs=b.soi||E_SOI,gs=goal.soi||E_SOI;b={...b,soi:rs,far:fa};goal={...goal,soi:gs,far:fg};
 const plane=r.clone().cross(v).normalize(),eb=t=>ringAt(b.name,t),half=Math.PI*Math.sqrt(((b.far+goal.far)/2)**3/MU),w=x=>Math.sqrt(MU/x**3),again=Math.min(deep?2.6e5:26000,TAU/Math.max(1e-6,Math.abs(w(b.far)-w(goal.far)))),
  cost=(t,dt)=>{const p=eb(f.t+t),g=ringAt(goal.name,f.t+t+dt),u=lambert(p.p,g.p,dt,MU,p.p.clone().cross(p.v));if(!u)return null;const x=u.clone().sub(p.v);if(!deep)return {t,dt,x,c:x.length()+t*.0006};
   // Far trips: what leaving and stopping really cost, close to both planets, and a little for the waiting.
   const e=kepler(p.p,u,MU,dt).v.sub(g.v),R0=r.length(),burn=(x2,mu,R)=>Math.sqrt(x2+2*mu/R)-Math.sqrt(mu/R);return {t,dt,x,c:burn(x.lengthSq(),b.mu,R0)+burn(e.lengthSq(),goal.mu,want)+Math.abs(x.dot(plane))/Math.max(1,x.length())*v.length()*1.1+t*.0004}};
 const grid=[];for(let i=0;i<60;i++)for(let j=0;j<14;j++){const c=cost(60+o.period*1.6+again*i/60,half*(.5+j*.075));if(c)grid.push(c)}grid.sort((a,b)=>a.c-b.c);
 // The next good moment is far away: say when, and offer to wait for it.
 if(deep&&grid[0]&&grid[0].t>Math.max(2500,o.period*5)&&!grid.some(c=>c.t<2500&&c.c<grid[0].c+12))return {wait:f.t+grid[0].t-o.period*2.6-rs/250};
 // The cheapest few moments that are not almost the same one.
 const tries=[];if(deep){for(const t of [grid[0]?.t,60+o.period*3,60+o.period*8,60+o.period*13])for(const k of [1,.9,.8,1.1,.7,1.2]){const c=t&&cost(t,half*k);if(c)tries.push(c)}tries.sort((a,b)=>a.c-b.c)}else for(const c of grid){if(tries.length>=6)break;if(tries.every(q=>Math.abs(q.t-c.t)>again*.04||Math.abs(q.dt-c.dt)>half*.2))tries.push(c)}
 const stopAt=performance.now()+(deep?2500:900),flat=r.clone().cross(v).normalize(),seen=[];let spare=null;
 for(const c0 of tries){if(performance.now()>stopAt)break;
  const best=deep?c0:settle(c0,cost,again/60,half*.075,60+o.period,half*.3),speed=best.x.length(),ta=f.t+best.t+best.dt,twice=!deep&&seen.some(q=>Math.abs(q.t-best.t)<again*.01&&Math.abs(q.dt-best.dt)<half*.03),to=bodyState(goal.name,ta).p;
  // Climbing away takes a while, so the burn comes earlier than the moment of leaving. Then really fly the likely ones and keep the closest.
  const exit=k=>{const R0=k.p.length(),pull=2*b.mu*(1/R0-1/b.soi),q0=(R0/b.soi)**2,/* Slower than this it would never get out. */V1=Math.sqrt(Math.max(speed*speed,pull*q0/(1-q0)*1.05)+pull),q=k.v.clone().setLength(V1),e=orbitOf(k.p,q,b.mu),T1=e.before(b.soi)+(isFinite(e.period)&&e.toPe>e.period/2?e.toPe-e.period:e.toPe);return isFinite(T1)&&T1>0?{T1,way:kepler(k.p,q,b.mu,T1),dv:V1-k.v.length()}:null},x0=exit({p:r,v});if(!x0||twice)continue;seen.push(best);
  const lead=x0.T1-b.soi/Math.max(x0.way.v.length(),1),L=[];
  for(let i=0;i<90;i++){const t=best.t-lead-o.period*(.5-i/90);if(t<25)continue;const x=exit(kepler(r,v,b.mu,t));if(x)L.push({t,a:x.way.v.angleTo(best.x),d:x.dv})}
  L.sort((p,q)=>p.a-q.a);const near=[];for(const q of L.slice(0,10)){const out=-best.x.dot(flat)/speed*(v.length()+q.d);for(const [k,n] of [[-.6,0],[0,0],[.6,0],[1.6,0],...(Math.abs(out)>1?[[.3,out*.4],[.3,out*.8],[.3,-out*.4],[.3,-out*.8]]:[])]){const p=coast(f.p,f.v,f.t,f.t+q.t),B=bodyState(b.name,f.t+q.t),w=p.v.clone().sub(B.v);const ax=burnAxes(p.p.clone().sub(B.p),w);near.push({t:q.t,d:[q.d+k,n,0],m:coast(p.p,p.v.clone().addScaledVector(ax[0],q.d+k).addScaledVector(ax[1],n),f.t+q.t,ta).p.distanceTo(to)})}}
  near.sort((p,q)=>p.m-q.m);
  for(const q of near.filter((q,i)=>i==0||i==4||i==9)){const T0=f.t+q.t,z=aimBurn(f,T0,q.d,ta,to,goal.soi*.25,deep?30:14);if(z.miss>goal.soi*1.5)continue;f.trial=null;const e=finishAim(f,T0,z.d,goal,want);if(e)e.ta=ta;const off=e?Math.abs(tryBurn(f,T0,e.d,goal)-want):1e9;if(off<closeTo(goal,want)*2)return e;if(e&&off<goal.soi*.6&&(!spare||off<spare.off))spare={...e,off}}
 }
 // A near miss is fine too: the correction on the way brings it closer.
 return spare
}
// A correction on a long trip around the sun: aims again for where the planet will be, and tries other arrival times too.
function farFix(f,T,at,goal,want){
 let best=null;const ta0=T.ta>at+4000?T.ta:at+7e4,stop=performance.now()+1500,gs=goal.soi||E_SOI;
 for(const k of [0,.06,-.06,.14,-.14,.25,.4]){const ta=at+(ta0-at)*(1+k),z=aimBurn(f,at,[0,0,0],ta,bodyState(goal.name,ta).p,gs*.1,30);
  if(z.miss<gs*1.5&&Math.hypot(...z.d)<120&&(!best||Math.hypot(...z.d)<best.c-2)){f.trial=null;const e=finishAim(f,at,z.d,{...goal,soi:gs},want);if(e)best={d:e.d,ta,c:Math.hypot(...e.d)}}
  if(best&&best.c<25||performance.now()>stop)break}
 f.trial=null;return best
}
// Changes a burn in small steps until the path passes at the wanted height.
function tuneBurn(f,at,d,goal,want){
 const miss=d=>Math.abs(tryBurn(f,at,d,goal)-want);let m=miss(d),h=.4;for(let i=0;i<70&&m>25&&h>.0004;i++){let moved=false;for(let q=0;q<3;q++)for(const g of [h,-h]){const e=d.slice();e[q]+=g;const x=miss(e);if(x<m){m=x;d=e;moved=true;break}}h=moved?h*1.5:h/2}return {d,m}
}
function planTrip(f){
 weigh(f); const name=tripTo(f);if(!name)return false;const goal=WORLDS.find(w=>w.name==(f.target||'Earth')),{b,r,v}=relOf(f),o=orbitOf(r,v,b.mu),want=peWanted(goal);let best=null;f.trial=null;
 const far_=RINGS.includes(WORLDS.find(w=>w.name==goal.name))||RINGS.some(w=>w.name==b.name);
 if(far_&&b.name!='Sun'&&!(ringed(b.name)&&ringed(goal.name))){notify('Go to Earth first. Trips between '+(ringed(b.name)?b.name+' and '+worldText(goal.name):worldText(b.name)+' and '+goal.name)+' start from there');return false}
 if(far_&&b.name!='Sun'||goal.name!='Earth'&&b.name!='Earth'&&b.name!='Sun')best=crossTrip(f,b,o,r,v,goal,want);
 else if(goal.name!='Earth'||b.name=='Sun'){
  const goalAt=T1=>b.name=='Sun'?bodyState(goal.name,T1).p.sub(sunState(T1).p):bodyState(goal.name,T1).p,goalFar=goal.far||SUN.far;
  // First guess from the time it takes to fly there, then corrected with the real pull of every planet.
  const half=Math.PI*Math.sqrt(((r.length()+goalFar)/2)**3/b.mu),side=r.clone().cross(v),cost=(t,dt)=>{const k=kepler(r,v,b.mu,t),u=lambert(k.p,goalAt(f.t+t+dt),dt,b.mu,side);if(!u)return null;const push=u.sub(k.v);return {t,dt,c:push.length(),d:burnAxes(k.p,k.v).map(a=>push.dot(a))}};
  const stopAt=performance.now()+900;let near=1e12;
  for(const lap of [0,1,3,6]){
   const L=[],tries=[];for(let i=0;i<72;i++)for(let j=0;j<16;j++){const c=cost(40+o.period*(lap+i/72),half*(.45+j*.075));if(c)L.push(c)}L.sort((a,b)=>a.c-b.c);
   for(const c of L){if(tries.length>=3||c.c>L[0].c*1.4)break;if(tries.every(q=>Math.abs(q.t-c.t)>o.period*.06||Math.abs(q.dt-c.dt)>half*.2))tries.push(c)}
   for(const c of tries){const g=settle(c,cost,o.period/72,half*.075,30,0);f.trial=null;const e=finishAim(f,f.t+g.t,g.d,goal,want),off=e?Math.abs(tryBurn(f,e.t,e.d,goal)-want):1e12;if(off<near){near=off;best=e}if(near<=closeTo(goal,want)||performance.now()>stopAt)break}
   if(near<=closeTo(goal,want)||performance.now()>stopAt)break
  }
 }else{
  // Going home: find the smallest forward burn that drops the path to the wanted height above Earth.
  const R=r.length(),fall=Math.sqrt(E.mu/b.far)*(1-Math.sqrt(2*want/(b.far+want))),base=Math.sqrt(fall*fall+2*b.mu/R)-Math.sqrt(b.mu*(2/R-1/o.a)),N=36,at=(t,x)=>tryBurn(f,t,[x,0,0],goal);
  for(let k=0;k<14&&!best;k++){const x=base*(.94+k*.04);let q=null;const L=[];for(let i=0;i<=N;i++){L.push(at(f.t+30+o.period*i/N,x));if(L[i]<want&&(!q||L[i]<L[q]))q=i}
   if(q!=null){while(q<N*1.5&&(L[q+1]??=at(f.t+30+o.period*(q+1)/N,x))<want)q++;let lo=f.t+30+o.period*q/N,hi=lo+o.period/N;for(let i=0;i<16;i++){const t=(lo+hi)/2;if(at(t,x)<want)lo=t;else hi=t}best={t:hi,d:[x,0,0]}}}
 }
 if(best?.wait){f.trial=null;warpTo(best.wait,'the best moment to leave for '+name);notify('The best moment to leave for '+name+' is in '+clock(best.wait-f.t)+'. Time speeds up until then. Plan the trip again when it slows down');return false}
 if(best&&Math.abs(tryBurn(f,best.t,best.d,goal)-want)>closeTo(goal,want)){let ok=null;for(const k of [0,.03,-.03,.08,-.08,.15]){const at=best.t+k*o.period;if(at<f.t+20)continue;f.trial=null;const z=tuneBurn(f,at,best.d,goal,want);if(!ok||z.m<ok.m)ok={...z,t:at};if(z.m<closeTo(goal,want))break}best={t:ok.t,d:ok.d,ta:best.ta}}
 f.trial=null;if(!best){notify('No good path to '+name+' found from here. '+(b.name!='Earth'&&goal.name!='Earth'?'Plan a trip to Earth first, or try again later':'Try a rounder orbit'));return false}
 tripNode(f,{to:goal.name,name,from:b.name,fixes:0,ta:best.ta},'leave',best.t,best.d);
 const s=tripSum(f);notify('Trip to '+name+' planned: '+burnSize(f).toFixed(1)+' m/s to leave'+(s.stop?', about '+s.stop.toFixed(0)+' m/s to stop there':'')+(s.short?'. Not enough fuel for all of it!':''));return true
}
// ---- Meeting the station or another craft that goes round the same planet.
function meetGoal(f){
 if(!f.target||isWorld(f.target))return null;const g=targetAt(f);if(!g)return null;const {b,r,v}=relOf(f),o=orbitOf(r,v,b.mu);
 return bodyNameAt(g.at(f.t),f.t)==b.name&&isFinite(o.period)&&o.ap<roam(b)*.8&&o.pe>b.r&&g.at(f.t).distanceTo(f.p)>400?g:null
}
const goalSpeed=(g,t)=>g.at(t+.25).sub(g.at(t-.25)).multiplyScalar(2);
// A place to the side of it. Craft arrive from above, below or behind, so this keeps the way free.
const besideGoal=(g,t)=>{const p=g.at(t),b=bodyState(bodyNameAt(p,t),t);return p.addScaledVector(p.clone().sub(b.p).cross(goalSpeed(g,t).sub(b.v)).normalize(),80)};
// When to stop: at the planned time, or 105 m before the target when the path would lead right through it.
function stopTime(f,g,ta){
 let t=Math.max(f.t+5,ta-500),k=coast(f.p,f.v,f.t,t),first=null,near=1e12;const end=ta+25;
 for(;t<=end;t+=2){const d=k.p.distanceTo(g.at(t));if(d<105&&first==null)first=t;if(t<=ta||first!=null)near=Math.min(near,d);k=coast(k.p,k.v,t,t+2)}
 return first!=null&&near<55?Math.min(first,ta):ta
}
function planMeet(f){
 weigh(f); const g=meetGoal(f);if(!g)return false;const {b,r,v}=relOf(f),o=orbitOf(r,v,b.mu),side=r.clone().cross(v),low=Math.min(b.r+(airy(b)?AIR_TOP+90:150),o.pe-40),
  cost=(t,dt)=>{const T1=f.t+t+dt,c=bodyState(b.name,T1),k=kepler(r,v,b.mu,t),to=g.at(T1).sub(c.p),goal=goalSpeed(g,T1).sub(c.v),n0=Math.floor(dt/o.period);let best=null;
   for(const n of n0>1?[n0-1,n0]:n0?[0,1]:[0])for(const u of n?lambertRound(k.p,to,dt,b.mu,side,n):[lambert(k.p,to,dt,b.mu,side)]){if(!u||orbitOf(k.p,u,b.mu).pe<low)continue;const e=kepler(k.p,u,b.mu,dt),push=u.clone().sub(k.v),stop=goal.clone().sub(e.v).length(),x=push.length()+stop+(t+dt)*.0025;if(!best||x<best.c)best={t,dt,stop,c:x,d:burnAxes(k.p,k.v).map(a=>push.dot(a))}}return best};
 let best=null;for(let i=0;i<24;i++)for(let j=0;j<48;j++){const c=cost(30+o.period*i*.06,o.period*(.16+j*(j<16?.065:.16)));if(c&&(!best||c.c<best.c))best=c}if(best)best=settle(best,cost,o.period*.03,o.period*.03,25,o.period*.08);
 const T0=best&&f.t+best.t,ta=best&&T0+best.dt,z=best&&aimBurn(f,T0,best.d,ta,besideGoal(g,ta),15);
 if(!z||z.miss>300){notify('No good path to '+g.name+' found from here. Try again in a moment');return false}
 tripNode(f,{to:f.target,name:g.name,from:b.name,meet:true,at:ta,dv:best.stop,fixes:0},'leave',T0,z.d);const s=tripSum(f);
 notify('Trip to '+g.name+' planned: '+burnSize(f).toFixed(1)+' m/s to go there, about '+s.stop.toFixed(1)+' m/s to match its speed'+(s.short?'. Not enough fuel for all of it!':''));return true
}
// ---- The rest of the trip. After each burn the next one is worked out: small corrections, then the burn that stops you there.
function tripNode(f,T_,step,t,d){const go=T_.fly;setNode(f,t,d.map(x=>Math.round(x*1000)/1000));f.trip=T_;T_.step=step;fallT=9;planSig='';planUI();if(go&&!f.push&&f.engines&&f.fuel>0){f.auto='burn';f.hold=null}}
// The burn that makes the path round at the planned moment.
function roundBurn(f){const q=nodeAt(f),up=q.r.clone().normalize(),side=q.v.clone().addScaledVector(up,-q.v.dot(up)).normalize().multiplyScalar(Math.sqrt(q.b.mu/q.r.length())).sub(q.v);return burnAxes(q.r,q.v).map(a=>side.dot(a))}
// Where the path passes the planet you are going to, before or after the planned burn.
function tripPass(f,w){
 const {b,r,v}=relOf(f),name=f.trip.to,out=(b,pe,a,t)=>({b,pe,t,dv:Math.sqrt(Math.max(0,b.mu*(2/pe-1/a)))-Math.sqrt(b.mu/pe)});
 const l=w?.legs.find((l,i)=>(i||b.name!=name)&&l.b.name==name);if(l)return l.pe!=null?out(l.b,l.pe,l.a,l.peT):l.guess>0&&l.ga?out(l.b,l.guess,l.ga,l.peT):{b:l.b,pe:l.guess,t:l.peT,dv:0};
 const n=f.node&&!f.node.w&&w===way?.plan?planned(f):{b,r,v,t:f.t};if(n.b.name!=name)return null;const o=orbitOf(n.r,n.v,n.b.mu);return o.toPe>0?out(n.b,o.pe,o.a,n.t+o.toPe):null
}
function tripSum(f){
 const T=f.trip,p=T.meet||T.step=='arrive'?null:tripPass(f,f.node&&!f.node.w?way?.plan:way?.now),stop=T.step=='arrive'?0:T.meet?T.dv:S.flyBy?0:p?p.dv:0,now=f.node?f.node.w?vec(f.node.w).length():burnSize(f):0;
 return {p,stop,dv:now+stop,short:now+stop>sumUp(dvLeft(f)),fuel:fuelFor(f,now+stop),at:T.step=='arrive'?f.node?.t:T.meet?T.at:p?.t}
}
function tripStep(f){
 const T=f.trip,end=t=>{f.trip=null;planSig='';fallT=9;if(f===fly){notify(t);planUI()}};if(f.phase!='Flight')return end('Trip over');if(ctrlLoss(f)||f.auto)return;
 if(T.step=='arrive')return end(T.meet?'You are next to '+T.name+'. Go the last bit yourself and dock':'You are in orbit around '+T.name+'. Trip done');
 if(T.meet){
  const g=f.target==T.to&&targetAt(f),left=T.at-f.t;if(!g)return end('The target is gone or was changed, so the trip ends here');
  const k=coast(f.p,f.v,f.t,Math.max(f.t+5,T.at)),miss=k.p.distanceTo(besideGoal(g,T.at));
  if(miss>35&&left>70&&T.fixes<4){const at=f.t+Math.max(20,Math.min(left*.35,left-60)),z=aimBurn(f,at,[0,0,0],T.at,besideGoal(g,T.at),10);if(z.miss<miss*.5&&Math.hypot(...z.d)>.06){T.fixes++;return tripNode(f,T,'fix',at,z.d)}}
  const at=Math.max(f.t+5,stopTime(f,g,T.at)),b=bodyState(bodyNameAt(k.p,at),at);if(at!=T.at)Object.assign(k,coast(f.p,f.v,f.t,at));const push=goalSpeed(g,at).sub(k.v);T.dv=push.length();if(T.dv<.06)return end('You are next to '+T.name+'. Go the last bit yourself and dock');
  return tripNode(f,T,'arrive',at,burnAxes(k.p.clone().sub(b.p),k.v.clone().sub(b.v)).map(a=>push.dot(a)))
 }
 lookAhead(f);const goal=WORLDS.find(w=>w.name==T.to),want=peWanted(goal),p=tripPass(f,way?.now),left=p?p.t-f.t:0,off=p?Math.abs(p.pe-want):1e9;
 if((off>250||!p)&&T.fixes<(RINGS.some(w=>w.name==T.to||w.name==T.from)?6:3)&&(!p||left>180)){
  if(!p&&ringed(T.to)&&(ringed(T.from)||T.from=='Sun')){
   const near=nearBody(f).name,out=way?.now?.legs.find(l=>l.b===SUN),spots=near=='Sun'?[f.t+60]:[f.t+45,...(out?[out.t0+300]:[])];
   for(const at of spots){const q=farFix(f,T,at,goal,want);if(q){T.fixes++;T.ta=q.ta;return tripNode(f,T,'fix',at,q.d)}}
  }
  // A small correction on the way. It is cheapest early, but the path is known better once the first planet is behind.
  const l=way?.now?.legs[1],here=nearBody(f).name,at=here==T.to?f.t+30:l&&(here!='Earth'||l.b===SUN)?l.t0+30:here=='Sun'?f.t+Math.max(60,left*(T.fixes>2?.6:.05)):f.t+Math.max(30,Math.min(600,left*.3));f.trial=null;
  const {d,m}=tuneBurn(f,at,[0,0,0],goal,want);f.trial=null;
  if(m<off*.6&&m<goal.r&&Math.hypot(...d)>.055){T.fixes++;return tripNode(f,T,'fix',at,d)}
 }
 if(!p)return end('The path no longer reaches '+T.name+'. Plan the trip again');
 if(p.pe<goal.r+(airy(goal)?AIR_TOP*.6:60))return end('Careful, the path hits '+T.name+'. Change it on the map');
 if(S.flyBy)return end('On the way to '+T.name+'. You pass it '+kmText(p.pe-goal.r)+' up, without stopping');
 tripNode(f,T,'arrive',Math.max(f.t+5,p.t),[0,0,0]);f.node.d=roundBurn(f).map(x=>Math.round(x*1000)/1000);T.stopDv=burnSize(f);lookAhead(f);planUI();if(f===fly&&burnSize(f)>sumUp(dvLeft(f)))notify('Not enough fuel to stop at '+T.name)
}
function tripText(f){
 const T=f.trip,s=tripSum(f),n=f.node,L=[],inT=t=>t-f.t>0?'in '+clock(t-f.t):'now',size=()=>n.w?vec(n.w).length():burnSize(f);
 if(T.step=='leave')L.push('Leave '+(T.from=='Moon'?'the Moon':T.from)+(T.meet?"'s old orbit":'')+' · '+size().toFixed(1)+' m/s · '+inT(n.t));if(T.step=='fix')L.push('Correct the path · '+size().toFixed(2)+' m/s · '+inT(n.t));
 if(T.step=='arrive')L.push((T.meet?'Match speed with ':'Stop at ')+T.name+' · '+size().toFixed(1)+' m/s · '+inT(n.t));
 else if(!s.at)L.push('This path does not reach '+T.name);else if(s.stop)L.push((T.meet?'Match speed with ':'Stop at ')+T.name+' · about '+s.stop.toFixed(1)+' m/s · '+inT(s.at));else L.push('Pass '+T.name+' · '+inT(s.at));
 return L.map((x,i)=>(i+1)+'. '+x).join('\n')+'\nFuel for this: '+s.fuel.toFixed(1)+' of '+f.fuel.toFixed(1)+(s.short?' · not enough':'')
}
// ---- Handles around a planned burn. Pull one away to push that way, or drag the middle along the path.
const giz=document.createElement('div');giz.id='mapGiz';mapPanel.insertBefore(giz,mapSide);
const gizAxes=[['pro','Prograde',0,1],['retro','Retrograde',0,-1],['nor','Normal',1,1],['anti','Anti-normal',1,-1],['out','Radial out',2,1],['in','Radial in',2,-1]].map(([c,title,i,k])=>{
 const e=document.createElement('button');e.className=c;e.title=title+' · drag, or use the wheel';giz.appendChild(e);const a={e,i,k,x:1,y:0};let from=null,pull=0,timer=0;
 const add=n=>{const f=planCraft();if(!f?.node||f.node.w)return stop();f.node.d[i]=Math.round((f.node.d[i]+n*k)*100)/100;lookAhead(f);planUI();drawMap()},stop=()=>{clearInterval(timer);timer=0;from=null;pull=0;e.style.boxShadow=''};
 e.onpointerdown=ev=>{ev.preventDefault();ev.stopPropagation();stop();from=[ev.clientX,ev.clientY,a.x,a.y];try{e.setPointerCapture(ev.pointerId)}catch(x){}timer=setInterval(()=>{const p=Math.abs(pull)<5?0:Math.sign(pull)*Math.min(12,((Math.abs(pull)-4)/28)**2*2+.25);if(p)add(p*.06)},60)};
 e.onpointermove=ev=>{if(from){pull=(ev.clientX-from[0])*from[2]+(ev.clientY-from[1])*from[3];e.style.boxShadow='0 0 0 '+Math.min(9,Math.abs(pull)/8)+'px #ffffff44'}};e.onpointerup=e.onpointercancel=e.onlostpointercapture=stop;
 e.addEventListener('wheel',ev=>{ev.preventDefault();ev.stopPropagation();add(ev.deltaY<0?.25:-.25)},{passive:false});return a});
const gizMid=document.createElement('button');gizMid.className='mid';gizMid.title='Drag along the path to move the burn';giz.appendChild(gizMid);
let gizHeld=false;gizMid.onpointerdown=ev=>{ev.preventDefault();ev.stopPropagation();gizHeld=true;try{gizMid.setPointerCapture(ev.pointerId)}catch(x){}};gizMid.onpointermove=ev=>{if(gizHeld&&planCraft()?.node&&!planCraft().node.w)pickOrbit(ev.clientX,ev.clientY,140)};gizMid.onpointerup=gizMid.onpointercancel=()=>gizHeld=false;
function drawGiz(put,w,h){
 const f=planCraft();if(!f?.node||f.node.w||f!==mapPick()&&mapFocus!=f.id&&!isWorld(mapFocus)){giz.style.display='none';return}
 const q=nodeAt(f),c=put(q.r.clone().add(drawnAt(q.b.name,f))),m=c.clone().project(mapCamera);if(m.z>1||Math.abs(m.x)>1||Math.abs(m.y)>1){giz.style.display='none';return}
 const X=(m.x+1)*w/2,Y=(1-m.y)*h/2,size=c.distanceTo(mapCamera.position)*.05;giz.style.display='block';giz.style.transform=`translate(${X}px,${Y}px)`;
 const ax=burnAxes(q.r,q.v);for(const a of gizAxes){const t=c.clone().addScaledVector(ax[a.i],a.k*size).project(mapCamera),x=(t.x+1)*w/2-X,y=(1-t.y)*h/2-Y,l=Math.hypot(x,y)||1,far=34+Math.min(1,l/(h*.06))*30;a.x=x/l;a.y=y/l;a.e.style.transform=`translate(${a.x*far}px,${a.y*far}px)`;a.e.style.zIndex=t.z<m.z?2:1}
}
// Clicking your own orbit places a burn there.
function pickOrbit(x,y,d0=18){
 const f=planCraft();if(!f)return false;const {b,r,v}=relOf(f),o=orbitOf(r,v,b.mu),w=gcMap.clientWidth,h=gcMap.clientHeight,box=gcMap.getBoundingClientRect(),origin=focusPoint().multiplyScalar(1/E.r),eye=mapCamera.position.clone().add(origin).multiplyScalar(E.r);
 const span=isFinite(o.period)?o.period:4000;let best=null;const legs=way?.id==f.id&&way.now?way.now.legs.flatMap(l=>{const c=drawnAt(l.b.name,f);return l.pts.map(q=>[q[0].clone().add(c),q[1]-f.t])}):null;for(let i=1;i<(legs?legs.length:360);i++){let t,at;if(legs)[at,t]=legs[i];else{t=span*i/360;const k=kepler(r,v,b.mu,t);if(k.p.length()<b.r)break;at=k.p.add(b.p)}if(t<3)continue;if(hiddenByPlanet(eye,at,f.t,true))continue;const q=at.multiplyScalar(1/E.r).sub(origin).project(mapCamera);if(q.z>1)continue;const d=Math.hypot((q.x+1)*w/2+box.left-x,(1-q.y)*h/2+box.top-y);if(d<d0){d0=d;best=t}}
 if(best==null)return false;setNode(f,f.t+best);return true
}
const planBox=document.createElement('div');planBox.id='mapPlan';planBox.className='p';mapPanel.appendChild(planBox);let planSig='',planRead=null,tripRead=null,planVals=[];
function planUI(force){
 const f=planCraft(),near=mapStation&&mapObj?.userData.e,sig=[f&&f.id,!!(fly&&noSignal(fly)),!!(f&&f.node),!f&&!!fly?.node&&!!fly.node.w,airPathOpen(),!!S.mapFall,near?near[12]?.tier:0,!!S.telemetry2,f&&f.auto=='burn',f&&f.hold=='node',f&&f.target,f&&tripTo(f),f&&!!meetGoal(f),f&&f.trip&&f.trip.step+f.trip.to,!!S.flyBy,f&&!!planeCross(f),way?.now?.legs[1]?.b.name].join();
 if(sig!==planSig||force&&!planBox.firstChild){planSig=sig;planBox.innerHTML='';planVals=[];planRead=tripRead=null;
  const el=(tag,text,to=planBox)=>{const e=document.createElement(tag);e.textContent=text;to.appendChild(e);return e},btn=(t,fn,to,on)=>{const e=el('button',t,to);e.onclick=()=>{fn();e.blur()};if(on)e.className='on';return e};
  // Buttons that repeat while held.
  const hold=(t,fn,to)=>{const e=el('button',t,to);let k=0,n=0;const stop=()=>{clearInterval(k);k=0};e.onpointerdown=ev=>{ev.preventDefault();fn();n=0;stop();k=setInterval(()=>{if(++n>3)fn()},110)};e.onpointerup=e.onpointerleave=e.onpointercancel=stop;e.onclick=ev=>{if(ev.detail===0)fn()}};
  const fold=el('button',S.planShut?'Burn plan ▸':'Burn plan ▾');fold.className='fold';fold.onclick=()=>{S.planShut=!S.planShut;planSig='';planUI();drawMap()};
  if(!S.planShut){
  if(f&&f.trip){el('b','Trip to '+f.trip.name);tripRead=el('small','');tripRead.className='trip'}
  if(f&&f.node){
   ['Prograde','Normal','Radial'].forEach((name,i)=>{const row=el('div','');row.className='dv';el('span',name,row);const add=n=>()=>{if(!f.node||f.node.w)return;f.node.d[i]=Math.round((f.node.d[i]+n)*10)/10;lookAhead(f);planUI();drawMap()};hold('−−',add(-5),row);hold('−',add(-.5),row);planVals.push(el('b','',row));hold('+',add(.5),row);hold('++',add(5),row)});
   const row=el('div','');row.className='dv';el('span','Time',row);const mv=n=>()=>{if(!f.node||f.node.w)return;f.node.t=Math.max(f.t+5,f.node.t+n);lookAhead(f);planUI();drawMap()};hold('−−',mv(-10),row);hold('−',mv(-1),row);planVals.push(el('b','',row));hold('+',mv(1),row);hold('++',mv(10),row);
   planRead=el('small','');const r2=el('div','');r2.className='acts';
   btn('Make it round',()=>{if(!f.node||f.node.w)return;f.node.d=roundBurn(f).map(x=>Math.round(x*10)/10);lookAhead(f);planUI();drawMap()},r2);
   btn(f.hold=='node'?'Aiming':'Aim at it',()=>setHold('node'),r2,f.hold=='node');
   btn(f.auto=='burn'?'Burning for you':'Do it for me',()=>{if(f.auto=='burn')cancelAuto();else setAuto('burn')},r2,f.auto=='burn');btn(f.trip?'Cancel trip':'Remove',()=>{clearNode(f);lookAhead(f);planUI();drawMap()},r2);
   const turn=k=>()=>{if(!f.node||f.node.w)return;const q=nodeAt(f),o=orbitOf(q.r,q.v,q.b.mu);if(!isFinite(o.period)||way?.now){notify('This path does not go round');return}if(f.node.t+k*o.period<f.t+10){notify('That moment has passed');return}setNode(f,f.node.t+k*o.period)};btn('One orbit sooner',turn(-1),r2);btn('One orbit later',turn(1),r2);if(!netPlay())btn('Speed time up to it',()=>warpTo(burnStart(f)-20,'the burn'),r2)
  }else if(f){el('small','Click your orbit to plan a burn there, or start with one of these.');const o=orbitOf(...(q=>[q.r,q.v,q.b.mu])(relOf(f))),row=el('div','');row.className='acts';if(isFinite(o.ap))btn('At the highest point',()=>setNode(f,f.t+orbitOf(...(q=>[q.r,q.v,q.b.mu])(relOf(f))).toAp),row);btn('At the lowest point',()=>setNode(f,f.t+Math.max(5,orbitOf(...(q=>[q.r,q.v,q.b.mu])(relOf(f))).toPe)),row);btn('In one minute',()=>setNode(f,f.t+60),row);planRead=el('small','')}
  else if(fly?.node&&noSignal(fly)){const v=fly;el('small','No contact, so this burn '+(v.auto=='burn'?'runs by itself as ordered.':'cannot start. You can change it again when nothing blocks the way to Earth, or remove it now.'));if(v.auto!='burn')btn('Remove the burn',()=>{clearNode(v);lookAhead(v);planSig='';planUI();drawMap()}).classList.add('wide')}
  else el('small',fly&&noSignal(fly)?noSignal(fly)+'.':fly?'Burns can be planned once you fly in space.':'Fly a craft to plan burns.');
  if(f){const g=tripTo(f),cr=planeCross(f),row=el('div','');row.className='acts';if(g)btn((f.trip?'Plan again to ':'Plan a trip to ')+g,()=>planTrip(f),row);const mg=meetGoal(f);if(mg)btn('Plan a trip to '+mg.name,()=>planMeet(f),row);if(g&&(!f.trip||f.trip.step!='arrive'))btn('Stop there: '+(S.flyBy?'no':'yes'),()=>{S.flyBy=!S.flyBy;planSig='';planUI()},row,!S.flyBy);if(cr&&cr[0].deg>.3)btn('Match its tilt',()=>matchPlane(f),row);
   const m=way?.now?.legs[1];if(m&&!netPlay())btn('Speed time up to '+(m.b.name=='Moon'?'the Moon':m.b.name),()=>{const l=way?.now?.legs[1];if(l)warpTo(l.t0+2,'you reach '+(l.b.name=='Moon'?'the Moon':l.b.name))},row);
   if(!g&&!cr&&!mg)el('small','Tip: choose Target next to a planet in the list to get help with the trip there.')}
  if(airPathOpen())btn(S.mapFall?'Path through the air: on':'Path through the air: off',()=>{S.mapFall=!S.mapFall;fall=fallShown=null;planUI();drawMap()},planBox,S.mapFall).classList.add('wide');
  else{const up=near?STATION2:POCKET2,ok=near||S.items['pocket telemetry']>0;el('small','See where you will come down: upgrade '+(near?'this tracking station':'your pocket telemetry, or a tracking station')+'.');if(ok)btn('Upgrade · '+Object.entries(up).map(([k,n])=>n+' '+k).join(', '),()=>{if(!can(up)){notify('You need '+need(up));return}pay(up);if(near){near[12]={...near[12],tier:2};stationTier(mapObj)}else S.telemetry2=1;S.mapFall=true;save();planUI();drawMap()}).classList.add('wide')}
  }}
 if(f&&planVals.length&&f.node){f.node.d.forEach((x,i)=>planVals[i].textContent=(x>0?'+':'')+x.toFixed(1));planVals[3].textContent=f.node.w?'now':clock(f.node.t-f.t)}
 if(tripRead&&f?.trip&&f.node){const t=tripText(f);if(tripRead.textContent!==t)tripRead.textContent=t}
 if(planRead){let t='';if(f?.node){const n=planned(f),o=orbitOf(n.r,n.v,n.b.mu);t=(f.node.w?n.push.length().toFixed(1)+' m/s left':'Change '+burnSize(f).toFixed(1)+' of '+sumUp(dvLeft(f)).toFixed(0)+' m/s · burn '+burnTime(f).toFixed(0)+' s · fuel '+fuelFor(f,burnSize(f)).toFixed(1)+' of '+f.fuel.toFixed(1))+(way?.plan?'. ':' · new orbit '+(o.pe<n.b.r?'hits the ground':kmText(o.pe-n.b.r))+' to '+(isFinite(o.ap)?kmText(o.ap-n.b.r):'escape')+'. ')}
  if(f&&way&&way.id==f.id)t+=wayText(way.plan||way.now,f);
  if(meetInfo&&f&&!(way?.plan||way?.now)?.legs.slice(1).some(l=>l.b.name==f.target))t+='Closest to '+meetInfo.name+': '+kmText(meetInfo.d)+' in '+clock(meetInfo.t-f.t)+'. ';if(fallShown&&S.mapFall)t+=fallShown.none||(fallShown.air?'Peak heat '+Math.min(100,Math.round(fallShown.hot))+'%. ':'')+(fallShown.end=='land'?'Reaches the ground at '+Math.round(fallShown.speed)+' m/s without a parachute.':'');if(planRead.textContent!==t)planRead.textContent=t}
}
function stationTier(o){
 if(o.userData.tier||o.userData.e?.[12]?.tier!=2)return;o.userData.tier=2;const g=new T.Group(),k=machineTools(g,[]),w=paintOf(0xe6ebee,{roughness:.45,metalness:.15});
 k.ring(1.62,.045,glow,0,.24,0);for(const [x,z] of [[-1.22,-.55],[1.22,-.55]]){k.c(.05,.08,1.5,10,steel,x,.95,z);k.dome(.32,.13,w,x,1.76,z,x<0?2.2:-2.2);k.c(.1,.1,.12,12,dark,x,1.68,z);k.o(.045,glow,x+(x<0?-.2:.2),1.98,z)}
 weld(g);o.add(g)}
// ---- Time warp in the map. Time keeps running while the map is open.
let mapRun=false,groundWarp=0,mapDrawT=0,mapListT=0;
const mapBar=document.createElement('div');mapBar.id='mapBar';mapBar.className='p';mapPanel.appendChild(mapBar);
const mapNote=document.createElement('small');mapNote.id='mapNote';mapPanel.appendChild(mapNote);
const mapBtn=(t,title,fn)=>{const b=document.createElement('button');b.textContent=t;b.title=title;b.onclick=()=>{fn();b.blur()};mapBar.appendChild(b);return b};
const mapSlow=mapBtn('−','Slower (,)',()=>mapWarp(-1)),mapPlay=mapBtn('','Pause or run (Space)',()=>mapToggleRun()),mapFast=mapBtn('+','Faster (.)',()=>mapWarp(1));
const mapRate=()=>warps[fly?fly.warp:groundWarp];
function mapBarText(){const s=mapRun?'Running ×'+mapRate():'Paused ▶';if(mapPlay.textContent!==s)mapPlay.textContent=s;mapPlay.className=mapRun?'on':''}
function mapToggleRun(on=!mapRun){if(Net.on)on=true;mapRun=on;mapBarText()}
function mapWarp(n){
 if(Net.on){if(n>0)notify('Time warp is off in multiplayer');return}
 if(!mapRun){if(n>0)mapToggleRun(true);return}
 if(air){if(n>0)notify('Stop driving first to make time go faster');return}
 if(fly)warpStep(n);else groundWarp=Math.max(0,Math.min(warps.length-1,groundWarp+n));mapBarText()
}
function mapTick(dt){
 mapBarText();planTick(dt);if(!mapRun)return;
 if((mapDrawT+=dt)>.03){mapDrawT=0;if(!isWorld(mapFocus)&&mapFocus!='Station'&&!vehicles.some(v=>v.id==mapFocus)&&!(Net.on&&ghostById(mapFocus)))focusMap(globeKey());else drawMap()}
 if((mapListT+=dt)>.8){mapListT=0;mapList()}
}
// ---- Pause menu.
let paused=false,pausedAt=0,pauseDraw=false,pauseShown=0,wantUnlock=0;
const pausePanel=document.createElement('div');pausePanel.id='pausePanel';document.body.appendChild(pausePanel);
const smeltOpen=()=>$('smelt').style.display=='block';
function pauseGame(){
 if(paused||$('menu'))return;if(mapOpen)toggleMap();if(open)toggle();if(smeltOpen())closeSmelt();
 paused=true;pausedAt=performance.now();mouseHeld=false;releaseMouse();save();document.body.classList.add('paused');showPause()
}
function resumeGame(){
 if(!paused)return;if(smeltOpen())closeSmelt();paused=false;pausePanel.style.display='none';document.body.classList.remove('paused');Object.keys(keys).forEach(k=>keys[k]=0);
 if(!COARSE&&!mouseFree)lockMouse();
}
function showPause(){
 pausePanel.innerHTML='<div><h2>'+(Net.on?'Menu':'Paused')+'</h2>'+(Net.on?'<small style="text-align:center">The world keeps running while you are here</small>':'')+'</div>';const box=pausePanel.firstChild,add=(t,sub,fn)=>{const b=document.createElement('button');b.textContent=t;if(sub){const s=document.createElement('small');s.textContent=sub;b.appendChild(s)}b.onclick=()=>fn(b);box.appendChild(b);return b};
 if(Solo.name&&!Net_on()){const n=document.createElement('small');n.style.textAlign='center';n.textContent=Solo.name;box.append(n)}
 add('Resume','Esc',resumeGame);if(Net.on&&!Net.lost)add('Copy the code '+Net.code,'Send it to friends so they can join',b=>{navigator.clipboard?.writeText(Net.code).then(()=>b.firstChild.textContent='Copied '+Net.code,()=>{})});if(Net.slot)add('Show my player key','For continuing on another device. Keep it private',b=>{b.firstChild.textContent=Net.showKey();const s=b.querySelector('small');s.textContent='Write it down. Anyone who has it can play as you';navigator.clipboard?.writeText(Net.showKey()).then(()=>s.textContent='Copied. Anyone who has it can play as you',()=>{})});if(Net.on&&!Net.lost)add('Friends and teams','F2',openFriends);add('Settings','',openSettings);add('Controls','',showControls);add('Guide','',()=>guide.onclick());
 if(farAway()){let t=0;add('Use your emergency capsule','Takes you home to Earth by yourself. Your craft and buildings stay where they are',b=>{if(performance.now()-t>3000){t=performance.now();b.firstChild.textContent='Press again to go home';return}resumeGame();callHome()})}
 const plane=air&&!air.boat;add('Save game',plane?'Land the plane first':'The game also saves by itself',b=>{if(plane)return;save();if(!Net.slot){b.firstChild.textContent='Saved';return}b.firstChild.textContent='Saving…';Net.flush().then(ok=>b.firstChild.textContent=ok?'Saved on the server':Net.moved?'Not saved. You are playing in another window or device':'Saved in this browser')}).disabled=!!plane;
 add('Monsters · '+(S.monsters?'on':'off'),'They come at night and break what you have built',b=>{S.monsters=S.monsters?0:1;save();b.firstChild.textContent='Monsters · '+(S.monsters?'on':'off')});
 let snap=null;try{snap=localStorage[KEY+'_revert']}catch(e){}
 if(snap&&!Net.on){let t=0;add('Go back to before the last launch','',b=>{if(performance.now()-t>3000){t=performance.now();b.firstChild.textContent='Press again. You lose everything since that launch';return}revertArmed=performance.now();revertLaunch()})}
 if(S.aside?.length)add('Bring back what was set aside',S.aside.length+(S.aside.length==1?' thing':' things')+' · the world opens again and tries to build them',()=>{for(const a of S.aside)a.b='';save();Recover.again(0)});
 add('Save and quit to the main menu',plane?'The plane goes back to where it took off':'',b=>{save();if(!Net.slot&&Cloud.me&&!noSave){b.disabled=true;b.firstChild.textContent='Saving online…';Promise.race([Cloud.push(),new Promise(r=>setTimeout(r,6000))]).then(()=>location.reload());return}if(!Net.slot||Net.lost)return location.reload();b.disabled=true;b.firstChild.textContent='Saving…';Promise.race([Net.flush(),new Promise(r=>setTimeout(r,6000))]).then(()=>location.reload())});
 pausePanel.style.display='flex';box.querySelector('button').focus({preventScroll:true})
}
function pauseKeys(e){
 // Returns true when the key was handled here.
 if(e.code=='Escape'){
  if(e.repeat)return paused;
  if(paused){e.preventDefault();if(performance.now()-pausedAt<250)return true;if(smeltOpen())closeSmelt();else resumeGame();return true}
  if(mapOpen||open||smeltOpen()||$('menu'))return false;e.preventDefault();pauseGame();return true
 }
 if(!paused)return false;
 if(['ArrowUp','ArrowDown'].includes(e.code)){const L=[...(smeltOpen()?$('smelt'):pausePanel).querySelectorAll('button')].filter(b=>!b.disabled),i=L.indexOf(document.activeElement);e.preventDefault();if(L.length)L[(i+(e.code=='ArrowDown'?1:-1)+L.length)%L.length].focus()}
 return true
}
// Left Alt frees the mouse without pausing, so the buttons can be clicked while the game runs. Alt again, or a click on the view, takes it back.
let mouseFree=false,altTap=false;
const freeTip=document.createElement('div');freeTip.id='freeTip';freeTip.className='p';freeTip.textContent='Mouse unlocked · Left Alt or a click on the view locks it · hold the right button to look around';document.body.appendChild(freeTip);
function setMouseFree(on){mouseFree=on;drag=null;mouseHeld=false;document.body.classList.toggle('mouseFree',on)}
function toggleMouse(){
 if(uiModalOpen()||riding())return;
 if(document.pointerLockElement){setMouseFree(true);wantUnlock=performance.now();document.exitPointerLock();return}
 if(!mouseFree){setMouseFree(true);return}
 setMouseFree(false);lockMouse()
}
// Acts on a clean tap, so Alt+Tab does nothing here.
addEventListener('keydown',e=>{if(e.code=='AltLeft'){e.preventDefault();if(!e.repeat)altTap=true}else altTap=false},true);
addEventListener('keyup',e=>{if(e.code=='AltLeft'){e.preventDefault();if(altTap)toggleMouse();altTap=false}},true);
addEventListener('blur',()=>altTap=false);
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement)setMouseFree(false)});
addEventListener('contextmenu',e=>{if(e.target==el)e.preventDefault()});
// Browsers use Esc to free the mouse and often do not report the key, so losing the mouse also pauses.
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&performance.now()-wantUnlock>400&&!uiModalOpen()&&!paused)pauseGame()});

// ---- KSP-style controls.
// Ctrl lowers the throttle as in KSP. C does the same, because browsers close the tab on Ctrl+W.
const lowKey=()=>keys.ControlLeft||keys.KeyC;
function noseKey(){return Math.max(-1,Math.min(1,((keys.KeyS?1:0)-(keys.KeyW?1:0))*(opts.wUp?-1:1)+(keys.NoseUp?1:0)-(keys.NoseDown?1:0)))}
function fullThrottle(on){if(!canControl())return;cancelAuto();fly.warp=0;fly.throttle=on?1:0;if(!on)fly.engineThrottle=0}
// Space does the next thing in line: engines on the pad, then each stage, then the parachute.
function stageNext(){
 const f=fly;if(!f)return;if(f.unguided){igniteMotor();return}if(f.phase=='Pad'&&ctrlLoss(f)){if(f.throttle<.01){f.throttle=1;notify(f.engines&&f.fuel>0?'Engines on, but nobody can steer or stop them':'Nothing to burn. It stays where it is')}return}if(!canControl())return;
 if(f.phase=='Pad'&&(!f.engines||f.fuel<=0)){notify(f.engines?'The tanks are empty':'There is no working engine');return}
 if(f.phase=='Pad'&&stageDry(f)){notify('There is no fuel for the lower stage. Load more, the rest belongs to the upper stage');return}
 if(f.phase=='Pad'){if(f.auto){notify('The autopilot is already launching');return}if(f.throttle>.01){notify('Engines are on');return}f.throttle=1;notify('Engines on at full throttle. X cuts them');return}
 if(f.set.some(o=>isDecoupler(o.userData.id))||hasPlan(f.set)&&splitStage(f.set)){separateStage();return}
 if(f.chutes&&!f.chute&&airy(nearBody(f))&&!grounded(f)){useChute();return}
 notify(f.chute=='armed'?'The parachute is armed. P disarms it':'Nothing left to stage')
}
function noWarp(){if(fly)fly.warp=0;else groundWarp=0;if(mapOpen)mapBarText()}
function mapKeys(e){
 if(e.code=='Period')mapWarp(1);if(e.code=='Comma')mapWarp(-1);if(e.code=='Slash')noWarp();
 if(e.code=='Backspace')focusMap(fly?fly.id:globeKey());
 if(e.code=='Tab'){const ids=[...WORLDS.map(w=>w.name),...(S.station?.length?['Station']:[]),...vehicles.map(v=>v.id)];focusMap(ids[(ids.indexOf(mapFocus)+(e.shiftKey?-1:1)+ids.length)%ids.length])}
 if(['Period','Comma','Slash','Backspace','Tab'].includes(e.code))e.preventDefault()
}
// The desktop app calls this right before it closes.
window.saveNow=()=>{if(!loading)save()};
addEventListener('beforeunload',e=>{if(keys.ControlLeft&&!paused&&!$('menu')){save();Object.keys(keys).forEach(k=>keys[k]=0);e.preventDefault();e.returnValue=''}});
function showControls(){
 const add=panel(null,'Controls');
 const groups=controlGroups();
 drawControls($('smelt'),groups);
 add('Browsers close a tab on Ctrl+W, so use C to throttle down while you steer.');add('Close',closeSmelt)
}

let uiFocus=-1;
function navigatePanel(e){
 const panel=$('smelt').style.display=='block'?$('smelt'):open?$('bag'):null;
 if(!panel){uiFocus=-1;return false}
 if(panel==$('bag')&&['ArrowLeft','ArrowRight'].includes(e.code)){const t=craftTabs();e.preventDefault();uiFocus=-1;setCraftTab(t[(t.indexOf(craftTab)+(e.code=='ArrowRight'?1:-1)+t.length)%t.length]);return true}
 if(!['ArrowUp','ArrowDown','Enter'].includes(e.code))return false;
 const buttons=[...panel.querySelectorAll('button')].filter(b=>!b.disabled&&b.parentNode.id!='tabs'&&b.id!='bagX'&&b.className!='pin'&&b.offsetParent!==null);
 if(!buttons.length)return false;
 e.preventDefault();
 if(e.code=='Enter'){
  if(document.activeElement&&buttons.includes(document.activeElement))document.activeElement.click();
  else if(panel==$('smelt')){
   const launch=buttons.find(b=>/^(Launch|Take off in first person|Get in|Press again to launch)/.test(b.textContent));
   if(launch)launch.click();else buttons[0].focus()
  }else buttons[0].click();
  uiFocus=-1;return true
 }
 uiFocus=(uiFocus+(e.code=='ArrowDown'?1:-1)+buttons.length)%buttons.length;
 buttons[uiFocus].focus();return true
}
let bareT=0;
function hideUI(on){const b=document.body.classList;on??=!b.contains('bare');b.toggle('bare',on);let h=$('bareHint');clearTimeout(bareT);if(!on){h?.remove();return}if(!h){h=document.createElement('div');h.id='bareHint';document.body.appendChild(h)}h.textContent='F8 brings everything back';h.style.opacity=1;bareT=setTimeout(()=>{h.style.opacity=0},1600)}
onkeydown=e=>{
if(e.code=='F8'){e.preventDefault();if(!e.repeat)hideUI();return}if(e.code=='Escape'&&document.body.classList.contains('bare')){e.preventDefault();hideUI(false);return}
if(pauseKeys(e))return;if(Net.on&&e.code=='Period'&&!e.altKey&&!e.metaKey&&!e.ctrlKey&&(mapOpen||!uiModalOpen())){e.preventDefault();if(!e.repeat)openChat();return}if(Net.on&&e.code=='F2'){e.preventDefault();if(!e.repeat){if(smeltOpen())closeSmelt();else if(mapOpen||!uiModalOpen())openFriends()}return}if(e.ctrlKey&&(mapOpen||!uiModalOpen()))e.preventDefault();
if(e.repeat&&['KeyE','KeyU','KeyY','KeyN','KeyJ','KeyT','KeyO','KeyI','Tab','KeyF','KeyB','KeyR','KeyV','KeyZ','KeyH','KeyP','KeyM','KeyK','KeyX','KeyG','KeyC','Slash','Backspace','Escape'].includes(e.code)){
 if(e.code=='Tab'||e.code=='Slash')e.preventDefault();return
}
if(!fly&&!air&&!mapOpen&&navigatePanel(e))return;
if(!fly&&!air&&!mapOpen&&uiModalOpen()){
 if(e.code=='Escape'||e.code=='KeyI'||e.code=='Tab'){
  e.preventDefault();if(open)toggle();else closeSmelt()
 }return
}
if(!fly&&!air&&!mapOpen&&e.code=='KeyH'&&!e.repeat){guide.onclick();return}
if(!fly&&!air&&!mapOpen&&e.code=='KeyP'&&!e.repeat){pauseGame();return}

if(air&&air.boat&&!mapOpen&&!e.repeat&&['KeyF','Enter'].includes(e.code)){leaveBoat();return}
if(air&&air.boat&&air.crane&&!mapOpen&&!e.repeat&&e.code=='KeyG'){useCrane();return}
if(air&&!['KeyM','KeyK'].includes(e.code)&&!mapOpen){keys[e.code]=1;return}
if(S.aboard&&!fly&&mapOpen&&['KeyM','KeyK','Escape'].includes(e.code)){if(e.code=='Escape')pauseGame();return}
if(['KeyM','KeyK'].includes(e.code)&&!e.repeat){toggleMap();return}if(mapOpen){mapKeys(e);if(e.code=='Escape')toggleMap();if(e.code=='Space'){e.preventDefault();if(!e.repeat)mapToggleRun()}if(e.code=='BracketRight')mapWarp(1);if(e.code=='BracketLeft')mapWarp(-1);if(e.code=='Digit1')focusMap('Earth');if(e.code=='Digit2')focusMap('Moon');return}keys[e.code]=1;
if(fly){
 if(['KeyW','KeyS','KeyA','KeyD','KeyQ','KeyE','ShiftLeft','ControlLeft','KeyC','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown'].includes(e.code))cancelAuto();
 if(!e.repeat&&!work.on){if(e.code=='KeyL')setAuto('orbit');if(e.code=='KeyO')setAuto('land');if(e.code=='KeyT')toggleSAS();if(e.code=='KeyV')nextCamera()}
 if(['Space','Tab','Slash','BracketLeft','BracketRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown'].includes(e.code))e.preventDefault();
 if(['KeyW','KeyS','KeyA','KeyD','KeyQ','KeyE','ShiftLeft','ControlLeft','KeyC','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown'].includes(e.code))fly.warp=0;
 if(e.repeat)return;
 if(e.code=='Backspace'){e.preventDefault();abortOnPad();return}
 if(fly.kind=='eva'){if(e.code=='KeyG'&&!fly.ride){grabLadder();return}if(fly.grip&&e.code=='KeyR')letGo();if(e.code=='KeyR'){openWork();return}if(work.on){if(e.code=='KeyE'){doWork();return}if(e.code=='KeyV'){work.tilt=nextTurn(work.tilt,e.shiftKey);clearGhost();return}if(e.code=='Escape'){stopWork();return}}if(['KeyF','KeyB','Enter'].includes(e.code)){e.preventDefault();boardNearest()}if(e.code=='Comma')warpStep(-1);if(e.code=='Period')warpStep(1);if(e.code=='Slash')noWarp();return}
 if(e.code=='KeyB'){backToGround();return}if(e.code=='Enter'){e.preventDefault();exitSeat();return}if(e.code=='KeyP')useChute();if(e.code=='KeyR')openTransfer();if(e.code=='Escape')closeSmelt();
 if(/^Digit[0-9]$/.test(e.code)){const h=HOLDS.find(h=>h[2]==e.code[5]);if(h)setHold(h[0]);return}
 if(e.code=='KeyH')toggleGear();if(e.code=='KeyJ')separateStage();if(e.code=='KeyY')collectScience();if(e.code=='KeyU')transmitScience();if(e.code=='KeyZ')fullThrottle(true);if(e.code=='KeyX')fullThrottle(false);if(e.code=='KeyG'&&!(Net.on&&mpDock()))dockStation();
 if(e.code=='KeyN')cycleTarget();if(['BracketLeft','Comma'].includes(e.code))warpStep(-1);if(['BracketRight','Period'].includes(e.code))warpStep(1);if(e.code=='Slash')noWarp();
 if(e.code=='Space')stageNext();return
}
if(wreckCam&&!uiModalOpen()){if(['KeyF','KeyB','Enter','KeyE'].includes(e.code)){e.preventDefault();leaveWreck()}return}
if(e.code=='Enter'&&cur){
 const launch=[...$('smelt').querySelectorAll('button')].find(b=>/^(Launch|Take off in first person|Get in|Press again to launch)/.test(b.textContent));
 if(launch){launch.click();return}
}
if(e.code=='KeyE')hit();if(e.code=='KeyB')craft();if(e.code=='KeyJ')toggleJet();if(e.code=='KeyN'){if(jobsOpen())closeSmelt();else if(!uiModalOpen())openJobs()}if(e.code=='KeyO')openSettings();if(e.code=='KeyI'||e.code=='Tab'){e.preventDefault();toggle()}if(e.code=='Escape'||e.code=='KeyQ')closeSmelt();if(e.code=='KeyR')turnPart('y',e.shiftKey?-1:1);if(e.code=='KeyT'&&ghost)straighten();if(e.code=='KeyL'&&ghost&&!e.repeat)toggleLoose();
if(e.code=='KeyV'&&!e.repeat)toggleTilt(e.shiftKey);if(e.code=='KeyZ'&&!e.repeat)toggleDeconstruct();if(e.code=='KeyX')take();if(e.code=='KeyF'&&!fly)launchPanel();if(e.code=='KeyG'&&hot[sel]!='tool')drop('items',hot[sel],1);const d=+e.key;if(d>0&&d<=hot.length)pick(d-1)};
onwheel=e=>{if(mapOpen)return;if(riding()){if(!uiModalOpen()&&!e.target.closest?.('#mpBox'))zoomView(Math.exp(Math.max(-120,Math.min(120,e.deltaMode?e.deltaY*40:e.deltaY))*.0013));return}if(!open&&!uiModalOpen())pick(sel+Math.sign(e.deltaY))};
$('ib').onclick=toggle;$('rb').onclick=()=>turnPart('y');$('xb').onclick=toggleDeconstruct;$('lb').onclick=()=>{if(!fly)launchPanel()};$('db').onclick=()=>{if(hot[sel]!='tool')drop('items',hot[sel],1)};onkeyup=e=>keys[e.code]=0;window.addEventListener('blur',()=>Object.keys(keys).forEach(k=>keys[k]=0));
document.querySelectorAll('#pad button').forEach(b=>{b.onpointerdown=()=>keys[b.dataset.k]=1;b.onpointerup=b.onpointerleave=b.onpointercancel=()=>keys[b.dataset.k]=0});
// ---- Touch: a joystick on the left, buttons on the right that fit what you are doing, drag to look, pinch to zoom.
const touchUI=document.createElement('div');touchUI.id='touch';touchUI.innerHTML='<div id="joy" aria-label="Move"><i></i></div><div id="thr" role="slider" aria-label="Throttle"><i></i><span></span></div>';document.body.appendChild(touchUI);
const useTouch=on=>{on=opts.touch=='on'||opts.touch!='off'&&on;if(document.body.classList.contains('touch')!==on){document.body.classList.toggle('touch',on);if(!on)document.body.classList.remove('more','sasOpen')}};useTouch(COARSE);
addEventListener('pointerdown',e=>{if(e.pointerType=='touch')useTouch(true)},true);addEventListener('keydown',e=>{if(!COARSE&&e.isTrusted)useTouch(false)},true);
const joy=$('joy'),thr=$('thr'),touchMode=()=>wreckCam?'none':fly?fly.kind=='eva'?'eva':fly.kind=='debris'?'none':fly.unguided?'sounder':'fly':air?air.boat?'boat':'plane':jet?'jet':'walk';
let joyKeys=[];
function joyTo(x,y){
 const m=touchMode(),l=Math.hypot(x,y),k=[],up=m=='fly'?'NoseUp':m=='plane'?opts.wUp?'KeyW':'KeyS':'KeyW',down=m=='fly'?'NoseDown':m=='plane'?opts.wUp?'KeyS':'KeyW':'KeyS';
 if(l>.24){if(y<-l*.38)k.push(up);if(y>l*.38)k.push(down);if(x<-l*.38)k.push('KeyA');if(x>l*.38)k.push('KeyD');if(m=='walk'&&l>.93)k.push('ShiftLeft')}
 if(k.length&&!joyKeys.length&&m=='fly'&&canControl()){cancelAuto();fly.warp=0}
 for(const c of joyKeys)if(!k.includes(c))keys[c]=0;for(const c of k)keys[c]=1;joyKeys=k;const s=Math.min(1,1/Math.max(1,l))*38;joy.firstChild.style.transform='translate('+x*s+'px,'+y*s+'px)'
}
joy.onpointerdown=e=>{e.preventDefault();try{joy.setPointerCapture(e.pointerId)}catch(_){}joy.id_=e.pointerId;joy.onpointermove(e)};
joy.onpointermove=e=>{if(joy.id_!==e.pointerId)return;const r=joy.getBoundingClientRect();joyTo((e.clientX-r.left-r.width/2)/(r.width*.42),(e.clientY-r.top-r.height/2)/(r.width*.42))};
const joyOff=()=>{joy.id_=null;joyTo(0,0)};joy.onpointerup=joy.onpointercancel=joyOff;addEventListener('blur',joyOff);
thr.onpointerdown=e=>{e.preventDefault();try{thr.setPointerCapture(e.pointerId)}catch(_){}thr.id_=e.pointerId;if(canControl()){cancelAuto();fly.warp=0}thr.onpointermove(e)};
thr.onpointermove=e=>{if(thr.id_!==e.pointerId||!fly||!canControl())return;const r=thr.getBoundingClientRect();let k=1-(e.clientY-r.top-12)/(r.height-24);k=k<.04?0:k>.96?1:k;fly.throttle=Math.max(0,Math.min(1,k))};thr.onpointerup=thr.onpointercancel=()=>thr.id_=null;
// [modes, label, classes, key to hold or what to do]
const touchBtns=[['walk',()=>hot[sel]=='tool'?'Use':CARRIED.includes(hot[sel])?'Open':'Place','big',{use:1}],['walk','Jump','w2','Space'],['walk',()=>keys.KeyC?'Stand':'Crouch','lift2',()=>keys.KeyC=keys.KeyC?0:1],['walk jet','Bag','lift',()=>toggle()],['walk jet','More','w2 u2',()=>document.body.classList.toggle('more')],
 ['jet','Up','u2','Space'],['jet','Down','','KeyC'],['eva','Up','u2','Space'],['eva','Down','','KeyC'],['eva','Do it','r2 u2',()=>doWork()],
 ['fly',()=>fly?.phase=='Pad'?'Launch':'Stage','r2 u2 main',()=>stageNext()],['fly sounder','SAS modes','r2',()=>document.body.classList.toggle('sasOpen')],['fly','Roll left','r3 u2','KeyQ'],['fly','Roll right','r3','KeyE'],['sounder','Launch','big',()=>{keys.ShiftLeft=1;setTimeout(()=>keys.ShiftLeft=0,200)}],
 ['plane','Power +','u2','ShiftLeft'],['plane','Power −','','KeyC']].map(([modes,label,cls,act])=>{
 const b=document.createElement('button');b.className=cls;b.textContent=typeof label=='string'?label:'';const o={b,modes:modes.split(' '),label:typeof label=='function'?label:null,act};
 const off=()=>{b.classList.remove('held');if(typeof act=='string')keys[act]=0;else if(act.use)mouseHeld=false};
 b.onpointerdown=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}b.classList.add('held');try{navigator.vibrate?.(8)}catch(_){}if(typeof act=='string')keys[act]=1;else if(act.use){hit();if(hot[sel]=='tool')mouseHeld=true}};
 b.onpointerup=b.onpointercancel=off;b.onclick=()=>{if(typeof act=='function')act()};touchUI.append(b);return o});
for(const [t,f] of [['Missions',()=>SB?say('Missions are only in a campaign'):openJobs()],['Jetpack',()=>toggleJet()],['Map',()=>toggleMap()],['Settings',()=>openSettings()]]){const b=document.createElement('button');b.textContent=t;b.onclick=f;$('act').append(b)}
$('act').addEventListener('click',e=>{if(e.target.closest('button'))document.body.classList.remove('more')});
let touchWas='';
function touchTick(){
 const on=document.body.classList.contains('touch');if(!on)return;const m=touchMode(),modal=uiModalOpen();document.body.classList.toggle('modal',modal);
 if(m!==touchWas||modal&&joyKeys.length){if(m!==touchWas)keys.KeyC=0;touchWas=m;joyOff();for(const o of touchBtns){o.b.style.display=o.modes.includes(m)?'':'none';o.b.onpointerup()}thr.style.display=m=='fly'?'':'none';joy.style.display=m=='none'||m=='sounder'?'none':'';document.body.classList.remove('more')}
 for(const o of touchBtns)if(o.label&&o.b.style.display!='none'){const t=o.label();if(o.b.textContent!==t)o.b.textContent=t}
 if(m=='fly'){const k=Math.round(fly.throttle*100);if(thr.k_!==k){thr.k_=k;thr.firstChild.style.height=k+'%';thr.lastChild.textContent=k+'%';thr.setAttribute('aria-valuenow',k)}}
}
const fingers=new Map();let pinch=0;
const el=R.domElement,look=(x,y)=>{x*=opts.sens/zoom.n;y*=opts.sens/zoom.n;
 if(air){const m=air.boat?[3,1.1,.0026]:[.8,.45,.0015];air.viewYaw=Math.max(-m[0],Math.min(m[0],air.viewYaw-x*m[2]));air.viewPitch=Math.max(-m[1],Math.min(m[1],air.viewPitch-y*m[2]));return}
 if(fly){const lk=viewOf(fly).fixed?.0015:.0026;fly.lookX-=x*lk;fly.lookY=Math.max(-1.5,Math.min(1.5,fly.lookY-y*lk));if(viewOf(fly).fixed)fly.lookX=Math.max(-1.5,Math.min(1.5,fly.lookX));return}if(wreckCam){wreckCam.x-=x*.0026;wreckCam.y=Math.max(-1.5,Math.min(1.3,wreckCam.y-y*.0026));return}yaw-=x*.0028;pitch=Math.max(-1.4,Math.min(1.4,pitch-y*.0028))};
const aimPointer=e=>pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);
el.onpointerdown=e=>{
 if(uiModalOpen())return;
 if(e.pointerType=='mouse'){
  drag=null;if(e.button==2||e.button==0&&riding()){if(!document.pointerLockElement){drag={x:e.clientX,y:e.clientY,m:99,id:e.pointerId};el.setPointerCapture(e.pointerId);if(riding()){aimPointer(e);holdLook=e.button==2?2:1;holdMoved=0;holdPart=holdLook==2?partAt():null;if(holdLook==2&&!holdPart)holdPointer()}}return}
  if(document.pointerLockElement){if(riding())return;mouseHeld=true;hit()}
  else if(riding())aimPointer(e);else lockMouse();
  return
 }
 pointer.set(0,0);fingers.set(e.pointerId,[e.clientX,e.clientY]);pinch=0;if(fingers.size>1){drag=null;return}
 drag={x:e.clientX,y:e.clientY,m:0,id:e.pointerId};
 // On a touch screen, a long press on a part does what the right button does.
 clearTimeout(pressing);if(riding()){const d=drag;pressing=setTimeout(()=>{if(drag!==d||d.m>=8||fingers.size!=1||!riding()||uiModalOpen())return;aimPointer({clientX:d.x,clientY:d.y});const o=partAt();pointer.set(0,0);if(o){drag=null;showPart(o,d.x,d.y)}},450)}
 try{el.setPointerCapture(e.pointerId)}catch(_){}
};
onpointermove=e=>{
 if(uiModalOpen()){drag=null;return}
 if(holdLook&&!(e.buttons&holdLook))endHold();
 // The left button also presses things, so it only takes hold of the pointer once the mouse really moves.
 if(holdLook){const was=holdMoved;holdMoved+=Math.abs(e.movementX)+Math.abs(e.movementY);if(holdLook==1||holdPart){if(holdMoved<5)return;if(was<5)holdPointer()}}
 if(document.pointerLockElement)return riding()&&!holdLook?0:look(e.movementX,e.movementY);
 if(e.pointerType=='mouse'&&riding()){if(!holdLook)aimPointer(e);if(drag&&!(e.buttons&3))drag=null}
 if(fingers.has(e.pointerId)){fingers.set(e.pointerId,[e.clientX,e.clientY]);if(fingers.size==2){const [p,q]=[...fingers.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(pinch&&d>20&&riding())zoomView(pinch/d);pinch=d;return}}
 if(!drag||drag.id!=e.pointerId)return;
 const x=e.clientX-drag.x,y=e.clientY-drag.y,fast=e.pointerType=='touch'?1.7:1;drag.m+=Math.abs(x)+Math.abs(y);look(x*fast,y*fast);drag.x=e.clientX;drag.y=e.clientY
};
onpointerup=e=>{const click=holdLook==1&&holdMoved<5,part=holdLook==2&&holdMoved<5&&holdPart;clearTimeout(pressing);endHold();holdPart=null;if(part&&riding()&&!uiModalOpen())showPart(part);if(click&&riding()&&!uiModalOpen())hit();fingers.delete(e.pointerId);pinch=0;if(drag&&drag.id==e.pointerId&&drag.m<8&&!uiModalOpen())hit();drag=null};
window.addEventListener('pointercancel',e=>{fingers.delete(e.pointerId);pinch=0;drag=null});
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement&&riding()&&!holdLook){wantUnlock=performance.now();document.exitPointerLock()}drag=null;if(uiModalOpen()&&document.pointerLockElement)document.exitPointerLock()});
window.addEventListener('blur',()=>{endHold();drag=null});
let mouseHeld=false;
window.addEventListener('pointerup',()=>mouseHeld=false);window.addEventListener('blur',()=>mouseHeld=false);
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('button'))play('click')},true);
let pressedButton=null,pressedAt=0;
document.addEventListener('pointerdown',e=>{
 const b=e.target.closest?.('button');
 if(e.pointerType!='mouse'||e.button!==0||!b||b.disabled||b.closest('#pad'))return;
 e.preventDefault();b.focus({preventScroll:true});pressedButton=b;pressedAt=performance.now();b.click()
},true);
document.addEventListener('click',e=>{
 const b=e.target.closest?.('button');
 if(e.isTrusted&&e.detail>0&&b===pressedButton&&performance.now()-pressedAt<800){
  e.preventDefault();e.stopImmediatePropagation();pressedButton=null
 }
},true);
function size(){R.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}onresize=()=>{size();drawMap();pauseDraw=true};size();
// An iPhone tells the new size a moment after it is turned.
addEventListener('orientationchange',()=>{for(const t of [120,500])setTimeout(()=>{if(R.domElement.clientWidth!=innerWidth||R.domElement.clientHeight!=innerHeight)onresize()},t)});
S.drops.forEach(showDrop);
let last=0,time=60,acc=0,sv=0,lightTick=0,shadowTick=0,cullTick=0,qualityTick=0,frameAverage=16,renderRatio=maxPixelRatio,slowTicks=0,fpsT=0,fpsN=0;
const fpsEl=document.createElement('div');fpsEl.style.cssText='position:fixed;left:50%;top:4px;transform:translateX(-50%);font-size:13px;text-shadow:0 1px 3px #000,0 0 2px #000;pointer-events:none;z-index:6';document.body.append(fpsEl);
// ---- Drawing many parts at once. Parts and trees more than 26 m away are drawn together by shape and colour.
// The real ones move to layer 1, which the camera skips but aiming still sees, and return when you get close.
const herd=[],herded=[],matKeys=new WeakMap();ray.layers.enable(1);sunRay.layers.enable(1);let herdT=0,herdSum=0,herdCount=0,herdFrame='',herdAt=new V(1e9,0,0);
const matKey=m=>{let k=matKeys.get(m);if(!k)matKeys.set(m,k=[m.type,m.color.getHex(),m.emissive?.getHex(),m.emissiveIntensity,m.roughness,m.metalness,m.flatShading,m.vertexColors,m.side,m.map?.id,m.bumpMap?.id,m.bumpScale].join());return k};
const still=o=>o.userData.still||=(()=>{const L=[],u=o.userData;if(u.spin?.length||u.smoke?.length||u.id&&smelter(u.id))return L;o.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh&&m!==u.flame&&m.material.isMeshStandardMaterial&&!m.material.transparent)L.push(m)});return L})();
const shown=(m,o)=>{for(let p=m;p;p=p.parent){if(!p.visible)return false;if(p===o)return true}return true};
function drawTogether(dt){
 herdT+=dt;const count=objs.length+nodes.length,f=frame.x+','+frame.y+','+frame.z+','+frame.w,now=f!==herdFrame||count<herdCount;if(!now&&herdT<.3)return;herdT=0;
 const c=cam.position,all=[...objs,...nodes];let sum=count;if(!now){all.forEach((o,i)=>{const p=o.position;sum+=(p.x+p.y*3+p.z*7+o.quaternion.y*5+(o.visible?11:0))*(i%97+1)});if(sum===herdSum&&c.distanceTo(herdAt)<8)return}else sum=NaN;
 herdSum=sum;herdCount=count;herdFrame=f;herdAt.copy(c);for(const m of herded.splice(0))m.layers.set(0);for(const m of herd.splice(0)){sc.remove(m);m.dispose()}
 const kinds=new Map();for(const o of all){if(!o.visible||o.position.distanceToSquared(c)<676)continue;for(const m of still(o)){if(!shown(m,o))continue;const k=(m.userData.mid||m.geometry).id+'|'+m.castShadow+'|'+matKey(m.material),L=kinds.get(k);if(L)L.push(m);else kinds.set(k,[m])}}
 for(const L of kinds.values()){if(L.length<4)continue;const m=new T.InstancedMesh(L[0].userData.mid||L[0].geometry,L[0].material,L.length);m.castShadow=L[0].castShadow;m.receiveShadow=true;m.frustumCulled=false;if(L[0].customDepthMaterial)m.customDepthMaterial=L[0].customDepthMaterial;
  L.forEach((o,i)=>{o.updateWorldMatrix(true,false);m.setMatrixAt(i,o.matrixWorld);o.layers.set(1);herded.push(o)});sc.add(m);herd.push(m)}
}
// Every lamp is worked out for every pixel, so only the nearest ones shine.
let lampT=0;function nearLamps(dt){
 if((lampT+=dt)<.5)return;lampT=0;const L=[];for(const o of objs)for(const l of o.userData.lamps||=(()=>{const a=[];o.traverse(x=>{if(x.isLight)a.push(x)});return a})())L.push([l,o.position.distanceToSquared(cam.position)]);
 const max=[4,10,32,48][G.view];if(L.length>max)L.sort((a,b)=>a[1]-b[1]);L.forEach(([l],i)=>l.visible=i<max)
}
function countFrames(raw){fpsN++;if((fpsT+=raw)<500)return;fpsEl.textContent=opts.fps?Math.round(fpsN*1000/fpsT)+' fps':'';fpsT=fpsN=0}
// Little memory can make a browser drop the picture. Progress is saved, and the game starts again on Low.
R.domElement.addEventListener('webglcontextlost',e=>{
 e.preventDefault();save();opts.gfx='auto';opts.slowed=0;keepOpts();releaseMouse();const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;gap:14px;align-items:center;justify-content:center;background:#0d1a2b;text-align:center;padding:20px';d.textContent='The browser ran out of graphics memory. Your progress is saved, and the game will use low graphics.';
 const b=document.createElement('button');b.textContent='Start again';b.onclick=()=>location.reload();d.append(b);document.body.append(d)
});
function cullNodes(){
 const c=cam.position,far=fly?420:155;
 for(const n of nodes){const p=n.position;n.visible=!n.userData.depleted&&p.y> -100&&Math.abs(p.x)<155&&Math.abs(p.z)<155&&Math.hypot(p.x-c.x,p.y-c.y,p.z-c.z)<(G.view||n.userData.type=='wood'?far:80)}
}
// Grass tufts follow the player on a fixed grid, so they never slide.
const GRASS_MAX=9000;
const grassMesh=(()=>{
 const P=[],C=[],N=[];for(let b=0;b<5;b++){const a=b*2.4,x=Math.cos(a)*.07*b,z=Math.sin(a)*.07*b,w=.028,h=.24+.07*(b%3),lx=Math.cos(a)*.11,lz=Math.sin(a)*.11,c=Math.cos(a+1.3)*w,s=Math.sin(a+1.3)*w;
  P.push(x-c,-.05,z-s,x+c,-.05,z+s,x+lx,h,z+lz);C.push(.42,.42,.42,.42,.42,.42,1.25,1.25,1.1);N.push(0,1,0,0,1,0,0,1,0)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
 const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1});
 m.onBeforeCompile=sh=>{sh.uniforms.time=U.time;sh.vertexShader='uniform float time;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vec3 gp=instanceMatrix[3].xyz;float sw=max(0.,position.y)*(.22*sin(time*1.7+gp.x*.35+gp.z*.21)+.1*sin(time*4.1+gp.x*1.7));transformed.x+=sw;transformed.z+=sw*.6;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;float faceDirection=1.;')};
 const o=new T.InstancedMesh(g,m,GRASS_MAX);o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.setColorAt(0,new T.Color(1,1,1));o.frustumCulled=false;o.receiveShadow=true;o.visible=false;sc.add(o);return o})();
let grassAt=null;
function updateGrass(force){
 const cx=pos.x,cz=pos.z,GRASS=[0,900,2000,4200,9000][G.grass],GR=[0,17,21,27,36][G.grass];grassMesh.visible=GRASS>0&&!moon&&!fly&&!(air&&py-H(cx,cz)>30);if(!grassMesh.visible){grassAt=null;if(wild)for(const o of wild)o.visible=false;return}
 if(!force&&grassAt&&Math.hypot(cx-grassAt[0],cz-grassAt[1])<2.5)return;grassAt=[cx,cz];
 const step=GR*2/Math.sqrt(GRASS*1.27),m=new T.Matrix4(),c=new T.Color(),q=new T.Quaternion(),up=new V(0,1,0);let n=0;
 const scorched=S.burns.filter(m=>m[0]=='Earth'&&m[5]>.25).map(m=>{const q=localAt(new V(m[1],m[2],m[3]).multiplyScalar(surfaceR));return [q.x,q.z,m[4]*.8]}).filter(q=>Math.hypot(q[0]-cx,q[1]-cz)<GR+6);
 const paved=deckList().length>0,i0=Math.ceil((cx-GR)/step),j0=Math.ceil((cz-GR)/step),count=Math.floor(GR*2/step);
 for(let j=0;j<=count&&n<GRASS;j++)for(let i=0;i<=count&&n<GRASS;i++){
  const a=hash3(i0+i,j0+j,3),b=hash3(i0+i,j0+j,9),x=(i0+i+a)*step,z=(j0+j+b)*step,d=Math.hypot(x-cx,z-cz);if(d>GR)continue;
  const y=H(x,z),h=y-sag(x,z);if(h< -.8||h>30||paved&&deckY(x,z)>y||dugAt(x,z)<-.05||vein(x,z)!='stone'||scorched.length&&scorched.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]))continue;
  const s=(.75+a*.8)*Math.min(1,(GR-d)/5);q.setFromAxisAngle(up,b*6.28);m.compose(new V(x,y,z),q,new V(s*1.25,s,s*1.25));grassMesh.setMatrixAt(n,m);
  patchColor(x,z,y,0,c);if(c.r>c.g*1.12)continue;grassMesh.setColorAt(n,c.multiplyScalar(1.5));n++
 }
 growWild(cx,cz);grassMesh.count=n;grassMesh.instanceMatrix.needsUpdate=true;grassMesh.instanceColor.needsUpdate=true
}
// Colour of haze near the horizon, from the same scattering as the sky.
const K_AIR=[.00038,.0008,.0016];
function hazeColor(eyeC,dir,out){
 const s=[0,0,0],tr=[1,1,1],ds=170,p=new V(),cs=dir.dot(U.sd.value),ph=.78+.42*cs*cs+.16*Math.max(0,cs)**7;
 for(let i=0;i<8;i++){p.copy(eyeC).addScaledVector(dir,ds*(i+.5));const r=p.length(),rho=Math.exp(-Math.max(0,r-R_EARTH)/SKY_H),mu=p.dot(U.sd.value)/r,lit=smooth(-.16,.10,mu);
  for(let k=0;k<3;k++){const l=Math.exp(-[.00026,.00092,.0021][k]*430*rho/Math.max(mu+.16,.045))*lit*ph*[1.28,1.26,1.24][k]+[.0035,.006,.013][k],od=Math.exp(-K_AIR[k]*rho*ds);s[k]+=tr[k]*(1-od)*l;tr[k]*=od}}
 out.setRGB(...s.map((v,k)=>v/Math.max(.02,1-tr[k])))
}
// A day takes 20 minutes. A new world starts in the morning.
const DAY=1200,dayTurn=()=>.94+solarTime*TAU/DAY;
// Days pass near a planet. Far from every planet the light comes from where the sun really is.
function sunDirAt(p,t){
 const a=dayTurn(),day=new V(Math.cos(a),Math.sin(a),.25).normalize();let k=smooth(6e5,1.5e6,p.length());if(!k)return day;
 for(const w of RINGS)k=Math.min(k,smooth(5e4,2.4e5,p.distanceTo(addedState(w,t).p)));return day.lerp(sunState(t).p.sub(p).normalize(),k).normalize()
}
function lighting(){
 U.sd.value.copy(sunDirAt(toInertial(cam.position),fly?fly.t:spaceClock)).applyQuaternion(frameInv);
 U.time.value=time;U.aCam.value.copy(cam.position);U.aF.value.setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(frame));
 const ec=U.aC.value.copy(cam.position).sub(spaceRoot.position);U.aR.value=ec.length();
 const b=fly?nearBody(fly):bodyState(globeKey(),spaceClock),eyeUp=cam.position.clone().sub(toScene(b.p)),alt=eyeUp.length()-b.r,air_=b.name=='Earth'?Math.exp(-Math.max(0,alt)/SKY_H):0;eyeUp.normalize();
 const h=updateSky.up=eyeUp.dot(U.sd.value),day_=smooth(-.12,.3,h),space=1-air_,sunUp=h>.02||space>.35;
 const low=smooth(0,.35,h);sun.color.setRGB(1,.97-.38*(1-low)*air_,.90-.62*(1-low)*air_);
 sun.intensity=space*1.75+air_*(sunUp?.25+1.38*smooth(.0,.22,h):.16);if(!sunUp)sun.color.setRGB(.55,.68,1);
 amb.intensity=air_*(.24+.46*day_)+space*.2;amb.color.setRGB(.62+.2*day_,.78+.08*day_,1);
 // Average the air between the camera and the ground, so near and far terrain match from any height.
 const ha=Math.max(1,alt);sc.fog.density=b.name=='Earth'&&alt<4000?.0016*(1-.5*smooth(50,650,alt))*SKY_H*(1-Math.exp(-ha/SKY_H))/ha:0;hazeColor(ec.clone().setLength(Math.min(ec.length(),R_EARTH+45)),new V(0,0,-1).applyQuaternion(cam.quaternion).projectOnPlane(eyeUp).normalize(),sc.fog.color);
 const focus=fly?toScene(fly.p):pos.clone().setY(py);sun.position.copy(focus).addScaledVector(sunUp?U.sd.value:new V(.3,.8,.3).normalize(),120);sun.target.position.copy(focus);
 sky.position.copy(cam.position);updateSky.day=day_*air_
}
const updateSky={day:1};
// ---- 3D clouds are drawn by the files in work/sky, and only when they are switched on. AIRY: the standalone version, which draws all its air that way.
const AIRY=true,puffyOK=typeof makePicture=='function'&&R.capabilities.isWebGL2&&!!R.extensions.get('EXT_color_buffer_float'),puffyOn=()=>opts.puffy&&puffyOK&&G.clouds>0,shadeOn=()=>G.shade>0&&puffyOK;let picture=null;
// ---- Reflections. A small picture of the sky and ground around the camera is taken one side at a time, and polished parts mirror it.
const shine={mats:new Map(),face:0,wait:0,look:0,rt:null,cube:null,gen:null,tex:null};
function shineOff(){if(!shine.rt)return;for(const [m,o] of shine.mats){m.roughness=o.r;m.metalness=o.m;m.envMap=null;m.envMapIntensity=1;m.needsUpdate=true}shine.mats.clear();shine.tex?.dispose();shine.rt.dispose();shine.gen.dispose();shine.rt=shine.tex=null}
function shineOver(root,seen){root.traverse(o=>{const L=o.material;if(!L)return;for(const m of Array.isArray(L)?L:[L]){
 if(seen.has(m))continue;if(!m.isMeshStandardMaterial||m.vertexColors||m.transparent)continue;let s=shine.mats.get(m);if(!s){if(m.roughness>.7||m.envMap)continue;s={r:m.roughness,m:m.metalness};m.roughness=s.r*.5;m.metalness=s.m+(1-s.m)*.15;m.envMapIntensity=.85;m.envMap=shine.tex.texture;m.needsUpdate=true}seen.set(m,s)}})}
function reflect(dt){
 if(!G.shiny||!R.capabilities.isWebGL2||!R.extensions.get('EXT_color_buffer_float'))return shineOff();if(mapOpen)return;
 const s=shine;if(!s.rt){s.rt=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType,format:T.RGBAFormat,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});s.cube=new T.CubeCamera(.5,cam.far,s.rt);s.gen=new T.PMREMGenerator(R);s.face=0;s.wait=0}
 if(s.tex&&(s.look-=dt)<=0){s.look=1;const seen=new Map();for(const f of vehicles)if(f.model.visible&&f.p.distanceTo(toInertial(cam.position))<400)shineOver(f.model,seen);if(Net_on())for(const g of ghosts.values())if(g.model.visible)shineOver(g.model,seen);
  for(const o of objs)if(o.position.distanceToSquared(cam.position)<22500)shineOver(o,seen);if(stationModel.visible)shineOver(stationModel,seen);shineOver(hand,seen);
  if(water.visible){const m=water.material;let o=s.mats.get(m);if(!o){o={r:m.roughness,m:m.metalness};m.roughness=.07;m.metalness=.55;m.envMapIntensity=.9;m.envMap=s.tex.texture;m.needsUpdate=true}seen.set(m,o)}
  for(const [m,o] of s.mats)if(!seen.has(m)){m.roughness=o.r;m.metalness=o.m;m.envMap=null;m.envMapIntensity=1;m.needsUpdate=true}s.mats=seen}
 if((s.wait-=dt)>0)return;
 // Only the surroundings are in the picture, not the parts themselves.
 const hid=[],hide=o=>{if(o.visible&&!o.isLight){o.visible=false;hid.push(o)}},keep=new Set([sky,orb,spaceRoot,ground,water,sun.target]);for(const o of sc.children)if(!keep.has(o))hide(o);for(const f of vehicles)hide(f.model);if(Net_on())for(const g of ghosts.values())hide(g.model);hide(stationModel);for(const o of [plasma,sheath,skinGlow,sparks])hide(o);
 const tone=R.toneMapping,need=R.shadowMap.needsUpdate,first=!s.tex;R.toneMapping=T.NoToneMapping;R.shadowMap.needsUpdate=false;s.cube.position.copy(cam.position).add(sc.position);s.cube.updateMatrixWorld();
 do{R.setRenderTarget(s.rt,s.face);R.render(sc,s.cube.children[s.face]);s.face=(s.face+1)%6}while(first&&s.face);
 R.setRenderTarget(null);hid.forEach(o=>o.visible=true);
 if(!s.face){const old=s.tex;s.tex=s.gen.fromCubemap(s.rt.texture);for(const m of s.mats.keys())m.envMap=s.tex.texture;old?.dispose();s.wait=.6;if(first)s.look=0}
 R.toneMapping=tone;R.shadowMap.needsUpdate=need
}
// ---- Weather. Everyone in a shared world has the same, because it only depends on the place and the time of the shared sun.
const wx={world:null,kind:'rain',c:new V(),R:R_EARTH,wet:0,rain:0,storm:0,mist:0,flash:0,roof:0,look:0,next:4,phases:[0,0,0,0],color:[0,0,0],toward:new V(0,1,0),last:null,off:new V(),bolt:null,left:0};
const weatherOn=()=>opts.weather&&puffyOn(),stormHere=()=>{const n=U.aC.value.clone().applyMatrix3(U.aF.value).normalize();return CLOUDS.storm(n.x,n.y,n.z,CLOUDS.phases(solarTime))};
const RAIN_MAX=2800,RAIN_BOX=32,rainMesh=(()=>{
 const g=new T.BufferGeometry(),P=new Float32Array(RAIN_MAX*12),C=new Float32Array(RAIN_MAX*8),I=[];for(let i=0;i<RAIN_MAX;i++){const s=[Math.random(),Math.random(),Math.random()];for(let k=0;k<4;k++){P.set(s,i*12+k*3);C.set([k&1?1:-1,k>>1],i*8+k*2)}const a=i*4;I.push(a,a+1,a+2,a+2,a+1,a+3)}
 g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('corner',new T.BufferAttribute(C,2));g.setIndex(I);
 const o=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,uniforms:{off:{value:new V()},eye:{value:new V()},go:{value:new V(0,-1,0)},len:{value:.6},near:{value:1},wide:{value:.004},tint:{value:new V()},alpha:{value:0}},vertexShader:`
attribute vec2 corner;uniform vec3 off,eye,go;uniform float len,near,wide;varying float a;varying vec2 c;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){vec3 p=(fract(position+off)-.5)*${RAIN_BOX.toFixed(1)};float d=length(p);c=corner;a=smoothstep(near,near+1.2,d)*(1.-smoothstep(11.,16.,d));vec3 s=normalize(cross(go,p)+vec3(1e-5));
 vec4 mvPosition=viewMatrix*vec4(eye+p+go*(corner.y-.5)*len+s*corner.x*(wide+d*.0009),1.);gl_Position=projectionMatrix*mvPosition;
 #include <logdepthbuf_vertex>
}`,fragmentShader:`
uniform vec3 tint;uniform float alpha;varying float a;varying vec2 c;
#include <common>
#include <logdepthbuf_pars_fragment>
void main(){
 #include <logdepthbuf_fragment>
 gl_FragColor=vec4(tint,a*alpha*(1.-abs(c.x))*c.y*2.);}`}));o.frustumCulled=false;o.visible=false;o.renderOrder=6;sc.add(o);return o})();
const roofRay=new T.Raycaster();roofRay.far=30;
// A bolt from the cloud to the ground, as a few crooked bands that face the camera.
function lightning(){
 const up=wx.c.clone().normalize(),side=new V(1,0,0).cross(up).normalize(),front=up.clone().cross(side),turn=Math.random()*6.283,far=rnd(260,950),base=wx.c.clone().addScaledVector(side,Math.cos(turn)*far).addScaledVector(front,Math.sin(turn)*far).normalize();
 const at=(h,x,y)=>base.clone().multiplyScalar(wx.R+h).addScaledVector(side,x).addScaledVector(front,y).sub(wx.c),P=[],I=[];
 const band=(h,x,y,end,w,n,split)=>{let last=at(h,x,y);for(let i=1;i<=n;i++){const k=h+(end-h)*i/n;x+=rnd(-1,1)*(h-end)*.07;y+=rnd(-1,1)*(h-end)*.07;const q=at(k,x,y),s=q.clone().sub(last).cross(q).normalize().multiplyScalar(w*(1-.5*i/n)),b=P.length/3;for(const v of [last.clone().add(s),last.clone().sub(s),q.clone().add(s),q.clone().sub(s)])P.push(v.x,v.y,v.z);I.push(b,b+1,b+2,b+2,b+1,b+3);if(split&&i>2&&i<n-3&&Math.random()<.3)band(k,x,y,k-rnd(35,75),w*.45,5,false);last=q}};
 band(215,0,0,-15,.7+far*.0011,16,true);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);
 if(!wx.bolt){wx.bolt=new T.Mesh(g,new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,fog:false}));wx.bolt.material.color.setRGB(7,8,12);wx.bolt.frustumCulled=false;wx.bolt.renderOrder=6;sc.add(wx.bolt)}else{wx.bolt.geometry.dispose();wx.bolt.geometry=g}
 wx.bolt.position.copy(cam.position);wx.toward.copy(at(150,0,0)).normalize();wx.left=.34;thunder(far)
}
function thunder(far){
 if(!opts.sound||!audio)return;const d=far/340,v=Math.min(1,320/far)*.8;if(far<450)burst(.16,v*.5,6500,900,'lowpass',.6,d,.001);
 burst(1.1,v*.8,900,70,'lowpass',.7,d+.02,.01,true);for(let i=0;i<4;i++)burst(rnd(.9,1.9),v*rnd(.25,.5),rnd(160,380),42,'lowpass',.7,d+.35+i*rnd(.45,.8),.12,true)
}
// The weather of the planet you are at, if it is not Earth. Storms move over it the same way as over Earth.
function otherWeather(dt){
 const eye=toInertial(cam.position),t=fly?fly.t:spaceClock,b=nearBody({p:eye,t}),w=b.name!='Earth'&&b.wind,rel=w&&eye.sub(b.p),alt=w?rel.length()-b.r:1e9;
 if(!opts.weather||mapOpen||!w||alt>AIR_TOP+300){if(wx.world||DUSTY.value.w){wx.world=null;wx.kind='rain';wx.last=null;DUSTY.value.w=0;for(const h in halos)if(halos[h])halos[h].material.uniforms.dust.value.w=0}return false}
 const jump=wx.world!=b.name;if(jump){wx.world=b.name;wx.last=null}wx.kind=w.kind;const n=rel.clone().normalize(),f=3,k=jump?1:1-Math.exp(-dt*.8),s=Math.min(1,CLOUDS.storm(n.x*.8+f,n.y*.8,n.z*.8-f,CLOUDS.phases(solarTime*1.6))+w.often);
 const deep=b.gas?1-smooth(150,AIR_TOP,alt):0,below=b.gas?1-smooth(AIR_TOP*.6,AIR_TOP+200,alt):1-smooth(180,520,alt);wx.wet=s;wx.rain+=(smooth(.08,.75,s)*below-wx.rain)*k;if(wx.rain<.004)wx.rain=0;wx.storm=w.bolts?smooth(b.gas?.3:.55,.9,s)*below:0;wx.mist=0;
 wx.R=b.r;wx.c.copy(cam.position).sub(toScene(b.p));const up=wx.c.clone().normalize(),day=smooth(-.15,.3,up.dot(U.sd.value)),g=(.03+day*.62)*(1-deep*.55)+wx.flash*.5,thick=w.thick*(wx.rain**1.6*.9+wx.rain*.1)+deep*deep*.05+(b.gas?below*.0012:0);
 DUSTY.value.set(w.color[0]*g,w.color[1]*g,w.color[2]*g,thick);const h=halos[b.name];if(h)h.material.uniforms.dust.value.copy(DUSTY.value);if(thick>1e-5){sc.fog.density=thick;sc.fog.color.setRGB(w.color[0]*g,w.color[1]*g,w.color[2]*g)}
 updateSky.day=(updateSky.day||0);sun.intensity*=1-.72*Math.min(1,thick/.03);amb.intensity+=day*.35*Math.min(1,thick/.03)+wx.flash*.8;
 const gust=.75+.35*Math.sin(time*.7)+.2*Math.sin(time*2.3+1),side=new V(Math.sin(time*.05)*.4+1,0,.55).projectOnPlane(up).normalize(),go=up.clone().multiplyScalar(-w.fall).addScaledVector(side,w.blow*gust*(.35+.65*wx.rain)),there=rel.clone();
 if(wx.last&&dt>1e-4){const v=there.clone().sub(wx.last).divideScalar(dt);if(v.length()<900)go.sub(v.applyMatrix3(U.aF.value.clone().transpose()))}wx.last=there;
 wx.off.addScaledVector(go,dt/RAIN_BOX);for(const a of ['x','y','z'])wx.off[a]-=Math.floor(wx.off[a]);
 const u=rainMesh.material.uniforms;rainMesh.visible=wx.rain>.02;if(rainMesh.visible){if((wx.look-=dt)<=0){wx.look=.4;roofRay.set(cam.position,up);wx.roof=!fly&&roofRay.intersectObjects(objs,true).length?6:0}
  const flake=w.kind=='snow'||w.kind=='ash'||w.kind=='sand';u.off.value.copy(wx.off);u.eye.value.copy(cam.position);u.go.value.copy(go).normalize();u.wide.value=w.size;u.len.value=flake?Math.max(w.size*2.6,Math.min(1.6,go.length()*(w.kind=='sand'?.02:.006))):Math.max(.45,Math.min(2.6,go.length()*.028));
  u.near.value=wx.roof||(fly&&viewOf(fly).fixed?2.6:.8);u.alpha.value=(flake?.95:.5)*Math.min(1,.25+wx.rain);const l=(.06+day*.9)*(1-deep*.5)+wx.flash*.6;{const lin=AIRY||puffyOn()||shadeOn(),c=v=>lin?(v*l)**2.2*.75:v*l;u.tint.value.set(c(w.color[0]),c(w.color[1]),c(w.color[2]))}rainMesh.geometry.setDrawRange(0,6*Math.round(RAIN_MAX*[.3,.45,.7,1][G.clouds||0]*(.25+.75*wx.rain)))}
 bolts(dt,false);return true
}
function bolts(dt,wet){
 if(wx.storm>.05&&(wx.next-=dt*wx.storm)<=0){wx.next=wx.kind=='gas'?rnd(2.5,8):rnd(6,17);lightning()}
 wx.left=Math.max(0,wx.left-dt);const t=.34-wx.left;wx.flash=wx.left>0?(t<.07?1:t<.12?.25:Math.exp(-(t-.12)*13)*.9):0;if(wx.bolt)wx.bolt.visible=wx.left>.12&&!wet
}
function weather(dt){
 if(typeof CLOUDS!='undefined'&&otherWeather(dt))return;wx.R=R_EARTH;wx.c.copy(U.aC.value);rainMesh.material.uniforms.wide.value=.004;
 const on=weatherOn()&&!mapOpen;if(!on){wx.rain=wx.storm=wx.mist=wx.flash=wx.wet=0;wx.last=null;rainMesh.visible=false;if(wx.bolt)wx.bolt.visible=false;return}
 const e=U.aC.value,alt=U.aR.value-R_EARTH,below=1-smooth(CLOUDS.LOW+20,CLOUDS.LOW+130,alt),w=wx.wet=alt<2500?stormHere():0;wx.phases=CLOUDS.phases(solarTime);
 // After a jump to another craft or place the weather there counts at once. Only small moves fade.
 const there=e.clone().applyMatrix3(U.aF.value),jump=!wx.last||there.distanceTo(wx.last)>60,k=jump?1:1-Math.exp(-dt*1.2);if(jump){wx.last=null;wx.left=0;wx.look=0}
 wx.rain+=(smooth(.4,.78,w)*below-wx.rain)*k;wx.storm=smooth(.78,.9,w)*(1-smooth(500,900,alt));if(wx.rain<.004)wx.rain=0;
 const up=e.clone().normalize(),day=smooth(-.12,.3,up.dot(U.sd.value));wx.mist=wx.rain*.0021+smooth(.1,.45,w)*below*.00022;const g=.01+day*(.33-.13*wx.rain-.09*wx.storm);wx.color[0]=g*.9;wx.color[1]=g*.97;wx.color[2]=g*1.06;
 // The drops move with the wind and gravity, seen from a camera that may itself be moving.
 const wind=new V(Math.sin(time*.13)*2+3,0,2).projectOnPlane(up),go=up.clone().multiplyScalar(-17).add(wind);
 if(wx.last&&dt>1e-4){const v=there.clone().sub(wx.last).divideScalar(dt);if(v.length()<900)go.sub(v.applyMatrix3(U.aF.value.clone().transpose()))}wx.last=there;
 wx.off.addScaledVector(go,dt/RAIN_BOX);for(const a of ['x','y','z'])wx.off[a]-=Math.floor(wx.off[a]);
 const wet=!sky.visible,u=rainMesh.material.uniforms;rainMesh.visible=wx.rain>.02&&!wet;
 if(rainMesh.visible){
  if((wx.look-=dt)<=0){wx.look=.4;roofRay.set(cam.position,up);wx.roof=!fly&&roofRay.intersectObjects(objs,true).length?6:0}
  u.off.value.copy(wx.off).addScaledVector(cam.position,0);u.eye.value.copy(cam.position);u.len.value=Math.max(.45,Math.min(2.6,go.length()*.028));u.go.value.copy(go).normalize();u.near.value=wx.roof||(fly&&viewOf(fly).fixed?2.6:.5);u.alpha.value=.5*Math.min(1,wx.rain*1.4);const t=.05+day*.62+wx.flash*.6;u.tint.value.set(t*.92,t,t*1.1);
  rainMesh.geometry.setDrawRange(0,6*Math.round(RAIN_MAX*[0,.35,.65,1][G.clouds]*(.35+.65*wx.rain)))}
 bolts(dt,wet)
}
// Far from the base everything is drawn as seen from the camera. The graphics card is not exact enough for places thousands of kilometres away, and shadows would turn into lines.
function drawScene(dt=0){
 weather(dt);caveStep(dt);if(U.patchR.value)return paintScene(dt);
 sc.position.copy(cam.position).negate();sc.updateMatrixWorld();U.aCam.value.set(0,0,0);if(sun.castShadow)R.shadowMap.needsUpdate=true;
 try{paintScene(dt)}finally{sc.position.set(0,0,0);sc.updateMatrixWorld();U.aCam.value.copy(cam.position)}
}
function paintScene(dt){
 reflect(dt);if(!AIRY&&!puffyOn()&&!shadeOn()){if(picture)picture.free();return R.render(sc,cam)}
 if(!picture)picture=makePicture({T,R,sc,cam,U,sky,clouds,orb,flares,level:()=>LEVELS[G.clouds]||'high',air:AIRY,puffy:puffyOn,shade:shadeOn,weather:()=>weatherOn()&&!wx.world?wx:null});picture.draw(time)
}
// One bad moment must not stop the game. If it keeps failing, the game steps back bit by bit: out of the map, out of the craft, and at last to the choices for a repair.
let goodClock=spaceClock,faultRow=0;
function guardFrame(run){
 let good=0;return ms=>{if(Recover.stopped)return;try{run(ms);if(faultRow)faultRow=0;if(!paused&&++good==600)Recover.fine();if(!Number.isFinite(pos.x+pos.y+pos.z+py+vy)){pos.set(0,0,0);py=H(0,0)+1.7;vy=0}if(!Number.isFinite(yaw+pitch+roll))yaw=pitch=roll=0}
  catch(e){frameFault(e)}}
}
function frameFault(e){
 const n=++faultRow;if(n==1){console.error(e);if(performance.now()-(frameFault.at||-1e9)>20000)say('Something went wrong, but the game goes on');frameFault.at=performance.now()}
 const attempt=f=>{try{f()}catch(x){console.error(x)}};if(n<4||n%20==0)attempt(()=>drawScene(0));
 if(n==25&&mapOpen)attempt(()=>toggleMap());if(n==25&&smeltOpen())attempt(closeSmelt);if(n==25&&wreckCam)attempt(leaveWreck);
 if(n==50&&fly)attempt(()=>{const f=fly;if(!f.good)packSafe(f);setCraftAside(f,e.message)});if(n==50&&air)attempt(()=>{air=0});
 if(n==100)attempt(()=>{for(const f of [...vehicles])if(!grounded(f))setCraftAside(f,e.message)});
 if(n==160){Recover.stopped=true;noSave=true;releaseMouse();const box=document.createElement('div');box.id='loading';box.innerHTML='<h1>The game had to stop</h1><small id="loadText"></small>';box.querySelector('small').textContent=e.message;document.body.append(box);Recover.choices(box,e,true)}
}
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
 ['net','Full coverage','Three tracking satellites watch the sky',50,()=>Object.values(S.career.sky||{}).reduce((a,b)=>a+b,0)>=3],
 ['crew','Astronaut','You went around Earth yourself',50,()=>!!S.completedFlights?.crewOrbit],
 ['moon','Touchdown','A craft landed on the Moon',70,()=>!!S.completedFlights?.Moon],
 ['step','One small step','You walked on the Moon',80,()=>!fly&&WORLDS[here].name=='Moon'],
 ['station','A home in orbit','Your space station has its first module',60,()=>S.station?.length>0],
 ['far','Another world','You reached a planet beyond the Moon',120,()=>EXTRAS.some(w=>S.completedFlights?.[w.name])]
];
const careerOn=()=>!SB&&!!S.career,jobAmount=n=>n<20?Math.max(5,Math.round(n)):Math.round(n/5)*5;
// A satellite that can track: an uncrewed craft with a real antenna and power, in an orbit that stays above the air.
const isTracker=v=>v.phase=='Flight'&&!['debris','eva'].includes(v.kind)&&!v.unguided&&!isCrewed(v)&&!!v.has?.dish&&v.power>0&&trackOrbit(v);
function trackOrbit(v){const b=nearBody(v),o=orbitInfo(v);return o.pe>(b.name=='Sun'?0:airy(b)?AIR_TOP:150)&&o.ap<(b.name=='Earth'?400000:b.name=='Sun'?1e9:b.soi-b.r)}
// How many tracking satellites each world needs, and around what. Every line only asks for places that an earlier line has found, so it can always be done.
const SKY=[['Moon',{Earth:1}],['Sirocco',{Earth:3,Moon:3}],['Ember',{Moon:3,Sun:1}],['Aurora',{Moon:3,Sun:2}],['Mire',{Sun:2,Sirocco:2}],['Zog',{Sun:3,Aurora:2}]];
const skyNeeds=n=>(n=='Moon'||WORLDS[worldId(n)].sun)&&SKY.find(s=>s[0]==n)?.[1]||{Earth:3},skyHas=(n,sky=S.career?.sky||{})=>Object.entries(skyNeeds(n)).every(([b,k])=>(sky[b]||0)>=k);
const skyText=n=>Object.entries(skyNeeds(n)).map(([b,k])=>Math.min(k,S.career?.sky?.[b]||0)+' of '+k+' around '+worldText(b)).join(' · ');
// The world to look for next.
const skyNext=()=>[...SKY.map(s=>s[0]),...EXTRAS.map(w=>w.name)].find(n=>isWorld(n)&&!worldKnown(n));
function worldKnown(n){return SB||n=='Earth'||n=='Sun'||!isWorld(n)||!!S.known?.[n]}
function learnWorld(n,how){if(worldKnown(n))return;(S.known||={})[n]=true;banner(worldText(n).replace(/^t/,'T')+(how?' found':' reached'),how||'It is on your map now');save();if(mapOpen)mapList()}
// The things the next research needs, as a reward worth having.
function jobReward(share,not){
 const c=(t=>t?.[3]||t?.[1])(TECH[ORDER[S.t]])||{iron:150,copper:120,fuel:80},r={};for(const [k,n] of Object.entries(c))if(k!=not&&['wood','stone','iron','copper','fuel'].includes(k))r[k]=jobAmount(Math.max(n*share,(k=='fuel'?6:15)*(.6+share)));
 if(!Object.keys(r).length)r[not=='stone'?'wood':'stone']=jobAmount(40*share*2);return r
}
// You are alone here, so no mission comes from anyone else. Saved missions with older names get the new ones.
const jobTitle={deliver:j=>'Experiment with '+LABEL(j.k),pod:()=>'A meteorite fell',lander:()=>'Back to the Moon'};
const JOBS={
 deliver:{when:()=>true,make(){
   const L=['wood','stone'];if(S.t>8)L.push('iron','copper');if(has(8))L.push('fuel');if(S.completedFlights?.Moon&&S.inv.helium>0)L.push('helium');const k=L[Math.random()*L.length|0],n=jobAmount(({helium:8,fuel:20}[k]||20+S.t*1.6)*rnd(.8,1.3));
   return {k,n,title:jobTitle.deliver({k}),text:'Use up '+n+' '+LABEL(k)+' in an experiment',xp:15,reward:jobReward(.45,k),science:4}},
  at:j=>[Math.min(j.n,Math.floor(S.inv[j.k]||0)),j.n],hand:true},
 pod:{when:()=>here==0&&!fly,make(){const u=podSpot(260,620,-1e9);return u&&{u,title:jobTitle.pod(),text:'Follow the marker and break it open',xp:20,reward:jobReward(.6),science:3}},
  at:j=>{const d=podDistance(j);return [d<6?1:0,1,d<1e6?kmText(d)+' away':'on Earth']}},
 dig:{when:()=>true,make(){const n=Math.round(rnd(6,has(7)?22:12));return {n,title:'What lies below',text:'Stand at the bottom of a pit '+n+' m deep',xp:20,reward:jobReward(.5),science:3}},
  at:j=>{if(!fly&&!jet)j.best=Math.max(j.best||0,py-1.7<H0(pos.x,pos.z)-1?-dugAt(pos.x,pos.z):0);return [Math.min(j.n,Math.floor((j.best||0)+.05)),j.n,'m']}},
 height:{when:()=>unlocked('solid motor')&&!has(flightTech[5]),make(){const top=soundTop(),n=Math.min(unlocked('large solid motor')?4500:1500,Math.max(250,Math.round(top*1.2/50)*50));return {n,title:'Weather rocket',text:'Fly a sounding rocket above '+kmText(n)+' and land it',xp:25,reward:jobReward(.5),science:6}},at:j=>[Math.min(j.n,Math.round(j.best||0)),j.n,(j.best?'best landing '+kmText(j.best):'')]},
 space:{when:()=>unlocked('large solid motor'),make:()=>({n:(S.space||0)+1,title:'Touch space',text:'Send a craft from Earth into space',xp:25,reward:jobReward(.5),science:5}),at:j=>[(S.space||0)>=j.n?1:0,1]},
 orbit:{when:()=>has(flightTech[5])&&has(flightTech[4]),make(){const lo=Math.round(rnd(8,20))*100,hi=lo+Math.round(rnd(8,30))*100;return {lo,hi,old:vehicles.map(v=>v.id),title:'Place a satellite',text:'Put a new uncrewed craft in an orbit between '+kmText(lo)+' and '+kmText(hi),xp:45,reward:jobReward(.8),science:10}},
  at:j=>[vehicles.some(v=>!j.old.includes(v.id)&&v.phase=='Flight'&&v.kind=='probe'&&!v.unguided&&nearBody(v).name=='Earth'&&orbitInfo(v).pe>=j.lo&&orbitInfo(v).ap<=j.hi&&v.engineThrottle<.02)?1:0,1]},
 back:{when:()=>S.space>0&&has(flightTech[5])&&unlocked('heat shield'),make:()=>({title:'There and back',text:'Bring a craft home from space, within 3 km of a base',xp:45,reward:jobReward(.8),science:10}),at:j=>[j.done?1:0,1,j.far?'last one '+kmText(j.far)+' off':'']},
 lander:{when:()=>S.completedFlights?.orbit&&worldKnown('Moon')&&has(flightTech[7]),make:()=>({title:jobTitle.lander(),text:'Land a new craft on the Moon in one piece',xp:70,reward:jobReward(1),science:15}),at:j=>[j.done?1:0,1]},
 sats:{when:()=>has(flightTech[5])&&has(flightTech[4])&&!!skyNext()&&(skyNext()=='Moon'||!!S.completedFlights?.orbit),make(){const w=skyNext();return {w,title:w=='Moon'?'Find the Moon':'Find a new planet',text:'Put tracking satellites in orbit, each with an antenna, power and no crew',xp:w=='Moon'?50:80,reward:jobReward(w=='Moon'?.8:1),science:w=='Moon'?10:20}},
  at(j){const L=Object.entries(skyNeeds(j.w)),n=L.reduce((a,[,k])=>a+k,0);return worldKnown(j.w)?[n,n]:[L.reduce((a,[b,k])=>a+Math.min(k,S.career.sky?.[b]||0),0),n,skyText(j.w)]}}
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
 L.sort((a,b)=>(S.career.did[a]||0)-(S.career.did[b]||0)||Math.random()-.5);if(L.includes('sats')&&!worldKnown('Moon'))L=['sats',...L.filter(k=>k!='sats')];if(!L.length)L=['deliver'];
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
// ---- A fallen meteorite: dark rock in a scorched dent, with metal showing and a little smoke-hot glow.
let podMesh=null,podKey='';
function podDistance(j){if(here!=0||!j.u)return 1e9;const u=new V().fromArray(j.u);return u.angleTo(globalAt(fly?0:pos.x,0,fly?0:pos.z).normalize())*R_EARTH+(fly?1e4:0)}
function showPod(){
 const j=careerOn()&&here==0&&S.career.jobs.find(j=>j.kind=='pod'),l=j&&localAt(new V().fromArray(j.u).multiplyScalar(R_EARTH)),near=l&&Math.hypot(l.x,l.z)<140&&l.y>-100,key=near?j.id+l.x.toFixed(1)+','+l.z.toFixed(1):'';if(key==podKey)return;podKey=key;
 if(podMesh){sc.remove(podMesh);podMesh=null}if(!near)return;
 const g=podMesh=new T.Group(),stone=mat(0x2b2623,{roughness:.9}),ember=new T.MeshBasicMaterial({color:0xff6a2a});const m=mesh(new T.IcosahedronGeometry(.95,1),stone,0,.42,0,g);{const p=m.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.8+.38*Math.abs(Math.sin(x*3.1+y*2.3)*Math.cos(z*2.7-y));p.setXYZ(i,x*k*1.25,y*k,z*k)}m.geometry.computeVertexNormals()}
 for(let i=0;i<7;i++)mesh(STONES[i%STONES.length],i%3?stone:iron,Math.cos(i*.9)*(1.5+i%2*.5),.1,Math.sin(i*.9)*(1.5+i%2*.5),g).scale.setScalar(.45+i%3*.12);for(const [x,y,z] of [[.55,.85,.5],[-.7,.55,.45],[.2,.95,-.55]])mesh(STONES[1%STONES.length],iron,x,y,z,g).scale.setScalar(.32);
 const burnt=mesh(new T.CircleGeometry(2.3,28).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x120d0a,transparent:true,opacity:.55,depthWrite:false}),0,.09,0,g);burnt.castShadow=false;const hot=new T.Group();for(const [x,y,z] of [[.95,.4,.55],[-.5,.75,.75],[.1,.3,1.05]])mesh(new T.SphereGeometry(.09,8,6),ember,x,y,z,hot);g.add(hot);g.userData.blink=hot;
 g.position.set(l.x,H(l.x,l.z)-.05,l.z);g.rotation.y=j.u[0]*50;sc.add(g)
}
function jobMarks(name){return careerOn()&&name=='Earth'?S.career.jobs.filter(j=>j.u).map(j=>{const u=new V().fromArray(j.u);return [u.multiplyScalar(R_EARTH+terrainHeightXYZ(u.x*R_EARTH,u.y*R_EARTH,u.z*R_EARTH,R_EARTH)),'● Meteorite']}):[]}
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
function jobState(j){const [a,n,note]=JOBS[j.kind].at(j);return {a,n,done:a>=n,text:j.kind=='sats'?note||'':n>1?(j.kind=='height'?kmText(a)+' / '+kmText(n):a+' / '+n):note||'',note:n>1?note:''}}
function openJobs(){
 if(!careerOn()||fly)return;const c=S.career,r=rankAt(c.xp),next=RANKS[r+1],add=panel(null,'Missions'),el=$('smelt');el.dataset.jobs='1';
 const head=document.createElement('div');head.className='jobHead';head.innerHTML='<b></b><div><i></i></div><small></small>';head.children[0].textContent=RANKS[r][1];head.children[1].firstChild.style.width=(next?(c.xp-RANKS[r][0])/(next[0]-RANKS[r][0])*100:100)+'%';head.children[2].textContent=next?(next[0]-c.xp)+' more points to '+next[1]:'The highest rank';el.append(head);
 for(const j of c.jobs){const s=jobState(j),d=document.createElement('div');d.className='job'+(c.track==j.id?' on':'');d.innerHTML='<b></b><span></span><small></small><div></div>';d.children[0].textContent=j.title;d.children[1].textContent=j.text+(s.text?' · '+s.text:'');d.children[2].textContent='Reward: '+jobList(j.reward)+(j.science?', '+j.science+' science':'')+' · '+j.xp+' points';
  const b=(t,fn,off)=>{const q=document.createElement('button');q.textContent=t;q.disabled=!!off;q.onclick=fn;d.children[3].append(q)};
  if(j.kind=='deliver')b('Do the experiment',()=>finishJob(j),!s.done);b(c.track==j.id?'Shown on screen':'Show on screen',()=>{c.track=j.id;ui();openJobs()});b('Swap',()=>{const i=c.jobs.indexOf(j);c.jobs.splice(i,1);c.jobs.splice(i,0,newJob([j.kind]));showPod();save();openJobs()});el.append(d)}
 const m=document.createElement('div');m.className='medals';const got=MEDALS.filter(x=>c.seen.includes(x[0]));m.innerHTML='<b></b>';m.firstChild.textContent='Medals · '+got.length+' of '+MEDALS.length;for(const x of MEDALS){const s=document.createElement('span'),on=c.seen.includes(x[0]);s.className=on?'on':'';s.textContent=(on?'★ ':'☆ ')+x[1];s.title=x[2];m.append(s)}el.append(m);add('Close',closeSmelt)
}
const jobLine=document.createElement('button');jobLine.id='jobLine';jobLine.onclick=()=>{jobLine.blur();openJobs()};$('tech').appendChild(jobLine);jobLine.style.display='none';
function careerStart(){
 if(SB)return;const fresh=!S.career||typeof S.career!='object',c=S.career=Object.assign({xp:0,seen:[],jobs:[],did:{},count:0,sats:0,t:S.t},fresh?{}:S.career);
 if(!Recover.num(c.xp))c.xp=0;if(!Recover.num(c.sats))c.sats=0;for(const k of ['seen','jobs'])if(!Array.isArray(c[k]))c[k]=[];if(!c.did||typeof c.did!='object')c.did={};
 c.jobs=c.jobs.filter(j=>{try{return j&&JOBS[j.kind]&&(j.kind!='sats'||isWorld(j.w))&&j.reward&&typeof j.title=='string'&&Array.isArray(JOBS[j.kind].at(j))}catch(e){return false}}).slice(0,3);for(const j of c.jobs){if(jobTitle[j.kind])j.title=jobTitle[j.kind](j);if(j.kind=='deliver')j.text='Use up '+j.n+' '+LABEL(j.k)+' in an experiment';if(j.kind=='pod')j.text='Follow the marker and break it open'}S.known||={};
 // Worlds and deeds from before there were missions count, without a row of banners.
 for(const w of WORLDS.slice(1))if(S.completedFlights?.[w.name]||here==worldId(w.name)||vehicles.some(v=>nearBody(v).name==w.name))S.known[w.name]=true;
 if(fresh){c.xp=S.t*4;for(const m of MEDALS)try{if(m[4]()){c.seen.push(m[0]);c.xp+=m[3]}}catch(e){}c.t=S.t}
 if(!S.known.Moon&&S.completedFlights?.Moon)S.known.Moon=true;fillJobs()
}
let careerT=0;
function careerTick(dt){
 newsTick(dt);if(podMesh)podMesh.userData.blink.visible=time%1<.5;careerT-=dt;if(careerT>0)return;careerT=.5;if(!careerOn())return;const c=S.career;
 if(S.t>c.t){earn((S.t-c.t)*4);c.t=S.t}else if(S.t<c.t)c.t=S.t;
 c.sky={};for(const v of vehicles)if(isTracker(v)){const b=nearBody(v).name;c.sky[b]=(c.sky[b]||0)+1}c.sats=c.sky.Earth||0;
 for(const w of WORLDS.slice(1))if(!S.known[w.name]&&skyHas(w.name))learnWorld(w.name,(w.name=='Moon'?'Your tracking satellite sees':'Your tracking satellites see')+' it. It is on your map now');
 const at=fly&&fly.phase=='Flight'?nearBody(fly).name:!fly?WORLDS[here].name:'';if(at&&!worldKnown(at))learnWorld(at);
 for(const m of MEDALS)if(!c.seen.includes(m[0])&&m[4]()){c.seen.push(m[0]);banner('★ '+m[1],m[2],m[3]>=50);earn(m[3]);save()}
 for(const j of [...c.jobs])if(!JOBS[j.kind].hand&&jobState(j).done){if(j.kind=='pod')play('bell');finishJob(j)}
 showPod();const j=c.jobs.find(j=>j.id==c.track)||c.jobs[0];
 if(j){const s=jobState(j),t='<b></b><small></small>';if(!jobLine.firstChild)jobLine.innerHTML=t;const a=j.title,b=j.kind=='deliver'&&s.done?'Ready (N)':j.text+(s.text?' · '+s.text:'');if(jobLine.firstChild.textContent!=a)jobLine.firstChild.textContent=a;if(jobLine.lastChild.textContent!=b)jobLine.lastChild.textContent=b;jobLine.className=j.kind=='deliver'&&s.done?'ready':''}
 jobLine.style.display=j?'':'none'
}
careerStart();
// ---- Koivukoski: the river near the first base. Its bed is part of the land (riverAt). This adds foam, boulders, the current and the sound.
const RIVER_NAME='Koivukoski',foamTex=(()=>{
 const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');g.clearRect(0,0,256,128);g.lineCap='round';
 // Streaks along the stream, drawn three times over so the picture repeats without a seam.
 for(let i=0;i<230;i++){const x=hash3(i,1,5)*256,y=hash3(i,2,5)*128,l=8+hash3(i,3,5)*46,w=.8+hash3(i,4,5)*3.4,b=(hash3(i,5,5)-.5)*9;g.strokeStyle='rgba(255,255,255,'+(.25+hash3(i,6,5)*.6).toFixed(2)+')';g.lineWidth=w;
  for(const ox of [-256,0,256])for(const oy of [-128,0,128]){g.beginPath();g.moveTo(x+ox,y+oy);g.quadraticCurveTo(x+ox+l/2,y+oy+b,x+ox+l,y+oy);g.stroke()}}
 // Only the strength differs from point to point. The colour is white everywhere, or the edges would turn grey.
 const im=g.getImageData(0,0,256,128).data,px=new Uint8Array(im.length);for(let i=0;i<im.length;i+=4){px[i]=px[i+1]=px[i+2]=255;px[i+3]=im[i+3]}
 const t=new T.DataTexture(px,256,128,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t})();
const foamMat=mat(0xf4fbff,{map:foamTex,vertexColors:true,transparent:true,depthWrite:false,roughness:.55,emissive:0xffffff,emissiveIntensity:0,flatShading:false,side:T.DoubleSide}),boulderMat=mat(0x6f6d69,{roughness:.8});
const river=new T.Group();river.visible=false;sc.add(river);let riverFrame='',riverNear=0;
const riverPoint=(X,Z,up)=>localAt(new V(X,0,Z).setY(Math.sqrt(R_EARTH*R_EARTH-X*X-Z*Z)).setLength(R_EARTH+SEA+up));
function buildRiver(){
 for(const m of [...river.children]){river.remove(m);m.geometry.dispose()}
 if(here||globalAt(0,0,0).angleTo(new V(0,1,0))*R_EARTH>420)return;
 // The foam lies just above the water, thick in the rapids and thin in the calm pools.
 const P=[],N=[],UV=[],C=[],I=[],across=8,step=1.5,from=RIVER.from-2,n=Math.round((RIVER.to+6-from)/step);
 for(let i=0;i<=n;i++){const X=from+i*step,zc=riverZ(X),slope=riverZ(X+.5)-riverZ(X-.5),q=Math.hypot(1,slope),fast=riverRush(X),w=riverWide(X)+1,end=smooth(from,from+10,X)*(1-smooth(RIVER.to-14,RIVER.to+4,X));
  for(let j=0;j<=across;j++){const v=j/across*2-1,p=riverPoint(X-slope/q*v*w,zc+v*w/q,.05+fast*.05),far=1-smooth(85,146,Math.hypot(p.x,p.z));
   P.push(p.x,p.y,p.z);N.push(0,1,0);UV.push(X/11,v*w/7);C.push(1,1,1,(.14+fast*.86)*end*far*(1-Math.pow(Math.abs(v),4)*.7));
   if(i&&j){const a=i*(across+1)+j,b=a-across-1;I.push(a,b,b-1,a,b-1,a-1)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));g.setAttribute('color',new T.Float32BufferAttribute(C,4));g.setIndex(I);
 const m=new T.Mesh(g,foamMat);m.receiveShadow=true;m.renderOrder=2;river.add(m);
 // Boulders stand along the sides of the rapids, so a boat still fits through the middle.
 for(let k=0;k<70;k++){const X=RIVER.from+6+hash3(k,3,71)*(RIVER.to-RIVER.from-22);if(riverRush(X)<.45)continue;
  const s=.45+hash3(k,5,71)*.75,side=hash3(k,4,71)<.5?-1:1,p=riverPoint(X,riverZ(X)+side*(riverWide(X)*(.62+hash3(k,6,71)*.5)+.4),0);if(Math.hypot(p.x,p.z)>150)continue;
  const b=new T.Mesh(lumpy(ico(s,1),.16),boulderMat);b.position.copy(p);b.position.y=Math.max(p.y-s*.1,H0(p.x,p.z)+s*.2);b.scale.y=.75;b.rotation.y=hash3(k,7,71)*TAU;b.castShadow=b.receiveShadow=true;river.add(b)}
}
// How the water moves at a place in the walking area: [x, z, speed], or null when it is not the river.
function riverFlow(x,z){
 if(here)return null;const g=globalAt(x,0,z);if(g.y<R_EARTH*.99)return null;const r=riverAt(g.x,g.z);if(!r||r.in<0||H(x,z)>seaAt(x,z)-.25)return null;
 const slope=riverZ(g.x+.5)-riverZ(g.x-.5),d=new V(1,0,slope).normalize().applyQuaternion(frame.clone().invert());
 return [d.x,d.z,(.8+r.rush*2.4)*Math.min(1,r.in/1.5+.3)*(1-smooth(RIVER.to-18,RIVER.to+2,g.x))]
}
function riverPush(dt,free){
 if(jet||onLadder||!air&&py-1.7>seaAt(pos.x,pos.z)+.1||air&&!air.boat)return;const c=riverFlow(pos.x,pos.z);if(!c)return;
 const x=Math.max(-150,Math.min(150,pos.x+c[0]*c[2]*dt)),z=Math.max(-150,Math.min(150,pos.z+c[1]*c[2]*dt));
 // The stream never carries a boat onto the shore.
 if(air?H(x,z)>seaAt(x,z)-.6:!free(x,z))return;pos.x=x;pos.z=z
}
function riverTick(dt){
 const key=here+'|'+frame.toArray().map(v=>v.toFixed(7));if(key!==riverFrame){riverFrame=key;buildRiver()}
 river.visible=river.children.length>0&&water.visible;foamMat.emissiveIntensity=.22*(updateSky.day||0);foamTex.offset.x-=dt*.2;
 let near=0;if(river.visible&&!fly){const g=globalAt(pos.x,0,pos.z);for(let k=-6;k<=6;k++){const X=g.x+k*5;if(X>RIVER.from&&X<RIVER.to)near=Math.max(near,riverRush(X)*(1-Math.min(1,Math.hypot(k*5,g.z-riverZ(X),Math.max(0,py-8))/48)))}}
 riverNear=near
}
// ---- Pipes carry ore, wood, fuel and metal between machines and chests. S.pipes keeps [from, to, pipes used].
// Machines get a number of their own the first time a pipe is joined to them.
const PIPE_MAX=40,PIPE_LEN=5,PIPE_OUT={5:()=>{const n=(has(7)?2:1)+bonus('m');return (o,p)=>{const k=n+2*p;return [['hematite',.4*k],['malachite',.3*k],['stone',.5*k],...(has(7)?[['goldore',.02*k]]:[])]}},8:()=>(o,p)=>[['fuel',1.2+.8*p]],13:()=>(o,p)=>[['wood',.5*(1+p)]],'water pump':()=>(o,p)=>[['water',pumpRate(p)]]};
S.pipes=Array.isArray(S.pipes)?S.pipes.filter(p=>Array.isArray(p)&&p.length==3&&p.every(Number.isFinite)):[];
const pidOf=o=>{const c=cellInfo(o.userData.e);return c.pid||=S.pipeNo=(+S.pipeNo||0)+1};
const nameOf=o=>o.userData.id=='chest'&&o.userData.e[6]?.name||NAME(o.userData.id);
const chestOf=o=>{const c=o.userData.e[6]||(o.userData.e[6]={inv:{},items:{}});c.inv||={};c.items||={};return c};
const isMaker=id=>id in PIPE_OUT,pipeEnd=id=>isMaker(id)||smelter(id)||isSplitter(id)||id=='chest';
// Why two machines cannot be joined in this direction, or nothing when they can.
function pipeWhy(a,b){
 const i=a.userData.id,j=b.userData.id;if(isMaker(j))return NAME(j)+' only gives things. Start the pipe there';
 if(isSplitter(j)&&i!='water pump'&&i!='chest')return 'Only water goes into an electrolyzer';if(isSplitter(i)&&j!='chest')return 'What it makes goes into a chest';if(smelter(j)&&i=='water pump')return 'Water does not go into a furnace';
 if(smelter(j)&&(smelter(i)||i=='8'))return i=='8'?'Fuel goes into a chest, not a furnace':'Metal from a furnace goes into a chest';
 const d=a.position.distanceTo(b.position);if(d>PIPE_MAX)return 'Too far apart: '+Math.round(d)+' m. A pipe reaches '+PIPE_MAX+' m';return ''
}
const pipesFor=(a,b)=>Math.max(1,Math.ceil(a.position.distanceTo(b.position)/PIPE_LEN));
let pipeList=[],pipeSig='',pipeFrom=null,pipeT=0,pipeTurn=0;
function linkPipes(){
 const sig=S.pipes.map(p=>p.join()).join('|')+here+frame.x.toFixed(9)+frame.y.toFixed(9)+frame.z.toFixed(9)+objs.length;if(sig==pipeSig){if(readMateLines())drawPipes();return}readMateLines();
 const all=new Set(S.placed.map(e=>e?.[12]?.pid).filter(Boolean)),by=new Map();S.pipes=S.pipes.filter(p=>all.has(p[0])&&all.has(p[1]));
 for(const o of objs)if(o.userData.e[12]?.pid)by.set(o.userData.e[12].pid,o);
 const old=new Map(pipeList.map(p=>[p.rec,p.flow]));pipeList=S.pipes.filter(r=>by.has(r[0])&&by.has(r[1])).map(rec=>({rec,a:by.get(rec[0]),b:by.get(rec[1]),flow:old.get(rec)||{}}));
 pipeSig=S.pipes.map(p=>p.join()).join('|')+here+frame.x.toFixed(9)+frame.y.toFixed(9)+frame.z.toFixed(9)+objs.length;drawPipes()
}
function joinPipe(a,b){
 let why=pipeWhy(a,b);if(why&&!pipeWhy(b,a)){[a,b]=[b,a];why=''}if(why)return say(why),false;
 const i=pidOf(a),j=pidOf(b);if(S.pipes.some(p=>p[0]==i&&p[1]==j||p[0]==j&&p[1]==i))return say('These two are already joined'),false;
 const n=pipesFor(a,b);if(!(S.items.pipe>=n))return say('This needs '+n+' pipes and you have '+(S.items.pipe||0)),false;
 S.items.pipe-=n;S.pipes.push([i,j,n]);linkPipes();save();bar();play('place');say(nameOf(a)+' → '+nameOf(b)+' · '+n+(n>1?' pipes':' pipe'));return true
}
function dropPipe(rec){const i=S.pipes.indexOf(rec);if(i<0)return;S.pipes.splice(i,1);give('pipe',rec[2]);linkPipes();save();bar()}
// Called when a machine is picked up: its pipes come back too.
function pipesGone(e){const id=e[12]?.pid;if(id)for(const p of S.pipes.filter(p=>p[0]==id||p[1]==id))dropPipe(p);if(pipeFrom?.userData.e===e)pipeFrom=null}
function pipeAim(){
 ray.setFromCamera(center,cam);ray.far=9;const h=ray.intersectObjects(objs,true)[0];ray.far=5;if(!h)return null;let o=h.object;while(o.parent!=sc)o=o.parent;return pipeEnd(o.userData.id)?o:null
}
function usePipe(){
 const o=pipeAim();if(!o){if(pipeFrom){pipeFrom=null;return say('Pipe put away')}return say('Aim at a miner, sawmill, refinery, furnace, pump, electrolyzer or chest')}
 if(!pipeFrom||!objs.includes(pipeFrom)){pipeFrom=o;beep(520);return say(nameOf(o)+' chosen. Now aim at the machine or chest it should go to')}
 if(pipeFrom===o){pipeFrom=null;return say('Pipe put away')}
 if(joinPipe(pipeFrom,o))pipeFrom=null
}
function pipeHint(){
 const o=pipeAim();if(!pipeFrom)return o?nameOf(o)+' · E to start a pipe here':'Pipe · aim at a machine or chest';
 if(!o)return 'From '+nameOf(pipeFrom)+' · aim at where it should go, or press E to cancel';if(o===pipeFrom)return 'E to cancel';
 const why=pipeWhy(pipeFrom,o);return why&&pipeWhy(o,pipeFrom)?why:nameOf(o)+' · E to join, uses '+pipesFor(pipeFrom,o)+' of '+(S.items.pipe||0)+' pipes'
}
// How much a machine takes of something. The rest stays where it was.
function pipeInto(o,k,n){
 if(o.userData.id=='chest'){const c=chestOf(o);c.inv[k]=(c.inv[k]||0)+n;return n}
 if(isSplitter(o.userData.id)){if(k!='water')return 0;const d=elOf(o);n=Math.max(0,Math.min(n,EL_CAP-d.w));d.w+=n;return n}
 const d=data(o.userData.e),q=d.q||={hematite:0,malachite:0,wood:0};
 if(k=='wood'){if(moon||electric(o)||d.fuel>=30)return 0;n=Math.min(n,15-q.wood);if(n<=0)return 0;q.wood+=n;const w=Math.floor(q.wood);q.wood-=w;d.fuel+=w*2;return n}
 if(!MELTS[o.userData.id].includes(k))return 0;q[k]||=0;n=Math.max(0,Math.min(n,20-q[k]));q[k]+=n;return n
}
function pipeShare(outs,k,n){
 let left=n;outs.forEach((p,i)=>{const p2=outs[(i+pipeTurn)%outs.length],got=pipeInto(p2.b,k,left/(outs.length-i));if(got>0){left-=got;p2.flow[k]=time}});return n-left
}
function pipeStep(dt){
 if((pipeT+=dt)<.25)return;const step=Math.min(pipeT,2);pipeT=0;linkPipes();if(!pipeList.length)return;pipeTurn=(pipeTurn+1)%5040;
 const from=new Map();for(const p of pipeList){const L=from.get(p.a);L?L.push(p):from.set(p.a,[p])}
 for(const [o,outs] of from){const id=o.userData.id;
  // What a miner digs has already been added to your bag, so what the pipe takes is moved out of it.
  if(isMaker(id)){if(moon)continue;for(const [k,rate] of PIPE_OUT[id]()(o,powerAt(o))){const n=Math.min(rate*step,S.inv[k]||0);if(n>0)S.inv[k]-=pipeShare(outs,k,n)}}
  else if(smelter(id)){const d=data(o.userData.e);for(const k of METALS)for(let n=Math.min(d[k],Math.ceil(10*step));n>0;n--){const p=outs[(pipeTurn+n)%outs.length];pipeInto(p.b,k,1);p.flow[k]=time;d[k]--}}
  else if(isSplitter(id)){const d=elOf(o);for(const k in d.out){const n=Math.min(d.out[k],5*step);if(n>0)d.out[k]-=pipeShare(outs,k,n)}}
  else{const c=chestOf(o);for(const k in c.inv){const n=Math.min(c.inv[k],10*step);if(n>0)c.inv[k]-=pipeShare(outs,k,n);if(c.inv[k]<1e-6)delete c.inv[k]}}
 }
 // Furnaces take what waits in their pipes, every kind of ore they can melt.
 for(const o of new Set(pipeList.map(p=>p.b))){if(!smelter(o.userData.id))continue;const d=data(o.userData.e),q=d.q;if(!q)continue;for(const k of MELTS[o.userData.id]){const n=Math.min(Math.floor((q[k]||0)+1e-6),10-(d.ores[k]||0));if(n>0){putOre(d,k,n);q[k]=Math.max(0,q[k]-n)}}}
 if(cur?.userData&&$('smelt').style.display=='block'){if(cur.userData.id=='chest')chestUI();else if(smelter(cur.userData.id))smeltUI()}
}
// ---- How pipes look: a clear tube along the ground with steel rings, and the goods moving inside it.
const pipeRoot=new T.Group();sc.add(pipeRoot);
const pipeGlass=mat(0xbfd9e6,{transparent:true,opacity:.5,roughness:.15,metalness:.3,flatShading:false,depthWrite:false}),pipeSteel=mat(0x8f9aa5,{metalness:.65,roughness:.35,flatShading:false});
const pipeGoods=new T.InstancedMesh(new T.IcosahedronGeometry(.085,0),mat(0xffffff,{roughness:.6}),700);pipeGoods.setColorAt(0,new T.Color(1,1,1));pipeGoods.count=0;pipeGoods.frustumCulled=false;sc.add(pipeGoods);
const pipeTint=k=>(pipeTint.c||={})[k]||=new T.Color(TINT[k]||'#8aa').convertSRGBToLinear();
// How far a machine reaches towards the other end of its pipe.
function pipeEdge(o,to){
 const d=to.position.clone().sub(o.position);d.y=0;d.normalize();const c=o.userData.box,s=c?c.getSize(new V()):new V(1.4,1,1.4);
 return Math.min(4,s.x/2/Math.max(.001,Math.abs(d.x)),s.z/2/Math.max(.001,Math.abs(d.z)))
}
function pipePath(a,b,e0,e1){
 const d=b.clone().sub(a);d.y=0;const L=d.length()||1;d.multiplyScalar(1/L);
 const r0=Math.min(L*.4,e0)-.08,r1=L-Math.min(L*.4,e1)+.08,at=(s,y)=>new V(a.x+d.x*s,y,a.z+d.z*s),ground=s=>{const x=a.x+d.x*s,z=a.z+d.z*s;return Math.max(H(x,z),seaAt(x,z))+.46},P=[at(r0,a.y+.5)];
 const s0=r0+.55,s1=r1-.55;if(s1>s0){const n=Math.max(1,Math.round((s1-s0)/1.5));for(let i=0;i<=n;i++){const s=s0+(s1-s0)*i/n;P.push(at(s,ground(s)))}}P.push(at(r1,b.y+.5));return P
}
function drawPipes(){
 for(const m of [...pipeRoot.children]){pipeRoot.remove(m);m.geometry.dispose()}
 const rings=[];for(const p of [...pipeList,...matePipes]){const c=new T.CatmullRomCurve3(p.a?pipePath(p.a.position,p.b.position,pipeEdge(p.a,p.b),pipeEdge(p.b,p.a)):pipePath(p.from,p.to,p.e0,p.e1),false,'centripetal'),len=c.getLength(),n=Math.max(6,Math.round(len*2));p.len=len;p.points=c.getSpacedPoints(Math.max(8,Math.round(len*3)));
  const m=new T.Mesh(new T.TubeGeometry(c,n,.13,10),pipeGlass);m.userData.rec=p.rec;m.renderOrder=3;pipeRoot.add(m);const k=Math.max(1,Math.round(len/2));for(let i=0;i<=k;i++)rings.push([c.getPointAt(i/k),c.getTangentAt(i/k)])}
 if(rings.length){const g=new T.CylinderGeometry(.17,.17,.12,14),m=new T.InstancedMesh(g,pipeSteel,rings.length),M_=new T.Matrix4(),q=new T.Quaternion(),one=new V(1,1,1);rings.forEach(([p,t],i)=>m.setMatrixAt(i,M_.compose(p,q.setFromUnitVectors(new V(0,1,0),t),one)));m.castShadow=true;m.frustumCulled=false;pipeRoot.add(m)}
}
const pipeLine=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x66ff99}));pipeLine.frustumCulled=pipeLine.visible=false;sc.add(pipeLine);
const pipeM=new T.Matrix4();
function pipeTick(dt){
 const holding=hot[sel]=='pipe'&&!fly&&!air;if(!holding)pipeFrom=null;pipeLine.visible=false;
 if(pipeFrom){if(!objs.includes(pipeFrom))pipeFrom=null;else{const o=pipeAim(),g=o&&o!==pipeFrom?o.position.clone():pos.clone().set(pos.x-Math.sin(yaw)*4,0,pos.z-Math.cos(yaw)*4);if(!o||o===pipeFrom)g.y=H(g.x,g.z);const a=pipeFrom.position,P=[];for(let i=0;i<=16;i++){const q=a.clone().lerp(g,i/16);q.y=Math.max(q.y,H(q.x,q.z))+.5;P.push(q)}
  pipeLine.geometry.setFromPoints(P);pipeLine.material.color.setHex(o&&o!==pipeFrom?pipeWhy(pipeFrom,o)&&pipeWhy(o,pipeFrom)||!(S.items.pipe>=pipesFor(pipeFrom,o))?0xff6655:0x66ff99:0xffd45a);pipeLine.visible=true}}
 pipeRoot.visible=ground.visible;let n=0;if(mateCables)mateCables.visible=ground.visible;if(ground.visible)for(const p of [...pipeList,...matePipes]){
  if(!p.points)continue;const kinds=p.kinds||Object.keys(p.flow).filter(k=>time-p.flow[k]<1.2);if(!kinds.length||p.points[0].distanceTo(cam.position)>90)continue;const many=Math.max(1,Math.floor(p.len/.8));
  for(let i=0;i<many&&n<700;i++){const u=((i+time*1.7)%many)/many*(p.points.length-1),j=Math.min(p.points.length-2,u|0),a=p.points[j],b=p.points[j+1],f=u-j,k=kinds[Math.floor(((i-Math.floor((i+time*1.7)/many))%kinds.length+kinds.length)%kinds.length)];
   pipeM.makeRotationY(i*2+time);pipeM.setPosition(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f-.02,a.z+(b.z-a.z)*f);pipeGoods.setMatrixAt(n,pipeM);pipeGoods.setColorAt(n++,pipeTint(k))}}
 pipeGoods.count=n;pipeGoods.visible=n>0;if(n)pipeGoods.instanceMatrix.needsUpdate=pipeGoods.instanceColor.needsUpdate=true
}
// Aiming at a pipe and picking it up.
function takePipe(){
 if(fly||!pipeList.length)return false;ray.setFromCamera(center,cam);const h=ray.intersectObjects(pipeRoot.children.filter(m=>m.userData.rec))[0];if(!h)return false;
 const o=ray.intersectObjects(objs,true)[0];if(o&&o.distance<h.distance)return false;const r=h.object.userData.rec;dropPipe(r);say('Got '+r[2]+(r[2]>1?' pipes':' pipe')+' back');return true
}
// The pipes of one machine, listed in its own screen.
function pipeRows(o,again){
 linkPipes();const L=pipeList.filter(p=>p.a===o||p.b===o),box=document.createElement('div');box.className='pipeRows';
 const line=t=>{const s=document.createElement('small');s.textContent=t;box.append(s)};
 for(const p of L){const r=document.createElement('div'),t=document.createElement('span'),x=document.createElement('button'),other=p.a===o?p.b:p.a;t.textContent=(p.a===o?'→ To ':'← From ')+nameOf(other)+' · '+Math.round(p.a.position.distanceTo(p.b.position))+' m';x.textContent='Remove';x.onclick=()=>{dropPipe(p.rec);again()};r.append(t,x);box.append(r)}
 if(!L.length)line(has(5)?'No pipes. Craft pipes (Machines tab), hold them, then press E on this and on the other machine or chest.':'Pipes come with the auto miner research.');
 $('smelt').append(box)
}
// ---- The chest screen: your bag on one side, the chest on the other.
let chestMany=25,chestKey='';
function openChest(o){
 chestOf(o);panel(o,'Chest');const el=$('smelt');el.innerHTML='';chestKey='';
 const top=document.createElement('div'),name=document.createElement('input'),x=document.createElement('button');top.className='chestTop';name.id='chestName';name.maxLength=24;name.placeholder='Name this chest';name.setAttribute('aria-label','Name of this chest');name.value=chestOf(o).name||'';
 name.oninput=()=>{const v=name.value.replace(/[<>]/g,'').trim();if(v)chestOf(o).name=v;else delete chestOf(o).name};name.onkeydown=e=>{e.stopPropagation();if(e.key=='Enter'||e.key=='Escape')name.blur()};name.onkeyup=e=>e.stopPropagation();name.onchange=save;x.textContent='✕';x.className='chestX';x.setAttribute('aria-label','Close the chest');x.onclick=closeSmelt;top.append(name,x);
 const many=document.createElement('div');many.className='chestMany';const t=document.createElement('span');t.textContent='Move';many.append(t);
 for(const n of [1,25,100,1e9]){const b=document.createElement('button');b.textContent=n>1e6?'All':n;b.className=n==chestMany?'on':'';b.onclick=()=>{chestMany=n;for(const q of many.querySelectorAll('button'))q.className=q===b?'on':''};many.append(b)}
 const cols=document.createElement('div');cols.className='chestCols';
 for(const [id,title,all,fn] of [['chestBag','Your bag','Store materials',()=>chestAll(o,true)],['chestIn','In the chest','Take everything',()=>chestAll(o,false)]]){const c=document.createElement('div'),h=document.createElement('div'),b=document.createElement('b'),a=document.createElement('button'),g=document.createElement('div');h.className='chestHead';b.textContent=title;a.textContent=all;a.onclick=fn;h.append(b,a);g.id=id;g.className='chestGrid';c.append(h,g);cols.append(c)}
 el.append(top,many,cols);pipeRows(o,()=>openChest(o));chestUI()
}
function chestMove(o,t,k,store,n){
 const c=chestOf(o),from=store?S[t]:c[t],to=store?c[t]:S[t];n=Math.min(n,Math.floor(from[k]||0));if(n<1)return 0;from[k]-=n;to[k]=(to[k]||0)+n;if(!store&&from[k]<1e-6)delete from[k];return n
}
function chestAll(o,store){
 const c=chestOf(o);let n=0;for(const t of store?['inv']:['inv','items'])for(const k of Object.keys(store?S[t]:c[t]))if(k!='science')n+=chestMove(o,t,k,store,1e9);
 if(!n)say(store?'There is nothing to store':'The chest is empty');else play('place');save();bar();chestUI()
}
function chestUI(){
 const o=cur;if(o?.userData?.id!='chest'||!$('chestBag'))return;const c=chestOf(o),list=q=>['inv','items'].flatMap(t=>Object.keys(q[t]).filter(k=>q[t][k]>=1&&k!='science').map(k=>[t,k])),A=list(S),B=list(c),key=JSON.stringify([A,B]);
 if(key!=chestKey){chestKey=key;for(const [id,L,store] of [['chestBag',A,true],['chestIn',B,false]]){const g=$(id);g.replaceChildren();
  for(const [t,k] of L){const b=document.createElement('button');b.innerHTML=(t=='items'?iconTag(k)||'<i></i>':`<i style="background:${TINT[k]||'#8aa'}"></i>`)+'<span></span><em></em>';b.children[1].textContent=t=='inv'?LABEL(k):NAME(k);b.title=(store?'Store ':'Take ')+b.children[1].textContent;b.dataset.k=t+' '+k;b.onclick=e=>{if(chestMove(o,t,k,store,e.shiftKey?1e9:chestMany)){save();bar();chestUI()}};g.append(b)}
  if(!L.length){const s=document.createElement('small');s.textContent=store?'Your bag is empty':'Empty. Pick something on the left to store it';g.append(s)}}}
 for(const [id,q,store] of [['chestBag',S,true],['chestIn',c,false]])for(const b of $(id).querySelectorAll('button')){const [t,...k]=b.dataset.k.split(' '),v=Math.floor(q[t][k.join(' ')]||0),s=store&&SB&&t=='inv'?'∞':v.toLocaleString('en');if(b.lastChild.textContent!=s)b.lastChild.textContent=s}
}

// ---- Pipes and power cables of friends. They are only pictures: friends' machines run in their own game.
const PIPE_KINDS=['hematite','malachite','stone','wood','iron','copper','fuel','helium','hydrogen','methalox','xenon','goldore','platinumore','gold','platinum','water','hydrolox','steel','circuit','pump'],lineSent=new Map(),myLines=new Map();
let matePipes=[],mateCables=null,mateRev=0,mateDrawn='';
const kindsOf=p=>Object.keys(p.flow).filter(k=>time-p.flow[k]<4).map(k=>PIPE_KINDS.indexOf(k)).filter(i=>i>=0).sort((a,b)=>a-b);
function shareLines(to){
 linkPipes();linkGrid();const g=v=>round(globalAt(v.x,v.y,v.z).toArray(),2);
 // Kept per world, so the pipes at home stay in view while I walk on the Moon.
 myLines.set(here,{p:pipeList.slice(0,240).map(p=>[...g(p.a.position),...g(p.b.position),+pipeEdge(p.a,p.b).toFixed(2),+pipeEdge(p.b,p.a).toFixed(2),kindsOf(p)]),c:cableEnds.slice(0,240).map(([a,b])=>[...g(a),...g(b)])});
 for(const [w,l] of myLines){const text=JSON.stringify(l);if(to==null){if(lineSent.get(w)===text||!lineSent.has(w)&&!l.p.length&&!l.c.length)continue;lineSent.set(w,text)}else if(!l.p.length&&!l.c.length)continue;
  const of=Math.max(1,Math.ceil(Math.max(l.p.length,l.c.length)/60));for(let i=0;i<of;i++)queue('l',{w,i,of,p:l.p.slice(i*60,i*60+60),c:l.c.slice(i*60,i*60+60)},to,'l'+w+'#'+i)}
}
function gotLines(p,m){
 const near=(a,max)=>a.slice(0,6).every(n=>okNum(n,2e5))&&Math.hypot(a[0]-a[3],a[1]-a[4],a[2]-a[5])<max;
 if(!WORLDS[m.w]||!Number.isInteger(m.w)||!Number.isInteger(m.i)||!Number.isInteger(m.of)||m.of<1||m.of>4||m.i<0||m.i>=m.of||![m.p,m.c].every(L=>Array.isArray(L)&&L.length<=60&&L.every(Array.isArray)))return;
 if(!m.p.every(a=>a.length==9&&near(a,PIPE_MAX+5)&&a.slice(6,8).every(n=>n>=0&&n<=4)&&Array.isArray(a[8])&&a[8].length<=PIPE_KINDS.length&&a[8].every(i=>PIPE_KINDS[i]))||!m.c.every(a=>a.length==6&&near(a,POLE_REACH+8)))return;
 p.lines||=new Map();const parts=(p.lines.get(m.w)||[]).slice(0,m.of);parts[m.i]={p:m.p,c:m.c};p.lines.set(m.w,parts);mateRev++
}
// Reads friends' pipes that are close enough to see. Returns true when something has changed.
function readMateLines(){
 const sig=mateRev+'|'+here+frame.x.toFixed(9)+frame.y.toFixed(9)+frame.z.toFixed(9)+[...Net.players.keys()].join();if(sig===mateDrawn)return false;mateDrawn=sig;
 matePipes=[];const P=[],l=(a,i)=>localAt(new V(a[i],a[i+1],a[i+2])),close=v=>Math.hypot(v.x,v.y,v.z)<400;
 for(const p of Net.players.values())for(const part of p.lines?.get(here)||[]){if(!part)continue;
  for(const a of part.p){const A=l(a,0),B=l(a,3);if(close(A)&&matePipes.length<400)matePipes.push({from:A,to:B,e0:a[6],e1:a[7],kinds:a[8].map(i=>PIPE_KINDS[i])})}
  for(const a of part.c){const A=l(a,0),B=l(a,3);if(close(A))hangCable(P,A,B)}}
 if(mateCables){sc.remove(mateCables);mateCables.geometry.dispose();mateCables=null}
 if(P.length){mateCables=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(P,3)),cableMat);mateCables.frustumCulled=false;sc.add(mateCables)}
 return true
}
// ---- Water and hydrolox. A pump at the water's edge fills an electrolyzer, which splits water with a lot of power.
const EL_CAP=60,EL_MAKES={hydrogen:.5,hydrolox:.6},elOf=o=>{const c=cellInfo(o.userData.e);c.el&&typeof c.el=='object'||(c.el={w:0,make:'hydrogen',out:{}});c.el.out||={};if(!Object.hasOwn(EL_MAKES,c.el.make))c.el.make='hydrogen';return c.el};
const isSplitter=id=>id=='electrolyzer',pumpRate=p=>.4+1.6*p;
function waterNear(p){if(moon)return false;for(let r=0;r<=5;r+=1.25)for(let a=0;a<8;a++){const x=p.x+Math.cos(a*.785)*r,z=p.z+Math.sin(a*.785)*r;if(H(x,z)<seaAt(x,z)-.15)return true}return false}
function industryStep(dt){
 for(const o of objs){const id=o.userData.id;if(id=='water pump'&&!moon)S.inv.water+=pumpRate(powerAt(o))*dt;
  else if(isSplitter(id)){const d=elOf(o),k=powerAt(o),have=d.out[d.make]||0,n=Math.min(d.w,k*dt,(EL_CAP-have)/EL_MAKES[d.make]);o.userData.busy=n>0;if(n>0){d.w-=n;d.out[d.make]=have+n*EL_MAKES[d.make]}}}
 shopStep(dt);if(cur?.userData&&isSplitter(cur.userData.id)&&$('elText'))elUI();if(cur?.userData?.id=='workshop'&&$('shopText'))shopUI();mineAll()
}
function elUI(){
 const o=cur,d=elOf(o),k=powerAt(o),full=(d.out[d.make]||0)>=EL_CAP-.01;
 $('elText').textContent=(k<=0?'No power. Put a generator, windmill or solar panels within '+GRID_REACH+' m':d.w<.05?'Needs water. Join a water pump with a pipe, or pour some in':full?'Full. Collect it, or join a chest with a pipe':'Splitting water at '+Math.round(k*100)+'% speed')+'\nWater · '+Math.floor(d.w)+' / '+EL_CAP+Object.keys(EL_MAKES).filter(m=>d.out[m]>=.05||m==d.make).map(m=>'\nReady · '+Math.floor(d.out[m]||0)+' / '+EL_CAP+' '+m).join('')
}
function openElectro(o){
 const d=elOf(o),add=panel(o,'Electrolyzer'),t=add('');t.id='elText';t.style.whiteSpace='pre-line';elUI();
 for(const m in EL_MAKES)add((d.make==m?'● ':'○ ')+'Make '+m+(m=='hydrolox'?' · for hydrolox engines':' · for thermal and efficient drives'),()=>{d.make=m;save();openElectro(o)});
 add('Pour in water from your bag ('+(SB?'∞':Math.floor(S.inv.water))+')',()=>{const n=Math.min(EL_CAP-d.w,Math.floor(S.inv.water));if(n<1)return say(S.inv.water<1?'You have no water':'It is full');d.w+=n;S.inv.water-=n;save();openElectro(o)});
 add('Collect',()=>{let n=0;for(const k in d.out){const q=Math.floor(d.out[k]);if(q){S.inv[k]+=q;d.out[k]-=q;n+=q}}save();say(n?'Collected '+n:'Nothing is ready yet');openElectro(o)});
 pipeRows(o,()=>openElectro(o));add('Close',closeSmelt)
}
const emptySplitter=e=>{for(const x of e[12]?.ws?.q||[])if(MAKES_OF[x?.[0]])for(const [k,n] of Object.entries(MAKES_OF[x[0]][0]))S.inv[k]+=n*Math.max(0,+x[1]||0);const d=e[12]?.el;if(!d)return;S.inv.water+=Math.max(0,+d.w||0);for(const k in d.out||{})if(Object.hasOwn(EL_MAKES,k))S.inv[k]+=Math.max(0,+d.out[k]||0)};
// ---- Mining probes. A landed craft with a mining drill digs by itself, also while you do something else, and carries the load home.
const MINE_RATE=.12,MINE_MIX={Earth:{stone:.45,hematite:.3,malachite:.2,goldore:.05},Moon:{stone:.3,hematite:.25,helium:.3,goldore:.05,platinumore:.1},'':{stone:.25,helium:.3,malachite:.2,goldore:.1,platinumore:.15}};
const drillsOf=f=>f.set.filter(o=>o.userData.id=='mining drill').length,cargoCap=f=>f.set.reduce((n,o)=>n+({'mining drill':40,'payload rack':80,rack:40}[o.userData.id]||0),0),cargoOf=f=>f.cargo&&typeof f.cargo=='object'?f.cargo:f.cargo={},cargoSum=f=>f.cargo?Object.values(f.cargo).reduce((a,n)=>a+(+n||0),0):0;
const cargoText=c=>Object.entries(c).filter(([,n])=>n>=.5).map(([k,n])=>Math.round(n)+' '+LABEL(k)).join(', ');
// Every place has one thing it is richest in.
function mineMix(f){const m=MINE_MIX[f.body]||MINE_MIX[''],K=Object.keys(m),u=f.rel.clone().normalize().multiplyScalar(40),best=K[Math.floor(hash3(Math.round(u.x),Math.round(u.y),Math.round(u.z))*K.length)],L={};let t=0;for(const k of K){L[k]=m[k]*(k==best?2.5:1);t+=L[k]}for(const k of K)L[k]/=t;return {L,best}}
function mineWhy(f){if(!drillsOf(f))return '';if(f.phase!='Landed'||!f.rel)return 'Land to start drilling';if(f.floating)return 'It cannot drill in water';if(cargoSum(f)>=cargoCap(f)-.01)return 'Cargo is full';if(!(f.solar>0)&&!(f.power>1))return 'No power for the drill';return ''}
let mineT=0;
function mineAll(){
 if(Math.abs(time-mineT)<.5)return;mineT=time;
 for(const f of vehicles){const n=drillsOf(f);if(!n||f.kind=='eva'){continue}const dt=Math.max(0,Math.min(3600,spaceClock-(f.minedAt??spaceClock)));f.minedAt=spaceClock;f.mining=false;if(!dt||mineWhy(f))continue;
  const b=bodyState(f.body,spaceClock),up=f.rel.clone().normalize(),lit=f.solar>0&&sunDirAt(f.rel.clone().add(b.p),spaceClock).dot(up)>0;let work=dt;
  if(!lit){const need=.25*n*dt;if(!(f.power>1))continue;work=dt*Math.min(1,(f.power-1)/need);f.power=Math.max(1,f.power-need)}
  const c=cargoOf(f),room=cargoCap(f)-cargoSum(f),dug=Math.min(room,MINE_RATE*n*work),{L}=mineMix(f);for(const k in L)c[k]=(c[k]||0)+L[k]*dug;f.mining=dug>0;
  if(room-dug<.01&&!f.fullTold){f.fullTold=true;const m=f.name+' has a full load: '+cargoText(c)+'. Fly it home to unload';f===fly?notify(m):say(m)}}
}
const mineStatus=f=>{const cap=cargoCap(f);if(!cap||!(drillsOf(f)||cargoSum(f)>=.5))return '';return ' · '+(f.mining?'mining · ':'')+'cargo '+Math.round(cargoSum(f))+' / '+cap};
// Called when a craft becomes parked parts again, with you beside it.
function unloadCargo(f){if(!f.cargo)return;const t=cargoText(f.cargo);for(const k in f.cargo)if(Object.hasOwn(S.inv,k))S.inv[k]+=Math.max(0,+f.cargo[k]||0);f.cargo=null;if(t){setTimeout(()=>say('Unloaded '+t),1500);play('bell')}}
function cargoRows(f,v,add){
 if(!cargoCap(f)&&!cargoCap(v))return;const move=(a,b)=>{let room=cargoCap(b)-cargoSum(b),n=0;const A=cargoOf(a),B=cargoOf(b);for(const k in A){const q=Math.min(A[k],room);if(q>0){A[k]-=q;B[k]=(B[k]||0)+q;room-=q;n+=q}}a.fullTold=b.fullTold=false;save();openTransfer();notify(n>=.5?'Moved '+Math.round(n)+' of cargo to '+b.name:'No room, or nothing to move')};
 add('Cargo · '+f.name+' '+Math.round(cargoSum(f))+'/'+cargoCap(f)+' · '+v.name+' '+Math.round(cargoSum(v))+'/'+cargoCap(v));if(cargoCap(v))add('Give all cargo',()=>move(f,v));if(cargoCap(f))add('Take all cargo',()=>move(v,f))
}
// ---- The workshop. You order pieces, it takes the materials at once and makes them one after another. Power makes it about three times as fast.
const shopOf=o=>{const c=cellInfo(o.userData.e);if(!c.ws||typeof c.ws!='object')c.ws={q:[],p:0};c.ws.q=Array.isArray(c.ws.q)?c.ws.q.filter(x=>Array.isArray(x)&&MAKES_OF[x[0]]&&x[1]>0):[];if(!(c.ws.p>=0))c.ws.p=0;return c.ws},shopSpeed=o=>(.35+.65*powerAt(o))*(1+bonus('m')*.2),shopMax=300;
const shopName=(k,n)=>n+' '+(n==1?LABEL(k).replace(/s$/,''):LABEL(k));
function shopStep(dt){for(const o of objs){if(o.userData.id!='workshop')continue;const d=shopOf(o);if(!d.q.length){d.p=0;continue}d.p+=dt*shopSpeed(o);while(d.q.length&&d.p>=MAKES_OF[d.q[0][0]][1]){const x=d.q[0];d.p-=MAKES_OF[x[0]][1];S.inv[x[0]]++;if(--x[1]<=0){d.q.shift();if(!d.q.length){play('bell');say('The workshop is finished')}}}}}
function shopUI(){
 const d=shopOf(cur),t=d.q.reduce((a,x)=>a+x[1]*MAKES_OF[x[0]][1],0),pw=powerAt(cur);
 $('shopText').textContent=(d.q.length?'Making '+d.q.map(x=>shopName(x[0],x[1])).join(', then ')+'. Ready in '+clock(Math.max(0,t-d.p)/shopSpeed(cur)):'Nothing to do. Order something below')+(pw<1?'\nMore power makes it faster':'');
 for(const r of $('smelt').querySelectorAll('.ovenRow')){const k=r.dataset.k,c=MAKES_OF[k][0],first=d.q[0]?.[0]==k;r.querySelector('small').textContent='You have '+(SB?'∞':Math.floor(S.inv[k]))+' · one takes '+need(c);r.querySelector('s').style.width=first?Math.min(1,d.p/MAKES_OF[k][1])*100+'%':'0'}
}
function shopOrder(o,k,n){
 const d=shopOf(o),c=MAKES_OF[k][0],room=shopMax-d.q.reduce((a,x)=>a+x[1],0),most=SB?n:Math.min(n,...Object.entries(c).map(([m,q])=>Math.floor(S.inv[m]/q))),q=Math.min(most,room);
 if(q<1){const m=Object.keys(c).find(m=>S.inv[m]<c[m]);say(room<1?'The workshop has enough to do':'Not enough '+LABEL(m)+(MAKES_OF[m]?'. Make some here first':''));return 0}
 if(!SB)for(const m in c)S.inv[m]-=c[m]*q;const last=d.q[d.q.length-1];if(last&&last[0]==k)last[1]+=q;else d.q.push([k,q]);save();return q
}
function openShop(o){
 panel(o,'Workshop');const el=$('smelt'),make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e},t=make('div');t.id='shopText';t.style.whiteSpace='pre-line';const grid=make('div','ovenRows');el.append(t,grid);
 const use={steel:'for tanks, engines and frames',circuit:'for probe cores, sensors, solar panels and cabins',pump:'for engines that burn liquid fuel'};
 for(const k in MAKES_OF){const w=make('div','ovenRow');w.dataset.k=k;w.title=use[k];const i=make('i');i.style.background=TINT[k];const s=make('span'),bar=make('u');bar.append(make('s'));s.append(make('b','',LABEL(k)+' · '+use[k]),make('small'),bar);w.append(i,s);for(const n of [1,10]){const b=make('button','','+'+n);b.title='Make '+n+' '+LABEL(k);b.onclick=()=>{shopOrder(o,k,n);shopUI()};w.append(b)}grid.append(w)}
 const b=(text,fn)=>{const e=make('button','',text);e.onclick=fn;el.append(e)};b('Stop and take the materials back',()=>{emptySplitter([,,,,,,,,,,,,{ws:shopOf(o)}]);const d=shopOf(o);d.q=[];d.p=0;save();shopUI()});b('Close',closeSmelt);shopUI()
}
// ---- Monsters. Off unless you switch them on. At night, creatures of living rock dig themselves out of the ground and go for you and for what you have built.
const MOBS=[{hp:12,speed:2.5,hit:5,hurt:8,size:.85,reach:1.25},{hp:60,speed:1.45,hit:18,hurt:24,size:1.9,reach:2}],MOB_LIGHTS=['1','lamp','light','ceiling light'],TOWER_REACH=22,MEND_REACH=14;
let mobNo=0,mobs=[],mobNew=6,mobHp=100,mobCalm=0,mobQ=null,nightOn=null,mobKit=null,mobAt=0;const harm=new Map(),arcs=[];
if(Solo.monsters!=null){S.monsters=Solo.monsters?1:0;Solo.monsters=null}
const toughOf=id=>padBlock(id)?90:SHIP.includes(id)?25:id=='shock tower'?60:35,harmable=o=>!RUNWAY.includes(o.userData.id)&&o.userData.id!='10';
// Health sits first in the row of materials, where it covers nothing on a computer or a phone, and only shows while you are hurt.
const healthChip=()=>{if(!S.monsters||mobHp>=99.5||fly)return '';const h=Math.max(1,Math.round(mobHp));return '<span role="meter" aria-label="Health" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+h+'" style="color:#fff;background:linear-gradient(90deg,#b8352a '+h+'%,rgba(9,17,30,.8) '+h+'%)'+(h<35?';box-shadow:0 0 0 2px #ff8a7a':'')+'">Health <b>'+h+'</b></span> '};
const hudOuch=document.createElement('div');hudOuch.style.cssText='position:fixed;inset:0;pointer-events:none;opacity:0;z-index:4;box-shadow:inset 0 0 120px 30px #b01010';document.body.append(hudOuch);
// Two kinds of body. Everything is drawn in a few calls, and the legs move in the graphics card.
function mobTools(){
 if(mobKit)return mobKit;const joint=(a,b,w)=>{const d=b.clone().sub(a),l=d.length();return cyl(w*.55,w,l,5).translate(0,l/2,0).applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),d.normalize()))).translate(a.x,a.y,a.z)};
 const make=(legs,thick,plates,big)=>{
  const P=[],N=[],C=[],G_=[],add=(geo,col,ph)=>{const f=fuse([[geo,col,0,0,0]]);for(const [L,k] of [[P,'position'],[N,'normal'],[C,'color']])for(const v of f.attributes[k].array)L.push(v);for(let i=0;i<f.attributes.position.count;i++){G_.push(ph<0?0:ph,ph<0?0:1)}};
  add(lumpy(ico(.5,1),.16).scale(.95,.62,1.15).translate(0,.62,0),0x8f8794,-1);add(lumpy(ico(.3,1),.2).scale(1,.8,1).translate(0,.62,.56),0x7d7683,-1);
  for(let i=0;i<plates;i++){const t=i/(plates-1);add(new T.ConeGeometry(.15-.05*Math.abs(t-.4),big?.42:.3,4).rotateX(-.5).translate((i%2?1:-1)*.1,.98-.14*Math.abs(t-.4),.36-t*.85),i%2?0xb5adb9:0x9d95a2,-1)}
  for(const s of [-1,1]){for(let i=0;i<legs;i++){const z=(i/(legs-1)-.5)*.85,hip=new V(s*.36,.6,z),knee=new V(s*(.72+.05*i),big?.8:.92,z*1.35),foot=new V(s*(big?.72:1.02),0,z*1.6),ph=1+i*Math.PI+(s>0?Math.PI:0);add(joint(hip,knee,thick),0x736c7a,ph);add(joint(knee,foot,thick*.85),0x5c5663,ph)}add(new T.ConeGeometry(.055,.3,5).rotateX(1.9).translate(s*.12,.46,.84),0xc9bfa8,-1)}
  const g=new T.BufferGeometry();for(const [k,L,n] of [['position',P,3],['normal',N,3],['color',C,3],['leg',G_,2]])g.setAttribute(k,new T.Float32BufferAttribute(L,n));
  const e=[];for(const [x,y,z,r] of [[.13,.7,.82,.05],[-.13,.7,.82,.05],[.22,.8,.68,.032],[-.22,.8,.68,.032]])e.push([ico(r,1),0xffffff,x,y,z]);return [g,fuse(e)]},m=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,flatShading:true}),eye=new T.MeshBasicMaterial({color:0xff7a22});
 m.onBeforeCompile=sh=>{sh.vertexShader='attribute vec2 leg;attribute float walk;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nif(leg.y>0.){float w=walk+leg.x,k=1.-smoothstep(.0,.9,position.y);transformed.z+=k*.17*cos(w);transformed.y+=(.35+.65*k)*.15*max(0.,-sin(w));}else transformed.y+=.03*sin(walk*2.);')};
 mobKit=[make(3,.085,5,false),make(2,.17,7,true)].map(([g,e])=>{g.setAttribute('walk',new T.InstancedBufferAttribute(new Float32Array(48),1));return [[g,m],[e,eye]].map(([q,mat_],i)=>{const o=new T.InstancedMesh(q,mat_,48);o.frustumCulled=false;o.castShadow=!i;if(!i)o.setColorAt(0,new T.Color(1,1,1));o.count=0;o.visible=false;sc.add(o);return o})});
 mobKit.arc=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(8*12*6),3)),new T.LineBasicMaterial({color:0x9fe6ff,transparent:true,blending:T.AdditiveBlending}));mobKit.arc.frustumCulled=false;sc.add(mobKit.arc);return mobKit
}
const dustAt=(x,y,z,n,s=1)=>{for(let i=0;i<n;i++)puff(new V(x+rnd(-.5,.5)*s,y+rnd(.1,.6)*s,z+rnd(-.5,.5)*s),new V(rnd(-1,1),rnd(.6,1.8),rnd(-1,1)),.5*s,1.4*s,rnd(.6,1.1),0x7d6f5c,false,.5)};
const onFoot=()=>!fly&&!air&&!wreckCam&&!mapOpen,darkNow=()=>(updateSky.up??1)<-.1;
function addMob(kind,x,z,quiet){const b=MOBS[kind],m={id:++mobNo,kind,x,z,y:H(x,z),hp:b.hp*(1+Math.min(1,(S.nights||0)*.05)),yaw:Math.random()*6.28,walk:Math.random()*6,cool:1,think:0,up:0,red:0,stuck:0,g:globalAt(x,0,z)};mobs.push(m);if(!quiet)dustAt(x,m.y,z,5,b.size*1.4);return m}
function mobSpawn(){
 const nights=S.nights||1,cap=Math.min(1+nights,10);if(mobs.length>=cap)return;mobNew=Math.max(5,rnd(11,19)-nights*.7);
 for(let i=0;i<8;i++){const a=Math.random()*TAU,d=rnd(34,52),x=pos.x+Math.cos(a)*d,z=pos.z+Math.sin(a)*d;if(H(x,z)<seaAt(x,z)+.3)continue;
  if(objs.some(o=>{const q=Math.hypot(o.position.x-x,o.position.z-z);return q<4||q<14&&MOB_LIGHTS.includes(o.userData.id)||q<TOWER_REACH&&o.userData.id=='shock tower'&&powerAt(o)>.2}))continue;
  return addMob(nights>=3&&!mobs.some(m=>m.kind)&&Math.random()<Math.min(.5,.12+nights*.04)?1:0,x,z)}
}
// What was in a broken part falls into your bag. The part itself is lost.
function harmPart(o,n){
 const h=(harm.get(o)||0)+n,p=o.position;puff(new V(p.x,p.y+.8,p.z),new V(rnd(-1,1),1,rnd(-1,1)),.35,1,.6,0x9a8f80,false,.5);const far=cam.position.distanceTo(p);if(opts.sound&&far<60){const v=.2/(1+far*.12);burst(.09,v,900,200);tone(95,.14,'sine',v,45)}
 if(h<toughOf(o.userData.id)){harm.set(o,h);return}harm.delete(o);const name=NAME(o.userData.id);dustAt(p.x,p.y+.5,p.z,6,1.4);pullPart(o,o.userData.id);say(name+' was destroyed');save();bar()
}
function hurtMe(n){
 mobHp-=n;mobCalm=6;shakeK=Math.max(shakeK,.45);hudOuch.style.opacity=.9;if(opts.sound){tone(150,.2,'square',.05,70);burst(.12,.16,700,150)}if(mobHp>0)return;
 // Knocked out: you wake up at home, and nothing is lost for good but some loose materials.
 let hx=0,hz=0,best=1e9;for(const o of objs)if(o.userData.id=='1'){const d=Math.hypot(o.position.x-pos.x,o.position.z-pos.z);if(d<best){best=d;hx=o.position.x;hz=o.position.z}}
 let x=hx,z=hz;find:for(let d=best<1e9?2.5:0;d<60;d+=3)for(let a=0;a<8;a++){const X=hx+Math.cos(a*.785)*d,Z=hz+Math.sin(a*.785)*d;if(H(X,Z)>=seaAt(X,Z)&&!objs.some(o=>!RUNWAY.includes(o.userData.id)&&Math.hypot(o.position.x-X,o.position.z-Z)<2)){x=X;z=Z;break find}}
 if(!SB)for(const k of ['wood','stone','hematite','malachite'])S.inv[k]=Math.floor((S.inv[k]||0)*.9);closeSmelt();jet=false;pos.set(x,0,z);py=Math.max(surfaceY(x,z),seaAt(x,z))+1.7;vy=0;mobs=mobs.filter(m=>Math.hypot(m.x-x,m.z-z)>35);mobNew=25;mobHp=60;save();say('You were knocked out and woke up '+(best<1e9?'by your campfire':'where you started')+(SB?'':'. You lost some of the wood, stone and ore you carried'))
}
function hitMob(m,n,x,z){
 const b=MOBS[m.kind];m.hp-=n;m.red=1;if(x!=null&&!m.kind){const l=Math.hypot(m.x-x,m.z-z)||1,X=m.x+(m.x-x)/l*.5,Z=m.z+(m.z-z)/l*.5;if(H(X,Z)>seaAt(X,Z)){m.x=X;m.z=Z}}
 if(m.hp>0)return;mobs.splice(mobs.indexOf(m),1);dustAt(m.x,m.y+.3,m.z,8,b.size*1.3);if(opts.sound&&cam.position.distanceTo(new V(m.x,m.y,m.z))<60){burst(.3,.2,1500,180);thud(.2,80)}S.inv.stone+=m.kind?12:3;if(m.kind)S.inv.goldore+=2;S.felled=(S.felled||0)+1
}
// The tool works as a weapon too, and a better tool hits harder.
function toolHit(){
 if(!mobs.length)return false;const d=cam.getWorldDirection(new V());let best=null,near=9;for(const m of mobs){const b=MOBS[m.kind],p=new V(m.x,m.y+.6*b.size,m.z).sub(cam.position),t=p.dot(d);if(t<-.3||t>2.6+b.size||t>near)continue;if(p.addScaledVector(d,-t).length()<.75*b.size+.15){best=m;near=t}}
 if(!best)return false;swing=.3;play('stone');hitMob(best,has(7)?4:has(2)?3:has(0)?2:1.4,pos.x,pos.z);return true
}
function mobThink(m){
 const b=MOBS[m.kind],me=Math.hypot(pos.x-m.x,pos.z-m.z),hidden=caveN&&py<H(pos.x,pos.z)-3;m.think=rnd(.6,1.1);m.goal=me<32&&!hidden?'me':null;let s=m.goal?me:1e9;m.near=[];
 for(const o of objs){const q=Math.hypot(o.position.x-m.x,o.position.z-m.z);if(q>46||!harmable(o)||Math.abs(o.position.y-m.y)>4)continue;if(q<8)m.near.push(o);const id=o.userData.id,w=q+(padBlock(id)?14:SHIP.includes(id)?7:id=='shock tower'?-3:2);if(w<s){s=w;m.goal=o}}
}
function mobMove(m,dt){
 const b=MOBS[m.kind];m.up=Math.min(1,m.up+dt*.8);m.red=Math.max(0,m.red-dt*4);m.cool-=dt;if(m.up<1)return;if((m.think-=dt)<=0||m.goal&&m.goal!='me'&&!m.goal.parent)mobThink(m);
 const me=m.goal=='me',tx=me||!m.goal?pos.x:m.goal.position.x,tz=me||!m.goal?pos.z:m.goal.position.z,dx=tx-m.x,dz=tz-m.z,l=Math.hypot(dx,dz)||1,want=Math.atan2(dx,dz);m.yaw+=Math.atan2(Math.sin(want-m.yaw),Math.cos(want-m.yaw))*Math.min(1,dt*5);
 const ux=dx/l,uz=dz/l;let block=null,bd=1.15+b.reach*.45;for(const o of m.near||[]){if(!o.parent)continue;const ox=o.position.x-m.x,oz=o.position.z-m.z,q=Math.hypot(ox,oz);if(q<bd&&(ox*ux+oz*uz>q*.2||q<.5)){block=o;bd=q}}
 const touch=me&&l<b.reach+.7&&Math.abs(py-1.7-m.y)<2;
 if(touch||block){m.stuck=0;if(m.cool<=0){m.cool=1.15;m.walk+=1;touch?hurtMe(b.hurt):harmPart(block,b.hit)}return}
 let vx=ux,vz=uz;for(const q of mobs)if(q!=m){const ex=m.x-q.x,ez=m.z-q.z,e=Math.hypot(ex,ez);if(e<b.size*1.7&&e>.01){vx+=ex/e*.8;vz+=ez/e*.8}}
 const s=b.speed*dt*(me&&l>12?1.35:1),x=m.x+vx*s,z=m.z+vz*s;if(H(x,z)<seaAt(x,z)+.1||me&&l<b.reach+.5){m.stuck+=dt;return}m.stuck=0;m.x=x;m.z=z;m.walk+=s*(m.kind?2.6:5)
}
function towers(dt){
 for(const o of objs){const id=o.userData.id;if(id!='shock tower'&&id!='repair post')continue;const k=powerAt(o);if(k<.2)continue;
  if(id=='repair post'){for(const [q,h] of harm)if(q.position.distanceTo(o.position)<MEND_REACH)h-4*k*dt<=0?harm.delete(q):harm.set(q,h-4*k*dt);continue}
  if((o.userData.load=(o.userData.load||0)-dt*k)>0)continue;let best=null,d0=TOWER_REACH;for(const m of mobs){const d=Math.hypot(m.x-o.position.x,m.z-o.position.z);if(d<d0&&m.up>.5){d0=d;best=m}}if(!best)continue;
  o.userData.load=.8;const top=new V(0,2.75,0).applyQuaternion(o.quaternion).add(o.position);arcs.push({a:top,b:new V(best.x,best.y+.5*MOBS[best.kind].size,best.z),t:.16});if(arcs.length>8)arcs.shift();const far=cam.position.distanceTo(top);if(opts.sound&&far<70)burst(.12,.16/(1+far*.06),5200,1400,'highpass',.7);hitMob(best,3.5)}
}
function monsterStep(dt){
 dt=Math.min(dt,.1);const on=!!S.monsters&&!moon&&onFoot();hudOuch.style.opacity=Math.max(0,(+hudOuch.style.opacity||0)-dt*2.2);
 if(harm.size)for(const [o,h] of harm)if(!o.parent)harm.delete(o);else if(!darkNow())h-dt*.4<=0?harm.delete(o):harm.set(o,h-dt*.4);
 if(!S.monsters||moon||fly||air){mobs.length=0;nightOn=null;if(!S.monsters)mobHp=100}
 if(on){
  const dark=darkNow();if(dark!==nightOn){if(dark&&nightOn===false){S.nights=(S.nights||0)+1;mobNew=8;say(S.nights<2?'Night falls, and something moves under the ground. Stay near your base':'Night '+S.nights+'. They are coming')}else if(!dark&&nightOn){for(const m of mobs)dustAt(m.x,m.y,m.z,4);if(mobs.length)say('The sun is up, and the monsters went back into the ground');mobs.length=0}nightOn=dark}
  // The ground under us can be laid out anew, so everybody is put back where they were.
  if(mobQ&&!mobQ.equals(frame))for(const m of mobs){const p=localAt(m.g);m.x=p.x;m.z=p.z}(mobQ||=new T.Quaternion()).copy(frame);
  if(dark&&(mobNew-=dt)<=0){mobNew=3;mobSpawn()}
  for(const m of [...mobs]){mobMove(m,dt);m.y=H(m.x,m.z);m.g=globalAt(m.x,0,m.z)}mobs=mobs.filter(m=>m.stuck<14&&Math.hypot(m.x-pos.x,m.z-pos.z)<95);
  if((mobCalm-=dt)<0)mobHp=Math.min(100,mobHp+dt*4);
  if(mobs.length&&(mobAt-=dt)<0){mobAt=rnd(2.5,6);const m=mobs[Math.random()*mobs.length|0],d=Math.hypot(m.x-pos.x,m.z-pos.z),v=.09/(1+d*.07);if(opts.sound&&d<45){tone(rnd(62,90)*(m.kind?.6:1),.55,'sawtooth',v,rnd(38,50));burst(.4,v,420,160,'bandpass',2)}}
 }
 if(objs.some(o=>o.userData.id=='shock tower'||o.userData.id=='repair post'))towers(dt);
 drawMobs(dt)
}
const mobM=new T.Matrix4(),mobR=new T.Quaternion(),mobC=new T.Color(),Y_=new V(0,1,0);
function drawMobs(dt){
 const all=typeof friendMobs=='function'?[...mobs,...friendMobs(dt)]:mobs;if(!all.length&&!arcs.length&&!mobKit)return;const K=mobTools(),n=[0,0];
 for(const m of all){const [o,e]=K[m.kind],i=n[m.kind];if(i>=48)continue;n[m.kind]++;const b=MOBS[m.kind],s=b.size*(1+.12*Math.max(0,m.cool-.85)/.3);mobM.compose(new V(m.x,m.y-(1-m.up)*1.25*b.size,m.z),mobR.setFromAxisAngle(Y_,m.yaw),new V(s,s,s));o.setMatrixAt(i,mobM);e.setMatrixAt(i,mobM);o.setColorAt(i,mobC.setRGB(1+m.red*2,1-m.red*.6,1-m.red*.6));o.geometry.attributes.walk.array[i]=m.walk}
 K.forEach(([o,e],k)=>{o.count=e.count=n[k];o.visible=e.visible=n[k]>0;if(n[k]){o.instanceMatrix.needsUpdate=e.instanceMatrix.needsUpdate=o.instanceColor.needsUpdate=o.geometry.attributes.walk.needsUpdate=true}});
 const P=K.arc.geometry.attributes.position;let j=0;for(let i=arcs.length-1;i>=0;i--){const a=arcs[i];if((a.t-=dt)<0){arcs.splice(i,1);continue}let p=a.a.clone();for(let k=1;k<=12;k++){const q=a.a.clone().lerp(a.b,k/12);if(k<12)q.add(new V(rnd(-.35,.35),rnd(-.35,.35),rnd(-.35,.35)));P.setXYZ(j++,p.x,p.y,p.z);P.setXYZ(j++,q.x,q.y,q.z);p=q}}
 K.arc.visible=j>0;K.arc.geometry.setDrawRange(0,j);if(j)P.needsUpdate=true
}
const harmText=o=>harm.has(o)?' · '+Math.max(1,Math.round(100-harm.get(o)/toughOf(o.userData.id)*100))+'% intact':'';
// Friends see each other's monsters. Everyone's own monsters only go for that player and their things.
const mobPack=()=>mobs.slice(0,12).flatMap(m=>[m.id,m.kind,...globalAt(m.x,m.y-(1-m.up)*1.25*MOBS[m.kind].size,m.z).toArray().map(v=>+v.toFixed(1))]);
function friendMobs(dt){
 const all=[];if(!Net_on()||fly)return all;
 for(const p of Net.players.values()){
  const end=p.snaps?.[p.snaps.length-1],M=end&&end.b==here&&end.m||[],K=p.mobs||=new Map(),seen=new Set();
  for(let i=0;i+4<M.length;i+=5){const q=localAt(new V(M[i+2],M[i+3],M[i+4]));if(Math.hypot(q.x-pos.x,q.z-pos.z)>250)continue;seen.add(M[i]);let m=K.get(M[i]);if(!m||Math.hypot(q.x-m.x,q.z-m.z)>12)K.set(M[i],m={x:q.x,y:q.y,z:q.z,yaw:0,walk:0,up:1,red:0,cool:0});m.kind=M[i+1];
   const dx=q.x-m.x,dz=q.z-m.z,l=Math.hypot(dx,dz),k=1-Math.exp(-dt*9);if(l>.12){const w=Math.atan2(dx,dz);m.yaw+=Math.atan2(Math.sin(w-m.yaw),Math.cos(w-m.yaw))*Math.min(1,dt*6)}m.x+=dx*k;m.z+=dz*k;m.y+=(q.y-m.y)*k;m.walk+=l*k*(m.kind?2.6:5);all.push(m)}
  for(const id of K.keys())if(!seen.has(id))K.delete(id)
 }return all
}
// ---- Playing together. Everyone owns their own ships and base. Friends see live copies of them, called ghosts here.
const ghosts=new Map(),mateBases=new Map(),outbox=[],mateSolids=[],PHASES=['Pad','Landed','Flight'],VID=/^[\w.-]{1,40}$/,RIDE=/^\d{1,2}\/[\w.-]{1,40}$/;
const ghostById=key=>{const g=ghosts.get(key);return g&&g.live?g:null},okNum=(n,max)=>Number.isFinite(n)&&Math.abs(n)<=max,round=(a,n)=>a.map(x=>+x.toFixed(n));
const partOk=id=>typeof id=='string'&&(Object.hasOwn(PARTS,id)&&!CARRIED.includes(id)||MACH.some(i=>String(i)===id)||id=='astronaut');
// An old, taller decoupler goes under its plain name with a mark on its colour, so friends with an older version see it too.
const packPart=(id,p,q,c,tilt)=>[plainId(String(id)),...round(p,3),...round(q,4),TALL.includes(id)?'tall'+(c||''):c||0,tilt?+tilt.toFixed(3):0];
function readPart(a){
 if(!Array.isArray(a)||a.length!=10||!partOk(a[0])||!a.slice(1,4).every(n=>okNum(n,2e5))||!a.slice(4,8).every(n=>okNum(n,1.01))||Math.hypot(...a.slice(4,8))<.5||!okNum(a[9],90))return null;
 const old=typeof a[8]=='string'&&a[8].startsWith('tall')&&TALL.includes('tall '+a[0]);if(old)a[8]=a[8].slice(4);
 return {id:old?'tall '+a[0]:a[0],p:vec(a.slice(1,4)),q:new T.Quaternion(...a.slice(4,8)).normalize(),c:/^#[0-9a-f]{6}$/i.test(a[8])?a[8]:null,tilt:a[9]}
}
function buildPart(d){const g=make(d.id);tiltPart(g,d.tilt);if(SHIP.includes(d.id))tintShip(g,d.c);g.userData.color=d.c;g.position.copy(d.p);g.quaternion.copy(d.q);g.traverse(o=>{if(o.isLight)o.visible=false});return g}
const freeModel=o=>o.traverse(c=>{if(c.geometry&&!c.geometry.shared)c.geometry.dispose()});

// ---- Teams: both sides have to agree. Remembered in this world's save.
S.uid||=[...crypto.getRandomValues(new Uint8Array(12))].map(n=>n.toString(36)).join('');if(!Array.isArray(S.team))S.team=[];
const isMate=pid=>{const p=Net.players.get(pid);return !!p&&!!p.uid&&!!p.says&&S.team.some(t=>t.uid===p.uid)};
function setMate(p,on){
 S.team=S.team.filter(t=>t.uid!==p.uid);if(on)S.team.push({uid:p.uid,name:p.name});p.asked=p.invited=false;if(!on)p.says=false;
 Net.x('team',{on:on?1:0},p.id);save();mpRoster()
}
function askTeam(p){if(!p.uid)return;if(p.asked){setMate(p,true);return}p.invited=true;Net.x('ask',{},p.id);mpLine('You asked '+p.name+' to team up')}
function teamed(p){mpLine(p.name+' and you are now a team');beep(760,.2)}

// ---- Sending my ships and base.
const myShared=()=>vehicles.filter(f=>!f.ride).sort((a,b)=>(b===fly)-(a===fly)||!!b.dock-!!a.dock||(a.kind=='debris')-(b.kind=='debris')).slice(0,14);
function queue(k,d,to,tag){if(tag){const i=outbox.findIndex(m=>m.tag===tag&&m.to===to);if(i>=0)outbox.splice(i,1)}outbox.push({k,d,to,tag})}
function sendCraft(f,to){
 const L=f.set.slice(0,600).map(o=>packPart(o.userData.id,o.position.toArray(),o.quaternion.toArray(),o.userData.color,o.userData.tilt)),of=Math.ceil(L.length/100);
 for(let i=0;i<of;i++)queue('c',{v:f.id,n:f.name,w:f.kind,pl:f.plane?1:0,un:f.unguided?1:0,i,of,s:L.slice(i*100,i*100+100),...(hasPlan(f.set)?{g:f.set.slice(i*100,i*100+100).map(o=>o.userData.st||0)}:{})},to,'c'+f.id+'#'+i)
}
let baseSent=new Map(),airSent=null,shareT=0,fullT=0,baseT=0,outT=0;
function baseBuckets(){
 const L=[],busy=new Set(air?air.set:[]);
 for(const o of objs){if(busy.has(o))continue;const e=o.userData.e;L.push([here,packPart(e[0],globalAt(o.position.x,o.position.y,o.position.z).toArray(),frame.clone().multiply(o.quaternion).toArray(),e[7],e[10])])}
 for(const e of S.placed)if((e[5]||0)!=here&&e[8])L.push([e[5]||0,packPart(e[0],e[8],e[9],e[7],e[10])]);
 if(L.length>2500)L.length=2500;let n=1;while(n*60<L.length)n*=2;const out=Array.from({length:n},()=>[]);
 for(const p of L){const k=Math.imul(Math.round(p[1][1]),73856093)^Math.imul(Math.round(p[1][2]),19349663)^Math.imul(Math.round(p[1][3]),83492791);out[(k>>>4)%n].push(p)}
 return out
}
function sendBase(to){
 const B=baseBuckets(),had=baseSent.size;
 B.forEach((b,i)=>{const text=JSON.stringify(b);if(to==null&&baseSent.get(i)===text)return;if(to==null)baseSent.set(i,text);const of=Math.max(1,Math.ceil(b.length/100));for(let j=0;j<of;j++)queue('b',{i,j,s:b.slice(j*100,j*100+100)},to,'b'+i+'#'+j)});
 if(to==null)for(let i=B.length;i<had;i++){baseSent.delete(i);queue('b',{i,j:0,s:[]},undefined,'b'+i+'#0')}
}
function sendAir(to){
 // The boat or propeller plane I am driving, measured from its seat.
 const key=air?air.set:null;if(to==null&&key===airSent)return;if(to==null)airSent=key;if(!air){if(to==null)queue('a',{s:[]});return}
 const a=air,back=new T.Quaternion().setFromAxisAngle(new V(0,1,0),-(a.boat?a.heading:headingOf(a.anchor))),o0=a.anchor.position;
 const L=a.offs?a.offs.map(o=>[o.p,o.off,o.q]):a.set.map(p=>[p,p.position.clone().sub(o0).applyQuaternion(back),back.clone().multiply(p.quaternion)]);
 queue('a',{s:L.slice(0,120).map(([p,off,q])=>packPart(p.userData.id,off.toArray(),q.toArray(),p.userData.e[7],p.userData.tilt))},to)
}
let stationSent='';function sendStation(to){Net.x('st',{L:(S.station||[]).slice(0,40)},to)}
function pickStation(){friendStation=[...Net.players.values()].map(p=>p.station).find(L=>L?.length)||null}
function sendAll(to){Net.x('hi',{uid:S.uid},to);for(const f of myShared())sendCraft(f,to);sendStation(to);sendBase(to);shareLines(to);sendAir(to)}
function craftState(f){
 const b=grounded(f)?bodyState(f.body,f.t):nearBody(f);
 return [f.id,bodyNo(b.name),PHASES.indexOf(f.phase),...round(f.p.clone().sub(b.p).toArray(),3),...round(f.v.clone().sub(b.v).toArray(),4),...round(f.q.toArray(),4),+(f.engineThrottle||0).toFixed(2),f.chute=='open'?+(f.chuteK||0).toFixed(2):-1,+(f.fuel||0).toFixed(1),+(f.power||0).toFixed(1),isCrewed(f)?1:0]
}
// How fast a ship is turning and what pushes it besides gravity, seen from its last few pictures. Friends carry on from these until the next message.
function moving(f){
 const m=f.seen0;if(!m||m.set!==f.set||f.t<m.t||f.t-m.t>.6){f.seen0={t:f.t,q:f.q.clone(),v:f.v.clone(),set:f.set,w:0};return}
 const dt=f.t-m.t;if(dt<.03)return;const d=f.q.clone().multiply(m.q.invert());if(d.w<0)d.set(-d.x,-d.y,-d.z,-d.w);const s=Math.hypot(d.x,d.y,d.z),k=s>1e-6?2*Math.atan2(s,d.w)/s/dt:0,a=f.v.clone().sub(m.v).divideScalar(dt).sub(gravityAt(f.p,f.t));
 m.w=[d.x*k,d.y*k,d.z*k,...(a.length()<.02||a.length()>150?[0,0,0]:a.toArray())].map(n=>+n.toFixed(3));if(m.w.every(n=>!n))m.w=0;m.t=f.t;m.q=f.q.clone();m.v=f.v.clone()
}
function mpShare(dt){
 const st=JSON.stringify(S.station||[]);if(st!==stationSent){stationSent=st;sendStation()}
 if(Net.lost)return;const L=myShared(),low=f=>f.phase=='Flight'&&f.p.distanceTo(nearBody(f).p)-nearBody(f).r<900;
 for(const f of L){const s=f.set.length+f.kind+f.name+(hasPlan(f.set)?f.set.map(o=>o.userData.st||0).join(''):'');if(f.sentSet!==f.set||f.sentSig!==s){f.sentSet=f.set;f.sentSig=s;sendCraft(f)}}
 for(const f of L)if(f===fly||f.dock||low(f))moving(f);
 if((shareT+=dt)>1/15){
  const full=(fullT+=shareT)>.95;shareT=0;if(full)fullT=0;const send=full?L:L.filter(f=>f===fly||f.dock||f.floating||low(f));
  if(full||send.length){const m={T:+spaceClock.toFixed(4),a:fly&&!fly.ride?fly.id:'',r:fly&&fly.ride?fly.ride:'',s:send.map(craftState),w:send.map(f=>f.phase=='Flight'&&f.seen0&&spaceClock-f.seen0.t<.3&&f.seen0.w||0)};if(full)m.l=L.map(f=>f.id);Net.x('m',m)}
 }
 if((baseT+=dt)>1.5){baseT=0;sendBase();shareLines();sendAir()}
 if((outT+=dt)>.08&&outbox.length){outT=0;const m=outbox.shift();if(m.to==null||Net.players.has(m.to))Net.x(m.k,m.d,m.to)}
}

// ---- Receiving friends' ships.
function dropGhost(key){const g=ghosts.get(key);if(!g)return;spaceRoot.remove(g.model);freeModel(g.model);if(g.canopy)spaceRoot.remove(g.canopy);ghosts.delete(key)}
function gotCraft(p,m){
 if(!VID.test(m.v)||!['probe','crew','eva','debris'].includes(m.w)||!Number.isInteger(m.i)||!Number.isInteger(m.of)||m.of<1||m.of>6||m.i<0||m.i>=m.of||!Array.isArray(m.s)||m.s.length>100)return;
 const parts=m.s.map(readPart);if(parts.some(x=>!x))return;if(Array.isArray(m.g))parts.forEach((d,i)=>{if(Number.isInteger(m.g[i])&&m.g[i]>0&&m.g[i]<21)d.st=m.g[i]});p.pieces||=new Map();let got=p.pieces.get(m.v);if(m.i==0||!got){if(p.pieces.size>30)p.pieces.clear();p.pieces.set(m.v,got=[])}
 got[m.i]=parts;if(got.filter(Boolean).length<m.of)return;p.pieces.delete(m.v);const all=got.flat(),key=p.id+'/'+m.v,old=ghosts.get(key);if(!all.length)return;
 if(!old&&[...ghosts.values()].filter(g=>g.pid==p.id).length>=16)return;
 const keep=old&&old.live?{live:true,sp:old.sp,p:old.p,v:old.v,q:old.q,tq:old.tq,err:old.err,t:old.t,rel:old.rel,body:old.body,phase:old.phase,crewed:old.crewed,fuel:old.fuel,power:old.power,seen:old.seen}:{};dropGhost(key);
 const g={key,id:key,pid:p.id,vid:m.v,short:cleanCraft(m.n)||'Craft',kind:m.w,plane:!!m.pl,unguided:!!m.un,phase:'Landed',body:'Earth',sp:new V(),p:new V(),v:new V(),q:new T.Quaternion(),tq:new T.Quaternion(),err:new V(),t:spaceClock,seen:spaceClock,fuel:0,power:0,camIndex:0,set:[],model:new T.Group(),...keep};
 g.name=m.w=='eva'?p.name:p.name+' · '+g.short;for(const d of all){const o=buildPart(d);if(d.st)o.userData.st=d.st;g.model.add(o);g.set.push(o)}
 const power=g.power;restat(g);g.power=power;g.model.visible=!!g.live;spaceRoot.add(g.model);ghosts.set(key,g)
}
const turnBy=(q,w,d)=>{const s=w.length();return s>1e-4&&Math.abs(d)<1?q.premultiply(new T.Quaternion().setFromAxisAngle(w.clone().divideScalar(s),s*d)).normalize():q};
// Moves a ghost along its orbit to a moment on the shared clock. The clock is what makes two ships agree on where they are.
function advanceGhost(g,t){
 if(g.phase!='Flight'){const b=bodyState(g.body,t);g.sp.copy(b.p).add(g.rel);g.v.copy(b.v);g.t=t;return}
 const d=t-g.t;if(Math.abs(d)>20){g.t=t;return}const n=Math.ceil(Math.abs(d)/.1);
 if(g.turn)turnBy(g.tq,g.turn,d);
 for(let i=0;i<n;i++){const step=d/n;g.v.addScaledVector(gravityAt(g.sp,g.t),step);if(g.push&&g.t-g.heard<.5)g.v.addScaledVector(g.push,step);g.sp.addScaledVector(g.v,step);g.t+=step}
}
function gotMotion(p,m){
 if(!Number.isFinite(m.T)||!Array.isArray(m.s)||m.s.length>14)return;
 p.active=typeof m.a=='string'&&VID.test(m.a)?m.a:'';const ride=typeof m.r=='string'&&RIDE.test(m.r)?m.r:'';
 if(ride!==(p.ride||'')){const mine=k=>k&&k.startsWith(Net.id+'/');if(mine(ride)&&isMate(p.id)){mpLine(p.name+' got into your ship');notify(p.name+' is aboard')}else if(mine(p.ride))mpLine(p.name+' left your ship');p.ride=ride}
 // Messages in the quick lane can arrive in the wrong order. Only the newest one moves the ships.
 const late=Number.isFinite(p.lastT)&&m.T<p.lastT&&m.T>p.lastT-3;if(!late)p.lastT=m.T;
 if(!late)for(const [i,s] of m.s.entries()){
  if(!Array.isArray(s)||s.length!=18||!VID.test(s[0])||!PHASES[s[2]]||!s.slice(3,6).every(n=>okNum(n,1e8))||!s.slice(6,9).every(n=>okNum(n,1e5))||!s.slice(9,13).every(n=>okNum(n,1.01))||Math.hypot(...s.slice(9,13))<.5||!s.slice(13).every(n=>okNum(n,1e5)))continue;
  const g=ghosts.get(p.id+'/'+s[0]);if(!g)continue;const first=!g.live,b=bodyState(bodyNo.of(s[1]),m.T),seen=g.p.clone();
  g.live=true;g.body=b.name;g.phase=PHASES[s[2]];g.rel=vec(s.slice(3,6));g.sp.copy(b.p).add(g.rel);g.v.copy(b.v).add(vec(s.slice(6,9)));g.t=g.heard=m.T;g.tq.set(...s.slice(9,13)).normalize();
  const w=Array.isArray(m.w)?m.w[i]:0,ok=Array.isArray(w)&&w.length==6&&w.every(n=>okNum(n,200));g.turn=ok?vec(w).clampLength(0,8):null;g.push=ok?vec(w.slice(3)):null;
  g.engineThrottle=Math.max(0,Math.min(1,s[13]));g.chute=s[14]>=0?'open':null;g.chuteK=Math.max(0,Math.min(1,s[14]));g.fuel=Math.max(0,Math.min(g.tank,s[15]));g.power=Math.max(0,Math.min(g.capacity,s[16]));g.crewed=!!s[17];
  advanceGhost(g,spaceClock);if(first){g.err.set(0,0,0);g.q.copy(g.tq)}else{g.err.copy(seen).sub(g.sp);if(g.err.length()>30)g.err.set(0,0,0)}g.p.copy(g.sp).add(g.err)
 }
 if(Array.isArray(m.l)&&m.l.length<=14)for(const g of [...ghosts.values()])if(g.pid==p.id&&!m.l.includes(g.vid))dropGhost(g.key)
}
const leading=g=>vehicles.find(f=>f.dock&&f.dock.lead&&f.dock.key===g.key);
function ghostAt(g,t){
 const dt=Math.max(0,Math.min(.5,t-g.seen));g.seen=t;const f=leading(g);
 if(f){dockEase(f.dock,dt);poseDocked(g,f,f.dock);g.sp.copy(g.p);g.err.set(0,0,0);g.t=t;return g}
 advanceGhost(g,t);g.err.multiplyScalar(Math.exp(-dt*7));g.p.copy(g.sp).add(g.err);if(g.turn&&g.phase=='Flight'&&t-g.heard<1)turnBy(g.q,g.turn,dt);g.q.slerp(g.tq,1-Math.exp(-dt*12));return g
}
function gotBase(p,m){
 if(!Number.isInteger(m.i)||m.i<0||m.i>127||!Number.isInteger(m.j)||m.j<0||m.j>25||!Array.isArray(m.s)||m.s.length>100)return;
 let B=mateBases.get(p.id);if(!B)mateBases.set(p.id,B=new Map());
 if(m.j==0)for(const [k,c] of [...B])if(c.i==m.i){c.parts.forEach(o=>{o.parent.remove(o);freeModel(o)});B.delete(k)}
 let total=0;for(const c of B.values())total+=c.parts.length;if(total+m.s.length>3000)return;
 const c={i:m.i,parts:[]};for(const e of m.s){if(!Array.isArray(e))continue;const d=readPart(e[1]);if(!d||d.id=='astronaut')continue;const o=buildPart(d);const w=Number.isInteger(e[0])&&WORLDS[e[0]]?e[0]:0;o.userData.world=w;o.userData.glob=d.p;mateGround[w].add(o);c.parts.push(o)}
 B.set(m.i+'#'+m.j,c);solidSig='';baseLook=0;readMateDecks()
}
const mateGround=WORLDS.map(()=>new T.Group());spaceRoot.add(...mateGround);let solidSig='',baseLook=0;
function eachMatePart(fn){for(const [pid,B] of mateBases)for(const c of B.values())for(const o of c.parts)fn(o,pid)}
function dropBase(pid){const B=mateBases.get(pid);if(!B)return;for(const c of B.values())c.parts.forEach(o=>{o.parent.remove(o);freeModel(o)});mateBases.delete(pid);solidSig='';readMateDecks()}
function readMateDecks(){
 const L=[],O=[];eachMatePart(o=>{if(RUNWAY.includes(o.userData.id))O.push(o)&&L.push(deckOf(o.userData.id,o.userData.world,o.userData.glob.clone(),o.quaternion.clone(),o.userData.tilt,false))});
 mateDeckObjs=O;const sig=L=>L.map(d=>d.p.toArray().map(n=>n.toFixed(1)).join()+d.slope.toFixed(3)).sort().join('|');if(sig(L)==sig(mateDecks))return;mateDecks=L;decks=null;loadDug();clearDecks(L);if(!fly)syncTrees();updateGrass(true)
}
// Friends' walls and floors are solid too, although only their owner can change them.
function updateMateBases(dt){
 WORLDS.forEach((w,i)=>{if(i)mateGround[i].position.copy(bodyState(w.name,spaceClock).p)});
 if((baseLook-=dt)<=0){baseLook=.4;const eye=toInertial(cam.position),near=mateGround.map(g=>eye.clone().sub(g.position));eachMatePart(o=>o.visible=near[o.userData.world].distanceTo(o.userData.glob)<[250,600,1300][G.view])}
 if(fly)return;const sig=globeKey()+frame.toArray().join();if(sig===solidSig)return;solidSig=sig;mateSolids.length=0;spaceRoot.updateMatrixWorld(true);
 eachMatePart(o=>{if(o.userData.world!==here||localAt(o.userData.glob).length()>190)return;const id=o.userData.id;if(id=='access ladder'){mateSolids.push({userData:{id,box:null},position:localAt(o.userData.glob)});return}if(['1','10','hatch',...RUNWAY].includes(id)&&!tankSpec[id])return;
  const src=id=='wall'||id=='block'?o:o.children[0];if(src)mateSolids.push({userData:{id,box:new T.Box3().setFromObject(src)}})})
}
const solidObjs=()=>Net.on&&mateSolids.length?objs.concat(mateSolids):objs;
const mateDepot=set=>{let hit=false;eachMatePart((o,pid)=>{if(hit||o.userData.world!==here||!['8','10'].includes(o.userData.id)||!isMate(pid))return;const l=localAt(o.userData.glob);hit=set.some(p=>p.position.distanceTo(l)<DEPOT_RANGE)});return hit};
function mpGhosts(dt){
 for(const g of ghosts.values()){
  if(!g.live)continue;ghostAt(g,spaceClock);placeModel(g);g.model.visible=toScene(g.p).distanceTo(cam.position)<30000;const b=bodyState(g.body,spaceClock);g.agl=g.phase=='Flight'?g.p.distanceTo(b.p)-b.r:0;
  poseVehicle(g);updateCanopy(g);for(const o of g.set){o.visible=true;const fl=o.userData.flame;if(fl){setPlume(fl,g.engineThrottle>.03&&g.fuel>0&&!o.userData.idle&&!(o.userData.id=='jet engine'&&airDensity(b,Math.max(0,g.agl))<.03)?g.engineThrottle:0,airDensity(b,Math.max(0,g.agl)))}}
 }
 if(fly&&fly.ride){fly.model.visible=false;const g=ghostById(fly.ride);if(g&&viewOf(fly).fixed)for(const o of rideSeat(g).hide)o.visible=false}
 updateMateBases(dt);linkTick()
}

// ---- Docking. One ship leads and flies both. The other is held in place against its collar.
function portsOf(f){
 const L=[];for(const o of f.set){if(o.userData.id!='docking collar')continue;const t=turnQ(o.userData.tilt),pivot=new V(0,.5,0);
  const at=y=>new V(0,y,0).sub(pivot).applyQuaternion(t).add(pivot).applyQuaternion(o.quaternion).add(o.position),a=new V(0,1,0).applyQuaternion(t).applyQuaternion(o.quaternion);let face=at(.3);
  const probe=at(1.3);if(f.set.some(k=>k!==o&&shipBox(k).containsPoint(probe))){a.negate();face=at(0)}L.push({face,a})}
 return L
}
const worldPort=(f,k)=>{const q=f.q.clone().multiply(shipToFlight);return {p:k.face.clone().applyQuaternion(q).add(f.p),a:k.a.clone().applyQuaternion(q)}};
const relTo=(lead,f)=>{const i=lead.q.clone().invert();return {rp:f.p.clone().sub(lead.p).applyQuaternion(i),rq:i.multiply(f.q)}};
function dockEase(d,dt){d.k=Math.min(1,d.k+dt/1.6)}
function poseDocked(f,lead,d){const k=smooth(0,1,d.k);f.q.copy(lead.q).multiply(d.rq0.clone().slerp(d.rq,k)).normalize();f.p.copy(d.rp0).lerp(d.rp,k).applyQuaternion(lead.q).add(lead.p);f.v.copy(lead.v)}
function startDock(f,g,lead,rel){const now=lead?relTo(f,g):relTo(g,f);f.dock={key:g.key,pid:g.pid,vid:g.vid,lead,rp:rel.rp,rq:rel.rq,rp0:now.rp,rq0:now.rq,k:0};f.auto=null;f.hold=null;f.throttle=f.engineThrottle=0;f.spin=[0,0,0];f.warp=0;setLoad(f,lead?fullMass(g):0)}
const fullMass=g=>{weigh(g);return g.mass}
function setLoad(f,n){f.extra=n;restat(f)}
function mpDock(){
 const f=fly;if(!f||['eva','debris'].includes(f.kind)||f.unguided)return false;if(f.dock){dockPanel();return true}
 const g=[...ghosts.values()].filter(g=>g.live&&g.phase=='Flight'&&!['eva','debris'].includes(g.kind)&&!g.unguided).map(g=>ghostAt(g,f.t)).sort((a,b)=>gapTo(f,a)-gapTo(f,b))[0];
 if(!g||gapTo(f,g)>150)return false;const who=Net.players.get(g.pid)?.name;
 if(f.phase!='Flight'){notify('Docking works in space');return true}
 if(!isMate(g.pid)){notify('Team up with '+who+' first (F2)');return true}
 const mine=portsOf(f),theirs=portsOf(g);if(!mine.length||!theirs.length){notify((mine.length?who+'’s ship needs':'Your ship needs')+' a docking collar');return true}
 let best=null;for(const a of mine)for(const b of theirs){const A=worldPort(f,a),B=worldPort(g,b),d=A.p.distanceTo(B.p);if(!best||d<best.d)best={A,B,d}}
 const {A,B,d}=best,speed=f.v.distanceTo(g.v),to=B.p.clone().sub(A.p);
 if(d>6){notify('Bring the collars within 6 m · now '+d.toFixed(1)+' m');return true}
 if(speed>1.5){notify('Slow down first · '+speed.toFixed(1)+' m/s, the limit is 1.5');return true}
 if(d>1&&to.dot(B.a)>.3*d){notify('Come around to the front of their collar');return true}
 if(A.a.dot(B.a)>-.3){notify('Turn so the two collars face each other');return true}
 const turn=new T.Quaternion().setFromUnitVectors(A.a,B.a.clone().negate()),end={q:turn.clone().multiply(f.q),p:B.p.clone().sub(A.p.clone().sub(f.p).applyQuaternion(turn))},rel=relTo(g,end);
 startDock(f,g,false,rel);Net.x('dock',{v:f.id,w:g.vid,rp:round(rel.rp.toArray(),4),rq:round(rel.rq.toArray(),5)},g.pid);notify('Docking with '+g.name+'. '+who+' steers, press G for options');return true
}
function undock(f,tell,why){
 const d=f.dock;if(!d)return;const g=ghostById(d.key);f.dock=null;setLoad(f,0);if(tell)Net.x('undock',{v:f.id,w:d.vid},d.pid);
 /* The hulls still touch here, which must not count as a crash. */if(g&&f.phase=='Flight'){f.v.addScaledVector(f.p.clone().sub(g.p).normalize(),.35);f.young=f.t+5}const s=why||'Undocked';if(f===fly)notify(s);else mpLine(f.name+': '+s)
}
function swapLead(f,tell){
 const d=f.dock,g=d&&ghostById(d.key);if(!g)return;const i=d.rq.clone().invert();if(f===fly){f.auto=null;f.throttle=f.engineThrottle=0}
 d.rp=d.rp.clone().negate().applyQuaternion(i);d.rq=i;d.rp0=d.rp;d.rq0=d.rq;d.k=1;d.lead=!d.lead;f.spin=[0,0,0];setLoad(f,d.lead?fullMass(g):0);
 if(tell)Net.x('lead',{v:f.id,w:d.vid,to2:d.lead?0:1},d.pid);const s=d.lead?'You steer both ships now':Net.players.get(d.pid)?.name+' steers both ships now';if(f===fly)notify(s)
}
function dockPanel(){
 const f=fly,d=f.dock,g=ghostById(d.key);if(!g)return;const who=Net.players.get(d.pid)?.name,add=panel(null,'Docked with '+g.name);
 add((d.lead?'You steer':who+' steers')+' both ships');add(d.lead?'Let '+who+' steer':'Take the controls',()=>{closeSmelt();if(d.lead)swapLead(f,true);else{Net.x('steer',{v:f.id,w:d.vid},d.pid);notify('Asking for the controls')}});
 add('Move fuel or power (R)',()=>{closeSmelt();openTransfer()});add('Undock',()=>{closeSmelt();undock(f,true)});add('Close',closeSmelt)
}
let steerTold=0;
function dockStep(f,dt){
 f.t+=dt;f.throttle=f.engineThrottle=0;f.auto=null;f.warp=0;f.flux=0;f.steering=f.holding=false;f.power=Math.max(0,Math.min(f.capacity,f.power+dt*(f.solar*.8-.02)));dockPose(f,f.t,dt);
 if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft'].some(k=>keys[k])&&performance.now()-steerTold>4000){steerTold=performance.now();notify(Net.players.get(f.dock?.pid)?.name+' is steering. Press G to take the controls')}
}
function dockPose(f,t,dt){const g=ghostById(f.dock.key);if(!g)return;dockEase(f.dock,dt??Math.max(0,t-f.t));f.t=t;ghostAt(g,t);poseDocked(f,g,f.dock);const b=nearBody(f);f.agl=f.p.distanceTo(b.p)-b.r}
function linkTick(){
 for(const f of [...vehicles]){const d=f.dock;if(!d)continue;const g=ghostById(d.key);
  if(!g)undock(f,false,'The other ship is gone. Undocked');else if(!isMate(d.pid))undock(f,true,'You are no longer a team. Undocked');else if(f.phase!='Flight'||g.phase!='Flight')undock(f,true,'Undocked by the landing')}
}

// ---- Riding along in a friend's ship.
const ridersOf=key=>[...Net.players.values()].filter(p=>p.ride===key).length,freeSeats=g=>seatsIn(g.set)-(g.crewed?1:0)-ridersOf(g.key);
function boardMate(){
 const f=fly;if(!f||f.kind!='eva')return false;if(f.ride){leaveRide(f);return true}
 const own=boardable(f),g=[...ghosts.values()].filter(g=>g.live&&g.kind=='crew'&&isMate(g.pid)).map(g=>ghostAt(g,f.t)).sort((a,b)=>gapTo(f,a)-gapTo(f,b))[0];if(!g)return false;
 const gap=Math.max(0,f.p.distanceTo(g.p)-g.size),speed=f.v.distanceTo(g.v);if(gap>400||own&&own.gap<gap)return false;
 if(freeSeats(g)<1){notify(g.name+' has no free seat');return true}if(gap>4){notify('Get closer to '+g.name+' · '+kmText(gap));return true}if(speed>5){notify('Slow down first · '+speed.toFixed(1)+' m/s relative');return true}
 startRide(f,g);return true
}
// Passengers sit in the last seat and look the way the ship points, like the pilot.
function rideSeat(g){
 if(g.rideSeat)return g.rideSeat;const seat=g.set.filter(isSeat).pop(),at=seat.position,eye=at.clone().add(new V(0,g.plane?1.06:eyeOver(seat),0).applyQuaternion(g.plane?seat.quaternion:new T.Quaternion()));
 return g.rideSeat={eye,cabin:kin(seat.userData.id)=='space capsule'?seat:null,hide:g.plane?[]:g.set.filter(o=>o!==seat&&o.position.y>at.y+.4&&Math.hypot(o.position.x-at.x,o.position.z-at.z)<.8)}
}
function startRide(f,g){f.ride=g.key;restat(f);f.fuel=100;f.chute=null;f.warp=0;f.camIndex=0;rideStep(f,0);aimView(f);flightReadout(f);save();notify('You are a passenger in '+g.name+'. Press F to get out')}
function rideStep(f,dt){
 const g=ghostById(f.ride);if(!g||!isMate(g.pid)){f.ride=null;restat(f);f.model.visible=true;notify('The ship is gone. You are on your own');return false}
 f.t+=dt;ghostAt(g,f.t);f.p.copy(rideSeat(g).eye).applyQuaternion(g.q.clone().multiply(shipToFlight)).add(g.p);
 f.v.copy(g.v);f.q.copy(g.q);f.size=g.size;f.fuel=100;f.flux=0;const b=bodyState(g.body,f.t);f.agl=g.phase=='Flight'?g.p.distanceTo(b.p)-b.r:0;return true
}
function leaveRide(f){
 const g=ghostById(f.ride);f.ride=null;f.model.visible=true;if(!g){restat(f);return}
 if(g.phase!='Flight'){const b=bodyState(g.body,f.t);S.spaceTime=spaceClock=f.t;leaveFlight();f.p.copy(g.p);f.q.copy(g.q);f.plane=g.plane;f.size=g.size;standBeside(f,b);removeVehicle(f);save();say('You got out of '+g.name);return}
 const right=new V(1,0,0).applyQuaternion(g.q);f.p.copy(g.p).addScaledVector(right,Math.min(4,g.size*.5)+1.6);f.v.copy(g.v).addScaledVector(right,.7);restat(f);aimView(f);flightReadout(f);save();notify('You left '+g.name+'. Press F near a ship to climb in')
}
function mateAtPad(){
 if(air)return false;const b=bodyState(globeKey(),spaceClock),me=globalAt(pos.x,py-1,pos.z).add(b.p);
 const g=[...ghosts.values()].filter(g=>g.live&&g.kind=='crew'&&g.phase!='Flight'&&isMate(g.pid)&&g.p.distanceTo(me)-g.size<7).sort((a,b)=>a.p.distanceTo(me)-b.p.distanceTo(me))[0];if(!g)return false;
 const add=panel(null,g.name);if(freeSeats(g)<1)add('No free seat. A ship needs one pilot seat or cockpit for each person, and a space capsule has three');
 else add('Get in as a passenger',()=>{closeSmelt();jet=false;
  const e=unpackVehicle({id:Date.now()+'-'+Math.random(),name:'You',kind:'eva',p:g.p.toArray(),v:g.v.toArray(),q:g.q.toArray(),rel:null,body:null,t:spaceClock,parts:[{id:'astronaut',p:[0,0,0],q:[0,0,0,1],c:null,tilt:0}],phase:'Flight',startup:0,orbitTime:0,engineThrottle:0,throttle:0,spin:[0,0,0],target:'Earth',fuel:100,propellant:'suit',power:100,heat:0,ablator:0,chute:null,chuteK:0,origin:g.body,sas:true,camIndex:0,auto:null,warp:0,hold:null});
  fly=e;flightUI.style.display='block';startRide(e,g)});
 add('Check my own craft',()=>{closeSmelt();launchPanel(true)});add('Close',closeSmelt);return true
}

// ---- Sharing fuel, power and things.
const mateNear=(f,g)=>f.dock&&f.dock.key===g.key||gapTo(f,g)<=HOSE&&f.v.distanceTo(g.v)<3;
function mateTransfer(f){
 const g=f.dock?ghostById(f.dock.key):transferPartner(f)?null:[...ghosts.values()].filter(g=>g.live&&!['eva'].includes(g.kind)&&!g.unguided&&isMate(g.pid)).map(g=>ghostAt(g,f.t)).filter(g=>mateNear(f,g)).sort((a,b)=>gapTo(f,a)-gapTo(f,b))[0];if(!g)return false;
 const add=panel(null,'Transfer with '+g.name),name=propOf(f),again=()=>setTimeout(()=>{if(fly===f&&$('smelt').firstChild?.textContent=='Transfer with '+g.name&&smeltOpen())mateTransfer(f)},700);
 const give=(w,cap,n)=>{const q=Math.max(0,Math.min(n,f[w],g[cap]-g[w]));if(q<.05){notify(f[w]<.05?'You have none left':g.name+' is full');return}f[w]-=q;g[w]+=q;const p=Net.players.get(g.pid);p.owed||={};p.owed[w]=(p.owed[w]||0)+q;Net.x('give',{v:g.vid,w,q:+q.toFixed(3),pr:name||'',f:f.id},g.pid);save();mateTransfer(f);notify('Gave '+q.toFixed(1)+' '+(w=='fuel'?name:'power'))};
 const take=(w,cap,n)=>{const q=Math.max(0,Math.min(n,g[w],f[cap]-f[w]));if(q<.05){notify(g[w]<.05?g.name+' has none left':'You are full');return}Net.x('take',{v:g.vid,w,q:+q.toFixed(3),f:f.id},g.pid);again()};
 if(name&&name===propOf(g)){add(name[0].toUpperCase()+name.slice(1)+' · you '+f.fuel.toFixed(1)+'/'+f.tank+' · '+g.name+' '+g.fuel.toFixed(1)+'/'+g.tank);
  add('Give 10 '+name,()=>give('fuel','tank',10));add('Give as much as fits',()=>give('fuel','tank',1e9));add('Take 10 '+name,()=>take('fuel','tank',10));add('Take as much as fits',()=>take('fuel','tank',1e9))}
 else add(name&&propOf(g)?'These ships use different propellants':'Both ships need a tank to move fuel');
 if(f.capacity&&g.capacity){add('Power · you '+Math.round(f.power)+'/'+f.capacity+' · '+g.name+' '+Math.round(g.power)+'/'+g.capacity);add('Give 25 power',()=>give('power','capacity',25));add('Take 25 power',()=>take('power','capacity',25))}
 add('Close',closeSmelt);return true
}
const CAP={fuel:'tank',power:'capacity'};
function meetsMate(p){
 // Handing things over needs you side by side, docked, or in the same ship.
 const m=mates.get(p.id);if(p.ride&&p.ride.startsWith(Net.id+'/')||fly&&fly.ride&&fly.ride.startsWith(p.id+'/')||vehicles.some(f=>f.dock&&f.dock.pid==p.id))return true;
 if(!m||!m.at)return false;const me=fly?fly.p:globalAt(pos.x,py,pos.z).add(bodyState(globeKey(),spaceClock).p);return m.at.distanceTo(me)<20
}
function giftPanel(p){
 if(!Net.players.has(p.id)||!isMate(p.id))return openFriends();const add=panel(null,'Give to '+p.name);if(!meetsMate(p)){add('Go within 20 m of '+p.name+', dock, or share a ship');add('Back',openFriends);return}
 const send=(w,k,n)=>{n=Math.min(n,Math.floor(S[w][k]||0));if(n<1||!meetsMate(p))return giftPanel(p);S[w][k]-=n;Net.x('gift',{w,n:k,q:n},p.id);save();bar();giftPanel(p);mpLine('You gave '+p.name+' '+n+' '+(w=='inv'?LABEL(k):NAME(k)))};let any=0;
 if(!SB)for(const k in S.inv)if(k!='science'&&S.inv[k]>=1){any++;add('Give '+Math.min(25,Math.floor(S.inv[k]))+' '+LABEL(k)+' ('+Math.floor(S.inv[k])+')',()=>send('inv',k,25))}
 for(const k in S.items)if(S.items[k]>=1&&k!='tool'){any++;add('Give '+NAME(k)+' ('+S.items[k]+')',()=>send('items',k,1))}
 if(!any)add('Your bag is empty');add('Back',openFriends)
}
function openFriends(){
 if(mapOpen)toggleMap();const add=panel(null,'Friends'),L=[...Net.players.values()].filter(p=>p.uid||!Net.server||p.id);
 if(Net.lost)add('You are not connected');else if(!L.length)add('Nobody else is here yet. The code is '+Net.code);
 for(const p of L){
  if(isMate(p.id)){add('★ '+p.name+' · on your team');add('Give things to '+p.name,()=>giftPanel(p));add('Stop being a team with '+p.name,()=>{setMate(p,false);mpLine('You and '+p.name+' are no longer a team');openFriends()})}
  else if(p.asked){add(p.name+' wants to team up');add('Accept',()=>{askTeam(p);openFriends()});add('No thanks',()=>{p.asked=false;openFriends()})}
  else{add(p.name+(p.invited?' · waiting for an answer':''));if(!p.invited)add('Ask '+p.name+' to team up',()=>{askTeam(p);openFriends()})}
 }
 add('Teammates can dock (G), share fuel (R), ride in each other’s ships (F), refuel at each other’s launch pads, and give each other things.');add('Close',closeSmelt)
}

// ---- Everything that arrives. Anything malformed is ignored.
function gotX(id,m){
 const p=Net.players.get(id);if(!p)return;const mine=()=>VID.test(m.w)?vehicles.find(f=>f.id===m.w):null;
 if(m.k=='m')gotMotion(p,m);else if(m.k=='c')gotCraft(p,m);else if(m.k=='b')gotBase(p,m);else if(m.k=='l')gotLines(p,m);
 else if(m.k=='a'){if(!Array.isArray(m.s)||m.s.length>120)return;const L=m.s.map(readPart);if(L.some(x=>!x))return;p.air=L.length?L:null;const k=mates.get(id);if(k&&(k.kind==2||k.kind==3))k.kind=-1}
 else if(m.k=='hi'){if(typeof m.uid!='string'||!/^[a-z0-9]{8,40}$/.test(m.uid)||m.uid===S.uid)return;p.uid=m.uid;if(S.team.some(t=>t.uid===p.uid)){Net.x('team',{on:1},id);if(isMate(id))teamed(p)}}
 else if(m.k=='ask'){if(!p.uid||isMate(id))return;if(p.invited){setMate(p,true);return}if(!p.asked){p.asked=true;mpLine(p.name+' wants to team up. Press F2 to answer');beep(620,.2)}}
 else if(m.k=='team'){
  if(m.on){const was=isMate(id);p.says=true;if(p.invited&&p.uid)setMate(p,true);if(!was&&isMate(id))teamed(p)}else{const was=isMate(id);p.says=false;S.team=S.team.filter(t=>t.uid!==p.uid);save();if(was)mpLine(p.name+' left your team')}mpRoster()}
 else if(m.k=='burst')gotBurst(p,m);
 else if(m.k=='st'){if(Array.isArray(m.L)&&m.L.length<=40&&m.L.every(id=>['station core','hab module','solar array','cargo module','tracking module'].includes(id))){p.station=m.L;pickStation()}}
 else if(!isMate(id))return;
 else if(m.k=='hit')gotHit(id,m);
 else if(m.k=='dock'){
  const f=mine(),g=VID.test(m.v)?ghostById(id+'/'+m.v):null,ok=f&&g&&!f.dock&&f.phase=='Flight'&&!['eva','debris'].includes(f.kind)&&Array.isArray(m.rp)&&m.rp.length==3&&m.rp.every(n=>okNum(n,200))&&Array.isArray(m.rq)&&m.rq.length==4&&m.rq.every(n=>okNum(n,1.01))&&Math.hypot(...m.rq)>.5&&gapTo(f,ghostAt(g,spaceClock))<25;
  if(!ok){Net.x('undock',{v:String(m.w).slice(0,40),w:m.v,no:1},id);return}startDock(f,g,true,{rp:vec(m.rp),rq:new T.Quaternion(...m.rq).normalize()});mpLine(p.name+' docked with '+f.name);if(f===fly)notify(p.name+' docked with you. You steer both ships. Press G for options')}
 else if(m.k=='undock'){const f=mine();if(f&&f.dock&&f.dock.key===id+'/'+m.v)undock(f,false,m.no?'The docking did not work. Try again':'Undocked from '+p.name)}
 else if(m.k=='steer'){const f=mine();if(f&&f.dock&&f.dock.lead&&f.dock.key===id+'/'+m.v)swapLead(f,true)}
 else if(m.k=='lead'){const f=mine();if(f&&f.dock&&f.dock.key===id+'/'+m.v&&f.dock.lead!==!!m.to2)swapLead(f,false)}
 else if(m.k=='give'||m.k=='take'||m.k=='back'){
  const f=VID.test(m.v)?vehicles.find(f=>f.id===m.v):null,w=m.w,c=Object.hasOwn(CAP,w)?CAP[w]:null;if(!c||!Number.isFinite(m.q)||m.q<=0||m.q>5000)return;
  if(m.k=='back'){const q=Math.min(m.q,p.owed?.[w]||0);if(f&&q>0){p.owed[w]-=q;f[w]=Math.min(f[c],f[w]+q);save()}return}
  const g=VID.test(m.f)?ghostById(id+'/'+m.f):null,near=f&&g&&(ghostAt(g,spaceClock),f.dock&&f.dock.key===g.key||gapTo(f,g)<HOSE+6);
  if(m.k=='take'){if(!near||w=='fuel'&&propOf(f)!==propOf(g))return;const q=Math.min(m.q,f[w]);if(q<.05)return;f[w]-=q;p.owed||={};p.owed[w]=(p.owed[w]||0)+q;Net.x('give',{v:g.vid,w,q:+q.toFixed(3),pr:propOf(f)||'',f:f.id},id);save();mpLine(p.name+' took '+q.toFixed(1)+' '+(w=='fuel'?propOf(f):'power')+' from '+f.name);return}
  let took=0;if(near&&(w!='fuel'||propOf(f)===m.pr)){took=Math.min(m.q,f[c]-f[w]);f[w]+=took;if(w=='fuel')f.propellant=m.pr;save();if(took>.05)mpLine(took.toFixed(1)+' '+(w=='fuel'?m.pr:'power')+' moved from '+p.name+' to '+f.name)}
  if(m.q-took>.01&&VID.test(m.f))Net.x('back',{v:m.f,w,q:+(m.q-took).toFixed(3)},id)}
 else if(m.k=='gift'){
  if(!Number.isInteger(m.q)||m.q<1||m.q>1000||typeof m.n!='string')return;const res=m.w=='inv'&&Object.hasOwn(S.inv,m.n)&&m.n!='science',item=m.w=='items'&&(Object.hasOwn(PARTS,m.n)||MACH.some(i=>String(i)===m.n));if(!res&&!item)return;
  if(res)S.inv[m.n]+=m.q;else give(m.n,m.q);save();bar();mpLine(p.name+' gave you '+m.q+' '+(res?LABEL(m.n):NAME(m.n)));beep(880,.12)}
}
function dropFriend(pid){const gone=Net.players.get(pid);if(gone)gone.station=null;pickStation();for(const g of [...ghosts.values()])if(g.pid==pid)dropGhost(g.key);dropBase(pid)}
// Labels, map and targets for friends' ships.
hitLink.others=()=>Net.on&&!Net.lost?[...ghosts.values()].filter(g=>g.live&&!(fly&&fly.ride===g.key)).map(g=>ghostAt(g,spaceClock)):[];
hitLink.undock=f=>undock(f,true,'The docking broke apart');
hitLink.tell=(g,i,s,push)=>Net.x('hit',{v:g.vid,i,s:+s.toFixed(1),u:round(push.toArray(),2)},g.pid);
hitLink.burst=(p,v,n,f,z)=>{if(!Net.on||Net.lost)return;const b=bodyState(bodyNameAt(p,spaceClock),spaceClock);Net.x('burst',{b:bodyNo(b.name),T:+spaceClock.toFixed(3),p:round(p.clone().sub(b.p).toArray(),2),u:round(v.clone().sub(b.v).toArray(),2),n,f:+f.toFixed(1),z:+z.toFixed(1)})};
function gotBurst(p,m){
 const nums=(a,k)=>Array.isArray(a)&&a.length==3&&a.every(n=>okNum(n,k));if(!nums(m.p,2e5)||!nums(m.u,2e3)||!Number.isInteger(m.n)||m.n<0||m.n>24||!okNum(m.f,60)||!okNum(m.z,5)||!okNum(m.T,1e12)||Math.abs(spaceClock-m.T)>5)return;
 const now=performance.now();if(now-(p.burstAt||0)<1000){if((p.bursts=(p.bursts||0)+1)>12)return}else{p.burstAt=now;p.bursts=0}
 const b=bodyState(bodyNo.of(m.b),m.T),at=vec(m.p).add(b.p),v=vec(m.u).add(b.v),d=spaceClock-m.T;at.addScaledVector(v,d);blast(at,v,Math.max(.3,Math.abs(m.z)));shatterAt(at,v,m.n);spray(at,v,spaceClock,m.n,Math.abs(m.f))
}
function gotHit(id,m){
 const f=VID.test(m.v)?vehicles.find(f=>f.id===m.v):null;if(!f||f.kind=='eva'||f.young>f.t||!Number.isInteger(m.i)||m.i<0||m.i>=f.set.length||!okNum(m.s,2000)||m.s<2.5||!Array.isArray(m.u)||m.u.length!=3||!m.u.every(n=>okNum(n,2000)))return;
 // Only believed when one of their craft really is close.
 if(![...ghosts.values()].some(g=>g.pid==id&&g.live&&g.p.distanceTo(f.p)<f.size+g.size+30+m.s*.6))return;
 if(!grounded(f)||m.s>4)breakCraft(f,m.i,m.s,vec(m.u))
}
mapFriend=id=>{const g=ghostById(id);return g&&g.phase=='Flight'?ghostAt(g,spaceClock):null};
const friendCraft=()=>[...ghosts.values()].filter(g=>g.live&&g.kind!='eva'&&g.kind!='debris');
function mpLabels(items){for(const g of friendCraft())if(Net.players.get(g.pid)?.active!==g.vid&&!(fly&&fly.ride===g.key))items.push([g.p,'◇ '+g.name,'probe'])}
function mateTarget(f,g){ghostAt(g,f.t);let p=g.p.clone();if(portsOf(f).length){const L=portsOf(g).map(k=>worldPort(g,k).p).sort((a,b)=>a.distanceTo(f.p)-b.distanceTo(f.p));if(L[0])p=L[0]}return {name:g.name,p,v:g.v}}
orbitMaterials.mate=new T.LineBasicMaterial({color:0xff8ad1,transparent:true,opacity:.8});
// ---- Multiplayer in the world: friends' figures, name tags, chat, and one shared clock.
const MATE_COLORS=[0xe8842c,0x3f8fe0,0x46b35a,0xb565d8,0xd9b52a,0xd8504a,0x2bb3ad,0xe37ab0],mateCss=id=>['#ffb066','#8cc8ff','#90e69d','#dda6ff','#ffe07a','#ff9a94','#7ce8e2','#ffb3d6'][id%8];
const mpBox=document.createElement('div');mpBox.id='mpBox';mpBox.innerHTML='<div id="mpList"></div><div id="mpLog"></div><input id="mpInput" maxlength="200" autocomplete="off" placeholder="Message · Enter sends, Esc closes"><button id="mpTalk">Chat</button>';
const mpTags=document.createElement('div');mpTags.id='mpTags';
if(Net.on){document.body.classList.add('mp');document.body.append(mpBox,mpTags)}
const mates=new Map();let mpSend=0;
function mpRoster(){
 const L=mpBox.querySelector('#mpList');L.textContent='';const row=(text,color)=>{const d=document.createElement('div');if(color){const i=document.createElement('i');i.style.background=color;d.append(i)}d.append(text);L.append(d)};
 if(Net.lost)row('Not connected');else{if(Net.server)row(Net.server);row('Code '+Net.code)}
 row(Net.name+' (you)',mateCss(Net.id));for(const p of [...Net.players.values()].sort((a,b)=>a.id-b.id))row(p.name+(isMate(p.id)?' ★':''),mateCss(p.id));if(!Net.lost&&Net.players.size)row('F2 friends and teams')
}
function mpLine(text,name,id){
 const log=mpBox.querySelector('#mpLog'),d=document.createElement('div');if(name){const b=document.createElement('b');b.textContent=name+': ';b.style.color=mateCss(id);d.append(b)}else d.className='info';
 d.append(text);log.append(d);while(log.children.length>40)log.firstChild.remove();log.scrollTop=1e6;setTimeout(()=>d.classList.add('old'),14000)
}
const mpInput=mpBox.querySelector('#mpInput');
function openChat(){if(Net.chatOpen||paused||open||smeltOpen())return;releaseMouse();Net.chatOpen=true;mpBox.classList.add('talk');mpInput.value='';mpInput.focus();mpBox.querySelector('#mpLog').scrollTop=1e6}
function closeChat(back){if(!Net.chatOpen)return;Net.chatOpen=false;mpBox.classList.remove('talk');mpInput.blur();if(back&&!COARSE&&!mouseFree&&!mapOpen)lockMouse()}
mpInput.onkeydown=e=>{e.stopPropagation();if(e.key=='Enter'&&!e.isComposing){e.preventDefault();const text=Net.cleanText(mpInput.value);if(text){if(Net.lost)mpLine('You are not connected, so nobody can read this');else{Net.send({t:'chat',text,id:Net.id});mpLine(text,Net.name,Net.id)}}closeChat(true)}else if(e.key=='Escape'){e.preventDefault();closeChat(true)}};
mpInput.onkeyup=e=>e.stopPropagation();mpInput.onblur=()=>closeChat(false);
mpBox.querySelector('#mpTalk').onclick=()=>openChat();
// Simple figures: feet at zero, looking along -z.
function mateFigure(color){
 const g=new T.Group(),suit=mat(color),white=mat(0xe9edf2,{flatShading:false}),glass=mat(0x15202e,{metalness:.6,roughness:.2,flatShading:false}),limb=(x,y,len,w)=>{const p=new T.Group();p.position.set(x,y,0);mesh(box(w,len,w),suit,0,-len/2,0,p);mesh(box(w*1.12,.12,w*1.35),dark,0,-len,-.02,p);g.add(p);return p};
 mesh(box(.5,.62,.3),suit,0,1.07,0,g);mesh(box(.4,.5,.2),white,0,1.12,.24,g);mesh(new T.SphereGeometry(.2,16,12),white,0,1.56,0,g);mesh(new T.SphereGeometry(.155,14,10),glass,0,1.57,-.08,g);
 g.userData.limbs=[limb(-.13,.78,.72,.19),limb(.13,.78,.72,.19),limb(.33,1.34,.58,.15),limb(-.33,1.34,.58,.15)];return g
}
function mateModel(kind,color,parts){
 const g=new T.Group();if(parts&&(kind==2||kind==3)){for(const d of parts){const o=buildPart(d);o.position.y-=.65;g.add(o)}return g}
 const paint=mat(color),white=mat(0xd9dee5);
 if(kind==1){mesh(cyl(.5,.5,3,14),white,0,0,0,g);mesh(new T.ConeGeometry(.5,1,14),paint,0,2,0,g);mesh(cyl(.52,.52,.35,14),paint,0,-.8,0,g);mesh(cyl(.25,.42,.5,12),dark,0,-1.75,0,g);return g}
 if(kind==2){mesh(box(.8,.8,3.6),white,0,.4,0,g);mesh(box(5.2,.12,1),paint,0,.75,-.2,g);mesh(box(1.8,.1,.6),paint,0,.6,1.6,g);mesh(box(.1,.8,.6),paint,0,1.1,1.6,g);mesh(box(.12,1.7,.08),dark,0,.4,-1.95,g);return g}
 const man=mateFigure(color);g.add(man);g.userData.limbs=man.userData.limbs;
 if(kind==3){mesh(box(1.3,.45,3.4),white,0,.1,.2,g);mesh(box(1.34,.12,3.44),paint,0,.32,.2,g);man.position.y=-.35}
 if(kind==4)man.position.y=-.95;
 if(kind==5){man.userData.limbs[2].rotation.x=man.userData.limbs[3].rotation.x=1.05;g.userData.limbs=null;const t=new T.Group();t.position.set(0,1.12,-.52);t.rotation.x=.6;mesh(box(.6,.03,.36),dark,0,0,0,t);mesh(box(.54,.012,.3),new T.MeshBasicMaterial({color:0x7fe0ff}),0,.022,0,t);g.add(t)}return g
}
// Where I am: measured from the centre of the planet or moon I am at, which is the same for everyone.
function mpSelf(){
 const r=(v,n)=>v.toArray().map(x=>+x.toFixed(n));
 if(S.aboard){const a=stationPoint(spaceClock,domeAt(S.station||[]).add(new V(0,0,-.5)));return {b:0,k:5,g:r(a.p,2),f:r(new V(0,0,1),3),v:r(a.v,2)}}
 if(flyingRemote()&&!air){const h=groundMan?groundMan.rotation.y:yaw;return {b:here,k:5,g:r(globalAt(pos.x,Math.max(H(pos.x,pos.z),seaAt(pos.x,pos.z)-1),pos.z),2),f:r(new V(-Math.sin(h),0,-Math.cos(h)).applyQuaternion(frame),3),v:[0,0,0]}}
 if(fly){const b=nearBody(fly),nose=new V(0,0,-1).applyQuaternion(fly.q);return {b:bodyNo(b.name),k:fly.kind=='eva'?4:1,g:r(fly.p.clone().sub(b.p),2),f:r(nose,3),v:r(fly.v.clone().sub(b.v),2)}}
 const h=air?air.heading:yaw,a=air&&!air.boat?air.attitude:0;
 return {b:here,k:air?air.boat?3:2:0,g:r(globalAt(pos.x,py-(air?1.1:1.7),pos.z),2),f:r(new V(-Math.sin(h)*Math.cos(a),Math.sin(a),-Math.cos(h)*Math.cos(a)).applyQuaternion(frame),3),v:[0,crouching?-1:0,0],...(mobs.length?{m:mobPack()}:{})}
}
// Walking friends are drawn a moment late, between two known positions, and carried on a little if the next one is missing. Flying ones are carried along their speed.
function mateNow(p){
 const L=p.snaps,n=L.length;if(!n)return null;const end=L[n-1],flying=end.k==1||end.k==4||end.k==5&&Math.hypot(...end.v)>1,at=Net.now()-p.off-(flying?0:p.shown||.13);
 if(!flying&&at>=end.ts&&n>1){const a=L[n-2],gap=end.ts-a.ts,s=Math.min(.2,at-end.ts);if(a.b==end.b&&a.k==end.k&&gap>.01&&gap<.3&&vec(a.g).distanceTo(vec(end.g))<60*gap)return {b:end.b,k:end.k,g:vec(end.g).addScaledVector(vec(end.g).sub(vec(a.g)),s/gap),f:vec(end.f).normalize()}}
 if(flying||at>=end.ts||n<2){const s=flying?Math.max(0,Math.min(1.5,at-end.ts)):0;return {b:end.b,k:end.k,g:vec(end.g).addScaledVector(vec(end.v),s),f:vec(end.f).normalize()}}
 let i=n-2;while(i>0&&L[i].ts>at)i--;const a=L[i],c=L[i+1],k=Math.max(0,Math.min(1,(at-a.ts)/Math.max(.001,c.ts-a.ts)));
 if(a.b!=c.b||a.k!=c.k||vec(a.g).distanceTo(vec(c.g))>60)return {b:c.b,k:c.k,g:vec(c.g),f:vec(c.f).normalize()};
 return {b:c.b,k:c.k,g:vec(a.g).lerp(vec(c.g),k),f:vec(a.f).lerp(vec(c.f),k).normalize()}
}
function removeMate(id){const m=mates.get(id);if(m){if(m.model)sc.remove(m.model);m.tag.remove();mates.delete(id)}}
function mpFrame(dt){
 if(!Net.lost&&(mpSend+=dt)>1/15){mpSend=0;Net.send({t:'p',ts:+Net.now().toFixed(3),id:Net.id,...mpSelf()})}
 mpGhosts(dt);mpShare(dt);
 const eye=toInertial(cam.position);
 for(const p of Net.players.values()){
  let m=mates.get(p.id);if(!m){m={tag:document.createElement('small'),kind:-1,walk:0};m.tag.style.color=mateCss(p.id);mpTags.append(m.tag);mates.set(p.id,m)}
  p.shown=p.shown||p.lag||.13;p.shown+=Math.max(-dt*.05,Math.min(dt*.25,(p.lag||.13)-p.shown));
  const s=mateNow(p),low=p.snaps.length&&p.snaps[p.snaps.length-1].k==0&&p.snaps[p.snaps.length-1].v[1]<-.5?1:0;m.low=(m.low||0)+(low-(m.low||0))*Math.min(1,dt*10);if(!s){m.tag.style.display='none';continue}
  if(m.kind!=s.k){if(m.model)sc.remove(m.model);m.model=mateModel(s.k,MATE_COLORS[p.id%8],p.air);m.kind=s.k;m.last=null;sc.add(m.model)}
  const real=s.k==1||s.k==4?ghostById(p.ride||p.id+'/'+p.active):null,b=bodyState(real?real.body:bodyNo.of(s.b),spaceClock),world=m.at=real?real.p.clone():s.g.clone().add(b.p),up=world.clone().sub(b.p).normalize(),at=toScene(world),u=up.clone().applyQuaternion(frameInv),f=s.f.clone().applyQuaternion(frameInv);
  m.model.position.copy(at);m.model.visible=!real&&!p.ride&&at.distanceTo(cam.position)<6000;
  if(s.k==1)m.model.quaternion.setFromUnitVectors(new V(0,1,0),f);
  else{if(s.k!=2)f.addScaledVector(u,-f.dot(u));if(f.lengthSq()<1e-4)f.set(1,0,0).addScaledVector(u,-u.x);const z=f.normalize().negate(),x=u.clone().cross(z).normalize(),y=z.clone().cross(x);m.model.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))}
  // Legs and arms swing with the distance walked.
  const speed=m.last?Math.min(12,m.last.distanceTo(s.g)/Math.max(.001,dt)):0;m.last=s.g.clone();m.pace=(m.pace||0)+(speed-(m.pace||0))*Math.min(1,dt*8);m.walk+=dt*(3+m.pace*1.1);
  if(m.model.userData.limbs){const w=s.k==0?Math.sin(m.walk)*Math.min(.75,m.pace*.12):0;m.model.userData.limbs.forEach((l,i)=>l.rotation.x=(s.k==3&&i<2?1.45:i%2?-w:w)+(s.k==0&&i<2?(i?-.98:.98)*m.low:0));if(s.k==0)m.model.children[0].position.y=-.32*m.low}
  // Name tag. Past the horizon it points the way.
  const from=globalAt(pos.x,py,pos.z),d=eye.distanceTo(world);let spot_=world.clone().addScaledVector(up,s.k==1?3.2:2.15),far=d;
  if(hiddenByPlanet(eye,world.clone().addScaledVector(up,3),spaceClock)){
   if(!fly&&b.name==globeKey()){const here=from.clone().normalize();spot_=from.clone().addScaledVector(up.clone().addScaledVector(here,-up.dot(here)).normalize(),240).addScaledVector(here,3).add(b.p);far=up.angleTo(here)*b.r}else{m.tag.style.display='none';continue}
  }
  const v=toScene(spot_).project(cam);if(mapOpen||open||smeltOpen()||fly&&fly.ride&&fly.ride.startsWith(p.id+'/')||v.z>1||v.z<-1||Math.abs(v.x)>.98||Math.abs(v.y)>.98){m.tag.style.display='none';continue}
  m.tag.style.display='';m.tag.style.transform=`translate(${(v.x+1)*innerWidth/2}px,${(1-v.y)*innerHeight/2}px) translate(-50%,-100%)`;
  const text=p.name+(far>12?' · '+kmText(far):'')+(['','',' · plane',' · boat','',' · flying a probe'][s.k]||(p.ride?' · passenger':s.k==1?' · in a ship':''));if(m.tag.textContent!==text)m.tag.textContent=text
 }
}
// Moves this world's time without changing any orbit or landing place.
function shiftClock(d){
 for(const v of vehicles){if(v.phase=='Flight'){const n=bodyNameAt(v.p,v.t),a=bodyState(n,v.t),b=bodyState(n,v.t+d);v.p.add(b.p).sub(a.p);v.v.add(b.v).sub(a.v)}v.t+=d}
 spaceClock+=d;S.spaceTime=spaceClock
}
function mpClock(dt){
 groundWarp=0;if(mapOpen)mapRun=true;if(fly)fly.warp=0;
 const d=Net.time()-spaceClock;if(Math.abs(d)>2)shiftClock(d-dt);
 const s=Net.sun()-solarTime;solarTime+=Math.abs(s)>1.5?s:s*Math.min(1,dt*.7)
}
// How far to run the world this frame, so everyone stays on the shared clock without any orbit being nudged.
function mpStep(){return Math.max(.0005,Math.min(.5,Net.time()-spaceClock))}
if(Net.on){
 if(Net.host){Net.clock=spaceClock;Net.solar=solarTime;Net.t0=Net.now()}
 else{
  shiftClock(Net.time()-spaceClock);solarTime=Net.sun();
  // A brand new friend starts next to the host. Anyone who has been here before carries on where they were.
  const s=Net.spawn,fresh=!S.placed.length&&!vehicles.length&&!S.frames&&!moon,ok=s&&Array.isArray(s.q)&&s.q.length==4&&s.q.every(Number.isFinite)&&Math.hypot(...s.q)>.5&&Number.isFinite(s.x)&&Number.isFinite(s.z)&&Math.hypot(s.x,s.z)<140;
  if(fresh&&ok){reframe('Earth',new T.Quaternion().fromArray(s.q));pos.set(s.x+2.5,0,s.z+2.5);py=Math.max(H(pos.x,pos.z),seaAt(pos.x,pos.z))+1.7;yaw=Math.PI/4}
 }
 Net.game={
  spawn:()=>fly||moon?null:{q:frame.toArray(),x:pos.x,z:pos.z},
  x:gotX,
  save:()=>save(),
  note:text=>mpLine(text),
  joined(p){sendAll(p.id);mpRoster();mpLine(p.name+' joined');beep(620,.2)},
  left(p){removeMate(p.id);dropFriend(p.id);mpRoster();mpLine(p.name+' left')},
  chat(id,name,text){mpLine(text,name,id);beep(880,.08)},
  alone(){for(const id of [...mates.keys()]){removeMate(id);dropFriend(id)}for(const g of [...ghosts.values()])dropGhost(g.key);mpRoster();mpLine(Net.moved?'You joined from another window or device, so this one stopped and no longer saves':(Net.server?'The server closed the connection':'The host left')+'. You can keep playing alone, or quit to the main menu to join again'+(Net.slot?'. Join from this browser and what you do now comes along':''))}
 };
 sendAll();for(const [id,m] of Net.early.splice(0))Net.gotX(id,m);
 mpRoster();mpLine(Net.host?'Friends can join with the code '+Net.code:'You joined '+(Net.server||Net.players.get(0)?.name||'the game'));mpLine('Press . (full stop) to chat');if(Net.slot)mpLine(Net.first?'You start fresh here, and this server keeps your progress. For playing on another device, get your player key from the Esc menu':'Your progress on this server is loaded')
}
R.setAnimationLoop(guardFrame(ms=>{document.body.classList.toggle('inFlight',!!fly||!!air);document.body.classList.toggle('freeInv',SB);if(paused&&!Net.on){last=ms;if(pauseDraw||ms-pauseShown>400){pauseDraw=false;pauseShown=ms;drawScene()}return}const raw=last?ms-last:16,dt=loading&&!Net_on()?1e-5:Math.min(raw/1000,.05)||0;last=ms;time+=dt;msgT-=dt;countFrames(raw);
if(Net.on)mpClock(dt);
const live=!mapOpen||mapRun,rate=mapOpen?(mapRun?mapRate():0):fly?warps[fly.warp]:1;solarTime+=dt*Math.min(rate,256);S.solarTime=solarTime;
frameAverage=frameAverage*.95+Math.min(raw,100)*.05;
if((qualityTick+=dt)>2){
 qualityTick=0;
 const next=frameAverage>30?Math.max(Math.min(G.res<1?.5:.6,maxPixelRatio),renderRatio-.15):frameAverage<19?Math.min(maxPixelRatio,renderRatio+.1):renderRatio;
 if(Math.abs(next-renderRatio)>.01){renderRatio=next;R.setPixelRatio(next);slowTicks=0}
 else if(frameAverage>38&&!document.hidden&&!mapOpen&&opts.gfx=='auto'&&++slowTicks>3){
  const l=LEVELS.indexOf(autoLevel());if(l>0){opts.slowed=l-1;keepOpts();applyGfx();notify('The game ran slowly, so graphics are now '+LEVELS[l-1]+'. You can change them in Settings')}}
 else if(frameAverage<=38)slowTicks=0
}
if(wreckCam){if(fly||air){wreckCam=null;wreckUI.style.display='none'}else for(const k in keys)keys[k]=0}
const f=fly||air||uiModalOpen()?0:(keys.KeyW?1:0)-(keys.KeyS?1:0),s=fly||air||uiModalOpen()?0:(keys.KeyD?1:0)-(keys.KeyA?1:0),sp=(jet?8:swimming?(keys.ShiftLeft?5.2:3.4):crouching?2.8:keys.ShiftLeft?10:6)*dt;
rebaseSurface();
if(!fly){
const rung=air||jet||mapOpen||swimming?null:ladderAt(pos.x,py-1.7,pos.z),facing=rung&&(rung.x-pos.x)*-Math.sin(yaw)+(rung.z-pos.z)*-Math.cos(yaw)>-.15,rungsUp=rung&&!!ladderAt(pos.x,py-1.7+Math.max(.1,3*dt),pos.z);
// On a ladder W climbs instead of walking, until the top is reached. A and D step off.
const walk=onLadder&&facing&&(f<0||rungsUp)?0:f,aside=onLadder?s*.4:s;
const nx=Math.max(-150,Math.min(150,pos.x+(-Math.sin(yaw)*walk+Math.cos(yaw)*aside)*sp)),nz=Math.max(-150,Math.min(150,pos.z+(-Math.cos(yaw)*walk-Math.sin(yaw)*aside)*sp));
const feet=py-1.7,over=(b,x,z)=>b&&x>b.min.x-.3&&x<b.max.x+.3&&z>b.min.z-.3&&z<b.max.z+.3,wallAt=(x,z)=>solidObjs().some(o=>{const b=o.userData.box;return over(b,x,z)&&!over(b,pos.x,pos.z)&&b.max.y>feet+.6&&b.min.y<feet+(crouching?1.2:1.8)});
if(!wallAt(nx,pos.z)&&caveGo(nx,pos.z,feet))pos.x=nx;if(!wallAt(pos.x,nz)&&caveGo(pos.x,nz,feet))pos.z=nz;den=air?null:caveAt(pos.x,pos.z,feet);
const sea=seaAt(pos.x,pos.z),bottom=den?den.floor:surfaceY(pos.x,pos.z),deep=bottom<sea-1.05;let base=jet&&deep?sea-1.38:bottom;solidObjs().forEach(o=>{const b=o.userData.box;if(over(b,pos.x,pos.z)&&b.max.y<=feet+.6)base=Math.max(base,b.max.y)});
const floor=base+1.7,ladder=!!rung&&!!ladderAt(pos.x,py-1.7,pos.z),busy=uiModalOpen();
// Holding on: no falling. Space or W goes up, C, Shift or S goes down.
const goUp=ladder&&!busy&&(keys.Space||f>0&&facing),goDown=ladder&&!busy&&!goUp&&(lowKey()||keys.ShiftLeft||f<0&&facing);
onLadder=ladder&&!deep&&(goUp||py>floor+.05)&&(rungsUp||py-floor>.2);
if(onLadder){vy=0;if(goUp&&rungsUp)py+=3*dt;if(goDown)py=Math.max(floor,py-3*dt)}
// Crouching: hold C. Under something low you stay down until there is room to stand.
crouching=!air&&!jet&&!swimming&&!ladder&&(!!keys.KeyC&&!uiModalOpen()||crouching&&objs.some(o=>{const b=o.userData.box;return over(b,pos.x,pos.z)&&b.min.y>feet+1&&b.min.y<feet+1.8})||crouching&&!!den&&den.roof!=null&&den.roof-feet<1.95);
if(air&&live){if(air.boat)boatStep(dt);else airStep(dt)}
if(live)riverPush(dt,(x,z)=>!wallAt(x,z));
swimming=deep&&!air&&!jet&&base<sea-1&&py<=sea+.4;if(swimming){if(!wasWet&&vy<-3)splash(toInertial(new V(pos.x,sea,pos.z)),.7);swimStep(dt,sea,bottom)}wasWet=swimming;
if(swimming);else if(jet&&!air)jetStep(dt,floor);else if(!air&&keys.Space&&!ladder&&py<=floor+.02&&!uiModalOpen())vy=moon&&WORLDS[here].g<6?6:7;if(!air&&!jet&&!swimming&&!onLadder){vy-=WORLDS[here].g*dt;py=Math.max(floor,py+vy*dt);if(py==floor)vy=0;}
if(den&&den.roof!=null&&!air&&py>den.roof-.14&&!crouching){py=Math.max(floor,den.roof-.14);vy=Math.min(vy,0)}
roll*=Math.exp(-dt*3)}else crouching=onLadder=false;
crouchK+=((crouching?1:0)-crouchK)*(1-Math.exp(-dt*12));if(crouchK<.001)crouchK=0;
if(!Number.isFinite(spaceClock))spaceClock=goodClock;goodClock=spaceClock;if(fly&&live){const was=fly;flyStep(Net.on?mpStep():dt);spaceClock=fly?fly.t:Math.max(spaceClock,was.t);if(mapOpen&&!fly)groundWarp=0}else if(!fly&&live)spaceClock+=Net.on?mpStep():dt*rate;
if(S.aboard&&!fly&&!mapOpen&&!paused&&!uiModalOpen()){if(controlRoom())toggleMap(true);else leaveStation()}showController(dt);
if(!Number.isFinite(spaceClock))spaceClock=goodClock;S.spaceTime=spaceClock;checkCraft(spaceClock);updateVehicles(spaceClock);gripHold();collide(spaceClock);
bobParts(dt);
if(!fly&&(absorbTick-=dt)<=0){absorbTick=2;absorbLanded();chargeParked(2)}
rideMouse(dt);updateSpaceRoot();updateStation(spaceClock);updateFarBases(spaceClock);
swing=Math.max(0,swing-dt);
{const v=fly&&viewOf(fly);showCabin(v?.fixed&&!wreckCam?fly.ride&&typeof rideSeat=='function'?rideSeat(ghostById(fly.ride)||{}).cabin:v.cabin:null)}
if(fly){hand.visible=false;flightCamera(fly,dt);shipEffects(fly,nearBody(fly),mapOpen?0:dt)}
else if(wreckCam&&!air){wreckView();hidePlasma();otherFires(null,0,0)}
else{cam.position.set(pos.x,py-(air?0:.65*crouchK),pos.z);cam.rotation.set(pitch,yaw,roll);if(air&&opts.third)followCamera(dt);if(!air)moveHand(dt,Math.min(1,Math.abs(f)+Math.abs(s)));hidePlasma();otherFires(null,0,0)}
if(shakeK>.01){shakeK*=Math.exp(-dt*3.2);const k=shakeK*shakeK*.35;cam.position.x+=rnd(-k,k);cam.position.y+=rnd(-k,k);cam.position.z+=rnd(-k,k);cam.rotateZ(rnd(-k,k)*.12)}
cam.updateMatrixWorld();updatePuffs(dt);if(Net.on)mpFrame(dt);updateShocks(dt);updateFrags(dt);updateBurns();careerTick(dt);riverTick(dt);pipeTick(dt);if(work.on)workAim();
lighting();touchTick();
if((cullTick+=dt)>.2){cullNodes();cullTick=0}
updatePlanetTerrain(toInertial(cam.position),spaceClock);clouds.rotation.z=spaceClock*.00006;
const patch=ground.position.distanceTo(cam.position)<3500;ground.visible=patch;water.visible=patch&&!moon;U.patchR.value=patch?150:0;
rippleTex.offset.set(time*.006,time*.0042);
updateGrass();liftDecks();
const count={};objs.forEach(o=>{const u=o.userData;count[u.id]=(count[u.id]||0)+1;u.spin.forEach(w=>{if(u.id=='tracking station')w.rotation.y+=dt*.15;else w.rotation.z+=dt*3});u.smoke.forEach(p=>{const k=(time*.3+p.userData.o)%1;const q=p.userData;p.position.y=q.y==null?3+k*3:q.y+k*3*q.s;p.scale.setScalar((.5+k*2)*(q.s||1));p.material.opacity=.5*(1-k)*Math.min(1,k*6)})});
powerStep(dt);
if(!moon){const pw=powered(),n=((count[5]||0)*((has(7)?2:1)+bonus('m'))+2*pw[5])*dt;S.inv.stone+=.5*n;S.inv.hematite+=.4*n;S.inv.malachite+=.3*n;if(has(7))S.inv.goldore+=.02*n;S.inv.wood+=(count[6]||0)*.8*dt;S.inv.fuel+=((count[8]||0)*1.2+.8*pw[8])*dt;S.inv.wood+=((count[13]||0)+pw[13])*.5*dt;S.inv.stone+=(count[15]||0)*.5*dt;S.inv.wood+=bonus('w')*dt;S.inv.stone+=bonus('k')*dt;S.inv.fuel+=bonus('f')*dt}

industryStep(dt);pipeStep(dt);monsterStep(dt);aim();turnGuide(dt);deconAim();smelt(dt);
if((keys.KeyE||mouseHeld)&&swing<=0&&hot[sel]=='tool'&&!deconstruct&&!fly&&!air&&!uiModalOpen())hit();
document.body.classList.toggle('flying',!!fly&&!mapOpen);document.body.classList.toggle('jetting',jet&&!fly);document.body.classList.toggle('boating',!!air&&!!air.boat);
lightTick+=dt;shadowTick+=dt;
if(shadowTick>(fly?0:.12)){R.shadowMap.needsUpdate=true;shadowTick=0}
if(mapOpen)baseLabels.style.display='none';else{showLabels(fly||null);drawSkyDots()}
if(!fly)pickups();
if((acc+=dt)>.12){acc=0;if(fly)flightReadout(fly);else{ui();lookHint()}}if((sv+=dt)>3){sv=0;save()}
const under=underwaterLook();updateSun(lightTick>.15);if(under)flares.forEach(p=>p.visible=false);if(lightTick>.15)lightTick=0;
if(loading){let n=terrainWorlds.Earth.queue.length+terrainWorlds.Moon.queue.length;loading.tick(n)}
if(mapOpen)mapTick(dt);else{nearLamps(dt);drawTogether(dt);drawScene(dt)}}));
if(S.aside?.length){const n=S.aside.length,fresh=S.aside.some(a=>!a.told);for(const a of S.aside)a.told=1;if(fresh)setTimeout(()=>say(n==1?'One damaged thing was set aside, so your world could open':n+' things were set aside, so your world could open'),2500)}
ui();
$('mb').onclick=()=>pauseGame();
}
// ---- Loading screen: a tip, what is going on, and a bar that fills as the land around you gets ready.
const TIPS=['Hold the right mouse button in flight to look around, and scroll to zoom.','Press M for the map. Click your orbit there to plan a burn.','Any craft can be launched. The checklist only warns you.','A crewed ship can be repaired in space: leave the seat with Enter, float close and press R.','Trees you cut down do not grow back, so plan where you get your wood.','Dig deeper for more. Bedrock is 30 m down.','Point the heat shield forward when you come home.','Shrapnel stays in orbit for two hours. Clean orbits are safe orbits.','A tracking module on your station gives you a control room in space.','The wheels of a spaceplane fold away by themselves.','Burn at the highest point of your orbit to raise the lowest one.','The jetpack reaches 200 m, which is enough for the top of a tall rocket.','A small fuel tank first: a rocket that is too heavy does not leave the pad.','Batteries run probes. Add a solar panel for long trips.','Press Z twice for full power and X to cut the engine.','Left Alt frees the mouse while you walk.'];
// ---- Full screen. Older Safari has its own names for it, and iPhones only allow it for a game on the Home Screen.
// iPads call themselves Macs, but no Mac has a touch screen.
const page=document.documentElement,appleTouch=/iP(hone|od|ad)/.test(navigator.userAgent)||/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1,onHome=()=>navigator.standalone===true||matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches,
 canFull=!!(page.requestFullscreen&&document.fullscreenEnabled!==false||page.webkitRequestFullscreen&&document.webkitFullscreenEnabled!==false),isFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
async function toggleFull(){
 try{
  if(isFull())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
  else{await (page.requestFullscreen||page.webkitRequestFullscreen).call(page);/* Phones turn sideways by themselves where the browser allows it. */if(Math.min(screen.width,screen.height)<600)try{await screen.orientation.lock('landscape')}catch(e){}
   // Where the browser allows it, Esc keeps opening the game's menu. Holding Esc still leaves full screen.
   await navigator.keyboard?.lock?.(['Escape'])}
 }catch(e){if(appleTouch&&!isFull()&&!onHome())homeTip()}
}
// iPhones have no full screen for web pages. From the Home Screen the game fills the whole screen, as an app does.
function homeTip(){
 if(document.getElementById('fullTip'))return;
 const tip=document.createElement('div'),ok=document.createElement('button');tip.id='fullTip';tip.innerHTML='<b>Full screen on iPhone and iPad</b><ol><li>Tap Share <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 8H4v10h12V8h-3M10 13V2M6.5 5 10 1.5 13.500 5"/></svg> in the browser</li><li>Choose Add to Home Screen</li><li>Open the game from its new icon</li></ol><small>The game keeps separate saves there. To bring your worlds along, use Move saves in the main menu, here first and then there.</small>';
 ok.textContent='OK';ok.onclick=()=>tip.remove();tip.append(ok);document.body.appendChild(tip);ok.focus({preventScroll:true})
}
// Safari zooms the page with two fingers unless it is told not to.
for(const e of ['gesturestart','gesturechange'])document.addEventListener(e,x=>x.preventDefault(),{passive:false});
{
 const b=document.createElement('button');b.id='full';b.tabIndex=-1;b.hidden=!canFull&&(onHome()||!appleTouch&&navigator.standalone!==false);document.body.appendChild(b);
 const draw=()=>{const on=isFull(),t=on?'Leave full screen':'Full screen';b.innerHTML='<svg viewBox="0 0 20 20"><path d="'+(on?'M7 2v5H2M13 2v5h5M7 18v-5H2M13 18v-5h5':'M2 7V2h5M18 7V2h-5M2 13v5h5M18 13v5h-5')+'"/></svg>';b.title=t;b.setAttribute('aria-label',t)};draw();
 for(const e of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(e,draw);
 b.onclick=()=>{b.blur();if(canFull)return toggleFull();homeTip()}
}
let loading=null;
const go=(sb,title)=>{
 const menu=document.getElementById('menu'),box=document.createElement('div');box.id='loading';box.innerHTML='<h1></h1><div id="loadBar"><i></i></div><small id="loadText" role="status"></small><p></p>';
 box.querySelector('h1').textContent=title||(sb?'Sandbox':'Campaign');box.querySelector('p').textContent='Tip: '+TIPS[Math.random()*TIPS.length|0];document.body.appendChild(box);menu.style.display='none';document.body.classList.add('ingame');
 const bar=box.querySelector('i'),text=box.querySelector('small'),t0=performance.now();let most=0,calm=0;
 const step=(k,t)=>{bar.style.transform='scaleX('+k+')';text.textContent=t};step(.05,'Building the planet and its moon');
 // left: how many pieces of land are still missing nearby.
 loading={tick(left){most=Math.max(most,left);const k=most?1-left/most:1,ms=performance.now()-t0;step(.55+.45*k,left?'Shaping the land and planting forests':'Ready');calm=left?0:calm+1;if(calm>4&&ms>700||performance.now()-this.began>7000)this.done()},began:0,
  done(){loading=null;box.classList.add('gone');setTimeout(()=>box.remove(),450)}};
 // The bar moves by itself during the first part, because nothing else can run then.
 setTimeout(()=>{step(.5,'Building the planet and its moon');setTimeout(()=>{menu.remove();try{start(sb);if(loading)loading.began=performance.now()}catch(e){loading=null;console.error(e);Recover.stopped=true;
  // The first time, the world opens again by itself without its craft. Nothing is saved over it until it works.
  if(Recover.key&&Recover.raw&&!Recover.level&&Recover.resume&&!/cannot be read/.test(e.message)){text.textContent='Something in this world is broken. Repairing it';setTimeout(()=>Recover.again(1),1200);return}
  text.textContent='The game could not start: '+e.message;box.querySelector('p').textContent='';Recover.choices(box,e)}},50)},30)
};
// ---- Main menu.
const menuEl=document.getElementById('menu'),played=t=>{if(!t)return 'saved earlier';const d=Math.floor((Date.now()-t)/864e5);return d<1?'played today':d==1?'played yesterday':'played '+d+' days ago'};
// One page of the menu in place of the first one. fill gets the page, a way to add buttons and text, and a way to say something.
function menuPage(title,fill,back=home){
 const old=document.getElementById('mpMenu'),box=document.createElement('div'),h=document.createElement('h2'),say=document.createElement('small'),b=document.createElement('button');old?.remove();
 box.id='mpMenu';h.textContent=title;say.id='mpSay';say.setAttribute('role','status');b.id='mpBack';b.textContent='Back';b.onclick=()=>{box.remove();back()};document.getElementById('home').style.display='none';
 const add=(t,fn)=>{const e=document.createElement(fn?'button':'small');e.textContent=t;if(fn)e.onclick=()=>fn(e);box.insertBefore(e,say.parentNode===box?say:null);return e};
 box.append(h);fill(box,add,t=>say.textContent=t);box.append(say,b);menuEl.append(box);menuEl.scrollTop=0;return box
}
function home(){
 const W=Solo.worlds(),c=document.getElementById('contB'),n=document.getElementById('newB');document.getElementById('home').style.display='';
 c.hidden=!W.length;n.classList.toggle('main',!W.length);if(W.length)c.querySelector('small').textContent=W.length==1?W[0].name+' · '+played(W[0].time):W.length+' worlds · last one: '+W[0].name;
 const a=document.getElementById('accB');a.hidden=!Cloud.ready();a.firstChild.textContent=Cloud.me?Cloud.me.name:'Sign in';a.querySelector('small').textContent=Cloud.me?Cloud.state||'Signed in':'Your worlds on all your devices'
}
// Rows of saved worlds: play, rename, delete.
function worldRows(at,W,on){
 for(const w of W){const row=document.createElement('div'),main=document.createElement(on.play?'button':'span'),s=document.createElement('small'),more=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>f(b);b.className='mpSmall';b.setAttribute('aria-label',t+' '+w.name);row.append(b)};row.className='mpWorld';
  main.textContent=w.name;s.textContent=(w.mode=='sand'?'Sandbox':'Campaign')+' · '+(on.about?on.about(w):'')+played(w.time);main.append(s);if(on.play)main.onclick=()=>on.play(w);row.append(main);
  if(on.rename)more('Rename',()=>{const i=document.createElement('input');i.maxLength=24;i.value=w.name;i.setAttribute('aria-label','New name');main.replaceWith(i);i.focus();i.select();let end=false;const done=ok=>{if(end)return;end=true;if(ok)on.rename(w,i.value);on.again()};i.onblur=()=>done(true);i.onkeydown=e=>{if(e.key=='Enter')done(true);if(e.key=='Escape')done(false)}});
  let armed=0;more('Delete',b=>{if(performance.now()-armed>3000||!armed){armed=performance.now();b.textContent='Sure?';setTimeout(()=>{if(b.isConnected)b.textContent='Delete'},3000);return}on.drop(w);on.again();on.tell(w.name+' was deleted')});at.append(row)}
}
// While worlds are being checked, opening one waits a moment, so that you get the newest copy.
let onSync=null;Cloud.changed=()=>{if(Cloud.open)return;if(document.getElementById('home').style.display!='none')home();onSync?.()};
function newest(tell,then){if(!Cloud.busy)return then();tell('Getting the newest copy…');let done=false;const go_=()=>{if(!done){done=true;then()}};Cloud.busy.then(go_,go_);setTimeout(go_,8000)}
// What is in a world, in a few words.
function worldAbout(w){
 try{const s=JSON.parse(localStorage[Solo.key(w.mode,w.id)]),n=Array.isArray(s.placed)?s.placed.length:0;return (w.mode=='camp'&&s.t>0?s.t+' researched · ':'')+(n?n+(n==1?' thing built · ':' things built · '):'')}catch(e){return ''}
}
document.getElementById('contB').onclick=()=>menuPage('Continue world',(box,add,tell)=>{
 const at=document.createElement('div');at.id='mpWorlds';box.append(at);
 const list=()=>{const W=Solo.worlds();at.textContent='';if(!W.length){const s=document.createElement('small');s.textContent='No worlds left. Go back and create a new one';at.append(s)}worldRows(at,W,{play:w=>newest(tell,()=>Solo.play(Solo.worlds().find(o=>o.id===w.id&&o.mode===w.mode)||w)),about:worldAbout,rename:(w,t)=>{Solo.rename(w,t);Cloud.sync()},drop:w=>{Solo.drop(w);Cloud.deleted({...w,mp:false})},again:list,tell})};list();
 if(Cloud.me){const s=add('');s.id='syncSay';const show=()=>{if(!s.isConnected)return;s.textContent=[...Cloud.news,Cloud.state,'Deleting a world deletes it on all your devices.'].filter(Boolean).join(' · ');if(!at.querySelector('input'))list()};onSync=show;show();Cloud.sync()}
 if(Net.worlds().length)add('Worlds you play with friends are under Play with friends.')
});
document.getElementById('newB').onclick=()=>{
 let mode='camp';const box=menuPage('Create new world',(box,add,tell)=>{
  const l=document.createElement('label'),i=document.createElement('input'),pick=document.createElement('div');l.textContent='World name';i.id='wName';i.maxLength=24;i.autocomplete='off';i.placeholder='My world';l.append(i);pick.className='modes';pick.setAttribute('role','radiogroup');pick.setAttribute('aria-label','Kind of world');
  const cards=[['camp','Campaign','Start with nothing. Research, build and reach for space'],['sand','Sandbox','Everything unlocked, unlimited resources']].map(([m,t,about])=>{const b=document.createElement('button'),s=document.createElement('small');b.textContent=t;s.textContent=about;b.append(s);b.dataset.mode=m;b.setAttribute('role','radio');b.onclick=()=>{mode=m;show()};pick.append(b);return b});
  const show=()=>cards.forEach(b=>b.setAttribute('aria-checked',b.dataset.mode==mode));show();box.append(l,pick);
  let wild=false;const mon=add('Monsters · off. They come at night and break what you have built',()=>{wild=!wild;mon.textContent=mon.textContent.replace(/· (on|off)/,'· '+(wild?'on':'off'));mon.setAttribute('aria-pressed',wild)});mon.id='wMon';mon.setAttribute('aria-pressed',false);
  const make=()=>{if(Solo.worlds().length>=Solo.MAX)return tell('You have '+Solo.MAX+' worlds. Delete one first');Solo.monsters=wild;Solo.play(Solo.fresh(mode,i.value))};
  const b=add('Create world',make);b.id='wMake';b.className='main';i.onkeydown=e=>{if(e.key=='Enter')make()}
 });if(!COARSE)box.querySelector('#wName').focus()
};
// The player name is ready to use, and typing replaces it. A new account does not take over a name that somebody used on this device.
function fillName(i,saved=true){i.value='Engineer';if(saved)try{i.value=Net.cleanName(localStorage.le_name)}catch(e){}i.onfocus=()=>i.select()}
// Signing in, and the account.
const accField=(box,text,type,id,auto,max)=>{const l=document.createElement('label'),i=document.createElement('input');l.textContent=text;i.type=type;i.id=id;i.autocomplete=auto;if(max)i.maxLength=max;l.append(i);box.append(l);return i};
const accPrivacy=()=>menuPage('What is kept',(box,add)=>{for(const t of ['Signing in is optional. Without it, your worlds stay only on this device.','With an account, the game keeps your email address, your player name and copies of your worlds online. They are kept by Firebase, a service from Google. Your password goes to Google, and the game never keeps it.','Other players cannot see your email or your worlds. The person who runs this game can see your email and could open your worlds, but never your password.','There are no ads and no tracking. The email is used only for signing in and for a new password.','You can delete the account and everything it keeps online at any time from the account page.','If you are under 13, ask a parent before making an account.'])add(t).className='text'},accountPage);
function accountPage(){
 onSync=null;if(Cloud.me)return accountMine();
 const page=making=>menuPage(making?'Create an account':'Sign in',(box,add,tell)=>{
  const mail=accField(box,'Email','email','acMail','email',120),pw=accField(box,making?'Password, at least 6 letters or numbers':'Password','password','acPw',making?'new-password':'current-password',100),name=making?accField(box,'Player name','text','acName','nickname',16):null;if(name)fillName(name,false);
  add('The worlds on this device go online to your account.');
  const work=async(b,what)=>{const all=[...box.querySelectorAll('button,input')];all.forEach(e=>e.disabled=true);tell('One moment…');try{await what()}catch(e){all.forEach(e=>e.disabled=false);tell(e.message)}};
  const send=b=>{const m=mail.value.trim();if(!/^\S+@\S+\.\S+$/.test(m)){tell('Type your email');mail.focus();return}if(!pw.value||making&&pw.value.length<6){tell(making?'The password needs at least 6 letters or numbers':'Type your password');pw.focus();return}
   work(b,async()=>{await(making?Cloud.signUp(m,pw.value,name.value):Cloud.signIn(m,pw.value));pw.value='';if(!box.isConnected)return home();accountPage();Cloud.sync()})};
  const b=add(making?'Create account':'Sign in',send);b.id='acGo';b.className='main';box.onkeydown=e=>{if(e.key=='Enter'&&e.target.tagName=='INPUT')send(b)};
  if(!making)add('Forgot password',b=>{const m=mail.value.trim();if(!/^\S+@\S+\.\S+$/.test(m)){tell('Type your email first');mail.focus();return}work(b,async()=>{await Cloud.forgot(m).catch(e=>{if(e.code!='EMAIL_NOT_FOUND')throw e});throw new Error('If that email has an account, a link for a new password is on its way. Look in the spam folder too')})}).id='acForgot';
  add(making?'I already have an account':'Create an account',()=>page(!making)).id='acOther';add('What is kept, and where',accPrivacy)
 });page(false)
}
function accountMine(){
 menuPage(Cloud.me.name,(box,add,tell)=>{
  add('Signed in as '+Cloud.me.email).className='text';const s=add('');s.id='syncSay';const show=()=>{if(!s.isConnected)return;if(!Cloud.me){accountPage();return}s.textContent=[...Cloud.news,Cloud.state||'Your worlds are the same on every device where you sign in.'].join(' · ')};onSync=show;show();
  const now=add('Sync now',()=>{Cloud.sync()});now.id='acSync';now.className='main';
  add('Change player name',b=>{const i=document.createElement('input');i.maxLength=16;i.value=Cloud.me.name;i.setAttribute('aria-label','Player name');b.replaceWith(i);i.focus();i.select();let end=false;const done=async ok=>{if(end)return;end=true;if(ok&&i.value.trim()&&i.value!=Cloud.me.name){tell('One moment…');try{await Cloud.rename(i.value)}catch(e){i.replaceWith(b);tell(e.message);return}}if(box.isConnected)accountMine()};i.onblur=()=>done(true);i.onkeydown=e=>{if(e.key=='Enter')done(true);if(e.key=='Escape'){e.stopPropagation();done(false)}}});
  add('Sign out',async b=>{b.disabled=true;tell('Saving your worlds first…');await Promise.race([Cloud.busy||Cloud.sync(),new Promise(r=>setTimeout(r,8000))]);Cloud.leave();if(!box.isConnected)return home();box.remove();home()}).id='acOut';
  add('Your worlds stay on this device when you sign out.');
  add('Delete account',()=>menuPage('Delete account',(box,add,tell)=>{
   add('This deletes your account and all the worlds it keeps online, for good. The worlds on this device stay here.').className='text';const pw=accField(box,'Your password, to be sure','password','acPw','current-password',100);
   const b=add('Delete my account',async()=>{if(!pw.value){tell('Type your password');return}const all=[...box.querySelectorAll('button,input')];all.forEach(e=>e.disabled=true);tell('Deleting…');try{await Cloud.erase(pw.value);if(box.isConnected)box.remove();home()}catch(e){all.forEach(e=>e.disabled=false);tell(e.message)}});b.id='acErase'
  },accountPage)).id='acDel';
  add('What is kept, and where',accPrivacy)
 })
}
document.getElementById('accB').onclick=accountPage;
// Options and graphics are the same rows as in the game.
const canPuffy=()=>{if(canPuffy.is==null)try{const g=typeof makePicture=='function'&&document.createElement('canvas').getContext('webgl2');canPuffy.is=!!g&&!!g.getExtension('EXT_color_buffer_float');g&&g.getExtension('WEBGL_lose_context')?.loseContext()}catch(e){canPuffy.is=false}return canPuffy.is};
const keepScroll=f=>()=>{const y=menuEl.scrollTop,i=[...document.querySelectorAll('#mpMenu button')].indexOf(document.activeElement);f();menuEl.scrollTop=y;if(i>=0)document.querySelectorAll('#mpMenu button')[i]?.focus({preventScroll:true})};
const menuOptions=()=>menuPage('Options',(box,add)=>{box.classList.add('rows');settingsMain(add,box,{again:keepScroll(menuOptions),graphics:menuGraphics})});
const menuGraphics=()=>{const box=menuPage('Graphics',(box,add)=>{box.classList.add('rows');settingsGraphics(add,{again:keepScroll(menuGraphics),back(){},apply:pickGfx,puffy:canPuffy()})},menuOptions);[...box.querySelectorAll('button')].filter(b=>b.textContent=='Back')[0].remove()};
document.getElementById('optB').onclick=menuOptions;
const menuHelp=()=>menuPage('How to play',(box,add)=>{add('Controls',()=>menuPage('Controls',box=>drawControls(box,controlGroups()),menuHelp));add('Guide',()=>menuPage('Guide',(box,add)=>guideText(t=>{add(t).className='text'}),menuHelp))});
document.getElementById('helpB').onclick=menuHelp;
// Arrow keys move between the buttons, and Esc goes back.
addEventListener('keydown',e=>{
 if(!menuEl.isConnected||menuEl.style.display=='none'||document.getElementById('fullTip')||/^(text|)$/.test(e.target.type??'-'))return;
 if(e.key=='Escape'){document.getElementById('mpBack')?.click();return}
 if(e.key!='ArrowDown'&&e.key!='ArrowUp'||e.target.type=='range')return;const L=[...menuEl.querySelectorAll('button,input')].filter(b=>!b.disabled&&b.offsetParent),i=L.indexOf(document.activeElement);if(!L.length)return;e.preventDefault();L[i<0?0:(i+(e.key=='ArrowDown'?1:-1)+L.length)%L.length].focus()
});

// Play with friends: pick a name, then host or join. A link ending in #join=CODE opens this with the code filled in.
const invite=()=>(location.hash.match(/^#join=([A-Za-z0-9]{6})$/)||[])[1]||'';
document.getElementById('mpb').onclick=()=>{
 const menu=document.getElementById('menu'),old=[...menu.children].slice(1),box=document.createElement('div');old.forEach(e=>e.style.display='none');box.id='mpMenu';
 box.innerHTML='<h2>Play with friends</h2><label>Your name<input id="mpName" maxlength="16" autocomplete="off"></label><div id="mpWorlds"></div><button id="mpHostS">Host a new sandbox<small>Everything unlocked</small></button><button id="mpHostC">Host a new campaign<small>Everyone starts from scratch</small></button><label>Or join with a code<input id="mpCode" maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC123"></label><button id="mpJoin">Join</button><button id="mpKeyB">I have a player key</button><label id="mpKeyL" hidden>Player key, to continue from another device<input id="mpKey" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false"></label><small id="mpSay" role="status"></small><button id="mpBack">Back</button><small>Players connect directly to each other, so their computers can see each other’s internet address. Only play with people you know.</small>';
 menu.appendChild(box);const $=i=>document.getElementById(i),name=$('mpName'),code=$('mpCode'),tell=t=>$('mpSay').textContent=t;fillName(name);
 const run=async(text,job)=>{
  Net.name=Net.cleanName(name.value);try{localStorage.le_name=Net.name}catch(e){}const all=[...box.querySelectorAll('button,input')];all.forEach(b=>b.disabled=true);tell(text);
  try{await job(mode=>{if(!Net.host&&Net.wid)Net.noteWorld({id:Net.wid,mode:Net.mode,name:Net.worldName||'World',joined:true});go(mode=='sand',Net.server||Net.worldName)})}catch(e){console.warn(e);$('mpAsk')?.remove();tell(e.message);all.forEach(b=>b.disabled=false)}
 };
 $('mpKeyB').onclick=()=>{$('mpKeyB').hidden=true;$('mpKeyL').hidden=false;$('mpKey').focus()};$('mpKey').onkeydown=e=>{if(e.key=='Enter')$('mpJoin').click()};
 Net.ask=(text,yes,no)=>new Promise(done=>{
  tell(text);const row=document.createElement('div');row.id='mpAsk';for(const [t,v] of [[yes,true],[no,false]]){const b=document.createElement('button');b.textContent=t;b.onclick=()=>{row.remove();tell('Connecting…');done(v)};row.append(b)}$('mpSay').after(row);row.firstChild.focus();row.scrollIntoView({block:'nearest'})
 });
 const host=w=>run('Getting a code…',b=>{Net.wid=w.id;Net.worldName=w.name;return Net.startHost(w.mode,mode=>{Net.noteWorld(w);b(mode)})});
 for(const [i,mode] of [['mpHostS','sand'],['mpHostC','camp']])$(i).onclick=()=>{if(Net.worlds().filter(w=>!w.joined).length>=12)return tell('You have 12 worlds. Delete one first');host(Net.newWorld(mode))};
 // Saved worlds: host again, rename, or delete.
 const list=()=>{
  const at=$('mpWorlds'),L=Net.worlds(),same=w=>o=>o.id===w.id&&o.mode===w.mode;at.textContent='';
  for(const joined of [false,true]){const W=L.filter(w=>w.joined===joined);if(!W.length)continue;const h=document.createElement('b');h.textContent=joined?'Your progress in friends’ worlds':'Your worlds';at.append(h);
   worldRows(at,W,{play:joined?null:w=>newest(tell,()=>host(w)),rename:joined?null:(w,t)=>{const L=Net.worlds(),o=L.find(same(w));if(o){o.name=Net.cleanText(t).slice(0,24)||w.name;Net.keepWorlds(L)}},drop:w=>{Net.dropWorld(w);if(!w.joined)Cloud.deleted({...w,mp:true})},again:list,tell})}
 };list();
 $('mpJoin').onclick=()=>run('Connecting…',b=>Net.join(code.value,b,$('mpKey').value));code.onkeydown=e=>{if(e.key=='Enter')$('mpJoin').click()};
 $('mpBack').onclick=()=>{box.remove();old.forEach(e=>e.style.display='')};code.value=invite().toUpperCase();(name.value?code.value?$('mpJoin'):code:name).focus({preventScroll:!code.value});if(!code.value)menu.scrollTop=0
};

// Mods: add files, switch them on and off, remove them.
document.getElementById('modB').onclick=()=>{
 const menu=document.getElementById('menu'),old=[...menu.children].slice(1).filter(e=>e.style.display!='none'),box=document.createElement('div');old.forEach(e=>e.style.display='none');box.id='mpMenu';
 box.innerHTML='<h2>Mods</h2><div id="mpWorlds"></div><input id="modF" type="file" accept=".json,application/json" multiple hidden><button id="modAdd">Add a mod file</button><button id="modEx" class="mpSmall">Save an example mod with parts</button><button id="modEp" class="mpSmall">Save an example mod with planets</button><small id="mpSay" role="status"></small><button id="mpBack">Back</button><small>Mods add parts and planets, and change numbers. They cannot run programs. Friends who join you get your mods for that world.</small>';menu.appendChild(box);
 const $=i=>document.getElementById(i),tell=t=>$('mpSay').textContent=t;
 const list=()=>{const at=$('mpWorlds'),L=Mods.stored();at.textContent='';if(!L.length){const s=document.createElement('small');s.textContent='No mods yet';at.append(s)}
  L.forEach((e,i)=>{const row=document.createElement('div'),b=document.createElement('button'),x=document.createElement('button'),s=document.createElement('small');row.className='mpWorld';b.textContent=(e.on?'✓ ':'')+e.mod.name;s.textContent=(e.on?'On':'Off')+' · '+(e.mod.about||e.mod.parts.length+' parts, '+e.mod.planets.length+' planets')+(e.mod.author?' · by '+e.mod.author:'');b.append(s);b.setAttribute('aria-pressed',e.on);b.onclick=()=>{L[i].on=!e.on;Mods.keep(L);list()};
   let armed=0;x.className='mpSmall';x.textContent='Remove';x.setAttribute('aria-label','Remove '+e.mod.name);x.onclick=()=>{if(!armed){armed=1;x.textContent='Sure?';setTimeout(()=>{armed=0;x.textContent='Remove'},3000);return}L.splice(i,1);Mods.keep(L);list();tell(e.mod.name+' was removed')};row.append(b,x);at.append(row)})};list();
 $('modAdd').onclick=()=>$('modF').click();
 $('modF').onchange=async()=>{const said=[];for(const f of [...$('modF').files])try{if(f.size>Mods.ROOM*2)throw new Error('That file is too big for a mod');const {mod,notes}=Mods.read(await f.text()),L=Mods.stored().filter(e=>e.mod.name!=mod.name);if(L.length>=Mods.MAX)throw new Error('You have '+Mods.MAX+' mods already');L.push({on:true,mod});if(!Mods.keep(L))throw new Error('This browser has no room left for it');said.push(mod.name+' added'+(notes.length?'. '+notes.join('. '):''))}catch(e){said.push(f.name+': '+e.message)}$('modF').value='';list();tell(said.join(' · '))};
 const give=(o,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o,null,1)],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
 $('modEx').onclick=()=>give(Mods.EXAMPLE,'example-mod.json');$('modEp').onclick=()=>give(Mods.PLANETS,'example-planets.json');
 $('mpBack').onclick=()=>{box.remove();old.forEach(e=>e.style.display='')}
};

// Move saves: everything this browser keeps for the game, as one file.
const saveKeys=()=>Object.keys(localStorage).filter(k=>/^(lone|le)(_[a-z0-9_]+)?$/i.test(k)&&!/_(revert|good)$/.test(k)&&!/^le_(cloud|sync)$/.test(k));
document.getElementById('savB').onclick=()=>{
 const menu=document.getElementById('menu'),old=[...menu.children].slice(1).filter(e=>e.style.display!='none'),box=document.createElement('div');old.forEach(e=>e.style.display='none');box.id='mpMenu';
 box.innerHTML='<h2>Move saves</h2><button id="svOut">Save everything to a file</button><button id="svIn">Load from a file</button><input id="svF" type="file" accept=".json,application/json" hidden><small id="mpSay" role="status"></small><button id="mpBack">Back</button><small>The file holds your worlds, settings, mods and player keys. Anyone who has it can play as you on servers, so keep it to yourself.</small>';menu.appendChild(box);
 const $=i=>document.getElementById(i),tell=t=>$('mpSay').textContent=t;let ready=null;
 $('svOut').onclick=()=>{const keys=saveKeys();if(!keys.length)return tell('There is nothing to save yet');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({game:'lone-engineer',v:1,data:Object.fromEntries(keys.map(k=>[k,localStorage[k]]))})],{type:'application/json'}));a.download='pickaxe-to-orbit-saves.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);tell('Saved to pickaxe-to-orbit-saves.json')};
 $('svIn').onclick=()=>{
  if(!ready)return $('svF').click();
  // Everything or nothing: if it does not fit, what was here before comes back.
  for(const k of ['le_solo','le_worlds'])if(ready[k])try{const there=JSON.parse(ready[k]),here=JSON.parse(localStorage[k]||'[]');if(Array.isArray(there)&&Array.isArray(here))ready[k]=JSON.stringify([...there,...here.filter(w=>w&&!there.some(o=>o&&o.id===w.id&&o.mode===w.mode))])}catch(e){}
  const before=Object.fromEntries(Object.keys(ready).map(k=>[k,localStorage.getItem(k)]));
  try{for(const [k,v] of Object.entries(ready))localStorage.setItem(k,v);loadOpts();pickGfx();home();tell('Loaded. Go back and choose Continue world')}catch(e){for(const k in before)localStorage.removeItem(k);for(const [k,v] of Object.entries(before))if(v!=null)localStorage.setItem(k,v);tell('This browser has no room for it, so nothing was changed')}
  ready=null;$('svIn').textContent='Load from a file'};
 $('svF').onchange=async()=>{const f=$('svF').files[0];if(!f)return;try{
   if(f.size>3e7)throw 0;const o=JSON.parse(await f.text());if(o.game!='lone-engineer'||!o.data||typeof o.data!='object')throw 0;
   ready={};for(const [k,v] of Object.entries(o.data))if(/^(lone|le)(_[a-z0-9_]+)?$/i.test(k)&&!/^le_(cloud|sync)$/i.test(k)&&typeof v=='string'){if(k!='le_name'&&!/_rev$/.test(k))JSON.parse(v);ready[k]=v}
   const n=Object.keys(ready).filter(k=>/^lone/.test(k)).length,over=Object.keys(ready).filter(k=>/^lone/.test(k)&&localStorage.getItem(k)!=null).length;
   tell(n+(n==1?' world':' worlds')+' in the file.'+(over?' '+over+' of them will replace the one you have here.':''));$('svIn').textContent='Press again to load'
  }catch(e){ready=null;tell('That is not a save file of this game')}$('svF').value=''};
 $('mpBack').onclick=()=>{box.remove();old.forEach(e=>e.style.display='')}
};

home();Cloud.sync();
if(invite())document.getElementById('mpb').click();
// After a return to before the launch, the same world opens again.
try{const r=sessionStorage.le_resume;if(r){delete sessionStorage.le_resume;const [mode,id]=r.split(':'),w=Solo.worlds().find(w=>w.mode==mode&&w.id==(id||''));if(w)Solo.play(w);else go(mode=='sand')}}catch(e){}
