// Test helper: drives Edge without a window. Each player gets a fully separate browser profile.
const {spawn}=require('child_process'),http=require('http'),fs=require('fs'),path=require('path'),os=require('os');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
exports.sleep=sleep;
const {kits}=require('./kits.js'),KIT=/\b(STARTER|SOUNDER|PLANE_KIT|BOAT_KIT|starterCost|orbitalReady|soundingReady|build(Stack|Starter|Sounder|Spaceplane|Boat))\b/;
exports.launch=async file=>{
 file=file||process.env.LE_FILE;
 // A folder is a version in several files, which are served as they are.
 const root=file&&fs.statSync(file).isDirectory()?file:'',hook=t=>t.replace("ui();\n$('mb').onclick=","window.__ev=c=>eval(c);ui();\n$('mb').onclick="),types={'.js':'text/javascript','.css':'text/css'};if(root)file=path.join(root,'index.html');
 const html=fs.readFileSync(file||path.join(__dirname,'..','Lone Engineer Orbital.html'),'utf8').replace("ui();\n$('mb').onclick=","window.__ev=c=>eval(c);ui();\n$('mb').onclick=");
 if(!root&&!html.includes('__ev'))throw new Error('no hook');
 // Most tests start the first sandbox or campaign at once. The menu has no buttons for that any more, so hidden ones are added here.
 const quick=h=>/id="sand"/.test(h)?h:h.replace('</body>',()=>"<script>for(const [id,sb] of [['sand',true],['camp',false]]){const b=document.createElement('button');b.id=id;b.hidden=true;b.onclick=()=>{Solo.id=Solo.name='';go(sb)};document.getElementById('menu').append(b)}</script></body>");
 const srv=http.createServer((q,a)=>{if(q.url=='/menu.jpg'){a.setHeader('content-type','image/jpeg');return a.end(fs.readFileSync(path.join(__dirname,'..','menu.jpg')))}a.setHeader('content-type','text/html; charset=utf-8');const f=root&&q.url!='/'&&path.join(root,path.normalize(q.url.split('?')[0]).replace(/^[\\/.]+/,''));if(f&&fs.existsSync(f)){a.setHeader('content-type',(types[path.extname(f)]||'application/octet-stream')+'; charset=utf-8');return a.end(path.basename(f)=='game.js'?hook(fs.readFileSync(f,'utf8')):fs.readFileSync(f))}a.end(q.url=='/'?quick(html):'')});await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 const url='http://localhost:'+srv.address().port+'/',dir=fs.mkdtempSync(path.join(os.tmpdir(),'le-test-'));
 const edge=spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',['--headless=new','--mute-audio','--remote-debugging-port=0','--user-data-dir='+dir,'--no-first-run','--enable-unsafe-swiftshader','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--window-size=960,540','about:blank'],{stdio:['ignore','ignore','pipe']});
 const ws=await new Promise((ok,no)=>{let b='';edge.stderr.on('data',d=>{b+=d;const m=b.match(/ws:\/\/\S+/);if(m)ok(new WebSocket(m[0]))});setTimeout(()=>no(new Error('Edge did not start '+b)),20000)});
 await new Promise(r=>ws.onopen=r);let n=0;const wait=new Map(),pages=new Map();
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const w=wait.get(m.id);wait.delete(m.id);m.error?w[1](new Error(m.error.message)):w[0](m.result);return}
  const p=pages.get(m.sessionId);if(!p)return;if(m.method=='Runtime.exceptionThrown')p.errs.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);if(m.method=='Runtime.consoleAPICalled'&&['error','warning'].includes(m.params.type))p.logs.push(m.params.args.map(a=>a.value||a.description).join(' ').slice(0,1200))};
 const cmd=(method,params={},sessionId)=>new Promise((ok,no)=>{const id=++n;wait.set(id,[ok,no]);ws.send(JSON.stringify({id,method,params,sessionId}))});
 const page=async()=>{
  const {browserContextId}=await cmd('Target.createBrowserContext'),{targetId}=await cmd('Target.createTarget',{url:'about:blank',browserContextId,width:960,height:540}),{sessionId}=await cmd('Target.attachToTarget',{targetId,flatten:true});
  const p={errs:[],logs:[],cmd:(m,a)=>cmd(m,a,sessionId)};pages.set(sessionId,p);
  p.js=async c=>{const r=await p.cmd('Runtime.evaluate',{expression:c,returnByValue:true,awaitPromise:true,userGesture:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
  p.ev=async c=>{if(KIT.test(c))await p.js('window.buildBoat||__ev('+JSON.stringify(kits)+');0');return p.js('__ev('+JSON.stringify(c)+')')};
  p.until=async(c,ms=30000,what=c)=>{const end=Date.now()+ms;while(Date.now()<end){try{if(await p.js(c))return true}catch(e){}await sleep(150)}throw new Error('waited too long: '+what)};
  p.key=async(code,key,ms=60,text)=>{const b={code,key,windowsVirtualKeyCode:code.startsWith('Key')?code.charCodeAt(3):{Enter:13,Escape:27,Period:190,Comma:188,Space:32}[code]||0};await p.cmd('Input.dispatchKeyEvent',{type:'keyDown',text,...b});await sleep(ms);await p.cmd('Input.dispatchKeyEvent',{type:'keyUp',...b})};
  p.type=t=>p.cmd('Input.insertText',{text:t});
  p.shot=async f=>{const r=await p.cmd('Page.captureScreenshot',{format:'jpeg',quality:80});fs.writeFileSync(path.join(__dirname,f),Buffer.from(r.data,'base64'))};
  p.load=async()=>{await p.cmd('Page.navigate',{url});await p.until("document.readyState=='complete'&&!!document.getElementById('camp')")};
  await p.cmd('Runtime.enable');await p.cmd('Page.enable');await p.load();return p
 };
 return {page,cmd,dir,stop:async()=>{try{await cmd('Browser.close')}catch(e){}srv.close();await sleep(800);try{fs.rmSync(dir,{recursive:true,force:true})}catch(e){}}}
};
