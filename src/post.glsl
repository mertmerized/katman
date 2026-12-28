#version 300 es
precision highp float;
uniform sampler2D tintMap;
uniform highp sampler2D depthMap;
uniform vec2 res,sight;
uniform float fov,airScale;
uniform int palette;
out vec4 color;
/*palettes*/
void main(){
 vec2 p=gl_FragCoord.xy/res;
 float z=texture(depthMap,p).r;
 vec3 base=texture(tintMap,p).rgb;
 vec3 c=base;
 if(z<1.){
  float occ=0.,edge=0.,sh=0.;
  vec2 dir=vec2(.98,.18);
  float r=2.4;
  for(int i=0;i<24;i++){
   float diff=(z-texture(depthMap,p+dir*r/res).r)*res.y/r*9.;
   occ+=smoothstep(.03,.95,diff);
   edge+=smoothstep(.04,1.1,-diff);
   sh+=smoothstep(.1,1.5,diff)*max(0.,dot(dir,vec2(-.65,.76)));
   dir=mat2(-.7374,.6755,-.6755,-.7374)*dir;
   r*=1.187;
  }
  float ambient=exp(-occ*.133-sh*.235);
  c=base*(.13+ambient*1.28);
  c+=vec3(.021,.152,.215)*pow(edge/12.,2.)*ambient;
  c+=vec3(.015,.037,.076);
  float t=exp2(z*22.-15.);
  float haze=max(smoothstep(3.,8.8,t),.79*(1.-exp(-.11*pow(max(t*sight.y-2.25,0.),1.35)))+.21*smoothstep(9.,67.,t*sight.y));
  c=mix(c,vec3(.019,.066,.144),haze*.97);
 }
 vec3 shine=vec3(0.);
 for(int i=0;i<14;i++){
  float a=float(i)*2.4;
  vec3 g=texture(tintMap,p+vec2(cos(a),sin(a))*(2.+float(i)*1.42)/res).rgb;
  shine+=g*g*g;
 }
 c+=vec3(.046,.028,.014)*shine;
 if(palette==1)c=c.bgr*vec3(1.14,.89,.84);
 if(palette==2)c=vec3(.78*c.z,.65*c.y,c.z*1.18);
 if(palette==3)c=vec3(dot(c,vec3(.31,.55,.14)));
 float rayLength=length(vec3((2.*gl_FragCoord.xy-res)/(res.y*fov),1.));
 color=vec4(gradePalette(c),z<1.?airDepth(exp2(z*22.-15.)*rayLength*airScale):1.);
}
