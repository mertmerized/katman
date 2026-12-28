#version 300 es
precision highp float;
in vec3 bary;
in vec3 hue;
in float depth;
in float gold;
flat in float cut;
flat in float inner;
uniform int palette;
uniform vec2 sight;
uniform vec2 res;
uniform float fov,airScale;
out vec4 color;
void main(){
 float e=min(bary.x,min(bary.y,bary.z));
 if(inner==1.&&e>(1.-cut)*.334)discard;
 float line=1.-smoothstep(0.,.080,e);
 vec3 c=hue+vec3(.98,.57,.23)*line*(.34+gold);
 c+=vec3(.048,.017,.065);
 float fog=1.-exp(-.36*max(0.,depth-2.45));
 c=mix(c,vec3(.104,.055,.124),fog);
 if(depth>sight.x*.78 && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<smoothstep(.78,1.,depth/sight.x))discard;
 if(palette==1)c=c.bgr*vec3(.86,1.,1.12);
 if(palette==2)c=vec3(.76*c.r,.66*c.g,c.r*.8+c.b*.42);
 if(palette==3)c=vec3(dot(c,vec3(.31,.55,.14)));
 float rayLength=length(vec3((2.*gl_FragCoord.xy-res)/(res.y*fov),1.));
 color=vec4(c,min(1.,log2(1.+max(depth,0.)*airScale*rayLength)*.125));
}
