// Finds, checks and installs new versions from the game's GitHub page.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{spawnSync}=require('child_process');
const DIR=__dirname,DATA=process.env.LE_DATA||path.join(DIR,'data'),STAGE=path.join(DATA,'update'),BACKUP=path.join(DATA,'previous'),SKIP=path.join(DATA,'skip-version.txt');
// Only these files can ever be replaced by an update.
const ALLOWED=['server.js','update.js','start.js','package.json','package-lock.json','version.json'];
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const info=()=>{try{return JSON.parse(fs.readFileSync(path.join(DIR,'version.json'),'utf8'))}catch(e){return {version:'0.0.0'}}};
const newer=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++)if(x[i]!=y[i])return x[i]>y[i];return false};
async function get(url){
 const r=await fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(20000)});if(!r.ok)throw new Error('the download page answered '+r.status);
 const b=Buffer.from(await r.arrayBuffer());if(b.length>2e6)throw new Error('a file was too big');return b
}
// Downloads a newer version to a side folder. Returns its number, or '' when there is none.
async function download(){
 const here=info(),src=process.env.LE_UPDATE_URL||here.source;if(!src)return '';
 const u=new URL(src);if(u.protocol!='https:'&&!['localhost','127.0.0.1'].includes(u.hostname))throw new Error('updates need a secure address');
 const raw=await get(new URL('version.json',u)),m=JSON.parse(raw);
 if(!/^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(m.version)||!newer(m.version,here.version))return '';
 let skip='';try{skip=fs.readFileSync(SKIP,'utf8').trim()}catch(e){}if(skip==m.version)return '';
 const files=Object.entries(m.files||{});if(!files.length||files.some(([f])=>!ALLOWED.includes(f)||f=='version.json'))throw new Error('the new version has unexpected files');
 const got=[['version.json',raw]];
 for(const [f,h] of files){const b=await get(new URL(f,u));if(hash(b)!==h)throw new Error('the new version is still being published. Try again in a few minutes');got.push([f,b])}
 fs.rmSync(STAGE,{recursive:true,force:true});fs.mkdirSync(STAGE,{recursive:true});for(const [f,b] of got)fs.writeFileSync(path.join(STAGE,f),b);
 return m.version
}
function libraries(){
 const r=spawnSync('npm ci --omit=dev --no-fund --no-audit',{cwd:DIR,shell:true,stdio:['ignore','ignore','inherit']});if(r.status!==0)throw new Error('could not install the libraries');
}
const same=(a,b)=>{try{return fs.readFileSync(a).equals(fs.readFileSync(b))}catch(e){return false}};
function swap(from){const lock=path.join(from,'package-lock.json'),changed=fs.existsSync(lock)&&!same(lock,path.join(DIR,'package-lock.json'));for(const f of ALLOWED)if(fs.existsSync(path.join(from,f)))fs.copyFileSync(path.join(from,f),path.join(DIR,f));if(changed)libraries()}
// Puts the downloaded version in place, keeping the old one to go back to.
function apply(){
 if(!fs.existsSync(path.join(STAGE,'version.json')))return false;
 fs.rmSync(BACKUP,{recursive:true,force:true});fs.mkdirSync(BACKUP,{recursive:true});for(const f of ALLOWED)if(fs.existsSync(path.join(DIR,f)))fs.copyFileSync(path.join(DIR,f),path.join(BACKUP,f));
 try{swap(STAGE)}catch(e){rollback();throw e}finally{fs.rmSync(STAGE,{recursive:true,force:true})}
 return true
}
function rollback(){const bad=info().version;if(!fs.existsSync(path.join(BACKUP,'version.json')))return false;swap(BACKUP);if(info().version!=bad)fs.writeFileSync(SKIP,bad);return true}
module.exports={info,download,apply,rollback,libraries,hash,ALLOWED};
