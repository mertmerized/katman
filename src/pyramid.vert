#version 300 es
precision highp float;
layout(location=0) in vec4 pt;
layout(location=1) in vec4 attr;
layout(location=2) in vec4 node;
layout(location=3) in vec4 light;
uniform vec2 res,sight,jitter;
uniform mat3 cam;
uniform float fov;
out vec3 bary;
out vec3 hue;
out float depth;
out float gold;
flat out float cut;
flat out float inner;
const vec3 N[4]=vec3[4](vec3(0.,-1.,0.),vec3(.81649658,.33333333,-.47140452),vec3(-.81649658,.33333333,-.47140452),vec3(0.,.33333333,.94280904));
void main(){
 vec3 pos=node.xyz+pt.xyz*node.w;
 vec3 view=pos*cam;
 depth=view.z;
 int f=int(pt.w);
 vec3 n=N[f];
 float t=dot(node.xyz,cam[2]);
 float size=node.w*res.y*fov/(t*sight.y*(1.+min(3.,max(0.,t-3.)*.24)));
 cut=smoothstep(.5,1.,size);
 inner=attr.y;
 gl_Position=vec4(view.xy*fov*vec2(res.y/res.x,1.)+2.*jitter/res*view.z,view.z-.025,view.z);
 if(dot(pos,n)>0.|| (inner==1. && cut>=.999))gl_Position=vec4(0.,0.,3.,1.);
 bary=vec3(attr.zw,1.-attr.z-attr.w);
 float ao=mix(light[f]*.79+.21,0.,attr.x);
 ao=inner==2.?0.:mix(ao,ao*.79+.21,cut);
 vec3 mat[4]=vec3[4](vec3(.23,.09,.22),vec3(.12,.048,.19),vec3(1.,.49,.18),vec3(1.14,.663,.294));
 float face=clamp(.12+ao*1.1,0.,1.);
 hue=mat[f]*face*face;
 hue+=vec3(.36,.16,.082)*pow(ao,5.);
 gold=ao;
}
