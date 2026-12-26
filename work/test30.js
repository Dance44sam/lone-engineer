// Crouching, alone, under something low, on a phone, and as friends see it. Run: node --experimental-websocket work/test30.js
const {launch,sleep}=require('./t.js');let bad=0;const ck=(n,ok,x='')=>{console.log((ok?'ok   ':'FAIL ')+n,x);if(!ok)bad++};
(async()=>{const A=await launch(),B=await launch(),a=await A.page(),b=await B.page();try{
 for(const [p,n] of [[a,'Aino'],[b,'Bo']])await p.js(`document.getElementById('mpb').click();document.getElementById('mpName').value='${n}';0`);await a.js("document.getElementById('mpHostS').click();0");await a.until('!!window.__ev',60000);
 await b.js(`document.getElementById('mpCode').value='${await a.js('Net.code')}';document.getElementById('mpJoin').click();0`);await b.until('!!window.__ev',60000);await b.until("!document.getElementById('loading')",15000);await sleep(1500);
 const eye=()=>a.ev('py-cam.position.y'),wait=t=>sleep(t);ck('standing at full height',Math.abs(await eye())<.05);
 await a.ev('keys.KeyC=1;0');await wait(900);ck('C lowers the view',Math.abs(await eye()-.65)<.05,await eye());
 const pace=async()=>{const s=JSON.parse(await a.ev("keys.KeyW=1;JSON.stringify([pos.x,pos.z,performance.now()])"));await wait(700);const e=JSON.parse(await a.ev("keys.KeyW=0;JSON.stringify([pos.x,pos.z,performance.now()])"));return Math.hypot(e[0]-s[0],e[1]-s[1])/(e[2]-s[2])*1000};
 const slow=await pace();await a.ev('keys.ShiftLeft=1;0');const run=await pace();await a.ev('keys.ShiftLeft=0;0');ck('crouched walking is slow, also with Shift',slow>1.5&&slow<3.4&&run<3.4,slow.toFixed(1)+' '+run.toFixed(1));
 const m=()=>b.ev("(()=>{const m=mates.get(0);return m.low.toFixed(2)+' '+m.model.children[0].position.y.toFixed(2)})()");const low=await m();ck('a friend sees it',parseFloat(low)>.9,low);
 await b.ev("(()=>{const q=mates.get(0).model.position;yaw=Math.atan2(-(q.x-pos.x),-(q.z-pos.z));pitch=-.1})();0");await wait(300);await b.shot('q-friend.jpg');
 await a.ev("const e_=['wall',pos.x,py-.2,pos.z,0,moon?1:0];S.placed.push(e_);spawn(e_);window.__o=objs[objs.length-1];__o.userData.box=new T.Box3(new V(pos.x-1,py-1.7+1.3,pos.z-1),new V(pos.x+1,py-1.7+1.5,pos.z+1));keys.KeyC=0;0");await wait(600);ck('you stay down under something low',await a.ev('crouching')===true);
 await a.ev('__o.userData.box.translate(new V(20,0,0));0');await wait(900);ck('and stand up when there is room',Math.abs(await eye())<.05&&!(await a.ev('crouching')));await wait(500);ck('the friend sees you stand',parseFloat(await m())<.1);
 await a.ev("document.body.classList.add('touch');0");await wait(300);const btn=s=>a.ev(`(()=>{const b=[...document.querySelectorAll('#touch button')].find(b=>b.textContent=='${s}'&&b.style.display!='none');if(!b)return false;b.click();return true})()`);
 ck('the phone button crouches',await btn('Crouch'));await wait(600);ck('and stands',await a.ev('crouching')===true&&await btn('Stand'));await wait(600);ck('up again',!(await a.ev('crouching')));
 const over=await a.ev("(()=>{const L=[...document.querySelectorAll('#touch button')].filter(b=>b.style.display!='none').map(b=>[b.textContent,b.getBoundingClientRect()]),r=[];L.forEach(([n,p],i)=>L.slice(i+1).forEach(([m,q])=>{if(p.left<q.right-1&&q.left<p.right-1&&p.top<q.bottom-1&&q.top<p.bottom-1)r.push(n+'/'+m)}));return r.join()})()");ck('phone buttons do not overlap',!over,over);
 ck('no errors',!a.errs.length&&!b.errs.length,a.errs[0]||b.errs[0]||'')}catch(e){console.log('STOPPED',e.message,a.errs.slice(0,2),b.errs.slice(0,2));bad++}
 console.log(bad?bad+' problems':'ALL OK');await A.stop();await B.stop();process.exit(bad?1:0)})();
