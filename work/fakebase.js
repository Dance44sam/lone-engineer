// A stand-in for Firebase on this computer, for tests. It answers the few requests the game makes, the way the real one does.
const http=require('http');
exports.fake=async()=>{
 const users=new Map(),docs=new Map(),log=[],F={users,docs,log,off:false,full:false,slow:0,loseNext:false};let n=0,tick=0;
 const now=()=>new Date(Date.now()+(++tick)).toISOString(),pass=u=>'id.'+u.uid+'.'+(++n),fail=(a,s,message,status)=>send(a,s,{error:{code:s,message,status}});
 const send=(a,s,o)=>{a.writeHead(s,{'content-type':'application/json','access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'});a.end(JSON.stringify(o))};
 const srv=http.createServer((q,a)=>{let b='';q.on('data',d=>b+=d);q.on('end',async()=>{
  if(q.method=='OPTIONS')return send(a,200,{});if(F.off)return q.socket.destroy();if(F.slow)await new Promise(r=>setTimeout(r,F.slow));
  const u=new URL(q.url,'http://x'),p=decodeURIComponent(u.pathname);log.push(q.method+' '+p);
  if(u.searchParams.get('key')!='test-key'&&!p.startsWith('/s/'))return fail(a,400,'API key not valid');
  const by=t=>[...users.values()].find(x=>x.uid==String(t).split('.')[1]);
  if(p.startsWith('/a/accounts:')){const o=JSON.parse(b),what=p.split(':')[1],out=x=>send(a,200,{localId:x.uid,email:x.email,displayName:x.name,idToken:pass(x),refreshToken:'re.'+x.uid,expiresIn:'3600'});
   if(what=='signUp'){if(users.has(o.email))return fail(a,400,'EMAIL_EXISTS');if(o.password.length<6)return fail(a,400,'WEAK_PASSWORD : Password should be at least 6 characters');const x={uid:'u'+(users.size+1)+Math.random().toString(36).slice(2,8),email:o.email,password:o.password,name:''};users.set(o.email,x);return out(x)}
   if(what=='signInWithPassword'){const x=users.get(o.email);return x&&x.password==o.password?out(x):fail(a,400,'INVALID_LOGIN_CREDENTIALS')}
   if(what=='sendOobCode')return send(a,200,{email:o.email});const x=by(o.idToken);if(!x)return fail(a,400,'INVALID_ID_TOKEN');
   if(what=='update'){x.name=o.displayName;return send(a,200,{})}if(what=='delete'){users.delete(x.email);return send(a,200,{})}}
  if(p=='/t/token'){const x=by(new URLSearchParams(b).get('refresh_token'));return x?send(a,200,{id_token:pass(x),refresh_token:'re.'+x.uid,user_id:x.uid,expires_in:'3600'}):fail(a,400,'USER_NOT_FOUND')}
  const m=p.match(/^\/s\/projects\/test\/databases\/\(default\)\/documents\/users\/([^/]+)\/worlds(?:\/([^/]+))?$/);if(!m)return fail(a,404,'no','NOT_FOUND');
  const me=by((q.headers.authorization||'').slice(7));if(!me)return fail(a,401,'no','UNAUTHENTICATED');if(me.uid!=m[1])return fail(a,403,'no','PERMISSION_DENIED');if(F.full)return fail(a,429,'Quota exceeded.','RESOURCE_EXHAUSTED');
  const path=k=>'projects/test/databases/(default)/documents/users/'+m[1]+'/worlds/'+k,id=m[2]&&path(m[2]),mask=u.searchParams.getAll('mask.fieldPaths'),cut=d=>mask.length?{...d,fields:Object.fromEntries(Object.entries(d.fields).filter(([k])=>mask.includes(k)))}:d;
  if(!id){const L=[...docs.values()].filter(d=>d.name.startsWith(path(''))),at=+u.searchParams.get('pageToken')||0,size=F.page||+u.searchParams.get('pageSize');return send(a,200,L.length?{documents:L.slice(at,at+size).map(cut),...(at+size<L.length?{nextPageToken:String(at+size)}:{})}:{})}
  const d=docs.get(id);if(q.method=='GET')return d?send(a,200,cut(d)):fail(a,404,'no','NOT_FOUND');if(q.method=='DELETE'){docs.delete(id);return send(a,200,{})}
  const e=u.searchParams.get('currentDocument.exists'),t=u.searchParams.get('currentDocument.updateTime');if(e=='false'&&d)return fail(a,409,'exists','ALREADY_EXISTS');if(t&&!d)return fail(a,404,'no','NOT_FOUND');if(t&&t!=d.updateTime)return fail(a,400,'stale','FAILED_PRECONDITION');if(!e&&!t)return fail(a,400,'a write without a condition','INVALID_ARGUMENT');
  const f=JSON.parse(b).fields;if(Object.keys(f).some(k=>!['name','time','mark','how','data','gone'].includes(k))||!('booleanValue' in f.gone)||!('integerValue' in f.time))return fail(a,403,'rules','PERMISSION_DENIED');
  const w={name:id,fields:f,updateTime:now()};docs.set(id,w);if(F.loseNext){F.loseNext=false;return q.socket.destroy()}send(a,200,w)})});
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));F.at='http://127.0.0.1:'+srv.address().port+'/';F.stop=()=>srv.close();
 // The game, pointed at this stand-in.
 F.game=text=>{const a=text.match(/const CLOUD_AT=\{[^}]*\}/);if(!a)throw Error('no CLOUD_AT');return text.replace(a[0],()=>`const CLOUD_AT={key:'test-key',project:'test',auth:'${F.at}a/',token:'${F.at}t/',store:'${F.at}s/'}`)};return F};
