// Icosahedral sphere inversions. Neighbouring outer mirrors meet at pi/4,
// each meets the central mirror at pi/4. The fivefold axis is a vertex.
const F5_A=1/Math.hypot(1,PHI),F5_B=PHI*F5_A;
const F5_R2=(F5_A/Math.cos(Math.PI/8))**2,F5_BOUND=Math.sqrt(1-F5_R2);
const F5_T=Math.sqrt(1-.5*F5_R2)-Math.sqrt(.5*F5_R2);
const F5_H=(F5_A+F5_B)/Math.sqrt(3);
const F5_Q=(1-F5_R2+F5_T**2)/(2*F5_H), F5_S=Math.sqrt(F5_Q**2-F5_T**2);
const f5Zero=[0,0,0],f5Basis=[[1,0,0],[0,1,0],[0,0,1]];
let f5Frames,f5Local,f5View,f5Start,f5GPU;
function f5Vertex(v){
 const [x,y,z]=v.map(Math.abs);
 const a=y+PHI*z,b=x+PHI*y,c=z+PHI*x;
 const best=Math.max(a,b,c);
 const u=best===a?[0,F5_A,F5_B]:best===b?[F5_A,F5_B,0]:[F5_B,0,F5_A];
 return u.map((e,i)=>v[i]<0?-e:e);
}
function f5Face(v){
 const [x,y,z]=v.map(Math.abs),g=PHI-1;
 const a=PHI*y+g*z,b=PHI*x+g*y,c=PHI*z+g*x;
 const best=Math.max(a,b,c,x+y+z);
 const u=best===a?[0,PHI,g]:best===b?[PHI,g,0]:best===c?[g,0,PHI]:[1,1,1];
 return u.map((e,i)=>(v[i]<0?-e:e)*F5_Q/Math.sqrt(3));
}
// Homogeneous point (y,u,w) = (x, |x|², 1) up to scale. A sphere
// inversion is linear on these coordinates, including at its pole.
function f5Reflect(v,c,r2,k){
 const d=(v.u-2*dot(v.y,c)+k*v.w)/r2;
 v.y=add(v.y,c,d);v.u+=k*d;v.w+=d;
}
function f5Eval(frame,x){
 const {p,b,axes,flip}=frame;
 function lift(v,l,w){
  const a=kApply(axes,add(v,b,l));
  w+=2*dot(v,b)+dot(b,b)*l;
  const u=dot(p,p)*w+2*dot(p,a)+l;
  return {y:add(a,p,w),u:flip?w:u,w:flip?u:w};
 }
 const point=lift(x,dot(x,x),1),inf=lift(f5Zero,1,0);
 const tangent=f5Basis.map((e,i)=>lift(e,2*x[i],0));
 const vectors=[point,inf,...tangent];
 for(let i=0;i<96;i++){
  const c=f5Vertex(point.y);
  const a=(point.u+point.w-2*dot(c,point.y))/F5_R2;
  const h=point.u/(F5_T*F5_T);
  if(Math.min(a,h)>=point.w*(1-1e-13))break;
  const inner=h<a;
  for(const v of vectors){
   if(inner)[v.u,v.w]=[F5_T*F5_T*v.w,v.u/(F5_T*F5_T)];
   else f5Reflect(v,c,F5_R2,1-F5_R2);
  }
  // Project back onto the null cone before the next magnification.
  if(point.w>point.u)point.u=dot(point.y,point.y)/point.w;
  else point.w=dot(point.y,point.y)/point.u;
 }
 // In the reduced cell the exterior and 20 face balls are empty.
 // Pull their quadratic equations back, solving for the nearer root.
 const face=f5Face(point.y);
 const outer=v=>(v.u-(1-F5_R2)*v.w)/(2*F5_BOUND);
 const hole=v=>(2*dot(face,v.y)-v.u-F5_T*F5_T*v.w)/(2*F5_S);
 const dist=f=>2*f(point)/(1+Math.sqrt(Math.max(0,1+4*f(point)*f(inf))));
 const gap=Math.max(dist(outer),dist(hole));
 const swap=point.u>point.w,weight=v=>swap?v.u:v.w;
 const scale=weight(point),pos=mul(point.y,1/scale);
 const cols=tangent.map(v=>add(v.y,pos,-weight(v)));
 const X=unit(cols[0]),Y=unit(add(cols[1],X,-dot(cols[1],X))),Z=cross(X,Y);
 return {p:pos,b:tangent.map(v=>weight(v)*.5),axes:[X,Y,dot(cols[2],Z)<0?mul(Z,-1):Z],
         flip:swap,scale,gap};
}
// Each saved chart has a Euclidean offset and a uniform scale relative
// to its parent. Reuse that parent on exit instead of undoing long
// products of inversions in floating point.
function f5Locate(){
 for(;;){
  const root=f5Frames.at(-1);
  f5View=f5Eval(root,f5Local);
  if(f5View.scale<.125){
   f5Frames.push({...f5View,offset:f5Local,log:root.log-Math.log2(f5View.scale)});
   f5Local=f5Zero;
  }else if(f5Frames.length>1 && f5View.scale>2){
   f5Local=add(root.offset,f5Local,root.scale);f5Frames.pop();
  }else{
   level=root.log;clearance=f5View.gap;
   return;
  }
 }
}
function initFive(){
 const axis=[0,F5_A,F5_B],side=[0,F5_B,-F5_A];
 const dist=Math.hypot(.85,Math.max(1.90,1.39*innerHeight/innerWidth));
 f5Local=mul(unit(add(add(axis,side,.078),[1,0,0],-.079)),dist);
 const aim=mul(side,-.108);
 front=unit(add(aim,f5Local,-1));right=unit(cross(front,side));up=cross(right,front);
 f5Frames=[{p:f5Zero,b:f5Zero,axes:f5Basis,flip:false,log:0}];
 f5Locate();f5Start=clearance;
}
function travelFive(dir,delta){
 const steps=Math.ceil(delta/.065);
 for(let i=0;i<steps;i++){
  const oldLevel=level,oldGap=clearance;
  // Avoid exponential drift into empty space outside the entire system.
  const step=(level===0?Math.min(12,oldGap):oldGap)*delta/steps;
  f5Local=add(f5Local,dir,step);
  f5Locate();
  // Adjacent cells can choose different empty balls. The previous ball
  // still guarantees oldGap-step. Limit growth by the same travel distance.
  const ratio=2**(level-oldLevel);
  clearance=Math.min((oldGap+step)*ratio,Math.max((oldGap-step)*ratio,clearance));
 }
}
function renderFive(width,height,sample=0){
 if(!f5GPU){
  f5GPU=iceProgram(`#version 300 es
  void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`,`/*five*/`);
  for(const name of ['origin','bend','axis','radius','flip','geometry','vertex'])
   f5GPU.u[name]=gl.getUniformLocation(f5GPU.p,name);
 }
 const {u,p}=f5GPU;
 gl.bindFramebuffer(gl.FRAMEBUFFER,sceneTarget);gl.bindVertexArray(null);gl.useProgram(p);
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
 gl.viewport(0,0,width,height);
 gl.uniformMatrix3fv(u.axis,false,f5View.axes.flat());gl.uniform3fv(u.origin,f5View.p);
 gl.uniform3fv(u.bend,f5View.b);gl.uniform1i(u.flip,+f5View.flip);
 gl.uniform1f(u.radius,clearance/f5View.scale);
 gl.uniform4f(u.geometry,F5_R2,F5_T**2,F5_Q/Math.sqrt(3),F5_S);
 gl.uniform2f(u.vertex,F5_A,F5_B);
 gl.uniformMatrix3fv(u.cam,false,[...right,...up,...front]);
 gl.uniform2f(u.res,width,height);gl.uniform1f(u.fov,fov);sendPalette(u);
 const jitter=sampleOffsets;
 gl.uniform2fv(u.jitter,jitter[sample]);gl.disable(gl.DEPTH_TEST);
 if(sample){gl.enable(gl.BLEND);gl.blendColor(0,0,0,1/(sample+1));gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);}
 else gl.disable(gl.BLEND);
 gl.drawArrays(gl.TRIANGLES,0,3);
 gl.disable(gl.BLEND);gl.useProgram(program);
}
