// Worlds hosted from the menu, and loading screens. Run: node --experimental-websocket work/test23.js
const {launch,sleep}=require('./t.js');let bad=0;const ck=(n,ok,x='')=>{console.log((ok?'ok   ':'FAIL ')+n,x);if(!ok)bad++};
(async()=>{const B=await launch(),[a,b]=await Promise.all([B.page(),B.page()]);try{
 // An older hosted world is still there, as the first one.
 await a.js(`localStorage.lone_mp_sb=JSON.stringify({marker:'old',placed:[],items:{},inv:{wood:1,stone:1}});0`);
 const open=async(p,n)=>{await p.js(`document.getElementById('mpb').click();document.getElementById('mpName').value='${n}';0`)};
 const rows=p=>p.js(`JSON.stringify([...document.querySelectorAll('.mpWorld')].map(r=>r.firstChild.textContent))`).then(JSON.parse);
 await open(a,'Aino');let r=await rows(a);ck('the old world is listed',r.length==1&&/^Sandbox/.test(r[0]),JSON.stringify(r));
 await a.js("document.querySelector('.mpWorld button').click();0");
 await a.until("!!document.getElementById('loading')",30000,'loading screen');const t=await a.js("document.querySelector('#loading p').textContent+'|'+document.querySelector('#loading h1').textContent");ck('loading screen with a tip',/^Tip: .{20,}\|Sandbox/.test(t),t);await a.shot('w-load.jpg');
 await a.until('!!window.__ev',60000);ck('the old save is used',await a.ev('S.marker')=='old'&&await a.ev('KEY')=='lone_mp_sb');await a.until("!document.getElementById('loading')",15000,'loading ends');ck('loading screen goes away',true);
 await a.ev("save()");await a.load();
 // A second world.
 await open(a,'Aino');await a.js("document.getElementById('mpHostS').click();0");await a.until('!!window.__ev',60000);const key=await a.ev('KEY');ck('a new world has its own save',/^lone_mp_w[a-z0-9]{8}_sb$/.test(key)&&!await a.ev('S.marker'),key);
 const code=await a.js('Net.code');await a.ev("S.marker='two';save();0");
 await open(b,'Bo');await b.js(`document.getElementById('mpCode').value='${code}';document.getElementById('mpJoin').click();0`);await b.until('!!window.__ev',60000);ck('a friend keeps separate progress for it',await b.ev('KEY')==key);await b.ev("S.marker='bo';save();0");
 await b.load();await open(b,'Bo');r=await rows(b);ck('listed for the friend too',r.length==1&&/Sandbox 2/.test(r[0]),JSON.stringify(r));
 await a.load();await open(a,'Aino');r=await rows(a);ck('both worlds are listed, newest first',r.length==2&&/^Sandbox 2/.test(r[0]),JSON.stringify(r));await a.shot('w-list.jpg');
 // Rename and delete.
 await a.js("[...document.querySelectorAll('.mpWorld')][0].querySelectorAll('.mpSmall')[0].click();const i=document.querySelector('.mpWorld input');i.value='Moon <b>base</b>';i.blur();0");r=await rows(a);ck('rename',/^Moon <b>base/.test(r[0])&&!await a.js("!!document.querySelector('.mpWorld b')"),r[0]);
 await a.js("[...document.querySelectorAll('.mpWorld')][1].querySelectorAll('.mpSmall')[1].click();0");ck('one press does not delete',await a.js("!!localStorage.lone_mp_sb"));await a.js("[...document.querySelectorAll('.mpWorld')][1].querySelectorAll('.mpSmall')[1].click();0");r=await rows(a);ck('two presses delete only that world',r.length==1&&!await a.js("!!localStorage.lone_mp_sb")&&await a.js(`!!localStorage['${key}']`));
 // Damaged list.
 await a.js("localStorage.le_worlds='[{\"id\":\"../x\",\"mode\":\"sand\"},5,null]';0");await a.load();await open(a,'Aino');ck('a damaged list does no harm',(await rows(a)).length==0);
 // Single player is untouched and also has a loading screen.
 await a.load();await a.js("document.getElementById('camp').click();0");ck('single player loading screen',await a.js("document.querySelector('#loading h1').textContent")=='Campaign');await a.until('!!window.__ev',40000);ck('single player keeps its own save',await a.ev('KEY')=='lone');await a.until("!document.getElementById('loading')",15000);await sleep(300);await a.shot('w-play.jpg');
 ck('no errors',!a.errs.length&&!b.errs.length,a.errs[0]||b.errs[0]||'')}catch(e){console.log('STOPPED',e.message,a.errs.slice(0,2),b.errs.slice(0,2));bad++}
 console.log(bad?bad+' problems':'ALL OK');await B.stop();process.exit(bad?1:0)})();
