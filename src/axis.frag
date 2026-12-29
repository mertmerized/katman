#version 300 es
precision highp float;
in vec2 coord;
flat in vec4 params;
flat in float depthWeight;
out vec4 color;
void main(){
 float d=length(coord-vec2(clamp(coord.x,0.,params.x),0.))/params.y;
 float glow=(.74*exp(-1.7*d*d)+.24*exp(-.58*d))*(1.-smoothstep(6.,8.,d));
 vec2 light=vec2(1.-params.w,params.w)*glow*params.z;
 color=vec4(light,(light.x+light.y)*depthWeight,0.);
}
