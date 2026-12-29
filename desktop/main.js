// Pickaxe to Orbit as a desktop app. It shows the files of the standalone version in a window of its own.
// The page is kept shut in: it gets no access to the computer beyond what any web page has.
const {app,BrowserWindow,Menu,protocol,session,screen}=require('electron'),fs=require('fs'),path=require('path');
const GAME=path.join(__dirname,'game'),HOME='lone://game/',LIBS=['three.min.js','peerjs.min.js'];
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.png':'image/png'};
// Tests use saves of their own and a window that stays hidden.
// The saves stay in the folder from when the game was called Lone Engineer.
const TEST=process.env.LE_TEST_SAVES;app.setPath('userData',TEST||path.join(app.getPath('appData'),'Lone Engineer'));
app.commandLine.appendSwitch('force_high_performance_gpu');app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
protocol.registerSchemesAsPrivileged([{scheme:'lone',privileges:{standard:true,secure:true,supportFetchAPI:true}}]);
// Only files inside the game folder are ever handed out. The two libraries come from there too, so the game starts without the internet.
function answer(request){
 let file;try{const u=new URL(request.url);if(u.host!='game')throw 0;file=path.resolve(GAME,'.'+decodeURIComponent(u.pathname=='/'?'/index.html':u.pathname))}catch(e){return new Response('Not found',{status:404})}
 const type=TYPES[path.extname(file)];if(!file.startsWith(GAME+path.sep)||!type||!fs.existsSync(file))return new Response('Not found',{status:404});
 let body=fs.readFileSync(file);
 if(/\.(html|js)$/.test(file)&&!LIBS.includes(path.basename(file)))body=body.toString('utf8').replace(/https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/[\w./-]+\/([\w.-]+\.js)/g,(all,name)=>LIBS.includes(name)?HOME+'lib/'+name:all);
 return new Response(body,{headers:{'content-type':type,'cache-control':'no-cache'}})
}
const placeFile=()=>path.join(app.getPath('userData'),'window.json');
function savedPlace(){
 try{const p=JSON.parse(fs.readFileSync(placeFile(),'utf8')),b=p.bounds;if(![b.x,b.y,b.width,b.height].every(Number.isInteger)||b.width<400||b.height<300)return {};
  // A window saved on a screen that is no longer there opens in the middle instead.
  const a=screen.getDisplayMatching(b).workArea,seen=b.x<a.x+a.width-80&&b.x+b.width>a.x+80&&b.y<a.y+a.height-80&&b.y>=a.y-20;return {...(seen?b:{width:b.width,height:b.height}),max:!!p.max,full:!!p.full}}catch(e){return {max:true}}
}
let win=null;
function open(){
 const {max,full,...bounds}=savedPlace();
 win=new BrowserWindow({width:1280,height:800,...bounds,minWidth:640,minHeight:400,show:false,backgroundColor:'#07101c',title:'Pickaxe to Orbit',icon:path.join(__dirname,'icon.png'),autoHideMenuBar:true,fullscreen:!!full&&!TEST,webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true,webviewTag:false,spellcheck:false,backgroundThrottling:!TEST}});
 if(!TEST)win.once('ready-to-show',()=>{if(max&&!full)win.maximize();win.show()});
 const page=win.webContents;
 // The game has no links to websites, so nothing is ever opened outside and the window never leaves the game.
 page.setWindowOpenHandler(()=>({action:'deny'}));
 page.on('will-navigate',(e,url)=>{if(!url.startsWith(HOME))e.preventDefault()});
 page.on('will-attach-webview',e=>e.preventDefault());
 // The game saves by itself when it closes, so nothing has to be asked.
 page.on('will-prevent-unload',e=>e.preventDefault());
 page.on('before-input-event',(e,k)=>{if(k.type!='keyDown'||k.isAutoRepeat)return;if(k.key=='F11'){win.setFullScreen(!win.isFullScreen());e.preventDefault()}else if(k.key=='F12'&&k.control&&k.shift){page.toggleDevTools();e.preventDefault()}});
 let crashes=0;page.on('render-process-gone',(e,d)=>{if(d.reason!='clean-exit'&&crashes++<2)page.reload()});
 // Closing waits until the game has saved and the saves are on the disk. The page is given two seconds at most.
 let closing=0;const flush=()=>session.defaultSession.flushStorageData(),often=setInterval(flush,15000);
 win.on('close',e=>{if(closing==2)return;e.preventDefault();if(closing)return;closing=1;try{fs.writeFileSync(placeFile(),JSON.stringify({bounds:win.getNormalBounds(),max:win.isMaximized(),full:win.isFullScreen()}))}catch(e){}
  const w=win,done=()=>{if(closing==2)return;flush();setTimeout(()=>{closing=2;clearInterval(often);if(!w.isDestroyed())w.destroy()},350)};
  Promise.race([page.executeJavaScript("try{window.saveNow?.()}catch(e){}dispatchEvent(new Event('pagehide'));1"),new Promise(r=>setTimeout(r,2000))]).then(done,done)});
 win.on('closed',()=>win=null);win.loadURL(HOME)
}
if(!app.requestSingleInstanceLock())app.quit();
else{
 app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}});
 app.whenReady().then(()=>{
  Menu.setApplicationMenu(null);protocol.handle('lone',answer);
  // The mouse for looking around, full screen, and copying the join code. Camera, microphone, location and the rest are refused.
  const ok=['pointerLock','fullscreen','clipboard-sanitized-write','keyboardLock'];session.defaultSession.setPermissionRequestHandler((w,what,done)=>done(ok.includes(what)));session.defaultSession.setPermissionCheckHandler((w,what)=>ok.includes(what));
  open();app.on('activate',()=>{if(!win)open()})
 });
 app.on('window-all-closed',()=>{if(process.platform!='darwin'||quitting)app.quit()});let quitting=false;app.on('before-quit',()=>quitting=true)
}
