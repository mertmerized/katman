#version 300 es
precision highp float;
precision highp int;
out vec4 color;
uniform vec2 res,radii,jitter;
uniform float fov,detail;
uniform int palette;
uniform vec3 nearOffset,farOffset;
uniform mat3 cam;
uniform float nearScale,nearPeriod,farScale,farPeriod;
uniform int nearCount,farCount,extended;
uniform vec4 nearPlanes[32],farPlanes[32];

// Union of voids. The largest empty ball is a conservative ray step.
float scene(vec3 p,float lod){
 bool distant=extended==1 && dot(p,p)>10000.;
 float scale=distant?farScale:nearScale,period=distant?farPeriod:nearPeriod;
 vec3 offset=distant?farOffset:nearOffset;
 int count=distant?farCount:nearCount;
 float d=-1e7;
 for(int i=0;i<16;i++){
  if(i>=count)break;
  vec4 a=distant?farPlanes[i*2]:nearPlanes[i*2], b=distant?farPlanes[i*2+1]:nearPlanes[i*2+1];
  d=max(d,a.w+dot(p,a.xyz)-b.x*dot(p*p,b.yzw));
 }
 vec3 q=(offset+p*scale)/period;
 float s=period/scale;
 for(int j=0;j<15;j++){
  q=fract(q+.5)-.5;
  vec3 sq=q*q;
  float l=dot(q,q);
  float t=min(sq.x+sq.y,min(sq.y+sq.z,sq.x+sq.z));
  float c=max(radii.x-sqrt(l),radii.y-sqrt(t));
  d=max(d,s*c-max(0.,3.*lod-s*radii.x)*.5);
  s*=.3333333333;
  if(s*radii.x<=max(d,lod)) break;
  q*=3.;
 }
 return d;
}
vec3 normal(vec3 p,float h){
 vec2 e=vec2(h,0.);
 return normalize(vec3(scene(p+e.xyy,h*.4)-scene(p-e.xyy,h*.4),
 scene(p+e.yxy,h*.4)-scene(p-e.yxy,h*.4),
 scene(p+e.yyx,h*.4)-scene(p-e.yyx,h*.4))+1e-8);
}
float occ(vec3 p,vec3 n,float h){return clamp(scene(p+n*h,h*.08)/h,0.,1.);}
/*palettes*/
void main(){
 vec2 uv=(2.*(gl_FragCoord.xy+jitter)-res)/res.y;
 vec3 rd=cam*normalize(vec3(uv,fov));
 float t=0.,eps=0.,stepCount=0.;
 for(int i=0;i<112;i++){
  eps=max(.0003,t*1.52/(fov*detail));
  if(t>24000.)break;
  float d=scene(rd*t,eps*2.5);
  if(d<eps)break;
  t+=d;
  stepCount++;
 }
 vec3 p=rd*t;
 vec3 n=normal(p,eps*2.2);
 vec3 broad=normal(p,eps*9.);
 vec3 light=normalize(vec3(-.42,.75,-.65));
 vec3 refl=reflect(rd,n);
 float sun=max(0.,dot(.42*n+.58*broad,light));
 float ao=.32*occ(p,n,eps*8.)+.33*occ(p,n,eps*24.)+.35*occ(p,n,eps*100.);
 ao=pow(ao,2.4)*exp(-.032*max(0.,stepCount-9.));
 float rim=pow(1.-clamp(dot(-rd,n),0.,1.),3.);
 float spec=pow(max(0.,dot(refl,light)),18.);
 float patina=smoothstep(-.22,.58,dot(broad,normalize(vec3(-.53,-.74,.34))));
 vec3 c=mix(vec3(.016,.127,.188),vec3(.82,.29,.054),patina)*(.13+.13*n.y+sun*1.7);
 c+=vec3(.18,.53,.62)*rim*.32;
 c+=vec3(1.04,1.2,1.15)*spec;
 c+=vec3(1.,.45,.12)*pow(max(0.,dot(refl,normalize(vec3(.3,-.89,.45)))),9.);
 c*=ao;
 float depth=log2(clamp(t,1.,24000.));
 float fade=1.-exp(-.029*depth*depth);
 float center=pow(max(abs(rd.z),max(abs(rd.x),abs(rd.y))),18.);
 vec3 mist=mix(vec3(.004,.032,.062),vec3(.018,.152,.29),.5+.5*rd.y);
 c=mix(c,mist*fade,pow(fade,1.75));
 c+=vec3(.14,.87,1.)*center*pow(fade,3.)*.72+vec3(.085,.64,.72)*pow(center,12.)*smoothstep(2.,6.2,depth);
 c+=vec3(.045,.112,.21)*pow(fade,8.);
 c*=1.22;
 c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
 c=pow(c,vec3(.4545));
 if(palette==1)c=c.bgr*vec3(1.22,.84,.99);
 if(palette==2)c=vec3(.76*c.r+.47*c.b,.45*c.r+.39*c.g,.94*c.b+.25*c.r);
 if(palette==3)c=vec3(dot(c,vec3(.31,.55,.14)));
 color=vec4(gradePalette(c),airDepth(t));
}
