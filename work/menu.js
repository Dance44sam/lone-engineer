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
  if(!on.drop){at.append(row);continue}let armed=0;more('Delete',b=>{if(performance.now()-armed>3000||!armed){armed=performance.now();b.textContent='Sure?';setTimeout(()=>{if(b.isConnected)b.textContent='Delete'},3000);return}on.drop(w);on.again();on.tell(w.name+' was deleted')});at.append(row)}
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
 if(Net.worlds().length)add('Worlds made for playing with friends are under Play with friends. You can open any of these to friends there too.')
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
const menuHelp=()=>Help.open();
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
 box.innerHTML='<h2>Play with friends</h2><label>Your name<input id="mpName" maxlength="16" autocomplete="off"></label><div id="mpWorlds"></div><button id="mpSolo">Host a singleplayer world<small>With your base, ships and progress in it</small></button><div id="mpSoloL" hidden></div><button id="mpHostS">Host a new sandbox<small>Everything unlocked</small></button><button id="mpHostC">Host a new campaign<small>Everyone starts from scratch</small></button><label>Or join with a code<input id="mpCode" maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC123"></label><button id="mpJoin">Join</button><button id="mpKeyB">I have a player key</button><label id="mpKeyL" hidden>Player key, to continue from another device<input id="mpKey" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false"></label><small id="mpSay" role="status"></small><button id="mpBack">Back</button><small>Players connect directly to each other, so their computers can see each other’s internet address. Only play with people you know.</small>';
 menu.appendChild(box);const $=i=>document.getElementById(i),name=$('mpName'),code=$('mpCode'),tell=t=>$('mpSay').textContent=t;fillName(name);
 const run=async(text,job)=>{
  Net.name=Net.cleanName(name.value);try{localStorage.le_name=Net.name}catch(e){}const all=[...box.querySelectorAll('button,input')];all.forEach(b=>b.disabled=true);tell(text);
  try{await job(mode=>{if(!Net.host&&Net.wid)Net.noteWorld({id:Net.wid,mode:Net.mode,name:Net.worldName||'World',joined:true});go(mode=='sand',Net.server||Net.worldName)})}catch(e){console.warn(e);$('mpAsk')?.remove();tell(e.message);all.forEach(b=>b.disabled=false)}
 };
 $('mpKeyB').onclick=()=>{$('mpKeyB').hidden=true;$('mpKeyL').hidden=false;$('mpKey').focus()};$('mpKey').onkeydown=e=>{if(e.key=='Enter')$('mpJoin').click()};
 Net.ask=(text,yes,no)=>new Promise(done=>{
  tell(text);const row=document.createElement('div');row.id='mpAsk';for(const [t,v] of [[yes,true],[no,false]]){const b=document.createElement('button');b.textContent=t;b.onclick=()=>{row.remove();tell('Connecting…');done(v)};row.append(b)}$('mpSay').after(row);row.firstChild.focus();row.scrollIntoView({block:'nearest'})
 });
 const host=w=>run('Getting a code…',b=>{Net.solo=false;Net.wid=w.id;Net.worldName=w.name;return Net.startHost(w.mode,mode=>{Net.noteWorld(w);b(mode)})});
 // A world you play alone can be opened to friends. It keeps its one save, so everything you do together is there when you play alone again.
 const hostSolo=w=>run('Getting a code…',b=>{Net.solo=true;Net.wid=Net.soloWid(w);Net.worldName=w.name;Solo.id=w.id;Solo.name=w.name;return Net.startHost(w.mode,mode=>{Solo.note(w);b(mode)})});
 const mine=Solo.worlds();$('mpSolo').hidden=!mine.length;$('mpSolo').setAttribute('aria-expanded',false);$('mpSolo').onclick=()=>{
  const at=$('mpSoloL'),open=at.hidden;at.hidden=!open;$('mpSolo').setAttribute('aria-expanded',open);at.textContent='';if(!open)return;
  worldRows(at,Solo.worlds(),{about:worldAbout,play:w=>newest(tell,()=>hostSolo(Solo.worlds().find(o=>o.id===w.id&&o.mode===w.mode)||w))});const s=document.createElement('small');s.textContent='Pick the world to open. Friends start with a base of their own in it, and only you can open it again.';at.append(s)};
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
