// Starts the server, installs updates between runs, and goes back a version if a new one does not start.
const fs=require('fs'),path=require('path'),{fork}=require('child_process');
const [major,minor]=process.versions.node.split('.').map(Number);
if(major<20||major==20&&minor<10){console.error('This needs Node.js 20.10 or newer. You have '+process.versions.node+'. Get it from https://nodejs.org');process.exit(1)}
let updater=require('./update.js');
if(!fs.existsSync(path.join(__dirname,'node_modules','node-datachannel'))){console.log('First start: getting the connection library…');try{updater.libraries()}catch(e){console.error(e.message+'. Check the internet and try again.');process.exit(1)}}
// Ctrl+C and closing the window reach the server by themselves. A plain stop signal, as services on Linux send, is passed on so it can save.
let current=null;for(const s of ['SIGINT','SIGHUP'])process.on(s,()=>{});process.on('SIGTERM',()=>{if(current)current.kill('SIGTERM')});
function run(fresh){
 let healthy=false;
 const child=fork(path.join(__dirname,'server.js'),process.argv.slice(2),{execArgv:major<22?['--experimental-websocket','--no-warnings']:[],stdio:'inherit'});
 current=child;child.on('message',m=>{if(m=='healthy')healthy=true});
 child.on('exit',code=>{
  if(code===75){let done=false;try{done=updater.apply()}catch(e){console.error('The update failed: '+e.message+'. Keeping the old version.')}delete require.cache[require.resolve('./update.js')];updater=require('./update.js');return run(done)}
  if(fresh&&!healthy&&code){console.error('The new version did not start. Going back to the old one.');let back=false;try{back=updater.rollback()}catch(e){console.error(e.message)}if(back)return run(false)}
  process.exitCode=code??1
 })
}
run(false);
