// Puts the picture together: scene in high range, air and clouds in front of it, then flames and water, glow and film colours.
// The standalone version uses all of it. The browser version only uses it while 3D clouds are on, and keeps its own sky.
const PICTURE={
 // Soft shading where surfaces meet: how much of the space around a point is filled by nearby things. r is the light left, g is how far away it is.
 CREASES:`
varying vec2 vUv;uniform sampler2D tDepth;uniform vec3 vX,vY,vZ;uniform float depthK;uniform vec2 fs;
float far(vec2 u){return min(exp2(textureLod(tDepth,u,0.).r*depthK)-1.,20000.);}
// Always read the middle of a pixel. On the line between two, rounding picks one or the other and draws dark rows.
vec3 at(vec2 u){u=(floor(u*fs)+.5)/fs;return (vZ+(u.x*2.-1.)*vX+(u.y*2.-1.)*vY)*far(u);}
void main(){
 vec2 mid=(floor(vUv*fs-.25)+.5)/fs;float w=far(mid);if(w>160.){gl_FragColor=vec4(1.,w,0.,1.);return;}
 vec2 e=1./fs;vec3 P=at(mid),a=at(mid+vec2(e.x,0.))-P,b=P-at(mid-vec2(e.x,0.)),c=at(mid+vec2(0.,e.y))-P,d=P-at(mid-vec2(0.,e.y));
 vec3 n=normalize(cross(dot(a,a)<dot(b,b)?a:b,dot(c,c)<dot(d,d)?c:d));if(dot(n,P)>0.)n=-n;
 float R=.9,turn=6.2831853*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))),occ=0.;vec2 k=min(vec2(R/(2.*w*length(vX)),R/(2.*w*length(vY))),vec2(.12,.2));
 for(int i=0;i<14;i++){float f=(float(i)+.5)/14.,t=turn+float(i)*2.3999632;vec2 u=mid+vec2(cos(t),sin(t))*sqrt(f)*k;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)continue;vec3 v=at(u)-P;float l=length(v)+1e-4;occ+=max(0.,dot(n,v)/l-.14-w*.0025)*(1.-smoothstep(R*.6,R*1.7,l));}
 float fade=smoothstep(.7,1.6,w)*(1.-smoothstep(90.,160.,w));gl_FragColor=vec4(1.-clamp(occ/14.*1.9,0.,.72)*fade,w,0.,1.);
}`,
 SMOOTH:`
varying vec2 vUv;uniform sampler2D a;uniform vec2 px;
void main(){vec2 m=textureLod(a,vUv,0.).rg;float s=0.,k=0.;for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){vec2 c=textureLod(a,vUv+vec2(x,y)*px,0.).rg;float q=1./(1.+abs(c.g-m.g)/max(m.g,.1)*70.);s+=c.r*q;k+=q;}gl_FragColor=vec4(s/k,m.g,0.,1.);}`,
 COMPOSE:`
varying vec2 vUv;uniform sampler2D tCol,tDepth,cl;uniform vec3 aC,sd,vX,vY,vZ;uniform mat3 aF;uniform float depthK,frame,wet,aoK;uniform sampler2D ao;uniform vec2 cs2,as2;uniform float mist,flash;uniform vec3 mistC,flashD;
float h3(vec3 p){p=fract(p*.3183+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float far(vec2 u){return min(exp2(textureLod(tDepth,u,0.).r*depthK)-1.,20000.);}
void main(){
 vec3 col=textureLod(tCol,vUv,0.).rgb;if(wet>.5){gl_FragColor=vec4(col,1.);return;}
 vec3 dv=vZ+(vUv.x*2.-1.)*vX+(vUv.y*2.-1.)*vY;float vl=length(dv);vec3 rd=dv/vl;
 float w=exp2(textureLod(tDepth,vUv,0.).r*depthK)-1.,t=w*vl,r0=length(aC);bool space=w>120000.;
 if(!space){vec3 P=aC+rd*t;float r=length(P);if(r<C1){float mu=dot(P,sd)/r;col*=mix(1.,mix(.34,1.,shadeSoft(P,r)),smoothstep(.0,.12,mu));}}
 if(aoK>0.&&w<160.){vec2 q=vUv*as2-.5,b=floor(q),f=q-b;float s=0.,k=0.;for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1),c=textureLod(ao,(b+o+.5)/as2,0.).rg;float g=((o.x>.5?f.x:1.-f.x)*(o.y>.5?f.y:1.-f.y)+.002)/(1.+abs(c.g-w)/max(w,.1)*70.);s+=c.r*g;k+=g;}col*=mix(1.,s/k,aoK);}
 #ifdef AIR
 float end=space?1e9:t,a0=0.,a1=hitFar(aC,rd,RT),g=hitNear(aC,rd,RG-25.);if(r0>RT)a0=max(0.,hitNear(aC,rd,RT));if(space&&g>0.)end=g;a1=min(a1,end);
 vec3 L=vec3(0.),Tr=vec3(1.);
 if(a1>a0){
  float c=dot(rd,sd),pr=phR(c),pm=phM(c),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+frame*.61803399),last=0.,len=a1-a0;
  for(int i=0;i<AIR_STEPS;i++){
   float k=(float(i)+1.)/float(AIR_STEPS),x=mix(k,k*k,r0<RT?.75:0.)*len,ds=x-last;vec3 P=aC+rd*(a0+last+ds*.5),PS=aC+rd*(a0+last+ds*j);last=x;float r=length(P),mu=dot(P,sd)/r;
   vec3 q=airAt(max(0.,r-RG)),e=extinct(q),st=exp(-e*ds),sR=bR*q.x,sM=vec3(bM)*q.y;
   L+=Tr*(1.-st)/max(e,vec3(1e-9))*SUN_E*((sR*pr+sM*pm)*sunThrough(r,mu)*shade(PS,length(PS))+(sR+sM)*bounced(r,mu));Tr*=st;
  }
 }
 if(space&&g<0.){
  vec3 sp=aF*rd,cell=floor(sp*140.),f=fract(sp*140.)-.5;float n=h3(cell),st=step(.9965,n)*smoothstep(.42,.05,length(f))*(.35+1.4*fract(n*4127.)),band=pow(max(0.,1.-abs(dot(sp,normalize(vec3(.35,.5,.79))))),9.);
  vec3 s=mix(vec3(.75,.85,1.2),vec3(1.2,1.,.75),fract(n*911.))*st+vec3(.016,.018,.024)*band*(.6+.4*sin(sp.x*23.+sin(sp.y*31.)));col+=s*exp(-140.*max(L.r,max(L.g,L.b)));
 }
 col=col*Tr+L;
 #endif
 // Clouds are worked out at half size. Edges of nearby things decide which of the four neighbours to trust.
 vec2 q=vUv*cs2-.5,b=floor(q),f=q-b;float me=clamp(w,.01,20000.),sum=0.,near_=9.;vec4 c=vec4(0.);
 for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1),u=(b+o+.5)/cs2;float k=(o.x>.5?f.x:1.-f.x)*(o.y>.5?f.y:1.-f.y)+.001;float off=abs(far(u)-me)/me;k/=1.+off*60.;near_=min(near_,off);c+=textureLod(cl,u,0.)*k;sum+=k;}c/=sum;
 // A thin thing that none of the four saw, such as a mast: only clouds clearly in front of it may cover it.
 if(near_>.15){float in_=r0<C0?hitFar(aC,rd,C0):r0>C1?hitNear(aC,rd,C1):0.;c=mix(c,vec4(0.,0.,0.,1.),in_<0.||t<in_?1.:exp(-(t-in_)*.02)*smoothstep(.15,.5,near_));}
 // Rain hides what is far away, and lightning lights up the clouds around it.
 if(flash>0.){float k=max(0.,dot(rd,flashD));c.rgb+=flash*(1.-c.a)*vec3(.55,.62,.85)*(.25+1.6*pow(k,6.));col*=1.+flash*(space?0.:.9);}
 col=col*c.a+c.rgb;if(mist>0.){float tm=t;if(r0<C0)tm=min(t,hitFar(aC,rd,C0));col=mix(col,mistC*(1.+flash*1.5),1.-exp(-max(0.,tm)*mist));}
 gl_FragColor=vec4(col,1.);
}`,
 COPY:'varying vec2 vUv;uniform sampler2D a;void main(){gl_FragColor=vec4(min(textureLod(a,vUv,0.).rgb,vec3(400.)),1.);}',
 DOWN:'varying vec2 vUv;uniform sampler2D a;uniform vec2 px;uniform float bloom,cut;void main(){vec3 c=vec3(0.);for(int x=-1;x<2;x+=2)for(int y=-1;y<2;y+=2)c+=min(textureLod(a,vUv+vec2(x,y)*px,0.).rgb,vec3(60.));c*=.25;if(bloom>0.){float l=max(c.r,max(c.g,c.b));c*=1.+bloom*smoothstep(cut,cut*3.,l);}gl_FragColor=vec4(c,1.);}',
 UP:'varying vec2 vUv;uniform sampler2D a,b;uniform vec2 px;void main(){vec3 c=textureLod(a,vUv,0.).rgb*4.;for(int i=0;i<4;i++){vec2 o=i<2?vec2(i*2-1,0):vec2(0,i*2-5);c+=textureLod(a,vUv+o*px,0.).rgb*2.;}for(int x=-1;x<2;x+=2)for(int y=-1;y<2;y+=2)c+=textureLod(a,vUv+vec2(x,y)*px,0.).rgb;gl_FragColor=vec4(textureLod(b,vUv,0.).rgb+c/16.*.85,1.);}',
 FILM:`varying vec2 vUv;uniform sampler2D a,b;uniform float exposure,glow,frame;
vec3 fit(vec3 v){vec3 x=v*(v+.0245786)-.000090537,y=v*(.983729*v+.4329510)+.238081;return x/y;}
void main(){
 vec3 c=mix(textureLod(a,vUv,0.).rgb,textureLod(b,vUv,0.).rgb*.2,glow)*exposure/.6;
 c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=fit(c);c=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c;c=clamp(c,0.,1.);
 c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;gl_FragColor=vec4(c,1.);}`};
function makePicture({T,R,sc,cam,U,sky,clouds,orb,flares,level,air,puffy,shade=()=>false,bloom=()=>false,weather=()=>null}){
 const Q={low:{steps:36,air:12,msaa:4},medium:{steps:56,air:18,msaa:4},high:{steps:88,air:26,msaa:4},fabulous:{steps:128,air:34,msaa:4}},V=T.Vector3,quad=new T.Mesh(new T.PlaneGeometry(2,2)),qs=new T.Scene(),qc=new T.Camera();quad.frustumCulled=false;qs.add(quad);
 const C=AIR.COMMON,vs='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',shader=(f,u,defines={})=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:f,uniforms:u,defines,depthTest:false,depthWrite:false,fog:false,toneMapped:false});
 const target=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,stencilBuffer:false,...o});
 const pass=(m,to)=>{quad.material=m;R.setRenderTarget(to);R.render(qs,qc)};
 const S={tLut:{value:null},mLut:{value:null},n0:{value:null},n1:{value:null},n2:{value:null},aF:U.aF,aC:U.aC,sd:U.sd,time:{value:0},cover:{value:.08},wOn:{value:0},wp:{value:new T.Vector4()},shMap:{value:null},shC:{value:new V()},shX:{value:new V()},shY:{value:new V()},shS:{value:3200},tDepth:{value:null},depthK:{value:1},frame:{value:0},vX:{value:new V()},vY:{value:new V()},vZ:{value:new V()}};
 const auto=R.autoClear;
 // Tables and noise, made once.
 const lutT=target(256,64),lutM=target(32,32);pass(shader(C+AIR.TRANSMIT,S),lutT);S.tLut.value=lutT.texture;pass(shader(C+AIR.BOUNCE,S),lutM);S.mLut.value=lutM.texture;
 const noise=(N,cols,fine)=>{const rows=N/cols,W=N*cols,H=N*rows,t=new T.WebGLRenderTarget(W,H,{depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter}),px=new Uint8Array(W*H*4),out=new Uint8Array(N*N*N);
  pass(shader(CLOUDS.NOISE,{N:{value:N},COLS:{value:cols},ROWS:{value:rows},fine:{value:fine}}),t);R.readRenderTargetPixels(t,0,0,W,H,px);t.dispose();
  for(let z=0,i=0;z<N;z++){const cx=z%cols*N,cy=(z/cols|0)*N;for(let y=0;y<N;y++){let k=((cy+y)*W+cx)*4;for(let x=0;x<N;x++,k+=4)out[i++]=px[k]}}
  const d=new T.DataTexture3D(out,N,N,N);d.format=T.RedFormat;d.type=T.UnsignedByteType;d.minFilter=T.LinearMipmapLinearFilter;d.magFilter=T.LinearFilter;d.generateMipmaps=true;d.wrapS=d.wrapT=d.wrapR=T.RepeatWrapping;d.unpackAlignment=1;d.needsUpdate=true;return d};
 // Only made when 3D clouds are first used. Without them, these two stand in: no cloud anywhere, and no shadow.
 let shadow=null,soft=null;const dot=v=>{const t=new T.DataTexture(new Uint8Array(v),1,1,T.RGBAFormat);t.needsUpdate=true;return t},NONE=dot([0,0,0,255]),LIT=dot([255,255,255,255]);
 const prepare=()=>{if(shadow)return;S.n0.value=noise(128,16,0);S.n1.value=noise(64,8,1);S.n2.value=noise(64,8,2);shadow=target(1024,1024);soft=target(1024,1024)};
 const soften=shader(CLOUDS.SOFTEN,{a:{value:null}}),shadowMat=shader(C+CLOUDS.DENSITY+CLOUDS.SHADOW,S),march=shader(C+CLOUDS.DENSITY+CLOUDS.SHADED+CLOUDS.MARCH,{...S,px:{value:new T.Vector2()}},{STEPS:88}),
  blend=shader(C+CLOUDS.BLEND,{...S,raw:{value:null},hist:{value:null},pC:{value:new V()},pV:{value:new T.Matrix3()},pT:{value:new T.Vector2(1,1)},fresh:{value:0}}),
  compose=shader(C+CLOUD_LAYER+CLOUDS.SHADED+PICTURE.COMPOSE,{...S,tCol:{value:null},cl:{value:null},cs2:{value:new T.Vector2()},wet:{value:0},ao:{value:null},aoK:{value:0},as2:{value:new T.Vector2(1,1)},mist:{value:0},flash:{value:0},mistC:{value:new V()},flashD:{value:new V(0,1,0)}},air?{AIR_STEPS:26,AIR:1}:{AIR_STEPS:26}),
  creases=shader(PICTURE.CREASES,{...S,fs:{value:new T.Vector2()}}),smooth_=shader(PICTURE.SMOOTH,{a:{value:null},px:{value:new T.Vector2()}}),
  copy=shader(PICTURE.COPY,{a:{value:null}}),down=shader(PICTURE.DOWN,{a:{value:null},bloom:{value:0},cut:{value:air?1.1:.7},px:{value:new T.Vector2()}}),up=shader(PICTURE.UP,{a:{value:null},b:{value:null},px:{value:new T.Vector2()}}),film=shader(PICTURE.FILM,{a:{value:null},b:{value:null},exposure:{value:1.12},glow:{value:air?.09:0},frame:S.frame});
 let A=null,B=null,raw=null,ao=[],cl=[],glow=[],glowUp=[],W=0,H=0,frame=0,was='';
 const size=new T.Vector2(),drop=()=>{for(const t of [A,B,raw,...ao,...cl,...glow,...glowUp])if(t){t.depthTexture&&t.depthTexture.dispose();t.dispose()}A=B=raw=null;ao=[];cl=[];glow=[];glowUp=[];W=H=0},
  dropClouds=()=>{for(const t of [raw,...cl])if(t)t.dispose();raw=null;cl=[]};
 function fit(on){
  R.getDrawingBufferSize(size);const sh=shade();if(size.x===W&&size.y===H&&sh===!!ao.length){if(on!==!!raw)on?fitClouds():dropClouds();return}drop();W=size.x;H=size.y;
  A=new T.WebGLMultisampleRenderTarget(W,H,{type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,stencilBuffer:false});A.samples=4;A.depthTexture=new T.DepthTexture(W,H,T.FloatType);A.depthTexture.minFilter=A.depthTexture.magFilter=T.NearestFilter;
  B=target(W,H);if(on)fitClouds();
  if(sh){const w=Math.ceil(W/2),h=Math.ceil(H/2),o={minFilter:T.NearestFilter,magFilter:T.NearestFilter};ao=[target(w,h,o),target(w,h,o)];creases.uniforms.fs.value.set(W,H);smooth_.uniforms.px.value.set(1/w,1/h)}
  if(air||sh)for(let i=1;i<7;i++){const a=Math.max(2,W>>i),b=Math.max(2,H>>i);glow.push(target(a,b));glowUp.push(target(a,b))}
 }
 function fitClouds(){
  prepare();const w=Math.ceil(W/2),h=Math.ceil(H/2);cl=[target(w,h),target(w,h)];raw=target(w,h,{type:T.FloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter});march.uniforms.px.value.set(w,h);blend.uniforms.fresh.value=0
 }
 // Solid things are drawn before the air, see-through ones after it. Layer 0 stays on, because aiming uses it.
 const SOLID=2,CLEAR=4,sort=()=>sc.traverseVisible(o=>{if(o.isLight)o.layers.mask=7;else if(o.material){const m=o.material,t=Array.isArray(m)?m.some(x=>x.transparent):m.transparent;o.layers.mask=1|(t?CLEAR:SOLID)}});
 const X=new V(),Y=new V(),Z=new V(),ax=new V(),ay=new V(),c0=new V();if(air){orb.children.forEach(o=>o.visible=false);orb.material.color.setRGB(90,82,66)}
 // The cloud layer as a flat picture (how thick, how high), in the clouds' own directions. The map turns it as the clouds drift.
 const flat=(w,h)=>{prepare();const t=new T.WebGLRenderTarget(w,h,{depthBuffer:false}),px=new Uint8Array(w*h*4),m=shader(C+CLOUDS.DENSITY+CLOUDS.FLAT,{...S,aF:{value:new T.Matrix3()},time:{value:0}}),tone=R.toneMapping;R.toneMapping=T.NoToneMapping;pass(m,t);R.readRenderTargetPixels(t,0,0,w,h,px);R.setRenderTarget(null);R.toneMapping=tone;t.dispose();m.dispose();return px};
 return {S,film,compose,march,flat,free:drop,targets:()=>({A,B,cl,step:down.uniforms.px.value}),
  draw(time){
   const wet=!sky.visible,on=puffy();fit(on);const lv=level(),q=Q[lv]||Q.high;if(lv!==was){was=lv;march.defines.STEPS=q.steps;march.needsUpdate=true;compose.defines.AIR_STEPS=q.air;compose.needsUpdate=true}
   const skyV=sky.visible,cloudsV=clouds.visible,dens=sc.fog.density,mask=cam.layers.mask,tone=R.toneMapping;R.toneMapping=T.NoToneMapping;if(on)clouds.visible=false;if(air){sky.visible=false;flares.forEach(p=>p.visible=false);if(!wet){if(S.aC.value.length()<1e5)sc.fog.density=0;R.setClearColor(0)}}
   cam.updateMatrixWorld();sort();frame=(frame+1)%1024;S.frame.value=frame;S.time.value=time;const sk=on?weather():null,cu=compose.uniforms;S.wOn.value=sk?1:0;if(sk)S.wp.value.fromArray(sk.phases);cu.mist.value=sk?sk.mist:0;cu.flash.value=sk?sk.flash:0;if(sk){cu.mistC.value.fromArray(sk.color);cu.flashD.value.copy(sk.toward)}S.depthK.value=Math.log2(cam.far+1);S.tDepth.value=A.depthTexture;
   const ty=Math.tan(cam.fov*Math.PI/360),tx=ty*cam.aspect;cam.matrixWorld.extractBasis(X,Y,Z);Z.negate();S.vX.value.copy(X).multiplyScalar(tx);S.vY.value.copy(Y).multiplyScalar(ty);S.vZ.value.copy(Z);
   cam.layers.mask=SOLID;R.setRenderTarget(A);R.render(sc,cam);
   if(!wet&&on){
    const sd=S.sd.value;c0.copy(S.aC.value);if(c0.length()>68060+CLOUDS.LOW)c0.setLength(68060+CLOUDS.LOW);ax.set(1,0,0);if(Math.abs(sd.x)>.8)ax.set(0,1,0);ay.crossVectors(sd,ax).normalize();ax.crossVectors(ay,sd).normalize();S.shX.value.copy(ax);S.shY.value.copy(ay);
    S.shC.value.copy(c0);
    {const h=Math.max(0,Math.min(1,(S.aC.value.length()-68200)/700));S.shS.value=3200+3800*h*h*(3-2*h)}
    pass(shadowMat,shadow);soften.uniforms.a.value=shadow.texture;pass(soften,soft);S.shMap.value=soft.texture;
    const M=blend.uniforms;cl.reverse();pass(march,raw);M.raw.value=raw.texture;M.hist.value=cl[1].texture;pass(blend,cl[0]);
    // Remember where the camera was, in directions that turn with the planet.
    const F=S.aF.value,m4=v=>v.clone().applyMatrix3(F),a=m4(X),b=m4(Y),c=m4(Z);M.pV.value.set(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);M.pC.value.copy(S.aC.value).applyMatrix3(F);M.pT.value.set(tx,ty);M.fresh.value=1
   }
   const u=compose.uniforms;if(ao.length&&!wet){pass(creases,ao[0]);smooth_.uniforms.a.value=ao[0].texture;pass(smooth_,ao[1]);u.ao.value=ao[1].texture;u.as2.value.set(ao[1].width,ao[1].height)}else u.ao.value=NONE;u.aoK.value=ao.length&&!wet?.9:0;u.wet.value=wet?1:0;u.tCol.value=A.texture;if(on){u.cl.value=cl[0].texture;u.cs2.value.set(cl[0].width,cl[0].height)}else{u.cl.value=NONE;u.cs2.value.set(1,1);S.shMap.value=LIT}pass(compose,B);
   U.sunCl.value=on&&!wet?cl[0].texture:NONE;U.sunAt.value.z=on&&!wet?1:0;copy.uniforms.a.value=B.texture;R.autoClear=false;pass(copy,A);
   cam.layers.mask=CLEAR;const am=sc.autoUpdate;sc.autoUpdate=false;R.render(sc,cam);sc.autoUpdate=am;R.autoClear=auto;
   let from=A.texture,fw=W,fh=H;down.uniforms.bloom.value=bloom()?5:0;for(const g of glow){down.uniforms.a.value=from;down.uniforms.px.value.set(.5/fw,.5/fh);pass(down,g);down.uniforms.bloom.value=0;from=g.texture;fw=g.width;fh=g.height}
   for(let i=glow.length-2;i>=0;i--){up.uniforms.a.value=from;up.uniforms.b.value=glow[i].texture;up.uniforms.px.value.set(1/glow[i+1].width,1/glow[i+1].height);pass(up,glowUp[i]);from=glowUp[i].texture}
   film.uniforms.a.value=A.texture;film.uniforms.b.value=from;film.uniforms.glow.value=glow.length?(bloom()&&ao.length?(air?.2:.17):ao.length?(air?.12:.07):.09):0;pass(film,null);R.toneMapping=tone;
   cam.layers.mask=mask;sky.visible=skyV;clouds.visible=cloudsV;sc.fog.density=dens
  }}
}
