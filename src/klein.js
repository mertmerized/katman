// Cubic reflection group: the six planes at unit distance meet an
// inversion sphere of radius sec(pi/n) at angle pi/n.
function kleinOrder(n){
 kPower=1/(Math.cos(Math.PI/n)**2);
 kRadius=Math.sqrt(3-kPower);
}
let kPower=4/3, kRadius=Math.sqrt(3-kPower);
// Katman pilot. Keep the original 600 px drawing independent of WebGL
// resolution and progressive sampling. Only the active map shows it.
const kPilot=(()=>{
 const pilot=document.getElementById('pilot'),ctx=pilot.getContext('2d');
 let motion=0,lean=0,turn=0,time=0;
// Project a small articulated luminous figure, with independent shoulders, hips and knees.
function figure(t){
 // The on-screen pilot is typically 150 CSS pixels. Keep full size for stills.
 const size=time?Math.min(600,Math.max(240,Math.ceil(innerHeight*.21*devicePixelRatio/64)*64)):600;
 if(pilot.width!==size)pilot.width=pilot.height=size;
 const c=ctx,walk=Math.sin(t*2.8),glide=motion;
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,size,size);c.scale(size/600,size/600);c.translate(300,300+Math.sin(t*1.7)*4);c.rotate(lean);c.scale(1.06,1.06);
 const g=c.createRadialGradient(0,0,0,0,0,156);
 g.addColorStop(0,'rgba(255,255,255,.85)');g.addColorStop(.23,'rgba(173,221,255,.29)');g.addColorStop(.58,'rgba(136,198,255,.07)');g.addColorStop(1,'rgba(108,173,255,0)');
 c.fillStyle=g;c.fillRect(-160,-160,320,320);
 let ang=glide*.84,co=Math.cos(ang),si=Math.sin(ang);
 function project([x,y,z]){
  const k=670/(670-y*si-z*co);
  return [x*k,(y*co-z*si)*k];
 }
 c.lineCap='round';c.lineJoin='round';c.shadowColor='#a8e1ff';c.shadowBlur=13*size/600;
 function bone(a,b,r,col){
  c.beginPath();c.moveTo(...project(a));c.lineTo(...project(b));c.strokeStyle=col;c.lineWidth=r;c.stroke();
 }
 const white='#fffefa',blue='#d0ecff';
 for(let side of [-1,1]){
  const sw=side*walk,hip=[side*7,2,0],knee=[side*9,29,4+sw*4+glide*5],ankle=[side*(11+glide*4),54,12+sw*6+glide*8];
  const shoulder=[side*13,-34,0],elbow=[side*(20+glide*9),-15,4+sw*3],hand=[side*(24+glide*17+sw*2),4,6+glide*9];
  bone(hip,knee,11,blue);bone(knee,ankle,7.5,'#b1d2f5');bone(ankle,[ankle[0],61,ankle[2]-4],6,'#d8edff');
  bone(shoulder,elbow,8.7,white);bone(elbow,hand,6,blue);
 }
 bone([0,-34,0],[0,1,0],21,white);bone([-10,-33,0],[10,-33,0],14,white);
 bone([0,-48,0],[0,-54,0],17,white);
}

 function reset(){
  motion=lean=turn=time=0;
  figure(0);
 }
 function steer(yaw,pitch,roll){
  turn=clamp(turn+2*yaw+roll,-.45,.45);
 }
 function update(dt,move){
  if(!move && !motion && !lean && !turn && !time)return false;
  const distance=move?len(move):0;
  const rate=3.8*distance/(1.68*dt);
  const x=distance?dot(move,right)/distance:0;
  const ease=1-Math.exp(-dt*8);
  const glide=Math.min(1,rate/3.8);
  motion+=(Math.min(1,.35*glide+rate*.14)-motion)*ease;
  lean+=(x*.31*glide+turn-lean)*ease;
  turn*=1-ease;
  if(!distance && Math.max(motion,Math.abs(lean),Math.abs(turn))<.004){
   reset();return false;
  }
  time+=dt;
  figure(time);
  return true;
 }
 function composite(scene){
  if(pilot.hidden)return scene;
  const copy=document.createElement('canvas');
  copy.width=scene.width;copy.height=scene.height;
  const c=copy.getContext('2d');
  c.drawImage(scene,0,0);
  const pulseLayer=document.getElementById('pulse');
  if(!pulseLayer.hidden){
   c.globalCompositeOperation='screen';
   c.drawImage(pulseLayer,0,0,copy.width,copy.height);
   c.globalCompositeOperation='source-over';
  }
  const r=pilot.getBoundingClientRect(),sx=copy.width/innerWidth,sy=copy.height/innerHeight;
  c.imageSmoothingQuality='high';
  c.drawImage(pilot,r.x*sx,r.y*sy,r.width*sx,r.height*sy);
  return copy;
 }
 // Standing height from head to toe in the 600-unit drawing.
 return {get height(){return pilot.getBoundingClientRect().height*(54+8.5+61+3)*1.06/600},pilot,reset,steer,update,composite,get lean(){return lean},get motion(){return motion}};
})();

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
 const jitter=sampleOffsets[sample];
 gl.uniform2fv(u.jitter,jitter);gl.disable(gl.DEPTH_TEST);
 if(sample){gl.enable(gl.BLEND);gl.blendColor(0,0,0,1/(sample+1));gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);}
 else gl.disable(gl.BLEND);
 gl.drawArrays(gl.TRIANGLES,0,3);
 gl.disable(gl.BLEND);gl.useProgram(program);
}
