#version 300 es
precision highp float;
uniform mat3 cam;
uniform vec2 res;
uniform float fov;
uniform int palette;
out vec4 color;
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float star(vec2 uv){
 vec2 p=floor(uv);
 float id=hash(p);
 vec2 f=fract(uv)-.15-.7*vec2(hash(p+9.7),hash(p+33.4));
 float l=dot(f,f);
 return smoothstep(.91,.996,id)*(.75*exp(-425.*l)+.16*exp(-70.*l));
}
void main(){
 vec3 ray=cam*normalize(vec3((2.*gl_FragCoord.xy-res)/res.y,fov));
 vec3 f=pow(abs(ray),vec3(6.));
 vec3 stars=vec3(star(ray.yz*75.),star(ray.xz*75.),star(ray.xy*75.));
 float s=dot(stars,f);
 float a=pow(max(0.,dot(ray,normalize(vec3(-.6,.31,-1.)))),6.);
 float aurora=pow(abs(ray.z),10.);
 float halo=pow(max(0.,dot(ray,normalize(vec3(.3,.52,-1.)))),8.);
 vec3 c=vec3(.012,.027,.075)+vec3(.026,.068,.19)*a+vec3(.08,.03,.12)*halo+vec3(.016,.158,.214)*aurora+s*vec3(.84,1.,1.);
 color=vec4(c,1.);
}
