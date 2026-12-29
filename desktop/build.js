// Makes the finished app for this kind of computer in desktop/dist. Run: node --experimental-require-module desktop/build.js
const path=require('path'),fs=require('fs');require('./prepare.js');
(async()=>{const {packager}=await import('@electron/packager');const pkg=require('./package.json'),out=path.join(__dirname,'dist');
 const [dir]=await packager({dir:__dirname,out,name:'Pickaxe to Orbit',executableName:'Pickaxe to Orbit',overwrite:true,icon:path.join(__dirname,'icon.ico'),asar:true,prune:true,appVersion:pkg.version,electronVersion:pkg.devDependencies.electron,win32metadata:{ProductName:'Pickaxe to Orbit',FileDescription:'Pickaxe to Orbit'},ignore:[/^\/(dist|lib|test\.js|icon\.js|build\.js|prepare\.js|libs\.json|package-lock\.json)($|\/)/]});
 // Only English and Finnish of the browser's own texts, which saves about 40 MB.
 const loc=path.join(dir,'locales');if(fs.existsSync(loc))for(const f of fs.readdirSync(loc))if(!/^(en-US|fi)\.pak$/.test(f))fs.rmSync(path.join(loc,f));
 let n=0;(function add(d){for(const f of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,f.name);f.isDirectory()?add(p):n+=fs.statSync(p).size}})(dir);console.log('built',path.basename(dir),Math.round(n/1e6)+' MB')})().catch(e=>{console.error(e);process.exit(1)})
