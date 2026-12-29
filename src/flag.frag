#version 300 es
precision highp float;
in vec4 light;
out vec4 color;
void main(){
 vec2 p=gl_PointCoord*2.-1.;
 float d=max(0.,1.-dot(p,p));
 color=light*d*d;
}
