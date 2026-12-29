#version 300 es
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in float material;
layout(location=3) in vec4 cell;
uniform mat3 cam;
uniform float fov;
uniform vec2 res,jitter;
out vec3 world,N,localPos;
flat out float mat;
void main(){
 world=cell.xyz+point*cell.w;
 vec3 p=world*cam;
 gl_Position=vec4(p.xy*fov*vec2(res.y/res.x,1.)+2.*jitter*p.z/res,p.z-.006,p.z);
 N=normal;mat=material;localPos=point;
}
