// All maps accumulate unprocessed samples into one RGBA8 surface. Resolve
// into the canvas without ever feeding bloom back into the next sample.
let sceneTarget=null;
const atmosphere=(()=>{
 const master=document.getElementById('airEnabled');
 const sliders=[...document.querySelectorAll('#airOptions input[type=range]')];
 const amount=sliders.map(input=>Number(input.value)/100);
 const offset=[0,0,0];
 let gpu;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 reduced.addEventListener('change',refresh);
 let idle=null,timer=0;
 function animated(){
  return quality!==3 && quality!==1 && !reduced.matches && master.checked && amount[4]>0;
 }
 function stop(){
  clearTimeout(timer);idle=null;
 }
 // The resolved RGB and depth stay on the GPU. Restore the small point
 // footprints before adding new light, so overlapping halos never accumulate.
 function pulse(){
  if(!idle||document.hidden||!animated())return;
  const {p,u}=gpu.dust;
  gl.useProgram(p);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,idle.tex);
  gl.uniform2f(u.res,canvas.width,canvas.height);gl.uniform1f(u.fov,fov);
  gl.uniform3fv(u.offset,offset);gl.uniform1i(u.palette,palette);
  gl.uniformMatrix3fv(u.cam,false,[...right,...up,...front]);
  gl.uniform1i(u.particles,1);gl.uniform1f(u.seconds,performance.now()*.001);
  const count=Math.round(1600*amount[4]);
  gl.uniform1i(u.mode,3);gl.drawArrays(gl.POINTS,0,Math.ceil(count/5));
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  gl.uniform1i(u.mode,2);gl.drawArrays(gl.POINTS,0,Math.ceil(count/5));
  gl.disable(gl.BLEND);gl.bindTexture(gl.TEXTURE_2D,null);gl.useProgram(program);
  timer=setTimeout(pulse,100);
 }
 function showStill(target){
  stop();idle=target;
  const w=canvas.width,h=canvas.height;
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,target.fb);
  gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);
  pulse();
 }
 document.addEventListener('visibilitychange',()=>{
  clearTimeout(timer);
  if(!document.hidden && idle)pulse();
 });
 function key(){return master.checked && amount.some(Boolean)?amount.join(','):'off'}
 // Only a fully accumulated, current colour/depth surface is reusable.
 // Camera, world, palette, size and quality changes all call invalidate().
 let ready=false,scattered=false;
 function discard(){ready=false}
 function refresh(){
  if(!ready){invalidate();return}
  stop();homePose=false;changed=true;wake();
 }
 function recompose(){
  if(!ready)return false;
  const {w,h,scene}=gpu;
  if(canvas.width!==w || canvas.height!==h)return false;
  if(key()==='off'){
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,scene.fb);
   gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);
  }else draw(null,w,h,0,true);
  return true;
 }
 function update(){
  document.getElementById('airStatus').textContent=(key()==='off'?'Kapalı':'Açık')+' · V';
  refresh();
 }
 master.onchange=update;
 sliders.forEach((input,i)=>{
  input.oninput=()=>{
   amount[i]=Number(input.value)/100;
   input.previousElementSibling.value='%'+input.value;
   master.checked=true;
   update();
  };
 });
 function toggle(){
  if(!amount.some(Boolean)){
   sliders.forEach((input,i)=>{
    input.value=input.defaultValue;
    amount[i]=Number(input.value)/100;
    input.previousElementSibling.value='%'+input.value;
   });
   master.checked=true;
  }else master.checked=!master.checked;
  update();
 }
 function travel(move){
  // Keep the dust field periodic when changing fractal charts.
  for(let i=0;i<3;i++)offset[i]=(offset[i]+move[i]*.55)%10;
 }
 const triangle=`#version 300 es
 void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`;
 function makePass(f,v=triangle){
  return iceProgram(v,f,['lightDir','amount','offset','airMap','halfRes','particles','mode','seconds','fastAir']);
 }
 function surface(mips){
  const fb=gl.createFramebuffer(),tex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mips?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
  return {fb,tex};
 }
 function resize(target,w,h){
  gl.bindTexture(gl.TEXTURE_2D,target.tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.bindTexture(gl.TEXTURE_2D,null);
 }
 function draw(renderScene,w,h,pass,settled){
  stop();
  const reuse=renderScene===null;
  if(!reuse)discard();
  const moving=!reuse && changed && !pass && (canFly() || dragging);
  if((moving && quality===3) || key()==='off'){renderScene(w,h,pass);return}
  gl.activeTexture(gl.TEXTURE0);
  if(!gpu)gpu={
   scatter:makePass(`/*scatter*/`),
   composite:makePass(`/*composite*/`),
   dust:makePass(`/*dustFrag*/`,`/*dustVertex*/`),
   scene:surface(false),air:surface(true)
  };
  const {scatter,composite,dust,scene,air}=gpu;
  let target=null;
  if(settled && animated()){
   const slot=homePose?'home':'still';
   target=gpu[slot]??=surface(false);
   if(target.w!==w||target.h!==h){
    resize(target,w,h);target.w=w;target.h=h;
   }
  }
  const sw=Math.ceil(w/2),sh=Math.ceil(h/2);
  if(gpu.w!==w||gpu.h!==h){
   resize(scene,w,h);resize(air,sw,sh);
   gpu.w=w;gpu.h=h;
  }
  if(!reuse){
   sceneTarget=scene.fb;
   gl.bindFramebuffer(gl.FRAMEBUFFER,sceneTarget);
   renderScene(w,h,pass);
   sceneTarget=null;
  }
  // Retain the accumulated samples, present only the centre and complete pairs.
  if(pass>0 && pass%2 && !settled && map!==1){
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);
   gl.disable(gl.BLEND);gl.useProgram(program);
   return;
  }
  gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);

  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,scene.tex);
  function use({p,u}){
   gl.useProgram(p);
   gl.uniform2f(u.res,w,h);gl.uniform1f(u.fov,fov);
   gl.uniform1i(u.tintMap,0);gl.uniform1i(u.airMap,1);
   gl.uniform4fv(u.amount,amount,0,4);
   gl.uniform1i(u.fastAir,+(moving && quality!==2));
  }
  // Scatter depends on whether light is enabled, not its final intensity.
  const rebuild=!reuse || scattered!==(amount[0]>0);
  if(rebuild){
   gl.bindFramebuffer(gl.FRAMEBUFFER,air.fb);
   gl.viewport(0,0,sw,sh);
   use(scatter);
   gl.uniform2f(scatter.u.halfRes,sw,sh);
   // The two tunnel maps already emit light along their world axes.
   // Blend between them continuously as the camera rotates.
   let light=[-.62,.72,.48];
   if(worlds[map].key==='kleinian'||worlds[map].key==='bakir'){
    const axis=unit(front.map(x=>x**7));
    light=[dot(axis,right),dot(axis,up),dot(axis,front)];
   }
   gl.uniform3fv(scatter.u.lightDir,light);
   gl.drawArrays(gl.TRIANGLES,0,3);
   scattered=amount[0]>0;
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,target?.fb??null);gl.viewport(0,0,w,h);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,air.tex);
  if(rebuild)gl.generateMipmap(gl.TEXTURE_2D);
  use(composite);gl.drawArrays(gl.TRIANGLES,0,3);
  const particleCount=Math.round(1600*amount[4]);
  if(amount[3] || particleCount){
   use(dust);gl.uniform3fv(dust.u.offset,offset);
   gl.uniformMatrix3fv(dust.u.cam,false,[...right,...up,...front]);
   gl.uniform1i(dust.u.palette,palette);
   gl.uniform1i(dust.u.mode,target?1:0);
   gl.uniform1f(dust.u.seconds,animated()?performance.now()*.001:-1);
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
   const grains=5200;
   if(amount[3]){
    gl.uniform1i(dust.u.particles,0);
    gl.drawArrays(gl.POINTS,0,grains);
   }
   if(particleCount){
    // Adding points leaves the positions of the existing ones unchanged.
    gl.uniform1i(dust.u.particles,1);
    gl.drawArrays(gl.POINTS,grains,particleCount);
   }
   gl.disable(gl.BLEND);
  }
  gl.bindTexture(gl.TEXTURE_2D,null);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,null);
  gl.useProgram(program);
  ready=settled;
  if(target){
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);
   showStill(target);
  }
 }
 // Transfer ownership to the bounded home cache. The next render must
 // allocate a different surface so it cannot overwrite a stored frame.
 function takeHome(){
  if(!idle || idle!==gpu.home)return null;
  gpu.home=null;
  return idle;
 }
 return {draw,travel,discard,recompose,takeHome,reset:()=>offset.fill(0),key,toggle,animated,stop,showStill,get idle(){return idle}};
})();
