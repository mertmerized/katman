#version 300 es
precision highp float;
uniform sampler2D tintMap;
uniform vec2 res;
uniform int palette;
out vec4 color;
/*palettes*/
void main(){
 vec2 uv=gl_FragCoord.xy/res;
 vec4 t=texture(tintMap,uv);
 vec2 glow=vec2(0.);
 for(int i=0;i<16;i++){
  float a=float(i)*2.4;
  glow+=texture(tintMap,uv+vec2(cos(a),sin(a))*(1.5+float(i)*.65)/res).rg;
 }
 glow*=.0625;
 vec2 q=(uv-.5)*vec2(res.x/res.y,1.);
 vec3 bg=vec3(.009,.007,.024)+vec3(.059,.007,.021)*exp(-4.*dot(q,q));
 float r=t.r+.34*glow.r;
 float w=t.g+.26*glow.g;
 vec3 c=bg+vec3(1.12,.014,.089)*(1.-exp(-3.8*r))+vec3(.07,.135,.063)*r*r;
 c+=vec3(.94,1.,1.12)*(1.-exp(-3.2*w));
 c=mix(c,vec3(1.,.975,.94),smoothstep(.59,1.38,w));
 if(palette==1)c=vec3(c.r,.43*c.r+.32*c.g,.24*c.r+.54*c.b);
 if(palette==2)c=vec3(.59*c.r+.4*c.b,.43*c.g,.96*max(c.r,c.b));
 if(palette==3)c=vec3(dot(c,vec3(.43,.43,.14)));
 color=vec4(gradePalette(c),mix(1.,airDepth(max(0.,5.*((t.r+t.g)/max(t.b,.003)-1.))),smoothstep(.0,.16,t.r+t.g)));
}
