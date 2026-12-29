// A coloured similarity IFS. Each fern sample or outline knot stands for
// a full copy, F_i(p) = knot_i + p / B. The star's centre is fixed at 0.
const flagIFS=(()=>{
 const B=160,pi=Math.PI,offset=17/120,knots=[],filaments=[];
 let seed=7831,eye,stack,start,gpu,locked;
 const central=[0,0,0,1.5];
 // A whole copy fits inside radius 2.1/B. Leave a navigable gap
 // between neighbours, including the two hysteresis thresholds.
 function separate(){
  const gap=5.8/B,buckets=new Map(),kept=[];
  const key=(x,y,z)=>x+256*y+65536*z;
  function accept(k){
   const x=Math.floor(k[0]/gap),y=Math.floor(k[1]/gap),z=Math.floor(k[2]/gap);
   for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++)for(let l=z-1;l<=z+1;l++){
    const list=buckets.get(key(i,j,l));
    if(list)for(const a of list){
     if((a[0]-k[0])**2+(a[1]-k[1])**2+(a[2]-k[2])**2<gap*gap)return;
    }
   }
   const id=key(x,y,z);
   if(!buckets.has(id))buckets.set(id,[]);
   buckets.get(id).push(k);kept.push(k);
  }
  // Draw emblem contours first. Shuffle again for unbiased distant samples.
  knots.slice().sort((a,b)=>b[3]-a[3]).forEach(accept);
  const portals=new Set(kept);
  for(const k of knots)if(!portals.has(k))filaments.push(k);
  knots.length=0;knots.push(...kept);
 }
 function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
 }
 function build(){
  const field=(x,y,z,w)=>{
   if(Math.abs(x)<=1.5 && Math.abs(y)<=1 && Math.hypot(x-offset,y)>.108)
    knots.push([x-offset,y,z*Math.min(1,(1-Math.abs(y))*6)-.305+.095*Math.sin(4*x+1.8*y)+.04*Math.sin(9*y-x),-w]);
  };
  // Barnsley's four affine maps supply the translation vectors of each
  // frond. The z displacement lifts the two sides of its central rib.
  function fern(cx,cy,angle,size,mirror,count){
   let x=0,y=0;
   for(let i=-24;i<count;i++){
    const u=random();
    if(u<.01)[x,y]=[0,.16*y];
    else if(u<.86)[x,y]=[.85*x+.04*y,-.04*x+.85*y+1.6];
    else if(u<.93)[x,y]=[.2*x-.26*y,.23*x+.22*y+1.6];
    else [x,y]=[-.15*x+.28*y,.26*x+.24*y+.44];
    if(i<0)continue;
    const a=x*size*.1*mirror,b=y*size*.1;
    field(cx+a*Math.cos(angle)+b*Math.sin(angle),cy-a*Math.sin(angle)+b*Math.cos(angle),
      .09*Math.sin(3*b)+.24*Math.abs(a)*Math.min(1,(1.5-Math.abs(cx+a*Math.cos(angle)+b*Math.sin(angle)))*5),.61+.34*random());
   }
  }
  for(let j=0;j<3;j++)for(let i=-1;i<8;i++){
   const side=j===1?-1:1;
   fern(-1.55+i*.435+(j%2)*.22,-1+j*.69+.055*Math.cos(i*4),side*(.31+.24*Math.sin(i*5+j)),
    1.02+.19*Math.sin(7*i+2*j),i%2?-1:1,1130);
  }
  // Thin selvedges close the composition without a backing surface.
  for(const sign of [-1,1])for(let j=0;j<2;j++){
   for(let i=0;i<490;i++)field(i*3/490-1.5,sign*(1-j*.018),0,1.2);
   for(let i=0;i<325;i++)field(sign*(1.5-j*.018),i*2/325-1,0,1.2);
  }
  const white=(x,y,z,w)=>knots.push([x,y,z,w]);
  // Interpolate corresponding points between the two intersecting arcs.
  const tip=(.25+.125**2-.16)/.25;
  for(let l=0;l<13;l++){
   const f=l/12;
   for(let i=0;i<292;i++){
    const t=(i+random()*.45)/292*2-1;
    const a=Math.acos(-tip/.5)*t,b=Math.acos((.125-tip)/.4)*t;
    const x=-.5*(1-f)*Math.cos(a)+f*(.125-.4*Math.cos(b));
    const y=.5*(1-f)*Math.sin(a)+.4*f*Math.sin(b);
    white(x-.5-offset,y,-.108+.062*Math.sin(f*pi)+.024*Math.cos(9*t+f*5),l===0||l===12?.93:.49);
   }
  }
  const vertex=i=>mul([-Math.cos(i*pi/5),Math.sin(i*pi/5)],i%2?.095491503:.25);
  for(let i=0;i<10;i++)for(let l=0;l<6;l++){
   const a=vertex(i),b=vertex(i+1),s=1-l*.1;
   for(let j=0;j<Math.ceil(36*s);j++){
    const t=(j+random()*.3)/Math.ceil(36*s);
    white(s*(a[0]*(1-t)+b[0]*t),s*(a[1]*(1-t)+b[1]*t),-.031-.07*s+.009*Math.sin((i+t)*pi),l===0?.72:.29);
   }
  }
  // Keep a clear line of sight to the next complete flag.
  knots.push(central);
  for(let i=knots.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1));[knots[i],knots[j]]=[knots[j],knots[i]];
  }
  separate();
  for(let i=knots.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1));[knots[i],knots[j]]=[knots[j],knots[i]];
  }
 }
 function init(){
  if(!knots.length)build();
  eye=[0,0,Math.max(1.92,2.77*innerHeight/innerWidth)];
  front=[0,0,-1];up=[0,1,0];right=[1,0,0];
  stack=[];locked=null;level=0;locate();start=clearance;
 }
 function locate(){
  while(level && len(eye)>2.85){
   locked=null;
   eye=add(stack.pop().slice(0,3),eye,1/B);level--;
  }
  for(;;){
   let nearest=Infinity,anchor;
   for(const k of knots){
    const dx=eye[0]-k[0],dy=eye[1]-k[1],dz=eye[2]-k[2];
    const d=dx*dx+dy*dy+dz*dz;
    if(d<nearest){nearest=d;anchor=k}
   }
   clearance=Math.sqrt(nearest);
   if(clearance>2.15/B)break;
   locked=locked===anchor?central:null;
   eye=mul(add(eye,anchor,-1),B);
   stack.push(anchor);level++;
  }
 }
 // Prefer the visible star nearest the sight line. Ignore copies that
 // have faded into the background, especially those behind another layer.
 function aim(dir){
  let best=-Infinity,anchor,cosine;
  for(const k of knots){
   const x=k[0]-eye[0],y=k[1]-eye[1],z=k[2]-eye[2];
   const d=Math.sqrt(x*x+y*y+z*z);
   if(d>5*clearance)continue;
   const c=(x*dir[0]+y*dir[1]+z*dir[2])/d;
   const score=c-.00036*(d/clearance-1);
   if(score>best){best=score;anchor=k;cosine=c}
  }
  return {anchor,cosine,dir:unit(add(anchor.slice(0,3),eye,-1))};
 }
 function unlock(){locked=null}
 function guide(){
  const button=$('flagGuide'),a=aim(front);
  button.hidden=!!turning || (a.cosine>.992 && clearance<12);
  if(!button.hidden){
   const angle=Math.atan2(dot(a.dir,right),dot(a.dir,up));
   button.querySelector('svg').style.transform='rotate('+angle+'rad)';
  }
 }
 function travel(dir,delta,assist=false){
  if(!assist)locked=null;
  if(assist){
   if(locked && dot(unit(add(locked.slice(0,3),eye,-1)),dir)<.992)locked=null;
   if(!locked){
    const hit=aim(dir);
    if(hit.cosine<.992){setAuto(false);coast=null;return}
    locked=hit.anchor;
   }
  }
  while(delta>1e-9){
   const step=Math.min(delta,.12);
   const heading=locked?unit(add(locked.slice(0,3),eye,-1)):dir;
   eye=add(eye,heading,step*clearance);delta-=step;locate();
  }
 }
 function setup(){
  const points=iceProgram(`/*flagVertex*/`,`/*flagInk*/`,['count']);
  const resolve=iceProgram(`#version 300 es
  void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`,`/*flagLight*/`);
  const vao=gl.createVertexArray(),instances=gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([...knots,...filaments].flat()),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,instances);
  for(let i=1;i<=2;i++){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===1?4:1,gl.FLOAT,false,20,(i-1)*16);
   gl.vertexAttribDivisor(i,1);
  }
  gl.bindVertexArray(null);
  return {vao,instances,points,resolve,tex:gl.createTexture(),fb:gl.createFramebuffer()};
 }
 // Evaluate only the visible branches. Each batch uses a deterministic
 // prefix of the shuffled attractor as a footprint for subpixel descendants.
 function collect(w,h){
  const bins=new Map(),px=h*fov*.5,aspect=w/h;
  function visit(x,y,z,s,ink){
   const d=x*front[0]+y*front[1]+z*front[2],r=2.1*s;
   if(d+r<=0 || d-r>7 ||
     Math.abs(x*right[0]+y*right[1]+z*right[2])*fov>(d+r)*aspect+r*fov ||
     Math.abs(x*up[0]+y*up[1]+z*up[2])*fov>d+r+r*fov)return;
   const size=px*s/Math.max(.0001,d);
   if((size>135 || d<2*s) && s>.0001){
    // Preserve the distant frond texture. These are single glints,
    // never recursive targets. Fade them before the copies resolve.
    if(d+2*s>px*s/(B*8)){
     if(!bins.has(0))bins.set(0,[]);
     bins.get(0).push(x,y,z,s,0);
    }
    for(const k of knots)visit(x+s*k[0],y+s*k[1],z+s*k[2],s/B,k[0]===0 && k[1]===0?0:k[3]);
    return;
   }
   const count=Math.min(knots.length,2**Math.max(0,Math.ceil(Math.log2(Math.max(1,size*size*1.35)))));
   if(!bins.has(count))bins.set(count,[]);
   bins.get(count).push(x,y,z,s,ink);
  }
  let p=eye,s=1/clearance;
  for(let i=level;i>0 && i>level-2;i--){
   p=add(stack[i-1].slice(0,3),p,1/B);s*=B;
  }
  visit(-p[0]*s,-p[1]*s,-p[2]*s,s,0);
  return bins;
 }
 function render(w,h,pass=0){
  if(!gpu)gpu=setup();
  const {points,resolve,fb,tex,vao,instances}=gpu;
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  if(gpu.w!==w||gpu.h!==h){
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
   gpu.w=w;gpu.h=h;
  }
  gl.clearBufferfv(gl.COLOR,0,[0,0,0,0]);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  gl.useProgram(points.p);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,instances);
  const u=points.u;
  gl.uniformMatrix3fv(u.cam,false,[...right,...up,...front]);
  gl.uniform2f(u.res,w,h);gl.uniform1f(u.fov,fov);gl.uniform2fv(u.jitter,sampleOffsets[pass]);
  for(const [n,data] of collect(w,h)){
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);
   gl.uniform1f(u.count,n);gl.drawArraysInstanced(gl.POINTS,n?0:knots.length,n||filaments.length,data.length/5);
  }
  gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,sceneTarget);
  gl.useProgram(resolve.p);gl.uniform1i(resolve.u.tintMap,0);
  gl.uniform2f(resolve.u.res,w,h);sendPalette(resolve.u);
  if(pass){gl.blendColor(0,0,0,1/(pass+1));gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA)}
  else gl.disable(gl.BLEND);
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.disable(gl.BLEND);gl.bindTexture(gl.TEXTURE_2D,null);gl.useProgram(program);
 }
 return {init,render,travel,aim,guide,unlock,base:B,initial:()=>start};
})();
