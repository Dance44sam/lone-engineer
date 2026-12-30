// ---- Pipes carry ore, wood, fuel and metal between machines and chests. S.pipes keeps [from, to, pipes used].
// Machines get a number of their own the first time a pipe is joined to them.
const PIPE_MAX=40,PIPE_LEN=5,PIPE_OUT={5:()=>{const n=(has(7)?2:1)+bonus('m');return (o,p)=>{const k=n+2*p;return [['hematite',.4*k],['malachite',.3*k],['stone',.5*k],...(has(7)?[['goldore',.02*k]]:[])]}},8:()=>(o,p)=>[['fuel',1.2+.8*p]],13:()=>(o,p)=>[['wood',.5*(1+p)]],'water pump':()=>(o,p)=>[['water',pumpRate(p)]]};
S.pipes=Array.isArray(S.pipes)?S.pipes.filter(p=>Array.isArray(p)&&p.length==3&&p.every(Number.isFinite)):[];
const pidOf=o=>{const c=cellInfo(o.userData.e);return c.pid||=S.pipeNo=(+S.pipeNo||0)+1};
const nameOf=o=>o.userData.id=='chest'&&o.userData.e[6]?.name||NAME(o.userData.id);
const chestOf=o=>{const c=o.userData.e[6]||(o.userData.e[6]={inv:{},items:{}});c.inv||={};c.items||={};return c};
const isMaker=id=>id in PIPE_OUT,pipeEnd=id=>isMaker(id)||smelter(id)||isSplitter(id)||id=='chest';
// Why two machines cannot be joined in this direction, or nothing when they can.
function pipeWhy(a,b){
 const i=a.userData.id,j=b.userData.id;if(isMaker(j))return NAME(j)+' only gives things. Start the pipe there';
 if(isSplitter(j)&&i!='water pump'&&i!='chest')return 'Only water goes into an electrolyzer';if(isSplitter(i)&&j!='chest')return 'What it makes goes into a chest';if(smelter(j)&&i=='water pump')return 'Water does not go into a furnace';
 if(smelter(j)&&(smelter(i)||i=='8'))return i=='8'?'Fuel goes into a chest, not a furnace':'Metal from a furnace goes into a chest';
 const d=a.position.distanceTo(b.position);if(d>PIPE_MAX)return 'Too far apart: '+Math.round(d)+' m. A pipe reaches '+PIPE_MAX+' m';return ''
}
const pipesFor=(a,b)=>Math.max(1,Math.ceil(a.position.distanceTo(b.position)/PIPE_LEN));
let pipeList=[],pipeSig='',pipeFrom=null,pipeT=0,pipeTurn=0;
function linkPipes(){
 const sig=S.pipes.map(p=>p.join()).join('|')+here+frame.x.toFixed(9)+frame.y.toFixed(9)+frame.z.toFixed(9)+objs.length;if(sig==pipeSig){if(readMateLines())drawPipes();return}readMateLines();
 const all=new Set(S.placed.map(e=>e?.[12]?.pid).filter(Boolean)),by=new Map();S.pipes=S.pipes.filter(p=>all.has(p[0])&&all.has(p[1]));
 for(const o of objs)if(o.userData.e[12]?.pid)by.set(o.userData.e[12].pid,o);
 const old=new Map(pipeList.map(p=>[p.rec,p.flow]));pipeList=S.pipes.filter(r=>by.has(r[0])&&by.has(r[1])).map(rec=>({rec,a:by.get(rec[0]),b:by.get(rec[1]),flow:old.get(rec)||{}}));
 pipeSig=S.pipes.map(p=>p.join()).join('|')+here+frame.x.toFixed(9)+frame.y.toFixed(9)+frame.z.toFixed(9)+objs.length;drawPipes()
}
function joinPipe(a,b){
 let why=pipeWhy(a,b);if(why&&!pipeWhy(b,a)){[a,b]=[b,a];why=''}if(why)return say(why),false;
 const i=pidOf(a),j=pidOf(b);if(S.pipes.some(p=>p[0]==i&&p[1]==j||p[0]==j&&p[1]==i))return say('These two are already joined'),false;
 const n=pipesFor(a,b);if(!(S.items.pipe>=n))return say('This needs '+n+' pipes and you have '+(S.items.pipe||0)),false;
 S.items.pipe-=n;S.pipes.push([i,j,n]);linkPipes();save();bar();play('place');say(nameOf(a)+' → '+nameOf(b)+' · '+n+(n>1?' pipes':' pipe'));return true
}
function dropPipe(rec){const i=S.pipes.indexOf(rec);if(i<0)return;S.pipes.splice(i,1);give('pipe',rec[2]);linkPipes();save();bar()}
// Called when a machine is picked up: its pipes come back too.
function pipesGone(e){const id=e[12]?.pid;if(id)for(const p of S.pipes.filter(p=>p[0]==id||p[1]==id))dropPipe(p);if(pipeFrom?.userData.e===e)pipeFrom=null}
function pipeAim(){
 ray.setFromCamera(center,cam);ray.far=9;const h=ray.intersectObjects(objs,true)[0];ray.far=5;if(!h)return null;let o=h.object;while(o.parent!=sc)o=o.parent;return pipeEnd(o.userData.id)?o:null
}
function usePipe(){
 const o=pipeAim();if(!o){if(pipeFrom){pipeFrom=null;return say('Pipe put away')}return say('Aim at a miner, sawmill, refinery, furnace, pump, electrolyzer or chest')}
 if(!pipeFrom||!objs.includes(pipeFrom)){pipeFrom=o;beep(520);return say(nameOf(o)+' chosen. Now aim at the machine or chest it should go to')}
 if(pipeFrom===o){pipeFrom=null;return say('Pipe put away')}
 if(joinPipe(pipeFrom,o))pipeFrom=null
}
function pipeHint(){
 const o=pipeAim();if(!pipeFrom)return o?nameOf(o)+' · E to start a pipe here':'Pipe · aim at a machine or chest';
 if(!o)return 'From '+nameOf(pipeFrom)+' · aim at where it should go, or press E to cancel';if(o===pipeFrom)return 'E to cancel';
 const why=pipeWhy(pipeFrom,o);return why&&pipeWhy(o,pipeFrom)?why:nameOf(o)+' · E to join, uses '+pipesFor(pipeFrom,o)+' of '+(S.items.pipe||0)+' pipes'
}
// How much a machine takes of something. The rest stays where it was.
function pipeInto(o,k,n){
 if(o.userData.id=='chest'){const c=chestOf(o);c.inv[k]=(c.inv[k]||0)+n;return n}
 if(isSplitter(o.userData.id)){if(k!='water')return 0;const d=elOf(o);n=Math.max(0,Math.min(n,EL_CAP-d.w));d.w+=n;return n}
 const d=data(o.userData.e),q=d.q||={hematite:0,malachite:0,wood:0};
 if(k=='wood'){if(moon||electric(o)||d.fuel>=30)return 0;n=Math.min(n,15-q.wood);if(n<=0)return 0;q.wood+=n;const w=Math.floor(q.wood);q.wood-=w;d.fuel+=w*2;return n}
 if(!MELTS[o.userData.id].includes(k))return 0;q[k]||=0;n=Math.max(0,Math.min(n,20-q[k]));q[k]+=n;return n
}
function pipeShare(outs,k,n){
 let left=n;outs.forEach((p,i)=>{const p2=outs[(i+pipeTurn)%outs.length],got=pipeInto(p2.b,k,left/(outs.length-i));if(got>0){left-=got;p2.flow[k]=time}});return n-left
}
function pipeStep(dt){
 if((pipeT+=dt)<.25)return;const step=Math.min(pipeT,2);pipeT=0;linkPipes();if(!pipeList.length)return;pipeTurn=(pipeTurn+1)%5040;
 const from=new Map();for(const p of pipeList){const L=from.get(p.a);L?L.push(p):from.set(p.a,[p])}
 for(const [o,outs] of from){const id=o.userData.id;
  // What a miner digs has already been added to your bag, so what the pipe takes is moved out of it.
  if(isMaker(id)){if(moon)continue;for(const [k,rate] of PIPE_OUT[id]()(o,powerAt(o))){const n=Math.min(rate*step,S.inv[k]||0);if(n>0)S.inv[k]-=pipeShare(outs,k,n)}}
  else if(smelter(id)){const d=data(o.userData.e);for(const k of METALS)for(let n=Math.min(d[k],Math.ceil(10*step));n>0;n--){const p=outs[(pipeTurn+n)%outs.length];pipeInto(p.b,k,1);p.flow[k]=time;d[k]--}}
  else if(isSplitter(id)){const d=elOf(o);for(const k in d.out){const n=Math.min(d.out[k],5*step);if(n>0)d.out[k]-=pipeShare(outs,k,n)}}
  else{const c=chestOf(o);for(const k in c.inv){const n=Math.min(c.inv[k],10*step);if(n>0)c.inv[k]-=pipeShare(outs,k,n);if(c.inv[k]<1e-6)delete c.inv[k]}}
 }
 // Furnaces take what waits in their pipes, every kind of ore they can melt.
 for(const o of new Set(pipeList.map(p=>p.b))){if(!smelter(o.userData.id))continue;const d=data(o.userData.e),q=d.q;if(!q)continue;for(const k of MELTS[o.userData.id]){const n=Math.min(Math.floor((q[k]||0)+1e-6),10-(d.ores[k]||0));if(n>0){putOre(d,k,n);q[k]=Math.max(0,q[k]-n)}}}
 if(cur?.userData&&$('smelt').style.display=='block'){if(cur.userData.id=='chest')chestUI();else if(smelter(cur.userData.id))smeltUI()}
}
// ---- How pipes look: a clear tube along the ground with steel rings, and the goods moving inside it.
const pipeRoot=new T.Group();sc.add(pipeRoot);
const pipeGlass=mat(0xbfd9e6,{transparent:true,opacity:.5,roughness:.15,metalness:.3,flatShading:false,depthWrite:false}),pipeSteel=mat(0x8f9aa5,{metalness:.65,roughness:.35,flatShading:false});
const pipeGoods=new T.InstancedMesh(new T.IcosahedronGeometry(.085,0),mat(0xffffff,{roughness:.6}),700);pipeGoods.setColorAt(0,new T.Color(1,1,1));pipeGoods.count=0;pipeGoods.frustumCulled=false;sc.add(pipeGoods);
const pipeTint=k=>(pipeTint.c||={})[k]||=new T.Color(TINT[k]||'#8aa').convertSRGBToLinear();
// How far a machine reaches towards the other end of its pipe.
function pipeEdge(o,to){
 const d=to.position.clone().sub(o.position);d.y=0;d.normalize();const c=o.userData.box,s=c?c.getSize(new V()):new V(1.4,1,1.4);
 return Math.min(4,s.x/2/Math.max(.001,Math.abs(d.x)),s.z/2/Math.max(.001,Math.abs(d.z)))
}
function pipePath(a,b,e0,e1){
 const d=b.clone().sub(a);d.y=0;const L=d.length()||1;d.multiplyScalar(1/L);
 const r0=Math.min(L*.4,e0)-.08,r1=L-Math.min(L*.4,e1)+.08,at=(s,y)=>new V(a.x+d.x*s,y,a.z+d.z*s),ground=s=>{const x=a.x+d.x*s,z=a.z+d.z*s;return Math.max(H(x,z),seaAt(x,z))+.46},P=[at(r0,a.y+.5)];
 const s0=r0+.55,s1=r1-.55;if(s1>s0){const n=Math.max(1,Math.round((s1-s0)/1.5));for(let i=0;i<=n;i++){const s=s0+(s1-s0)*i/n;P.push(at(s,ground(s)))}}P.push(at(r1,b.y+.5));return P
}
function drawPipes(){
 for(const m of [...pipeRoot.children]){pipeRoot.remove(m);m.geometry.dispose()}
 const rings=[];for(const p of [...pipeList,...matePipes]){const c=new T.CatmullRomCurve3(p.a?pipePath(p.a.position,p.b.position,pipeEdge(p.a,p.b),pipeEdge(p.b,p.a)):pipePath(p.from,p.to,p.e0,p.e1),false,'centripetal'),len=c.getLength(),n=Math.max(6,Math.round(len*2));p.len=len;p.points=c.getSpacedPoints(Math.max(8,Math.round(len*3)));
  const m=new T.Mesh(new T.TubeGeometry(c,n,.13,10),pipeGlass);m.userData.rec=p.rec;m.renderOrder=3;pipeRoot.add(m);const k=Math.max(1,Math.round(len/2));for(let i=0;i<=k;i++)rings.push([c.getPointAt(i/k),c.getTangentAt(i/k)])}
 if(rings.length){const g=new T.CylinderGeometry(.17,.17,.12,14),m=new T.InstancedMesh(g,pipeSteel,rings.length),M_=new T.Matrix4(),q=new T.Quaternion(),one=new V(1,1,1);rings.forEach(([p,t],i)=>m.setMatrixAt(i,M_.compose(p,q.setFromUnitVectors(new V(0,1,0),t),one)));m.castShadow=true;m.frustumCulled=false;pipeRoot.add(m)}
}
const pipeLine=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x66ff99}));pipeLine.frustumCulled=pipeLine.visible=false;sc.add(pipeLine);
const pipeM=new T.Matrix4();
function pipeTick(dt){
 const holding=hot[sel]=='pipe'&&!fly&&!air;if(!holding)pipeFrom=null;pipeLine.visible=false;
 if(pipeFrom){if(!objs.includes(pipeFrom))pipeFrom=null;else{const o=pipeAim(),g=o&&o!==pipeFrom?o.position.clone():pos.clone().set(pos.x-Math.sin(yaw)*4,0,pos.z-Math.cos(yaw)*4);if(!o||o===pipeFrom)g.y=H(g.x,g.z);const a=pipeFrom.position,P=[];for(let i=0;i<=16;i++){const q=a.clone().lerp(g,i/16);q.y=Math.max(q.y,H(q.x,q.z))+.5;P.push(q)}
  pipeLine.geometry.setFromPoints(P);pipeLine.material.color.setHex(o&&o!==pipeFrom?pipeWhy(pipeFrom,o)&&pipeWhy(o,pipeFrom)||!(S.items.pipe>=pipesFor(pipeFrom,o))?0xff6655:0x66ff99:0xffd45a);pipeLine.visible=true}}
 pipeRoot.visible=ground.visible;let n=0;if(mateCables)mateCables.visible=ground.visible;if(ground.visible)for(const p of [...pipeList,...matePipes]){
  if(!p.points)continue;const kinds=p.kinds||Object.keys(p.flow).filter(k=>time-p.flow[k]<1.2);if(!kinds.length||p.points[0].distanceTo(cam.position)>90)continue;const many=Math.max(1,Math.floor(p.len/.8));
  for(let i=0;i<many&&n<700;i++){const u=((i+time*1.7)%many)/many*(p.points.length-1),j=Math.min(p.points.length-2,u|0),a=p.points[j],b=p.points[j+1],f=u-j,k=kinds[Math.floor(((i-Math.floor((i+time*1.7)/many))%kinds.length+kinds.length)%kinds.length)];
   pipeM.makeRotationY(i*2+time);pipeM.setPosition(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f-.02,a.z+(b.z-a.z)*f);pipeGoods.setMatrixAt(n,pipeM);pipeGoods.setColorAt(n++,pipeTint(k))}}
 pipeGoods.count=n;pipeGoods.visible=n>0;if(n)pipeGoods.instanceMatrix.needsUpdate=pipeGoods.instanceColor.needsUpdate=true
}
// Aiming at a pipe and picking it up.
function takePipe(){
 if(fly||!pipeList.length)return false;ray.setFromCamera(center,cam);const h=ray.intersectObjects(pipeRoot.children.filter(m=>m.userData.rec))[0];if(!h)return false;
 const o=ray.intersectObjects(objs,true)[0];if(o&&o.distance<h.distance)return false;const r=h.object.userData.rec;dropPipe(r);say('Got '+r[2]+(r[2]>1?' pipes':' pipe')+' back');return true
}
// The pipes of one machine, listed in its own screen.
function pipeRows(o,again){
 linkPipes();const L=pipeList.filter(p=>p.a===o||p.b===o),box=document.createElement('div');box.className='pipeRows';
 const line=t=>{const s=document.createElement('small');s.textContent=t;box.append(s)};
 for(const p of L){const r=document.createElement('div'),t=document.createElement('span'),x=document.createElement('button'),other=p.a===o?p.b:p.a;t.textContent=(p.a===o?'→ To ':'← From ')+nameOf(other)+' · '+Math.round(p.a.position.distanceTo(p.b.position))+' m';x.textContent='Remove';x.onclick=()=>{dropPipe(p.rec);again()};r.append(t,x);box.append(r)}
 if(!L.length)line(has(5)?'No pipes. Craft pipes (Machines tab), hold them, then press E on this and on the other machine or chest.':'Pipes come with the auto miner research.');
 $('smelt').append(box)
}
// ---- The chest screen: your bag on one side, the chest on the other.
let chestMany=25,chestKey='';
function openChest(o){
 chestOf(o);panel(o,'Chest');const el=$('smelt');el.innerHTML='';chestKey='';
 const top=document.createElement('div'),name=document.createElement('input'),x=document.createElement('button');top.className='chestTop';name.id='chestName';name.maxLength=24;name.placeholder='Name this chest';name.setAttribute('aria-label','Name of this chest');name.value=chestOf(o).name||'';
 name.oninput=()=>{const v=name.value.replace(/[<>]/g,'').trim();if(v)chestOf(o).name=v;else delete chestOf(o).name};name.onkeydown=e=>{e.stopPropagation();if(e.key=='Enter'||e.key=='Escape')name.blur()};name.onkeyup=e=>e.stopPropagation();name.onchange=save;x.textContent='✕';x.className='chestX';x.setAttribute('aria-label','Close the chest');x.onclick=closeSmelt;top.append(name,x);
 const many=document.createElement('div');many.className='chestMany';const t=document.createElement('span');t.textContent='Move';many.append(t);
 for(const n of [1,25,100,1e9]){const b=document.createElement('button');b.textContent=n>1e6?'All':n;b.className=n==chestMany?'on':'';b.onclick=()=>{chestMany=n;for(const q of many.querySelectorAll('button'))q.className=q===b?'on':''};many.append(b)}
 const cols=document.createElement('div');cols.className='chestCols';
 for(const [id,title,all,fn] of [['chestBag','Your bag','Store materials',()=>chestAll(o,true)],['chestIn','In the chest','Take everything',()=>chestAll(o,false)]]){const c=document.createElement('div'),h=document.createElement('div'),b=document.createElement('b'),a=document.createElement('button'),g=document.createElement('div');h.className='chestHead';b.textContent=title;a.textContent=all;a.onclick=fn;h.append(b,a);g.id=id;g.className='chestGrid';c.append(h,g);cols.append(c)}
 el.append(top,many,cols);pipeRows(o,()=>openChest(o));chestUI()
}
function chestMove(o,t,k,store,n){
 const c=chestOf(o),from=store?S[t]:c[t],to=store?c[t]:S[t];n=Math.min(n,Math.floor(from[k]||0));if(n<1)return 0;from[k]-=n;to[k]=(to[k]||0)+n;if(!store&&from[k]<1e-6)delete from[k];return n
}
function chestAll(o,store){
 const c=chestOf(o);let n=0;for(const t of store?['inv']:['inv','items'])for(const k of Object.keys(store?S[t]:c[t]))if(k!='science')n+=chestMove(o,t,k,store,1e9);
 if(!n)say(store?'There is nothing to store':'The chest is empty');else play('place');save();bar();chestUI()
}
function chestUI(){
 const o=cur;if(o?.userData?.id!='chest'||!$('chestBag'))return;const c=chestOf(o),list=q=>['inv','items'].flatMap(t=>Object.keys(q[t]).filter(k=>q[t][k]>=1&&k!='science').map(k=>[t,k])),A=list(S),B=list(c),key=JSON.stringify([A,B]);
 if(key!=chestKey){chestKey=key;for(const [id,L,store] of [['chestBag',A,true],['chestIn',B,false]]){const g=$(id);g.replaceChildren();
  for(const [t,k] of L){const b=document.createElement('button');b.innerHTML=(t=='items'?iconTag(k)||'<i></i>':`<i style="background:${TINT[k]||'#8aa'}"></i>`)+'<span></span><em></em>';b.children[1].textContent=t=='inv'?LABEL(k):NAME(k);b.title=(store?'Store ':'Take ')+b.children[1].textContent;b.dataset.k=t+' '+k;b.onclick=e=>{if(chestMove(o,t,k,store,e.shiftKey?1e9:chestMany)){save();bar();chestUI()}};g.append(b)}
  if(!L.length){const s=document.createElement('small');s.textContent=store?'Your bag is empty':'Empty. Pick something on the left to store it';g.append(s)}}}
 for(const [id,q,store] of [['chestBag',S,true],['chestIn',c,false]])for(const b of $(id).querySelectorAll('button')){const [t,...k]=b.dataset.k.split(' '),v=Math.floor(q[t][k.join(' ')]||0),s=store&&SB&&t=='inv'?'∞':v.toLocaleString('en');if(b.lastChild.textContent!=s)b.lastChild.textContent=s}
}

// ---- Pipes and power cables of friends. They are only pictures: friends' machines run in their own game.
const PIPE_KINDS=['hematite','malachite','stone','wood','iron','copper','fuel','helium','hydrogen','methalox','xenon','goldore','platinumore','gold','platinum','water','hydrolox','steel','circuit','pump','ethalox'],lineSent=new Map(),myLines=new Map();
let matePipes=[],mateCables=null,mateRev=0,mateDrawn='';
const kindsOf=p=>Object.keys(p.flow).filter(k=>time-p.flow[k]<4).map(k=>PIPE_KINDS.indexOf(k)).filter(i=>i>=0).sort((a,b)=>a-b);
function shareLines(to){
 linkPipes();linkGrid();const g=v=>round(globalAt(v.x,v.y,v.z).toArray(),2);
 // Kept per world, so the pipes at home stay in view while I walk on the Moon.
 myLines.set(here,{p:pipeList.slice(0,240).map(p=>[...g(p.a.position),...g(p.b.position),+pipeEdge(p.a,p.b).toFixed(2),+pipeEdge(p.b,p.a).toFixed(2),kindsOf(p)]),c:cableEnds.slice(0,240).map(([a,b])=>[...g(a),...g(b)])});
 for(const [w,l] of myLines){const text=JSON.stringify(l);if(to==null){if(lineSent.get(w)===text||!lineSent.has(w)&&!l.p.length&&!l.c.length)continue;lineSent.set(w,text)}else if(!l.p.length&&!l.c.length)continue;
  const of=Math.max(1,Math.ceil(Math.max(l.p.length,l.c.length)/60));for(let i=0;i<of;i++)queue('l',{w,i,of,p:l.p.slice(i*60,i*60+60),c:l.c.slice(i*60,i*60+60)},to,'l'+w+'#'+i)}
}
function gotLines(p,m){
 const near=(a,max)=>a.slice(0,6).every(n=>okNum(n,2e5))&&Math.hypot(a[0]-a[3],a[1]-a[4],a[2]-a[5])<max;
 if(!WORLDS[m.w]||!Number.isInteger(m.w)||!Number.isInteger(m.i)||!Number.isInteger(m.of)||m.of<1||m.of>4||m.i<0||m.i>=m.of||![m.p,m.c].every(L=>Array.isArray(L)&&L.length<=60&&L.every(Array.isArray)))return;
 if(!m.p.every(a=>a.length==9&&near(a,PIPE_MAX+5)&&a.slice(6,8).every(n=>n>=0&&n<=4)&&Array.isArray(a[8])&&a[8].length<=PIPE_KINDS.length&&a[8].every(i=>PIPE_KINDS[i]))||!m.c.every(a=>a.length==6&&near(a,POLE_REACH+8)))return;
 p.lines||=new Map();const parts=(p.lines.get(m.w)||[]).slice(0,m.of);parts[m.i]={p:m.p,c:m.c};p.lines.set(m.w,parts);mateRev++
}
// Reads friends' pipes that are close enough to see. Returns true when something has changed.
function readMateLines(){
 const sig=mateRev+'|'+here+frame.x.toFixed(9)+frame.y.toFixed(9)+frame.z.toFixed(9)+[...Net.players.keys()].join();if(sig===mateDrawn)return false;mateDrawn=sig;
 matePipes=[];const P=[],l=(a,i)=>localAt(new V(a[i],a[i+1],a[i+2])),close=v=>Math.hypot(v.x,v.y,v.z)<400;
 for(const p of Net.players.values())for(const part of p.lines?.get(here)||[]){if(!part)continue;
  for(const a of part.p){const A=l(a,0),B=l(a,3);if(close(A)&&matePipes.length<400)matePipes.push({from:A,to:B,e0:a[6],e1:a[7],kinds:a[8].map(i=>PIPE_KINDS[i])})}
  for(const a of part.c){const A=l(a,0),B=l(a,3);if(close(A))hangCable(P,A,B)}}
 if(mateCables){sc.remove(mateCables);mateCables.geometry.dispose();mateCables=null}
 if(P.length){mateCables=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(P,3)),cableMat);mateCables.frustumCulled=false;sc.add(mateCables)}
 return true
}
