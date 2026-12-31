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
// shade: soft shading in corners and glow around bright things, 2 adds bloom. shiny: polished parts mirror what is around them. leaf: trees made of single leaves. Auto never picks Fabulous or Beautiful.
const LEVELS=['low','medium','high','fabulous','beautiful'],GFX={low:{res:.8,shadows:0,grass:1,view:0,clouds:1,fine:0,shade:0,shiny:0,orbit:0},medium:{res:1.25,shadows:1,grass:2,view:1,clouds:1,fine:1,shade:0,shiny:0,orbit:0},high:{res:1.75,shadows:2,grass:3,view:2,clouds:2,fine:1,shade:0,shiny:0,orbit:1},fabulous:{res:2,shadows:3,grass:4,view:3,clouds:3,fine:1,shade:1,shiny:1,orbit:2,leaf:0},beautiful:{res:2,shadows:3,grass:4,view:3,clouds:3,fine:1,shade:2,shiny:1,orbit:2,leaf:1}};for(const k in GFX)GFX[k].leaf||=0;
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
 add('Auto picks a level for this computer, and goes down by itself if the game runs slowly. Fabulous and Beautiful are for strong graphics cards. Beautiful adds trees with real leaves, ferns, flowers and bloom around bright things. Changing anything below makes it Custom.');
 const sharp=[...[.5,.65,.8,1,1.25,1.75].filter(v=>v<dpr-.01),2].map(v=>[Math.round(Math.min(v,dpr)/dpr*100)+'%',v]);
 pick('Sharpness','res',sharp);pick('Shadows','shadows',[['off',0],['simple',1],['sharp',2],['very sharp',3]]);pick('Grass','grass',[['off',0],['a little',1],['some',2],['lots',3],['a meadow',4]]);
 pick('Distant detail','view',[['near',0],['medium',1],['far',2],['very far',3]]);pick('Trees','leaf',[['simple',0],['real leaves',1]]);pick('Ground detail from orbit','orbit',[['low',0],['medium',1],['high',2],['very high',3]]);pick('Sky and clouds','clouds',[['no clouds',0],['simple',1],['full',2],['finest',3]]);pick('Surface detail','fine',[['low',0],['full',1]],true);
 if(on.puffy)pick('Soft shading and glow','shade',[['off',0],['on',1],['on, with bloom',2]]);pick('Reflections on polished parts','shiny',[['off',0],['on',1]]);
 const puffy=opts.puffy&&on.puffy&&G.clouds>0,pf=add('3D clouds · '+(on.puffy?puffy?'on':'off':'not available on this device'),()=>{opts.puffy=!puffy;if(opts.puffy&&!G.clouds){opts.own={...G,clouds:1};opts.gfx='custom'}done()});if(!on.puffy&&pf)pf.disabled=true;
 add('3D clouds have real shape, cast shadows, and you can fly through them. They need a good graphics card. When off, the clouds are flat. With them comes weather on Earth: clear skies, clouds, rain and thunderstorms. Storms on other planets work without them.');
 add('Weather · '+(opts.weather?'on':'off'),()=>{opts.weather=!opts.weather;done()});
 add('Frames per second · '+(opts.fps?'shown':'hidden'),()=>{opts.fps=!opts.fps;keepOpts();on.again()});
 add('Back',on.back)
}
// ---- Controls
function controlGroups(){
 const down=opts.wUp?'S / W':'W / S';
 const groups=[['Flying',[[down,'Nose down / up'],['A / D','Turn left / right'],['Q / E','Roll'],['Shift','Throttle up'],['Ctrl or C','Throttle down'],['Z / X','Full throttle / cut'],['Hold left or right button','Look around'],['Scroll wheel','Zoom'],['Space','Start engines, next stage, parachute'],['T','SAS on / off'],['1 to 0','SAS modes'],[', and .','Time warp slower / faster'],['/','Stop time warp'],['V','Next camera'],['M','Map'],['P','Parachute'],['L / O','Auto orbit / auto land'],['Arrows, PgUp, PgDn','Small thrusters'],['N','Next target'],['G','Dock'],['R','Move fuel or power'],['Y / U','Survey / send science'],['Enter','Leave the seat'],['B','Back to ground']]],
 ['Out of the seat',[['F','Unbuckle or buckle up'],['WASD','Float around'],['Space / C','Up / down'],['Enter','Go outside'],['F in the station','Use the chair or the hatch']]],
 ['Spacewalk and jetpack',[['WASD','Move'],['Shift or Space','Up'],['Ctrl or C','Down'],['F','Climb into a ship'],['J','Jetpack on / off (on foot)']]],
 ['On foot',[['WASD','Walk'],['Shift','Run'],['C','Hold to crouch'],['Space','Jump'],['E or click','Gather, place, use'],['F','Board or launch'],['I','Bag'],['B','Research'],['R','Turn a part around'],['V','Lean a part 45°'],['Shift + V','Spin a part on its own axis'],['Z','Take parts apart'],['H','Help']]],
 ['Map',[['Tab','Next planet or vehicle'],['Backspace','Back to your ship'],['Space','Stop or run time'],[', and .','Time warp']]],
 ['Always',[['F1','Help'],['F5','Quicksave'],['F9 twice','Load the quicksave'],['F8','Hide everything but the picture'],['Left Alt','Unlock the mouse'],['Esc','Pause']]]];
 return groups
}
function drawControls(at,groups){
 for(const [name,rows] of groups){const h=document.createElement('b');h.className='ctlHead';h.textContent=name;at.appendChild(h);const g=document.createElement('div');g.className='ctlGrid';for(const [k,t] of rows){const a=document.createElement('kbd'),d=document.createElement('span');a.textContent=k;d.textContent=t;g.append(a,d)}at.appendChild(g)}
}
