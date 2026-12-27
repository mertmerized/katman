#version 300 es
precision highp float;
layout(location=0) in vec4 cluster;
layout(location=1) in vec4 meta;
layout(location=2) in vec4 sub;
layout(location=3) in vec4 chip;
uniform mat3 cam;
uniform vec2 res,sight;
uniform float fov;
out vec3 tint;
out float mist;
out float angle;
out float size;
void main(){
 mat2 rot=cluster.w>0.?mat2(1.):mat2(.8660254,.5,-.5,.8660254);
 vec3 delta=vec3(rot*sub.xy,sub.z*meta.z)*abs(cluster.w);
 vec4 loc=vec4(cluster.xyz+delta*cam,abs(cluster.w)*sub.w);
 vec4 shape=vec4(mix(meta.xy,rot*chip.xy,.34),meta.z,mix(meta.w,chip.z,.48));
 float t=max(.000001,loc.z);
 vec2 view=vec2(res.y/res.x,1.);
 gl_Position=vec4(loc.xy*view*fov,((log2(t)+15.)/11.-1.)*t,t);
 gl_PointSize=max(1.5,loc.w/t*res.y*fov*1.02+.17);
 size=gl_PointSize;
 vec3 n=normalize(vec3(shape.xy*2.2,shape.z*.78));
 vec3 ray=normalize(cam*loc.xyz);
 if(dot(n,ray)>0.)n=-n;
 vec3 light=normalize(vec3(-.48,.78,.39));
 vec3 ref=reflect(ray,n);
 float lit=.5+.5*dot(n,light);
 float spec=pow(max(0.,dot(ref,light)),14.);
 float frost=1.-abs(dot(n,ray));
 float ao=.23+.77*shape.w;
 vec3 base=mix(vec3(.026,.116,.3),vec3(.6,.94,1.05),lit*lit);
 tint=base*(.14+1.09*ao)+vec3(.9,1.45,1.55)*spec+frost*vec3(.08,.22,.32);
 tint+=vec3(.09,.032,.19)*max(0.,-n.x);
 mist=smoothstep(.36,1.,t/sight.x);
 angle=atan(n.y,n.x);
}
