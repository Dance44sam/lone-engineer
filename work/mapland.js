// ---- The planets on the map. Each is made of tiles that get smaller as you zoom in, with the game's own heights, colours and materials.
// Helpers in the background work the tiles out, so the game never waits. Until a planet is ready, a simple picture of it is shown.
const MAP_TEX=[97,129,129,129],MAP_KEEP=[190,280,380,440],MAP_GRID=[16,32,32,32],MAP_FEW=[3.1,2.4,1.95,1.7],MAP_FACES=[[0,0,-1],[0,0,1],[1,0,0],[1,0,0],[1,0,0],[-1,0,0]];
const mapLand={worlds:{},team:[],idle:[],want:[],busy:new Map(),n:0,frame:0,count:0,off:false,asked:false,url:''};
// Everything the shape and colour of the ground depends on, as a program for the helpers.
function landCode(){
 return 'const R_EARTH='+R_EARTH+',R_MOON='+R_MOON+',SEA='+SEA+',FLAT='+FLAT+',ALL='+JSON.stringify(craters)+',LAND='+JSON.stringify(LAND)+',climate=[0,0],HOME_LAKE='+JSON.stringify(HOME_LAKE)+',RIVER='+JSON.stringify(RIVER)+',riverZ='+riverZ+',riverRush='+riverRush+',riverWide='+riverWide+',landWas=false,smooth='+smooth+',homeWave='+homeWave+',ridge='+ridge+',bareRock='+bareRock+';let surfCell=0,surfK=[0,0,0,0],craters=ALL;'+[hash3,noise3,iceLand,addedLand,riverAt,terrainHeightXYZ,climateAt,forestAt,surfaceColor].join('\n')+`
class C{constructor(r=0,g=0,b=0){this.r=r;this.g=g;this.b=b}copy(c){this.r=c.r;this.g=c.g;this.b=c.b;return this}setScalar(v){this.r=this.g=this.b=v;return this}multiplyScalar(v){this.r*=v;this.g*=v;this.b*=v;return this}lerp(c,t){this.r+=(c.r-this.r)*t;this.g+=(c.g-this.g)*t;this.b+=(c.b-this.b)*t;return this}}
const surfC=new C(),PAL={},P0=${JSON.stringify(Object.fromEntries(Object.entries(PAL).map(([k,c])=>[k,[c.r,c.g,c.b]])))};for(const k in P0)PAL[k]=new C(...P0[k]);
const AX=${JSON.stringify(MAP_FACES)},gam=v=>255*Math.pow(v<0?0:v>1?1:v,1/2.2),D=[0,0,0];
function dir(f,u,v){let x,y,z;if(f==0){x=1;y=v;z=-u}else if(f==1){x=-1;y=v;z=u}else if(f==2){x=u;y=1;z=-v}else if(f==3){x=u;y=-1;z=v}else if(f==4){x=u;y=v;z=1}else{x=-u;y=v;z=-1}const l=1/Math.sqrt(x*x+y*y+z*z);D[0]=x*l;D[1]=y*l;D[2]=z*l}
onmessage=e=>{const {id,r,face,u0,v0,size,t,n,rock}=e.data,g=t+2,cell=r*size/(t-1),earth=r==R_EARTH,broad=cell>150,p=new Float64Array(g*g*3),d=new Float64Array(g*g*3),h=new Float32Array(g*g),real=new Float32Array(g*g);surfCell=cell;
 // Only the craters that reach into this tile matter.
 dir(face,u0+size/2,v0+size/2);{const [x,y,z]=D,m=r==R_MOON;craters=ALL.filter(([a,b,e,w])=>Math.acos(Math.max(-1,Math.min(1,m?x*a+y*b+z*e:x*b+y*e+z*a)))<w*1.6+size*.75)}
 for(let j=0,q=0;j<g;j++)for(let i=0;i<g;i++,q++){dir(face,u0+size*(i-1)/(t-1),v0+size*(j-1)/(t-1));const X=D[0]*r,Y=D[1]*r,Z=D[2]*r,y=terrainHeightXYZ(X,Y,Z,r,broad),s=earth&&y<SEA?SEA:y,R=r+s,k=q*3;real[q]=y;h[q]=s;d[k]=D[0];d[k+1]=D[1];d[k+2]=D[2];p[k]=D[0]*R;p[k+1]=D[1]*R;p[k+2]=D[2]*R}
 const c=new Uint8Array(t*t*4),m=new Uint8Array(t*t*4),U=AX[face];
 for(let j=0;j<t;j++)for(let i=0;i<t;i++){const q=(j+1)*g+i+1,k=q*3,a=k-3,b=k+3,s=k-g*3,o=k+g*3,x=d[k],y=d[k+1],z=d[k+2],
   ax=p[b]-p[a],ay=p[b+1]-p[a+1],az=p[b+2]-p[a+2],bx=p[o]-p[s],by=p[o+1]-p[s+1],bz=p[o+2]-p[s+2];let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,l=1/Math.sqrt(nx*nx+ny*ny+nz*nz);nx*=l;ny*=l;nz*=l;
  const w=U[0]*x+U[1]*y+U[2]*z;let tx=U[0]-x*w,ty=U[1]-y*w,tz=U[2]-z*w;l=1/Math.sqrt(tx*tx+ty*ty+tz*tz);tx*=l;ty*=l;tz*=l;
  const sx=nx*tx+ny*ty+nz*tz,sy=nx*(y*tz-z*ty)+ny*(z*tx-x*tz)+nz*(x*ty-y*tx),up=nx*x+ny*y+nz*z,wet=earth&&real[q]<SEA,col=surfaceColor(real[q],x*r,y*r,z*r,r),K=surfK;
  if(!wet){const bare=bareRock(up)*(1-K[3]);if(bare>0){col.r+=(rock[0]-col.r)*bare;col.g+=(rock[1]-col.g)*bare;col.b+=(rock[2]-col.b)*bare;K[0]+=(1-K[0])*bare;K[1]*=1-bare;K[2]*=1-bare}
   // Hollows are a little darker and edges a little lighter, which shows the shape also where the sun is straight above.
   const lap=(h[q-1]+h[q+1]+h[q-g]+h[q+g]-4*h[q])/cell;col.multiplyScalar(1-Math.max(-.25,Math.min(.35,lap*.55)))}
  const f=(j*t+i)*4,enc=v=>128+127*Math.sign(v)*Math.sqrt(Math.min(1,Math.abs(v)));c[f]=gam(col.r);c[f+1]=gam(col.g);c[f+2]=gam(col.b);c[f+3]=255*K[3];m[f]=enc(sx);m[f+1]=enc(sy);m[f+2]=255*K[0];m[f+3]=127.5+127.5*Math.max(-1,Math.min(1,K[1]-K[2]))}
 const side=n+1,step=(t-1)/n,P=new Float32Array((side*side+4*side)*3),unit=1/R_EARTH;dir(face,u0+size/2,v0+size/2);const M=[D[0]*r,D[1]*r,D[2]*r];let top=-1e9;
 for(let j=0;j<side;j++)for(let i=0;i<side;i++){const q=((j*step+1)*g+i*step+1),k=q*3,o=(j*side+i)*3;P[o]=(p[k]-M[0])*unit;P[o+1]=(p[k+1]-M[1])*unit;P[o+2]=(p[k+2]-M[2])*unit;top=Math.max(top,h[q])}
 const drop=Math.max(3,cell*step*.7),E=[i=>i,i=>i*side+n,i=>n*side+n-i,i=>(n-i)*side];
 for(let e=0;e<4;e++)for(let j=0;j<side;j++){const o=E[e](j),gi=o%side,gj=(o-gi)/side,k=((gj*step+1)*g+gi*step+1)*3,b=(side*side+e*side+j)*3;for(let a=0;a<3;a++)P[b+a]=P[o*3+a]-d[k+a]*drop*unit}
 postMessage({id,P,c,m,M:M.map(v=>v*unit),top},[P.buffer,c.buffer,m.buffer])}`
}
// Fine patterns for grass, loose ground, rock and ice, in one small picture that repeats without a seam.
// The second pattern is ripples on a desert, small craters on a world without air, and only a soft grain elsewhere.
function mapGrain(kind){
 const n=256,px=new Uint8Array(n*n*4),val=(x,y,p,s)=>{const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b),H=(i,j)=>hash3((i%p+p)%p,(j%p+p)%p,s);return (H(i,j)*(1-u)+H(i+1,j)*u)*(1-v)+(H(i,j+1)*(1-u)+H(i+1,j+1)*u)*v},
  pits=kind=='pits'?Array.from({length:230},(_,i)=>[hash3(i,1,5),hash3(i,2,5),.006+.05*Math.pow(hash3(i,3,5),5)]):[],
  pit=(x,y)=>{let v=0;for(const [a,b,w] of pits){let dx=Math.abs(x-a),dy=Math.abs(y-b);if(dx>.5)dx=1-dx;if(dy>.5)dy=1-dy;const s=Math.hypot(dx,dy)/w;if(s<1.7)v+=(s<1?s*s*1.5-1:.5*Math.pow(1-(s-1)/.7,2))*Math.min(1,.35+w*14)}return v},
  sum=(x,y,f,s,k)=>{let r=0,a=.5,t=0;for(let i=0;i<k;i++,f*=2,a*=.55){r+=val(x*f,y*f,f,s+i)*a;t+=a}return r/t},crack=v=>1-Math.abs(2*v-1);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=i/n,y=j/n,q=(j*n+i)*4,w=sum(x,y,4,31,3),grass=sum(x,y,16,3,4),wave=.5+.5*Math.sin((y*14+x*2+(w-.5)*3.2)*6.28318),rock=crack(sum(x,y,5,57,4)),ice=1-Math.pow(crack(sum(x,y,3,81,3)),14);
  px[q]=255*Math.min(1,Math.max(0,(grass-.5)*1.9+.5));px[q+1]=255*Math.min(1,Math.max(0,kind=='dunes'?wave*.62+sum(x,y,32,9,2)*.38:kind=='pits'?.5+pit(x,y)*.7+(sum(x,y,24,9,3)-.5)*.5:.5+(w-.5)*.5+(sum(x,y,20,9,3)-.5)*.6));px[q+2]=255*Math.min(1,Math.max(0,(rock-.72)*2.1+.5));px[q+3]=255*(kind=='sea'?.68+(sum(x,y,14,41,4)-.5)*.75:Math.min(1,.55*ice+.25*w))}
 const t=new T.DataTexture(px,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(8,mapRenderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;return t
}
const MAP_VERT='#include <common>\n#include <logdepthbuf_pars_vertex>\nuniform vec3 mid;varying vec2 vUv;varying vec3 vP,vW;void main(){vUv=uv;vP=position+mid;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}';
const MAP_FRAG=()=>`#include <common>
#include <logdepthbuf_pars_fragment>
uniform sampler2D ct,mt,grain;uniform vec3 sd,U,sky;uniform vec2 at;uniform float span,relief,glow,haze,bump;varying vec2 vUv;varying vec3 vP,vW;
void main(){
 #include <logdepthbuf_fragment>
 vec4 a=texture2D(ct,vUv),b=texture2D(mt,vUv);vec3 col=pow(a.rgb,vec3(2.2)),d=normalize(vP),t=normalize(U-d*dot(U,d)),o=cross(d,t),V=-normalize(vW);
 vec2 s=(b.xy*255.-128.)/127.;s=s*abs(s)*relief;
 float soft=b.w*2.-1.,loose=max(soft,0.),wood=max(-soft,0.),ice=a.a,far=length(vW)*${R_EARTH}.,lum=0.;
 vec4 W=vec4(max(0.,1.-b.z-loose-ice)*.75+wood*1.5,loose*.55,b.z*1.25,ice*.4);
 vec2 g=at+vUv*span;
 for(int i=0;i<3;i++){float S=i==0?48.:i==1?384.:2048.,k=1.-smoothstep(S*9.,S*30.,far);if(k>0.){vec2 q=g/S;float h=dot(texture2D(grain,q),W);
  lum+=k*(h-dot(W,vec4(.5,.5,.5,.68)))*${FINE?'.42':'.5'};${FINE?'s-=k*vec2(dot(texture2D(grain,q+vec2(.006,0.)),W)-h,dot(texture2D(grain,q+vec2(0.,.006)),W)-h)*bump;':''}}}
 vec3 N=normalize(d+t*s.x+o*s.y);float mu=dot(d,sd),day=smoothstep(-.2,.3,mu),sun=max(0.,dot(N,sd))*smoothstep(-.07,.1,mu);
 col*=max(.35,1.+lum);
 vec3 warm=mix(vec3(1.3,.68,.38),vec3(1.06,1.,.93),smoothstep(0.,.32,mu)),L=warm*sun*1.22+mix(vec3(.028,.034,.05),vec3(.19,.22,.27)*(.55+.45*dot(N,d)),day);
 vec3 H=normalize(sd+V);float hot=pow(max(0.,dot(N,H)),mix(14.,170.,ice))*sun*(ice*1.1+.03),edge=pow(1.-max(0.,dot(N,V)),4.)*ice*.35*day;
 vec3 c=col*L+warm*hot+sky*edge+glow*vec3(1.,.22,.03)*smoothstep(.12,.45,col.r-3.*col.g)*1.1;
 float veil=haze*(.05+.6*pow(1.-max(0.,dot(d,V)),3.));c=mix(c,sky*(.55*day+.01),min(.75,veil));
 gl_FragColor=vec4(1.-exp(-c*.98),1.);
 #include <encodings_fragment>
}`;
function mapLandStart(){
 const M=mapLand;if(M.url||M.off)return;
 try{M.url=URL.createObjectURL(new Blob([landCode()],{type:'text/javascript'}));M.t=MAP_TEX[G.view];M.grid=MAP_GRID[G.view];M.keep=MAP_KEEP[G.view];
  for(let i=0,n=Math.max(1,Math.min(G.view?4:2,(navigator.hardwareConcurrency||2)-1));i<n;i++){const k=new Worker(M.url);M.team.push(k);M.idle.push(k);k.onmessage=e=>gotTile(k,e.data);k.onerror=()=>{M.off=true;M.team.forEach(k=>k.terminate())}}
 }catch(e){M.off=true;return}
 const n=M.grid,side=n+1,uv=new Float32Array((side*side+4*side)*2),t=M.t,E=[i=>i,i=>i*side+n,i=>n*side+n-i,i=>(n-i)*side],ix=[];
 for(let j=0;j<side;j++)for(let i=0;i<side;i++){const q=(j*side+i)*2;uv[q]=(i/n*(t-1)+.5)/t;uv[q+1]=(j/n*(t-1)+.5)/t}
 for(let e=0;e<4;e++)for(let j=0;j<side;j++){const o=E[e](j),b=side*side+e*side+j;uv[b*2]=uv[o*2];uv[b*2+1]=uv[o*2+1]}
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*side+i,b=a+1,c=a+side,d=c+1;ix.push(a,b,c,b,d,c)}
 for(let e=0;e<4;e++)for(let j=0;j<n;j++){const a=E[e](j),b=E[e](j+1),c=side*side+e*side+j,d=c+1;ix.push(a,c,b,b,c,d)}
 M.uv=new T.BufferAttribute(uv,2);M.ix=new T.BufferAttribute(new Uint16Array(ix),1);M.grains={};M.grain=k=>M.grains[k]||=mapGrain(k);M.frag=MAP_FRAG();
}
const landTile=(w,face,level,u0,v0,size)=>({w,face,level,u0,v0,size,dir:cubeDirection(face,u0+size/2,v0+size/2),mesh:null,kids:null,seen:0,job:0});
function mapWorld(b,ball){
 const top=Math.max(...(b.sky||[.25,.55,1])),w={b,ball,r:b.r,group:new T.Group(),ready:false,roots:[],sd:{value:new V(1,0,0)},relief:{value:1},glow:{value:LAND[b.r]?.look=='lava'?1:0},haze:{value:b.name=='Earth'?0:Math.min(1,(b.air||0)*1.1)},sky:{value:new V(...(b.sky||[.25,.55,1])).multiplyScalar(airy(b)?.8/top:.1)},
  deep:Math.max(2,Math.ceil(Math.log2(2*b.r/((mapLand.t-1)*1.1))))};
 for(let f=0;f<6;f++)w.roots.push(landTile(w,f,0,-1,-1,2));w.group.visible=false;return mapLand.worlds[b.name]=w
}
function askTiles(){
 const M=mapLand;while(M.idle.length&&M.want.length){const q=M.want.shift().tile;if(q.job||q.mesh)continue;const k=M.idle.pop(),id=q.job=++M.n,o=q.w.b.name=='Earth'?PAL.rock2:q.w.b.rock||PAL.moonRock;M.busy.set(id,q);
  k.postMessage({id,r:q.w.r,face:q.face,u0:q.u0,v0:q.v0,size:q.size,t:M.t,n:M.grid,rock:[o.r,o.g,o.b]})}
}
function gotTile(k,{id,P,c,m,M:mid,top}){
 const M=mapLand,q=M.busy.get(id);M.busy.delete(id);M.idle.push(k);if(q&&!q.dead){q.job=0;
  const t=M.t,w=q.w,tex=a=>{const x=new T.DataTexture(a,t,t,T.RGBAFormat),full=mapRenderer.capabilities.isWebGL2;x.magFilter=T.LinearFilter;x.minFilter=full?T.LinearMipmapLinearFilter:T.LinearFilter;x.generateMipmaps=full;x.anisotropy=4;x.onUpdate=()=>{x.image={width:t,height:t,data:null}};x.needsUpdate=true;return x},
   geo=new T.BufferGeometry(),span=q.size*q.w.r,wrap=v=>((v%6144)+6144)%6144;
  geo.setAttribute('position',new T.BufferAttribute(P,3).onUpload(function(){this.array=null}));geo.setAttribute('uv',M.uv);geo.setIndex(M.ix);
  const mat=new T.ShaderMaterial({uniforms:{ct:{value:tex(c)},mt:{value:tex(m)},grain:{value:M.grain(w.b.name=='Earth'?'sea':!airy(w.b)?'pits':LAND[w.r]?.look=='dunes'?'dunes':'soft')},sd:w.sd,U:{value:new V(...MAP_FACES[q.face])},sky:w.sky,mid:{value:new V(...mid)},at:{value:new T.Vector2(wrap(q.u0*w.r),wrap(q.v0*w.r))},span:{value:span},relief:w.relief,glow:w.glow,haze:w.haze,bump:{value:airy(w.b)?1.5:3.6}},vertexShader:MAP_VERT,fragmentShader:M.frag});
  const o=q.mesh=new T.Mesh(geo,mat);o.position.set(...mid);o.frustumCulled=false;o.visible=false;w.group.add(o);M.count++;
  if(!w.ready&&w.roots.every(r=>r.mesh)){w.ready=true;mapSharp++}}
 askTiles();if(mapOpen&&!M.asked){M.asked=true;requestAnimationFrame(()=>{M.asked=false;drawMap()})}
}
function dropTile(q){q.dead=!0;if(q.mesh){q.w.group.remove(q.mesh);q.mesh.geometry.dispose();q.mesh.material.uniforms.ct.value.dispose();q.mesh.material.uniforms.mt.value.dispose();q.mesh.material.dispose();q.mesh=null;mapLand.count--}if(q.kids)q.kids.forEach(dropTile);q.kids=null}
// Tiles that have not been seen for a while make room for new ones. When the map closes, only the large ones stay.
function trimTiles(closing){
 const M=mapLand;if(!closing&&M.count<=M.keep)return;const L=[],walk=q=>{if(q.kids){q.kids.forEach(walk);if(q.kids.every(k=>!k.kids))L.push(q)}};for(const n in M.worlds)M.worlds[n].roots.forEach(walk);
 if(closing){M.want=[];const cut=q=>{if(!q.kids)return;if(q.level>=1){q.kids.forEach(dropTile);q.kids=null}else q.kids.forEach(cut)};for(const n in M.worlds)M.worlds[n].roots.forEach(cut);return}
 const old=q=>Math.max(...q.kids.map(k=>k.seen));L.sort((a,b)=>old(a)-old(b));for(const q of L){if(M.count<=M.keep*.85||old(q)>M.frame-20)break;q.kids.forEach(dropTile);q.kids=null}
}
const landView=new T.Frustum(),landMat=new T.Matrix4(),landBall=new T.Sphere();
function drawLand(h,t){
 const M=mapLand;if(!M.url||M.off)return;M.frame++;M.want=[];landView.setFromProjectionMatrix(landMat.multiplyMatrices(mapCamera.projectionMatrix,mapCamera.matrixWorldInverse));
 const cut=h*1.3*Math.sqrt(mapRenderer.getPixelRatio())/((M.t-1)*MAP_FEW[G.view]);
 for(const name in M.worlds){const w=M.worlds[name],g=mapBodies[name],c=mapCamera.position.clone().sub(g.position).multiplyScalar(E.r),dist=c.length(),r=w.r,big=r/dist*h*1.3;
  if(!g.visible||big<4){w.group.visible=false;w.ball.visible=true;continue}
  w.sd.value.copy(name==mapFocus?mapLight.position:sunDirAt(bodyState(name,t).p,t)).normalize();w.relief.value=name=='Earth'?1.15+2.1*smooth(.02,1.4,dist/r-1):(airy(w.b)?1.3:1.6)+(airy(w.b)?1.1:1.9)*smooth(.1,2,dist/r-1);
  const up=c.clone().normalize(),edge=Math.acos(Math.min(1,(r-60)/Math.max(r-59,dist)))+Math.acos(r/(r+PEAKS)),mid=new V();for(const o of w.group.children)o.visible=false;
  const out=q=>{const wide=Math.min(Math.PI,1.05*q.size/1.4);if(q.level&&Math.acos(Math.max(-1,Math.min(1,q.dir.dot(up))))>edge+wide)return true;landBall.center.copy(mid.copy(q.dir).multiplyScalar(r/E.r).add(g.position));landBall.radius=(q.size*r*.8+PEAKS)/E.r;return !landView.intersectsSphere(landBall)},
   away=q=>Math.max(dist-r-PEAKS*.3,mid.copy(q.dir).multiplyScalar(r).distanceTo(c)-q.size*r*.6,30),need=q=>{if(!q.mesh&&!q.job)M.want.push({tile:q,k:q.level*4+away(q)/(q.size*r)+(name==mapFocus?0:30)})};
  const visit=q=>{q.seen=M.frame;const span=q.size*r;
   if(q.level<w.deep&&w.ready&&away(q)<span*cut){if(!q.kids){const s=q.size/2;q.kids=[0,1,2,3].map(i=>landTile(w,q.face,q.level+1,q.u0+(i%2)*s,q.v0+(i>>1)*s,s))}
    let ok=true;for(const k of q.kids){k.gone=out(k);if(!k.gone){k.seen=M.frame;if(!k.mesh){need(k);ok=false}}}if(ok){for(const k of q.kids)if(!k.gone)visit(k);return}}
   if(q.mesh)q.mesh.visible=true;else need(q)};
  for(const q of w.roots)if(!w.ready)need(q);else if(!out(q))visit(q);
  w.group.visible=w.ready;w.ball.visible=!w.ready
 }
 M.want.sort((a,b)=>a.k-b.k);askTiles();trimTiles()
}
// How far the eye is from the ground of the planet in the middle of the map, and how close it may come.
const mapGround=()=>isWorld(mapFocus)?bodyState(mapFocus,0).r/E.r:mapFocus=='Sun'?SUN.r/E.r:0,MAP_LOW=560/R_EARTH;
// Close to the ground the view leans over, so hills stand up against each other.
function mapEye(){
 const R=mapGround(),q=mapQ.clone(),near=isWorld(mapFocus)&&R>0;if(!near){mapCamera.quaternion.copy(q);mapCamera.position.set(0,0,mapDist).applyQuaternion(q);return}
 const a=Math.max(MAP_LOW,mapDist-R),lean=smooth(.8,.1,a/R)*1.02,foot=new V(0,0,1).applyQuaternion(q),w=bodyState(mapFocus,0),low=smooth(.8,.3,a/R)>0?Math.max(mapFocus=='Earth'?SEA:-1e9,terrainHeightXYZ(foot.x*w.r,foot.y*w.r,foot.z*w.r,w.r,true))/E.r*smooth(.8,.3,a/R):0;
 q.multiply(new T.Quaternion().setFromAxisAngle(new V(1,0,0),lean));const p=foot.clone().multiplyScalar(R+low).addScaledVector(new V(0,0,1).applyQuaternion(q),a),u=p.clone().normalize(),floor=(w.r+terrainHeightXYZ(u.x*w.r,u.y*w.r,u.z*w.r,w.r,true)+140)/E.r;if(p.length()<floor)p.setLength(floor);
 mapCamera.quaternion.copy(q);mapCamera.position.copy(p)
}
