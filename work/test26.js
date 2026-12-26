// Mods on the terminal server. Run: node --experimental-websocket work/test26.js
const {launch,sleep}=require('./t.js'),{spawn}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path');let bad=0;const ck=(n,ok,x='')=>{console.log((ok?'ok   ':'FAIL ')+n,x);if(!ok)bad++};
(async()=>{const data=fs.mkdtempSync(path.join(os.tmpdir(),'le-mod-')),dir=path.join(data,'server-mods');fs.mkdirSync(dir);fs.copyFileSync(path.join(__dirname,'../mods/example-mod.json'),path.join(dir,'a.json'));fs.writeFileSync(path.join(dir,'b.json'),'{oops');
 // A big mod has to arrive in several pieces.
 fs.writeFileSync(path.join(dir,'c.json'),JSON.stringify({name:'Big mod',parts:Array.from({length:40},(_,i)=>({name:'piece '+i,type:'frame',shape:Array(12).fill({is:'box',size:[.5,.5,.5],at:[0,.5,0],color:'#aabbcc'})}))}));
 let out='';const s=spawn(process.execPath,[path.join(__dirname,'../server/start.js'),'--no-update'],{env:{...process.env,LE_DATA:data},stdio:['pipe','pipe','pipe']});s.stdout.on('data',d=>out+=d);s.stderr.on('data',d=>out+=d);const done=new Promise(r=>s.on('exit',r));const B=await launch();try{
 for(let i=0;i<200&&!/Code: \w{6}/.test(out);i++)await sleep(100);const code=out.match(/Code: (\w{6})/)[1],p=await B.page();
 await p.js("localStorage.le_mods=JSON.stringify([{on:true,mod:{name:'Mine',parts:[{name:'my part',type:'block'}]}}]);0");
 await p.js(`document.getElementById('mpb').click();document.getElementById('mpName').value='Aino';document.getElementById('mpCode').value='${code}';document.getElementById('mpJoin').click();0`);await p.until('!!window.__ev',60000,'join '+out);
 ck('server mods arrive',await p.ev("modsOn.join()")=='Example mod,Big mod');ck('own mods are off there',!await p.ev("'my part' in PARTS"));ck('broken mod is skipped and named',/Skipped the mod b\.json/.test(out));ck('all parts of the big mod',await p.ev("Object.keys(MOD_PARTS).length")==43);ck('no errors',!p.errs.length,p.errs[0]||'');
 }catch(e){console.log('STOPPED',e.message,out.slice(-300));bad++}
 s.stdin.write('stop\n');await Promise.race([done,sleep(8000)]);if(s.exitCode==null)s.kill();await B.stop();fs.rmSync(data,{recursive:true,force:true});console.log(bad?bad+' problems':'ALL OK');process.exit(bad?1:0)})();
