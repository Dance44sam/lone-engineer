// Dots for craft, bloom, the standalone version without internet, and the server download. "standalone" runs it in that version.
const {launch,sleep}=require('./t.js'),fs=require('fs'),os=require('os'),path=require('path'),{spawn,execFileSync}=require('child_process'),own=process.argv[2]=='standalone',top=path.join(__dirname,'..');let bad=0;const ck=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',own?'[own]':'[web]',n,x===''?'':JSON.stringify(x).slice(0,600))};
const picture=async()=>{const B=await launch(own?path.join(top,'standalone'):undefined),p=await B.page();try{
 await p.js(`localStorage.le_opts='{"gfx":"beautiful","puffy":true,"sound":false,"weather":false}';document.getElementById('sand').click();0`);await p.until("!!window.__ev&&!document.getElementById('loading')",60000);await sleep(1500);
 const J=c=>p.ev('JSON.stringify((()=>{'+c+'})()??null)').then(JSON.parse);let r;
 r=await J("return [G.shade,picture.film.uniforms.glow.value]");ck('Beautiful has bloom',r[0]==2&&r[1]>.15,r);
 const dots=()=>J("const u=globalAt(pos.x,0,pos.z).normalize(),q=u.clone().multiplyScalar(R_EARTH+900);const o={id:'q',phase:'Flight',kind:'probe',p:q,set:[],parts:[]};vehicles.push(o);drawSkyDots();vehicles.pop();return {n:skyDots.geometry.drawRange.count,c:skyDots.geometry.attributes.color.array[0],size:skyDots.material.size}");
 const hi=await dots();ck('a craft in orbit is a small dot, far brighter than white',hi.n==1&&hi.c>8&&hi.size<6,hi);
 await p.ev("opts.gfx='fabulous';applyGfx();0");await sleep(900);r=await J("return [G.shade,picture.film.uniforms.glow.value]");ck('Fabulous keeps its softer glow',r[0]==1&&r[1]<.15,r);
 await p.ev("opts.gfx='low';opts.puffy=false;applyGfx();0");await sleep(900);const lo=await dots();ck(own?'the dot shines on Low too, as this version always draws bright light':'on Low the dot is plain white',lo.n==1&&(own?lo.c>8:lo.c>1&&lo.c<4),lo);ck('no errors',!p.errs.length,p.errs.slice(0,2));
}catch(e){ck('ran through',false,e.message+' '+(p.errs[0]||''))}await B.stop()};
// Opened straight from the folder with the network cut.
const offline=async()=>{const B=await launch(path.join(top,'standalone')),p=await B.page();try{
 await p.cmd('Network.enable');await p.cmd('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 await p.cmd('Page.navigate',{url:require('url').pathToFileURL(path.join(top,'standalone','index.html')).href});await p.until("location.protocol=='file:'&&typeof go=='function'",20000);p.errs.length=0;
 await p.js('go(true)');await p.until("!document.getElementById('menu')&&!document.getElementById('loading')&&!!localStorage.lone_sb",90000);ck('the standalone game starts and saves without internet',!p.errs.length,p.errs.slice(0,2));
 const r=await p.js("new Promise(r=>{const s=document.createElement('script');s.src='lib/peerjs.min.js';s.onload=()=>r(typeof Peer);s.onerror=()=>r('missing');document.head.append(s)})");ck('the library for playing with friends is in the folder',r=='function',r);
 ck('nothing in the folder points to an outside library',!['index.html','game.js'].some(f=>fs.readFileSync(path.join(top,'standalone',f),'utf8').includes('cdnjs')));
}catch(e){ck('ran through offline',false,e.message+' '+(p.errs[0]||''))}await B.stop()};
// The server zip, unpacked into an empty folder, gets its library by itself and goes online.
const server=async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'le pack ')),zip=path.join(dir,'s.zip');const list=execFileSync(process.execPath,[path.join(__dirname,'pack.js'),'server',zip],{encoding:'utf8'});
 ck('no settings, saves or libraries are packed',!/config|data|node_modules/.test(list),list.trim());
 if(process.platform=='win32')execFileSync('powershell.exe',['-NoProfile','-Command','Expand-Archive -LiteralPath $env:Z -DestinationPath $env:D'],{env:{...process.env,Z:zip,D:dir}});else execFileSync('unzip',['-q',zip,'-d',dir]);
 const at=path.join(dir,'Pickaxe to Orbit Server');let out='';const env={...process.env};delete env.LE_DATA;const s=spawn(process.execPath,[path.join(at,'server','start.js'),'--no-update'],{env,cwd:dir,windowsHide:true});for(const o of [s.stdout,s.stderr])o.on('data',d=>out+=d);const gone=new Promise(r=>s.on('exit',r)),said=async re=>{for(let i=0;i<900;i++){if(re.test(out))return true;await sleep(100)}return false};
 ck('the downloaded server starts and shows a code',await said(/Code: \w{6}/),out.slice(-300));ck('its settings are next to the starter',fs.existsSync(path.join(at,'server-config.txt')));s.stdin.write('stop\n');await Promise.race([gone,sleep(8000)]);if(s.exitCode==null)s.kill()};
(async()=>{await Promise.all(own?[picture(),offline()]:[picture(),server()]);console.log(bad?bad+' FAILED':'ALL OK');process.exit(bad?1:0)})();
