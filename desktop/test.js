// Starts the real app, hidden and without the internet. Run: node --experimental-websocket desktop/test.js [path of a finished app]
const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const APP=process.argv[2],exe=APP||path.join(__dirname,'node_modules/electron/dist/electron.exe'),saves=fs.mkdtempSync(path.join(os.tmpdir(),'le-desk-'));let bad=0,log='';const ck=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,x===''?'':JSON.stringify(x).slice(0,400))};
const env={...process.env,LE_TEST_SAVES:saves};delete env.ELECTRON_RUN_AS_NODE;
async function start(){
 const port=20000+Math.random()*20000|0,p=spawn(exe,[...(APP?[]:[__dirname]),'--remote-debugging-port='+port,'--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1','--mute-audio',...(process.env.CI?['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-gpu-watchdog','--enable-logging=stderr']:[])],{env,stdio:['ignore','ignore','pipe']});let said='';p.stderr.on('data',d=>{said=(said+d).slice(-3000);log+=String(d).split('\n').filter(l=>l&&!/dbus/.test(l)).slice(0,40).join('\n')+'\n'});p.on('exit',c=>{p.gone=true;said+='\nended with '+c});let t;
 for(let i=0;i<120&&!t;i++){await sleep(200);try{t=(await (await fetch('http://127.0.0.1:'+port+'/json')).json()).find(t=>t.type=='page')}catch(e){}}if(!t)throw Error('The app did not start: '+said);
 const ws=new WebSocket(t.webSocketDebuggerUrl),wait=new Map(),errs=[];await new Promise(r=>ws.onopen=r);let n=0;ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){wait.get(m.id)(m);wait.delete(m.id)}else if(m.method=='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)};
 const cmd=(method,params={})=>new Promise(ok=>{const id=++n;wait.set(id,ok);ws.send(JSON.stringify({id,method,params}))}),js=async c=>{const r=(await cmd('Runtime.evaluate',{expression:c,returnByValue:true,awaitPromise:true,userGesture:true})).result;if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
 const until=async(c,ms=40000)=>{const end=Date.now()+ms;while(Date.now()<end){try{if(await js(c))return true}catch(e){}await sleep(200)}throw Error('waited too long: '+c)};await cmd('Runtime.enable');await until("document.readyState=='complete'&&!!document.getElementById('newB')");
 return {p,cmd,js,until,errs,url:t.url,close:async()=>{cmd('Browser.close');for(let i=0;i<50&&!p.gone;i++)await sleep(100);if(!p.gone)p.kill();return p.gone}}
}
(async()=>{let a;try{
 a=await start();ck('the game opens without the internet',await a.js("typeof THREE=='object'&&THREE.REVISION=='128'"),a.url);
 ck('the page has no reach into the computer',await a.js("typeof require=='undefined'&&typeof process=='undefined'&&typeof module=='undefined'"));
 ck('files outside the game are not handed out',await a.js("Promise.all(['../main.js','%2e%2e/package.json','..%5cmain.js','lib/../../main.js','package.json'].map(u=>fetch('lone://game/'+u).then(r=>r.status==404,()=>true))).then(L=>L.every(Boolean))"));
 ck('the library for playing with friends is inside',await a.js("fetch('lone://game/game.js').then(r=>r.text()).then(t=>!t.includes('cdnjs')&&t.includes('lib/peerjs.min.js')).then(async k=>k&&(await fetch('lone://game/lib/peerjs.min.js')).ok)"));
 ck('camera and microphone are refused',await a.js("navigator.mediaDevices.getUserMedia({video:true,audio:true}).then(()=>false,()=>true)"));
 await a.js("window.open('http://example.com');location.href='https://example.invalid/';0").catch(()=>{});await sleep(700);ck('the window never leaves the game',(await a.js('location.href')).startsWith('lone://game/'));
 // GitHub's computers have no graphics card and draw on the processor, so they get the lightest picture.
 if(process.env.CI)await a.js("opts.gfx='custom';opts.own={...GFX.low,res:.5};opts.puffy=false;opts.weather=false;keepOpts();pickGfx();0");
 await a.js("document.getElementById('newB').click();document.getElementById('wName').value='Desk world';document.getElementById('wMake').click();0");await a.until("document.querySelectorAll('#inv span').length>0&&!document.getElementById('loading')&&!document.getElementById('menu')?.offsetParent");await sleep(2500);
 // A computer without a graphics card needs a while for its first picture.
 let shot;const t0=Date.now();do{shot=await a.cmd('Page.captureScreenshot',{format:'jpeg',quality:80});if(shot.result.data.length>30000)break;await sleep(1000)}while(Date.now()-t0<60000);const took=[shot.result.data.length,Date.now()-t0];fs.writeFileSync(path.join(__dirname,'../work/desk.jpg'),Buffer.from(shot.result.data,'base64'));
 let r=await a.js("({w:innerWidth,h:innerHeight,gl:(()=>{const g=document.createElement('canvas').getContext('webgl2'),x=g&&g.getExtension('WEBGL_debug_renderer_info');return x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):''})(),chips:document.querySelectorAll('#inv span').length})");ck('a world starts and is drawn',r.chips>0&&shot.result.data.length>30000,{...r,took});
 const second=spawn(exe,[...(APP?[]:[__dirname])],{env,stdio:'ignore'});let quit=false;second.on('exit',()=>quit=true);for(let i=0;i<60&&!quit;i++)await sleep(100);if(!quit)second.kill();ck('it never opens twice with the same saves',quit);
 // Something done right before closing has to be there afterwards.
 await a.js("localStorage.le_desk_mark='kept';0");ck('no errors',!a.errs.length,a.errs[0]||'');ck('it closes',await a.close());
 a=await start();r=await a.js("({w:document.getElementById('contB').textContent,shown:document.getElementById('contB').offsetParent!=null})");ck('the last moment before closing is kept',await a.js("localStorage.le_desk_mark")=='kept');ck('the world is there after a restart',/Desk world/.test(r.w)&&r.shown,r);ck('the size of the window is kept',fs.existsSync(path.join(saves,'window.json')));
 await a.close()
}catch(e){bad++;console.log('STOPPED',e.message);try{await a?.close()}catch(e){}}
await sleep(500);try{fs.rmSync(saves,{recursive:true,force:true})}catch(e){}if(bad)console.log(log.slice(0,9000));console.log(bad?bad+' FAILED':'ALL OK');process.exit(bad?1:0)})()
