// Dyadic Sierpinski tetrahedra, in a basis chosen for exact rebasing.
// The four centers at the next level are v_i/2, with radius halved.
const tY=1/Math.sqrt(6),tZ=1/Math.sqrt(3),tRadius=3*tY;
const tetraCorners=[[0,3*tY,0],[-1,-tY,tZ],[1,-tY,tZ],[0,-tY,-2*tZ]];
const tetraUnits=[1,tY,tZ],tetraPeriod=[6,14*tY,11*tZ];
let tetraFrames=[],tetraPos,tetraStart,tetraGPU=null,tetraCount=0;
const tetraRoots=[];
for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++){
 tetraRoots.push([i*6,j*tetraPeriod[1],k*tetraPeriod[2],1,1,1,1]);
}
function initTetra(){
 const dist=Math.max(2.54,Math.min(7.8,1.68*innerHeight/innerWidth));
 tetraPos=[dist*.774,.045+dist*.078,dist*.6332];
 front=unit(add([0,.023,0],tetraPos,-1));
 right=unit(cross(front,[0,1,0]));up=cross(right,front);
 tetraFrames=[{nodes:tetraRoots}];level=0;locateTetra();tetraStart=clearance;
}
function tetraIn(){
 const a=tetraPos.map((v,i)=>Math.round(2*v/tetraUnits[i])*tetraUnits[i]);
 const nodes=[];
 for(const n of tetraFrames[level].nodes){
  for(let j=0;j<4;j++){
   const corner=tetraCorners[j];
   const x=Math.round(2*n[0]+corner[0]-a[0]);
   const y=Math.round((2*n[1]+corner[1]-a[1])/tY)*tY;
   const z=Math.round((2*n[2]+corner[2]-a[2])/tZ)*tZ;
   if(x*x+y*y+z*z>(4.5+tRadius)**2)continue;
   nodes.push([x,y,z,...n.slice(3).map((h,i)=>j===i?0:h*.79+.21)]);
  }
 }
 tetraFrames.push({a,nodes});
 tetraPos=tetraPos.map((v,i)=>2*v-a[i]);level++;
}
function tetraOut(){
 const {a}=tetraFrames.pop();
 tetraPos=tetraPos.map((v,i)=>(v+a[i])*.5);level--;
}
function tetraDistance(){
 let best=20;
 for(const n of tetraFrames[level].nodes){
  let x=tetraPos[0]-n[0],y=tetraPos[1]-n[1],z=tetraPos[2]-n[2],s=1;
  // Reflection in a vertex-bisector swaps the two corresponding children.
  // Thus a nearest point belongs to the child with the greatest dot product.
  for(let depth=0;depth<=14;depth++){
   const bound=Math.sqrt(x*x+y*y+z*z)-s*tRadius;
   if(bound>=best)break;
   if(depth===14){best=Math.max(0,bound);break}
   const i=Math.abs(x)+tZ*z, j=-2*tZ*z;
   const v=tetraCorners[4*tY*y>=Math.max(i,j)?0:j>i?3:x<0?1:2];
   s*=.5;x-=s*v[0];y-=s*v[1];z-=s*v[2];
  }
 }
 return best;
}
function locateTetra(){
 for(let i=0;i<24;i++){
  if(level && dot(tetraPos,tetraPos)>5.29){tetraOut();continue}
  if(!level){
   tetraPos=tetraPos.map((v,i)=>wrap(v/tetraPeriod[i])*tetraPeriod[i]);
  }
  clearance=tetraDistance();
  if(clearance<.10)tetraIn();
  else if(level>0&&clearance>.26)tetraOut();
  else return;
 }
}
function travelTetra(dir,delta){
 const steps=Math.ceil(delta/.083);
 for(let i=0;i<steps;i++){
  tetraPos=add(tetraPos,dir,clearance*delta/steps);locateTetra();
 }
}
const tetraBatch=new Float32Array(8*21000);
function gatherTetra(width,height,pixelGoal){
 let k=level, pos=tetraPos.slice(),factor=1;
 // Keep a wider frame for drawing. All vertices uploaded to WebGL are
 // camera relative, and use clearance as the unit of distance when close.
 while(k>0&&factor<128){
  const a=tetraFrames[k].a;
  pos=pos.map((v,i)=>(v+a[i])*.5);
  k--;factor*=2;
 }
 const view=factor*Math.max(.205/clearance,2**(-level));
 const far=Math.min(11,75/view), tx=width/(height*fov),ty=1/fov;
 const sx=tRadius*Math.hypot(1,tx),sy=tRadius*Math.hypot(1,ty);
 const [fx,fy,fz]=front,[rx,ry,rz]=right,[ux,uy,uz]=up;
 const project=height*fov/pixelGoal;
 let offset=0;
 function branch(x,y,z,r,a,b,c,d){
  if(offset>=tetraBatch.length)return;
  const t=x*fx+y*fy+z*fz;
  if(t<=-tRadius*r||t>far+tRadius*r)return;
  if(Math.abs(x*rx+y*ry+z*rz)>tx*t+sx*r||Math.abs(x*ux+y*uy+z*uz)>ty*t+sy*r)return;
  const lod=1+Math.min(3,Math.max(0,t*view-3)*.24);
  if(r*project<t*lod){
   tetraBatch[offset++]=x*view;tetraBatch[offset++]=y*view;tetraBatch[offset++]=z*view;tetraBatch[offset++]=r*view;
   tetraBatch[offset++]=a;tetraBatch[offset++]=b;tetraBatch[offset++]=c;tetraBatch[offset++]=d;
   return;
  }
  const h=r*.5,j=h*tY,l=h*tZ;
  a=.79*a+.21;b=.79*b+.21;c=.79*c+.21;d=.79*d+.21;
  branch(x,y+3*j,z,h,0,b,c,d);
  branch(x-h,y-j,z+l,h,a,0,c,d);
  branch(x+h,y-j,z+l,h,a,b,0,d);
  branch(x,y-j,z-2*l,h,a,b,c,0);
 }
 for(const n of tetraFrames[k].nodes)branch(n[0]-pos[0],n[1]-pos[1],n[2]-pos[2],1,n[3],n[4],n[5],n[6]);
 tetraCount=offset/8;
 if(tetraCount>=tetraBatch.length/8)return gatherTetra(width,height,pixelGoal*1.36);
 tetraGPU.view=view;tetraGPU.far=far*view;tetraGPU.goal=pixelGoal;
 tetraGPU.airScale=factor/(view*clearance);
}
function makeTetra(){
 const sky=iceProgram(`#version 300 es
 void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`,`/*tetraSky*/`);
 const mesh=iceProgram(`/*tetraVertex*/`,`/*tetraFrag*/`);
 const vertices=[];
 // Each batch covers two more subdivisions. The middle triangle bridges
 // two adjacent detail levels as the projected edge length changes.
 for(let j=0;j<4;j++){
  const center=mul(tetraCorners[j],.5);
  for(let f=0;f<4;f++){
   const v=tetraCorners.filter((_,i)=>i!==f).map(q=>add(center,q,.5));
   const mid=v.map((p,i)=>mul(add(p,v[(i+1)%3]),.5));
   const emit=(p,i,inner)=>vertices.push(...p,f,+!!(f===j),inner,i===0?1:0,i===1?1:0);
   for(let i=0;i<3;i++){
    emit(v[i],0,0);emit(mid[i],1,0);emit(mid[(i+2)%3],2,0);
   }
   for(let i=0;i<3;i++)emit(mid[i],i,1);
   const ib=add(center,tetraCorners[f],.25);
   const inner=tetraCorners.filter((_,i)=>i!==f).map(q=>add(ib,q,.25));
   for(let i=0;i<3;i++)emit(inner[i],i,2);
  }
 }
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 const geom=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,geom);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
 const buffer=gl.createBuffer();
 for(let i=0;i<4;i++){
  if(i===2)gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i%2*16);
  if(i>=2)gl.vertexAttribDivisor(i,1);
 }
 gl.bindVertexArray(null);
 const post=iceProgram(`#version 300 es
 void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`,`/*tetraPost*/`);
 return {sky,mesh,vao,buffer,count:vertices.length/8,post,tex:gl.createTexture(),fbo:gl.createFramebuffer(),depth:gl.createRenderbuffer()};
}
function renderTetra(width,height,sample=0){
 if(!tetraGPU)tetraGPU=makeTetra();
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height)}
 const {sky,mesh,buffer,vao,post,fbo,tex,depth}=tetraGPU;
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
 gl.activeTexture(gl.TEXTURE0);
 if(tetraGPU.w!==width||tetraGPU.h!==height){
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
  gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
  gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,width,height);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
  tetraGPU.w=width;tetraGPU.h=height;
 }
 if(!sample){
  const goal=Math.max(18,height/24);
  gatherTetra(width,height,goal);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,tetraBatch.subarray(0,tetraCount*8),gl.DYNAMIC_DRAW);
 }
 const jitter=[[0,0],[-.36,.12],[.36,-.12],[-.12,-.36],[.12,.36],[-.34,-.34],[.34,.34],[-.34,.34],[.34,-.34]][sample];
 function use({p,u}){
  gl.useProgram(p);gl.uniform2f(u.res,width,height);gl.uniform1f(u.fov,fov);
  gl.uniformMatrix3fv(u.cam,false,[...right,...up,...front]);sendPalette(u);
  gl.uniform2fv(u.jitter,jitter);gl.uniform2f(u.sight,tetraGPU.far,tetraGPU.goal);
 }
 gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);use(sky);
 gl.drawArrays(gl.TRIANGLES,0,3);
 gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);
 gl.bindVertexArray(vao);use(mesh);
 gl.uniform1f(mesh.u.airScale,tetraGPU.airScale);
 gl.drawArraysInstanced(gl.TRIANGLES,0,tetraGPU.count,tetraCount);
 gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);
 gl.bindFramebuffer(gl.FRAMEBUFFER,sceneTarget);
 gl.bindTexture(gl.TEXTURE_2D,tex);gl.generateMipmap(gl.TEXTURE_2D);
 use(post);gl.uniform1i(post.u.tintMap,0);
 if(sample){gl.enable(gl.BLEND);gl.blendColor(0,0,0,1/(sample+1));gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);}
 gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);
 gl.bindTexture(gl.TEXTURE_2D,null);gl.useProgram(program);
}
