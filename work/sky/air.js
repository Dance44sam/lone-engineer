// Physically based air for the standalone version: light scattered by gas (blue), by haze (white) and taken away by ozone.
// All lengths are metres from the centre of the Earth of the game, which is 6 km in radius. Its air is thinner in the same proportion.
const AIR={
 COMMON:`
precision highp float;precision highp sampler3D;
const float RG=68000.,RT=68700.,PI=3.14159265;
const vec3 bR=vec3(.00036,.00084,.00206);const float bM=.00013,bMx=.000145;const vec3 bO=vec3(.00010,.00026,.000012);
const vec3 SUN_E=vec3(8.8,8.5,8.1);
uniform sampler2D tLut,mLut;
vec3 airAt(float h){return vec3(exp(-h/135.),exp(-h/60.),max(0.,1.-abs(h-280.)/170.));}
vec3 extinct(vec3 d){return bR*d.x+vec3(bMx)*d.y+bO*d.z;}
float hitFar(vec3 p,vec3 d,float R){float b=dot(p,d),r=length(p),q=b*b-(r-R)*(r+R);return q<0.?-1.:-b+sqrt(q);}
float hitNear(vec3 p,vec3 d,float R){float b=dot(p,d),r=length(p),q=b*b-(r-R)*(r+R);return q<0.?-1.:-b-sqrt(q);}
vec2 tUv(float r,float mu){
 float H=sqrt((RT-RG)*(RT+RG)),rho=sqrt(max(0.,(r-RG)*(r+RG))),q=r*r*mu*mu+(RT-r)*(RT+r),d=max(0.,-r*mu+sqrt(max(0.,q))),a=RT-r,b=rho+H;
 return vec2((d-a)/(b-a),rho/H);
}
vec3 sunThrough(float r,float mu){
 r=clamp(r,RG+.5,RT-.5);float edge=-sqrt(max(0.,1.-RG*RG/(r*r)));
 return textureLod(tLut,clamp(tUv(r,max(mu,edge+.0005)),.002,.998),0.).rgb*smoothstep(edge-.035,edge+.02,mu);
}
vec3 bounced(float r,float mu){return textureLod(mLut,vec2(clamp(mu*.5+.5,.016,.984),clamp((r-RG)/(RT-RG),.016,.984)),0.).rgb;}
float phR(float c){return .0596831*(1.+c*c);}
float phM(float c){const float g=.8;return .1193662*(1.-g*g)*(1.+c*c)/((2.+g*g)*pow(max(1e-4,1.+g*g-2.*g*c),1.5));}
`,
 // How much sunlight gets through the air, for every height and angle.
 TRANSMIT:`varying vec2 vUv;void main(){
 float H=sqrt(RT*RT-RG*RG),rho=H*vUv.y,r=sqrt(rho*rho+RG*RG),a=RT-r,b=rho+H,d=a+vUv.x*(b-a),mu=d<=0.?1.:clamp((H*H-rho*rho-d*d)/(2.*r*d),-1.,1.);
 vec3 od=vec3(0.);float ds=d/80.;for(int i=0;i<80;i++){float t=(float(i)+.5)*ds,q=sqrt(r*r+t*t+2.*r*mu*t);od+=extinct(airAt(max(0.,q-RG)))*ds;}
 
 // The planet is small, so low sunlight crosses less air than on the real Earth. This gives evenings their colour back.
 od*=1.+.35*pow(1.-clamp(mu,0.,1.),8.);gl_FragColor=vec4(exp(-od),1.);}`,
 // Light that has bounced around in the air more than once.
 BOUNCE:`varying vec2 vUv;void main(){
 float mu=vUv.x*2.-1.,r=RG+1.+vUv.y*(RT-RG-2.);vec3 p=vec3(0.,r,0.),s=vec3(sqrt(1.-mu*mu),mu,0.),L2=vec3(0.),F=vec3(0.);
 for(int k=0;k<64;k++){
  float y=1.-2.*(float(k)+.5)/64.,a=float(k)*2.399963,q=sqrt(1.-y*y);vec3 d=vec3(q*cos(a),y,q*sin(a)),Tr=vec3(1.);
  float g=hitNear(p,d,RG),t=g>0.?g:hitFar(p,d,RT),ds=t/20.;
  for(int i=0;i<20;i++){vec3 x=p+d*(float(i)+.5)*ds;float R=length(x);vec3 A=airAt(max(0.,R-RG)),e=extinct(A),sc=bR*A.x+vec3(bM)*A.y,st=exp(-e*ds),w=(1.-st)/max(e,vec3(1e-9));
   L2+=Tr*w*sc*sunThrough(R,dot(x,s)/R)*.0795775;F+=Tr*w*sc;Tr*=st;}
  if(g>0.){vec3 x=p+d*g;float c=dot(normalize(x),s);L2+=Tr*sunThrough(RG+.5,c)*max(c,0.)*.25/PI;}
 }
 gl_FragColor=vec4(L2/64./(1.-F/64.),1.);}`
};
