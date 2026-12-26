// Play with friends: pick a name, then host or join. A link ending in #join=CODE opens this with the code filled in.
const invite=()=>(location.hash.match(/^#join=([A-Za-z0-9]{6})$/)||[])[1]||'';
document.getElementById('mpb').onclick=()=>{
 const menu=document.getElementById('menu'),old=[...menu.children].slice(1),box=document.createElement('div');old.forEach(e=>e.style.display='none');box.id='mpMenu';
 box.innerHTML='<label>Your name<input id="mpName" maxlength="16" autocomplete="off"></label><div id="mpWorlds"></div><button id="mpHostS">Host a new sandbox<small>Everything unlocked</small></button><button id="mpHostC">Host a new campaign<small>Everyone starts from scratch</small></button><label>Or join with a code<input id="mpCode" maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC123"></label><button id="mpJoin">Join</button><button id="mpKeyB">I have a player key</button><label id="mpKeyL" hidden>Player key, to continue from another device<input id="mpKey" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false"></label><small id="mpSay" role="status"></small><button id="mpBack">Back</button><small>Players connect directly to each other, so their computers can see each other’s internet address. Only play with people you know.</small>';
 menu.appendChild(box);const $=i=>document.getElementById(i),name=$('mpName'),code=$('mpCode'),tell=t=>$('mpSay').textContent=t;try{name.value=localStorage.le_name||''}catch(e){}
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
 const when=t=>{if(!t)return 'saved earlier';const d=Math.floor((Date.now()-t)/864e5);return d<1?'played today':d==1?'played yesterday':'played '+d+' days ago'};
 const list=()=>{
  const at=$('mpWorlds'),L=Net.worlds();at.textContent='';
  for(const joined of [false,true]){const W=L.filter(w=>w.joined===joined);if(!W.length)continue;const h=document.createElement('b');h.textContent=joined?'Your progress in friends’ worlds':'Your worlds';at.append(h);
   for(const w of W){const row=document.createElement('div'),go_=document.createElement(joined?'span':'button'),more=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>f(b);b.className='mpSmall';b.setAttribute('aria-label',t+' '+w.name);row.append(b)};row.className='mpWorld';
    go_.textContent=w.name;const s=document.createElement('small');s.textContent=(w.mode=='sand'?'Sandbox':'Campaign')+' · '+when(w.time);go_.append(s);if(!joined)go_.onclick=()=>host(w);row.append(go_);
    if(!joined)more('Rename',()=>{const i=document.createElement('input');i.maxLength=24;i.value=w.name;i.setAttribute('aria-label','New name');go_.replaceWith(i);i.select();let end=false;const done=ok=>{if(end)return;end=true;if(ok){const L=Net.worlds(),o=L.find(o=>o.id===w.id&&o.mode===w.mode);if(o){o.name=Net.cleanText(i.value).slice(0,24)||w.name;Net.keepWorlds(L)}}list()};i.onblur=()=>done(true);i.onkeydown=e=>{if(e.key=='Enter')done(true);if(e.key=='Escape')done(false)}});
    let armed=0;more('Delete',b=>{if(performance.now()-armed>3000||!armed){armed=performance.now();b.textContent='Sure?';setTimeout(()=>{if(b.isConnected)b.textContent='Delete'},3000);return}Net.dropWorld(w);list();tell(w.name+' was deleted')});at.append(row)}}
 };list();
 $('mpJoin').onclick=()=>run('Connecting…',b=>Net.join(code.value,b,$('mpKey').value));code.onkeydown=e=>{if(e.key=='Enter')$('mpJoin').click()};
 $('mpBack').onclick=()=>{box.remove();old.forEach(e=>e.style.display='')};code.value=invite().toUpperCase();(name.value?code.value?$('mpJoin'):code:name).focus({preventScroll:!code.value});if(!code.value)menu.scrollTop=0
};
if(invite())document.getElementById('mpb').click();

// Mods: add files, switch them on and off, remove them.
document.getElementById('modB').onclick=()=>{
 const menu=document.getElementById('menu'),old=[...menu.children].slice(1).filter(e=>e.style.display!='none'),box=document.createElement('div');old.forEach(e=>e.style.display='none');box.id='mpMenu';
 box.innerHTML='<div id="mpWorlds"></div><input id="modF" type="file" accept=".json,application/json" multiple hidden><button id="modAdd">Add a mod file</button><button id="modEx" class="mpSmall">Save an example mod with parts</button><button id="modEp" class="mpSmall">Save an example mod with planets</button><small id="mpSay" role="status"></small><button id="mpBack">Back</button><small>Mods add parts and planets, and change numbers. They cannot run programs. Friends who join you get your mods for that world.</small>';menu.appendChild(box);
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
const saveKeys=()=>Object.keys(localStorage).filter(k=>/^(lone|le)(_[a-z0-9_]+)?$/i.test(k)&&!/_revert$/.test(k));
document.getElementById('savB').onclick=()=>{
 const menu=document.getElementById('menu'),old=[...menu.children].slice(1).filter(e=>e.style.display!='none'),box=document.createElement('div');old.forEach(e=>e.style.display='none');box.id='mpMenu';
 box.innerHTML='<button id="svOut">Save everything to a file</button><button id="svIn">Load from a file</button><input id="svF" type="file" accept=".json,application/json" hidden><small id="mpSay" role="status"></small><button id="mpBack">Back</button><small>The file holds your worlds, settings, mods and player keys. Anyone who has it can play as you on servers, so keep it to yourself.</small>';menu.appendChild(box);
 const $=i=>document.getElementById(i),tell=t=>$('mpSay').textContent=t;let ready=null;
 $('svOut').onclick=()=>{const keys=saveKeys();if(!keys.length)return tell('There is nothing to save yet');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({game:'lone-engineer',v:1,data:Object.fromEntries(keys.map(k=>[k,localStorage[k]]))})],{type:'application/json'}));a.download='lone-engineer-saves.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);tell('Saved to lone-engineer-saves.json')};
 $('svIn').onclick=()=>{
  if(!ready)return $('svF').click();
  // Everything or nothing: if it does not fit, what was here before comes back.
  const before=Object.fromEntries(Object.keys(ready).map(k=>[k,localStorage.getItem(k)]));
  try{for(const [k,v] of Object.entries(ready))localStorage.setItem(k,v);tell('Loaded. Go back and choose your world')}catch(e){for(const k in before)localStorage.removeItem(k);for(const [k,v] of Object.entries(before))if(v!=null)localStorage.setItem(k,v);tell('This browser has no room for it, so nothing was changed')}
  ready=null;$('svIn').textContent='Load from a file'};
 $('svF').onchange=async()=>{const f=$('svF').files[0];if(!f)return;try{
   if(f.size>3e7)throw 0;const o=JSON.parse(await f.text());if(o.game!='lone-engineer'||!o.data||typeof o.data!='object')throw 0;
   ready={};for(const [k,v] of Object.entries(o.data))if(/^(lone|le)(_[a-z0-9_]+)?$/i.test(k)&&typeof v=='string'){if(k!='le_name'&&!/_rev$/.test(k))JSON.parse(v);ready[k]=v}
   const n=Object.keys(ready).filter(k=>/^lone/.test(k)).length,over=Object.keys(ready).filter(k=>/^lone/.test(k)&&localStorage.getItem(k)!=null).length;
   tell(n+(n==1?' world':' worlds')+' in the file.'+(over?' '+over+' of them will replace the one you have here.':''));$('svIn').textContent='Press again to load'
  }catch(e){ready=null;tell('That is not a save file of this game')}$('svF').value=''};
 $('mpBack').onclick=()=>{box.remove();old.forEach(e=>e.style.display='')}
};
