// Cubic reflection group: the six planes at unit distance meet an
// inversion sphere of radius sec(pi/n) at angle pi/n.
function kleinOrder(n){
 kPower=1/(Math.cos(Math.PI/n)**2);
 kRadius=Math.sqrt(3-kPower);
}
let kPower=4/3, kRadius=Math.sqrt(3-kPower);
let kPos,kBend,kAxes,kStart,kGPU,kFolds;
const kApply=(cols,x)=>add(add(mul(cols[0],x[0]),cols[1],x[1]),cols[2],x[2]);
function initKlein(p=[.73,.78,.41],v=[.186,-.106,-1]){
 kPos=p.slice();kBend=[0,0,0];kAxes=[[1,0,0],[0,1,0],[0,0,1]];
 front=unit(v);right=unit(cross(front,Math.abs(front[1])>.999?[0,0,1]:[0,1,0]));up=cross(right,front);
 right=unit(add(right,up,-.43463));up=cross(right,front);
 level=0;kFolds=0;
 reduceKlein();kStart=clearance*2**(-level);
}
function reduceKlein(){
 for(let i=0;i<64;i++){
  kPos=kPos.map(x=>2*wrap(x*.5));
  const r2=dot(kPos,kPos);
  if(r2>=kPower-1e-14){
   const d=kPos.map(x=>1-Math.abs(x));
   clearance=(3-kPower-dot(d,d))/(2*kRadius);return;
  }
  if(!(r2>0))throw Error("Singular inversion");
  // Move the observer and the entire local ray chart together. Store
  // log2 of the conformal derivative instead of a growing world scale.
  const scale=kPower/r2;
  kBend=kAxes.map((e,j)=>(r2*kBend[j]+dot(e,kPos))/kPower);
  kAxes=kAxes.map(e=>add(e,kPos,-2*dot(e,kPos)/r2));
  kPos=mul(kPos,scale);level+=Math.log2(scale);kFolds++;
 }
 throw Error("Kleinian reduction");
}
// Local conformal chart, with r in tangent units:
// C(r) = kPos + kAxes * (r + kBend |r|^2) / D
// D = 1 + 2 kBend.r + |r|^2 |kBend|^2. Recenter after each substep.
function travelKlein(dir,delta){
 const n=Math.ceil(delta/.078);
 for(let i=0;i<n;i++){
  const r=mul(dir,clearance*delta/n),b2=dot(kBend,kBend);
  const d=1+2*dot(r,kBend)+b2*dot(r,r);
  const offset=mul(add(r,kBend,dot(r,r)),1/d);
  kPos=add(kPos,kApply(kAxes,offset));
  const bNext=add(kBend,r,b2);
  const next=kAxes.map((_,j)=>{
   const e=[0,0,0];e[j]=1;
   return kApply(kAxes,add(add(e,kBend,2*r[j]),offset,-2*bNext[j]));
  });
  const x=unit(next[0]),y=unit(add(next[1],x,-dot(next[1],x))),z=cross(x,y);
  kAxes=[x,y,dot(z,next[2])<0?mul(z,-1):z];
  kBend=bNext;level-=Math.log2(d);
  reduceKlein();
 }
}
function renderKlein(width,height,sample=0){
 if(!kGPU){
  kGPU=iceProgram(`#version 300 es
  void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`,`/*klein*/`);
  for(const name of ['origin','bend','axis','radius','K'])kGPU.u[name]=gl.getUniformLocation(kGPU.p,name);
 }
 const {u,p}=kGPU;
 gl.useProgram(p);
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height)}
 gl.uniformMatrix3fv(u.axis,false,kAxes.flat());gl.uniform3fv(u.origin,kPos);
 gl.uniform1f(u.K,kPower);gl.uniform3fv(u.bend,kBend);gl.uniform1f(u.radius,clearance);
 gl.uniformMatrix3fv(u.cam,false,[...right,...up,...front]);
 gl.uniform2f(u.res,width,height);gl.uniform1f(u.fov,fov);sendPalette(u);
 const jitter=[[0,0],[-.36,.12],[.36,-.12],[-.12,-.36],[.12,.36],[-.34,-.34],[.34,.34],[-.34,.34],[.34,-.34]][sample];
 gl.uniform2fv(u.jitter,jitter);gl.disable(gl.DEPTH_TEST);
 if(sample){gl.enable(gl.BLEND);gl.blendColor(0,0,0,1/(sample+1));gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);}
 else gl.disable(gl.BLEND);
 gl.drawArrays(gl.TRIANGLES,0,3);
 gl.disable(gl.BLEND);gl.useProgram(program);
}
