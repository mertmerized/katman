// Carambollage, Torsten Stier (taurus arts), CC BY-SA 4.0.
// https://www.imaginary.org/tr/node/2364 — adaptation for free flight.
// A fixed-point reference orbit keeps the 22 Amazing Surf folds intact.
// Only the expanding Julia tail needs extra iterations as we approach it.
const caEye=[.625446326708383,1.43932400411404,1.08615159733262];
const caAim=[-.127663405813447,.266872639193013,.369266883299123];
const caTop=[-.246300459456469,-.385501647331262,.889226947171764];
const caBasis=[[1,0,0],[0,1,0],[0,0,1]];
let caCoord,caBits,caOne,caBox,caJulia,caShift,caCenter,caBounds,caStart,caGPU;
function caPrecision(bits){
 const shift=BigInt(bits-caBits);
 caCoord=caCoord.map(x=>x<<shift);
 caBits=bits;caOne=1n<<BigInt(bits);
 caBox=985n*caOne/1000n;caJulia=11n*caOne/10n;
 caShift=9n*caOne/4000n;caCenter=5n*caShift;
 caBounds=[143191724840567n*caOne/100000000000000n,31n*caOne/20n,-5n*caOne/32n];
}
function caNumber(x,zoom=0){
 const shift=Math.max(0,caBits-zoom-120);
 return Number(x>>BigInt(shift))*2**(shift+zoom-caBits);
}
function caClip(){
 return [caCoord[1]-caBounds[0],caCoord[2]-caBounds[1],caBounds[2]-caCoord[2]].map(x=>caNumber(x,level));
}
function caFold(x,b){return x>b?2n*b-x:x< -b?-2n*b-x:x}
// Each move and precision change replaces caCoord. Looking around, changing
// colours and refining a still share the same costly fixed-point transform.
let caView,caTail;
// In the invariant box the Julia tail is affine until a fold changes.
// Store a single reference path. Never chain approximations or use them
// for clearance. A failed bound always falls back to the fixed-point orbit.
function caReuseTail(i,x,y,z,log,logRadius,axes,bend,tone){
 const t=caTail;
 if(!t || t.bits!==caBits || i!==t.i || log!==t.log ||
    logRadius+t.last>=-11 || logRadius+t.end< -11)return;
 const scale=2**(t.steps*Math.log2(1.2)-level);
 const dx=caNumber(x-t.x,level)*scale,dy=caNumber(y-t.y,level)*scale;
 const dz=caNumber(z-t.z,level)*scale;
 // Margin is measured at the output of the tail. Keep a guard for
 // fixed-point division and conversion to double precision.
 if(!(Math.max(Math.abs(dx),Math.abs(dy))+1e-9<t.margin && Math.abs(dz)<.25))return;
 const origin=[t.origin[0]+t.sx*dx,t.origin[1]+t.sy*dy,t.origin[2]+dz];
 for(const e of axes){e[0]*=t.sx;e[1]*=t.sy}
 return {origin,radius:2**(logRadius+t.end),axes,bend:mul(bend,1.2**(-t.steps)),tone,remaining:0,inv:2**(-t.end)};
}
function caOrbit(forView=false){
 if(!forView)return caTrace(false);
 if(!caView || caView.coord!==caCoord || caView.level!==level || caView.gap!==clearance){
  caView={coord:caCoord,level,gap:clearance,transform:caTrace(true)};
 }
 return caView.transform;
}
function caTrace(forView,reuse=true){
 let tail;
 let [x,y,z]=caCoord,log=0,axes=forView?caBasis.map(e=>e.slice()):null,bend=[0,0,0],tone=0;
 const unit2=caOne*caOne;
 const lower=(22n*caOne+24n)/25n,upper=33n*caOne/25n;
 let outside=false;
 // Past the first 22 folds, even the slowest branch expands by 6/5.
 // Stop as soon as the tail can never invert again (|z| >= 1).
 const stop=22+Math.ceil((level+39)/Math.log2(1.2));
 const logRadius=forView?Math.log2(clearance)-level:0;
 for(let i=0;i<stop;i++){
  if(forView && (logRadius+log>=-11 || (i>=22 && (z>=caOne||z<=-caOne)))){
   const origin=[caNumber(x),caNumber(y),caNumber(z)];
   if(tail && Math.abs(origin[2])<.5 && tail.margin>1e-9)
    caTail={...tail,origin,steps:i-tail.i,end:log};
   return {origin,radius:2**(logRadius+log),
     axes,bend,tone,remaining:Math.max(0,22-i),inv:2**(-log)};
  }
  if(i>=22 && (z>=caOne||z<=-caOne))break;
  // With both folded coordinates in [0.88,1.32] in absolute value,
  // the whole future orbit stays outside the unit sphere.
  if(i>=22 && !outside){
   const a=x<0n?-x:x,h=y<0n?-y:y;
   outside=a>=lower && a<=upper && h>=lower && h<=upper;
   if(outside && forView && reuse && level>32 && caBits-level>=64){
    const cached=caReuseTail(i,x,y,z,log,logRadius,axes,bend,tone);
    if(cached)return cached;
    tail={x,y,z,i,log,bits:caBits,sx:1,sy:1,margin:1};
   }
   if(outside && !forView){
    const zoom=Math.floor(level-log);
    return Math.abs(caNumber(z-caCenter,zoom))*2**(level-log-zoom);
   }
  }
  const first=i<22,b=first?caBox:caJulia;
  const xx=caFold(x,b),yy=caFold(y,b);
  if(tail){
   // Propagate the distance to every intervening reflection plane.
   const dx=Math.abs(Math.abs(caNumber(x))-1.1),dy=Math.abs(Math.abs(caNumber(y))-1.1);
   tail.margin=1.2*Math.min(tail.margin,dx-1e-14,dy-1e-14);
   tail.last=log;
   if(xx!==x)tail.sx*=-1;
   if(yy!==y)tail.sy*=-1;
  }
  if(forView && (xx!==x||yy!==y)){
   for(let j=0;j<3;j++){
    if(xx!==x)axes[j][0]=-axes[j][0];
    if(yy!==y)axes[j][1]=-axes[j][1];
   }
  }
  x=xx;y=yy;
  const r2=outside?unit2:x*x+y*y+z*z;
  const num=first?1n:6n,den=first?1n:5n;
  if(r2<unit2 && r2>0n){
   const v=[caNumber(x),caNumber(y),caNumber(z)];
   const q=dot(v,v);
   if(forView){
    bend=axes.map((e,j)=>bend[j]*q+dot(e,v));
    axes=axes.map(e=>add(e,v,-2*dot(e,v)/q));
   }
   log-=Math.log2(q);
   const a=unit2*num,d=r2*den;
   x=x*a/d;y=y*a/d;z=z*a/d;
  }else if(!first){
   x=x*num/den;y=y*num/den;z=z*num/den;
  }
  if(first){
   [x,z]=[z,-x];
   if(forView)axes=axes.map(e=>[e[2],e[1],-e[0]]);
   if(i===21 && forView)tone=.37*Math.log1p(10*2**-log)+.085*Math.sin(4*caNumber(x)+2*caNumber(y))+.06*Math.cos(6*caNumber(y))+.116;
  }else{
   z-=caShift;log+=Math.log2(1.2);
   if(forView)for(let j=0;j<3;j++)bend[j]*=1/1.2;
  }
 }
 // Beyond the inversion sphere, z -> 1.2 z - .00225 has fixed height .01125.
 return Math.abs(caNumber(z-caCenter))*2**(level-log);
}
function caLocate(previous=0,step=0){
 let gap=Math.max(caOrbit(),...caClip());
 if(previous)gap=Math.max(previous-1.6*step,Math.min(previous+1.6*step,gap));
 clearance=gap;
 if(clearance<.0625 || (level>0 && clearance>1)){
  const next=Math.max(0,level-Math.floor(Math.log2(clearance))-2);
  clearance*=2**(next-level);level=next;
  if(caBits-level<68 || (caBits>112 && caBits-level>144))
   caPrecision(Math.max(112,Math.ceil((level+80)/32)*32));
 }
}
function initCarambollage(){
 level=0;caBits=0;caCoord=[0n,0n,0n];caPrecision(112);
 caCoord=caEye.map(v=>BigInt(Math.round(v*2**52))<<60n);
 front=unit(add(caAim,caEye,-1));right=unit(cross(front,caTop));up=cross(right,front);
 caLocate();caStart=clearance*2**(-level);
}
function travelCarambollage(dir,delta){
 const steps=Math.ceil(delta/.055);
 for(let i=0;i<steps;i++){
  const step=Math.min(clearance,4)*delta/steps;
  caCoord=caCoord.map((x,j)=>x+(BigInt(Math.round(dir[j]*step*2**60))<<BigInt(caBits-level-60)));
  caLocate(clearance,step);
 }
}
function renderCarambollage(width,height,sample=0){
 if(!caGPU){
  caGPU=iceProgram(`#version 300 es
  void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`,`/*carambollage*/`);
  for(const name of ['eye','bend','axes','radius','remain','weight','tone','bounds','depth','moving'])
   caGPU.u[name]=gl.getUniformLocation(caGPU.p,name);
 }
 const {u,p}=caGPU,v=caOrbit(true);
 gl.bindFramebuffer(gl.FRAMEBUFFER,sceneTarget);gl.bindVertexArray(null);gl.useProgram(p);
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
 gl.viewport(0,0,width,height);
 gl.uniformMatrix3fv(u.axes,false,v.axes.flat());gl.uniform3fv(u.eye,v.origin);
 gl.uniform3fv(u.bend,v.bend);gl.uniform1f(u.radius,v.radius);
 gl.uniform1i(u.remain,v.remaining);gl.uniform1f(u.weight,v.inv);gl.uniform1f(u.tone,v.tone);
 gl.uniform3fv(u.bounds,caClip().map(x=>Math.max(-1e6,Math.min(1e6,x/clearance))));
 gl.uniform1f(u.depth,level-Math.log2(clearance));gl.uniform1i(u.moving,+(sample===0&&changed));
 gl.uniformMatrix3fv(u.cam,false,[...right,...up,...front]);
 gl.uniform2f(u.res,width,height);gl.uniform1f(u.fov,fov);sendPalette(u);
 const jitter=sampleOffsets;
 gl.uniform2fv(u.jitter,jitter[sample]);gl.disable(gl.DEPTH_TEST);
 if(sample){gl.enable(gl.BLEND);gl.blendColor(0,0,0,1/(sample+1));gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);}
 else gl.disable(gl.BLEND);
 gl.drawArrays(gl.TRIANGLES,0,3);
 gl.disable(gl.BLEND);gl.useProgram(program);
}
