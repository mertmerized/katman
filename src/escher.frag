#version 300 es
precision highp float;
in vec3 world,N,localPos;
flat in float mat;
out vec4 frag;
uniform bool printStyle;
// Filter the etched lines as their projected spacing falls below a pixel.
float hatch(float x){
 float w=fwidth(x);
 return (1.-smoothstep(.19,.52,w))*(.5+.5*cos(6.283185*x));
}
float printTone(vec3 n){
 vec3 a=abs(n);
 vec2 p=localPos.yz*a.x+localPos.zx*a.y+localPos.xy*a.z;
 float value=mat<.5?.88:mat<1.5?.44:mat<2.5?.13:.79;
 float light=dot(n,normalize(vec3(.55,.93,.34)));
 value+=light*.18;
 if(mat>3.5){
  // Arched masonry niches on the landing walls, aligned with local gravity.
  vec3 axis=mat<4.5?vec3(1,0,0):mat<5.5?vec3(0,1,0):vec3(0,0,1);
  vec3 center=6.*round(localPos/6.);
  vec3 q=localPos-center;
  float x=dot(q,cross(axis,n)),y=dot(q,axis)*dot(center,vec3(1./6.));
  vec2 arch=vec2(x,max(0.,y-.12));
  float r=length(arch);
  float course=y*6.;
  float joint=min(abs(fract(course)-.5),abs(fract(x*2.6+.5*floor(course))-.5));
  value=.62+.24*light-.2*(1.-smoothstep(.01,.046,joint));
  if(r<.51){
   float tile=y>.12?atan(arch.y,arch.x)*3.501:course;
   value=.84-.24*step(.9,fract(tile))+.09*light;
   if(r>.485 || r<.365)value=.13;
   if(r<.33)value=.055+.15*smoothstep(.24,.33,length(arch+vec2(.055,.045)));
  }
 }
 float lines=hatch(dot(p,vec2(12.,17.))+.045*sin(p.y*48.));
 float crossLines=hatch(dot(p,vec2(-17.,12.)));
 return clamp(value-.21*lines-.16*crossLines*(1.-smoothstep(.22,.6,value)),.025,.99);
}
void main(){
 vec3 v=-normalize(world),n=faceforward(normalize(N),-v,N);
 vec3 light=normalize(vec3(.44,.86,.34));
 float key=max(0.,dot(n,light)),rim=pow(1.-abs(dot(n,v)),3.);
 float vein=sin(dot(localPos,vec3(12.,9.,3.))+2.*sin(localPos.y*5.+localPos.z*8.));
 vec3 stone=mat<.5?vec3(.94,.84,.66):vec3(.16,.33,.42);
 vec3 c=stone*(vec3(.32,.43,.58)+key*vec3(.8,.67,.52)+.045*vein);
 if(mat>1.5 && mat<3.5)c=vec3(1.,.57,.16)*(.58+.42*key)+.26*rim;
 if(mat>2.5 && mat<3.5)c=vec3(1.,.96,.69);
 c+=vec3(.12,.28,.36)*rim;
 if(printStyle)c=vec3(printTone(n));
 frag=vec4(c,min(.996,log2(1.+length(world))*.125));
}
