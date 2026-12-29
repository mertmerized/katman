#version 300 es
precision highp float;
uniform sampler2D tintMap;
uniform vec2 res;
uniform int palette;
out vec4 color;
/*palettes*/
void main(){
 vec4 t=texture(tintMap,gl_FragCoord.xy/res);
 vec3 c=vec3(1.,.018,.085)*(1.-exp(-4.8*t.r))+vec3(.18,.24,.15)*t.r*t.r;
 c+=vec3(.88,.95,1.)*(1.-exp(-3.5*t.g))+vec3(.2)*t.g*t.g;
 if(palette==1)c=vec3(c.r,.43*c.r+.32*c.g,.24*c.r+.54*c.b);
 if(palette==2)c=vec3(.59*c.r+.4*c.b,.43*c.g,.96*max(c.r,c.b));
 if(palette==3)c=vec3(dot(c,vec3(.43,.43,.14)));
 float depth=5.*max(0.,(t.r+t.g)/max(.003,t.b)-1.);
 color=vec4(gradePalette(c),mix(1.,airDepth(depth),smoothstep(.0,.16,t.r+t.g)));
}
