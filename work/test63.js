// A friend sees the name you give a craft, and a new name later. Run: node --experimental-websocket work/test63.js [standalone]
const {launch,sleep}=require('./t.js');let bad=0;const ck=(n,ok,x='')=>{console.log((ok?'ok   ':'FAIL ')+n,x);if(!ok)bad++};
(async()=>{const B=await launch(process.argv[2]);let a,b;try{[a,b]=await Promise.all([B.page(),B.page()]);
 await a.js("document.getElementById('mpb').click();document.getElementById('mpName').value='Aino';document.getElementById('mpHostS').click();0");await a.until('!!window.__ev',50000,'host');const code=await a.js('Net.code');
 await b.js(`document.getElementById('mpb').click();document.getElementById('mpName').value='Bo';document.getElementById('mpCode').value='${code}';document.getElementById('mpJoin').click();0`);await b.until('!!window.__ev',50000,'join');
 await a.ev("(()=>{let h=surfaceY(6,-8);for(const [id,n] of [['engine',1],['tank',1],['battery',1],['probe core',1]]){const e=[id,6,h,-8,0,0];h+=n;S.placed.push(e);spawn(e)}launchAt=objs[objs.length-1];launchPanel()})()");
 await a.js("(()=>{const i=document.getElementById('craftName');i.value='The Long Way Home 24';i.dispatchEvent(new Event('input'))})()");
 for(let i=0;i<3&&!await a.ev('!!fly');i++){await a.js("[...document.getElementById('smelt').querySelectorAll('button')].find(b=>/^(Launch|Press again)/.test(b.textContent))?.click();0");await sleep(250)}
 const sees=async n=>{for(let i=0;i<60;i++){if(await b.ev(`[...ghosts.values()].some(g=>g.short==${JSON.stringify(n)})`))return true;await sleep(250)}return false};
 ck('the friend sees the name, longer than a player name',await sees('The Long Way Home 24'),await b.ev("[...ghosts.values()].map(g=>g.short+' / '+g.name).join()"));
 await a.ev("renameCraft(fly,'Comet');0");ck('and the new name',await sees('Comet'),await b.ev("[...ghosts.values()].map(g=>g.short+' / '+g.name).join()"));ck('it is still one craft',await b.ev('[...ghosts.values()].filter(g=>g.set?.length).length')==1);
 ck('no errors',!a.errs.length&&!b.errs.length,a.errs[0]||b.errs[0]||'')}catch(e){ck('STOPPED '+e.message,false,a?.errs[0]||b?.errs[0]||'')}
 await B.stop();console.log(bad?bad+' FAILED':'ALL OK');process.exit(bad?1:0)})();
