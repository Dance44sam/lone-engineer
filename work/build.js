// Builds the game with multiplayer from base.html. Run: node work/build.js
const fs=require('fs'),path=require('path'),at=f=>path.join(__dirname,f);
const HOME_LINKS='<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" type="image/png" href="icon-192.png"><meta name="apple-mobile-web-app-title" content="Pickaxe to Orbit"><meta name="theme-color" content="#0b1433">';
let s=fs.readFileSync(at('base.html'),'utf8').replace(/\r\n/g,'\n');
const r=(a,b)=>{const n=s.split(a).length-1;if(n!==1)throw new Error(n+' matches: '+a.slice(0,90));s=s.split(a).join(b)};
const net=['shared.js','net.js','cloud.js','mods.js'].map(f=>fs.readFileSync(at(f),'utf8').replace(/\r\n/g,'\n')).join(''),mp=['mapland.js','float.js','jobs.js','river.js','pipes.js','industry.js','rover.js','meteors.js','monsters.js','team.js','mp.js','quick.js'].map(f=>fs.readFileSync(at(f),'utf8').replace(/\r\n/g,'\n')).join(''),menu=fs.readFileSync(at('menu.js'),'utf8').replace(/\r\n/g,'\n'),css=fs.readFileSync(at('mp.css'),'utf8').replace(/\r\n/g,'\n');
r('</style></head>',css+'</style></head>');
// The code that draws 3D clouds. The standalone version keeps it in files of its own instead.
const sky='<script id="sky">\n'+['air.js','clouds.js','draw.js'].map(f=>fs.readFileSync(at('sky/'+f),'utf8').replace(/\r\n/g,'\n')).join('')+'</script>\n';
r('<script>\nfunction start(SB){',sky+'<script>\n'+net+'function start(SB){');
// Multiplayer worlds have their own saves, so single-player worlds are never touched.
r("const KEY=Solo.key(SB?'sand':'camp',Solo.id);","const KEY=Net.on?Net.slot?'lone_srv_'+Net.slot+(SB?'_sb':''):Net.worldKey(SB?'sand':'camp',Net.wid):Solo.key(SB?'sand':'camp',Solo.id);Cloud.start(KEY);");
// A server can keep the progress instead (net.js).
r('Recover.open(KEY,localStorage[KEY])','Recover.open(KEY,Net.on&&Net.slot?Net.world:localStorage[KEY])');
r(' localStorage[KEY]=JSON.stringify(S)\n',' if(Net.slot)Net.keep(KEY,JSON.stringify(S));else{localStorage[KEY]=JSON.stringify(S);Cloud.saved(KEY)}\n');
r("save();b.firstChild.textContent='Saved'","save();if(!Net.slot){b.firstChild.textContent='Saved';return}b.firstChild.textContent='Saving…';Net.flush().then(ok=>b.firstChild.textContent=ok?'Saved on the server':Net.moved?'Not saved. You are playing in another window or device':'Saved in this browser')");
r("()=>{save();location.reload()});","b=>{save();if(!Net.slot&&Cloud.me&&!noSave){b.disabled=true;b.firstChild.textContent='Saving online…';Promise.race([Cloud.push(),new Promise(r=>setTimeout(r,6000))]).then(()=>location.reload());return}if(!Net.slot||Net.lost)return location.reload();b.disabled=true;b.firstChild.textContent='Saving…';Promise.race([Net.flush(),new Promise(r=>setTimeout(r,6000))]).then(()=>location.reload())});");
r('R.setAnimationLoop(guardFrame(ms=>{',mp+'R.setAnimationLoop(guardFrame(ms=>{');
r('if(paused){last=ms;','if(paused&&!Net.on){last=ms;');
r('const live=!mapOpen||mapRun,','if(Net.on)mpClock(dt);\nconst live=!mapOpen||mapRun,');
r('cam.updateMatrixWorld();updatePuffs(dt);','cam.updateMatrixWorld();updatePuffs(dt);if(Net.on)mpFrame(dt);');
r("function uiModalOpen(){return paused||","function uiModalOpen(){return paused||Net.chatOpen||");
// Time warp is off while playing together.
r("function warpStep(n){\n","function warpStep(n){\n if(Net.on){if(n>0)notify('Time warp is off in multiplayer');return}\n");
r("function mapWarp(n){\n","function mapWarp(n){\n if(Net.on){if(n>0)notify('Time warp is off in multiplayer');return}\n");
r("function mapToggleRun(on=!mapRun){","function mapToggleRun(on=!mapRun){if(Net.on)on=true;");
r("if(pauseKeys(e))return;if(e.ctrlKey","if(pauseKeys(e))return;if(Net.on&&e.code=='Period'&&!e.altKey&&!e.metaKey&&!e.ctrlKey&&(mapOpen||!uiModalOpen())){e.preventDefault();if(!e.repeat)openChat();return}if(e.ctrlKey");
r("if(!paused)add('Return to before the last launch',revertLaunch);","if(!paused&&!Net.on)add('Return to before the last launch',revertLaunch);");
r("pausePanel.innerHTML='<div><h2>Paused</h2></div>';","pausePanel.innerHTML='<div><h2>'+(Net.on?'Menu':'Paused')+'</h2>'+(Net.on?'<small style=\"text-align:center\">The world keeps running while you are here</small>':'')+'</div>';");
r("add('Resume','Esc',resumeGame);add('Settings'","add('Resume','Esc',resumeGame);if(Net.on&&!Net.lost)add('Copy the code '+Net.code,'Send it to friends so they can join',b=>{navigator.clipboard?.writeText(Net.code).then(()=>b.firstChild.textContent='Copied '+Net.code,()=>{})});if(Net.slot)add('Show my player key','For continuing on another device. Keep it private',b=>{b.firstChild.textContent=Net.showKey();const s=b.querySelector('small');s.textContent='Write it down. Anyone who has it can play as you';navigator.clipboard?.writeText(Net.showKey()).then(()=>s.textContent='Copied. Anyone who has it can play as you',()=>{})});if(Net.on&&!Net.lost)add('Friends and teams','F2',openFriends);add('Settings'");
r(" if(snap){let t=0;"," if(snap&&!Net.on){let t=0;");
r("['Always',[['F5','Quicksave'],['F9 twice','Load the quicksave'],['F8','Hide everything but the picture'],['Left Alt','Unlock the mouse'],['Esc','Pause']]]];","['Always',[['F5','Quicksave'],['F9 twice','Load the quicksave'],['F8','Hide everything but the picture'],['Left Alt','Unlock the mouse'],['Esc',Net.on?'Menu':'Pause']]]];\n if(Net.on){for(const g of groups)g[1]=g[1].filter(r=>!/time warp|run time|quicksave/i.test(r[1]));groups[groups.length-1][1].push(['.','Chat'],['F2','Friends and teams'])}");
r(" mapRenderer.render(mapScene,mapCamera);\n const eye="," if(Net.on)for(const p of Net.players.values()){const m=mates.get(p.id);if(m&&m.at)marks.push([p.name,m.at,'mate',null])}\n mapRenderer.render(mapScene,mapCamera);\n const eye=");
r("add('Leaving the seat: press Enter","add('Multiplayer: choose Play with friends in the main menu. One player hosts and sends the code to up to 3 friends. Someone can also run the Pickaxe to Orbit server, which keeps a code open all the time. Everyone has their own base, resources and research, and you see each other’s ships and buildings. Press F2 to team up. Teammates can dock ships with docking collars (G), share fuel and power (R), ride along in a free seat (F), and give each other things. Chat with the full stop key. Time warp is off. Multiplayer worlds are saved separately from your own. A server can keep your progress: everyone starts fresh there, and your player key in the Esc menu lets you continue on another device.');\nadd('Leaving the seat: press Enter");
r('//MENU\n',menu);
// Friends' ships and bases, teams and docking (team.js).
r('const was=fly;flyStep(dt);','const was=fly;flyStep(Net.on?mpStep():dt);');
r('else if(!fly&&live)spaceClock+=dt*rate;','else if(!fly&&live)spaceClock+=Net.on?mpStep():dt*rate;');
r(" if(fly.kind=='eva')return evaStep(fly,dt);"," if(fly.dock&&!fly.dock.lead)return dockStep(fly,dt);\n if(fly.kind=='eva')return evaStep(fly,dt);");
r("function evaStep(f,dt){\n","function evaStep(f,dt){\n if(f.ride&&rideStep(f,dt))return;\n");
r('   if(grounded(f)){const b=bodyState(f.body,t);restAt(f,b,t);f.t=t}','   if(f.dock&&!f.dock.lead)dockPose(f,t);\n   else if(grounded(f)){const b=bodyState(f.body,t);restAt(f,b,t);f.t=t}');
r(' f.views=vehicleViews(f,seat)\n}',' f.views=vehicleViews(f,seat);if(f.extra)f.accel*=f.mass/(f.mass+f.extra)\n}');
r("function separateStage(){\n if(!canControl()||fly.phase=='Pad')return;","function separateStage(){\n if(!canControl()||fly.phase=='Pad')return;if(fly.dock){notify('Undock before you drop a stage (G)');return}");
r("if(e.code=='KeyG')dockStation();","if(e.code=='KeyG'&&!(Net.on&&mpDock()))dockStation();");
r("C1('Dock (G)',dockStation);","C1('Dock (G)',()=>{if(!(Net.on&&mpDock()))dockStation()});");
r('if(!canControl())return;const f=fly,v=transferPartner(f);','if(!canControl()||Net.on&&mateTransfer(fly))return;const f=fly,v=transferPartner(f);');
r('function boardNearest(){\n','function boardNearest(){\n if(Net.on&&boardMate())return;\n');
r('function launchPanel(){\n if(fly)return;','function launchPanel(own){\n if(fly)return;if(Net.on&&own!==true&&mateAtPad())return;');
r("const nearDepot=set=>objs.some(","const nearDepot=set=>Net.on&&mateDepot(set)||objs.some(");
r('wallAt=(x,z)=>objs.some(','wallAt=(x,z)=>solidObjs().some(');
r('let base=jet&&deep?sea-1.38:bottom;objs.forEach(','let base=jet&&deep?sea-1.38:bottom;solidObjs().forEach(');
r("...vehicles.filter(v=>v!==fly&&v.kind!='debris').map(v=>v.id)]","...vehicles.filter(v=>v!==fly&&v.kind!='debris').map(v=>v.id),...(Net.on?friendCraft().map(g=>g.key):[])]");
r("if(v)return {name:v.name,p:v.p,v:v.v};\n","if(v)return {name:v.name,p:v.p,v:v.v};const mg=Net.on&&ghostById(f.target);if(mg)return mateTarget(f,mg);\n");
r("items.push([p,'■ Station','station',d,always])}\n","items.push([p,'■ Station','station',d,always])}\n  if(Net.on){const L=[];mpLabels(L);for(const [p,text,cls] of L){const d=p.distanceTo(f.p);if(d>(f.kind=='eva'?6:25)&&d<90000&&!hiddenByPlanet(eye,p,f.t))items.push([p,text,cls,d])}}\n");
r('const v=vehicles.find(v=>v.id==mapFocus);if(v)','const v=vehicles.find(v=>v.id==mapFocus)||Net.on&&ghostById(mapFocus);if(v)');
r('!vehicles.some(v=>v.id==mapFocus))focusMap','!vehicles.some(v=>v.id==mapFocus)&&!(Net.on&&ghostById(mapFocus)))focusMap');
r(" if(!mapStation&&vehicles.length)add("," if(Net.on&&friendCraft().length){add('b','Friends’ vehicles');for(const g of friendCraft())row(g.name,vehiclePlace(g),g.key,aim(g.key))}\n if(!mapStation&&vehicles.length)add(");
r("marks.push([p.name,m.at,'mate',null])}","marks.push([p.name,m.at,'mate',null])}if(Net.on)for(const g of friendCraft()){if(g.phase=='Flight'){const b=nearBody(g);addOrbit(g.p.clone().sub(b.p),g.v.clone().sub(b.v),b,put(b.p),orbitMaterials.mate)}if(Net.players.get(g.pid)?.active!==g.vid)marks.push([g.name,g.p,'mate',g.key])}");
r("if(f.kind=='eva')return [...(opts.third","if(f.ride)return [...(opts.third?[{name:'Outside view',scope:true}]:[]),{name:'Passenger seat',eye:new V(),fixed:true}];if(f.kind=='eva')return [...(opts.third");
r("const n=boardable(f);g.push(","const n=f.ride?null:boardable(f);g.push(");
r("f.kind=='eva'?(f.chute=='open'?'Under parachute':'Spacewalk')","f.kind=='eva'?(f.ride?'Passenger':f.chute=='open'?'Under parachute':'Spacewalk')");
r("$('flightName').textContent=f.name+' · '+status+","$('flightName').textContent=f.name+' · '+status+(f.dock?' · docked':'')+");
r("setLabel(exitBtn,f.inside?","setLabel(exitBtn,f.ride?'Get out (F)':f.inside?");
r("if(!e.repeat)openChat();return}","if(!e.repeat)openChat();return}if(Net.on&&e.code=='F2'){e.preventDefault();if(!e.repeat){if(smeltOpen())closeSmelt();else if(mapOpen||!uiModalOpen())openFriends()}return}");
fs.writeFileSync(path.join(__dirname,'..','Pickaxe to Orbit.html'),s);
// On the web the game can be put on a Home Screen, with an icon of its own (icon.js draws it).
fs.writeFileSync(path.join(__dirname,'..','index.html'),s.replace('</title>','</title>\n'+HOME_LINKS));
fs.writeFileSync(path.join(__dirname,'..','manifest.webmanifest'),JSON.stringify({name:'Pickaxe to Orbit',short_name:'Pickaxe to Orbit',id:'./',start_url:'./',scope:'./',display:'fullscreen',orientation:'landscape',background_color:'#050a1c',theme_color:'#0b1433',icons:[192,512].map(n=>({src:'icon-'+n+'.png',sizes:n+'x'+n,type:'image/png',purpose:'any'}))},null,1)+'\n');
const code=s.slice(s.lastIndexOf('<script>')+8,s.lastIndexOf('</script>'));new (require('vm').Script)(code);console.log('built',s.length)

const ex=JSON.stringify(require('vm').runInNewContext(fs.readFileSync(at('mods.js'),'utf8')+';Mods.EXAMPLE'),null,1);fs.mkdirSync(at('../mods'),{recursive:true});fs.writeFileSync(at('../mods/example-mod.json'),ex+'\n');
fs.writeFileSync(at('../mods/example-planets.json'),JSON.stringify(require('vm').runInNewContext(fs.readFileSync(at('mods.js'),'utf8')+';Mods.PLANETS'),null,1)+'\n');
