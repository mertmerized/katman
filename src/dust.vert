#version 300 es
precision highp float;
uniform mat3 cam;
uniform vec2 res;
uniform vec3 offset;
uniform float fov;
uniform bool particles;
uniform int mode;
uniform float seconds;
out float depth;
out float energy;
flat out float glow;
uint hash(uint n){
 n^=n>>16;n*=0x7feb352du;n^=n>>15;n*=0x846ca68bu;
 return n^(n>>16);
}
void main(){
 // Idle draws address only the luminous subset, with identical seeds.
 int vertex=mode>=2?5200+5*gl_VertexID:gl_VertexID;
 uint id=uint(vertex)*4u;
 vec3 seed=vec3(hash(id),hash(id+1u),hash(id+2u))/4294967296.;
 float power=float(hash(id+3u))/4294967296.;
 // All cell widths divide the travel wrap distance. The nearest layer
 // fits in a narrow passage and fades out before wrapping at its boundary.
 bool closeGrain=vertex<1250;
 float cell=particles?2.5:(closeGrain?10./3.:10.);
 vec3 p=mod(cell*seed-offset,cell)-.5*cell;
 vec3 v=p*cam;
 depth=length(p);
 float fade=smoothstep(.22,.74,depth)*(1.-smoothstep(.36*cell,.5*cell,depth));
 float size=(.8+power*power*2.7)*res.y/720.*sqrt(2.7/max(.35,depth));
 if(closeGrain)size*=.56;
 gl_PointSize=clamp(size*2.5,2.,24.);
 energy=fade*min(1.,size*size)*(.22+.78*power);
 glow=0.;
 if(particles){
  bool luminous=vertex%5==0;
  // The static cache includes ordinary grains. Idle passes only touch lights.
  if((mode==1 && luminous)||(mode>=2 && !luminous)){
   gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;
  }
  float scale=clamp(res.y/720.,.62,2.5)*sqrt(.83/max(.22,depth));
  float width=(.74+.54*power)*scale;
  gl_PointSize=luminous?clamp(33.*width,13.,68.):clamp(5.*width,2.,14.);
  float envelope=smoothstep(.16,.46,depth)*(1.-smoothstep(.86,1.23,depth));
  energy=envelope*(.58+.42*power);
  glow=luminous?1.+float(hash(id+91273u))/4294967296.:0.;
  if(luminous && seconds>=0.){
   float wave=.5+.5*sin(seconds*(1.05+power*1.25)+seed.x*6.2831853);
   energy*=.21+1.12*wave*wave*(3.-2.*wave);
  }
 }
 gl_Position=vec4(v.xy*fov*vec2(res.y/res.x,1.),0.,v.z);
}
