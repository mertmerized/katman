const canvas=document.querySelector('canvas');
const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true});
if(!gl){document.body.innerHTML='<p style="padding:3em">WebGL 2 kullanılamıyor. Tarayıcının grafik hızlandırmasını etkinleştirip sayfayı yeniden aç.</p>';throw Error("WebGL 2");}
const sampleOffsets=[[0,0],[-.36,.12],[.36,-.12],[-.12,-.36],[.12,.36],[-.34,-.34],[.34,.34],[-.34,.34],[.34,-.34]];
let program=null;
const U={};
function initCaveProgram(){
 program=gl.createProgram();
function compile(type,src){
 const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
 gl.attachShader(program,s);
}
compile(gl.VERTEX_SHADER,`#version 300 es
void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`);
compile(gl.FRAGMENT_SHADER,`/*shader*/`);
gl.linkProgram(program);
if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
gl.useProgram(program);
const count=gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);
for(let i=0;i<count;i++){
 const name=gl.getActiveUniform(program,i).name.replace('[0]','');
 U[name]=gl.getUniformLocation(program,name);
}
}
// Keep the 2D stick and other variable-size inputs on the generic path.
const dot=(a,b)=>a.length===3?a[0]*b[0]+a[1]*b[1]+a[2]*b[2]:a.reduce((s,v,i)=>s+v*b[i],0);
const add=(a,b,k=1)=>a.length===3?[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]:a.map((v,i)=>v+b[i]*k);
const mul=(a,s)=>a.length===3?[a[0]*s,a[1]*s,a[2]*s]:a.map(x=>x*s);
const len=a=>Math.hypot(...a),unit=a=>mul(a,1/len(a)),cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const wrap=x=>x-Math.floor(x+.5);
const mod=(n,m)=>((n+m/2n)%m+m)%m-m/2n;
let R=348, T=230, palette=0, fov=1.44;
let level,origin,local,clearance,base,roots,old,front,up,right;
function init(p=[-.048,-.052,.22],v=[.127,.077,-1]){
 parents.clear();level=0;origin=[0n,0n,0n];local=p;front=unit(v);right=unit(cross(front,[0,1,0]));up=cross(right,front);cache();locate();
}
// x = (origin + local) * 3^(-level), with the top lattice periodic.
const parents=new Map();
let farOld=[];
const ratioBig=(n,d)=>Number((n<<54n)/d)/18014398509481984;
// Top layer is periodic. We keep only a small local displacement in floats.
// An ancestor too far from a parent cell cannot affect any view in its children.
function cache(){
 let span=3n**BigInt(Math.min(level,5));
 base=Number(span);roots=origin.map(n=>Number(mod(n,span)));
 old=[];farOld=[];
 if(level<6)return;
 let ancestor=level-1, grid=3n, previous;
 while(ancestor>=6){
  const entry=parents.get(ancestor);
  if(entry && entry.r===R && entry.t===T && origin.every((n,i)=>{
   const diff=n-entry.anchor[i]*grid;
   return diff>=-2n*grid && diff<=2n*grid;
  })){previous=entry;break}
  ancestor--;grid*=3n;
 }
 function evaluate(j,axes){
  const factor=3n**BigInt(j);
  const c=origin.map(n=>mod(n,factor));
  const sum=dotBig(c);
  for(let axis=0;axis<4;axis++){
   if(!(axes&(1<<axis)))continue;
   const r=BigInt(axis===3?R:T)*factor;
   const l2=axis===3?sum:sum-c[axis]*c[axis];
   // Expand (r^2-|c+x|^2)/(2r) around x=0. The constant's cancellation
   // occurs in integers, even when the sphere is thousands of levels old.
   const residual=r*r-1000000n*l2;
   if(residual < -2n*r*33000n-33000n**2n)continue;
   const d=ratioBig(residual,2000n*r);
   const normal=c.map((n,i)=>i===axis?0:ratioBig(-n*1000n,r));
   const inv=500/Number(r);
   old.push({j,axis,d,normal,inv});
  }
 }
 for(let j=6;j<=(previous?level-ancestor+5:level);j++)evaluate(j,15);
 if(previous)for(const o of previous.near)evaluate(level-ancestor+o.j,1<<o.axis);
 // A second, coarser frame extends the view back across the parent chambers.
 const coarse=parents.get(level-5);
 if(coarse && level>=11){
  const parentPos=origin.map(n=>(n-mod(n,243n))/243n);
  const delta=parentPos.map((n,i)=>Number(n-coarse.anchor[i]));
  if(delta.every(x=>Math.abs(x)<=2)){
   farOld=coarse.shapes.map(o=>{
    const v=delta.map((x,i)=>i===o.axis?0:x);
    return {...o,d:o.d+dot(o.normal,v)-o.inv*dot(v,v),normal:add(o.normal,v,-2*o.inv)};
   });
  }else{
   // Refresh the remote parent when traveling across many cells at constant depth.
   const saved=[origin,level,base,roots,old];
   origin=parentPos;level-=5;cache();farOld=old;
   [origin,level,base,roots,old]=saved;
  }
 }
 parents.set(level,{shapes:old,anchor:origin.slice(),near:old.map(({j,axis})=>({j,axis})),r:R,t:T});
}
function dotBig(v){return v[0]**2n+v[1]**2n+v[2]**2n}
function older(p){
 let d=-1e5;
 for(const o of old)d=Math.max(d,o.d+dot(o.normal,p)-o.inv*(dot(p,p)-(o.axis<3?p[o.axis]**2:0)));
 return d;
}
function field(p){
 let d=older(p),period=base;
 let q=add(roots,p);
 for(let i=0;i<15;i++){
  q=q.map(a=>wrap(a/period)*period);
  const [x,y,z]=q.map(Math.abs).sort((a,b)=>a-b);
  d=Math.max(d,R*.001*period-Math.hypot(x,y,z),T*.001*period-Math.hypot(x,y));
  period/=3;
  if(d>=R*.001*period)break;
 }
 return d;
}
function shift(dirty=false){
 for(let i=0;i<3;i++){
  const carry=Math.floor(local[i]+.5);
  if(carry){origin[i]+=BigInt(carry);local[i]-=carry;dirty=true;}
 }
 if(dirty)cache();
}
function locate(){
 shift();
 for(let i=0;i<32;i++){
  clearance=field(local);
  if(clearance<.057){
   level++;origin=origin.map(n=>3n*n);local=mul(local,3);
  }else if(level>0 && clearance>.205){
   level--;local=local.map((x,i)=>(x+Number(mod(origin[i],3n)))/3);
   origin=origin.map(n=>(n-mod(n,3n))/3n);
  }else return;
  shift(true);
 }
}
// Every substep stays strictly inside a known empty ball.
function travel(dir,delta){
 const steps=Math.ceil(delta/.065);
 for(let i=0;i<steps;i++){
  local=add(local,dir,delta/steps*clearance);locate();
 }
}
function sendView(prefix,pos,radius,width,root,shapes){
 gl.uniform1f(U[prefix+"Scale"],radius);gl.uniform1f(U[prefix+"Period"],width);
 gl.uniform3fv(U[prefix+"Offset"],add(pos,root));
 let data=[];
 for(let o of shapes){
  let p=pos.map((x,i)=>i==o.axis?0:x);
  let d=o.d+dot(o.normal,p)-o.inv*dot(p,p);
  if(d< -(prefix==="far"?30000:140)*radius)continue;
  data.push([...add(o.normal,p,-2*o.inv),d/radius,o.inv*radius,...[0,1,2].map(i=>+(o.axis!==i))]);
 }
 data.sort((a,b)=>b[3]-a[3]);
 gl.uniform1i(U[prefix+"Count"],Math.min(16,data.length));
 if(data.length)gl.uniform4fv(U[prefix+"Planes"],data.slice(0,16).flat());
}
function render(width,height,sample=0){
 if(!program)initCaveProgram();
 else gl.useProgram(program);
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height)}
 gl.uniform2f(U.res,width,height);
 const jitter=sampleOffsets[sample];
 gl.uniform2fv(U.jitter,jitter);
 gl.uniform1f(U.detail,Math.min(930,Math.max(height,570)));
 sendPalette(U);gl.uniform1f(U.fov,fov);
 if(sample){gl.enable(gl.BLEND);gl.blendColor(0,0,0,1/(sample+1));gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);}
 else gl.disable(gl.BLEND);
 gl.uniformMatrix3fv(U.cam,false,[...right,...up,...front]);
 sendView("near",local,clearance,base,roots,old);
 gl.uniform1i(U.extended,+(level>5));
 if(level>5){
  const pos=local.map((x,i)=>(x+Number(mod(origin[i],243n)))/243);
  const width=3n**BigInt(Math.min(5,level-5));
  const root=origin.map(n=>Number(mod((n-mod(n,243n))/243n,width)));
  sendView("far",pos,clearance/243,Number(width),root,farOld);
 }
 gl.uniform2f(U.radii,R/1000,T/1000);
 gl.drawArrays(gl.TRIANGLES,0,3);
}
init();
