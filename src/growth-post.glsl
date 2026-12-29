#version 300 es
precision highp float;
uniform sampler2D tintMap;
uniform int palette,neural;
uniform vec2 res;
out vec4 color;
/*palettes*/
void main(){
 vec2 uv=gl_FragCoord.xy/res,p=(gl_FragCoord.xy-res*.5)/res.y;
 vec4 t=texture(tintMap,uv);
 float mist=exp(-2.*dot(p,p));
 vec3 bg=neural==1?vec3(.006,.012,.054)+vec3(.04,.117,.158)*mist:
 vec3(.023,.006,.023)+vec3(.19,.015,.047)*mist;
 if(neural==2)bg=vec3(.018,.025,.075)+vec3(.115,.21,.26)*mist;
 vec3 c=mix(t.rgb,bg,smoothstep(neural==1?.19:.39,.999,t.a));
 if(neural==3){
  float edge=0.;
  for(int i=0;i<4;i++){
   vec2 dir=i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1);
   vec4 tap=texture(tintMap,clamp(uv+dir/res,vec2(0.),vec2(1.)));
   edge=max(edge,smoothstep(.004,.026,tap.a-t.a));
  }
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
  float paper=.965-.115*dot(p,p);
  float ink=mix(t.r*(1.-.85*edge),paper,smoothstep(.60,1.,t.a));
  c=vec3(.99,.97,.91)*(ink+grain*.084)+vec3(.012,.011,.009);
 }else if(neural>0){
  vec3 glow=vec3(0.);
  for(int i=0;i<12;i++){
   float a=float(i)*2.4;
   vec3 tap=texture(tintMap,clamp(uv+vec2(cos(a),sin(a))*(1.+float(i)*.63)/res,vec2(0.),vec2(1.))).rgb;
   glow+=tap*max(0.,max(tap.r,tap.g)-.45);
  }
  c+=glow*.081;
 }
 if(palette==1)c=vec3(c.b+.61*c.r,.6*c.g,.39*c.r+.15*c.b);
 if(palette==2)c=vec3(.65*c.r+.48*c.b,.47*c.g,.95*max(c.r,c.b));
 if(palette==3)c=vec3(dot(c,vec3(.31,.55,.14)));
 color=vec4(gradePalette(c),t.a);
}
