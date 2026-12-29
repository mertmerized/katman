#version 300 es
precision highp float;
in vec3 world,N,localPos;
flat in float mat;
out vec4 frag;
void main(){
 vec3 n=normalize(N),v=-normalize(world);
 if(dot(n,v)<0.)n=-n;
 float rim=pow(1.-clamp(dot(v,n),0.,1.),2.);
 vec3 light=normalize(vec3(-.45,.8,.68));
 float diff=max(0.,dot(n,light));
 float spec=pow(max(0.,dot(reflect(-light,n),v)),23.);
 vec3 c;
 {
  float pulse=pow(.5+.5*cos(47.*length(localPos)),10.);
  c=mix(vec3(.055,.19,.36),vec3(.13,.93,1.),.24+.61*diff)+rim*vec3(.39,.53,.67);
  c+=vec3(.18,.2,.35)*pulse;
  if(mat>2.5)c=mix(vec3(1.,.37,.09),vec3(1.,.96,.65),.42*diff+rim*.66)+.23*spec;
  if(mat>3.5)c=vec3(1.,.79,.42);
  c+=spec*.53;
 }
 float d=length(world);
 frag=vec4(c,min(.996,log2(1.+d)*.125));
}
