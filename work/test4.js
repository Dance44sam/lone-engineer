// The terminal server with real browser players.
const {launch,sleep}=require('./t.js'),{spawn}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path');let bad=0;const ck=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL','[server]',n,x===''?'':JSON.stringify(x))};
(async()=>{const data=fs.mkdtempSync(path.join(os.tmpdir(),'le-srv-'));let out='';
 const run=()=>{const s=spawn(process.execPath,[path.join(__dirname,'..','server','start.js'),'--no-update'],{env:{...process.env,LE_DATA:data},stdio:['pipe','pipe','pipe']});s.stdout.on('data',d=>out+=d);s.stderr.on('data',d=>out+=d);s.done=new Promise(r=>s.on('exit',r));return s};
 const said=async(re,ms=20000)=>{const end=Date.now()+ms;while(Date.now()<end){if(re.test(out))return true;await sleep(100)}return false};
 let s=run();const B=await launch();try{
 ck('server opens',await said(/Code: \w{6}/));const code=out.match(/Code: (\w{6})/)[1];const tell=c=>s.stdin.write(c+'\n');
 const join=async n=>{const p=await B.page();await p.js(`document.getElementById('mpb').click();document.getElementById('mpName').value='${n}';document.getElementById('mpCode').value='${code}';document.getElementById('mpJoin').click();0`);return p};
 const a=await join('Aino'),b=await join('Bo');await Promise.all([a,b].map(p=>p.until('!!window.__ev',60000,'join '+out)));await sleep(3500);
 ck('both joined',/Aino joined/.test(out)&&/Bo joined/.test(out));
 const ids=[await a.js('Net.id'),await b.js('Net.id')],see=(p,id)=>p.ev(`mateNow(Net.players.get(${id}))?.g.toArray()`);
 const g=await a.ev('globalAt(pos.x,py-1.7,pos.z).toArray()'),h=await see(b,ids[0]);ck('players see each other in the right place',h&&Math.hypot(...g.map((v,i)=>v-h[i]))<.1&&!!await see(a,ids[1]));
 const c=await Promise.all([a.ev('spaceClock'),b.ev('spaceClock')]);ck('same clock',Math.abs(c[0]-c[1])<.5,c);
 await a.js("Net.send({t:'chat',text:'moi kaikki',id:Net.id})");tell('say Hello from the server');tell('players');await sleep(900);
 ck('chat reaches player and terminal',await b.js("/Aino: moi kaikki/.test(document.getElementById('mpLog').textContent)")&&/Aino: moi kaikki/.test(out));ck('server message shown',await a.js("/Server: Hello from the server/.test(document.getElementById('mpLog').textContent)"));ck('players list',/walking · Earth/.test(out));
 tell('mode campaign');await sleep(300);ck('mode locked while playing',/Can’t change the mode/.test(out));
 for(const m of ['null','{"t":"p"}','[1]','not json','{"t":"chat","text":"\\u001b[31mred"}'])await a.js(`Net.up.dataChannel.send(new TextEncoder().encode(${JSON.stringify(m)}));0`);await sleep(500);ck('rubbish handled, no terminal colours injected',!/\x1b\[31mred/.test(out)&&await b.js('Net.players.size')==1);
 tell('max 2');await sleep(200);const d=await join('Late');await d.until("/full/.test(document.getElementById('mpSay').textContent)",30000,'full');ck('full server refuses',true);
 tell('kick bo');await sleep(1500);ck('kick works',await b.js('Net.lost')&&await a.js('Net.players.size')==0);
 await a.load();await sleep(1500);ck('leaving noticed',/Aino left/.test(out));
 // restart keeps code and time
 const t=await (async()=>{tell('stop');await s.done;return JSON.parse(fs.readFileSync(path.join(data,'server.json'))).clock})();ck('time saved',t>5,t);out='';s=run();ck('same code after restart',await said(new RegExp('Code: '+code)),out.slice(-300));
 await a.js("location.hash='join="+code+"';location.reload();0");await sleep(1500);await a.until("document.readyState=='complete'&&document.getElementById('mpCode')?.value=='"+code+"'",20000,'link fills code');ck('invite link fills in the code',true);
 await a.js("document.getElementById('mpJoin').click();0");await a.until('!!window.__ev',60000,'rejoin '+out);await sleep(1500);ck('time carried on',await a.ev('spaceClock')>t);await a.shot('s1.jpg');
 ck('no errors',!a.errs.length&&!b.errs.length,[...a.errs,...b.errs].slice(0,3))
 }catch(e){bad++;console.log('STOPPED [server]',e.message)}
 try{s.stdin.write('stop\n')}catch(e){}await Promise.race([s.done,sleep(4000)]);s.kill();await B.stop();if(bad)console.log(out.slice(-1500));fs.rmSync(data,{recursive:true,force:true});console.log('[server]',bad?bad+' problems':'ALL OK');process.exit(bad?1:0)})();
