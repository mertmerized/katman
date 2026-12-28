const $=id=>document.getElementById(id);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const startRadius=clearance;
const worlds=[
 {key:'bakir',symbol:'#cave',info:'oldInfo',color:'Bakır ve buz',base:3,initial:()=>startRadius,init,travel,render},
 {key:'koch',symbol:'#flake',info:'iceInfo',color:'Kutup buzu',base:3,initial:()=>iceStart,init:initIce,travel:travelIce,render:renderIce},
 {key:'sierpinski',symbol:'#pyramid',info:'pyramidInfo',color:'Kehribar',base:2,initial:()=>tetraStart,init:initTetra,travel:travelTetra,render:renderTetra},
 {key:'kleinian',symbol:'#klein',info:'kleinInfo',color:'Zümrüt',base:2,initial:()=>kStart,init:initKlein,travel:travelKlein,render:renderKlein,steer:kPilot.steer,pose:kPilot.update},
 {key:'dodecahedron',symbol:'#dodec',info:'dodecInfo',color:'Safir',base:D_BASE,initial:()=>dStart,init:initDodeca,travel:travelDodeca,render:renderDodeca},
 {key:'kleinian5',symbol:'#five',info:'fiveInfo',color:'Fildişi ve mercan',base:2,initial:()=>f5Start,init:initFive,travel:travelFive,render:renderFive},
 {key:'carambollage',symbol:'#caram',info:'caramInfo',color:'Mercan ve yeşim',base:2,initial:()=>caStart,init:initCarambollage,travel:travelCarambollage,render:renderCarambollage,angle:innerWidth<innerHeight?68:53,motionBudget:260000}
];
for(const world of worlds){
 const renderScene=world.render,reset=world.init;
 world.render=(w,h,pass=0,settled=false)=>atmosphere.draw(renderScene,w,h,pass,settled);
 world.init=(...args)=>{atmosphere.reset();reset(...args)};
}
let map=worlds.findIndex(w=>'#'+w.key===location.hash);
if(map<0)map=worlds.findIndex(w=>w.key==='kleinian');
worlds[map].init();
fov=1/Math.tan(70*Math.PI/360);
const keys=new Set();
let auto=false, speed=1, wheel=0, stick=[0,0], dragging=null, turning=null;
let changed=true, sample=0, last=0, lastMotion=-Infinity, quality=0;
const budgets=worlds.map(w=>w.motionBudget??825000);
let budget=budgets[map], slow=0, fast=0, queued=false, stillTimer=0;
const stillPixels=[2700000,1400000,4600000];
const zoomFormat=new Intl.NumberFormat('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
let zoomText='';
function wake(){
 if(queued||document.hidden)return;
 clearTimeout(stillTimer);
 queued=true;
 requestAnimationFrame(frame);
}
function invalidate(){
 atmosphere.stop();
 homePose=false;
 changed=true;
 wake();
}
function canFly(){
 return !isModal() && $('mapList').hidden &&
  (auto || keys.size || wheel || turning || dragging?.forward || stick[0] || stick[1]);
}
let toastTimer;
const isModal=()=>$('options').open||$('help').open;
function toast(msg){
 clearTimeout(toastTimer);$('toast').textContent=msg;$('toast').style.opacity=1;
 toastTimer=setTimeout(()=>$('toast').style.opacity=0,1900);
}
function hintOff(){$('hint').style.opacity=0}
function setAuto(value){
 auto=value;
 if(auto){hintOff();wake()}
 $('play').setAttribute('aria-label',auto?'Uçuşu durdur':'Otomatik uçuşu başlat');
 $('playLabel').textContent=auto?'Uçuşu durdur':'Otomatik uçuş';
 $('play').querySelector('path').setAttribute('d',auto?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 4.9Q6 3 8 4L20 11Q21.5 12 20 13L8 20Q6 21 6 19Z');
}
function setSpeed(n){
 speed=clamp(n,.125,8);
 $('speed').textContent=String(speed).replace('.',',')+'×';
 for(const [id,limit] of [['slow',.125],['fast',8]]){
  $(id).disabled=speed===limit;$(id).style.opacity=speed===limit?.35:1;
 }
}
function release(){
 keys.clear();wheel=0;dragging=null;turning=null;resetPad();
}
function home(){
 toggleMaps(false);
 release();setAuto(false);setSpeed(1);worlds[map].init();invalidate();homePose=true;
 document.body.classList.remove('clean');$('hint').style.opacity=1;
}
function rotate(yaw,pitch,roll=0){
 worlds[map].steer?.(yaw,pitch,roll);
 const rot=(a,b,t)=>add(mul(a,Math.cos(t)),b,Math.sin(t));
 front=unit(rot(front,right,yaw));right=unit(cross(front,up));
 front=unit(rot(front,up,pitch));up=unit(cross(right,front));
 right=unit(rot(right,up,roll));up=unit(cross(right,front));invalidate();
}
function target(x,y){
 const u=(x*2-innerWidth)/innerHeight/fov,v=(innerHeight-2*y)/innerHeight/fov;
 wake();
 turning=[Math.atan(u),Math.atan2(v,Math.hypot(1,u))];
}
function magnification(){
 const log=level*Math.log10(worlds[map].base)+Math.log10(worlds[map].initial()/clearance);
 if(log<5)return zoomFormat.format(10**log)+'×';
 let e=Math.floor(log),s=Math.pow(10,log-e);
 if(s>=9.995){s=1;e++}
 return s.toFixed(2).replace('.',',')+' · 10<sup>'+e+'</sup>×';
}
function advance(dt){
 const k=key=>Number(keys.has(key)),axis=(plus,minus)=>k(plus)-k(minus);
 const yaw=axis('ArrowRight','ArrowLeft'),pitch=axis('ArrowUp','ArrowDown'),roll=axis('KeyX','KeyZ');
 if(yaw||pitch||roll){turning=null;rotate(yaw*dt*1.35,pitch*dt*1.35,roll*dt*1.2)}
 if(turning){
  const a=1-Math.exp(-dt*19);
  const [u,v]=turning;
  // Resolve a screen target in the evolving local frame.
  const dest=unit(add(add(front,right,Math.tan(u)),up,Math.tan(v)/Math.cos(u)));
  rotate(u*a,v*a);
  const x=dot(dest,right),y=dot(dest,up),z=dot(dest,front);
  turning=Math.hypot(x,y)<.0003?null:[Math.atan2(x,z),Math.asin(clamp(y,-1,1))];
 }
 const ahead=axis('KeyW','KeyS')+(dragging?.forward?1:0)-stick[1];
 const strafe=axis('KeyD','KeyA')+stick[0],vertical=axis('KeyE','KeyQ');
 const rel=[strafe,vertical,ahead+(auto?1:0)];
 const factor=dt*1.68*speed*((k('ShiftLeft')||k('ShiftRight'))?3.2:1)/Math.max(1,len(rel));
 const delta=wheel*(1-Math.exp(-dt*15));wheel-=delta;
 if(Math.abs(wheel)<.0005)wheel=0;
 const move=add(add(mul(front,rel[2]*factor+delta),right,rel[0]*factor),up,rel[1]*factor);
 const dist=len(move);
 if(dist>1e-8){
  const dir=mul(move,1/dist);
  worlds[map].travel(dir,dist);
  atmosphere.travel(move);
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
// Keep just one resolved home view on the GPU, bounded by the still budget.
// Any untracked camera change (including developer tools) calls invalidate().
let homePose=false, homeCache=null;
function homeKey(){
 return [map,innerWidth,innerHeight,devicePixelRatio,fov,palette,quality,kPower,R,T,atmosphere.key(),atmosphere.animated()].join('/');
}
function rememberHome(){
 if(atmosphere.idle){
  if(!homeCache)homeCache={};
  homeCache.still=atmosphere.idle;homeCache.key=homeKey();return;
 }
 if(homeCache)homeCache.still=null;
 if(!homeCache?.tex){
  const tex=gl.createTexture(),fb=gl.createFramebuffer();
  if(!tex || !fb)return;
  homeCache={tex,fb};
 }
 const {tex,fb}=homeCache;
 gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
 gl.copyTexImage2D(gl.TEXTURE_2D,0,gl.RGB8,0,0,canvas.width,canvas.height,0);
 gl.bindTexture(gl.TEXTURE_2D,null);
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb);
 gl.framebufferTexture2D(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
 homeCache.key=gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE?homeKey():null;
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);
}
function restoreHome(){
 if(!homeCache || homeCache.key!==homeKey())return false;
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
 const elapsed=last?now-last:16.67;
 last=now;
 // Keep queued true during advance so rotate/invalidate coalesce into this frame.
 const dt=clamp(elapsed*.001,.001,.075);
 const motion=canFly()?advance(dt):null;
 const settling=worlds[map].pose?.(dt,motion);
 const passes=map===1?1:quality===1?5:9;
 if(changed){
  if(quality===0 && (canFly() || dragging) && now-lastMotion<120)adapt(now-lastMotion);
  lastMotion=now;sample=0;
  const text=magnification();
  if(text!==zoomText){$('zoom').innerHTML=text;zoomText=text}
  const flying=!!canFly() || !!dragging;
  document.body.classList.toggle('flying',flying && $('reticle').checked);
  if(flying)hintOff();
  if(homePose && restoreHome())sample=passes;
  else draw(quality===0?budget:quality===1?350000:1750000,0);
  changed=false;
 }else if(now-lastMotion>=175 && sample<passes){
  document.body.classList.remove('flying');
  const pixels=stillPixels[quality];
  if(map===1)draw(pixels,++sample);
  else{
   // Only Koch and Carambollage use a cheaper motion shader or LOD.
   // Reuse the centre sample when the exact same pixels are already present.
   if(!sample && worlds[map].key!=='carambollage' && canvas.width===drawWidth(pixels) && canvas.height===drawHeight(pixels))sample=1;
   draw(pixels,sample++);
  }
  if(homePose && sample===passes)rememberHome();
 }
 queued=false;
 if(canFly() || settling)wake();
 else{
  last=0;
  if(sample<passes){
   const delay=175-(now-lastMotion);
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
 const settled=map===1?pass===1:pass===8;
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
$('controls').onclick=()=>openPanel('help');$('settings').onclick=()=>openPanel('options');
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
$('order').onchange=e=>{
 kleinOrder(Number(e.target.value));
 if(worlds[map].key==='kleinian'){release();setAuto(false);worlds[map].init();invalidate();}
};
const paletteButtons=colorRamps.map(({name,stops},i)=>{
 const index=rampStart+i;
 $('palette').add(new Option(name,name));
 const button=document.createElement('button');
 button.type='button';
 button.textContent=name;
 button.style.setProperty('--ramp','linear-gradient(100deg,'+stops.join(',')+')');
 button.onclick=()=>setPalette(index);
 $('paletteGrid').append(button);
 return button;
});
function setPalette(index){
 palette=index;
 $('palette').selectedIndex=index;
 paletteButtons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i+rampStart===index)));
 invalidate();
}
$('palette').oninput=e=>setPalette(e.target.selectedIndex);
let customAngle=false;
$('angle').oninput=e=>{customAngle=true;fov=1/Math.tan(+e.target.value*Math.PI/360);$('angleValue').value=e.target.value+'°';invalidate()};
$('quality').onchange=e=>{quality=e.target.selectedIndex;invalidate()};
$('reticle').onchange=()=>invalidate();
$('play').onclick=$('playLabel').onclick=()=>setAuto(!auto);
$('slow').onclick=()=>setSpeed(speed/2);
$('fast').onclick=()=>setSpeed(speed*2);
$('home').onclick=home;$('shot').onclick=shot;$('full').onclick=fullscreen;
document.addEventListener('fullscreenchange',()=>{
 $('full').querySelector('path').setAttribute('d',document.fullscreenElement?'M9 4v5H4m11-5v5h5m0 6h-5v5M4 15h5v5':'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5');
});
const actions={KeyM:()=>toggleMaps(),Digit1:()=>selectMap(0),Digit2:()=>selectMap(1),Digit3:()=>selectMap(2),Digit4:()=>selectMap(3),Digit5:()=>selectMap(4),Digit6:()=>selectMap(5),Digit7:()=>selectMap(6),Space:()=>setAuto(!auto),KeyR:home,KeyP:shot,KeyF:fullscreen,KeyH:hide,Equal:() =>setSpeed(speed*2),Minus:()=>setSpeed(speed/2),Slash:()=>openPanel('help'),Escape:()=>{setAuto(false);release();document.body.classList.remove('clean')}};
addEventListener('keydown',e=>{
 if(isModal()||e.ctrlKey||e.altKey||e.metaKey)return;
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
 if(!['KeyW','KeyA','KeyS','KeyD','KeyE','KeyQ','KeyX','KeyZ','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight'].includes(e.code))return;
 e.preventDefault();keys.add(e.code);wake();
 if((e.code==='KeyS'||e.code==='KeyW')&&auto)setAuto(false);
});
addEventListener('keyup',e=>keys.delete(e.code));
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
 if(dx||dy)rotate(dx*rate,-dy*rate);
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
 kPilot.pilot.hidden=$('kleinOptions').hidden=worlds[map].key!=='kleinian';
 $('palette').options[0].textContent=worlds[map].color;
 worlds.forEach((w,i)=>{$(w.info).hidden=i!==index;$(w.info).open=false;});
 setPalette(0);
 if(!initial){home();$('mapButton').blur()}
}
$('mapButton').onclick=()=>toggleMaps();
$('mapList').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>selectMap(i));
document.addEventListener('pointerdown',e=>{if(!$('maps').contains(e.target))toggleMaps(false)});
selectMap(map,true);
homePose=true;
