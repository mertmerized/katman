// Twenty corner contractions of a regular dodecahedron.
// Coordinate pairs (a,b) denote a+b*phi. With phi^2=1+phi the changes
// of frame below can be evaluated without rounding the relative centers.
const PHI=(1+Math.sqrt(5))/2,D_BASE=2+PHI,D_R=Math.sqrt(3),D_PERIOD=8.8;
const dVec=n=>[n[0]+PHI*n[1],n[2]+PHI*n[3],n[4]+PHI*n[5]];
const dCorners=[];
for(let i of [-1,1])for(let j of [-1,1]){
 for(let k of [-1,1])dCorners.push([i,0,j,0,k,0]);
 dCorners.push([0,0,-i,i,0,j],[-i,i,0,j,0,0],[0,j,0,0,-i,i]);
}
const dVertex=dCorners.map(dVec);
const dZero=[0,0,0,0,0,0];
let dPos,dFrames,dStart,dGPU;
function initDodeca(){
 const dist=Math.max(4.25,Math.min(8,2.96*innerHeight/innerWidth));
 dPos=mul(unit([.13,1.618,1.]),dist);
 // Line through the central aperture to a third-generation corner on the far wall.
 const target=[-(2*PHI-3)/5,-(4*PHI-1)/5,-.2];
 front=unit(add(target,dPos,-1));
 right=unit(cross(front,[0,1,0]));up=cross(right,front);
 level=0;dFrames=[{cells:[{idx:dZero,c:[0,0,0]}]}];
 dLocate();dStart=clearance;
}
// Find the closest corner through the symmetries of the solid.
// The four unsigned vertex types suffice after reflecting to one octant.
function dNearest(x,y,z){
 const a=Math.abs(x),b=Math.abs(y),c=Math.abs(z);
 const m=a+b+c,u=(PHI-1)*b+PHI*c,v=(PHI-1)*a+PHI*b,w=PHI*a+(PHI-1)*c;
 const best=Math.max(m,u,v,w);
 if(best===m)return (x<0?0:10)+(y<0?0:5)+(z<0?0:1);
 if(best===u)return (y<0?0:10)+(z<0?0:5)+2;
 if(best===v)return (x<0?0:10)+(y<0?0:5)+3;
 return (z<0?0:10)+(x<0?0:5)+4;
}
function dMeasure(){
 let best=Infinity,cell,which;
 const rate=1-1/D_BASE;
 for(const node of dFrames[level].cells){
  let x=dPos[0]-node.c[0],y=dPos[1]-node.c[1],z=dPos[2]-node.c[2],s=1;
  let corner=-1;
  for(let i=0;i<=9;i++){
   const b=Math.sqrt(x*x+y*y+z*z)-s*D_R;
   if(b>=best)break;
   if(i===9){best=Math.max(0,b);cell=node;which=corner;break}
   const id=dNearest(x,y,z);
   if(i===0)corner=id;
   const v=dVertex[id];
   x-=v[0]*rate*s;y-=v[1]*rate*s;z-=v[2]*rate*s;s/=D_BASE;
  }
 }
 clearance=best;
 return {cell,which};
}
function dEnter(cell,which){
 const anchor=add(cell.c,dVertex[which],1-1/D_BASE);
 const cells=[],v=dCorners[which];
 for(const q of dFrames[level].cells)for(const w of dCorners){
  const idx=[];
  for(let k=0;k<6;k+=2){
   const a=q.idx[k]-cell.idx[k],b=q.idx[k+1]-cell.idx[k+1],c=w[k]-v[k],d=w[k+1]-v[k+1];
   idx.push(2*a+b+c+d,a+3*b+c+2*d);
  }
  const p=dVec(idx);
  if(dot(p,p)<7.5**2)cells.push({idx,c:p});
 }
 dFrames.push({anchor,cells});level++;
 dPos=mul(add(dPos,anchor,-1),D_BASE);
}
function dLeave(){
 dPos=add(dFrames.pop().anchor,dPos,1/D_BASE);level--;
}
function dLocate(){
 for(let i=0;i<32;i++){
  if(level&&dot(dPos,dPos)>3**2){dLeave();continue}
  if(!level)dPos=dPos.map(v=>wrap(v/D_PERIOD)*D_PERIOD);
  const hit=dMeasure();
  if(clearance<.068)dEnter(hit.cell,hit.which);
  else if(level>0&&clearance>.29)dLeave();
  else return;
 }
 throw Error("Dodecahedron: invalid frame");
}
function travelDodeca(dir,delta){
 const n=Math.ceil(delta/.079);
 for(let i=0;i<n;i++){
  dPos=add(dPos,dir,clearance*delta/n);dLocate();
 }
}
function renderDodeca(width,height,sample=0){
 if(!dGPU){
  dGPU=iceProgram(`#version 300 es
  void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`,`/*dodeca*/`);
  for(const name of ['size','centers','copies','periodic'])dGPU.u[name]=gl.getUniformLocation(dGPU.p,name);
 }
 const {u,p}=dGPU;
 let k=level,rad=1,pos=dPos;
 while(k&&rad<100){
  pos=add(dFrames[k].anchor,pos,1/D_BASE);
  rad*=D_BASE;k--;
 }
 const view=rad*Math.max(.225/clearance,D_BASE**(-level));
 const centers=[];
 for(const node of dFrames[k].cells){
  const rel=add(pos,node.c,-1);
  if(!k||len(rel)<D_R+100/view)centers.push(...rel);
 }
 gl.useProgram(p);
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height)}
 gl.uniform3fv(u.centers,centers);gl.uniform1i(u.copies,centers.length/3);
 gl.uniform1f(u.size,view);gl.uniform1f(u.periodic,k?0:D_PERIOD);
 gl.uniform1f(u.airScale,rad/(view*clearance));
 gl.uniformMatrix3fv(u.cam,false,[...right,...up,...front]);
 gl.uniform2f(u.res,width,height);gl.uniform1f(u.fov,fov);sendPalette(u);
 const jitter=sampleOffsets[sample];
 gl.uniform2fv(u.jitter,jitter);gl.disable(gl.DEPTH_TEST);
 if(sample){gl.enable(gl.BLEND);gl.blendColor(0,0,0,1/(sample+1));gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);}
 else gl.disable(gl.BLEND);
 gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);gl.useProgram(program);
}

