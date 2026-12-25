// Play with friends: pick a name, then host or join. A link ending in #join=CODE opens this with the code filled in.
const invite=()=>(location.hash.match(/^#join=([A-Za-z0-9]{6})$/)||[])[1]||'';
document.getElementById('mpb').onclick=()=>{
 const menu=document.getElementById('menu'),old=[...menu.children].slice(1),box=document.createElement('div');old.forEach(e=>e.style.display='none');box.id='mpMenu';
 box.innerHTML='<label>Your name<input id="mpName" maxlength="16" autocomplete="off"></label><button id="mpHostS">Host a sandbox<small>Everything unlocked</small></button><button id="mpHostC">Host a campaign<small>Everyone starts from scratch</small></button><label>Or join with a code<input id="mpCode" maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC123"></label><button id="mpJoin">Join</button><small id="mpSay" role="status"></small><button id="mpBack">Back</button><small>Players connect directly to each other, so their computers can see each other’s internet address. Only play with people you know.</small>';
 menu.appendChild(box);const $=i=>document.getElementById(i),name=$('mpName'),code=$('mpCode'),tell=t=>$('mpSay').textContent=t;try{name.value=localStorage.le_name||''}catch(e){}
 const run=async(text,job)=>{
  Net.name=Net.cleanName(name.value);try{localStorage.le_name=Net.name}catch(e){}const all=[...box.querySelectorAll('button,input')];all.forEach(b=>b.disabled=true);tell(text);
  try{await job(mode=>go(mode=='sand'))}catch(e){console.warn(e);tell(e.message);all.forEach(b=>b.disabled=false)}
 };
 $('mpHostS').onclick=()=>run('Getting a code…',b=>Net.startHost('sand',b));$('mpHostC').onclick=()=>run('Getting a code…',b=>Net.startHost('camp',b));
 $('mpJoin').onclick=()=>run('Connecting…',b=>Net.join(code.value,b));code.onkeydown=e=>{if(e.key=='Enter')$('mpJoin').click()};
 $('mpBack').onclick=()=>{box.remove();old.forEach(e=>e.style.display='')};code.value=invite().toUpperCase();(name.value?code.value?$('mpJoin'):code:name).focus()
};
if(invite())document.getElementById('mpb').click();
