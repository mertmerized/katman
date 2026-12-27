#version 300 es
precision highp float;
in vec3 tint;
in float mist;
in float angle;
in float size;
uniform int palette;
out vec4 color;
void main(){
 vec2 p=gl_PointCoord*2.-1.;
 float d=max(abs(p.y),dot(abs(p),vec2(.866,.5)));
 if(d>1.)discard;
 float side=dot(p,vec2(cos(angle),sin(angle)));
 vec3 c=tint*(1.03-.25*side-.2*abs(p.y)+.18*smoothstep(.65,1.,d));
 c=mix(c,vec3(.024,.062,.15),.94*mist);
 color=vec4(c,1.);
}
