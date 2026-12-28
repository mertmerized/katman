// The planar projection is the Koch region. Its seven similarity maps
// use two alternating hexagonal grids. On each side the middle copy is
// lifted in z, the outer copies remain on the local equatorial plane.
const Q=1/Math.sqrt(3), iceStep=[1,Q,1/25], periodIce=[8.4,8*Q,3.16];
const hexX=[[2/3,1/3,-1/3,-2/3,-1/3,1/3],[Q,0,-Q,-Q,0,Q]];
const hexY=[[0,Q,Q,0,-Q,-Q],[1/3,2/3,1/3,-1/3,-2/3,-1/3]];
let iceFrames=[],icePos,iceStart,iceScene=null;
function rootCells(){
 const nodes=[];
 for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++)for(let z=-2;z<=2;z++){
  for(let sign of [1,-1]){
   nodes.push([x*periodIce[0]+(z%2!==0?4.2:0),y*periodIce[1],z*periodIce[2],1,0,sign,0,0,.5]);
  }
 }
 return nodes;
}
const rootIce=rootCells();
function initIce(){
 icePos=[.018,-.032,Math.max(2.16,Math.min(5.8,1.52*innerHeight/innerWidth))];
 front=unit(add(mul(icePos,-1),[.067,-.116,0]));right=unit(cross(front,[0,1,0]));up=cross(right,front);right=unit(add(right,up,.57735));up=cross(right,front);
 iceFrames=[{nodes:rootIce}];level=0;
 locateIce();iceStart=clearance;
}
function childFrame(){
 // In these units each child offset is integral after one ternary
 // enlargement. Snapping cancels round-off before it can be magnified.
 const a=icePos.map((v,i)=>Math.round(v*3/iceStep[i])*iceStep[i]);
 const nodes=[];
 function copy(x,y,z,r,o,sign,nx,ny,h){
  if(r>.34){
   copy(x,y,z+sign*r*(o?.12/Q:.2),r*Q,1-o,sign,nx*.53,ny*.53,h*.65+.31);
   for(let i=0;i<6;i++){
    const u=hexX[o][i],v=hexY[o][i];
    copy(x+r*u,y+r*v,z,r/3,o,sign,nx*.52+u*.72,ny*.52+v*.72,h*.68+.04);
   }
  }else{
   x=Math.round((3*x-a[0])*10)*.1;
   y=Math.round((3*y-a[1])/Q)*Q;
   z=Math.round((3*z-a[2])*25)*.04;
   if(x*x+y*y+z*z<=(4+3*r)**2)nodes.push([x,y,z,o?Q:1,o,sign,nx,ny,h]);
  }
 }
 for(const n of iceFrames[level].nodes){
  if((n[0]-icePos[0])**2+(n[1]-icePos[1])**2+(n[2]-icePos[2])**2<(n[3]+2.1)**2)copy(...n);
 }
 iceFrames.push({nodes,a});
 icePos=icePos.map((v,i)=>3*v-a[i]);level++;
}
function parentFrame(){
 const {a}=iceFrames.pop();
 icePos=icePos.map((v,i)=>(v+a[i])/3);level--;
}
// Each ball contains its complete subtree. Refine just the balls whose
// lower distance bound can affect movement; never step through the set.
function iceDistance(){
 let best=10;
 function visit(x,y,z,r,o,sign){
  const zOut=Math.max(-z*sign,z*sign-.49*r,0);
  const l2=x*x+y*y;
  if(l2>(best+r)**2||zOut>best)return;
  let bound=Math.max(Math.sqrt(l2+z*z)-r,zOut);
  if(bound>=best)return;
  if(bound>r*15||r<.00065){
   best=Math.min(best,Math.max(0,bound));return;
  }
  visit(x,y,z-sign*r*(o?.12/Q:.2),r*Q,1-o,sign);
  for(let i=0;i<6;i++)visit(x-r*hexX[o][i],y-r*hexY[o][i],z,r/3,o,sign);
 }
 for(const n of iceFrames[level].nodes){
  visit(icePos[0]-n[0],icePos[1]-n[1],icePos[2]-n[2],n[3],n[4],n[5]);
 }
 return best;
}
function locateIce(){
 for(let i=0;i<16;i++){
  if(level>0 && dot(icePos,icePos)>3.61){parentFrame();continue}
  if(!level){
   const layer=Math.floor(icePos[2]/periodIce[2]+.5);
   icePos=icePos.map((v,i)=>wrap(v/periodIce[i]-(i===0?layer*.5:0))*periodIce[i]);
  }
  clearance=iceDistance();
  if(clearance<.075)childFrame();
  else if(level>0&&clearance>.29)parentFrame();
  else return;
 }
}
function travelIce(dir,delta){
 const steps=Math.ceil(delta/.085);
 for(let i=0;i<steps;i++){
  icePos=add(icePos,dir,clearance*delta/steps);locateIce();
 }
}
// Submit all related programs before synchronising with the driver.
// Resolve each program once, at its first actual use.
function iceProgram(v,f,extra=[]){
 const program=gl.createProgram();
 for(const [type,text] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
  const sh=gl.createShader(type);
  gl.shaderSource(sh,text);gl.compileShader(sh);
  gl.attachShader(program,sh);gl.deleteShader(sh);
 }
 gl.linkProgram(program);
 const pass={p:program,get u(){
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
   const logs=gl.getAttachedShaders(program).map(shader=>gl.getShaderInfoLog(shader));
   throw Error([gl.getProgramInfoLog(program),...logs].join('\n'));
  }
  const uniforms={};
  for(const name of ['tintMap','depthMap','cam','res','fov','jitter','palette','colorRamp','frost','sight','airScale',...extra])
   uniforms[name]=gl.getUniformLocation(program,name);
  Object.defineProperty(pass,'u',{value:uniforms});
  return uniforms;
 }};
 return pass;
}
function makeIce(){
 const sky=iceProgram(`#version 300 es
 void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,1.,1.);}`,`/*sky*/`);
 const flakes=iceProgram(`/*iceVertex*/`,`/*iceFrag*/`);
 const vao=gl.createVertexArray(),buffer=gl.createBuffer();
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 const little=[];
 function micro(x,y,z,r,o,nx,ny,h){
  if(r<.20){
   little.push(x,y,z,r,nx,ny,h,o);
   return;
  }
  micro(x,y,z+r*(o?.12/Q:.2),r*Q,1-o,nx*.53,ny*.53,h*.65+.31);
  for(let i=0;i<6;i++){
   const u=hexX[o][i],v=hexY[o][i];
   micro(x+r*u,y+r*v,z,r/3,o,nx*.52+u*.72,ny*.52+v*.72,h*.68+.04);
  }
 }
 micro(0,0,0,1,0,0,0,.5);
 for(let i=0;i<2;i++){
  gl.vertexAttribDivisor(i,1);
  gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(little),gl.STATIC_DRAW);
 for(let i=0;i<2;i++){
  gl.enableVertexAttribArray(i+2);gl.vertexAttribPointer(i+2,4,gl.FLOAT,false,32,i*16);
 }
 gl.bindVertexArray(null);
 const post=iceProgram(`#version 300 es
 void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`,`/*post*/`);
 return {sky,flakes,vao,buffer,post,batch:little.length/8,fb:gl.createFramebuffer(),tex:gl.createTexture(),dep:gl.createTexture()};
}
let iceData=new Float32Array(8*32000),iceCount=0;
function iceCloud(width,height,target){
 let k=level, pos=icePos.slice(),factor=1;
 // Reconstruct the parent field at the same viewpoint, keeping the
 // nearby precision and the surrounding snowflakes in one coordinate frame.
 while(k>0 && factor<100){
  let a=iceFrames[k].a;
  pos=pos.map((v,i)=>(v+a[i])/3);
  factor*=3;k--;
 }
 const size=height*fov*.5,tx=width/(height*fov),ty=1/fov;
 const mx=Math.sqrt(1+tx*tx),my=Math.sqrt(1+ty*ty);
 let count=0;
 const [fx,fy,fz]=front,[rx,ry,rz]=right,[ux,uy,uz]=up;
 const viewScale=factor*Math.max(.23/clearance,3**(-level));
 const far=Math.min(8.8,67/viewScale);
 function visit(x,y,z,r,o,sign,nx,ny,h){
  if(count>=iceData.length)return;
  const t=x*fx+y*fy+z*fz;
  if(t<=-r||t>far+r)return;
  const u=x*rx+y*ry+z*rz,v=x*ux+y*uy+z*uz;
  if(Math.abs(u)>t*tx+mx*r || Math.abs(v)>t*ty+my*r)return;
  const sizeGoal=target*(1+Math.min(3.5,Math.max(0,t*viewScale-2)*.32));
  if(r*size<t*sizeGoal){
   iceData[count++]=u;iceData[count++]=v;iceData[count++]=t;iceData[count++]=o?-r:r;
   iceData[count++]=nx;iceData[count++]=ny;iceData[count++]=sign;iceData[count++]=h;
   return;
  }
  visit(x,y,z+sign*r*(o?.12/Q:.2),r*Q,1-o,sign,nx*.53,ny*.53,h*.65+.31);
  for(let i=0;i<6;i++){
   const dx=hexX[o][i],dy=hexY[o][i];
   visit(x+r*dx,y+r*dy,z,r/3,o,sign,nx*.52+dx*.72,ny*.52+dy*.72,h*.68+.04);
  }
 }
 for(let n of iceFrames[k].nodes){
  visit(n[0]-pos[0],n[1]-pos[1],n[2]-pos[2],n[3],n[4],n[5],n[6],n[7],n[8]);
 }
 iceCount=count/8;
 if(iceCount===iceData.length/8)return iceCloud(width,height,target*1.42);
 iceScene.far=far;iceScene.factor=viewScale;iceScene.airScale=factor/clearance;
}
function renderIce(width,height,sample=0){
 if(!iceScene)iceScene=makeIce();
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height)}
 const {sky,flakes,vao,buffer,post,fb,tex,dep}=iceScene;
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
 if(iceScene.w!==width||iceScene.h!==height){
  for(const texture of [tex,dep]){
   const depth=texture===dep;
   gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.texImage2D(gl.TEXTURE_2D,0,depth?gl.DEPTH_COMPONENT24:gl.RGBA8,width,height,0,depth?gl.DEPTH_COMPONENT:gl.RGBA,depth?gl.UNSIGNED_INT:gl.UNSIGNED_BYTE,null);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,depth?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
  }
  iceScene.w=width;iceScene.h=height;
 }
 {
  let target=sample?Math.max(6,Math.sqrt(width*height/18000)):Math.max(11,Math.sqrt(width*height/2900));
  iceCloud(width,height,target);
  const limit=sample?30000:6200;
  if(iceCount>limit)iceCloud(width,height,target*Math.sqrt(iceCount/limit)*1.1);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,iceData.subarray(0,iceCount*8),gl.DYNAMIC_DRAW);
 }
 function use({p,u}){
  gl.useProgram(p);gl.uniform2f(u.res,width,height);
  gl.uniform1f(u.fov,fov);sendPalette(u);
  gl.uniformMatrix3fv(u.cam,false,[...right,...up,...front]);
  gl.uniform2f(u.sight,iceScene.far,iceScene.factor);
 }
 gl.disable(gl.BLEND);
 gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);
 gl.bindVertexArray(vao);use(flakes);gl.drawArraysInstanced(gl.POINTS,0,iceScene.batch,iceCount);
 gl.bindVertexArray(null);
 // Opaque geometry supplies the exact depth mask for the expensive sky.
 gl.depthFunc(gl.EQUAL);use(sky);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.depthFunc(gl.LESS);gl.disable(gl.DEPTH_TEST);
 gl.bindFramebuffer(gl.FRAMEBUFFER,sceneTarget);
 use(post);
 gl.uniform1f(post.u.airScale,iceScene.airScale);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(post.u.tintMap,0);
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,dep);gl.uniform1i(post.u.depthMap,1);
 gl.drawArrays(gl.TRIANGLES,0,3);
 gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,null);
 gl.useProgram(program);
}
