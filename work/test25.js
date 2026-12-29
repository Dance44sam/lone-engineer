// Content mods: files, bad files, new parts in flight, switching off, and sharing. Run: node --experimental-websocket work/test25.js
const {launch,sleep}=require('./t.js');let bad=0;const ck=(n,ok,x='')=>{console.log((ok?'ok   ':'FAIL ')+n,x);if(!ok)bad++};
(async()=>{const B=await launch(),[a,b]=await Promise.all([B.page(),B.page()]);try{
 const add=(p,name,text)=>p.js(`(async()=>{const d=new DataTransfer();d.items.add(new File([${JSON.stringify(text)}],'${name}'));const i=document.getElementById('modF');i.files=d.files;await i.onchange();return document.getElementById('mpSay').textContent})()`);
 await a.js("document.getElementById('modB').click();0");const ex=require('fs').readFileSync(__dirname+'/../mods/example-mod.json','utf8');
 ck('example mod is added',/Example mod added$/.test(await add(a,'example-mod.json',ex)));
 ck('typing mistake is explained',/broken.json: The file has a typing mistake/.test(await add(a,'broken.json','{"name":"x",}')));
 ck('empty mod is refused',/does not add or change/.test(await add(a,'e.json','{"name":"x"}')));
 const evil={name:'<img src=x onerror=window.hacked=1>',parts:[{name:'constructor',type:'block'},{name:'__proto__',type:'block'},{name:'<b>x</b>',type:'tank',capacity:1e99,color:'red;}'},{name:'huge',type:'engine',thrust:1e9,cost:{iron:-5,nonsense:3},shape:Array(500).fill({is:'box',size:[1e9,1,1]})},{name:'wall',type:'block'}],change:{engine:{thrust:'9'},toString:{cost:{}}}};
 const said=await add(a,'evil.json',JSON.stringify(evil));const s=await a.js("(()=>{const m=Mods.stored().find(e=>e.mod.name!='Example mod').mod;return JSON.stringify([m.name,m.parts.map(p=>p.name),m.parts.find(p=>p.name=='huge')])})()").then(JSON.parse);ck('odd values are made safe',!/[<>]/.test(s[0])&&!s[1].includes('constructor')&&s[2].thrust==400&&s[2].shape.length==24&&s[2].shape[0].size[0]==4&&!s[2].cost.nonsense,JSON.stringify(s[1])+' '+said.slice(0,90));
 await a.shot('d-mods.jpg');await a.js("[...document.querySelectorAll('.mpWorld button')].find(b=>/img/.test(b.textContent)).click();document.getElementById('mpBack').click();0");
 // Host with the mod, a friend without it joins.
 const open=(p,n)=>p.js(`document.getElementById('mpb').click();document.getElementById('mpName').value='${n}';0`);await open(a,'Aino');await a.js("document.getElementById('mpHostS').click();0");await a.until('!!window.__ev',60000);const code=await a.js('Net.code');
 await open(b,'Bo');await b.js(`document.getElementById('mpCode').value='${code}';document.getElementById('mpJoin').click();0`);await b.until('!!window.__ev',60000);
 ck('mod is on for both',await a.ev("modsOn.join()")=='Example mod'&&await b.ev("modsOn.join()")=='Example mod');ck('friend keeps no mod files',await b.js("Mods.stored().length")==0);
 ck('numbers changed',await b.ev("PARTS.battery.iron==3&&engineSpec.engine.thrust==22"));ck('a Mods tab with the parts',await a.ev("craftTabs()[0]=='Mods'&&recipes().filter(i=>craftTabOf(i)=='Mods').length")==3);
 await a.until("!document.getElementById('loading')",15000);
 // Craft and fly a rocket made of modded parts.
 await a.ev("make1('beacon');make1('red tank');0");ck('crafting works',await a.ev("S.items.beacon")==1);
 await a.ev("(()=>{const x=pos.x+6,z=pos.z-6,y0=H(x,z);let y=y0;for(const id of ['hornet engine','red tank','guidance core','control lever','battery','antenna','nose']){const e=[id,x,y,z,0,0];S.placed.push(e);spawn(e);y+=partH(id)}const w=[ 'beacon',x+5,H(x+5,z),z,0,0];S.placed.push(w);spawn(w);yaw=-.75;pitch=.05})();0");await sleep(900);await a.shot('d-parts.jpg');
 const n0=await a.ev("S.placed.filter(e=>MOD_PARTS[e[0]]).length");
 await a.ev("launchPanel();0");await sleep(200);await a.ev("[...document.querySelectorAll('#smelt button')].find(b=>/^Launch/.test(b.textContent)).click();0");await sleep(400);ck('modded rocket is on the pad',await a.ev("fly&&fly.tank==90&&Math.abs(fly.burnRate-.8)<.01"),await a.ev("fly?fly.tank+' '+fly.accel.toFixed(1):''"));
 await a.ev('fly.throttle=1;0');await a.until("__ev(\"fly&&fly.phase=='Flight'&&fly.agl>25\")",30000,'lift off');ck('it flies',true);await sleep(700);ck('friend sees the modded parts',await b.ev("(()=>{const g=friendCraft()[0];let n=0;(g&&(g.model||g.obj||g.g))?.traverse?.(o=>{if(o.userData.id=='red tank')n++});return n})()")>=1);
 await a.ev('save()');ck('no errors',!a.errs.length&&!b.errs.length,a.errs[0]||b.errs[0]||'');
 // Switched off: things wait, then come back.
 await a.load();const off=on=>a.js(`(()=>{const L=Mods.stored();for(const e of L)e.on=${on}&&e.mod.name=='Example mod';Mods.keep(L);Net.worldKey})();0`);const again=async()=>{await open(a,'Aino');await a.js("document.querySelector('.mpWorld button').click();0");await a.until('!!window.__ev',60000)};
 await off(false);await again();const p=await a.ev("JSON.stringify([S.placed.some(e=>e[0]=='beacon'),S.parked?.placed.length,S.parked?.vehicles.length,S.items.beacon||0,vehicles.length])").then(JSON.parse);ck('without the mod its things wait',!p[0]&&p[1]>=1&&p[2]==1&&!p[3]&&!p[4],JSON.stringify(p));await a.ev('save()');
 await a.load();await off(true);await again();const q=await a.ev("JSON.stringify([S.placed.some(e=>e[0]=='beacon'),!!S.parked,S.items.beacon||0,vehicles.length])").then(JSON.parse);ck('with the mod they are back',q[0]&&!q[1]&&q[2]==1&&q[3]==1,JSON.stringify(q));
 ck('nothing ran from a mod',!await a.js('!!window.hacked'));ck('no errors at the end',!a.errs.length,a.errs[0]||'')}catch(e){console.log('STOPPED',e.message,a.errs.slice(0,2),b.errs.slice(0,2));bad++}
 console.log(bad?bad+' problems':'ALL OK');await B.stop();process.exit(bad?1:0)})();
