// Builds the standalone version in the standalone folder: the same game, in several files, with its own way of drawing air and clouds.
// Run: node work/build-standalone.js (it builds the browser version first, so both always have the same game in them)
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process'),at=(...f)=>path.join(__dirname,...f),out=at('..','standalone');
execFileSync(process.execPath,[at('build.js')],{stdio:'inherit'});
let s=fs.readFileSync(at('..','Pickaxe to Orbit.html'),'utf8').replace(/\r\n/g,'\n');
// Both libraries lie in the folder, so the game starts without the internet. Files that differ from the ones it was made with are never used.
const LIBS=JSON.parse(fs.readFileSync(at('libs.json'),'utf8'));
for(const [name,{from,sha512}] of Object.entries(LIBS)){
 if(require('crypto').createHash('sha512').update(fs.readFileSync(path.join(out,'lib',name))).digest('base64')!==sha512)throw Error(name+' is not the file the game was made with');
 if(s.split(from).length!=2)throw Error('the address of '+name+' is not in the game once');s=s.replace(from,'lib/'+name)}
{const n=s.length;s=s.replace(/s\.integrity='[^']+';s\.crossOrigin='anonymous';/,'');if(s.length==n||s.includes('cdnjs'))throw Error('a library still comes from the internet')}
const r=(a,b,n=1)=>{const k=s.split(a).length-1;if(k!==n)throw new Error(k+' matches: '+a.slice(0,90));s=s.split(a).join(b)};
r("const R=new T.WebGLRenderer({antialias:FINE,","const R=new T.WebGLRenderer({antialias:false,");
r("R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.12;","R.toneMapping=T.NoToneMapping;");
r("vec3 aD=aW-aCam;float aT=length(aD);vec3 aL,aTr;airMarch(aD/aT,aT,aL,aTr);gl_FragColor.rgb=gl_FragColor.rgb*aTr+aL;","vec3 aD=aW-aCam;");
r("const AIRY=false,","const AIRY=true,");r("const AIRY_LOOK=false;","const AIRY_LOOK=true;");
s=s.replace(/<script id="sky">[\s\S]*?<\/script>\n/,()=>'');
// The light is blended before the picture is brightened here, so an added world's air has to be stronger.
r("tone*lit*(1.05+.5*pow(s,12.))","tone*lit*(2.4+1.2*pow(s,12.))");
fs.mkdirSync(path.join(out,'sky'),{recursive:true});
// Take the styles and the game out of the page.
let css='';s=s.replace(/<style>([\s\S]*?)<\/style>/g,(m,c)=>{css+=c.trim()+'\n';return ''});
const a=s.lastIndexOf('<script>'),b=s.lastIndexOf('</script>'),game=s.slice(a+8,b).trim()+'\n';
s=s.slice(0,a)+'<script src="sky/air.js"></script>\n<script src="sky/clouds.js"></script>\n<script src="sky/draw.js"></script>\n<script src="game.js"></script>'+s.slice(b+9);
s=s.replace('</head>','<link rel="stylesheet" href="style.css"></head>');
const write=(f,t)=>fs.writeFileSync(path.join(out,f),t);write('style.css',css);fs.copyFileSync(at('..','menu.jpg'),path.join(out,'menu.jpg'));write('game.js',game);write('index.html',s);
for(const f of ['air.js','clouds.js','draw.js'])write('sky/'+f,fs.readFileSync(at('sky',f),'utf8').replace(/\r\n/g,'\n'));
new (require('vm').Script)(game);console.log('standalone',fs.readdirSync(out).join(' '));

// A starter for Windows: the game in a window of its own, with its own saves, on the faster graphics card.
fs.writeFileSync(path.join(out,'Play Pickaxe to Orbit.cmd'),['@echo off','set "HERE=%~dp0"','setlocal EnableDelayedExpansion','set "PAGE=file:///%HERE:\\=/%index.html"','set "PAGE=!PAGE: =%%20!"','set "PAGE=!PAGE:#=%%23!"','set "OPT=--no-first-run --no-default-browser-check --force_high_performance_gpu --autoplay-policy=no-user-gesture-required --start-maximized"','set "SAVES=%LocalAppData%\\Lone Engineer"','if defined LE_TEST_SAVES set "SAVES=%LE_TEST_SAVES%"','set "APP=%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe"','if not exist "%APP%" set "APP=%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe"','if not exist "%APP%" set "APP=%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe"','if not exist "%APP%" set "APP=%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe"','if not exist "%APP%" (echo This needs Microsoft Edge or Google Chrome. & pause & exit /b 1)','start "" "%APP%" --app="!PAGE!" --user-data-dir="%SAVES%" %OPT% %*',''].join('\r\n'));
// And one for Linux.
fs.writeFileSync(path.join(out,'Play Pickaxe to Orbit.sh'),fs.readFileSync(at('play.sh'),'utf8').replace(/\r\n/g,'\n'),{mode:0o755});
