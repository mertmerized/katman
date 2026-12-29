function createFlightAudio(){
 const tracks=/*tracks*/;
 const choice=$('soundscape'),volume=$('soundLevel'),wind=$('windEnabled');
 const mute=$('mute'),mark=$('soundMark'),waves=mark.getAttribute('d');
 let lastLevel=Number(volume.value)||45;
 const buffers=[];
 let ctx,master,air,filter,pan,current,request=0;
 function smooth(param,value,time=.08){
  param.setTargetAtTime(value,ctx.currentTime,time);
 }
 async function loadTrack(url){
  if(url.startsWith('data:')){
   const data=atob(url.slice(url.indexOf(',')+1)),bytes=new Uint8Array(data.length);
   for(let i=0;i<data.length;i++)bytes[i]=data.charCodeAt(i);
   return ctx.decodeAudioData(bytes.buffer);
  }
  const response=await fetch(url);
  if(!response.ok)throw Error(response.status);
  return ctx.decodeAudioData(await response.arrayBuffer());
 }
 async function switchTrack(){
  if(!ctx)return;
  const id=++request,index=choice.selectedIndex;
  let buffer;
  if(tracks[index]){
   try{
    buffers[index]??=loadTrack(tracks[index]);
    buffer=await buffers[index];
   }catch{
    delete buffers[index];
    if(id===request)toast('Ortam sesi açılamadı');
   }
  }
  if(id!==request)return;
  if(current){
   smooth(current.level.gain,0,.22);
   current.source.stop(ctx.currentTime+1.6);
   current=null;
  }
  if(!buffer)return;
  const source=ctx.createBufferSource(),level=ctx.createGain();
  source.buffer=buffer;
  source.loop=true;
  level.gain.value=0;
  source.connect(level).connect(master);
  source.onended=()=>level.disconnect();
  source.start();
  smooth(level.gain,.85,.32);
  current={source,level};
 }
 function start(event){
  if(event && mute.contains(event.target))return;
  if(document.hidden||!window.AudioContext||!Number(volume.value))return;
  if(ctx){
   if(ctx.state==='suspended')ctx.resume();
   return;
  }
  ctx=new AudioContext();
  master=ctx.createGain();
  master.gain.value=volume.value/100;
  master.connect(ctx.destination);
  // A continuous air stream avoids retriggering a sample on every frame.
  const noise=ctx.createBufferSource();
  noise.buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
  const data=noise.buffer.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  filter=ctx.createBiquadFilter();
  filter.type='lowpass';
  filter.frequency.value=350;
  air=ctx.createGain();
  air.gain.value=0;
  pan=ctx.createStereoPanner();
  noise.connect(filter).connect(pan).connect(air).connect(master);
  noise.loop=true;
  noise.start();
  ctx.resume();
  switchTrack();
 }
 for(const event of ['pointerdown','pointerup','keydown'])addEventListener(event,start,{capture:true});
 choice.onchange=switchTrack;
 function updateLevel(){
  const level=Number(volume.value);
  if(level)lastLevel=level;
  if(level && !ctx && navigator.userActivation?.isActive)start();
  mute.title=level?'Sesi kapat':'Sesi aç';
  mute.setAttribute('aria-label',mute.title);
  mark.setAttribute('d',level?waves:'M16 9l6 6m0-6-6 6');
  if(ctx)smooth(master.gain,level/100,.015);
 }
 volume.oninput=updateLevel;
 updateLevel();
 mute.onclick=()=>{
  volume.value=Number(volume.value)?0:lastLevel;
  volume.dispatchEvent(new Event('input',{bubbles:true}));
  if(Number(volume.value))start();
 };
 wind.onchange=()=>{if(ctx)fadeWind()};
 function fadeWind(){
  air.gain.cancelScheduledValues(ctx.currentTime);
  smooth(air.gain,0,.12);
 }
 document.addEventListener('visibilitychange',()=>{
  if(!ctx)return;
  if(document.hidden)fadeWind();
  else if(ctx.state==='suspended')ctx.resume();
 });
 function motion(rate,side){
  if(!ctx||!wind.checked||document.hidden)return;
  const force=1-Math.exp(-rate*.36);
  smooth(filter.frequency,220+force*950,.16);
  smooth(pan.pan,clamp(side,-1,1)*.55,.12);
  const now=ctx.currentTime;
  air.gain.cancelScheduledValues(now);
  smooth(air.gain,.34*force,.09);
  air.gain.setTargetAtTime(0,now+.11,.22);
 }
 function pulse(power){
  if(!ctx||!Number(volume.value))return;
  const now=ctx.currentTime;
  // Quick low impact and a softer, descending tail.
  for(const [high,low,peak,length] of [[176,48,.38,.34],[950,104,.085,.52]]){
   const osc=ctx.createOscillator(),env=ctx.createGain();
   const end=now+length*(1+.65*power);
   osc.frequency.setValueAtTime(high,now);
   osc.frequency.exponentialRampToValueAtTime(low,now+length*.45);
   env.gain.setValueAtTime(0,now);
   env.gain.linearRampToValueAtTime(peak*(.74+.26*power),now+.009);
   env.gain.exponentialRampToValueAtTime(.0001,end);
   osc.connect(env).connect(master);
   osc.onended=()=>env.disconnect();
   osc.start(now);osc.stop(end);
  }
 }
 let charging;
 function charge(duration){
  if(!ctx||!Number(volume.value))return;
  const osc=ctx.createOscillator(),env=ctx.createGain(),now=ctx.currentTime;
  charging={osc,env};
  osc.frequency.setValueAtTime(72,now+.09);
  osc.frequency.exponentialRampToValueAtTime(365,now+duration);
  osc.frequency.exponentialRampToValueAtTime(134,now+duration+.07);
  env.gain.setValueAtTime(0,now);
  env.gain.setValueAtTime(0,now+.09);
  env.gain.linearRampToValueAtTime(.115,now+duration-.02);
  env.gain.linearRampToValueAtTime(.035,now+duration+.06);
  osc.connect(env).connect(master);
  osc.onended=()=>env.disconnect();
  osc.start(now);
 }
 function stopCharge(){
  if(!charging)return;
  const {osc,env}=charging,now=ctx.currentTime;
  charging=null;
  env.gain.cancelAndHoldAtTime(now);
  env.gain.linearRampToValueAtTime(0,now+.025);
  osc.stop(now+.03);
 }
 return {motion,pulse,charge,stopCharge};
}
