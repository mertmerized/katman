#version 300 es
precision highp float;
uniform sampler2D tintMap;
uniform vec2 res;
uniform int palette;
out vec4 color;
/*palettes*/
void main(){
 vec2 p=gl_FragCoord.xy/res;
 vec3 c=textureLod(tintMap,p,0.).rgb;
 vec3 a=textureLod(tintMap,p,2.).rgb,b=textureLod(tintMap,p,3.8).rgb,d=textureLod(tintMap,p,5.6).rgb;
 c=c+.53*a*a+.45*b*b+.29*d*d;
 color=vec4(gradePalette(1.12*c/(.96+.26*c)),textureLod(tintMap,p,0.).a);
}
