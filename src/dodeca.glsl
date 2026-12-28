#version 300 es
precision highp float;
precision highp int;
uniform vec2 res,jitter;
uniform float fov,size,periodic,airScale;
uniform int palette,copies;
uniform mat3 cam;
uniform vec3 centers[24];
out vec4 color;
const float phi=1.61803398875;
const float rate=.27639320225;
const float R=1.73205080757;
float poly(vec3 p,float s){
 vec3 a=p*phi+p.yzx;
 return (max(a.x,max(a.y,a.z))-(1.+phi)*s)*.52573111212;
}
vec3 vertex(vec3 p){
 vec3 h=p*(phi-1.)+p.yzx*phi;
 float cube=p.x+p.y+p.z;
 float m=max(cube,max(h.x,max(h.y,h.z)));
 if(m==cube)return vec3(1.);
 if(m==h.x)return vec3(phi-1.,phi,0.);
 if(m==h.y)return vec3(0.,phi-1.,phi);
 return vec3(phi,0.,phi-1.);
}
float de(vec3 p,float lod){
 float s=size;
 vec3 q=abs(p);
 float d=poly(q,s);
 for(int i=0;i<12;i++){
  if(d>s*.48||s<=lod)break;
  vec3 v=vertex(q);
  q=abs(q-v*(s*(1.-rate)));
  float blend=smoothstep(lod,lod/rate,s);
  s*=rate;
  d=mix(d,poly(q,s),blend);
 }
 return d;
}
float world(vec3 v,float lod){
 if(periodic>0.){
  vec3 p=centers[0]+v/size;
  p-=periodic*floor(p/periodic+.5);
  return de(size*p,lod);
 }
 float d=1.e6;
 for(int i=0;i<24;i++){
  if(i>=copies)break;
  vec3 p=centers[i]*size+v;
  if(dot(p,p)<(d+R*size)*(d+R*size))d=min(d,de(p,lod));
 }
 return d;
}
vec3 normal(vec3 p,float h,float lod){
 vec2 d=vec2(h,0.);
 return normalize(vec3(world(p+d.xyy,lod)-world(p-d.xyy,lod),
 world(p+d.yxy,lod)-world(p-d.yxy,lod),
 world(p+d.yyx,lod)-world(p-d.yyx,lod))+1e-7);
}
float occ(vec3 p,vec3 n,float h,float lod){return clamp(world(p+n*h,lod)/h,0.,1.);}
float rand(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float star(vec2 uv){
 vec2 cell=floor(uv);
 vec2 f=fract(uv)-.16-.68*vec2(rand(cell+10.),rand(cell+1.));
 float r=dot(f,f);
 return smoothstep(.91,.999,rand(cell))*(exp(-450.*r)+.15*exp(-52.*r));
}
vec3 sky(vec3 ray){
 vec3 f=pow(abs(ray),vec3(5.));
 float stars=dot(f,vec3(star(ray.yz*80.),star(ray.xz*80.),star(ray.xy*80.)));
 float halo=pow(max(0.,dot(ray,normalize(vec3(-.05,-1.,-.5)))),8.);
 return vec3(.008,.011,.033)+halo*vec3(.19,.126,.39)+stars*.85;
}
/*palettes*/
void main(){
 vec2 uv=(2.*(gl_FragCoord.xy+jitter)-res)/res.y;
 vec3 rd=cam*normalize(vec3(uv,fov));
 float t=.15,e=.001,steps=0.,lod=.01;
 float farT=clamp(size*16.,16.,79.);
 float cone=1./(fov*clamp(res.y,500.,1040.));
 for(int i=0;i<95;i++){
  if(t>farT)break;
  e=t*cone;
  lod=e*10.5;
  float d=world(rd*t,lod);
  if(d<e)break;
  t+=d;steps++;
 }
 vec3 bg=sky(rd),c=bg;
 if(t<farT && steps<95.){
  vec3 p=rd*t;
  vec3 n=normal(p,e*1.2,lod);
  vec3 ref=reflect(rd,n);
  vec3 lamp=normalize(vec3(-.73,.47,-.52));
  float sun=.5+.5*dot(n,lamp);
  float ao=.4*occ(p,n,e*10.,lod)+.35*occ(p,n,e*39.,lod)+.25*occ(p,n,e*118.,lod);
  vec3 lightDir=normalize(lamp-rd*.65);
  float lit=.5*occ(p,lightDir,e*60.,lod)+.5*occ(p,lightDir,e*210.,lod);
  ao=pow(ao,1.65)*exp(-.031*max(0.,steps-8.))*(.38+1.23*lit);
  float rim=pow(1.-clamp(dot(n,-rd),0.,1.),2.);
  float spec=pow(max(0.,dot(ref,lamp)),24.);
  vec3 mat=mix(vec3(.32,.093,.68),vec3(.22,.92,1.5),sun*sun);
  c=mat*(.18+sun*.93)+vec3(.04,.33,.85)*rim;
  c+=vec3(1.5,1.65,2.)*spec;
  c+=vec3(1.38,.51,.25)*pow(max(0.,dot(ref,normalize(vec3(.93,.78,.54)))),10.);
  c*=ao;
  float fog=smoothstep(3.3,farT,t);
  c=mix(c,bg+vec3(.11,.082,.23)*(1.-fog),fog);
 }
 c=pow(c,vec3(.76));
 if(palette==1)c=c.bgr*vec3(1.2,.86,.95);
 if(palette==2)c=vec3(.82*c.b,.44*c.g,.93*c.b+.1*c.r);
 if(palette==3)c=vec3(dot(c,vec3(.31,.55,.14)));
 color=vec4(gradePalette(c),t<farT && steps<95.?airDepth(t*airScale):1.);
}
