// Sound and music: every place has its sound, nothing is too loud, switches work, voices are cleaned up. Run: node --experimental-websocket work/test22.js
const {launch,sleep}=require('./t.js');let bad=0;const ck=(n,ok,x='')=>{console.log((ok?'ok   ':'FAIL ')+n,x);if(!ok)bad++};
(async()=>{const B=await launch(),p=await B.page();try{
 await p.js(`localStorage.le_opts='{"gfx":"high","music":false,"vol":1}';document.getElementById('sand').click();0`);await p.until('!!window.__ev',40000);await sleep(1000);
 await p.ev("wake();window.an=audio.createAnalyser();an.fftSize=32768;snd.master.connect(an);0");await sleep(300);ck('sound is running',await p.ev('audio.state')=='running');
 // Listen for a while and give loudness and peak.
 const hear=async ms=>JSON.parse(await p.js(`(async()=>{let e=0,n=0,k=0;const end=performance.now()+${ms},d=new Float32Array(32768);while(performance.now()<end){await new Promise(r=>setTimeout(r,60));an.getFloatTimeDomainData(d);const m=Math.min(d.length,audioRate*.06|0);for(let i=d.length-m;i<d.length;i++){e+=d[i]*d[i];n++;k=Math.max(k,Math.abs(d[i]))}}return JSON.stringify({rms:Math.sqrt(e/n),peak:k})})()`.replace('audioRate','48000')));
 const lv=async n=>+(await p.ev(`snd.level['${n}']||0`)).toFixed(3);
 const show=o=>'loudness '+o.rms.toFixed(4)+' peak '+o.peak.toFixed(2);
 let h=await hear(900);ck('quiet outdoors, not silent',h.rms>.0008&&h.rms<.05,show(h));
 for(const n of ['wood','stone','ore','dig','fell','place','clank','dock','stage','ignite','chute','land','splash','bell','warn']){p.ev(`SOUNDS.${n}()`);h=await hear(420);ck(n,h.peak>.02&&h.peak<1.4,show(h));await sleep(120)}
 for(const [s,f,a,q] of [[1,20,true,'near'],[4,60,true,'big'],[2,900,true,'far'],[1,20,false,'in space']]){p.ev(`boomSound(${s},${f},${a})`);h=await hear(f>500?3600:1500);ck('explosion '+q,h.peak>.01&&h.peak<2.2,show(h))}
 // Flight: engine on the pad, wind, then the quiet of space.
 await p.ev("buildStarter();0");await sleep(400);await p.ev("launchPanel();[...document.querySelectorAll('#smelt button')].find(b=>/^Launch/.test(b.textContent)).click();fly.throttle=1;setAuto('orbit');0");await sleep(4500);
 const roar=await lv('roar');h=await hear(700);ck('engine roars at liftoff',roar>.15&&h.rms>.02&&h.peak<1.6,roar+' '+show(h));
 await p.ev("(()=>{const f=fly,b=nearBody(f),u=f.p.clone().sub(b.p).normalize(),e=new V(-u.y,u.x,0).normalize();f.auto=null;f.phase='Flight';f.rel=null;f.p.copy(b.p).addScaledVector(u,b.r+120);f.v.copy(b.v).addScaledVector(e,170);f.throttle=f.engineThrottle=0})()");await sleep(500);const rush=await lv('rush');ck('air rushes past at speed',rush>.1,rush);
 await p.ev("(()=>{const f=fly,b=nearBody(f),u=f.p.clone().sub(b.p).normalize(),e=new V(-u.y,u.x,0).normalize();f.p.copy(b.p).addScaledVector(u,b.r+1200);f.v.copy(b.v).addScaledVector(e,Math.sqrt(b.mu/(b.r+1200)));f.spin=[0,0,0]})()");await sleep(700);ck('no wind in space',await lv('rush')===0&&await lv('roar')===0&&await lv('breeze')===0);
 await p.ev("fly.throttle=1;0");await sleep(900);const hum=await lv('roar');ck('engine in space is much quieter',hum<roar*.45,hum);
 // Music by place.
 await p.ev("fly.throttle=0;opts.sound=false;opts.music=true;0");await sleep(3500);h=await hear(1200);ck('music plays in space',h.rms>.002&&h.peak<.9&&await p.ev('snd.mood')=='space',show(h));ck('space has its own music',await p.ev('snd.drift===true&&snd.piece>=0'));
 await p.ev("opts.music=false;0");await sleep(3500);h=await hear(500);ck('both switches off means silence',h.rms<.0006,show(h));
 await p.ev("opts.sound=opts.music=true;leaveFlight();snd.next=0;0");await sleep(1500);ck('other music on the ground',/day|night/.test(await p.ev('snd.mood'))&&await p.ev('snd.drift')===false);
 const c=await p.ev("(()=>{let t=performance.now();for(let i=0;i<300;i++)soundTick();return (performance.now()-t)/300})()");ck('light to run',c<.8,c.toFixed(3)+' ms, 16 times a second');
 await p.ev("pauseGame();0");await sleep(700);h=await p.ev("snd.loops.gain.value");ck('loops stop in the pause menu',h<.05,h);
 await p.ev("openSettings()");await p.shot('s-settings.jpg');ck('no errors',!p.errs.length&&!p.logs.some(l=>/sound/.test(l)),p.errs[0]||p.logs.find(l=>/sound/.test(l))||'')}catch(e){console.log('STOPPED',e.message,p.errs.slice(0,2));bad++}
 console.log(bad?bad+' problems':'ALL OK');await B.stop();process.exit(bad?1:0)})();
