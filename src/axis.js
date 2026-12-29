/* One unit is the entire long side of a child.
   Keep camera directions in world space, rescale translations only. */
const axisFlag=(()=>{
 const B=18,pi=Math.PI,lines=[],identity=[[1,0,0],[0,1,0],[0,0,1]];
 const transform=(m,v)=>m.map((_,i)=>m[0][i]*v[0]+m[1][i]*v[1]+m[2][i]*v[2]);
 function edge(a,b,white=true){
  // X spans the shared edge. Y follows the parent's normal exactly.
  const x=unit(add(b,a,-1)),y=[0,0,lines.length===0?1:-1];
  const axes=[x,y,cross(x,y)];
  lines.push({p:mul(add(a,b),.5),axes,white});
 }
 const vertex=i=>{
  const a=i*pi/5,r=(i%2?(3-Math.sqrt(5))/2:1)/Math.tan(pi/5);
  return [.85-r*Math.cos(a),r*Math.sin(a),0];
 };
 for(let i=0;i<10;i++){
  // Open the neighbouring arm away from the flight path.
  if(i===1)edge(vertex(i+1),vertex(i));
  else edge(vertex(i),vertex(i+1));
 }
 // Solve for the angular step with shared tips and unit chords.
 for(const count of [15,11]){
  let lo=pi/count,hi=2*pi/count;
  for(let i=0;i<52;i++){
   const t=(lo+hi)/2;
   if(Math.sin(count*t/2)/Math.sin(t/2)>3.26)lo=t;else hi=t;
  }
  const r=.5/Math.sin(hi/2),cx=-.42+r*Math.cos(count*hi/2);
  const arc=i=>[cx-r*Math.cos((i-count/2)*hi),r*Math.sin((i-count/2)*hi),0];
  for(let i=0;i<count;i++)edge(arc(i),arc(i+1));
 }
 for(const s of [-1,1]){
  for(let x=-9;x<9;x++)edge([x,6*s,0],[x+1,6*s,0],false);
  for(let y=-6;y<6;y++)edge([9*s,y,0],[9*s,y+1,0],false);
 }
 // F(q) = midpoint + R (q + [0,6,0]) / 18 in unshifted coordinates.
 // Put the fixed point of the first star edge at the flight origin.
 const child=(l,q)=>add(l.p,transform(l.axes,add(q,[0,6,0])),1/B);
 let anchor=[0,0,0];
 for(let k=0;k<16;k++)anchor=child(lines[0],anchor);
 for(const l of lines){
  l.origin=add(child(l,anchor),anchor,-1);
  l.p=add(l.p,anchor,-1);
 }
 let eye,stack,start,gpu,radial;
 function frame(axes){
  return lines.map(l=>({origin:transform(axes,l.origin),p:transform(axes,l.p),axes:l.axes.map(v=>transform(axes,v)),white:l.white}));
 }
 function locate(){
  while(level && len(eye)>.76*B){
   const {origin}=stack.pop();
   stack[level-1].cells=frame(stack[level-1].axes);
   eye=add(origin,eye,1/B);level--;
  }
  const cells=stack[level].cells;
  // A ray aimed precisely through the fixed point must stay on that branch
  // even where neighbouring perpendicular flags overlap its bounding sphere.
  if(radial){
   const radius=len(eye);
   if(radius<.68){
    const axes=cells[0].axes;
    eye=mul(eye,B);
    stack[level].cells=null;
    stack.push({line:lines[0],origin:[0,0,0],axes,cells:frame(axes)});level++;
    return locate();
   }
   clearance=radius;return;
  }
  let nearest,d=Infinity;
  for(const c of cells){
   const dist=len(add(eye,c.origin,-1));
   if(dist<d){d=dist;nearest=c}
  }
  if(d<.68){
   eye=mul(add(eye,nearest.origin,-1),B);
   stack[level].cells=null;
   stack.push({line:lines[cells.indexOf(nearest)],origin:nearest.origin,axes:nearest.axes,cells:frame(nearest.axes)});level++;
   return locate();
  }
  // At the transition both frames use the same radial speed.
  const r=len(eye),blend=clamp((r-10)/(B*.68-10),0,1);
  clearance=d+(r-d)*blend;
 }
 function init(){
  radial=true;level=0;stack=[{axes:identity,cells:frame(identity)}];
  front=[0,0,-1];right=unit(cross(front,[0,1,0]));up=cross(right,front);
  eye=mul(front,-Math.max(21,24*innerHeight/innerWidth));
  locate();start=clearance;
 }
 function travel(dir,delta){
  while(delta>0){
   const step=Math.min(delta,.012);
   // Preserve a radial trajectory through the fixed point at every scale.
   const along=dot(eye,dir),dist=clearance*step;
   if(len(add(eye,dir,-along))>=1e-12*clearance)radial=false;
   eye=radial
    ?mul(dir,along+dist):add(eye,dir,dist);
   locate();delta-=step;
  }
 }
 function orbit(axis,angle){
  const c=Math.cos(angle),s=Math.sin(angle);
  const spin=v=>add(add(mul(v,c),cross(axis,v),s),axis,dot(axis,v)*(1-c));
  eye=spin(eye);front=unit(spin(front));right=unit(spin(right));up=unit(cross(right,front));
  locate();
 }
 function collect(w,h){
  const data=[],px=h*fov/2,near=.002*clearance;
  // Project in each flag's local basis. All 96 children of the current
  // flag are drawn, even when seen exactly edge-on. Only unresolved
  // descendants use their shared edge as a subpixel approximation.
  function visit(axes,center,size,ink,skip,force){
   const cx=dot(center,right),cy=dot(center,up),cz=dot(center,front);
   const rx=axes.map(v=>dot(v,right)*size),ry=axes.map(v=>dot(v,up)*size),rz=axes.map(v=>dot(v,front)*size);
   const span=px*size*B/Math.max(near,len(center));
   const facing=Math.abs(dot(axes[2],center))/Math.max(near,len(center));
   const detail=clamp((span*540/h-28)/72+.65*facing,0,1);
   const energy=(.18+.62*Math.sqrt(facing))*clamp(span/48,.62,1);
   for(const l of lines){
    if(l===skip)continue;
    const depth=cz+dot(rz,l.p),x=cx+dot(rx,l.p),y=cy+dot(ry,l.p);
    if(depth<-size || Math.abs(x)*px>w*.5*depth+(w+px)*size ||
       Math.abs(y)*px>h*.5*depth+(h+px)*size)continue;
    const white=ink+(Number(l.white)-ink)*detail;
    const pixels=px*size/Math.max(near,Math.hypot(x,y,depth));
    if(force || (pixels>16 && size>clearance/90)){
     const origin=add(center,transform(axes,l.origin),size);
     visit(l.axes.map(v=>transform(axes,v)),origin,size/B,white,null,false);
     continue;
    }
    const tangent=l.axes[0],dz=dot(rz,tangent);
    let a=-.5,b=.5;
    if(depth-Math.abs(dz)*.5<near){
     if(depth+Math.abs(dz)*.5<=near)continue;
     if(dz>0)a=(near-depth)/dz;else b=(near-depth)/dz;
    }
    const dx=dot(rx,tangent),dy=dot(ry,tangent);
    const pa=px/(depth+a*dz),pb=px/(depth+b*dz);
    data.push((x+a*dx)*pa,(y+a*dy)*pa,(x+b*dx)*pb,(y+b*dy)*pb,
     white,energy,pixels,depth/clearance);
   }
  }
  let center=mul(eye,-1),size=1;
  for(let i=level;i>=Math.max(0,level-2);i--){
   const next=stack[i+1];
   visit(stack[i].axes,center,size,0,next?.line,i===level);
   size*=B;
   if(i)center=add(center,stack[i].origin,-size);
  }
  return new Float32Array(data);
 }
 function setup(){
  const points=iceProgram(`/*axisVertex*/`,`/*axisInk*/`);
  const resolve=iceProgram(`#version 300 es
  void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`,`/*axisLight*/`);
  const vao=gl.createVertexArray(),instances=gl.createBuffer();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,instances);
  for(let i=0;i<2;i++){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);
   gl.vertexAttribDivisor(i,1);
  }
  gl.bindVertexArray(null);
  return {vao,instances,points,resolve,tex:gl.createTexture(),fb:gl.createFramebuffer()};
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
  gl.uniform2f(u.res,w,h);gl.uniform2fv(u.jitter,sampleOffsets[pass]);
  const batch=collect(w,h);
  gl.bufferData(gl.ARRAY_BUFFER,batch,gl.DYNAMIC_DRAW);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,batch.length/8);
  gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,sceneTarget);
  gl.useProgram(resolve.p);gl.uniform1i(resolve.u.tintMap,0);
  gl.uniform2f(resolve.u.res,w,h);sendPalette(resolve.u);
  if(pass){gl.blendColor(0,0,0,1/(pass+1));gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA)}
  else gl.disable(gl.BLEND);
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.disable(gl.BLEND);gl.bindTexture(gl.TEXTURE_2D,null);gl.useProgram(program);
 }
 // Expose fresh coordinates for checking the shared edge after rebasing.
 function sharedEdges(){
  const bottom=lines.filter(l=>!l.white && Math.abs(l.p[1]+anchor[1]+6)<1e-9);
  return lines.map(l=>{
   const ends=[-.5,.5].map(t=>add(l.p,l.axes[0],t));
   const segments=bottom.map(b=>[-.5,.5].map(t=>
    add(l.origin,transform(l.axes,add(b.p,b.axes[0],t)),1/B)));
   return {ends,segments,normal:l.axes[2]};
  });
 }
 return {init,render,travel,base:B,initial:()=>start,orbit,sharedEdges};
})();



