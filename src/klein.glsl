#version 300 es
precision highp float;
precision highp int;
uniform vec2 res,jitter;
uniform float fov,radius;
uniform int palette;
uniform vec3 origin,bend;
uniform mat3 cam,axis;
out vec4 color;
uniform float K;
#define A (3.-K)
// Evaluate a conservative empty ball in the fundamental domain and
// carry its power distance back through every inversion.
float world(vec3 v,float px){
 vec3 r=v*radius;
 float u=dot(r,r);
 vec3 j=r+u*bend;
 float d=u>1.e-14?max(1.e-14,dot(j,j)/u):1.;
 vec3 p=origin+axis*j/d;
 float s=d/radius;
 // Shade the exit only once, outside the divergent inversion loop.
 bool outer=false;
 for(int i=0;i<56;i++){
  p-=2.*floor(p*.5+.5);
  float a=dot(p,p)/K;
  if(a>=1.){outer=true;break;}
  s*=a;
  if(s<px*.48)break;
  p/=a;
 }
 vec3 q=1.-abs(p);
 return outer?(A-dot(q,q))*s*(.5/sqrt(A)):.22*s;
}
vec3 normal(vec3 p,float h){
 vec2 d=vec2(h,0.);
 return normalize(vec3(world(p+d.xyy,h*.2)-world(p-d.xyy,h*.2),
 world(p+d.yxy,h*.2)-world(p-d.yxy,h*.2),
 world(p+d.yyx,h*.2)-world(p-d.yyx,h*.2))+vec3(1e-9));
}
float occ(vec3 p,vec3 n,float h){return clamp(world(p+n*h,h*.08)/h,0.,1.);}
/*palettes*/
void main(){
 vec2 uv=(2.*(gl_FragCoord.xy+jitter)-res)/res.y;
 vec3 rd=cam*normalize(vec3(uv,fov));
 float t=.985,eps=.001,steps=0.;
 for(int i=0;i<115;i++){
  eps=t*1.3/(fov*clamp(res.y,500.,1040.));
  if(t>8192.)break;
  float d=world(rd*t,eps);
  if(d<eps)break;
  t+=d*.99;steps++;
 }
 vec3 pos=t*rd;
 vec3 n=normal(pos,eps*1.8);
 vec3 b=normal(pos,eps*10.);
 vec3 L=normalize(vec3(-.43,.76,-.62));
 vec3 ref=reflect(rd,n);
 float ao=.37*occ(pos,n,eps*5.)+.34*occ(pos,n,eps*19.)+.29*occ(pos,n,eps*65.);
 ao=pow(ao,1.85)*exp(-.034*max(0.,steps-9.));
 float rim=pow(1.-clamp(dot(-rd,n),0.,1.),2.);
 float sun=clamp(.53+.47*dot(L,b),0.,1.);
 float spec=pow(max(0.,dot(ref,L)),15.);
 vec3 mat=mix(vec3(.003,.126,.061),vec3(1.13,.54,.134),smoothstep(.1,.88,b.y*.76-b.x*.47));
 vec3 c=ao*(mat*(.25+1.38*sun*sun)+vec3(.13,.41,.31)*rim+spec*vec3(2.1,1.87,1.28));
 float glint=pow(max(0.,dot(ref,normalize(vec3(.38,-.63,.65)))),14.);
 c+=vec3(.14,.92,.57)*glint*ao;
 float dep=log2(clamp(t,1.,8192.));
 float fog=1.-exp(-.024*dep*dep);
 float bloom=pow(max(abs(rd.x),max(abs(rd.y),abs(rd.z))),38.);
 vec3 mist=mix(vec3(.001,.013,.023),vec3(.008,.13,.115),.5+.5*rd.y);
 c=mix(c,mist*fog,pow(fog,1.7));
 c+=vec3(.006,.115,.088)*pow(fog,6.);
 c+=vec3(.035,.39,.28)*bloom*pow(fog,2.)+vec3(.41,1.1,.58)*pow(bloom,7.)*smoothstep(2.4,7.,dep);
 c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
 c=pow(c,vec3(.4545));
 if(palette==1)c=c.bgr*vec3(1.22,.84,.99);
 if(palette==2)c=vec3(.76*c.r+.47*c.b,.45*c.r+.39*c.g,.94*c.b+.25*c.r);
 if(palette==3)c=vec3(dot(c,vec3(.31,.55,.14)));
 color=vec4(gradePalette(c),airDepth(t));
}
