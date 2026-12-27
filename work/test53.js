// The Fabulous graphics level, reflections and weather. "standalone" runs it in that version.
const {launch,sleep}=require('./t.js'),path=require('path'),own=process.argv[2]=='standalone',tag=own?'[fabulous/standalone]':'[fabulous]';let bad=0,window_;const ck=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',tag,n,x===''?'':JSON.stringify(x))};
(async()=>{const B=await launch(own?path.join(__dirname,'..','standalone'):undefined),p=await B.page();try{
 await p.js(`localStorage.le_opts='{"gfx":"high","sound":false,"puffy":false}';document.getElementById('sand').click();0`);await p.until('!!window.__ev',40000);await p.until("!document.getElementById('loading')",20000);
 ck('Auto never picks Fabulous',await p.ev("LEVELS.indexOf(autoLevel())<3"));
 await p.ev("(()=>{const e=['tank',pos.x,H(pos.x,pos.z-7),pos.z-7,0,0];S.placed.push(e);spawn(e);const q=['tracking station',pos.x+9,H(pos.x+9,pos.z-14),pos.z-14,0,0];S.placed.push(q);spawn(q);window.__steel=steel.roughness;0})()");await sleep(800);
 ck('no reflections on High',await p.ev('!shine.rt&&!steel.envMap'));
 // The quality button goes from High to Fabulous, which brings 3D clouds.
 const press=t=>p.js(`(()=>{const b=[...document.querySelectorAll('#smelt button')].find(b=>b.textContent.startsWith('${t}'));if(b)b.click();return b?b.textContent:''})()`);
 await p.ev('openGraphics();0');await press('Quality');ck('High is followed by Fabulous',await p.ev("opts.gfx=='fabulous'&&opts.puffy&&G.shade==1&&G.shiny==1"),await p.ev('opts.gfx'));await p.ev('closeSmelt();0');await sleep(4500);
 ck('polished parts mirror the surroundings',await p.ev('shine.mats.size>2&&[...shine.mats.keys()].every(m=>m.envMap===shine.tex.texture)'),await p.ev('shine.mats.size'));
 ck('soft shading is drawn',await p.ev('picture.compose.uniforms.aoK.value>.5'));ck('it runs smoothly',await p.ev('frameAverage<40'),await p.ev('+frameAverage.toFixed(1)'));
 const dry=await p.ev('(()=>{for(let t=100;t<90000;t+=7){const n=globalAt(pos.x,py,pos.z).normalize();if(CLOUDS.storm(n.x,n.y,n.z,CLOUDS.phases(t))==0){solarTime=t;return t}}return 0})()');await sleep(1500);ck('dry when the sky is clear',dry>0&&await p.ev('wx.rain<.05&&wx.mist<.0003'));
 const wet=await p.ev('(()=>{for(let t=100;t<90000;t+=7){const n=globalAt(pos.x,py,pos.z).normalize();if(CLOUDS.storm(n.x,n.y,n.z,CLOUDS.phases(t))>.95){solarTime=t;return t}}return 0})()');await sleep(4500);ck('a storm brings rain',wet>0&&await p.ev('wx.rain>.8&&wx.storm>.8&&rainMesh.visible'),await p.ev('[wx.rain,wx.storm]'));
 await p.ev('lightning();0');await sleep(40);ck('lightning flashes and fades',await p.ev('wx.left>0'));await sleep(900);ck('and is over soon',await p.ev('wx.flash==0&&!wx.bolt.visible'));
 ck('the graphics card and the game agree where it storms',await p.ev(`(()=>{picture.S.wOn.value=1;const ph=CLOUDS.phases(solarTime);picture.S.wp.value.fromArray(ph);const w=512,h=256,a=picture.flat(w,h);let inS=0,nS=0,inD=0,nD=0;for(let i=0;i<4000;i++){const x=Math.random()*w|0,y=20+Math.random()*(h-40)|0,u=(x+.5)/w*Math.PI*2,b=(1-(y+.5)/h)*Math.PI,s=CLOUDS.storm(-Math.cos(u)*Math.sin(b),Math.cos(b),Math.sin(u)*Math.sin(b),ph),c=a[(y*w+x)*4]/255;if(s>.6){inS+=c;nS++}else if(s==0){inD+=c;nD++}}return [inS/nS,inD/nD].map(v=>+v.toFixed(2))})()`).then(r=>(window_=r,r[0]>.42&&r[0]>r[1]*4)),window_);
 await p.ev('toggleMap(true);0');await sleep(2500);ck('the map shows the weather',await p.ev("mapOpen&&mapCloudKind=='puffy'"));await p.shot(own?'q53s.jpg':'q53.jpg');await p.ev('mapOpen&&toggleMap();0');await sleep(400);
 await p.ev('opts.weather=false;0');await sleep(300);ck('weather can be switched off',await p.ev('wx.rain==0&&!rainMesh.visible'));await p.ev('opts.weather=true;0');
 await p.ev('openGraphics();0');await press('Quality');ck('after Fabulous comes Auto, with the clouds as they were',await p.ev("opts.gfx=='auto'&&!opts.puffy"));await p.ev("closeSmelt();opts.gfx='low';applyGfx();0");await sleep(900);
 ck('parts go back to normal',await p.ev('!shine.rt&&!steel.envMap&&steel.roughness==window.__steel'));ck('no rain without 3D clouds',await p.ev('wx.rain==0&&!rainMesh.visible'));
 ck('no script errors',!p.errs.length,p.errs[0]||'')
}catch(e){bad++;console.log('STOPPED',tag,e.message,p.errs[0]||'')}await B.stop();console.log(bad?bad+' problems':'ALL OK');process.exit(bad?1:0)})();
