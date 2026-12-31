// Makes the finished app in desktop/dist, for this kind of computer or for the one named. Run: node --experimental-require-module desktop/build.js [linux]
// ELECTRON_ZIPS can name a folder that already has the engine's zip.
const path=require('path'),fs=require('fs');require('./prepare.js');
(async()=>{const {packager}=await import('@electron/packager');const pkg=require('./package.json'),out=path.join(__dirname,'dist');
 const [dir]=await packager({dir:__dirname,out,platform:process.argv[2]||process.platform,arch:'x64',...(process.env.ELECTRON_ZIPS?{electronZipDir:process.env.ELECTRON_ZIPS}:{}),name:'Pickaxe to Orbit',executableName:'Pickaxe to Orbit',overwrite:true,icon:path.join(__dirname,'icon.ico'),asar:true,prune:true,appVersion:pkg.version,electronVersion:pkg.devDependencies.electron,win32metadata:{ProductName:'Pickaxe to Orbit',FileDescription:'Pickaxe to Orbit'},ignore:[/^\/(dist|lib|test\.js|icon\.js|play-linux\.sh|build\.js|prepare\.js|libs\.json|package-lock\.json)($|\/)/]});
 // Only English and Finnish of the browser's own texts, which saves about 40 MB.
 const loc=path.join(dir,'locales');if(fs.existsSync(loc))for(const f of fs.readdirSync(loc))if(!/^(en-US|fi)\.pak$/.test(f))fs.rmSync(path.join(loc,f));
 // The engine would use a helper lying next to it even where that cannot work, so it gets another name. The starter puts it in place.
 if(/linux/.test(path.basename(dir)))fs.renameSync(path.join(dir,'chrome-sandbox'),path.join(dir,'sandbox-helper')),fs.writeFileSync(path.join(dir,'Play Pickaxe to Orbit.sh'),fs.readFileSync(path.join(__dirname,'play-linux.sh'),'utf8').replace(/\r\n/g,'\n'),{mode:0o755});
 let n=0;(function add(d){for(const f of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,f.name);f.isDirectory()?add(p):n+=fs.statSync(p).size}})(dir);console.log('built',path.basename(dir),Math.round(n/1e6)+' MB')})().catch(e=>{console.error(e);process.exit(1)})
