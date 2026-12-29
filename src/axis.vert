#version 300 es
layout(location=0) in vec4 ends;
layout(location=1) in vec4 ink;
uniform vec2 res,jitter;
out vec2 coord;
flat out vec4 params;
flat out float depthWeight;
void main(){
 vec2 v=ends.zw-ends.xy;
 float l=length(v),r=clamp(.032*ink.z,.85,6.);
 vec2 t=l>.001?v/l:vec2(1,0);
 float pad=8.*r;
 coord=vec2((gl_VertexID&1)==0?-pad:l+pad,gl_VertexID<2?-pad:pad);
 vec2 p=ends.xy+t*coord.x+vec2(-t.y,t.x)*coord.y;
 gl_Position=vec4(2.*(p+jitter)/res,0,1);
 depthWeight=1./(1.+max(0.,ink.w)*.2);
 params=vec4(l,r,ink.y*min(1.,ink.z*.28),ink.x);
}
