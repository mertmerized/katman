#version 300 es
precision highp float;
uniform mat3 cam;
uniform vec2 res,jitter;
uniform float fov;
uniform int palette;
out vec4 color;
const vec3 top=vec3(0,1.,0);
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float star(vec2 uv){
 vec2 p=floor(uv);
 vec2 f=fract(uv)-.15-.7*vec2(hash(p+9.7),hash(p+33.4));
 float l=dot(f,f);
 return smoothstep(.91,.996,hash(p))*(.88*exp(-425.*l)+.16*exp(-70.*l));
}
float noise(vec2 p){
 vec2 i=floor(p),v=fract(p);
 v=v*v*(3.-2.*v);
 return mix(mix(hash(i),hash(i+vec2(1,0)),v.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),v.x),v.y);
}
float haze(vec2 p){
 float a=.48,v=0.;
 for(int i=0;i<6;i++){
  v+=noise(p)*a;
  p=mat2(1.67,1.36,-1.36,1.67)*p+9.16;
  a*=.52;
 }
 return v;
}
void main(){
 vec3 ray=cam*normalize(vec3((2.*(gl_FragCoord.xy-jitter)-res)/res.y,fov));
 vec3 f=pow(abs(ray),vec3(6.));
 vec3 stars=vec3(star(ray.yz*83.),star(ray.xz*83.),star(ray.xy*83.));
 vec3 dust=vec3(star(ray.yz*175.),star(ray.xz*175.),star(ray.xy*175.));
 float band=exp(-5.1*abs(ray.y+.18));
 float glow=pow(max(0.,dot(ray,normalize(vec3(-.43,-.18,-.9)))),9.);
 vec2 uv=vec2(ray.x*.8-ray.z*.68,ray.y+ray.z*.12);
 float n=haze(uv*vec2(3.,5.8));
 float w=haze(uv*vec2(5.,10.)+n*1.83);
 float gas=exp(-abs(uv.y+.23+.22*uv.x+n*.3-.18)*5.1);
 vec3 c=vec3(.022,.021,.069)+band*vec3(.086,.022,.045);
 c+=vec3(.34,.113,.061)*glow*band*(.35+1.05*w);
 c+=mix(vec3(.20,.057,.46),vec3(.45,.131,.15),glow)*gas*pow(w,2.55);
 c+=vec3(.26,.127,.41)*pow(1.-n,3.)*(gas+.25);
 c+=dot(stars+.43*dust,f+.025)*vec3(1.,.8,.72);
 if(palette==1)c=c.bgr;
 if(palette==2)c=vec3(.72*c.r,.66*c.g,c.r*.8+c.b*.42);
 if(palette==3)c=vec3(dot(c,vec3(.31,.55,.14)));
 color=vec4(c,1.);
}
