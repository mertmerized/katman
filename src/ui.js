const $=id=>document.getElementById(id);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const flightAudio=createFlightAudio();
const pulse=createPulse();
const startRadius=clearance;
const worlds=[
 {key:'bakir',symbol:'#cave',info:'oldInfo',color:'Bakır ve buz',base:3,initial:()=>startRadius,init,travel,render},
 {key:'koch',symbol:'#flake',info:'iceInfo',color:'Kutup buzu',base:3,initial:()=>iceStart,init:initIce,travel:travelIce,render:renderIce},
 {key:'sierpinski',symbol:'#pyramid',info:'pyramidInfo',color:'Kehribar',base:2,initial:()=>tetraStart,init:initTetra,travel:travelTetra,render:renderTetra},
 {key:'kleinian',symbol:'#klein',info:'kleinInfo',color:'Zümrüt',base:2,initial:()=>kStart,init:initKlein,travel:travelKlein,render:renderKlein},
 {key:'dodecahedron',symbol:'#dodec',info:'dodecInfo',color:'Safir',base:D_BASE,initial:()=>dStart,init:initDodeca,travel:travelDodeca,render:renderDodeca},
 {key:'kleinian5',symbol:'#five',info:'fiveInfo',color:'Fildişi ve mercan',base:2,initial:()=>f5Start,init:initFive,travel:travelFive,render:renderFive},
 {key:'carambollage',symbol:'#caram',info:'caramInfo',color:'Mercan ve yeşim',base:2,initial:()=>caStart,init:initCarambollage,travel:travelCarambollage,render:renderCarambollage,angle:innerWidth<innerHeight?68:53,motionBudget:260000},
 {key:'bayrak',symbol:'#hilal',info:'bayrakInfo',color:'Al ve beyaz',...flagIFS},
 {key:'noron',symbol:'#axon',info:'noronInfo',color:'Turkuaz ve altın',base:3,initial:growth.initial,init:growth.init,travel:growth.travel,render:growth.render},
 {key:'eksen',symbol:'#axisIcon',info:'axisInfo',color:'Neon al ve beyaz',angle:50,...axisFlag},
 {key:'escher',symbol:'#stairsIcon',info:'stairsInfo',color:'Sedef ve pirinç',angle:innerWidth<innerHeight?83:52,...escher}
];
for(const world of worlds){
 const renderScene=world.render,reset=world.init;
 world.render=(w,h,pass=0,settled=false)=>atmosphere.draw(renderScene,w,h,pass,settled);
 world.init=(...args)=>{atmosphere.reset();kPilot.reset();reset(...args)};
}
let map=worlds.findIndex(w=>'#'+w.key===location.hash);
if(map<0)map=worlds.length-1;
worlds[map].init();
fov=1/Math.tan(70*Math.PI/360);
const keys=new Set();
let auto=false, speed=1, wheel=0, stick=[0,0], dragging=null, turning=null;
let coast=null;
let changed=true, sample=0, last=0, lastMotion=-Infinity, quality=0;
const budgets=worlds.map(w=>w.motionBudget??825000);
let budget=budgets[map], slow=0, fast=0, queued=false, stillTimer=0;
const stillPixels=[2700000,1400000,4600000,960000];
const zoomFormat=new Intl.NumberFormat('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
function wake(){
 if(queued||document.hidden)return;
 clearTimeout(stillTimer);
 queued=true;
 requestAnimationFrame(frame);
}
function invalidate(){
 atmosphere.discard();atmosphere.stop();
 homePose=false;
 changed=true;
 wake();
}
function canFly(){
 return !isModal() && $('mapList').hidden &&
  (auto || keys.size || coast || wheel || turning || dragging?.forward || stick[0] || stick[1]);
}
let toastTimer;
const isModal=()=>$('options').open||$('help').open;
function toast(msg){
 clearTimeout(toastTimer);$('toast').textContent=msg;$('toast').style.opacity=1;
 toastTimer=setTimeout(()=>$('toast').style.opacity=0,1900);
}
function setAuto(value){
 auto=value;
 if(auto){wake()}
 $('play').setAttribute('aria-label',auto?'Uçuşu durdur':'Otomatik uçuşu başlat');
 $('play').title=$('play').getAttribute('aria-label')+' (G)';
 $('play').querySelector('path').setAttribute('d',auto?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 4.9Q6 3 8 4L20 11Q21.5 12 20 13L8 20Q6 21 6 19Z');
}
function setSpeed(n){
 speed=clamp(n,.125,8);
 $('speed').value=String(speed);
}
function release(){
 pulse.cancel();
 keys.clear();coast=null;wheel=0;dragging=null;turning=null;resetPad();
}
function home(){
 toggleMaps(false);
 release();setAuto(false);setSpeed(1);worlds[map].init();invalidate();homePose=true;
 document.body.classList.remove('clean');
}
function rotate(yaw,pitch,roll=0){
 flightAudio.motion(Math.hypot(yaw,pitch,roll)*11,yaw*6);
 kPilot.steer(yaw,pitch,roll);
 const rot=(a,b,t)=>add(mul(a,Math.cos(t)),b,Math.sin(t));
 front=unit(rot(front,right,yaw));right=unit(cross(front,up));
 front=unit(rot(front,up,pitch));up=unit(cross(right,front));
 right=unit(rot(right,up,roll));up=unit(cross(right,front));invalidate();
}
function target(x,y){
 const u=(x*2-innerWidth)/innerHeight/fov,v=(innerHeight-2*y)/innerHeight/fov;
 wake();
 turning=[Math.atan(u),Math.atan2(v,Math.hypot(1,u))];
 if(worlds[map].key==='bayrak'){
  flagIFS.unlock();
  const hit=flagIFS.aim(unit(add(add(front,right,u),up,v)));
  if(hit.cosine>.9994)turning=[Math.atan2(dot(hit.dir,right),dot(hit.dir,front)),Math.asin(clamp(dot(hit.dir,up),-1,1)),hit.dir];
 }
}
$('flagGuide').onclick=()=>{
 release();
 const dest=flagIFS.aim(front).dir;
 turning=[Math.atan2(dot(dest,right),dot(dest,front)),Math.asin(clamp(dot(dest,up),-1,1)),dest];
 $('flagGuide').blur();setAuto(true);
};
function magnification(){
 const log=level*Math.log10(worlds[map].base)+Math.log10(worlds[map].initial()/clearance);
 if(log<5)return zoomFormat.format(10**log)+'×';
 let e=Math.floor(log),s=Math.pow(10,log-e);
 if(s>=9.995){s=1;e++}
 return s.toFixed(2).replace('.',',')+' · 10<sup>'+e+'</sup>×';
}
function advance(dt){
 const k=key=>Number(keys.has(key)),axis=(plus,minus)=>k(plus)-k(minus);
 if(worlds[map].key==='eksen'){
  const side=axis('KeyL','KeyJ'),vertical=axis('KeyI','KeyK');
  if(side||vertical){
   turning=coast=null;
   if(side)axisFlag.orbit(up,side*dt);
   if(vertical)axisFlag.orbit(right,-vertical*dt);
   invalidate();
  }
 }
 const yaw=axis('ArrowRight','ArrowLeft'),pitch=axis('ArrowUp','ArrowDown'),roll=axis('KeyX','KeyZ');
 if(yaw||pitch||roll){if(worlds[map].key==='bayrak')flagIFS.unlock();turning=null;rotate(yaw*dt*1.35,pitch*dt*1.35,roll*dt*1.2)}
 if(turning){
  const a=1-Math.exp(-dt*19);
  const [u,v]=turning;
  // Resolve a screen target in the evolving local frame.
  const dest=turning[2]||unit(add(add(front,right,Math.tan(u)),up,Math.tan(v)/Math.cos(u)));
  rotate(u*a,v*a);
  const x=dot(dest,right),y=dot(dest,up),z=dot(dest,front);
  turning=Math.hypot(x,y)<.0003?null:[Math.atan2(x,z),Math.asin(clamp(y,-1,1)),dest];
 }
 const ahead=axis('KeyW','KeyS')+(dragging?.forward?1:0)-stick[1];
 const strafe=axis('KeyD','KeyA')+stick[0],vertical=axis('KeyE','KeyQ');
 const flagFlight=worlds[map].key==='bayrak';
 const cruising=auto && !(flagFlight && turning);
 const rel=[strafe,vertical,ahead+(cruising?1:0)];
 if(flagFlight && turning)coast=null;
 const factor=1.68*speed*((k('ShiftLeft')||k('ShiftRight'))?3.2:1)/Math.max(1,len(rel));
 const delta=wheel*(1-Math.exp(-dt*15));wheel-=delta;
 if(Math.abs(wheel)<.0005)wheel=0;
 // Integrate a quadratic slowdown over each frame. Wheel input already has its own decay.
 let move=mul(front,delta);
 if(rel.some(Boolean)){
  const velocity=add(add(mul(front,rel[2]*factor),right,rel[0]*factor),up,rel[1]*factor);
  move=add(move,velocity,dt);
  const duration=.38/Math.sqrt(Math.max(1,len(velocity)/1.68));
  coast={velocity,duration,left:1};
 }else if(coast){
  const {velocity,duration,left}=coast;
  const next=Math.max(0,left-dt/duration);
  move=add(move,velocity,duration*(left**3-next**3)/3);
  if(next>0)coast.left=next;
  else coast=null;
 }
 const dist=len(move);
 if(dist>1e-8){
  const dir=mul(move,1/dist);
  if(flagFlight)flagIFS.travel(dir,dist,cruising && dot(dir,front)>.999999 && !dragging);
  else worlds[map].travel(dir,dist);
  atmosphere.travel(move);
  pulse.travel(move);
  flightAudio.motion(dist/dt, dot(dir,right));
  invalidate();
  return move;
 }
}
// Count slow frames within a short window. Alternating 16/33 ms frames
// are common with vsync and never triggered the old consecutive-frame rule.
function adapt(elapsed){
 if(elapsed>25){
  slow+=elapsed>45?2:1;
  fast=0;
  if(slow>=3){
   budget=Math.max(145000,Math.round(budget*.74));
   slow=0;
  }
 }else if(elapsed<19){
  fast++;
  if(fast%5===0)slow=0;
  if(fast>=45){
   const cap=Math.min(worlds[map].motionBudget??1150000,
     innerWidth*innerHeight*Math.max(devicePixelRatio,1)**2);
   if(budget<cap)budget=Math.min(cap,Math.round(budget*1.12));
   fast=0;
  }
 }
 budgets[map]=budget;
}
// LRU for exact, finished views. Budget includes cached depth in alpha.
let homePose=false,homeCache=null;
const homeViews=new Map();
const homeBytes=(navigator.deviceMemory<=4?8:16)*1024*1024;
function releaseView(view){
 const {fb,tex}=view.still||view;
 gl.deleteFramebuffer(fb);gl.deleteTexture(tex);
}
function homeKey(){
 return [map,worlds[map].key==='escher'?$('stairsStyle').selectedIndex:0,innerWidth,innerHeight,devicePixelRatio,fov,palette,quality,kPower,R,T,atmosphere.key(),atmosphere.animated()].join('/');
}
function rememberHome(){
 const key=homeKey(),bytes=canvas.width*canvas.height*4;
 const still=atmosphere.takeHome();
 const view={key,bytes,still};
 if(!still){
  const tex=view.tex=gl.createTexture(),fb=view.fb=gl.createFramebuffer();
  if(!tex || !fb){releaseView(view);return}
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.copyTexImage2D(gl.TEXTURE_2D,0,gl.RGB8,0,0,canvas.width,canvas.height,0);
  gl.bindTexture(gl.TEXTURE_2D,null);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb);
  gl.framebufferTexture2D(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
  const valid=gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);
  if(!valid){releaseView(view);return}
 }
 if(homeViews.has(key)){
  releaseView(homeViews.get(key));homeViews.delete(key);
 }
 let total=bytes;
 for(const item of homeViews.values())total+=item.bytes;
 // Preserve at least the current view on a large or high-DPI display.
 for(const [id,item] of homeViews){
  if(total<=homeBytes && homeViews.size<4)break;
  total-=item.bytes;homeViews.delete(id);releaseView(item);
 }
 homeCache=view;homeViews.set(key,view);
}
function restoreHome(){
 const key=homeKey();
 homeCache=homeViews.get(key);
 if(!homeCache)return false;
 homeViews.delete(key);homeViews.set(key,homeCache);
 const pixels=stillPixels[quality],w=drawWidth(pixels),h=drawHeight(pixels);
 if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h}
 gl.viewport(0,0,w,h);
 if(homeCache.still){atmosphere.showStill(homeCache.still);return true}
 atmosphere.stop();
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,homeCache.fb);
 gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);
 return true;
}
function frame(now){
 if(document.hidden){queued=false;last=0;return}
 const consecutive=last && last===lastMotion;
 const elapsed=last?now-last:16.67;
 last=now;
 // Keep queued true during advance so rotate/invalidate coalesce into this frame.
 const dt=clamp(elapsed*.001,.001,.075);
 const motion=canFly()?advance(dt):null;
 if(changed && worlds[map].key==='bayrak')flagIFS.guide();
 const settling=kPilot.update(dt,motion);
 const passes=map===1?1:quality===3?3:quality===1?5:9;
 if(changed){
  if(quality===0 && (canFly() || dragging) && consecutive && elapsed<1000)adapt(elapsed);
  lastMotion=now;sample=0;
  const flying=!!canFly() || !!dragging;
  document.body.classList.toggle('flying',flying && $('reticle').checked);
  if(atmosphere.recompose() || (homePose && restoreHome()))sample=passes;
  else draw(quality===0?budget:quality===1?350000:quality===3?120000:1750000,0);
  changed=false;
 }else if((homePose || now-lastMotion>=175) && sample<passes){
  document.body.classList.remove('flying');
  const pixels=stillPixels[quality];
  if(map===1)draw(pixels,++sample);
  else{
   // Only Koch and Carambollage use a cheaper motion shader or LOD.
   // Reuse the centre sample when the exact same pixels are already present.
   if(!sample && quality!==3 && worlds[map].key!=='carambollage' && canvas.width===drawWidth(pixels) && canvas.height===drawHeight(pixels))sample=1;
   draw(pixels,sample++);
  }
  if(homePose && sample===passes)rememberHome();
 }
 queued=false;
 if(canFly() || settling)wake();
 else{
  last=0;
  if(sample<passes){
   const delay=homePose?0:175-(now-lastMotion);
   if(delay>0)stillTimer=setTimeout(wake,delay);
   else wake();
  }
 }
}
function drawRatio(pixels){
 return Math.min(Math.max(devicePixelRatio,1),Math.sqrt(pixels/(innerWidth*innerHeight)));
}
function drawWidth(pixels){return Math.max(1,Math.round(innerWidth*drawRatio(pixels)))}
function drawHeight(pixels){return Math.max(1,Math.round(innerHeight*drawRatio(pixels)))}
function draw(pixels,pass){
 const settled=map===1?pass===1:pass===(quality===3?2:quality===1?4:8);
 worlds[map].render(drawWidth(pixels),drawHeight(pixels),pass,settled);
}
function shot(){
 const link=document.createElement('a');
 link.download='Sonsuz-'+Date.now()+'.png';
 if(sample===0 || changed){
  const pixels=Math.max(2700000,stillPixels[quality]);
  if(map===1){draw(pixels,1);sample=1}
  else{
   // The export is also the start of the still refinement, even mid-flight.
   const pending=changed;
   changed=false;
   for(sample=0;sample<5;sample++)draw(pixels,sample);
   changed=pending;
  }
  if(pixels!==stillPixels[quality])sample=0;
  document.body.classList.remove('flying');
 }
 kPilot.composite(canvas).toBlob(b=>{
  if(!b){toast('Görüntü kaydedilemedi');return}
  link.href=URL.createObjectURL(b);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),8000);
  toast('PNG kaydı hazır');
 },'image/png');
}
async function fullscreen(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{toast('Tam ekran için F11 tuşunu kullan')}
}
function hide(){
 toggleMaps(false);
 document.body.classList.toggle('clean');
 if(document.body.classList.contains('clean'))toast('Göstermek için H tuşuna bas veya çift tıkla');
}
function openPanel(id){
 toggleMaps(false);
 release();$(id).showModal();
}
const settingsTabs=Array.from($('options').querySelectorAll('[role=tab]'));
function showSettingsTab(selected){
 for(const tab of settingsTabs){
  const active=tab===selected;
  tab.setAttribute('aria-selected',String(active));
  tab.tabIndex=active?0:-1;
  $(tab.getAttribute('aria-controls')).hidden=!active;
 }
 selected.focus();
}
settingsTabs.forEach((tab,i)=>{
 tab.onclick=()=>showSettingsTab(tab);
 tab.onkeydown=e=>{
  const count=settingsTabs.length;
  const next={ArrowLeft:(i+count-1)%count,ArrowRight:(i+1)%count,Home:0,End:count-1}[e.key];
  if(next===undefined)return;
  e.preventDefault();
  showSettingsTab(settingsTabs[next]);
 };
});
$('settings').onclick=()=>{
 syncSliders();
 openPanel('options');
 settingsTabs.find(tab=>tab.tabIndex===0).focus();
};
document.querySelectorAll('dialog').forEach(d=>{
 d.addEventListener('close',wake);
 d.querySelector('.close').onclick=()=>d.close();
 d.onclick=e=>{
  if(e.target===d){
   const r=d.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
  }
 };
});
$('stairsStyle').onchange=()=>{populatePalettes();setPalette(palette)};
$('order').onchange=e=>{
 kleinOrder(Number(e.target.value));
 if(worlds[map].key==='kleinian'){release();setAuto(false);worlds[map].init();invalidate();}
};
const sharedCount=colorRamps.length;
const mapRamps=worlds.map(w=>makeRamp(w.color,mapColors[w.key]));
const effects=['#281439,#b43850,#ff873a,#ffe299','#100e2a,#5b34a3,#cb83ef,#fff','#151a22,#666f7d,#caced6,#fff'];
const paletteButtons=[];
function populatePalettes(){
 const grid=$('paletteGrid');
 colorRamps.length=sharedCount;
 colorRamps.push(...mapRamps.filter((_,i)=>i!==map));
 const ink=worlds[map].key==='escher' && !$('stairsStyle').selectedIndex;
 const names=[ink?'Taş baskı':worlds[map].color,'Gün batımı','Ametist','Gümüş',...colorRamps.map(r=>r.name)];
 paletteButtons.length=0;
 grid.replaceChildren();
 const gradients=[ink?'#151411,#57534c,#aaa698,#f7f3e6':mapRamps[map].stops.join(','),...effects,...colorRamps.map(r=>r.stops.join(','))];
 gradients.forEach((stops,index)=>{
  const button=document.createElement('button');
  button.type='button';
  button.textContent=names[index];
  button.style.setProperty('--ramp','linear-gradient(90deg,'+stops+')');
  button.onclick=()=>setPalette(index);
  grid.append(button);
  paletteButtons.push(button);
 });
}
function setPalette(index){
 palette=index;
 paletteButtons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
 invalidate();
}
function syncSliders(){
 for(const slider of document.querySelectorAll('#options input[type=range]')){
  const ratio=(Number(slider.value)-Number(slider.min))/(Number(slider.max||100)-Number(slider.min));
  slider.style.setProperty('--fill',100*ratio+'%');
  if(['soundLevel','sens'].includes(slider.id))slider.previousElementSibling.value='%'+slider.value;
 }
}
$('options').addEventListener('input',syncSliders);
let customAngle=false;
$('angle').oninput=e=>{customAngle=true;fov=1/Math.tan(+e.target.value*Math.PI/360);$('angleValue').value=e.target.value+'°';invalidate()};
$('quality').onchange=e=>{quality=e.target.selectedIndex;invalidate()};
$('reticle').onchange=()=>document.body.classList.toggle('flying',!!(canFly()||dragging) && $('reticle').checked);
$('speed').onchange=e=>{setSpeed(+e.target.value);e.target.blur()};
$('play').onclick=()=>setAuto(!auto);
$('home').onclick=home;$('shot').onclick=shot;$('full').onclick=fullscreen;
document.addEventListener('fullscreenchange',()=>{
 $('full').querySelector('path').setAttribute('d',document.fullscreenElement?'M9 4v5H4m11-5v5h5m0 6h-5v5M4 15h5v5':'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5');
});
const actions={KeyM:()=>toggleMaps(),Digit1:()=>selectMap(0),Digit2:()=>selectMap(1),Digit3:()=>selectMap(2),Digit4:()=>selectMap(3),Digit5:()=>selectMap(4),Digit6:()=>selectMap(5),Digit7:()=>selectMap(6),Digit8:()=>selectMap(7),Digit9:()=>selectMap(8),Digit0:()=>selectMap(9),KeyB:()=>selectMap(10),Space:pulse.press,KeyG:()=>setAuto(!auto),KeyR:home,KeyP:shot,KeyF:fullscreen,KeyH:hide,Equal:() =>setSpeed(speed*2),Minus:()=>setSpeed(speed/2),Slash:()=>openPanel('help'),Escape:()=>{setAuto(false);release();document.body.classList.remove('clean')}};
addEventListener('keydown',e=>{
 if(e.target===$('speed')||isModal()||e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.code==='KeyV'){
  e.preventDefault();
  if(!e.repeat)atmosphere.toggle();
  return;
 }
 if(!$('mapList').hidden && e.code==='Escape'){toggleMaps(false);return}
 if(e.key==='?'||e.key==='+'||e.key==='-'){
  e.preventDefault();if(!e.repeat)actions[e.key==='?'?'Slash':e.key==='+'?'Equal':'Minus']();return;
 }
 if(actions[e.code]){
  e.preventDefault();if(!e.repeat)actions[e.code]();return;
 }
 if(worlds[map].key==='eksen' && ['KeyJ','KeyL','KeyI','KeyK'].includes(e.code)){
  e.preventDefault();if(auto)setAuto(false);keys.add(e.code);wake();return;
 }
 if(!['KeyW','KeyA','KeyS','KeyD','KeyE','KeyQ','KeyX','KeyZ','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight'].includes(e.code))return;
 e.preventDefault();keys.add(e.code);wake();
 if((e.code==='KeyS'||e.code==='KeyW')&&auto)setAuto(false);
});
addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Space')pulse.fire()});
addEventListener('blur',()=>{release();setAuto(false)});
addEventListener('resize',invalidate);
document.addEventListener('visibilitychange',()=>{
 last=0;
 if(!document.hidden)wake();
});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.onpointerdown=e=>{
 if(dragging||e.button===1)return;
 canvas.setPointerCapture(e.pointerId);
 dragging={id:e.pointerId,x:e.clientX,y:e.clientY,travel:0,forward:e.button===2};
 turning=null;
 if(dragging.forward)wake();
};
canvas.onpointermove=e=>{
 if(dragging?.id!==e.pointerId)return;
 const dx=e.clientX-dragging.x,dy=e.clientY-dragging.y;
 dragging.x=e.clientX;dragging.y=e.clientY;dragging.travel+=Math.hypot(dx,dy);
 const rate=2.1/innerHeight/fov*(+$('sens').value/100);
 if(dx||dy){
  if(worlds[map].key==='bayrak')flagIFS.unlock();
  rotate(dx*rate,-dy*rate);
 }
};
canvas.onpointerup=e=>{
 if(dragging?.id!==e.pointerId)return;
 if(dragging.travel<5&&!dragging.forward)target(e.clientX,e.clientY);
 dragging=null;
};
canvas.onlostpointercapture=e=>{if(dragging?.id===e.pointerId)dragging=null};
canvas.ondblclick=()=>{if(document.body.classList.contains('clean'))hide();else setAuto(!auto)};
canvas.addEventListener('wheel',e=>{
 e.preventDefault();if(auto)setAuto(false);
 wake();
 wheel=clamp(wheel-e.deltaY*(e.deltaMode===1?.055:.0024)*speed,-2.5,2.5);
},{passive:false});
function resetPad(){
 stick=[0,0];$('pad').style.cssText='';
}
function movePad(e){
 if(!$('pad').hasPointerCapture(e.pointerId))return;
 const r=$('pad').getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
 wake();
 stick=mul([x,y],1/Math.max(28,Math.hypot(x,y)));
 $('pad').style.cssText='--x:'+stick[0]*25+'px;--y:'+stick[1]*25+'px';
}
$('pad').onpointerdown=e=>{setAuto(false);$('pad').setPointerCapture(e.pointerId);movePad(e)};
$('pad').onpointermove=movePad;$('pad').onlostpointercapture=resetPad;
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();release();setAuto(false);toast('Grafik bağlantısı yenileniyor')});
canvas.addEventListener('webglcontextrestored',()=>location.reload());


function toggleMaps(open=$('mapList').hidden){
 $('mapList').hidden=!open;
 $('mapButton').setAttribute('aria-expanded',String(open));
 if(open){document.body.classList.remove("clean");release()}
 else if(auto)wake();
}
function selectMap(index,initial=false){
 toggleMaps(false);
 if(!initial && map===index)return;
 $('flagGuide').hidden=true;
 map=index;budget=budgets[index];slow=fast=0;lastMotion=-Infinity;
 if(!customAngle){
  const degrees=worlds[map].angle??70;
  $('angle').value=degrees;$('angleValue').value=degrees+'°';
  fov=1/Math.tan(degrees*Math.PI/360);
 }
 $('mapList').querySelectorAll('button').forEach((b,i)=>{
  b.setAttribute('aria-pressed',String(i===index));
  if(i===index)$('mapButton').querySelector('span').textContent=b.querySelector('span').textContent;
 });
 $('mapButton').querySelector('use').setAttribute('href',worlds[index].symbol);
 $('stairsOptions').hidden=worlds[map].key!=='escher';
 $('kleinOptions').hidden=worlds[map].key!=='kleinian';
 populatePalettes();
 worlds.forEach((w,i)=>{$(w.info).hidden=i!==index;$(w.info).open=false;});
 setPalette(0);
 if(!initial){home();$('mapButton').blur()}
}
$('mapButton').onclick=()=>toggleMaps();
$('mapList').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>selectMap(i));
document.addEventListener('pointerdown',e=>{if(!$('maps').contains(e.target))toggleMaps(false)});
selectMap(map,true);
homePose=true;
