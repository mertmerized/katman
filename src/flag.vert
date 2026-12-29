#version 300 es
precision highp float;
layout(location=0) in vec4 knot;
layout(location=1) in vec4 cell;
layout(location=2) in float ink;
uniform mat3 cam;
uniform vec2 res,jitter;
uniform float fov,count;
out vec4 light;
void main(){
 if(count==0.){
  vec3 q=(cell.xyz+cell.w*knot.xyz)*cam;
  float radius=res.y*.5*fov*cell.w/(160.*max(.00001,q.z));
  gl_Position=vec4(q.xy*fov*vec2(res.y/res.x,1.)+2.*jitter*q.z/res,0.,q.z);
  gl_PointSize=clamp(2.5*radius+1.,1.5,4.5);
  float energy=abs(knot.w)*min(.36,1.9*radius*radius/(gl_PointSize*gl_PointSize));
  energy*=mix(.82,1.65,step(0.,knot.w))*(1.-smoothstep(2.,8.,radius))*(1.-smoothstep(2.15,7.,length(q)));
  light=energy*vec4(step(knot.w,0.),step(0.,knot.w),1./(1.+.2*length(q)),.25);
  return;
 }
 float z=max(.00001,dot(cell.xyz,cam[2]));
 float size=res.y*.5*fov*cell.w/z;
 vec3 p=(cell.xyz+cell.w*knot.xyz*smoothstep(.42,1.8,size))*cam;
 gl_Position=vec4(p.xy*fov*vec2(res.y/res.x,1.)+2.*jitter*p.z/res,0.,p.z);
 float target=min(count,max(1.,size*size*1.35));
 float coverage=clamp(target-float(gl_VertexID),0.,1.);
 float pitch=size/sqrt(target);
 float diameter=clamp(2.7*pitch+.85,2.,8.);
 diameter*=mix(1.22,1.,smoothstep(2.,11.,size));
 gl_PointSize=diameter;
 float reveal=ink==0.?1.:smoothstep(5.,35.,size);
 float white=mix(step(0.,ink),step(0.,knot.w),reveal);
 float weight=mix(abs(ink),abs(knot.w),reveal);
 float flux=coverage*weight*min(.85,8.*pitch*pitch/(diameter*diameter));
 flux*=1.-smoothstep(2.15,7.,length(p));
 light=flux*vec4(1.-white,white,1./(1.+.2*length(p)),.25);
}
