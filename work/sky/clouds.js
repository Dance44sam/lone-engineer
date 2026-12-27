// Clouds with real volume. Two blocks of 3D noise are made once on the graphics card, then every pixel looks through the cloud layer.
// Weather: four slow waves over the planet add up to clear, cloudy, rainy and stormy areas. The graphics card and the game work them out the same way.
const WAVES=[[13.1,4.2,-7,.0051,4],[-7.7,11.5,9.9,-.0067,1.1],[5.4,-14.1,10.6,.0083,2.6],[-12.5,-6.7,-13.8,.0044,5.2]];
const CLOUD_LOW=120,CLOUD_HIGH=320,CLOUD_LAYER='const float C0='+(68000+CLOUD_LOW)+'.,C1='+(68000+CLOUD_HIGH)+'.;';
const CLOUDS={
 // Blurs the shadow picture a little: the sun is not a point, so high clouds never cast sharp shadows.
 SOFTEN:`varying vec2 vUv;uniform sampler2D a;void main(){float v=0.,n=0.;for(int x=-2;x<3;x++)for(int y=-2;y<3;y++){float w=exp(-float(x*x+y*y)*.3);v+=w*texture2D(a,vUv+vec2(x,y)*1.5/1024.).r;n+=w;}gl_FragColor=vec4(vec3(v/n),1.);}`,LOW:CLOUD_LOW,HIGH:CLOUD_HIGH,
 // How stormy a place is, 0 to 1. x, y, z point from the Earth's centre, in directions that turn with the Earth.
 phases:t=>WAVES.map(w=>(w[3]*t+w[4])%6.283185307),
 storm(x,y,z,p){let v=0;WAVES.forEach((w,i)=>v+=Math.sin(w[0]*x+w[1]*y+w[2]*z+p[i]));const k=Math.max(0,Math.min(1,(v*.7071-.2)/1.7));return k*k*(3-2*k)},
 NOISE:`
varying vec2 vUv;uniform float N,COLS,ROWS;uniform float fine;
vec3 h33(vec3 p,float per){p=mod(p,per);uvec3 v=uvec3(ivec3(p))+uvec3(uint(per)*7u,11u,29u);v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return vec3(v)/4294967295.;}
float worley(vec3 p,float per){p*=per;vec3 i=floor(p),f=p-i;float d=1.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z),o=g+h33(i+g,per)-f;d=min(d,dot(o,o));}return 1.-sqrt(d);}
float gr(vec3 i,vec3 f,vec3 c,float per){return dot(h33(i+c,per)*2.-1.,f-c);}
float perlin(vec3 p,float per){p*=per;vec3 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(gr(i,f,vec3(0,0,0),per),gr(i,f,vec3(1,0,0),per),u.x),mix(gr(i,f,vec3(0,1,0),per),gr(i,f,vec3(1,1,0),per),u.x),u.y),mix(mix(gr(i,f,vec3(0,0,1),per),gr(i,f,vec3(1,0,1),per),u.x),mix(gr(i,f,vec3(0,1,1),per),gr(i,f,vec3(1,1,1),per),u.x),u.y),u.z);}
void main(){
 vec2 c=vUv*vec2(COLS,ROWS),k=floor(c);vec3 p=vec3(fract(c),(k.y*COLS+k.x+.5)/N);float v;
 if(fine>1.5)v=.5+perlin(p,4.)*.62+perlin(p+.37,8.)*.3;
 else if(fine>.5)v=worley(p,4.)*.6+worley(p,8.)*.27+worley(p,16.)*.13;
 else{float a=0.,s=.55,per=4.;for(int i=0;i<5;i++){a+=perlin(p,per)*s;per*=2.;s*=.5;}a=clamp(a*.95+.5,0.,1.);
  float w=worley(p,4.)*.62+worley(p,8.)*.26+worley(p,16.)*.12;v=clamp((a-(w-1.)*.72)/(1.72-.72*w)+w*.22-.16,0.,1.);v=mix(v,w,.35);}
 gl_FragColor=vec4(vec3(clamp(v,0.,1.)),1.);
}`,
 // Thickness of the cloud at a place. P is relative to the Earth's centre, in the directions of the scene.
 DENSITY:CLOUD_LAYER+`
uniform sampler3D n0,n1,n2;uniform mat3 aF;uniform float time,cover,wOn;uniform vec4 wp;
float stormAt(vec3 n,out float clear){vec4 a=vec4(`+WAVES.map(w=>'dot(n,vec3('+w.slice(0,3).map(k=>k.toFixed(2)).join()+'))').join()+`)+wp;float v=dot(sin(a),vec4(.7071));clear=smoothstep(.3,1.2,-v);return smoothstep(.2,1.9,v);}
// Rounds off the flat facets between the cells of a noise block.
float soft(sampler3D s,vec3 p,float N){p=p*N+.5;vec3 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return textureLod(s,(i+f-.5)/N,0.).r;}
// How many metres one pixel covers. Far away the noise is read from smaller, averaged copies, so clouds do not turn into speckles.
float spanM=0.;
float lodOf(float cell){return log2(max(1.,spanM/cell));}
float cloudAt(vec3 P,float r,int detail){
 float h=(r-C0)/(C1-C0);if(h<=0.||h>=1.)return 0.;
 vec3 p=aF*P,n=p/r;float w=time*.0006,clear_=0.,wet_=wOn>.5?stormAt(n,clear_):0.;p.xy=mat2(cos(w*.1),sin(w*.1),-sin(w*.1),cos(w*.1))*p.xy;n=p/r;
 float big=textureLod(n2,n*8.5+.31,lodOf(127.)).r,mid=textureLod(n2,n*45.1+vec3(.17,.6,.2),lodOf(24.)).r*.7+textureLod(n2,n*124.3+.45,lodOf(8.8)).r*.3;
 float c=clamp((big*.55+mid*.65-.6)*4.2+.38+cover+.6*smoothstep(0.,.42,wet_)-.16*clear_,0.,1.);if(c<.02)return 0.;
 float top=mix(.32,1.,smoothstep(.35,.95,c)),g=smoothstep(0.,.09,h)*(1.-smoothstep(top*.45,top,h));
 float b=detail>1?soft(n0,p/760.,128.):textureLod(n0,p/760.,lodOf(5.9)).r;
 float d=(b*g-(1.-c*.72))/(.72*c);if(d<=0.)return 0.;
 if(detail>0){float e=textureLod(n1,p/150.+vec3(0.,0.,time*.003),lodOf(2.3)).r;if(detail>1)e=e*.74+textureLod(n1,p.zxy/38.-vec3(0.,time*.006,0.),0.).r*.26;e=mix(1.-e,e,smoothstep(.1,.45,h));d-=(e*.5)*(1.-min(1.,d*1.15));d=max(0.,d);}
 return min(1.,d*1.7)*(.55+.6*h)*(1.+1.1*wet_);
}`,
 // The whole layer seen straight from above, laid out flat for the map.
 FLAT:`
varying vec2 vUv;
void main(){
 // One pixel is a couple of hundred metres wide, so it is the average of several places inside it.
 vec2 px=vec2(dFdx(vUv.x),dFdy(vUv.y));spanM=max(16.,px.y*3.14159265*C0*1.1);vec2 sum=vec2(0.);
 for(int k=0;k<9;k++){vec2 q=vUv+(vec2(float(k%3),float(k/3))-1.)*px/3.;float a=q.x*6.2831853,b=(1.-q.y)*3.14159265;vec3 n=vec3(-cos(a)*sin(b),cos(b),sin(a)*sin(b));float od=0.,up=0.;
  for(int i=0;i<10;i++){float r=C1-(C1-C0)*(float(i)+.5)/10.,d=cloudAt(n*r,r,1)*(C1-C0)/10.;up+=d*exp(-od*.03)*(r-C0)/(C1-C0);od+=d;}
  sum+=vec2(1.-exp(-od*.03),clamp(up*.03,0.,1.));}
 gl_FragColor=vec4(sum/9.,0.,1.);
}`,
 SHADOW:`
varying vec2 vUv;uniform vec3 sd,shC,shX,shY;uniform float shS;
void main(){
 vec3 o=shC+(vUv.x*2.-1.)*shS*shX+(vUv.y*2.-1.)*shS*shY;float a=hitFar(o,sd,C1),b=hitFar(o,sd,C0);
 if(a<0.){gl_FragColor=vec4(1.);return;}float g=hitFar(o,sd,RG-60.);if(b<0.)b=hitNear(o,sd,C1);
 float len=min(a-b,900.),ds=len/14.,od=0.;for(int i=0;i<14;i++){vec3 P=o+sd*(b+ds*(float(i)+.5));od+=cloudAt(P,length(P),0)*ds;}
 gl_FragColor=vec4(vec3(exp(-od*.028)),1.);
}`,
 // Looks up how much cloud shadow falls on a place.
 SHADED:`
uniform sampler2D shMap;uniform vec3 shC,shX,shY;uniform float shS;
float shade(vec3 P,float r){
 vec3 q=P-shC;vec2 u=vec2(dot(q,shX),dot(q,shY))/shS;float e=max(abs(u.x),abs(u.y));if(e>1.||r>C1)return 1.;
 return mix(textureLod(shMap,u*.5+.5,0.).r,1.,max(smoothstep(.8,1.,e),smoothstep(C0+25.,C1,r)));
}
// The same for the ground, read with a round brush, so the edges never show the small squares of the shadow picture.
float shadeSoft(vec3 P,float r){
 vec3 q=P-shC;vec2 u=vec2(dot(q,shX),dot(q,shY))/shS;float e=max(abs(u.x),abs(u.y));if(e>1.||r>C1)return 1.;
 vec2 t=(u*.5+.5)*1024.-.5,i=floor(t),f=t-i;vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w3=f*f*f/6.,w2=1.-w0-w1-w3,a=w0+w1,b=w2+w3,p=(i-.5+w1/a)/1024.,n=(i+1.5+w3/b)/1024.;
 float v=(textureLod(shMap,p,0.).r*a.x+textureLod(shMap,vec2(n.x,p.y),0.).r*b.x)*a.y+(textureLod(shMap,vec2(p.x,n.y),0.).r*a.x+textureLod(shMap,n,0.).r*b.x)*b.y;
 return mix(v,1.,max(smoothstep(.8,1.,e),smoothstep(C0+25.,C1,r)));
}`,
 MARCH:`
varying vec2 vUv;uniform sampler2D tDepth;uniform vec3 aC,sd,vX,vY,vZ;uniform float depthK,frame;uniform vec2 px;
float hg(float c,float g){return .0795775*(1.-g*g)/pow(1.+g*g-2.*g*c,1.5);}
void main(){
 vec3 dv=vZ+(vUv.x*2.-1.)*vX+(vUv.y*2.-1.)*vY;float vl=length(dv);vec3 rd=dv/vl;
 float w=exp2(textureLod(tDepth,vUv,0.).r*depthK)-1.,far=w>120000.?1e9:w*vl,r0=length(aC);
 float t0=0.,t1=-1.,inN=hitNear(aC,rd,C0),inF=hitFar(aC,rd,C0),ouN=hitNear(aC,rd,C1),ouF=hitFar(aC,rd,C1);
 if(r0<C0){t0=inF;t1=ouF;float g=hitNear(aC,rd,RG-30.);if(g>0.)t1=-1.;}
 else if(r0>C1){if(ouF>0.){t0=ouN;t1=inN>0.?inN:ouF;}}
 else t1=inN>0.?inN:ouF;
 t1=min(min(t1,far),t0+2600.);
 vec3 L=vec3(0.);float T=1.,dist=0.,wd=0.;
 if(t1>t0){
  float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+frame*.61803399),ds=max(4.,(t1-t0)/float(STEPS)),t=t0+ds*jit,cs=dot(rd,sd);
  vec3 ph=vec3(mix(hg(cs,.78),hg(cs,-.22),.35),mix(hg(cs,.5),hg(cs,-.12),.4),mix(hg(cs,.22),hg(cs,-.05),.4));
  for(int i=0;i<STEPS;i++){
   if(t>t1||T<.015)break;vec3 P=aC+rd*t;spanM=t*2.*length(vY)/px.y;float r=length(P),d=cloudAt(P,r,t<700.?2:t<4500.?1:0);
   if(d>.002){
    float s=d*.085,od=0.,ls=7.,lt=0.;for(int k=0;k<5;k++){vec3 Q=P+sd*(lt+ls*.5);od+=cloudAt(Q,length(Q),k<2?1:0)*ls;lt+=ls;ls*=1.95;}od*=.085;
    float mu=dot(P,sd)/r,h=(r-C0)/(C1-C0);vec3 E=SUN_E*sunThrough(r,mu);
    vec3 sun=E*(ph.x*exp(-od)+ph.y*.62*exp(-od*.38)+ph.z*.55*exp(-od*.13))*2.1;
    vec3 sky=SUN_E*(bounced(r,mu)*2.6+vec3(.028,.043,.07)*smoothstep(-.12,.25,mu))*(.42+.58*h)+vec3(.0012,.0018,.0035);
    // Rain clouds are dark underneath.
    if(wOn>.5){float no,wt=stormAt(aF*P/r,no);sun*=1.-.45*wt;sky*=1.-.68*wt*(1.-h*.75);}
    float a=1.-exp(-s*ds);L+=T*a*(sun+sky);dist+=t*T*a;wd+=T*a;T*=1.-a;
   }
   t+=d>.002?ds:ds*1.45;
  }
 }
 // The air in front of the cloud.
 if(wd>.001){float D=dist/wd,a0=r0>RT?max(0.,hitNear(aC,rd,RT)):0.,ds=max(0.,D-a0)/10.,cs=dot(rd,sd);vec3 A=vec3(0.),Tr=vec3(1.);
  for(int i=0;i<10;i++){vec3 P=aC+rd*(a0+ds*(float(i)+.5));float r=length(P),mu=dot(P,sd)/r;vec3 q=airAt(max(0.,r-RG)),e=extinct(q),st=exp(-e*ds),sR=bR*q.x,sM=vec3(bM)*q.y;
   A+=Tr*(1.-st)/max(e,vec3(1e-9))*SUN_E*((sR*phR(cs)+sM*phM(cs))*sunThrough(r,mu)*shade(P,r)+(sR+sM)*bounced(r,mu));Tr*=st;}
  L=L*Tr+A*(1.-T);}
 // Light, plus how far away the cloud is (in steps of 8 m) and how much shows through it, packed into one number.
 gl_FragColor=vec4(L,(wd>.001?clamp(floor(dist/wd/8.)+1.,1.,4000.):0.)+clamp(T,0.,1.)*.998);
}`,
 // Blends with the last pictures, following where this piece of sky was then. Old colours that do not fit what is
 // around the pixel now are pulled back to it, so fast flight leaves no streaks or ghosts.
 BLEND:CLOUD_LAYER+`
varying vec2 vUv;uniform sampler2D raw,hist;uniform vec3 aC,vX,vY,vZ,pC;uniform mat3 aF,pV;uniform vec2 pT;uniform float fresh;
void main(){
 ivec2 at=ivec2(gl_FragCoord.xy),top=textureSize(raw,0)-1;vec4 now=vec4(0.),a=vec4(0.),b=vec4(0.);float D=1e9;
 for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec4 q=texelFetch(raw,clamp(at+ivec2(x,y),ivec2(0),top),0);float n=floor(q.a);q.a=min(1.,(q.a-n)/.998);if(n>.5)D=min(D,n*8.-4.);if(x==0&&y==0)now=q;a+=q;b+=q*q;}
 a/=9.;vec4 dev=sqrt(max(vec4(0.),b/9.-a*a))*1.25+.002;
 vec3 rd=normalize(vZ+(vUv.x*2.-1.)*vX+(vUv.y*2.-1.)*vY);
 if(D>1e8)D=length(aC)<C0?hitFar(aC,rd,mix(C0,C1,.3)):1000.;
 vec3 v=pV*(aF*(aC+rd*D)-pC);vec2 u=v.xy/max(1e-4,v.z)/pT*.5+.5;
 float keep=v.z>0.&&all(greaterThan(u,vec2(0.)))&&all(lessThan(u,vec2(1.)))?fresh*.9:0.;
 gl_FragColor=mix(now,clamp(textureLod(hist,u,0.),a-dev,a+dev),keep);
}`};
