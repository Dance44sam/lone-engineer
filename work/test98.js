// Hosting a singleplayer world: one save, played alone or with friends. "standalone" runs it in that version.
const {launch,sleep}=require('./t.js'),path=require('path'),own=process.argv[2]=='standalone';let bad=0;const ck=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',own?'[own]':'[web]',n,x===''?'':JSON.stringify(x).slice(0,500))};
(async()=>{const B=await launch(own?path.join(__dirname,'../standalone'):undefined);try{const [a,b]=await Promise.all([B.page(),B.page()]),J=(p,c)=>p.ev('JSON.stringify((()=>{'+c+'})()??null)').then(JSON.parse),in_=p=>p.until("!!window.__ev&&!document.getElementById('loading')",60000);let r;
 for(const p of [a,b])await p.js(`localStorage.le_opts='{"gfx":"low","sound":false}';0`);
 const PUT="const put=(id,x,z)=>{const e=[id,x,H(x,z),z,0,here];S.placed.push(e);spawn(e)};";
 ck('with no worlds there is nothing to host',await a.js("document.getElementById('mpb').click();const h=document.getElementById('mpSolo').hidden;document.getElementById('mpBack').click();h"));
 // An old first campaign (without an id) and a named one.
 for(const [name,how] of [['Campaign',"document.getElementById('camp').click()"],['Home base',"document.getElementById('newB').click();document.getElementById('wName').value='Home base';document.getElementById('wMake').click()"]]){
  await a.load();await a.js(how+';0');await in_(a);await J(a,PUT+"S.inv.iron=77;S.t=5;put('chest',pos.x+6,pos.z);save()");
 }
 const host=async name=>{await a.load();await a.js(`document.getElementById('mpb').click();document.getElementById('mpName').value='Host';document.getElementById('mpSolo').click();0`);
  const rows=await a.js("[...document.querySelectorAll('#mpSoloL .mpWorld')].map(e=>[e.textContent,e.querySelectorAll('button').length])");
  await a.js(`[...document.querySelectorAll('#mpSoloL .mpWorld button')].find(b=>b.textContent.startsWith('${name}')).click();0`);await in_(a);return {rows,code:await a.js('Net.code'),wid:await a.js('Net.wid')}};
 const join=async code=>{await b.load();await b.js(`document.getElementById('mpb').click();document.getElementById('mpName').value='Pal';document.getElementById('mpCode').value='${code}';document.getElementById('mpJoin').click();0`);await in_(b)};
 for(const [name,key] of [['Campaign','lone'],['Home base','']]){
  const h=await host(name),K=key||'lone_w'+h.wid;ck(name+': both worlds are offered, with nothing to delete by accident',h.rows.length==2&&h.rows.every(x=>x[1]==1),h.rows);
  r=await J(a,"return {on:Net.on,key:KEY,iron:S.inv.iron,t:S.t,chest:S.placed.filter(e=>e[0]=='chest').length}");ck(name+': it opens with your own progress',r.on&&r.key==K&&r.iron==77&&r.t==5&&r.chest==1,r);
  await join(h.code);await b.until("__ev('[...Net.players.values()].length')==1",20000);r=await J(b,"return {iron:S.inv.iron||0,t:S.t||0,key:KEY}");ck(name+': a friend starts fresh, with a save of their own',r.iron==0&&r.t==0&&r.key=='lone_mp_w'+h.wid,r);
  await b.until("__ev('mates.size')>0",20000);await J(b,"S.inv.stone=31;save()");await J(a,PUT+"S.inv.gold=12;put('block',pos.x-7,pos.z);save()");await sleep(400);
  await a.load();await a.js(`Solo.play(Solo.worlds().find(w=>w.name=='${name}'));0`);await in_(a);
  r=await J(a,"return {on:Net.on,key:KEY,gold:S.inv.gold,block:S.placed.filter(e=>e[0]=='block').length,quick:quickOn(),worlds:Solo.worlds().length,mp:Net.worlds().filter(w=>!w.joined).length}");ck(name+': played alone again, everything from the shared game is there',!r.on&&r.key==K&&r.gold==12&&r.block==1&&r.quick&&r.worlds==2&&r.mp==0,r);await J(a,'save()');
  const again=await host(name);await join(again.code);r=await J(b,"return S.inv.stone");ck(name+': hosted again, the friend carries on',again.wid==h.wid&&again.code!=h.code&&r==31,[h.wid,again.wid,r])
 }
 // A world made for friends is still a world of its own.
 await a.load();await a.js("document.getElementById('mpb').click();document.getElementById('mpHostS').click();0");await in_(a);r=await J(a,"return [KEY,Net.solo,Object.keys(S.inv).length>0]");ck('a new shared world still has its own save',r[0]=='lone_mp_sb'&&!r[1],r);
 ck('no errors',!a.errs.length&&!b.errs.length,[...a.errs,...b.errs].slice(0,2))}catch(e){ck('ran through',false,e.message)}await B.stop();console.log(bad?bad+' FAILED':'ALL OK');process.exit(bad?1:0)})();
