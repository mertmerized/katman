#version 300 es
precision highp float;
uniform sampler2D tintMap,airMap;
uniform vec2 res;
uniform vec4 amount;
uniform bool particles;
uniform int palette;
uniform highp int mode;
in float depth;
in float energy;
flat in float glow;
out vec4 color;
void main(){
 vec2 uv=gl_FragCoord.xy/res;
 if(mode==3){color=texelFetch(tintMap,ivec2(gl_FragCoord.xy),0);return;}
 vec2 p=2.*gl_PointCoord-1.;
 float r2=dot(p,p);
 float wall=exp2(8.*texture(tintMap,uv).a)-1.;
 float visible=smoothstep(0.,.16,wall-depth);
 vec4 light=textureLod(airMap,uv,3.);
 vec3 tint=vec3(.68+.65*light.a*amount.x)+light.rgb;
 if(particles){
  if(glow>0.){
   // Small white core, soft coloured penumbra. The same wall test clips both.
   vec3 aura=mix(vec3(.39,.77,1.),vec3(1.,.76,.39),smoothstep(1.25,1.75,glow));
   if(palette==3)aura=vec3(.8);
   float halo=.55*exp(-25.*r2)+.15*exp(-4.6*r2);
   vec3 c=vec3(1.25)*exp(-138.*r2)+aura*halo;
   color=vec4(c*energy*visible,0.);
  }else{
   color=vec4((.36+.28*tint)*exp(-6.*r2)*energy*visible,0.);
  }
  return;
 }
 float mote=exp(-10.*r2)+.19*exp(-3.*r2);
 color=vec4(tint*visible*energy*amount.w*mote,0.);
}
