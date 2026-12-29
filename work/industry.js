// ---- Water and hydrolox. A pump at the water's edge fills an electrolyzer, which splits water with a lot of power.
const EL_CAP=60,EL_MAKES={hydrogen:.5,hydrolox:.6},elOf=o=>{const c=cellInfo(o.userData.e);c.el&&typeof c.el=='object'||(c.el={w:0,make:'hydrogen',out:{}});c.el.out||={};if(!Object.hasOwn(EL_MAKES,c.el.make))c.el.make='hydrogen';return c.el};
const isSplitter=id=>id=='electrolyzer',pumpRate=p=>.4+1.6*p;
function waterNear(p){if(moon)return false;for(let r=0;r<=5;r+=1.25)for(let a=0;a<8;a++){const x=p.x+Math.cos(a*.785)*r,z=p.z+Math.sin(a*.785)*r;if(H(x,z)<seaAt(x,z)-.15)return true}return false}
function industryStep(dt){
 for(const o of objs){const id=o.userData.id;if(id=='water pump'&&!moon)S.inv.water+=pumpRate(powerAt(o))*dt;
  else if(isSplitter(id)){const d=elOf(o),k=powerAt(o),have=d.out[d.make]||0,n=Math.min(d.w,k*dt,(EL_CAP-have)/EL_MAKES[d.make]);o.userData.busy=n>0;if(n>0){d.w-=n;d.out[d.make]=have+n*EL_MAKES[d.make]}}}
 shopStep(dt);if(cur?.userData&&isSplitter(cur.userData.id)&&$('elText'))elUI();if(cur?.userData?.id=='workshop'&&$('shopText'))shopUI();mineAll()
}
function elUI(){
 const o=cur,d=elOf(o),k=powerAt(o),full=(d.out[d.make]||0)>=EL_CAP-.01;
 $('elText').textContent=(k<=0?'No power. Put a generator, windmill or solar panels within '+GRID_REACH+' m':d.w<.05?'Needs water. Join a water pump with a pipe, or pour some in':full?'Full. Collect it, or join a chest with a pipe':'Splitting water at '+Math.round(k*100)+'% speed')+'\nWater · '+Math.floor(d.w)+' / '+EL_CAP+Object.keys(EL_MAKES).filter(m=>d.out[m]>=.05||m==d.make).map(m=>'\nReady · '+Math.floor(d.out[m]||0)+' / '+EL_CAP+' '+m).join('')
}
function openElectro(o){
 const d=elOf(o),add=panel(o,'Electrolyzer'),t=add('');t.id='elText';t.style.whiteSpace='pre-line';elUI();
 for(const m in EL_MAKES)add((d.make==m?'● ':'○ ')+'Make '+m+(m=='hydrolox'?' · for hydrolox engines':' · for thermal and efficient drives'),()=>{d.make=m;save();openElectro(o)});
 add('Pour in water from your bag ('+(SB?'∞':Math.floor(S.inv.water))+')',()=>{const n=Math.min(EL_CAP-d.w,Math.floor(S.inv.water));if(n<1)return say(S.inv.water<1?'You have no water':'It is full');d.w+=n;S.inv.water-=n;save();openElectro(o)});
 add('Collect',()=>{let n=0;for(const k in d.out){const q=Math.floor(d.out[k]);if(q){S.inv[k]+=q;d.out[k]-=q;n+=q}}save();say(n?'Collected '+n:'Nothing is ready yet');openElectro(o)});
 pipeRows(o,()=>openElectro(o));add('Close',closeSmelt)
}
const emptySplitter=e=>{for(const x of e[12]?.ws?.q||[])if(MAKES_OF[x?.[0]])for(const [k,n] of Object.entries(MAKES_OF[x[0]][0]))S.inv[k]+=n*Math.max(0,+x[1]||0);const d=e[12]?.el;if(!d)return;S.inv.water+=Math.max(0,+d.w||0);for(const k in d.out||{})if(Object.hasOwn(EL_MAKES,k))S.inv[k]+=Math.max(0,+d.out[k]||0)};
// ---- Mining probes. A landed craft with a mining drill digs by itself, also while you do something else, and carries the load home.
const MINE_RATE=.12,MINE_MIX={Earth:{stone:.45,hematite:.3,malachite:.2,goldore:.05},Moon:{stone:.3,hematite:.25,helium:.3,goldore:.05,platinumore:.1},'':{stone:.25,helium:.3,malachite:.2,goldore:.1,platinumore:.15}};
const drillsOf=f=>f.set.filter(o=>o.userData.id=='mining drill').length,cargoCap=f=>f.set.reduce((n,o)=>n+({'mining drill':40,'payload rack':80,'cargo container':200,rack:40}[o.userData.id]||0),0),cargoOf=f=>f.cargo&&typeof f.cargo=='object'?f.cargo:f.cargo={},cargoSum=f=>f.cargo?Object.values(f.cargo).reduce((a,n)=>a+(+n||0),0):0;
const cargoText=c=>Object.entries(c).filter(([,n])=>n>=.5).map(([k,n])=>Math.round(n)+' '+LABEL(k)).join(', ');
// Every place has one thing it is richest in.
function mineMix(f){const m=MINE_MIX[f.body]||MINE_MIX[''],K=Object.keys(m),u=f.rel.clone().normalize().multiplyScalar(40),best=K[Math.floor(hash3(Math.round(u.x),Math.round(u.y),Math.round(u.z))*K.length)],L={};let t=0;for(const k of K){L[k]=m[k]*(k==best?2.5:1);t+=L[k]}for(const k of K)L[k]/=t;return {L,best}}
function mineWhy(f){if(!drillsOf(f))return '';if(f.phase!='Landed'||!f.rel)return 'Land to start drilling';if(f.floating)return 'It cannot drill in water';if(roving(f))return 'Stop driving to drill';if(cargoSum(f)>=cargoCap(f)-.01)return 'Cargo is full';if(!(f.solar>0)&&!(f.power>1))return 'No power for the drill';return ''}
let mineT=0;
function mineAll(){
 if(Math.abs(time-mineT)<.5)return;mineT=time;
 for(const f of vehicles){const n=drillsOf(f);if(!n||f.kind=='eva'){continue}const dt=Math.max(0,Math.min(3600,spaceClock-(f.minedAt??spaceClock)));f.minedAt=spaceClock;f.mining=false;if(!dt||mineWhy(f))continue;
  const b=bodyState(f.body,spaceClock),up=f.rel.clone().normalize(),lit=f.solar>0&&sunDirAt(f.rel.clone().add(b.p),spaceClock).dot(up)>0;let work=dt;
  if(!lit){const need=.25*n*dt;if(!(f.power>1))continue;work=dt*Math.min(1,(f.power-1)/need);f.power=Math.max(1,f.power-need)}
  const c=cargoOf(f),room=cargoCap(f)-cargoSum(f),dug=Math.min(room,MINE_RATE*n*work),{L}=mineMix(f);for(const k in L)c[k]=(c[k]||0)+L[k]*dug;f.mining=dug>0;
  if(room-dug<.01&&!f.fullTold){f.fullTold=true;const m=f.name+' has a full load: '+cargoText(c)+'. Fly it home to unload';f===fly?notify(m):say(m)}}
}
const mineStatus=f=>{const cap=cargoCap(f);if(!cap||!(drillsOf(f)||cargoSum(f)>=.5))return '';return ' · '+(f.mining?'mining · ':'')+'cargo '+Math.round(cargoSum(f))+' / '+cap};
// Called when a craft becomes parked parts again, with you beside it.
function unloadCargo(f){if(!f.cargo)return;const t=cargoText(f.cargo);for(const k in f.cargo)if(Object.hasOwn(S.inv,k))S.inv[k]+=Math.max(0,+f.cargo[k]||0);f.cargo=null;if(t){setTimeout(()=>say('Unloaded '+t),1500);play('bell')}}
function cargoRows(f,v,add){
 if(!cargoCap(f)&&!cargoCap(v))return;const move=(a,b)=>{let room=cargoCap(b)-cargoSum(b),n=0;const A=cargoOf(a),B=cargoOf(b);for(const k in A){const q=Math.min(A[k],room);if(q>0){A[k]-=q;B[k]=(B[k]||0)+q;room-=q;n+=q}}a.fullTold=b.fullTold=false;save();openTransfer();notify(n>=.5?'Moved '+Math.round(n)+' of cargo to '+b.name:'No room, or nothing to move')};
 add('Cargo · '+f.name+' '+Math.round(cargoSum(f))+'/'+cargoCap(f)+' · '+v.name+' '+Math.round(cargoSum(v))+'/'+cargoCap(v));if(cargoCap(v))add('Give all cargo',()=>move(f,v));if(cargoCap(f))add('Take all cargo',()=>move(v,f))
}
// ---- The workshop. You order pieces, it takes the materials at once and makes them one after another. Power makes it about three times as fast.
const shopOf=o=>{const c=cellInfo(o.userData.e);if(!c.ws||typeof c.ws!='object')c.ws={q:[],p:0};c.ws.q=Array.isArray(c.ws.q)?c.ws.q.filter(x=>Array.isArray(x)&&MAKES_OF[x[0]]&&x[1]>0):[];if(!(c.ws.p>=0))c.ws.p=0;return c.ws},shopSpeed=o=>(.35+.65*powerAt(o))*(1+bonus('m')*.2),shopMax=300;
const shopName=(k,n)=>n+' '+(n==1?LABEL(k).replace(/s$/,''):LABEL(k));
function shopStep(dt){for(const o of objs){if(o.userData.id!='workshop')continue;const d=shopOf(o);if(!d.q.length){d.p=0;continue}d.p+=dt*shopSpeed(o);while(d.q.length&&d.p>=MAKES_OF[d.q[0][0]][1]){const x=d.q[0];d.p-=MAKES_OF[x[0]][1];S.inv[x[0]]++;if(--x[1]<=0){d.q.shift();if(!d.q.length){play('bell');say('The workshop is finished')}}}}}
function shopUI(){
 const d=shopOf(cur),t=d.q.reduce((a,x)=>a+x[1]*MAKES_OF[x[0]][1],0),pw=powerAt(cur);
 $('shopText').textContent=(d.q.length?'Making '+d.q.map(x=>shopName(x[0],x[1])).join(', then ')+'. Ready in '+clock(Math.max(0,t-d.p)/shopSpeed(cur)):'Nothing to do. Order something below')+(pw<1?'\nMore power makes it faster':'');
 for(const r of $('smelt').querySelectorAll('.ovenRow')){const k=r.dataset.k,c=MAKES_OF[k][0],first=d.q[0]?.[0]==k;r.querySelector('small').textContent='You have '+(SB?'∞':Math.floor(S.inv[k]))+' · one takes '+need(c);r.querySelector('s').style.width=first?Math.min(1,d.p/MAKES_OF[k][1])*100+'%':'0'}
}
function shopOrder(o,k,n){
 const d=shopOf(o),c=MAKES_OF[k][0],room=shopMax-d.q.reduce((a,x)=>a+x[1],0),most=SB?n:Math.min(n,...Object.entries(c).map(([m,q])=>Math.floor(S.inv[m]/q))),q=Math.min(most,room);
 if(q<1){const m=Object.keys(c).find(m=>S.inv[m]<c[m]);say(room<1?'The workshop has enough to do':'Not enough '+LABEL(m)+(MAKES_OF[m]?'. Make some here first':''));return 0}
 if(!SB)for(const m in c)S.inv[m]-=c[m]*q;const last=d.q[d.q.length-1];if(last&&last[0]==k)last[1]+=q;else d.q.push([k,q]);save();return q
}
function openShop(o){
 panel(o,'Workshop');const el=$('smelt'),make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e},t=make('div');t.id='shopText';t.style.whiteSpace='pre-line';const grid=make('div','ovenRows');el.append(t,grid);
 const use={steel:'for tanks, engines and frames',circuit:'for probe cores, sensors, solar panels and cabins',pump:'for engines that burn liquid fuel'};
 for(const k in MAKES_OF){const w=make('div','ovenRow');w.dataset.k=k;w.title=use[k];const i=make('i');i.style.background=TINT[k];const s=make('span'),bar=make('u');bar.append(make('s'));s.append(make('b','',LABEL(k)+' · '+use[k]),make('small'),bar);w.append(i,s);for(const n of [1,10]){const b=make('button','','+'+n);b.title='Make '+n+' '+LABEL(k);b.onclick=()=>{shopOrder(o,k,n);shopUI()};w.append(b)}grid.append(w)}
 const b=(text,fn)=>{const e=make('button','',text);e.onclick=fn;el.append(e)};b('Stop and take the materials back',()=>{emptySplitter([,,,,,,,,,,,,{ws:shopOf(o)}]);const d=shopOf(o);d.q=[];d.p=0;save();shopUI()});b('Close',closeSmelt);shopUI()
}
