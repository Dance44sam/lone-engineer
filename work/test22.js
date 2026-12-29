// Sound and music: every place has its sound, nothing is too loud, switches work, voices are cleaned up. Run: node --experimental-websocket work/test22.js
const {launch,sleep}=require('./t.js');let bad=0;const ck=(n,ok,x='')=>{console.log((ok?'ok   ':'FAIL ')+n,x);if(!ok)bad++};
(async()=>{const B=await launch(process.argv[2]&&require('path').resolve(process.argv[2])),p=await B.page();try{
 await p.js(`localStorage.le_opts='{"gfx":"high","music":false,"vol":1}';document.getElementById('sand').click();0`);await p.until('!!window.__ev',40000);await sleep(1000);
 await p.ev("wake();window.an=audio.createAnalyser();an.fftSize=32768;snd.master.connect(an);0");await sleep(300);ck('sound is running',await p.ev('audio.state')=='running');
 // Listen for a while and give loudness and peak.
 const hear=async ms=>JSON.parse(await p.js(`(async()=>{let e=0,n=0,k=0;const end=performance.now()+${ms},d=new Float32Array(32768);while(performance.now()<end){await new Promise(r=>setTimeout(r,60));an.getFloatTimeDomainData(d);const m=Math.min(d.length,audioRate*.06|0);for(let i=d.length-m;i<d.length;i++){e+=d[i]*d[i];n++;k=Math.max(k,Math.abs(d[i]))}}return JSON.stringify({rms:Math.sqrt(e/n),peak:k})})()`.replace('audioRate','48000')));
 const lv=async n=>+(await p.ev(`snd.level['${n}']||0`)).toFixed(3);
 const show=o=>'loudness '+o.rms.toFixed(4)+' peak '+o.peak.toFixed(2);
 let h=await hear(900);ck('quiet outdoors, not silent',h.rms>.0008&&h.rms<.05,show(h));
 for(const n of ['wood','stone','ore','dig','fell','place','clank','dock','stage','ignite','chute','land','splash','bell','warn']){p.ev(`SOUNDS.${n}()`);h=await hear(420);ck(n,h.peak>.02&&h.peak<1.4,show(h));await sleep(120)}
 for(const [s,f,a,q] of [[1,20,true,'near'],[4,60,true,'big'],[2,900,true,'far'],[1,20,false,'in space']]){p.ev(`boomSound(${s},${f},${a})`);h=await hear(f>500?3600:1500);ck('explosion '+q,h.peak>.01&&h.peak<2.2,show(h))}
 // Rain: long recordings with no click where they start again, one more layer of drops, and nothing of it in snow.
 const rain=JSON.parse(await p.ev(`(()=>{const made=[],old=audio.createBufferSource.bind(audio);audio.createBufferSource=()=>{const o=old();made.push(o);return o};const was=[wx.rain,wx.kind,wx.roof];const t=performance.now();wx.rain=1;wx.kind='rain';wx.roof=0;soundTick();const ms=performance.now()-t,wet=['rain','rainlow','drops'].map(n=>+(snd.level[n]||0).toFixed(3));wx.kind='snow';soundTick();const snow=snd.level.drops;wx.kind='rain';soundTick();delete audio.createBufferSource;
  const B=made.map(o=>o.buffer).filter(b=>b&&b.duration>10);const seam=[...B,snd.brown].map(b=>{const d=b.getChannelData(0),n=d.length;let e=0;for(let i=1;i<4000;i++)e+=Math.abs(d[i]-d[i-1]);return +(Math.abs(d[0]-d[n-1])/(e/3999)).toFixed(1)});return JSON.stringify({ms,wet,snow,len:B.map(b=>+b.duration.toFixed(1)),seam})})()`));
 ck('rain is long, soft and quick to make',rain.len.length==4&&Math.min(...rain.len)>17&&rain.wet[0]>.02&&rain.wet[0]<.08&&rain.wet[2]>.02&&rain.snow===0&&rain.ms<250,JSON.stringify(rain));ck('no click where the rumble starts again',rain.seam[2]<6&&rain.seam[4]<6,rain.seam);
 // In a house, under a bare roof, in the open and in a cave.
 const hush=JSON.parse(await p.ev(`(()=>{const keep=[pos.clone(),py,den],out={};pos.set(30,0,30);const g=surfaceY(30,30);py=g+1.7;cam.position.set(30,py,30);wx.rain=1;wx.kind='rain';const up=new V(0,1,0),level=()=>{wx.rain=1;wx.roof=roofRay.set(cam.position,up)||roofRay.intersectObjects(objs,true).length?6:0;wx.indoors=!!wx.roof&&walledIn(up);for(let i=0;i<60;i++)soundTick();return ['rain','rainlow','drops'].map(n=>+(snd.level[n]||0).toFixed(3))};
  const n0=objs.length,put=L=>{for(const [x,y,z] of L)spawn(['block',30+x,g+y,30+z,0,here]);sc.updateMatrixWorld(true)},clear=()=>{for(const o of objs.splice(n0))sc.remove(o)};
  den=null;out.open=level();const roof=[],walls=[];for(let x=-4;x<=4;x+=2)for(let z=-4;z<=4;z+=2){roof.push([x,4,z]);if((Math.abs(x)==4||Math.abs(z)==4)&&!(x==0&&z==4))walls.push([x,0,z],[x,2,z])}
  put(roof);out.roofOnly=level();put(walls);out.house=level();clear();out.after=level();den={floor:g,roof:g+3};out.cave=level();den={floor:g,roof:null};out.pit=level();den=null;out.again=level();
  pos.copy(keep[0]);py=keep[1];den=keep[2];return JSON.stringify(out)})()`));const none=L=>L.every(v=>v===0),some=L=>L.every(v=>v>.01);
 ck('no rain is heard in a house with an open door, or in a cave',none(hush.house)&&none(hush.cave),JSON.stringify(hush));ck('it is heard outside, in an open pit, and under a bare roof more softly',some(hush.open)&&some(hush.after)&&some(hush.pit)&&some(hush.again)&&some(hush.roofOnly)&&hush.roofOnly[0]<hush.open[0]);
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
