#version 300 es
precision highp float;
uniform sampler2D tintMap,airMap;
uniform vec2 res;
uniform vec4 amount;
uniform bool fastAir;
out vec4 color;
// Tent-filter several levels of the bright pass. The radii scale with the
// viewport, including when adaptive rendering changes the pixel budget.
vec3 spread(vec2 p,float lod){
 if(fastAir)return textureLod(airMap,p,lod+.5).rgb;
 vec2 d=vec2(exp2(lod))/res;
 return .25*(textureLod(airMap,p+d,lod).rgb+textureLod(airMap,p-d,lod).rgb+
  textureLod(airMap,p+vec2(d.x,-d.y),lod).rgb+textureLod(airMap,p+vec2(-d.x,d.y),lod).rgb);
}
void main(){
 vec2 uv=gl_FragCoord.xy/res;
 vec4 scene=texture(tintMap,uv);
 float lod=max(0.,log2(res.y/360.));
 vec3 nearGlow=spread(uv,lod),midGlow=spread(uv,lod+2.),farGlow=spread(uv,lod+4.);
 vec3 bloom=.43*nearGlow+.35*midGlow+.22*farGlow;
 float volume=textureLod(airMap,uv,1.+.45*lod).a;
 float depth=scene.a*8.;
 float fog=1.-exp(-.063*pow(max(0.,depth-1.05),2.));
 // Sample the actual palette, keeping monochrome views neutral.
 vec3 hue=(farGlow+.016)/(.016+max(farGlow.r,max(farGlow.g,farGlow.b)));
 vec3 air=mix(vec3(1.),hue,.78);
 // The open sky is already shaded by its map. Preserve its dark background.
 float sky=smoothstep(.93,1.,scene.a);
 vec3 c=mix(scene.rgb,.32*air,fog*.42*amount.z*(1.-.92*sky));
 float forward=dot(farGlow,vec3(.26,.60,.14));
 vec3 light=volume*(.12+.73*forward)*air*amount.x*(1.-.68*sky);
 c+=(light+.68*bloom*amount.y)*(1.-c);
 color=vec4(c,scene.a);
}
