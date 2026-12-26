// A friend's runway: seen, solid, and landable. And the cursor setting. Run: node --experimental-websocket work/test38.js
const {launch,sleep}=require('./t.js');let bad=0;const ck=(n,ok,x='')=>{console.log((ok?'ok   ':'FAIL ')+n,x);if(!ok)bad++};
(async()=>{const B=await launch();try{const [a,b]=await Promise.all([B.page(),B.page()]);
 await a.js("document.getElementById('mpb').click();document.getElementById('mpName').value='Aino';document.getElementById('mpHostS').click();0");await a.until('!!window.__ev',60000,'host');const code=await a.js('Net.code');
 await a.ev("(()=>{S.items.runway=20;bar();pick(hot.indexOf('runway'));rot=Math.PI*.75;let at=new V(50,0,40);for(let i=0;i<7;i++){const q=aimRunway(at);if(!q)break;spot=q.p;spot.tilt=q.t;spot.turn=q.r;place();const o=objs[objs.length-1];at=o.position.clone().add(new V(-Math.sin(rot),0,-Math.cos(rot)).multiplyScalar(14))}pick(0)})()");
 const n=await a.ev('deckList().length');
 await b.js(`document.getElementById('mpb').click();document.getElementById('mpName').value='Bo';document.getElementById('mpCode').value='${code}';document.getElementById('mpJoin').click();0`);await b.until('!!window.__ev',60000,'bo');
 await b.until(`__ev('mateDecks.length')==${n}`,20000,'runway arrives');ck('the friend gets all pieces',n>3,n);
 const c=JSON.parse(await a.ev("JSON.stringify(deckList()[2].p.toArray())"));
 const d=await b.ev(`(()=>{const l=localAt(new V(${c}));pos.set(l.x,0,l.z);py=l.y+4;vy=0;return Math.abs(deckY(l.x,l.z)-l.y)})()`);ck('at the same height for both',d<.02,d);
 await sleep(1500);ck('the friend can stand on it',await b.ev(`Math.abs(py-1.7-deckY(pos.x,pos.z))<.05`));ck('the land is cut for the friend too',await b.ev('H(pos.x,pos.z)<deckY(pos.x,pos.z)'));
 ck('no trees on it for the friend',await b.ev('nodes.filter(n=>deckY(n.position.x,n.position.z,true)>-1e6).length==0'));ck('it is named as a friend’s',await b.ev("/^Friend.s runway 1$/.test(runwayList()[0].name)"),await b.ev('runwayList()[0].name'));ck('and it is not in Bo’s own save',await b.ev("!S.placed.some(e=>RUNWAY.includes(e[0]))"));
 await a.ev("(()=>{const o=objs.filter(o=>RUNWAY.includes(o.userData.id)).pop(),e=o.userData.e;sc.remove(o);objs.splice(objs.indexOf(o),1);S.placed.splice(S.placed.indexOf(e),1);decks=null})()");await b.until(`__ev('mateDecks.length')==${n-1}`,20000,'piece goes');ck('a removed piece goes for the friend',true);
 // Cursor setting, with real mouse events in a flight.
 const m=(type,x,y,buttons)=>a.cmd('Input.dispatchMouseEvent',{type,x,y,button:type=='mouseMoved'?'none':'right',buttons,clickCount:1});
 await a.ev("pos.set(-60,0,-60);py=surfaceY(-60,-60)+1.7;buildStarter();0");await a.ev("(()=>{const set=objs.filter(o=>SHIP.includes(o.userData.id)),st=shipStats(set);startFlight(set,()=>{},{name:'R',kind:'crew',fuel:st.tank,power:100,flown:false,propellant:'fuel'})})()");await sleep(600);
 for(const hold of [true,false]){await a.ev('opts.hold='+hold);const x0=await a.ev('fly.lookX');await m('mousePressed',400,250,2);for(let i=1;i<6;i++){await m('mouseMoved',400+i*20,250,2);await sleep(60)}await sleep(150);
  const st=JSON.parse(await a.ev("JSON.stringify({lock:!!document.pointerLockElement,hidden:document.body.classList.contains('turning'),x:fly.lookX})"));await m('mouseReleased',500,250,0);await sleep(300);const after=await a.ev("!document.pointerLockElement&&!document.body.classList.contains('turning')");
  ck(hold?'cursor held in place':'cursor moves freely without a lock',st.lock==hold&&st.hidden==!hold&&after&&Math.abs(st.x-x0)>.05,JSON.stringify(st)+' from '+x0)}
 ck('no errors',!a.errs.length&&!b.errs.length,a.errs[0]||b.errs[0]||'')}catch(e){console.log('STOPPED',e.message);bad++}
 console.log(bad?bad+' problems':'ALL OK');await B.stop();process.exit(bad?1:0)})();
