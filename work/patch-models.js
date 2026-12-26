// Detailed machines. Each one is built once, its pieces are joined by material, and then copied.
const fs=require('fs'),p=__dirname+'/base.html';let s=fs.readFileSync(p,'utf8');
const r=(a,b)=>{const c=s.split(a).length-1;if(c!==1)throw Error(c+' matches: '+a.slice(0,90));s=s.replace(a,()=>b)};
r("function make(id){const g=new T.Group(),i=+id;g.userData={id,spin:[],smoke:[]};\n",String.raw`// ---- Machines. Built once from many small pieces, joined by material, and copied for every one you place.
// The first child is an unseen block: what you bump into and aim at.
const paintOf=(()=>{const L={};return (c,o={})=>L[c+JSON.stringify(o)]||=mat(c,{flatShading:false,roughness:.55,...o})})();
const MACHINES={
 // Kiln: a clay dome over a stone ring, with a pile of firewood
 3:{core:[2,1.4,2],smoke:[0,2,-.3,.7],build(k){
  const clay=paintOf(0xb0714a,{roughness:.95}),soot=paintOf(0x1c1816,{roughness:1});
  k.c(1,1.05,.3,20,brick,0,.15,0);k.dome(.92,1.05,clay,0,.3,0);for(const y of [.55,.85])k.ring(.92*Math.sqrt(1-((y-.3)/1.05)**2)+.005,.025,paintOf(0x8c5637,{roughness:1}),0,y,0);
  k.c(.2,.27,.55,14,clay,0,1.5,-.3);k.ring(.21,.045,soot,0,1.78,-.3);k.c(.15,.15,.03,12,soot,0,1.775,-.3);
  k.arch(.36,.34,.3,brick,0,.3,.78,.1);k.b(.6,.5,.02,soot,0,.52,.83);k.b(.5,.1,.16,glow,0,.36,.86);for(const x of [-.15,.02,.16])k.o(.075,glow,x,.44,.88);
  for(let i=0;i<5;i++)k.log(.07,.75,.8-(i>2?.07:0)+(i%3)*.14-(i>2?0:.07),.08+(i>2?.12:0),.72)}},
 // Furnace: brick body held by iron, coals behind a grate, ore waiting on top
 4:{core:[2,1.5,2],smoke:[.52,3.1,-.5,.8],build(k){
  k.b(2,.18,2,rock,0,.09,0);k.b(1.72,1.2,1.72,brick,0,.78,0);k.b(1.9,.14,1.9,rock,0,1.44,0);
  for(const x of [-.87,.87])for(const z of [-.87,.87])k.b(.09,1.2,.09,dark,x,.78,z);for(const y of [.32,1.22]){for(const z of [-.88,.88])k.b(1.76,.07,.04,dark,0,y,z);for(const x of [-.88,.88])k.b(.04,.07,1.76,dark,x,y,0)}
  k.arch(.4,.42,.16,rock,0,.3,.9,.13);k.b(.72,.62,.03,paintOf(0x17110e,{roughness:1}),0,.6,.875);k.b(.66,.16,.1,glow,0,.4,.89);for(let i=0;i<5;i++)k.o(.08,glow,-.26+i*.13,.5+(i%2)*.04,.9);
  for(let i=0;i<5;i++)k.b(.03,.46,.03,dark,-.24+i*.12,.56,.97);k.b(.62,.03,.03,dark,0,.76,.97);
  k.b(.6,.5,.04,dark,.66,.56,1.02,0,-1.05);k.c(.03,.03,.14,8,steel,.76,.56,1.12,1.57);
  k.b(.56,1.35,.56,brick,.52,2.1,-.5);k.b(.68,.12,.68,rock,.52,2.8,-.5);k.b(.36,.1,.36,paintOf(0x17110e,{roughness:1}),.52,2.84,-.5);
  k.c(.46,.26,.36,4,dark,-.42,1.69,.2,0,.785);for(let i=0;i<7;i++)k.o(.12,i%2?iron:cu,-.42+Math.cos(i*2.4)*.2,1.86+(i%3)*.03,.2+Math.sin(i*2.4)*.2)}},
 // Blast furnace: a banded stack with a hot-air ring, a stove beside it and glowing iron running out
 16:{core:[2.4,3,2.4],smoke:[0,3.9,0,.9],build(k){
  const red=paintOf(0x7c3f2c,{roughness:.7,metalness:.25});k.c(1.12,1.2,.35,24,rock,0,.17,0);k.c(.86,.98,.85,24,brick,0,.75,0);k.c(.6,.86,1.75,24,red,0,2.05,0);k.c(.68,.6,.3,24,red,0,3.07,0);
  for(const [y,q] of [[1.2,.87],[1.65,.79],[2.1,.72],[2.55,.655]])k.ring(q,.035,dark,0,y,0);
  k.ring(1.02,.085,steel,0,1.08,0);for(let i=0;i<6;i++){const a=i*1.047+.5;k.c(.05,.05,.36,8,steel,Math.cos(a)*.97,.88,Math.sin(a)*.97,0,0,0)}
  k.c(.98,.98,.05,24,dark,0,2.86,0);for(let i=0;i<10;i++){const a=i*.628;k.b(.03,.36,.03,steel,Math.cos(a)*.94,3.06,Math.sin(a)*.94)}k.ring(.94,.018,steel,0,3.24,0);
  k.c(.5,.34,.3,16,dark,0,3.38,0);k.c(.2,.24,.4,14,steel,0,3.7,0);
  k.c(.26,.26,1.7,16,paintOf(0x9aa3aa,{metalness:.5}),-.86,1.05,-.78);k.dome(.26,.2,dark,-.86,1.9,-.78);k.b(.12,.12,.5,steel,-.86,1.45,-.5);
  k.arch(.26,.26,.2,rock,0,.2,.98,.1);k.b(.42,.38,.03,glow,0,.42,.97);k.b(.34,.12,.34,rock,0,.12,1.05);k.b(.16,.04,.36,glow,0,.19,1.05);
  for(let y=.4;y<2.8;y+=.24)k.b(.3,.03,.03,steel,.3+.5,y,-.62,0,.9);for(const q of [-.13,.13])k.b(.03,2.5,.03,steel,.8+q*.62,1.6,-.62-q*.78)}},
 // Auto miner: a drill in a tripod, a motor and a crate of what it dug up
 5:{core:[2,1.4,2],smoke:[-.62,1.75,-.62,.45],build(k){
  const y=paintOf(0xe2a122,{metalness:.2,roughness:.45});for(const [x,z] of [[-.85,-.85],[.85,-.85],[-.85,.85],[.85,.85]]){k.bar(.05,y,[x,.05,z],[x*.24,2.45,z*.24]);k.c(.13,.15,.08,12,dark,x,.04,z)}
  for(const [h,q] of [[.75,.68],[1.45,.49]])for(const z of [-q,q]){k.bar(.028,dark,[-q,h,z],[q,h,z]);k.bar(.028,dark,[z,h,-q],[z,h,q])}
  k.c(.26,.26,.4,18,y,0,2.45,0);k.c(.29,.29,.07,18,dark,0,2.3,0);k.c(.13,.13,.14,14,steel,0,2.7,0);k.ring(.13,.03,steel,0,2.8,0,1.57);
  k.turn([0,1.2,0],[1.5708,0,0],t=>{t.c(.06,.06,2.1,10,steel,0,0,0,1.5708);for(let i=0;i<22;i++)t.b(.2,.09,.03,dark,Math.cos(i*.75)*.13,Math.sin(i*.75)*.13,.95-i*.082,.3,0,i*.75);t.cone(.16,.32,12,steel,0,0,1.12,1.5708)});
  k.c(.34,.42,.12,16,rock,0,.05,0);for(let i=0;i<8;i++)k.o(.09,rock,Math.cos(i*.8)*.4,.06,Math.sin(i*.8)*.4);
  k.b(.56,.42,.5,dark,-.62,.98,-.62);k.b(.5,.3,.02,y,-.62,.98,-.365);for(let i=0;i<4;i++)k.b(.4,.03,.02,dark,-.62,.88+i*.07,-.352);k.c(.05,.05,.4,10,steel,-.62,1.36,-.62);
  k.b(.66,.05,.56,plank,.62,.1,.62);for(const z of [.35,.89])k.b(.7,.34,.05,plank,.62,.24,z);for(const x of [.29,.95])k.b(.05,.34,.56,plank,x,.24,.62);for(let i=0;i<9;i++)k.o(.11,[rock,iron,cu][i%3],.62+Math.cos(i*2.4)*.2,.36+(i%2)*.05,.62+Math.sin(i*2.4)*.16)}},
 // Steam engine: a riveted boiler, brass fittings and a big flywheel
 6:{core:[2,1.5,2],smoke:[-.6,2.75,-.25,.75],build(k){
  const green=paintOf(0x2c5a45,{metalness:.35,roughness:.42}),brass=paintOf(0xc79a3f,{metalness:.75,roughness:.28});for(const z of [-.68,.2])k.b(1.9,.12,.14,dark,0,.16,z);for(const x of [-.7,.1,.75])k.b(.16,.12,1.1,plank,x,.06,-.24);
  k.c(.46,.46,1.35,28,green,-.2,.82,-.24,0,0,1.5708);for(const x of [-.72,-.3,.12])k.ring(.465,.022,brass,x,.82,-.24,0,1.5708);k.c(.48,.48,.08,28,dark,-.9,.82,-.24,0,0,1.5708);k.c(.12,.12,.04,16,brass,-.95,.82,-.24,0,0,1.5708);
  k.b(.55,1,1,dark,.68,.66,-.24);k.b(.02,.36,.46,brass,.965,.56,-.24);k.b(.02,.24,.34,glow,.98,.54,-.24);for(let i=0;i<4;i++)k.b(.03,.28,.025,dark,.99,.54,-.36+i*.08);
  k.c(.13,.13,1.1,16,dark,-.6,1.75,-.25);k.c(.21,.13,.22,16,dark,-.6,2.38,-.25);k.ring(.21,.02,brass,-.6,2.49,-.25);k.c(.15,.15,.24,16,brass,-.05,1.36,-.25);k.dome(.15,.13,brass,-.05,1.48,-.25);
  k.c(.02,.02,.2,8,brass,.45,1.24,-.1);k.o(.05,brass,.45,1.37,-.1);k.c(.09,.09,.03,16,paintOf(0xf2efe4),.3,1.22,.14,1.2);k.ring(.09,.014,brass,.3,1.225,.152,-.37);
  k.c(.15,.15,.5,18,dark,-.62,.5,.44,0,0,1.5708);k.c(.16,.16,.04,18,brass,-.36,.5,.44,0,0,1.5708);k.bar(.022,steel,[-.36,.5,.44],[.28,.56,.5]);k.b(.14,.55,.12,dark,.35,.32,.4);
  k.turn([.35,.62,.72],[0,0,0],t=>{t.ring(.52,.05,paintOf(0xa23325,{metalness:.3,roughness:.4}),0,0,0,1.5708);t.c(.09,.09,.16,14,steel,0,0,0,1.5708);for(let i=0;i<6;i++)t.b(.045,1,.035,paintOf(0xa23325,{metalness:.3,roughness:.4}),0,0,0,0,0,i*.5236)})}},
 // Refinery: two columns with walkways, a tank, pipes and a small flare
 8:{core:[2,1.5,2],smoke:[.72,3.5,-.68,.5],build(k){
  const w=paintOf(0xdfe5e8,{metalness:.35,roughness:.38}),o=paintOf(0xd8702a,{roughness:.5});k.b(2,.14,2,rock,0,.07,0);
  k.c(.3,.3,2.7,24,w,-.5,1.49,-.5);k.dome(.3,.2,w,-.5,2.84,-.5);k.c(.21,.21,1.9,20,w,.2,1.09,-.62);k.dome(.21,.15,w,.2,2.04,-.62);for(const y of [.6,1.3,2,2.6])k.ring(.305,.02,steel,-.5,y,-.5);for(const y of [.7,1.5])k.ring(.215,.018,steel,.2,y,-.62);
  for(const y of [1.65,2.45]){k.c(.52,.52,.035,20,dark,-.5,y,-.5);for(let i=0;i<9;i++){const a=i*.7;k.c(.012,.012,.26,6,o,-.5+Math.cos(a)*.5,y+.14,-.5+Math.sin(a)*.5)}k.ring(.5,.014,o,-.5,y+.27,-.5)}
  for(const z of [-.1,.1])k.b(.025,2.4,.025,o,-.93,1.3,-.5+z);for(let y=.3;y<2.4;y+=.18)k.b(.02,.02,.2,o,-.93,y,-.5);
  k.c(.36,.36,1.3,24,w,.18,.68,.5,0,0,1.5708);for(const x of [-.47,.83])k.dome(.36,.16,w,x,.68,.5,x<0?1.5708:-1.5708);for(const x of [-.25,.6])k.b(.14,.3,.6,dark,x,.28,.5);for(const x of [-.25,.6])k.ring(.365,.018,o,x,.68,.5,0,1.5708);
  k.pipe(.05,steel,[[-.5,2.95,-.5],[-.5,3.12,-.5],[.2,3.12,-.62],[.2,2.1,-.62]]);k.pipe(.045,o,[[.2,.45,-.42],[.2,.45,-.1],[.2,1.2,-.1],[.2,1.2,.5],[.2,1,.5]]);k.pipe(.045,steel,[[-.5,.5,-.2],[-.5,.5,.1],[-.75,.5,.1],[-.75,.5,.8],[-.75,.12,.8]]);
  k.pipe(.035,steel,[[.4,1.75,-.62],[.72,1.75,-.68],[.72,3.1,-.68]]);k.c(.06,.045,.14,10,dark,.72,3.15,-.68);k.cone(.07,.34,10,glow,.72,3.38,-.68);
  k.b(.3,.42,.12,dark,.78,.4,-.05);k.b(.2,.12,.02,paintOf(0x5dff9a,{emissive:0x2bd06a,emissiveIntensity:.8}),.78,.5,.02);k.turn([-.75,.62,.45],[1.5708,0,0],t=>{t.ring(.12,.018,paintOf(0xc9402c),0,0,0,1.5708);t.b(.22,.02,.02,paintOf(0xc9402c),0,0,0);t.b(.02,.22,.02,paintOf(0xc9402c),0,0,0)})}},
 // Sawmill: a log on its carriage running into a toothed blade
 13:{core:[2.2,.85,1],build(k){
  for(const x of [-.95,0,.95])for(const z of [-.4,.4])k.b(.12,.62,.12,plank,x,.31,z);for(const z of [-.4,.4])k.b(2.1,.1,.08,plank,0,.2,z);k.b(2.2,.08,.42,plank,0,.66,-.29);k.b(2.2,.08,.42,plank,0,.66,.29);
  for(const z of [-.32,.1])k.b(2.1,.03,.04,steel,0,.715,z);k.log(.17,1.15,-.52,.9,-.12,1);k.b(.05,.22,.4,dark,-1.02,.83,-.12);k.b(.75,.05,.2,paintOf(0xd9a86a,{roughness:.9}),.62,.74,-.26);k.b(.75,.05,.2,paintOf(0xd9a86a,{roughness:.9}),.66,.79,-.24);
  k.b(.4,.3,.3,paintOf(0x2c5a45,{metalness:.3}),.1,.4,.27);k.c(.1,.1,.06,14,dark,.1,.5,.45,1.5708);for(let i=0;i<9;i++)k.o(.09,paintOf(0xd9b27c,{roughness:1}),.12+Math.cos(i*2.4)*.22,.05,Math.sin(i*2.4)*.2);
  k.b(.5,.05,.09,paintOf(0xc9402c),.1,1.33,0);k.b(.05,.62,.05,dark,.36,1.03,.1);
  k.turn([.1,.78,0],[0,0,0],t=>{t.c(.5,.5,.03,32,steel,0,0,0,1.5708);for(let i=0;i<24;i++){const a=i*.2618;t.b(.05,.07,.028,steel,Math.cos(a)*.505,Math.sin(a)*.505,0,0,0,a+.45)}t.c(.09,.09,.08,14,dark,0,0,0,1.5708)})}},
 // Windmill: a tapered tower with a shingled cap and lattice sails
 15:{core:[1.8,3.4,1.8],build(k){
  k.c(.92,1,.35,12,rock,0,.17,0);k.c(.56,.86,2.7,12,brick,0,1.68,0);k.c(.74,.74,.07,16,plank,0,2.95,0);for(let i=0;i<10;i++){const a=i*.628;k.b(.03,.24,.03,plank,Math.cos(a)*.7,3.1,Math.sin(a)*.7)}k.ring(.7,.016,plank,0,3.22,0);
  k.c(.5,.52,.45,12,plank,0,3.2,0);k.cone(.66,.75,12,paintOf(0x6b3a2c,{roughness:.9,flatShading:true}),0,3.8,0);k.o(.07,steel,0,4.2,0);
  k.arch(.22,.5,.1,rock,0,.3,.8,.08);k.b(.4,.72,.05,plank,0,.64,.82);k.o(.03,steel,.12,.62,.86);for(const [a,y] of [[1.9,1.7],[4.2,1.4],[0,2.1]]){const q=.86-(y-.33)*.111;k.b(.24,.32,.06,plank,Math.sin(a)*q,y,Math.cos(a)*q,0,a);k.b(.16,.24,.07,paintOf(0xffd98a,{emissive:0x8a5a18}),Math.sin(a)*q,y,Math.cos(a)*q,0,a)}
  k.c(.07,.07,.5,10,dark,0,3.2,.62,1.5708);k.turn([0,3.2,.86],[0,0,0],t=>{t.c(.13,.13,.16,14,dark,0,0,0,1.5708);const sail=paintOf(0xede4d0,{roughness:1,side:T.DoubleSide});for(let n=0;n<4;n++){const a=n*1.5708,at=(x,y)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)],B=(w,h,d,m,x,y,z)=>{const q=at(x,y);t.b(w,h,d,m,q[0],q[1],z,0,0,a)};
   B(.07,1.9,.06,plank,0,.95,0);B(.03,1.45,.03,plank,.4,1.15,0);for(let i=0;i<7;i++)B(.42,.025,.03,plank,.2,.45+i*.235,0);B(.36,1.38,.012,sail,.21,1.15,.022)}})}},
 // Generator: a diesel engine turning copper coils
 17:{core:[2,1.05,1.4],smoke:[.12,1.98,-.38,.45],build(k){
  const y=paintOf(0xd99a1f,{metalness:.2,roughness:.42}),lit=paintOf(0x5dff9a,{emissive:0x2bd06a,emissiveIntensity:.8});for(const z of [-.55,.55])k.b(2,.12,.14,dark,0,.06,z);k.b(1.85,.2,1.05,dark,0,.22,0);
  k.b(.82,.62,.74,y,.12,.64,0);k.b(.66,.14,.5,dark,.12,1.02,0);for(let i=0;i<4;i++)k.c(.055,.055,.09,12,steel,-.1+i*.15,1.12,.12);for(let i=0;i<5;i++)k.b(.6,.035,.02,dark,.12,.46+i*.085,.38);k.b(.86,.05,.78,dark,.12,.35,0);
  k.b(.12,.86,.94,y,.78,.76,0);k.b(.03,.7,.78,dark,.85,.76,0);for(let i=0;i<9;i++)k.b(.03,.7,.018,steel,.875,.76,-.34+i*.085);k.c(.05,.05,.08,10,steel,.78,1.22,.2);k.pipe(.04,dark,[[.5,.96,.2],[.62,1.06,.2],[.76,1.06,.2]]);
  k.pipe(.05,steel,[[.12,.95,-.3],[.12,1.12,-.38],[.12,1.72,-.38]]);k.c(.09,.09,.34,16,dark,.12,1.38,-.38);k.b(.14,.02,.12,steel,.15,1.78,-.38,0,0,.5);
  for(const x of [-.4,-.95]){k.ring(.38,.045,y,x,.72,0,0,1.5708);k.b(.08,.24,.4,dark,x,.36,0)}for(let i=0;i<6;i++){const a=i*1.047+.52;k.c(.02,.02,.55,8,steel,-.675,.72+Math.sin(a)*.38,Math.cos(a)*.38,0,0,1.5708)}k.c(.13,.13,.1,14,dark,-.99,.72,0,0,0,1.5708);
  k.turn([-.675,.72,0],[0,1.5708,0],t=>{t.c(.05,.05,.75,10,steel,0,0,0,1.5708);t.c(.17,.17,.44,14,dark,0,0,0,1.5708);const wire=paintOf(0xc8743a,{metalness:.7,roughness:.3});for(let i=0;i<6;i++){const a=i*1.047;t.b(.13,.13,.46,wire,Math.cos(a)*.21,Math.sin(a)*.21,0,0,0,a)}});
  k.b(.44,.4,.1,dark,-.32,1.1,.44,-.12);k.b(.05,.5,.05,dark,-.32,.7,.45);k.b(.2,.12,.02,lit,-.4,1.18,.495,-.12);for(let i=0;i<3;i++)k.c(.032,.032,.02,12,i?i>1?paintOf(0xc9402c):lit:paintOf(0xf2efe4),-.45+i*.12,1.02,.485,1.45);k.c(.035,.035,.02,12,paintOf(0xf2efe4),-.18,1.18,.495,1.45)}},
 // Tracking station: a big dish on a turning yoke, and a cabin with a window
 'tracking station':{core:[3.2,3,3.2],build(k){
  const w=paintOf(0xe6ebee,{roughness:.45,metalness:.15}),wide=paintOf(0xeef2f4,{roughness:.4,metalness:.2,side:T.DoubleSide}),blue=paintOf(0x2f6f9f,{roughness:.5}),glass=paintOf(0x9fe0ff,{emissive:0x1f6f94,emissiveIntensity:.9,roughness:.2});
  k.c(1.6,1.7,.22,28,rock,0,.11,0);k.ring(1.6,.03,blue,0,.225,0);k.c(.34,.52,1.1,20,w,0,.77,-.15);k.ring(.44,.03,blue,0,.75,-.15);k.c(.44,.44,.12,20,dark,0,1.36,-.15);
  k.b(1.5,.78,.72,w,0,.61,1);k.b(1.6,.07,.84,blue,0,1.03,1);k.b(.84,.3,.03,dark,-.2,.7,1.36);k.b(.78,.25,.03,glass,-.2,.7,1.37);for(const x of [-.33,-.07])k.b(.025,.25,.04,dark,x,.7,1.375);k.b(.32,.62,.03,blue,.5,.54,1.365);k.o(.025,steel,.6,.54,1.39);k.b(.4,.06,.2,rock,.5,.25,1.45);
  k.b(.34,.18,.3,dark,.42,1.15,.92);for(let i=0;i<4;i++)k.b(.28,.014,.31,steel,.42,1.1+i*.035,.92);k.c(.02,.02,.7,8,steel,-.62,1.4,.8);k.o(.045,paintOf(0xff4a3a,{emissive:0xd02010,emissiveIntensity:1.2}),-.62,1.77,.8);k.pipe(.035,dark,[[.55,.3,.62],[.55,.3,.2],[.3,.3,-.05]]);
  k.turn([0,1.42,-.15],[0,0,0],t=>{t.c(.36,.4,.14,20,dark,0,.07,0);for(const x of [-.34,.34])t.b(.12,.72,.3,w,x,.46,0);t.c(.09,.09,.86,14,steel,0,.72,0,0,0,1.5708);
   const lean=.72,at=(y,z)=>[.72+y*Math.cos(lean)-z*Math.sin(lean),y*Math.sin(lean)+z*Math.cos(lean)],P=[];for(let i=0;i<=12;i++){const q=1.18*i/12;P.push(new T.Vector2(Math.max(.001,q),q*q*.32))}
   t.add(new T.LatheGeometry(P,36),wide,0,...at(.12,0),lean);t.ring(1.18,.028,blue,0,...at(.12+.4455,0),lean);t.c(.22,.3,.2,18,dark,0,...at(.03,0),lean);t.b(.24,.3,.5,dark,0,.72,-.42);
   for(let i=0;i<8;i++){const a=i*.7854,q=(d,h)=>{const z=Math.sin(a)*d,[Y,Z]=at(h,z);return [Math.cos(a)*d,Y,Z]};t.bar(.018,dark,q(.25,.1),q(1.1,.12+1.21*.32-.03))}
   for(let i=0;i<3;i++){const a=i*2.094+.5,q=(d,h)=>{const [Y,Z]=at(h,Math.sin(a)*d);return [Math.cos(a)*d,Y,Z]};t.bar(.016,steel,q(.85,.36),q(.06,1))}t.c(.1,.07,.16,14,dark,0,...at(1,0),lean);t.o(.05,glow,0,...at(1.12,0))})}},
 // Launch pad: a concrete deck with vents, lights, a fuel tank and a service tower
 10:{build(k){
  const con=paintOf(0x9b9d9e,{roughness:.95}),yel=paintOf(0xe6b32a,{roughness:.7}),w=paintOf(0xeef2f4,{roughness:.4,metalness:.2}),red=paintOf(0xc23a26,{roughness:.5}),black=paintOf(0x17191c,{roughness:1}),deck=(a,b,m,y=.4)=>k.add(new T.RingGeometry(a,b,48,1),m,0,y,0,-1.5708);
  k.c(3.05,3.4,.4,32,con,0,.195,0);k.c(3.3,3.42,.12,32,dark,0,.06,0);deck(0,1.02,black,.401);deck(1.02,1.12,steel,.403);deck(1.72,1.84,yel,.403);deck(2.82,2.9,yel,.403);
  for(let i=0;i<8;i++){const a=i*.7854+.39;k.b(.1,.006,.42,yel,Math.sin(a)*1.45,.402,Math.cos(a)*1.45,0,a)}for(let i=0;i<9;i++)k.b(1.7-Math.abs(i-4)*.17,.012,.05,steel,0,.402,-.8+i*.2);
  for(let i=0;i<12;i++){const a=i*.5236+.26;if(Math.abs(Math.sin(a)*3-2.5)<.75&&Math.abs(Math.cos(a)*3)<1.2)continue;k.c(.07,.09,.1,10,dark,Math.sin(a)*2.96,.45,Math.cos(a)*2.96);k.o(.055,glow,Math.sin(a)*2.96,.52,Math.cos(a)*2.96)}
  const X=2.62,q=.3,H=7;for(const x of [-q,q])for(const z of [-q,q])k.b(.08,H,.08,red,X+x,.4+H/2,z);
  for(let i=0;i<7;i++){const y=.4+i,m=i%2?w:red;for(const s of [-q,q]){k.bar(.025,m,[X-q,y+.05,s],[X+q,y+.95,s]);k.bar(.025,m,[X+s,y+.95,-q],[X+s,y+.05,q]);k.b(.6,.05,.05,m,X,y+1,s);k.b(.05,.05,.6,m,X+s,y+1,0)}}
  for(const y of [2.4,4.4,6.4]){k.b(.95,.04,.95,dark,X,y,0);for(const s of [-.46,.46]){k.b(.95,.025,.025,yel,X,y+.32,s);k.b(.025,.025,.95,yel,X+.46,y+.32,s*0);for(const e of [-.46,.46])k.b(.025,.32,.025,yel,X+e,y+.16,s)}}
  for(const z of [-.12,.12])k.b(.025,H,.025,steel,X+.36,.4+H/2,z);for(let y=.6;y<7.2;y+=.24)k.b(.025,.025,.24,steel,X+.36,y,0);
  k.b(.75,.09,.09,red,X-.62,4.7,0);k.b(.75,.05,.05,w,X-.62,4.95,0);k.pipe(.04,black,[[X-.3,2.7,.2],[X-.7,2.45,.2],[X-.95,2.6,.2]]);k.c(.07,.07,.12,12,steel,X-.98,2.62,.2,0,0,1.2);
  k.b(.12,.5,.12,steel,X,7.65,0);k.o(.1,paintOf(0xff4a3a,{emissive:0xd02010,emissiveIntensity:1.2}),X,7.95,0);for(const z of [-.5,.5]){k.b(.1,.16,.22,dark,X-.42,6.7,z*.8);k.b(.02,.12,.18,paintOf(0xfff4d0,{emissive:0xffe6a0,emissiveIntensity:.9}),X-.48,6.7,z*.8)}
  k.c(.27,.27,1,22,w,-2.36,.85,-1.36,1.5708,0,1.05);k.ring(.275,.02,red,-2.36,.85,-1.36,0,.524);for(const e of [-1,1])k.b(.36,.3,.08,dark,-2.36-e*.16,.52,-1.36+e*.28,0,.524);k.pipe(.035,steel,[[-2.05,.55,-1.2],[-1.75,.45,-1],[-1.15,.45,-.55]])}},
 1:{build(k){
  for(let i=0;i<9;i++)k.o(.17+.03*Math.sin(i*4),rock,Math.cos(i*.698)*.62,.09,Math.sin(i*.698)*.62);k.c(.5,.55,.05,14,paintOf(0x1c1816,{roughness:1}),0,.03,0);for(let i=0;i<6;i++){const a=i*1.047;k.bar(.06,bark,[Math.cos(a)*.44,.06,Math.sin(a)*.44],[-Math.cos(a)*.06,.58,-Math.sin(a)*.06])}
  for(let i=0;i<6;i++)k.o(.08,glow,Math.cos(i*2.4)*.2,.09,Math.sin(i*2.4)*.2);k.cone(.26,.85,9,glow,0,.5,0);k.cone(.15,.6,8,paintOf(0xffe08a,{emissive:0xffc040,emissiveIntensity:1.3}),.02,.42,.13);for(const [x,z,h] of [[.17,.03,.5],[-.14,.1,.55],[0,-.17,.45]])k.cone(.11,h,7,glow,x,.3,z);
  const l=new T.PointLight(0xff8a30,1.5,14);l.position.y=1;k.g.add(l)}},
 lamp:{core:[.3,2.5,.3],build(k){
  k.c(.17,.2,.14,12,dark,0,.07,0);k.c(.1,.13,.3,12,dark,0,.28,0);k.c(.045,.06,2.1,12,dark,0,1.3,0);for(const y of [.45,2.2])k.ring(.06,.018,steel,0,y,0);k.c(.17,.09,.08,6,dark,0,2.36,0);k.c(.12,.1,.3,6,glow,0,2.55,0);for(let i=0;i<6;i++){const a=i*1.047+.52;k.b(.02,.34,.02,dark,Math.sin(a)*.14,2.55,Math.cos(a)*.14)}k.cone(.23,.18,6,dark,0,2.8,0);k.o(.03,steel,0,2.91,0);
  const l=new T.PointLight(0xffd080,1.4,16);l.position.y=2.5;k.g.add(l)}},
 chest:{core:[1,.72,.7],build(k){
  const band=paintOf(0x3c444d,{metalness:.6,roughness:.4}),brass=paintOf(0xc79a3f,{metalness:.75,roughness:.28});k.b(.96,.44,.64,plank,0,.24,0);k.add(new T.CylinderGeometry(.32,.32,.96,18,1,false,0,Math.PI),plank,0,.46,0,0,0,1.5708).scale.x=.72;
  for(const x of [-.36,.36]){k.b(.08,.46,.67,band,x,.24,0);k.add(new T.CylinderGeometry(.335,.335,.08,18,1,false,0,Math.PI),band,x,.46,0,0,0,1.5708).scale.x=.72}k.b(.98,.045,.66,band,0,.45,0);k.b(.98,.05,.66,band,0,.03,0);k.b(.15,.18,.04,brass,0,.43,.335);k.b(.03,.06,.05,band,0,.41,.34);for(const x of [-.5,.5])k.ring(.07,.014,band,x,.3,0,0,1.5708)}}
};
const TEMPLATES={},UP=new V(0,1,0);
function machineTools(g,turns){
 const k={g,add(q,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){const o=mesh(q,m,x,y,z,g);o.rotation.set(rx,ry,rz);return o},b:(w,h,d,m,...a)=>k.add(box(w,h,d),m,...a),c:(a,b,h,n,m,...e)=>k.add(cyl(a,b,h,n),m,...e),cone:(q,h,n,m,...a)=>k.add(new T.ConeGeometry(q,h,n),m,...a),
  o:(q,m,...a)=>k.add(ico(q,1),m,...a),ring:(q,w,m,x,y,z,rx=0,rz=0)=>k.add(new T.TorusGeometry(q,w,6,28).rotateX(1.5708),m,x,y,z,rx,0,rz),dome:(q,h,m,x,y,z,rz=0)=>{const o=k.add(new T.SphereGeometry(q,24,10,0,TAU,0,1.5708),m,x,y,z,0,0,rz);o.scale.y=h/q;return o},
  bar(w,m,a,b){const A=new V(...a),B=new V(...b),d=B.clone().sub(A),o=k.add(cyl(w,w,d.length(),8),m,...A.add(B).multiplyScalar(.5).toArray());o.quaternion.setFromUnitVectors(UP,d.normalize());return o},
  pipe(w,m,L){for(let i=1;i<L.length;i++){k.bar(w,m,L[i-1],L[i]);if(i<L.length-1)k.add(new T.SphereGeometry(w*1.15,10,8),m,...L[i])}},
  arch(w,h,d,m,x,y,z,t){for(const e of [-1,1])k.b(t,h,d,m,x+e*(w+t/2),y+h/2,z);for(let i=0;i<7;i++){const a=(i+.5)*Math.PI/7;k.b((w+t)*.47,t,d,m,x+Math.cos(a)*(w+t/2),y+h+Math.sin(a)*(w+t/2)*.6,z,0,0,Math.atan2(Math.cos(a)*.6,-Math.sin(a)))}},
  log(q,h,x,y,z,flat){const o=k.c(q,q,h,10,bark,x,y,z,flat?0:1.5708,0,flat?1.5708:0),e=paintOf(0xd9a86a,{roughness:.9});for(const s of [-1,1])k.c(q*.86,q*.86,.012,10,e,flat?x+s*h/2:x,y,flat?z:z+s*h/2,flat?0:1.5708,0,flat?1.5708:0);return o},
  turn(p,rot,fn){const h=new T.Group(),t=new T.Group();h.position.set(...p);h.rotation.set(...rot);h.add(t);g.add(h);t.name='spin';turns.push(t);fn(machineTools(t,turns))}};return k
}
// Joins everything in a group that has the same material.
function weld(g){
 const by=new Map();for(const o of [...g.children])if(o.isMesh){const L=by.get(o.material);L?L.push(o):by.set(o.material,[o]);g.remove(o)}
 for(const [m,L] of by){const P=[],N=[],U_=[],n3=new T.Matrix3(),v=new V();for(const o of L){o.updateMatrix();n3.getNormalMatrix(o.matrix);const q=o.geometry.index?o.geometry.toNonIndexed():o.geometry,a=q.attributes;for(let i=0;i<a.position.count;i++){v.fromBufferAttribute(a.position,i).applyMatrix4(o.matrix);P.push(v.x,v.y,v.z);v.fromBufferAttribute(a.normal,i).applyMatrix3(n3).normalize();N.push(v.x,v.y,v.z);U_.push(a.uv.getX(i),a.uv.getY(i))}}
  const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setAttribute('normal',new T.Float32BufferAttribute(N,3));q.setAttribute('uv',new T.Float32BufferAttribute(U_,2));q.shared=true;mesh(q,m,0,0,0,g)}
}
function buildMachine(id){
 const d=MACHINES[id],g=new T.Group(),turns=[];d.build(machineTools(g,turns));weld(g);turns.forEach(weld);const c=d.core;
 if(c){const o=mesh(box(...c),dark,0,c[1]/2,0,g);o.visible=false;o.geometry.shared=true;g.remove(o);g.children.unshift(o);o.parent=g}
 if(d.smoke){const [x,y,z,s]=d.smoke,q=new T.IcosahedronGeometry(.25,1);q.shared=true;for(let i=0;i<4;i++){const o=mesh(q,mat(id==16||id==4?0x8d8d8d:0xc9c9c9,{transparent:true,opacity:.4,flatShading:false,depthWrite:false}),x,y,z,g);o.castShadow=false;o.name='smoke';o.userData={o:i/4,y,s}}}
 return g
}
function make(id){
if(Object.hasOwn(MACHINES,id)){const g=(TEMPLATES[id]||=buildMachine(id)).clone();g.userData={id,spin:[],smoke:[]};g.traverse(o=>{if(o.name=='spin')g.userData.spin.push(o);if(o.name=='smoke'){o.material=o.material.clone();g.userData.smoke.push(o)}});return g}
const g=new T.Group(),i=+id;g.userData={id,spin:[],smoke:[]};
`);
// The old shapes go
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0||s.indexOf(a,i+1)>=0)throw Error('cut '+a.slice(0,60));s=s.slice(0,i)+s.slice(j)};
cut("else if(id=='tracking station'){\n mesh(","else if(id=='wing panel'){");cut("else if(id=='lamp'){","else if(id=='hull')");cut("else if(i==13){","else if(i==11){");
r("p.position.y=3+k*3;p.scale.setScalar(.5+k*2);","const q=p.userData;p.position.y=q.y==null?3+k*3:q.y+k*3*q.s;p.scale.setScalar((.5+k*2)*(q.s||1));");
r("id=='tracking station'?new T.Box3().setFromObject(g):tankSpec[id]","tankSpec[id]");
s=s.replace(/function stationTier\(o\)\{.*\}\n/,()=>`function stationTier(o){
 if(o.userData.tier||o.userData.e?.[12]?.tier!=2)return;o.userData.tier=2;const g=new T.Group(),k=machineTools(g,[]),w=paintOf(0xe6ebee,{roughness:.45,metalness:.15});
 k.ring(1.62,.045,glow,0,.24,0);for(const [x,z] of [[-1.22,-.55],[1.22,-.55]]){k.c(.05,.08,1.5,10,steel,x,.95,z);k.dome(.32,.13,w,x,1.76,z,x<0?2.2:-2.2);k.c(.1,.1,.12,12,dark,x,1.68,z);k.o(.045,glow,x+(x<0?-.2:.2),1.98,z)}
 weld(g);o.add(g)}
`);
fs.writeFileSync(p,s);console.log('patched')
