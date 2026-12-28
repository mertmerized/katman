#version 300 es
precision highp float;
precision highp int;
uniform vec2 res,jitter;
uniform mat3 cam,axes;
uniform vec3 eye,bend,bounds;
uniform float fov,radius,weight,tone,depth;
uniform int remain,palette;
uniform bool moving;
out vec4 color;
vec3 caLast;
float caWeight;
float caSign;

// Transport offsets through the already resolved reflections and inversions.
// Radius and all returned distances are relative to the current flight scale.
float caField(vec3 p,float eps){
 vec3 x=p*radius;
 float l=dot(x,x);
 float d=max(1.e-20,1.+2.*dot(bend,x)+dot(bend,bend)*l);
 vec3 z=eye+axes*(x+l*bend)/d;
 float inv=d/radius;
 float clip=max(bounds.x+p.y,max(bounds.y+p.z,bounds.z-p.z));

 if(remain>0){
  int turns=0;
  float scale=weight;
  for(int i=0;i<remain;i++){
   z.xy=2.*clamp(z.xy,-.985,.985)-z.xy;
   float r=clamp(dot(z,z),1.e-20,1.);
   inv*=r;scale*=r;
   z/=r;z.xz=vec2(z.z,-z.x);
   // Inside the fold box and outside the unit ball only quarter turns remain.
   if(dot(z,z)>1.00001 && max(abs(z.x),max(abs(z.y),abs(z.z)))<=.985){
    turns=(remain-i-1)&3;
    break;
   }
  }
  // Apply residual quarter turns once after the fold loop.
  if((turns&2)!=0)z.xz=-z.xz;
  if((turns&1)!=0)z.xz=vec2(z.z,-z.x);
  caLast=z;caWeight=scale;
 }
 // Once |z.z| exceeds 1, height relative to .01125 grows exactly
 // like the derivative. Otherwise stop when tail error is subpixel.
 for(int i=0;i<106;i++){
  if(abs(z.z)>=1. || inv*.01125<eps*.12 || max(abs(abs(z.x)-1.1),abs(abs(z.y)-1.1))<=.21999)break;
  z.xy=2.*clamp(z.xy,-1.1,1.1)-z.xy;
  float r=clamp(dot(z,z),1.e-20,1.)/1.2;
  z/=r;inv*=r;z.z-=.00225;
 }
 float signedHeight=(z.z-.01125)*inv;
 caSign=signedHeight<0. && clip<abs(signedHeight)?-1.:1.;
 return max(abs(signedHeight),clip);
}
float caSide(vec3 p,float h){
 float g=caField(p,h);
 return g*caSign;
}
vec3 caNormal(vec3 p,float h){
 vec2 e=vec2(h,0.);
 return normalize(vec3(caSide(p+e.xyy,h*.04)-caSide(p-e.xyy,h*.04),
   caSide(p+e.yxy,h*.04)-caSide(p-e.yxy,h*.04),
   caSide(p+e.yyx,h*.04)-caSide(p-e.yyx,h*.04))+vec3(1.e-12));
}
/*palettes*/
void main(){
 vec2 uv=(2.*(gl_FragCoord.xy+jitter)-res)/res.y;
 vec3 rd=cam*normalize(vec3(uv,fov));
 float t=.12,h=.0001,steps=0.;
 vec3 p;
 bool hit=false;
 float footprint=(moving?1.18:.69)/(fov*res.y);
 float limit=exp2(clamp(depth+3.32,3.,10.));
 // A hit requires all three clip distances to be below footprint*t.
 // Each difference is linear along the ray. Reject only when one plane
 // excludes the full interval, including a rounding guard at both ends.
 vec3 slope=vec3(rd.y,rd.z,-rd.z)-footprint;
 vec3 lower=bounds+min(slope*t,slope*limit);
 bool excluded=any(greaterThan(lower,vec3(2.e-6*limit)));
 if(!excluded)for(int i=0;i<240;i++){
  p=rd*t;h=footprint*t;
  float g=caField(p,h);
  if(g<h){hit=true;break;}
  t+=g*.43;steps+=smoothstep(1.,3.,g/h);
  if(t>limit)break;
 }
 vec3 sky=mix(vec3(.022,.043,.071),vec3(.084,.157,.19),smoothstep(-.16,.3,rd.z));
 vec3 col=sky;
 if(hit){
  float region=tone;
  if(remain>0)region=.37*log(1.+caWeight*10.)+.085*sin(4.*caLast.x+2.*caLast.y)+.06*cos(6.*caLast.y)+.116;
  vec3 n=caNormal(p,h*2.);
  if(dot(n,rd)>0.)n=-n;
  p-=n*min(h,caField(p,h*.06));
  vec3 sun=normalize(vec3(-.8,-.24,.48));
  float light=clamp(.32+.68*dot(n,sun),0.,1.);
  float ao=0.;
  for(int i=1;i<=4;i++){
   float s=h*pow(2.7,float(i));
   ao+=.25*clamp(caField(p+s*n,h*.12)/s,0.,1.);
  }
  float r=clamp(region*.85,0.,.82);
  vec3 mat=mix(vec3(.74,.081,.017),vec3(1.,.77,.32),smoothstep(.105,.39,r));
  mat=mix(mat,vec3(.16,.56,.43),smoothstep(.42,.7,r));
  float shadow=1.,s=h*5.;
  for(int j=0;j<22;j++){
   if(moving&&j>5)break;
   float g=caField(p+n*h*2.+sun*s,h*.15);
   shadow=min(shadow,9.*g/s);
   s+=max(h*2.,g*.92);
   if(shadow<.02||s>2.)break;
  }
  // Colour fine detail with the Julia orbit. Weight consecutive folds
  // by their physical size so colour remains continuous at chart changes.
  if(depth>9. && remain==0){
   vec3 x=p*radius;
   float l=dot(x,x),d=max(1.e-20,1.+2.*dot(bend,x)+dot(bend,bend)*l);
   vec3 z=eye+axes*(x+l*bend)/d;
   float scale=d/radius,vein=0.,patina=0.,weightSum=.0001;
   for(int j=0;j<76;j++){
    vec2 a=abs(abs(z.xy)-1.1);
    float k=exp(-3.5*pow(abs(log2(scale)-1.35),2.));
    float ring=length(abs(abs(z.xy)-1.187)-.096);
    vein+=k*exp(-450.*abs(ring-.027));
    patina+=k*exp(-1740.*ring*ring);
    weightSum+=k;
    z.xy=2.*clamp(z.xy,-1.1,1.1)-z.xy;
    float q=clamp(dot(z,z),1.e-15,1.)/1.2;
    scale*=q;z/=q;z.z-=.00225;
    if(scale<.01)break;
   }
   float fade=smoothstep(9.,18.,depth);
   mat=mix(mat,vec3(.065,.53,.44),fade*smoothstep(.12,.62,patina/weightSum));
   mat=mix(mat,vec3(1.,.74,.31),fade*smoothstep(.055,.32,vein/weightSum));
  }
  vec3 ref=reflect(rd,n);
  float gloss=pow(max(0.,dot(ref,sun)),22.);
  float rim=pow(1.-clamp(dot(n,-rd),0.,1.),3.);
  float fill=max(0.,dot(n,vec3(.3,.73,.54)));
  col=mat*(.14+light*light*(.17+shadow*.88)+.21*fill)+vec3(.56,.49,.31)*gloss;
  col+=vec3(.09,.17,.22)*rim*fill;
  col*=(.28+.72*pow(ao,1.45))*exp(-.011*max(steps-18.,0.));
  float fog=1.-exp(-.038*pow(10.*t/limit,2.)-.019*pow(max(0.,log2(t)-1.5),2.));
  col=mix(col,sky,fog);
 }
 if(palette==1)col=col.rbg*vec3(1.25,.68,.49);
 if(palette==2)col=vec3(.72*col.g+.32*col.r,.32*col.r+.17*col.g,.86*col.r+.44*col.b);
 if(palette==3)col=vec3(dot(col,vec3(.31,.55,.14)));
 color=vec4(gradePalette(pow(clamp(col,0.,1.),vec3(.4545))),hit?airDepth(t):1.);
}
