// Neuron templates and local coordinate frames.
const growth=(()=>{
 const tau=Math.PI*2,zero=[0,0,0],baseSize=3;
 const node=(kind,c,s=1)=>({kind,c,s});
 const children=[[],[],[],[],[],[]];
 for(let k=3;k<=5;k++){
  for(let i=0;i<9;i++){
   const a=i*2.39996+(k-3)*1.9,z=.88-i*.22,r=Math.sqrt(1-z*z);
   const c=mul([r*Math.cos(a),r*Math.sin(a),z],.86+.1*Math.sin(i*7+k));
   children[k].push(node(3+(k+i)%3,c));
  }
 }
 let eye,frames,start,axis,focus,onAxis;
 function expand(n,ch){return node(ch.kind,add(n.c,ch.c,n.s),n.s/baseSize)}
 function init(){
  frames=[{nodes:[node(3,zero)]}];level=0;
  const target=mul(children[3][0].c,1.5);
  eye=add(target,unit([.345,-.065,1]),Math.max(2.44,2.41*innerHeight/innerWidth)-target[2]);
  front=unit(add(target,eye,-1));right=unit(cross(front,[0,1,0]));up=cross(right,front);
  focus=target;axis=front.slice();onAxis=true;
  measure();start=clearance;
 }
 function measure(){
  // Search one parent back near boundaries so neighbouring branches are reachable.
  if(level){
   const f=frames.pop();level--;
   eye=add(f.anchor,eye,1/baseSize);
  }
  while(level && len(eye)>frames[level].nodes[0].s*1.75){
   const f=frames.pop();level--;eye=add(f.anchor,eye,1/baseSize);
  }
  for(;;){
   let near=Infinity,next;
   for(const n of frames[level].nodes){
    const d=len(add(eye,n.c,-1));
    near=Math.min(near,Math.max(n.s*.14,d-n.s*.38));
    if(d>n.s*2)continue;
    for(const ch of children[n.kind]){
     const q=expand(n,ch),gap=len(add(eye,q.c,-1));
     near=Math.min(near,Math.max(q.s*.14,gap-q.s*.46));
     if(gap<q.s*1.43 && (!next||gap<next.gap))next={q,gap};
    }
   }
   if(!next){
    // The foremost dendrite has a fixed point.
    if(frames[level].nodes[0].kind===3)near=Math.min(near,len(add(eye,focus,-1)));
    clearance=Math.max(1e-7,near);return;
   }
   const {q}=next;
   eye=mul(add(eye,q.c,-1),baseSize);
   frames.push({anchor:q.c,nodes:[node(q.kind,zero,q.s*baseSize)]});level++;
  }
 }
 function travel(dir,delta){
  while(delta>1e-9){
   const step=Math.min(.085,delta);
   eye=add(eye,dir,step*clearance);delta-=step;
   // Remove round-off perpendicular to the exact initial ray. A sideways
   // input permanently releases it until reset. No camera steering is applied.
   if(onAxis){
    onAxis=len(cross(axis,dir))<1e-13;
    if(onAxis)eye=add(focus,axis,dot(add(eye,focus,-1),axis));
   }
   measure();
  }
 }
 // Templates contain triangles, per-vertex normals and a material index.
 function mesh(kind,lod){
  const data=[];
  function v(p,n,m){data.push(...p,...n,m)}
  {
   const sides=lod===2?10:lod?5:3;
   function tube(a,b,r,s,m){
    const axis=unit(add(b,a,-1)),u=unit(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),w=cross(axis,u);
    const radial=i=>add(mul(u,Math.cos(i*tau/sides)),w,Math.sin(i*tau/sides));
    for(let i=0;i<sides;i++){
     const x=radial(i),y=radial(i+1);
     for(const [p,t,n] of [[a,r,x],[a,r,y],[b,s,y],[b,s,y],[b,s,x],[a,r,x]])v(add(p,n,t),n,m);
    }
   }
   function bead(c,r,m,N){
    function point(i,j){
     const a=i*tau/N,b=(j/N-.5)*Math.PI,n=[Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)];
     v(add(c,n,r),n,m);
    }
    for(let i=0;i<N;i++)for(let j=0;j<N;j++){
     point(i,j);point(i+1,j);point(i+1,j+1);point(i,j);point(i+1,j+1);point(i,j+1);
    }
   }
   bead(zero,.112,3,lod===2?22:lod?8:4);
   children[kind].forEach(({c},i)=>{
    const phase=i*3.71+kind,side=unit(cross(c,[.31,1,.6])),other=unit(cross(side,c));
    const at=t=>add(add(mul(c,t),side,.071*Math.sin(t*10+phase)*Math.sin(Math.PI*t)),other,.06*Math.sin(7*t)*Math.sin(Math.PI*t));
    const steps=lod===2?24:lod?7:2;
    const radius=t=>.009+.059*Math.exp(-t*10)+.007*(1-t);
    for(let j=0;j<steps;j++){
     const t=j/steps,u=(j+1)/steps;
     tube(at(t),at(u),radius(t)*1.07,radius(u)*1.07,2);
    }
    if(lod)for(let j=0;j<(lod===2?6:2);j++){
     const t=.19+j*.118,sign=j%2?1:-1;
     const a=at(t),b=add(add(at(t+.085),side,sign*.084),other,.055*Math.sin(phase+j));
     const end=add(add(b,c,.1),other,.09*Math.cos(j+phase));
     tube(a,b,.009,.004,2);tube(b,end,.004,.002,2);
     bead(end,.009,4,4);
     if(lod===2){
      const fork=add(add(b,side,.051*sign),other,-.064);
      tube(b,fork,.003,.001,2);bead(fork,.005,4,4);
      bead(a,radius(t)*1.32,4,6);
     }
    }
   });
  }
  return new Float32Array(data);
 }
 function batches(height,width){
  let k=level,pos=eye,scale=1;
  while(k && scale<240){
   pos=add(frames[k].anchor,pos,1/baseSize);scale*=baseSize;k--;
  }
  const groups=new Map(),pixel=height*fov*.5;
  function visit(n){
   const rel=mul(add(n.c,pos,-1),scale/clearance),s=n.s*scale/clearance;
   const z=dot(front,rel),r=s*1.52;
   if(z+r<=0 || z-r>350 || Math.abs(dot(rel,right))*fov>(z+r)*width/height+r*fov ||
     Math.abs(dot(rel,up))*fov>z+r+r*fov)return;
   const px=pixel*s/Math.max(.002,len(rel)-s*.84);
   const split=px>19 && s>.003;
   if(split)for(const ch of children[n.kind])visit(expand(n,ch));
   const lod=px>103?2:px>19?1:0;
   const id=n.kind*3+lod;
   if(!groups.has(id))groups.set(id,[]);
   groups.get(id).push(...rel,s);
  }
  frames[k].nodes.forEach(visit);return groups;
 }
 const render=createStairOrNeuronRenderer(mesh,batches,`/*growthFrag*/`,1);
 return {init,travel,render,initial:()=>start};
})();

function createStairOrNeuronRenderer(mesh,batches,fragment,mode){
 let gpu;
 function setup(){
  const object=iceProgram(`/*growthVertex*/`,fragment,['printStyle']);
  const post=iceProgram(`#version 300 es
   void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`,`/*growthPost*/`,['neural']);
  return {object,post,templates:new Map(),fb:gl.createFramebuffer(),depth:gl.createRenderbuffer(),tex:gl.createTexture()};
 }
 function template(id){
  if(gpu.templates.has(id))return gpu.templates.get(id);
  const data=mesh(Math.floor(id/3),id%3),vao=gl.createVertexArray(),instances=gl.createBuffer();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  for(let i=0;i<3;i++){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===2?1:3,gl.FLOAT,false,28,i*12);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,instances);gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3,4,gl.FLOAT,false,16,0);gl.vertexAttribDivisor(3,1);
  const t={vao,instances,count:data.length/7};gpu.templates.set(id,t);return t;
 }
 function render(w,h,pass=0){
  if(!gpu)gpu=setup();
  const {object,post,fb,depth,tex}=gpu;
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  gl.viewport(0,0,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.activeTexture(gl.TEXTURE0);
  if(gpu.w!==w||gpu.h!==h){
   gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
   gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
   gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
   gpu.w=w;gpu.h=h;
  }
  gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);
  gl.clearBufferfv(gl.COLOR,0,[0,0,0,1]);gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.useProgram(object.p);
  const u=object.u,style=typeof mode==='function'?mode():mode;
  if(u.printStyle)gl.uniform1i(u.printStyle,style===3?1:0);
  gl.uniformMatrix3fv(u.cam,false,[...right,...up,...front]);gl.uniform1f(u.fov,fov);
  gl.uniform2f(u.res,w,h);gl.uniform2fv(u.jitter,sampleOffsets[pass]);
  for(const [id,list] of batches(h,w)){
   const t=template(id);gl.bindVertexArray(t.vao);
   gl.bindBuffer(gl.ARRAY_BUFFER,t.instances);
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(list),gl.DYNAMIC_DRAW);
   gl.drawArraysInstanced(gl.TRIANGLES,0,t.count,list.length/4);
  }
  gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);
  gl.bindFramebuffer(gl.FRAMEBUFFER,sceneTarget);gl.useProgram(post.p);
  gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(post.u.tintMap,0);
  gl.uniform2f(post.u.res,w,h);gl.uniform1i(post.u.neural,style);sendPalette(post.u);
  if(pass){gl.enable(gl.BLEND);gl.blendColor(0,0,0,1/(pass+1));gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA)}
  gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);gl.bindTexture(gl.TEXTURE_2D,null);gl.useProgram(program);
 }
 return render;
}
