#version 300 es
precision highp float;
precision highp int;
uniform vec2 res,jitter,vertex;
uniform float fov,radius;
uniform int palette;
uniform bool flip;
uniform vec3 origin,bend;
uniform mat3 cam,axis;
uniform vec4 geometry;
out vec4 color;
const float phi=1.61803398875;
vec3 nearest(vec3 y){
 vec3 a=abs(y);
 vec3 d=a+phi*a.yzx;
 vec3 v=d.x>=max(d.y,d.z)?vec3(vertex,0.):d.y>=d.z?vec3(0.,vertex):vec3(vertex.y,0.,vertex.x);
 return mix(v,-v,lessThan(y,vec3(0.)));
}
vec3 face(vec3 y){
 vec3 a=abs(y);
 vec3 d=phi*a+(phi-1.)*a.yzx;
 vec3 v=vec3(phi,phi-1.,0.);
 v=d.x>=max(d.y,d.z)?v:d.y>=d.z?v.zxy:v.yzx;
 if(dot(a,vec3(1.))>max(d.x,max(d.y,d.z)))v=vec3(1.);
 return mix(v,-v,lessThan(y,vec3(0.)))*geometry.z;
}
// Columns are the ray sample and the image of infinity. The latter
// gives the curvature of the empty ball in the camera's coordinates.
float world(vec3 v,float px){
 float R2=geometry.x,T2=geometry.y,K=1.-R2;
 vec3 x=v*radius;
 vec2 l=vec2(dot(x,x),1.);
 vec2 w=vec2(1.+2.*dot(x,bend),0.)+dot(bend,bend)*l;
 vec3 b=axis*bend;
 vec3 a=axis*x+b*l.x;
 vec2 u=dot(origin,origin)*w+2.*vec2(dot(origin,a),dot(origin,b))+l;
 vec3 y=origin*w.x+a,z=origin*w.y+b;
 if(flip){vec2 tmp=w;w=u;u=tmp;}
 bool small=false;
 for(int i=0;i<56;i++){
  vec3 c=nearest(y);
  vec2 e=(u+K*w-2.*vec2(dot(c,y),dot(c,z)))/R2;
  if(e.x>=0. && u.x>=T2*w.x)break;
  // Keep both reflections on one path. The inner mirror leaves y and z fixed.
  bool inner=u.x<T2*(e.x+w.x);
  vec2 r=inner?vec2(0.):e;
  y+=r.x*c;z+=r.y*c;
  vec2 tmp=u;
  u=inner?T2*w:u+K*e;w=inner?tmp/T2:w+e;
  small=max(w.x,u.x)<px*radius*.6;
  if(small)break;
  // Choose the stable denominator before doing a single division.
  float t=dot(y,y)/max(w.x,u.x);
  bool swap=w.x>u.x;
  u.x=swap?t:u.x;w.x=swap?w.x:t;
 }
 if(small)return 0.;
 vec3 q=face(y);
 vec2 exterior=(u-K*w)/sqrt(K);
 vec2 opening=(2.*vec2(dot(q,y),dot(q,z))-u-T2*w)/geometry.w;
 float de=exterior.x/(1.+sqrt(max(0.,1.+exterior.x*exterior.y)));
 float dh=opening.x/(1.+sqrt(max(0.,1.+opening.x*opening.y)));
 return max(de,dh)/radius;
}
vec3 normal(vec3 p,float h){
 vec2 a=vec2(h,0.);
 return normalize(vec3(world(p+a.xyy,h*.1)-world(p-a.xyy,h*.1),
                       world(p+a.yxy,h*.1)-world(p-a.yxy,h*.1),
                       world(p+a.yyx,h*.1)-world(p-a.yyx,h*.1))+vec3(1.e-10));
}
float occ(vec3 p,vec3 n,float h){return clamp(world(p+n*h,h*.1)/h,0.,1.);}
/*palettes*/
void main(){
 vec2 uv=(2.*(gl_FragCoord.xy+jitter)-res)/res.y;
 vec3 rd=cam*normalize(vec3(uv,fov));
 float t=.998,eps=.001,steps=0.;
 bool hit=false;
 for(int i=0;i<110;i++){
  eps=t*1.14/(fov*clamp(res.y,460.,1220.));
  float d=world(rd*t,eps);
  if(d<eps){hit=true;break;}
  t+=d*.985;
  if(t>600.)break;
  steps++;
 }
 vec3 sky=mix(vec3(.0016,.003,.009),vec3(.023,.039,.066),exp(-2.8*dot(uv,uv)));
 vec3 col=sky;
 if(hit){
  vec3 p=rd*t;
  vec3 n=normal(p,eps*1.8);
  vec3 light=cam*normalize(vec3(-.58,.73,-.36));
  float ao=.32*occ(p,n,eps*5.)+.36*occ(p,n,eps*18.)+.32*occ(p,n,eps*62.);
  ao=pow(ao,2.0)*exp(-.052*max(0.,steps-5.));
  vec3 refl=reflect(rd,n);
  float key=clamp(.38+.62*dot(n,light),0.,1.);
  float rim=pow(1.-clamp(dot(n,-rd),0.,1.),2.);
  float edge=max(0.,dot(n,cam*normalize(vec3(.83,.12,.56))));
  float shine=pow(max(0.,dot(refl,light)),19.);
  vec3 clay=mix(vec3(.25,.054,.035),vec3(1.,.756,.535),smoothstep(.0,.76,key));
  col=clay*(.15+1.02*key*key)+vec3(.024,.016,.025);
  col+=vec3(1.,.86,.62)*(.15*rim+.48*shine)+vec3(.19,.44,.81)*edge*edge;
  float shade=clamp(dot(n,cam*vec3(.24,-.88,.38)),0.,1.);
  col+=vec3(.68,.137,.045)*shade*shade;
  col*=ao;
  col=mix(col,sky,.86*smoothstep(1.6,8.,log2(t)));
  if(palette==1)col*=vec3(1.45,.55,.44);
  if(palette==2)col=vec3(.77*col.r,.62*col.g,.95*col.r+.35*col.b);
  if(palette==3)col=vec3(dot(col,vec3(.31,.55,.14)));
 }
 col=clamp((col*(2.51*col+.03))/(col*(2.43*col+.59)+.14),0.,1.);
 color=vec4(gradePalette(pow(col,vec3(.4545))),hit?airDepth(t):1.);
}
