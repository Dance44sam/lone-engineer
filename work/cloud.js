// ---- Signing in, and the same worlds on every device. Accounts and worlds are kept by Firebase, in the project named here.
// The key is not a secret: it only says which project this is. What keeps worlds private are the rules in work/firestore.rules.
const CLOUD_AT={key:'AIzaSyB3RKe-joNnlHlxyMnUGXrN32tM807h_RQ',project:'lonenegine',auth:'https://identitytoolkit.googleapis.com/v1/',token:'https://securetoken.googleapis.com/v1/',store:'https://firestore.googleapis.com/v1/'};
const Cloud={me:null,open:'',busy:null,state:'',news:[],idToken:'',idEnds:0,pushed:0,clash:false,EVERY:240000,BIG:950000,
 ready:()=>!!(CLOUD_AT.key&&CLOUD_AT.project),
 // Who is signed in here (le_cloud), and for each account what every world was like when it was last the same here and online (le_sync).
 load(){try{const m=JSON.parse(localStorage.le_cloud||'null');Cloud.me=Cloud.ready()&&m&&typeof m.uid=='string'&&typeof m.refresh=='string'?m:null}catch(e){Cloud.me=null}},
 keepMe(){try{if(Cloud.me)localStorage.le_cloud=JSON.stringify(Cloud.me);else localStorage.removeItem('le_cloud')}catch(e){}},
 book(){try{const b=JSON.parse(localStorage.le_sync||'{}');return b&&typeof b=='object'&&!Array.isArray(b)?b:{}}catch(e){return {}}},
 note(key,v,uid=Cloud.me?.uid){if(!uid)return;const b=Cloud.book(),m=b[uid]||={};if(v)m[key]=v;else delete m[key];localStorage.le_sync=JSON.stringify(b)},
 // ---- Talking to Firebase
 WORDS:{EMAIL_EXISTS:'That email already has an account. Sign in instead',INVALID_EMAIL:'That does not look like an email address',MISSING_EMAIL:'Type your email first',INVALID_LOGIN_CREDENTIALS:'Wrong email or password',INVALID_PASSWORD:'Wrong email or password',EMAIL_NOT_FOUND:'Wrong email or password',MISSING_PASSWORD:'Type your password',WEAK_PASSWORD:'The password is too easy to guess. Make it longer',PASSWORD_DOES_NOT_MEET_REQUIREMENTS:'The password is too easy to guess. Make it longer',TOO_MANY_ATTEMPTS_TRY_LATER:'Too many tries. Wait a while and try again',USER_DISABLED:'This account has been closed',QUOTA_EXCEEDED:'Too many people are signing in right now. Try again later',OPERATION_NOT_ALLOWED:'Signing in is not switched on yet',CONFIGURATION_NOT_FOUND:'Signing in is not switched on yet'},
 async ask(url,o={}){
  const stop=new AbortController(),t=setTimeout(()=>stop.abort(),25000);let r,j;
  try{r=await fetch(url,{...o,signal:stop.signal,referrerPolicy:'strict-origin-when-cross-origin'});j=await r.json().catch(()=>({}))}catch(e){throw Object.assign(new Error('No connection. Your worlds are safe on this device'),{offline:true})}finally{clearTimeout(t)}
  if(r.ok)return j;const why=String(j?.error?.message||j?.error||''),code=why.split(/[ :]/)[0];
  throw Object.assign(new Error(Cloud.WORDS[code]||(r.status==429?'The free limit for today is used up. Worlds are saved on this device and go online later':'That did not work. Try again in a while')),{code,status:r.status,kind:j?.error?.status||''})},
 account:(what,body)=>Cloud.ask(CLOUD_AT.auth+'accounts:'+what+'?key='+encodeURIComponent(CLOUD_AT.key),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),
 took(r,email,name){Cloud.idToken=r.idToken;Cloud.idEnds=Date.now()+(+r.expiresIn||3600)*1000-120000;Cloud.me={uid:r.localId,email:r.email||email,name:Net.cleanName(name||r.displayName),refresh:r.refreshToken};Cloud.keepMe();try{localStorage.le_name=Cloud.me.name}catch(e){}},
 async signUp(email,password,name){
  name=Net.cleanName(name);const r=await Cloud.account('signUp',{email,password,returnSecureToken:true});Cloud.took(r,email,name);
  try{await Cloud.account('update',{idToken:r.idToken,displayName:name,returnSecureToken:false})}catch(e){}},
 async signIn(email,password){Cloud.took(await Cloud.account('signInWithPassword',{email,password,returnSecureToken:true}),email)},
 forgot:email=>Cloud.account('sendOobCode',{requestType:'PASSWORD_RESET',email}),
 async rename(name){name=Net.cleanName(name);await Cloud.account('update',{idToken:await Cloud.pass(),displayName:name,returnSecureToken:false});Cloud.me.name=name;Cloud.keepMe();try{localStorage.le_name=name}catch(e){}},
 leave(){Cloud.me=null;Cloud.idToken='';Cloud.idEnds=0;Cloud.state='';Cloud.news=[];Cloud.keepMe()},
 // The proof of who is asking lasts an hour, and is renewed when it runs out.
 async pass(){
  if(!Cloud.me)throw new Error('You are signed out');if(Cloud.idToken&&Date.now()<Cloud.idEnds)return Cloud.idToken;const uid=Cloud.me.uid;let r;
  try{r=await Cloud.ask(CLOUD_AT.token+'token?key='+encodeURIComponent(CLOUD_AT.key),{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(Cloud.me.refresh)})}
  catch(e){if(/^(TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN)$/.test(e.code)&&Cloud.me?.uid===uid){Cloud.leave();throw new Error('You were signed out. Sign in again')}throw e}
  if(Cloud.me?.uid!==uid||r.user_id&&r.user_id!==uid)throw new Error('You are signed out');
  Cloud.idToken=r.id_token;Cloud.idEnds=Date.now()+(+r.expires_in||3600)*1000-120000;Cloud.me.refresh=r.refresh_token||Cloud.me.refresh;Cloud.keepMe();return Cloud.idToken},
 async doc(key,query='',o={}){return Cloud.ask(CLOUD_AT.store+'projects/'+CLOUD_AT.project+'/databases/(default)/documents/users/'+Cloud.me.uid+'/worlds'+(key?'/'+key:'')+query,{...o,headers:{authorization:'Bearer '+await Cloud.pass(),...(o.body?{'content-type':'application/json'}:{})}})},
 // ---- Worlds as they are on this device: your own, and the ones you host for friends.
 kind(key){const m=/^lone(_mp)?(?:_w([a-z0-9]{8}))?(_sb)?$/.exec(key);return m&&{mp:!!m[1],id:m[2]||'',mode:m[3]?'sand':'camp'}},
 keyOf:w=>w.mp?Net.worldKey(w.mode,w.id):Solo.key(w.mode,w.id),
 here(){const L=new Map(),put=(w,mp)=>{const v={id:w.id,mode:w.mode,name:w.name,time:w.time,mp},k=Cloud.keyOf(v);let raw=null;try{raw=localStorage.getItem(k)}catch(e){}if(raw)L.set(k,{...v,key:k,raw})};
  for(const w of Solo.worlds())put(w,false);for(const w of Net.worlds())if(!w.joined)put(w,true);return L},
 list(w){if(w.mp)Net.keepWorlds([...Net.worlds().filter(o=>o.id!==w.id||o.mode!==w.mode),{id:w.id,mode:w.mode,name:w.name,time:w.time,joined:false}]);
  else Solo.keep([...Solo.worlds().filter(o=>o.id!==w.id||o.mode!==w.mode),{id:w.id,mode:w.mode,name:w.name,time:w.time}])},
 clear(w){if(w.mp)Net.dropWorld(w);else Solo.drop(w)},
 mark(w){let a=0xdeadbeef,b=0x41c6ce57;const t=w.name+'\n'+w.raw;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}return (a>>>0).toString(36)+(b>>>0).toString(36)+t.length.toString(36)},
 // ---- Packing
 async squeeze(raw){const u=new TextEncoder().encode(raw);if(typeof CompressionStream=='undefined')return ['plain',u];return ['gzip',new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer())]},
 async unpack(how,b64){const u=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));if(how=='plain')return new TextDecoder().decode(u);if(typeof DecompressionStream=='undefined')throw new Error('This browser is too old to open worlds from your other devices');return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text()},
 text64(u){let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)},
 // ---- One world up or down. rev is the moment the online copy was last changed. Firebase refuses a write when that is no longer true.
 async up(w,rev){
  const [how,u]=await Cloud.squeeze(w.raw),mark=Cloud.mark(w);if(u.length>Cloud.BIG)throw Object.assign(new Error('"'+w.name+'" is too big to go online. It stays on this device'),{big:true});
  const m=Cloud.book()[Cloud.me.uid]?.[w.key];Cloud.note(w.key,{...m,sent:mark});
  const r=await Cloud.write(w.key,rev,{name:{stringValue:w.name},time:{integerValue:String(Math.round(w.time)||0)},mark:{stringValue:mark},how:{stringValue:how},data:{bytesValue:Cloud.text64(u)},gone:{booleanValue:false}});
  Cloud.note(w.key,{rev:r.updateTime,mark})},
 write:(key,rev,fields)=>Cloud.doc(key,'?'+(rev?'currentDocument.updateTime='+encodeURIComponent(rev):'currentDocument.exists=false'),{method:'PATCH',body:JSON.stringify({fields})}).catch(e=>{if(e.kind=='FAILED_PRECONDITION'||e.kind=='ALREADY_EXISTS'||e.status==409||e.status==412||e.kind=='NOT_FOUND')e.clash=true;throw e}),
 async down(key,from){
  const d=await Cloud.doc(key),f=d.fields||{},raw=await Cloud.unpack(f.how?.stringValue,f.data?.bytesValue||''),k=Cloud.kind(key),o=JSON.parse(raw);if(!o||typeof o!='object'||Array.isArray(o))throw new Error('damaged');
  // The world may have been opened or changed while it was on its way.
  if(Cloud.open||from!==undefined&&(localStorage.getItem(key)??null)!==from)return false;
  const w={...k,key,name:Solo.clean(f.name?.stringValue)||'World',time:Number(f.time?.integerValue)||0,raw};
  try{localStorage.setItem(key,raw)}catch(e){Recover.room();try{localStorage.setItem(key,raw)}catch(e){throw Object.assign(new Error('This device has no room left for "'+w.name+'". Delete a world you do not need here'),{full:true})}}
  try{localStorage.removeItem(key+'_revert')}catch(e){}Cloud.list(w);Cloud.note(key,{rev:d.updateTime,mark:Cloud.mark(w)});return true},
 // This device's own copy moves aside under a new name, so nothing is ever written over.
 aside(w,owner){
  const id=[...crypto.getRandomValues(new Uint8Array(8))].map(x=>'abcdefghijklmnopqrstuvwxyz0123456789'[x%36]).join(''),names=new Set([...Cloud.here().values()].filter(o=>o.mp==w.mp).map(o=>o.name));let n=1,name;do{const end=' (copy'+(n>1?' '+n:'')+')';name=w.name.slice(0,24-end.length)+end;n++}while(names.has(name));
  const c={...w,id,name};c.key=Cloud.keyOf(c);try{localStorage.setItem(c.key,w.raw)}catch(e){Recover.room();try{localStorage.setItem(c.key,w.raw)}catch(e){localStorage.removeItem(c.key);throw Object.assign(new Error('This device has no room to keep both copies of "'+w.name+'". Delete a world you do not need here'),{full:true})}}
  for(const end of ['_revert','_good','_quick','_quick2'])try{localStorage.removeItem(w.key+end)}catch(e){}Cloud.list(c);if(owner){Cloud.note(w.key,null,owner);Cloud.note(c.key,{},owner)}return c},
 owner(key){const b=Cloud.book();return Object.keys(b).find(u=>u!==Cloud.me?.uid&&b[u]?.[key]&&!b[u][key].del)},
 // ---- Everything at once, from the main menu
 sync(){return Cloud.me?Cloud.busy||=Cloud.run().finally(()=>{Cloud.busy=null;Cloud.changed?.()}):Promise.resolve()},
 async run(){
  Cloud.state='Checking your worlds…';Cloud.changed?.();const uid=Cloud.me.uid,bad=[];
  try{
   const far=new Map();let page='';do{const r=await Cloud.doc('','?pageSize=100&mask.fieldPaths=name&mask.fieldPaths=time&mask.fieldPaths=mark&mask.fieldPaths=gone'+(page?'&pageToken='+encodeURIComponent(page):''));for(const d of r.documents||[]){const key=d.name.split('/').pop();if(Cloud.kind(key))far.set(key,{rev:d.updateTime,mark:d.fields?.mark?.stringValue||'',gone:!!d.fields?.gone?.booleanValue})}page=r.nextPageToken||''}while(page);
   const keys=new Set([...far.keys(),...Cloud.here().keys(),...Object.keys(Cloud.book()[uid]||{})]);
   for(const key of keys){if(Cloud.open||Cloud.me?.uid!==uid)break;try{await Cloud.one(key,far.get(key))}catch(e){if(e.offline||e.status==429||!Cloud.me)throw e;if(!e.clash)bad.push(e.full||e.big?e.message:'One world could not be synced')}}
   Cloud.state=bad.length?bad[0]:'Your worlds are up to date'
  }catch(e){Cloud.state=e.message}},
 async one(key,c){
  const uid=Cloud.me.uid,w=Cloud.here().get(key),m=Cloud.book()[uid]?.[key],mark=w&&Cloud.mark(w),forget=()=>Cloud.note(key,null);
  // Somebody else's world on a shared device stays theirs.
  if(w&&!m){const o=Cloud.owner(key);if(o){if(c&&!c.gone){Cloud.aside(w,o);await Cloud.down(key)}return}}
  if(m?.del&&!w){if(!c||c.gone)return forget();if(c.rev!==m.rev){await Cloud.down(key,null);return}
   await Cloud.write(key,c.rev,{gone:{booleanValue:true},time:{integerValue:String(Date.now())}});return forget()}
  if(c?.gone){if(!w)return forget();if(m?.rev&&mark===m.mark){Cloud.clear(w);return forget()}return Cloud.up(w,c.rev)}
  if(!c)return w?Cloud.up(w):forget();
  if(!w){await Cloud.down(key,null);return}
  if(c.mark===mark)return Cloud.note(key,{rev:c.rev,mark});
  // What came through last time counts as the same point, also when the answer to it was lost.
  const same=m&&(c.rev===m.rev||c.mark&&(c.mark===m.sent||c.mark===m.mark));
  if(same)return Cloud.up(w,c.rev);if(m?.rev&&mark===m.mark){await Cloud.down(key,w.raw);return}
  const copy=Cloud.aside(w);if(await Cloud.down(key,w.raw))Cloud.news.push(m?'"'+w.name+'" was played on two devices at once. Both are kept, and this device\u2019s is now "'+copy.name+'"':'Another device had a world in the same place as "'+w.name+'". Both are kept, and this device\u2019s is now "'+copy.name+'"');
  const n=Cloud.here().get(copy.key);if(n)await Cloud.up(n)},
 // ---- While playing: the open world goes online now and then, and when you stop. Nothing is ever taken down over it.
 // From the moment a world opens, syncing leaves the worlds on this device alone.
 start(key){Cloud.open=key;Cloud.pushed=Date.now();Cloud.clash=false},
 saved(key){if(!Cloud.me||Cloud.open!==key||!Cloud.kind(key))return;if(Date.now()-Cloud.pushed>Cloud.EVERY)Cloud.push()},
 push(){return !Cloud.me||!Cloud.open||Cloud.clash?Promise.resolve(false):Cloud.sending||=(async()=>{Cloud.pushed=Date.now();const key=Cloud.open;try{
   if(Cloud.busy)await Cloud.busy;const w=Cloud.here().get(key),uid=Cloud.me.uid,m=Cloud.book()[uid]?.[key];if(!w||!m&&Cloud.owner(key))return false;if(m?.mark&&m.mark===Cloud.mark(w))return true;
   try{await Cloud.up(w,m?.rev)}catch(e){if(!e.clash)throw e;const d=await Cloud.doc(key,'?mask.fieldPaths=mark&mask.fieldPaths=gone').catch(()=>null),far=d?.fields?.mark?.stringValue;
    if(d&&(d.fields?.gone?.booleanValue||m&&far&&(far===m.sent||far===m.mark)))await Cloud.up(w,d.updateTime);else{Cloud.clash=true;return false}}
   return true}catch(e){return false}finally{Cloud.sending=null}})()},
 // Remembered here first, so that a world deleted without internet is deleted everywhere later.
 deleted(w){const uid=Cloud.me?.uid,key=Cloud.keyOf(w),m=uid&&Cloud.book()[uid]?.[key];if(m?.rev){Cloud.note(key,{...m,del:1});(Cloud.busy||Promise.resolve()).then(()=>Cloud.sync())}else if(m)Cloud.note(key,null)},
 // The account and everything it keeps online. The worlds on this device stay.
 async erase(password){
  await Cloud.signIn(Cloud.me.email,password);if(Cloud.busy)await Cloud.busy;const uid=Cloud.me.uid;
  for(let i=0;i<20;i++){const r=await Cloud.doc('','?pageSize=100&mask.fieldPaths=gone');if(!r.documents?.length)break;for(const d of r.documents)await Cloud.doc(d.name.split('/').pop(),'',{method:'DELETE'})}
  await Cloud.account('delete',{idToken:await Cloud.pass()});const b=Cloud.book();delete b[uid];localStorage.le_sync=JSON.stringify(b);Cloud.leave()}
};
Cloud.load();
document.addEventListener('visibilitychange',()=>{if(document.hidden&&Cloud.open)Cloud.push()});
