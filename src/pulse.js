// Local effect coordinates use 100 units per standing pilot height.
function createPulse(){
 const layer=$('pulse'),c=layer.getContext('2d'),tau=Math.PI*2;
 const bursts=[],random=Math.random;
 const chargeTime=.25;
 let held=null,frame=0;
 function tint(){
  if(palette>=rampStart)return colorRamps[palette-rampStart].stops[3];
  return palette?effects[palette-1].split(',')[2]:mapRamps[map].stops[3];
 }
 function wakePulse(){
  layer.hidden=false;
  if(!frame)frame=requestAnimationFrame(drawPulse);
 }
 function press(){
  if(held!==null)return;
  held=performance.now();
  flightAudio.charge(chargeTime);
  wakePulse();
 }
 function fire(){
  if(held===null)return;
  const start=performance.now(),power=clamp((start-held-45)/(1000*chargeTime-45),0,1);
  held=null;
  flightAudio.stopCharge();
  const sparks=[],rotation=random()*tau;
  // Split a projected shell into clusters, with faster near-side sparks.
  for(let i=0;i<14+9*power;i++){
   const a=rotation+2.39996*i,z=random()*1.8-.9;
   const speed=(210+random()*430)*(1+.35*power)*Math.sqrt(1-z*z)/(1-.52*z);
   const split=.06+random()*.09;
   for(let j=0;j<4;j++){
    const angle=a+(random()-.5)*.13;
    sparks.push({x:speed*Math.cos(angle),y:speed*Math.sin(angle),
     split:j?split:2,branch:(j-2)*(.32+random()*.63),
     life:.26+random()*.28+.12*power,size:j?1+random()*2:4});
   }
  }
  // Launch from the pilot at the depth implied by its projected size.
  const r=kPilot.pilot.getBoundingClientRect(),height=kPilot.height;
  const depth=innerHeight*fov/(2*height);
  const origin=add(mul(front,depth),up,(innerHeight/2-r.y-r.height/2)/height);
  bursts.push({start,power,sparks,color:tint(),origin,dir:front.slice()});
  if(bursts.length>3)bursts.shift();
  flightAudio.pulse(power);
  wakePulse();
 }
 function cancel(){
  flightAudio.stopCharge();
  held=null;bursts.length=0;
  cancelAnimationFrame(frame);frame=0;layer.hidden=true;
  layer.width=1;layer.height=1;
 }
 function glow(r,color,alpha){
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,'white');g.addColorStop(.28,color);g.addColorStop(1,'transparent');
  c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);
 }
 function wave(r,color,alpha){
  const g=c.createRadialGradient(0,0,r*.68,0,0,r*1.06);
  for(const [p,col] of [[0,'transparent'],[.72,color+'44'],[.83,color],[.845,'white'],[.86,color],[1,'transparent']])g.addColorStop(p,col);
  c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(-r*1.06,-r*1.06,r*2.12,r*2.12);
 }
 // Tapered speed lines hold their direction through the short release accent.
 function impact(shot,t){
  if(t>.15||shot.power<.3)return;
  const u=t/.15,alpha=(1-u)**2*shot.power;
  c.save();
  c.scale(1,.046);
  glow(630,shot.color,alpha);
  c.restore();
  for(let i=0;i<24;i++){
   const s=shot.sparks[i*2],a=Math.atan2(s.y,s.x);
   const extent=120+Math.abs(s.x)*.44;
   const start=24+u*u*extent*1.45,end=start+extent*(1-u);
   const width=(i%4?5:14)*(1-u);
   c.save();c.rotate(a);
   c.beginPath();c.moveTo(start,0);c.lineTo(start+extent*.18,width);
   c.lineTo(end,0);c.lineTo(start+extent*.14,-width*.6);c.closePath();
   c.globalAlpha=alpha;c.fillStyle=i%3?'#eafaff':shot.color;c.fill();
   c.restore();
  }
 }
 function drawPulse(){
  frame=0;
  const now=performance.now();
  while(bursts.length && now-bursts[0].start>850)bursts.shift();
  if(!bursts.length && held===null){cancel();return}
  const d=Math.min(devicePixelRatio,Math.sqrt(2100000/(innerWidth*innerHeight)));
  const w=Math.round(innerWidth*d),h=Math.round(innerHeight*d);
  if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}
  c.resetTransform();c.clearRect(0,0,w,h);
  const pilot=kPilot.pilot.getBoundingClientRect(),height=kPilot.height;
  const cx=pilot.x+pilot.width/2,cy=pilot.y+pilot.height/2;
  const scale=height*d/100;
  c.setTransform(scale,0,0,scale,cx*d,cy*d);
  c.globalCompositeOperation='lighter';c.lineCap='round';
  if(held!==null){
   const t=(now-held)/1000,p=Math.min(1,t/chargeTime),color=tint();
   // Accelerate continuously until lock, then sustain without a second ramp.
   const phase=2.6*t+.65*p*p+2.3*Math.max(0,t-chargeTime);
   const lock=Math.exp(-((t-chargeTime)**2)/.004);
   const beat=p**3*(.5+.5*Math.sin(19*t));
   glow(54-13*p+beat*5,color,.38+.41*p);
   for(let i=0;i<53;i++){
    const seed=i*.61803399%1;
    const v=(seed+phase*(.73+.48*(i*.379%1)))%1;
    const a=i*2.4+phase*.46,spin=i%4?1:-1;
    const span=(35+28*(i*.713%1))*(1-.31*p-.18*lock);
    const point=u=>{
     const r=8+span*(1-u*u),angle=a+spin*(u*u*u*.89);
     return [Math.cos(angle)*r,Math.sin(angle)*r];
    };
    const tail=Math.max(0,v-(.025+.09*p)*(.3+seed));
    const [x,y]=point(v),alpha=Math.min(1,v*2.3)*(1-.7*lock)*(.28+.66*p);
    c.beginPath();c.moveTo(...point(tail));
    c.lineTo(...point((tail+v)/2));c.lineTo(x,y);
    c.strokeStyle=color;c.globalAlpha=alpha*.22;c.lineWidth=7;c.stroke();
    c.globalAlpha=alpha;c.lineWidth=1.4+seed*2;c.stroke();
    c.fillStyle='#fff7e5';c.fillRect(x-1,y-1,2+seed,2+seed);
   }
   // A sharp glint signals full charge.
   c.save();c.scale(1,.035);
   glow(96+180*p+210*lock+beat*45,color,p*p*.78);
   c.restore();
  }
  for(const shot of bursts){
   const {start,power,sparks,color}=shot;
   const t=(now-start)/1000;
   impact(shot,t);
   glow(130+55*power,color,.86*Math.exp(-17*t));
   for(let i=0;i<2;i++){
    const u=(t-i*.085)/(.55+.12*power);
    if(u<0||u>=1)continue;
    const radius=32+(740+410*power)*(1-(1-u)**2.5)*(1-.24*i);
    wave(radius,color,(1-u)**1.6*(1-.43*i));
   }
   for(const s of sparks){
    if(t>=s.life)continue;
    const path=time=>{
     const r=(1-Math.exp(-3*time))*.78,b=Math.max(0,time-s.split)*s.branch;
     return [s.x*r-s.y*b*.43,s.y*r+s.x*b*.43+59*time*time];
    };
    const [x,y]=path(t),fade=1-t/s.life;
    c.beginPath();c.moveTo(...path(Math.max(0,t-.085*fade)));c.lineTo(x,y);
    c.strokeStyle=color;c.lineWidth=s.size*4;c.globalAlpha=.17*fade;c.stroke();
    c.lineWidth=s.size;c.globalAlpha=fade;c.stroke();
    c.fillStyle='#fff6d8';c.globalAlpha=fade*(.75+.25*Math.cos(t*30+s.x));
    c.beginPath();c.arc(x,y,s.size*fade,0,tau);c.fill();
   }
   projectile(shot,t,height,cx,cy);
  }
  wakePulse();
 }
 function travel(move){
  for(const shot of bursts)shot.origin=add(shot.origin,move,-8);
 }
 function projectile(shot,t,height,cx,cy){
  const {origin,dir,power}=shot;
  const focal=innerHeight*fov/(2*height);
  function project(time){
   const distance=time*(49+26*power);
   const pos=add(origin,dir,distance);
   const z=dot(pos,front);
   if(z<=.1)return null;
   const k=focal/z;
   return [(innerWidth/2-cx)/height*100+100*k*dot(pos,right),
           (innerHeight/2-cy)/height*100-100*k*dot(pos,up),k];
  }
  const head=project(t);
  if(!head)return;
  const [x,y,k]=head,fade=clamp((.84-t)/.24,0,1);
  const radius=(36+25*power)*k;
  c.save();
  for(let i=0;i<3;i++){
   c.beginPath();c.moveTo(x,y);
   for(let j=1;j<=14;j++){
    const pt=project(Math.max(0,t-j*.014));
    if(!pt)break;
    const jitter=(i?13:4)*pt[2];
    c.lineTo(pt[0]+jitter*Math.sin(j*47+i*71+Math.floor(t*32)),pt[1]+jitter*Math.cos(j*27+i*19+t*51));
   }
   c.strokeStyle='#308eff';c.lineWidth=radius*.66;c.globalAlpha=.26*fade;c.stroke();
   c.strokeStyle=i?'#64edff':'#ffffff';c.lineWidth=radius*.14;c.globalAlpha=.88*fade;c.stroke();
  }
  c.translate(x,y);
  glow(radius*2.4,'#147aff',.86*fade);
  glow(radius,'#88faff',fade);
  c.globalAlpha=fade;c.fillStyle='white';c.beginPath();c.arc(0,0,radius*.47,0,tau);c.fill();
  for(let i=0;i<3;i++){
   c.rotate(tau/3+Math.sin(t*32)*.22);
   c.beginPath();
   for(let j=0;j<10;j++){
    const a=j*.18+t*11,r=radius*(.95+.34*Math.sin(j*78+i*37+Math.floor(t*40)));
    c.lineTo(r*Math.cos(a),r*Math.sin(a));
   }
   c.strokeStyle='#97faff';c.lineWidth=radius*.1;c.stroke();
  }
  c.restore();
 }
 return {press,fire,cancel,travel};
}
