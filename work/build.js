// Builds the game with multiplayer from base.html. Run: node work/build.js
const fs=require('fs'),path=require('path'),at=f=>path.join(__dirname,f);
let s=fs.readFileSync(at('base.html'),'utf8').replace(/\r\n/g,'\n');
const r=(a,b)=>{const n=s.split(a).length-1;if(n!==1)throw new Error(n+' matches: '+a.slice(0,90));s=s.split(a).join(b)};
const net=fs.readFileSync(at('net.js'),'utf8').replace(/\r\n/g,'\n'),mp=fs.readFileSync(at('mp.js'),'utf8').replace(/\r\n/g,'\n'),menu=fs.readFileSync(at('menu.js'),'utf8').replace(/\r\n/g,'\n'),css=fs.readFileSync(at('mp.css'),'utf8').replace(/\r\n/g,'\n');
r('</style></head>',css+'</style></head>');
r('<script>\nfunction start(SB){','<script>\n'+net+'function start(SB){');
// Multiplayer worlds have their own saves, so single-player worlds are never touched.
r("const KEY=SB?'lone_sb':'lone';","const KEY=Net.on?SB?'lone_mp_sb':'lone_mp':SB?'lone_sb':'lone';");
r('R.setAnimationLoop(ms=>{',mp+'R.setAnimationLoop(ms=>{');
r('if(paused){last=ms;','if(paused&&!Net.on){last=ms;');
r('const live=!mapOpen||mapRun,','if(Net.on)mpClock(dt);\nconst live=!mapOpen||mapRun,');
r('cam.updateMatrixWorld();updatePuffs(dt);','cam.updateMatrixWorld();updatePuffs(dt);if(Net.on)mpFrame(dt);');
r("function uiModalOpen(){return paused||","function uiModalOpen(){return paused||Net.chatOpen||");
// Time warp is off while playing together.
r("function warpStep(n){\n","function warpStep(n){\n if(Net.on){if(n>0)notify('Time warp is off in multiplayer');return}\n");
r("function mapWarp(n){\n","function mapWarp(n){\n if(Net.on){if(n>0)notify('Time warp is off in multiplayer');return}\n");
r("function mapToggleRun(on=!mapRun){","function mapToggleRun(on=!mapRun){if(Net.on)on=true;");
r("· time keeps running · comma and period change the speed, Space stops it · Tab next","· time keeps running'+(Net.on?'':' · comma and period change the speed, Space stops it')+' · Tab next");
r("if(pauseKeys(e))return;if(e.ctrlKey","if(pauseKeys(e))return;if(Net.on&&e.code=='Period'&&!e.altKey&&!e.metaKey&&!e.ctrlKey&&(mapOpen||!uiModalOpen())){e.preventDefault();if(!e.repeat)openChat();return}if(e.ctrlKey");
r("if(!paused)add('Return to before the last launch',revertLaunch);","if(!paused&&!Net.on)add('Return to before the last launch',revertLaunch);");
r("pausePanel.innerHTML='<div><h2>Paused</h2></div>';","pausePanel.innerHTML='<div><h2>'+(Net.on?'Menu':'Paused')+'</h2>'+(Net.on?'<small style=\"text-align:center\">The world keeps running while you are here</small>':'')+'</div>';");
r("add('Resume','Esc',resumeGame);add('Settings'","add('Resume','Esc',resumeGame);if(Net.on&&!Net.lost)add('Copy the code '+Net.code,'Send it to friends so they can join',b=>{navigator.clipboard?.writeText(Net.code).then(()=>b.firstChild.textContent='Copied '+Net.code,()=>{})});add('Settings'");
r(" if(snap){let t=0;"," if(snap&&!Net.on){let t=0;");
r("['Always',[['Left Alt','Unlock the mouse'],['Esc','Pause']]]];","['Always',[['Left Alt','Unlock the mouse'],['Esc',Net.on?'Menu':'Pause']]]];\n if(Net.on){for(const g of groups)g[1]=g[1].filter(r=>!/time warp|run time/i.test(r[1]));groups[groups.length-1][1].push(['.','Chat'])}");
r(" mapRenderer.render(mapScene,mapCamera);\n const eye="," if(Net.on)for(const p of Net.players.values()){const m=mates.get(p.id);if(m&&m.at)marks.push([p.name,m.at,'mate',null])}\n mapRenderer.render(mapScene,mapCamera);\n const eye=");
r("add('Leaving the seat: press Enter","add('Multiplayer: choose Play with friends in the main menu. One player hosts and sends the code to up to 3 friends. Someone can also run the Lone Engineer server, which keeps a code open all the time. You see each other move and can chat with the full stop key. Buildings, trees and vehicles are not shared yet, and time warp is off. Multiplayer worlds are saved separately from your own.');\nadd('Leaving the seat: press Enter");
r('<button data-r="lone" ','<button id="mpb">Play with friends<small>Up to 4 players, joined with a code</small></button><button data-r="lone" ');
r("document.getElementById('camp').onclick=",menu+"document.getElementById('camp').onclick=");
for(const f of ['Lone Engineer Orbital.html','index.html'])fs.writeFileSync(path.join(__dirname,'..',f),s);
const code=s.slice(s.lastIndexOf('<script>')+8,s.lastIndexOf('</script>'));new (require('vm').Script)(code);console.log('built',s.length)
