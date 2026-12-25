// Prepares a release: rebuilds the game and records the server version. Run: node work/release.js 1.0.1
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process'),dir=path.join(__dirname,'..','server'),u=require(path.join(dir,'update.js'));
execFileSync(process.execPath,[path.join(__dirname,'build.js')],{stdio:'inherit'});
const v=process.argv[2],old=u.info(),owner=process.env.LE_OWNER;if(!/^\d+\.\d+\.\d+$/.test(v||''))throw new Error('Give a version, like 1.0.1. The last one was '+old.version);
const files={};for(const f of u.ALLOWED)if(f!='version.json'){const p=path.join(dir,f),t=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');fs.writeFileSync(p,t);files[f]=u.hash(Buffer.from(t))}
const source=owner?`https://raw.githubusercontent.com/${owner}/lone-engineer/main/server/`:old.source||'',play=owner?`https://${owner.toLowerCase()}.github.io/lone-engineer/`:old.play||'';
fs.writeFileSync(path.join(dir,'version.json'),JSON.stringify({version:v,source,play,files},null,1)+'\n');console.log('server',v,source||'(no update address yet)')
