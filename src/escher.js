// One octahedron per octave. Coordinates are relative to the current octave.
const escher=(()=>{
 const axes=[[1,0,0],[0,1,0],[0,0,1]],boxes=[],nodes=[];
 let eye,start;
 function box(center,size,mat){boxes.push({center,size,mat})}
 for(let i=0;i<3;i++)for(const sign of [-1,1]){
  const j=(i+1)%3,k=(i+2)%3;
  const center=mul(axes[i],6*sign);
  nodes.push({center,vertical:mul(axes[j],sign)});
  box(center,[1.56,1.56,1.56],4+j);
  for(const side of [-1,1]){
   const size=[1.6,1.6,1.6];size[j]=.06;
   box(add(center,axes[j],side*.65),size,2);
   const cap=[1.62,1.62,1.62];cap[j]=.09;
   box(add(center,axes[j],side*.79),cap,0);
  }
  for(const other of [-1,1]){
   // The next axis is the riser direction, the third spans the tread.
   const size=(x,y,z)=>add(add(mul(axes[i],x),axes[j],y),axes[k],z);
   const n=14,d=4.4/n;
   for(let t=0;t<n;t++){
    const p=size(sign*(5.2-(t+.5)*d),other*(.8+(t+.5)*d),0);
    box(p,size(d+.002,d*2,1.18),1);
    box(add(p,axes[j],other*d*.87),size(d+.045,.092,1.26),0);
    for(const side of [-1,1]){
     const edge=add(p,axes[k],side*.56);
     box(add(edge,axes[j],other*.04),size(d+.006,.105,.08),2);
     if(t%2===0){
      box(add(edge,axes[j],other*.56),size(.057,.56,.057),2);
      box(add(edge,axes[j],other*.85),size(.105,.105,.105),3);
     }
     box(add(edge,axes[j],other*.79),size(d+.034,.065,.07),2);
     box(add(add(edge,axes[j],other*(.79+d/2)),axes[i],-sign*d/2),size(.068,d+.07,.07),2);
    }
   }
  }
 }
 const mirror=([x,y,z])=>[y,x,z];
 function mesh(odd,lod){
  const data=[];
  for(const {center,size,mat} of boxes){
   if(!lod && mat>=2 && mat<4)continue;
   for(let i=0;i<3;i++)for(const side of [-1,1]){
    const normal=mul(axes[i],side),j=(i+1)%3,k=(i+2)%3;
    const p=add(center,normal,size[i]*.5);
    for(const corner of [0,1,3,0,3,2]){
     const v=add(add(p,axes[j],size[j]*(corner&1?.5:-.5)),axes[k],size[k]*(corner&2?.5:-.5));
     if(odd)data.push(...mirror(v),...mirror(normal),mat);
     else data.push(...v,...normal,mat);
    }
   }
  }
  return new Float32Array(data);
 }
 function locate(step){
  let r=len(eye);
  while(r>9 && level>0){eye=mul(eye,.5);r*=.5;level--}
  while(r<4 && r>0){eye=mul(eye,2);r*=2;level++}
  clearance=r*.4;
  let best=2.48,target;
  for(let s=level?2:1;s>=.25;s*=.5){
   const odd=(level-Math.log2(s))%2;
   const p=mul(odd?mirror(eye):eye,1/s);
   if(len(p)>10)continue;
   for(const {center,vertical} of nodes){
    const dist=len(add(p,center,-1));
    if(dist<best){best=dist;target=odd?mirror(vertical):vertical}
   }
   for(const {center,size} of boxes){
    const x=Math.max(0,Math.abs(p[0]-center[0])-size[0]*.5);
    if(x*s>=clearance)continue;
    const y=Math.max(0,Math.abs(p[1]-center[1])-size[1]*.5);
    const z=Math.max(0,Math.abs(p[2]-center[2])-size[2]*.5);
    clearance=Math.min(clearance,s*Math.sqrt(x*x+y*y+z*z));
   }
  }
  clearance=Math.max(.009,clearance);
  if(target && step && Math.abs(dot(target,front))<.999){
   const angle=Math.atan2(dot(target,right),dot(target,up));
   const turn=angle*(1-Math.exp(-step*Math.min(1,(2.48-best)*2)*2.7));
   up=unit(add(mul(up,Math.cos(turn)),right,Math.sin(turn)));
   right=unit(cross(front,up));
  }
 }
 function init(){
  eye=[4.8,4.2,18];level=0;front=unit(mul(eye,-1));
  right=unit(cross(front,axes[1]));up=cross(right,front);
  locate(0);start=clearance;
 }
 function travel(dir,delta){
  while(delta>0){
   const step=Math.min(.07,delta);
   eye=add(eye,dir,step*clearance);locate(step);delta-=step;
  }
 }
 function batches(h){
  const groups=new Map();
  for(let s=2**Math.min(4,level);s>=1/64;s*=.5){
   const odd=(level-Math.log2(s))%2;
   const id=3*odd+Number(h*fov*s>10*len(eye));
   if(!groups.has(id))groups.set(id,[]);
   groups.get(id).push(...mul(eye,-1),s);
  }
  return groups;
 }
 const render=createStairOrNeuronRenderer(mesh,batches,`/*stairsFrag*/`,()=>$('stairsStyle').selectedIndex?2:3);
 return {init,travel,render,base:2,initial:()=>start};
})();
