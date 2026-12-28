#version 300 es
precision highp float;
uniform sampler2D tintMap;
uniform vec2 res,halfRes;
uniform vec3 lightDir;
uniform vec4 amount;
uniform bool fastAir;
uniform float fov;
out vec4 color;
vec3 bright(vec3 c){
 float l=dot(c,vec3(.26,.60,.14));
 return c*smoothstep(.50,.92,l);
}
// Screen-space visibility of a sample of air. Test the segment from that
// sample toward the light against the closest visible surfaces.
float visibility(vec3 p,vec2 projection,float stride){
 float transmittance=1.;
 for(int i=0;i<(fastAir?2:3);i++){
  p+=lightDir*stride;
  vec2 uv=.5+projection*p.xy/p.z;
  vec4 hit=textureLod(tintMap,uv,0.);
  float wall=exp2(8.*hit.a)-1.;
  float inside=1.-smoothstep(.44,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
  float shadow=smoothstep(.02,.22,(length(p)-wall)/max(wall,.1));
  transmittance*=1.-.94*inside*shadow;
  stride*=1.65;
 }
 return transmittance;
}
void main(){
 vec2 uv=gl_FragCoord.xy/halfRes;
 vec2 d=.5/res;
 vec4 a=texture(tintMap,uv-d),b=texture(tintMap,uv+d);
 vec4 c=texture(tintMap,uv+vec2(d.x,-d.y)),e=texture(tintMap,uv+vec2(-d.x,d.y));
 vec3 highlights=.25*(bright(a.rgb)+bright(b.rgb)+bright(c.rgb)+bright(e.rgb));
 float scatter=0.;
 if(amount.x>0.){
  vec2 projection=.5*fov*vec2(res.y/res.x,1.);
  vec3 ray=normalize(vec3((uv-.5)/projection,1.));
  float endZ=min(14.,exp2(2.*(a.a+b.a+c.a+e.a))-1.);
  // Integrate single scattering to the first surface with exponential extinction.
  int samples=fastAir?3:7;
  float stepZ=endZ/float(samples);
  float absorption=exp(-.135*stepZ),throughput=1.;
  // Stagger the integration points to soften discrete shadow boundaries.
  float phase=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  for(int i=0;i<samples;i++){
   float z=(.12+.76*phase+float(i))*stepZ;
   scatter+=throughput*(1.-absorption)*visibility(ray*z,projection,.28+.29*z);
   throughput*=absorption;
  }
  float alignment=max(0.,dot(ray,normalize(lightDir)));
  scatter*=.42+.58*pow(alignment,9.);
 }
 color=vec4(highlights,scatter);
}
