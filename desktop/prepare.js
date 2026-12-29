// Copies the standalone version into the desktop app. Run it after building the game: node desktop/prepare.js
const fs=require('fs'),path=require('path'),crypto=require('crypto'),at=f=>path.join(__dirname,f),from=at('../standalone'),to=at('game');
// The exact libraries the game was made with. A file that differs is never used.
const LIBS=JSON.parse(fs.readFileSync(at('libs.json'),'utf8'));
for(const [name,{sha512}] of Object.entries(LIBS)){const f=at('lib/'+name);if(!fs.existsSync(f))throw Error('Missing '+name+' in desktop/lib');const h=crypto.createHash('sha512').update(fs.readFileSync(f)).digest('base64');if(h!==sha512)throw Error(name+' is not the file the game was made with')}
fs.rmSync(to,{recursive:true,force:true});fs.mkdirSync(to+'/lib',{recursive:true});fs.mkdirSync(to+'/sky');
for(const f of ['index.html','game.js','style.css','menu.jpg','sky/air.js','sky/clouds.js','sky/draw.js'])fs.copyFileSync(path.join(from,f),path.join(to,f));
for(const name of Object.keys(LIBS))fs.copyFileSync(at('lib/'+name),path.join(to,'lib',name));
const v=fs.readFileSync(path.join(from,'game.js'),'utf8').match(/NUMBER='([\d.]+)'|GAME_VERSION='([\d.]+)'/);console.log('ready',v?v[1]||v[2]:'')
