const {chromium}=require('playwright-core'),assert=require('assert').strict;
const path=require("node:path"),fs=require("node:fs");
const url=require("node:url").pathToFileURL(path.resolve(__dirname,"../index.html")).href;
const output=path.resolve(__dirname,"../artifacts");
fs.mkdirSync(output,{recursive:true});
process.chdir(output);
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
let errs=[];
const page=await browser.newPage({viewport:{width:1280,height:720}});
page.setDefaultTimeout(16000);
page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await page.goto(url);
await page.waitForFunction("worlds[map].key==='escher' && sample>0 && !changed");
await page.click('#settings');
assert(await page.isVisible('#stairsStyle'));
for(const index of [1,0]){
 await page.selectOption('#stairsStyle',{index});
 await page.waitForFunction("sample>0 && !changed");
 assert.equal(await page.locator('#paletteGrid [aria-pressed=true]').textContent(),index?'Sedef ve pirinç':'Taş baskı');
 assert.equal(await page.evaluate('gl.getError()'),0);
}
await page.keyboard.press('Escape');
const stairs=await page.evaluate(()=>{
 const initial=up.slice(),dir=front.slice();
 escher.travel(front,5);
 const roll=dot(initial,up);
 escher.travel(front,50);
 const depth=level;
 escher.travel(mul(front,-1),58);
 invalidate();
 return {roll,depth,level,straight:dot(dir,front),gap:clearance,error:gl.getError()};
});
console.log('Escher',stairs);
assert(stairs.roll<.2 && stairs.depth>=5 && stairs.level===0 && stairs.straight>.99999 && stairs.gap>0 && stairs.error===0);
await page.keyboard.press('0');
await page.waitForFunction("worlds[map].key==='eksen' && sample>0 && !changed");
await page.keyboard.press('Space');
await page.waitForFunction("!$('pulse').hidden && $('pulse').width>1 && !auto");
await page.keyboard.down('Space');
await page.waitForTimeout(300);
assert(await page.evaluate("kPilot.height>0 && !$('pulse').hidden"));
await page.keyboard.up('Space');
assert(await page.evaluate("!$('pulse').hidden && !auto"));
await page.waitForFunction("$('pulse').hidden");
assert(await page.evaluate("!auto && gl.getError()===0"));
const shared=await page.evaluate(()=>axisFlag.sharedEdges());
assert.equal(shared.length,96);
for(const {ends,segments,normal} of shared){
 assert(Math.abs(normal[2])<1e-12);
 assert(Math.abs(Math.hypot(...normal)-1)<1e-12);
 assert.equal(segments.length,18);
 for(let i=0;i<18;i++)for(let j=0;j<2;j++)for(let k=0;k<3;k++){
  const expected=ends[0][k]+(ends[1][k]-ends[0][k])*(i+j)/18;
  assert(Math.abs(segments[i][j][k]-expected)<1e-10);
 }
}
const orbitCheck=await page.evaluate(()=>{
 const initial=clearance,dir=front.slice();
 axisFlag.orbit(up,Math.PI/3);
 const result={angle:dot(dir,front),distance:clearance/initial};
 axisFlag.orbit(up,-Math.PI/3);invalidate();
 return result;
});
assert(Math.abs(orbitCheck.angle-.5)<1e-10 && Math.abs(orbitCheck.distance-1)<1e-10);
await page.evaluate("axisFlag.travel(front,115);invalidate()");
await page.waitForFunction("sample>0 && !changed && level>15");
assert(await page.evaluate("Number.isFinite(clearance) && clearance>0 && gl.getError()===0"));
await page.evaluate("axisFlag.travel(mul(front,-1),119);invalidate()");
await page.waitForFunction("sample>0 && !changed && level===0");
await page.keyboard.press('4');
const wait=ms=>page.waitForTimeout(ms),press=s=>page.keyboard.press(s);


await page.waitForFunction("worlds[map].key==='kleinian' && sample>0 && !changed");
const maps=await page.evaluate(()=>worlds.map(w=>w.key));
assert.equal(maps.length,new Set(maps).size);
assert.equal(await page.locator('#mapList button').count(),maps.length);
await page.waitForFunction("sample===9");
// A -> B -> A must recover the same raw frame, including animated depth.
const savedHome=await page.evaluateHandle('atmosphere.idle');
await press('5');
await page.waitForFunction('map===4 && !changed && sample===9');
await press('4');
await page.waitForFunction('map===3 && !changed && sample===9');
assert(await page.evaluate(target=>target===atmosphere.idle && homeViews.size<=4 &&
 [...homeViews.values()].reduce((n,v)=>n+v.bytes,0)<=homeBytes,savedHome));
await savedHome.dispose();
// Only the light footprints should change while the flight renderer sleeps.
assert(await page.evaluate(async()=>{
 const still=atmosphere.idle, before=canvas.toDataURL();
 const frameTime=lastMotion;
 await new Promise(resolve=>setTimeout(resolve,550));
 return still && still===atmosphere.idle && !queued && frameTime===lastMotion &&
  before!==canvas.toDataURL() && gl.getError()===0;
}));
// Freeze the lights for the byte-for-byte screenshot and cache comparisons.
await page.emulateMedia({reducedMotion:'reduce'});
await page.waitForFunction('!atmosphere.idle && !atmosphere.animated() && !queued && !changed && sample===9');
await page.screenshot({path:"Onizleme.png"});
assert.equal(await page.locator('#mapButton span').innerText(),'Kleinian');
assert(await page.locator('#pilot').isVisible());
// Re-lighting a finished texture must never march any additional rays.
// Compare with a full rebuild, including the bypass and the zero-light edge.
assert(await page.evaluate(async()=>{
 const slider=document.querySelector('#airOptions input[type=range]');
 const render=worlds[map].render;
 const settled=async()=>{
  while(changed || queued || sample!==9)await new Promise(r=>requestAnimationFrame(r));
  return canvas.toDataURL();
 };
 let draws=0;
 worlds[map].render=(...args)=>{draws++;return render(...args)};
 try{
  for(const value of [0,66,slider.defaultValue]){
   draws=0;
   slider.value=value;slider.oninput();
   const cached=await settled();
   if(draws)throw Error('Unexpected redraw '+value+' '+draws);
   invalidate();
   if(cached!==await settled() || !draws)throw Error('Cache mismatch '+value);
  }
  draws=0;
  atmosphere.toggle();const bypass=await settled();
  if(draws)return false;
  invalidate();
  if(bypass!==await settled())return false;
  atmosphere.toggle();await settled();
  return gl.getError()===0;
 }finally{worlds[map].render=render}
}));
// Each control must change the scene independently without affecting the pilot
// or camera, and the bypass must survive a reset with a cached home image.
assert(await page.evaluate(()=>{
 const pose=JSON.stringify([kPos,front,up,right,level,clearance]);
 const pilot=kPilot.pilot.toDataURL();
 const inputs=[...document.querySelectorAll('#airOptions input[type=range]')];
 const set=(input,value)=>{input.value=value;input.oninput()};
 const frame=()=>{
  worlds[map].render(480,270,0);
  if(gl.getError()!==0)throw Error('Atmosphere WebGL error');
  return canvas.toDataURL();
 };
 const all=frame();
 atmosphere.toggle();
 const off=frame();
 inputs.forEach(i=>set(i,0));
 if(off!==frame() || all===off)return false;
 const renders=new Set([off,all]);
 for(const input of inputs){
  set(input,100);
  const still=frame();
  renders.add(still);
  if(input.id==='particles'){
   atmosphere.travel([.43,-.17,.28]);
   if(frame()===still)return false;
   atmosphere.reset();
   if(frame()!==still)return false;
  }
  set(input,0);
 }
 if(off!==frame())return false;
 inputs.forEach(i=>set(i,i.defaultValue));
 return renders.size===inputs.length+2 && all===frame() && pilot===kPilot.pilot.toDataURL() &&
  pose===JSON.stringify([kPos,front,up,right,level,clearance]);
}));
await page.waitForFunction('!queued && !changed && sample===9');
const airHome=await page.evaluate(()=>canvas.toDataURL());
await press('v');await press('r');
await page.waitForFunction("atmosphere.key()==='off' && !queued && sample===9");
assert(airHome!==await page.evaluate(()=>canvas.toDataURL()));
await press('v');await press('r');
await page.waitForFunction("atmosphere.key()!=='off' && !queued && sample===9");
assert(airHome===await page.evaluate(()=>canvas.toDataURL()));
const pilotMask=()=>page.evaluate(()=>{
 const probe=document.createElement('canvas');
 probe.width=probe.height=200;
 const ctx=probe.getContext('2d');
 ctx.drawImage(kPilot.pilot,-200,-200,600,600);
 const data=ctx.getImageData(0,0,200,200).data;
 // Stable silhouette bounds, independent of the GPU's blur/PNG encoding.
 let left=200,top=200,right=0,bottom=0;
 for(let i=0;i<40000;i++)if(data[4*i+3]>248){
  const x=i%200,y=Math.floor(i/200);
  left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
 }
 return [left,top,right,bottom];
});
assert.equal(await page.isChecked('#reticle'),false);
const rest=await pilotMask();
assert(await page.evaluate(()=>kPilot.pilot.getContext('2d').getImageData(300,300,1,1).data[3]>220));
for(const [key,condition] of [['d','kPilot.lean>.1'],['a','kPilot.lean<-.1'],['ArrowRight','kPilot.lean>.035']]){
 await page.keyboard.down(key);
 await page.waitForFunction(condition);
 assert.notDeepEqual(await pilotMask(),rest);
 await page.keyboard.up(key);
 await page.waitForFunction('!queued && sample===9 && !changed');
 assert(await page.evaluate(()=>kPilot.lean===0 && kPilot.motion===0));
 const still=await pilotMask();
 assert(still.every((v,i)=>Math.abs(v-rest[i])<=2));
}
await page.keyboard.down('w');
await page.waitForFunction('kPilot.motion>.8 && kPilot.motion<.9');
await page.keyboard.down('Shift');
await page.waitForFunction('kPilot.motion>.96');
await page.keyboard.up('Shift');
await page.keyboard.up('w');
await press('r');
await page.waitForFunction('sample===9 && !changed && !kPilot.motion && !kPilot.lean');
await press('7');
assert(await page.locator('#pilot').isVisible());
await page.waitForFunction("worlds[map].key==='carambollage' && !changed && sample===9");
// Once settled the scheduler sleeps. Input must wake it, and a cached
// reset must reproduce the fully accumulated frame byte for byte.
assert(await page.evaluate(async()=>{
 const reference=canvas.toDataURL(), view=caOrbit(true);
 const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
 await next();await next();
 if(queued || !homeCache || homeCache.key!==homeKey() || view!==caOrbit(true))return false;
 setAuto(true);await next();setAuto(false);
 const released=caOrbit(true);
 await next();
 if(!coast || caOrbit(true)===released)return false;
 if(sample!==0 || caOrbit(true)===view)return false;
 home();await next();
 return !coast && sample===9 && !queued && gl.getError()===0 && reference===canvas.toDataURL();
}));
await page.click('#settings');
for(const [index,count] of [[1,5],[2,9],[3,3],[0,9]]){
 await page.selectOption('#quality',{index});
 await page.waitForFunction(n=>!changed && !queued && sample===n,count);
 assert(await page.evaluate(()=>gl.getError()===0));
}
await press('Escape');
for(let i=0;i<maps.length;i++){
 await press('m');
 await page.locator('#mapList button').nth(i).click();
 await page.waitForFunction(i=>map===i && !changed && sample>0,i);
 assert(await page.locator('#pilot').isVisible());
 assert(await page.evaluate(()=>Number.isFinite(clearance) && clearance>0 && gl.getError()===0 && !!document.getElementById(worlds[map].info) && !!document.querySelector(worlds[map].symbol)));
}
console.log('Maps',maps);
// Exercise the final colour pass of every renderer, including mesh post-processing.
const rampNames=['Solstice','Eclipse','Iris','Lagoon','Ember','Glacier','Orchid','Classic','Rose Mist','Electric Shore','Citrus Shine','Digital Sky','Neon Lagoon','Twilight Steel','Deep Mint','Midnight Calm'];
await page.click('#settings');
await page.click('#soundTab');
await page.keyboard.press('Home');
assert(await page.isVisible('#quality'));
await page.keyboard.press('ArrowRight');
assert(await page.isVisible('#colorOptions'));
const strips=page.locator('#options #paletteGrid button');
assert.equal(await strips.count(),30);
assert.equal(await page.locator('#palette, #paletteGrid > :not(button)').count(),0);
assert.equal(new Set(await strips.allTextContents()).size,30);
assert.deepEqual((await strips.allTextContents()).slice(4,4+rampNames.length),rampNames);
assert(await strips.evaluateAll(bs=>bs.every(b=>getComputedStyle(b,'::before').backgroundImage.includes('linear-gradient'))));
await page.getByRole('button',{name:'Iris',exact:true}).click();
await page.waitForFunction("sample===9 && !changed && palette===6");
assert.equal(await page.locator('#paletteGrid [aria-pressed=true]').textContent(),'Iris');
await page.screenshot({path:'palettes.png'});
await press('Escape');
const rampDownload=page.waitForEvent('download');
await press('p');
const rampFile=await rampDownload;
const saved=fs.readFileSync(await rampFile.path());
assert(await page.evaluate(async encoded=>{
 const png=new Image();png.src='data:image/png;base64,'+encoded;await png.decode();
 const copy=document.createElement('canvas');
 copy.width=png.width;copy.height=png.height;
 const ctx=copy.getContext('2d');
 ctx.drawImage(png,0,0);
 const before=ctx.getImageData(0,0,png.width,png.height).data;
 ctx.drawImage(kPilot.composite(canvas),0,0);
 const after=ctx.getImageData(0,0,png.width,png.height).data;
 return before.every((v,i)=>v===after[i]);
},saved.toString('base64')));
await page.click('#settings');
await strips.nth(0).click();
assert.equal(await page.locator('#paletteGrid [aria-pressed=true]').count(),1);
await press('Escape');
const rampResults=await page.evaluate(()=>{
 const results=[];
 for(let i=0;i<worlds.length;i++){
  selectMap(i);
  const sums=new Set();
  for(let index=0;index<paletteButtons.length;index++){
   setPalette(index);
   const w=192,h=108,rgba=new Uint8Array(w*h*4);
   worlds[i].render(w,h,0);
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
   if(gl.getError()!==0)throw Error('Palette WebGL error '+i+' '+index);
   const channels=[0,0,0];
   for(let j=0;j<rgba.length;j+=4)for(let c=0;c<3;c++)channels[c]+=rgba[j+c];
   sums.add(channels.join(','));
  }
  results.push(sums.size);
 }
 setPalette(0);
 return results;
});
console.log('Map colour counts (all 30 palettes)',rampResults);
assert(rampResults.every(n=>n===30));


await press('6');await press('7');
const carReady=()=>page.waitForFunction("map===6 && sample===9 && !changed");
await carReady();
assert.equal(await page.locator('#mapButton span').innerText(),'Carambollage');
assert.equal(await page.locator('#angle').inputValue(),'53');
await press('/');await page.click('#caramInfo summary');
assert(await page.locator('#caramInfo p').first().isVisible());await press('Escape');
await page.click('#settings');await page.click('#generalTab');assert(!(await page.locator('#order').isVisible()));await page.click('#colorTab');
await strips.nth(2).click();await press('Escape');await carReady();
assert.equal(await page.evaluate('palette'),2);
await page.click('#settings');await strips.nth(0).click();await press('Escape');
await press('=');await press('g');
await page.waitForFunction('caNumber(caCoord[1])<1.25');
await press('g');
assert(await page.evaluate('speed===2 && !auto && clearance>0'));
await press('r');await carReady();
assert(await page.evaluate("caStart===clearance && Math.abs(caStart-.8950984)<1e-6 && level===0 && speed===1"));
await page.evaluate("travelCarambollage(front,2.1);invalidate()");await carReady();
await page.screenshot({path:'caram-near.png'});
await page.evaluate("travelCarambollage(front,9);invalidate()");await carReady();
await page.screenshot({path:'caram-arch.png'});
const caShot=page.waitForEvent('download');await press('p');assert((await caShot).suggestedFilename().endsWith('.png'));
await page.evaluate("travelCarambollage(right,.41);travelCarambollage(up,.1);rotate(.17,-.08);invalidate()");
await carReady();assert(await page.evaluate("front.every(Number.isFinite) && clearance>0 && gl.getError()===0"));
await press('r');
const carDeep=await page.evaluate(()=>{
 let previous=0,maxStep=0;
 for(let i=0;i<7000;i++){
  travelCarambollage(front,.05);
  const log=level+Math.log2(caStart/clearance);
  maxStep=Math.max(maxStep,Math.abs(log-previous));previous=log;
 }
 const view=caOrbit(true);
 if(view!==caOrbit(true))throw Error("Deep view cache miss");
 invalidate();
 return {level,bits:caBits,maxStep,zoom:magnification(),finite:[...view.axes.flat(),...view.origin,view.radius,...view.bend].every(Number.isFinite)};
});
console.log('Carambollage deep',carDeep);
assert(carDeep.level>300 && carDeep.bits>carDeep.level+60 && carDeep.maxStep<.13 && carDeep.finite);
await carReady();await page.screenshot({path:'caram-deep.png'});
// Reused fixed-point prefixes must match a fresh trace, also after turns.
assert(await page.evaluate(()=>{
 for(const dir of [front,right,up,mul(front,-1)]){
  for(let i=0;i<12;i++){
   const before=clearance,depth=level,step=before*.015;
   travelCarambollage(dir,.015);
   const gap=Math.max(caTrace(false),...caClip());
   const expected=Math.max(before-1.6*step,Math.min(before+1.6*step,gap*2**(depth-level)));
   if(Math.abs(clearance*2**(depth-level)-expected)>1e-10 ||
      !Object.entries(caTrace(true,false)).every(([key,value])=>{
       const actual=[caOrbit(true)[key]].flat(2);
       return [value].flat(2).every((n,j)=>Math.abs(n-actual[j])<1e-10);
      }))return false;
  }
 }
 return true;
}));
assert(await page.evaluate('gl.getError()===0 && clearance>0'));
await page.evaluate(`for(let i=0;i<10000 && (level>0 || caNumber(caCoord[1])<caEye[1]);i++)travelCarambollage(mul(front,-1),.05);invalidate()`);
await carReady();
assert(await page.evaluate("level===0 && caBits===112 && clearance>0 && len(add(caCoord.map(x=>caNumber(x)),caEye,-1))<.055 && gl.getError()===0"));
await page.screenshot({path:'caram-out.png'});
console.log('Carambollage exit',await page.evaluate('[level,clearance,magnification()]'));
await press('r');await carReady();


await press('4');await press('6');
const fiveReady=()=>page.waitForFunction("map===5 && sample===9 && !changed");
await fiveReady();
assert.equal(await page.locator('#mapButton span').innerText(),'Kleinian 5-Fold');
await press('/');await page.click('#fiveInfo summary');
assert(await page.locator('#fiveInfo p').first().isVisible());await press('Escape');
await page.click('#settings');await page.click('#generalTab');assert(!(await page.locator('#order').isVisible()));await page.click('#colorTab');
await strips.nth(3).click();await press('Escape');await fiveReady();
assert.equal(await page.evaluate('palette'),3);
await page.click('#settings');await strips.nth(0).click();await press('Escape');
await press('=');await press('g');await wait(420);await press('g');
assert(await page.evaluate("speed===2 && !auto && clearance<f5Start"));
await press('r');
assert(await page.evaluate(()=>{
 // Fivefold symmetry about a vertex, including points inside mirror balls.
 const axis=[0,F5_A,F5_B],t=2*Math.PI/5;
 for(const p of [[.31,.4,.62],[.12,.29,.59],[.75,-.32,.19]]){
  const q=add(add(mul(p,Math.cos(t)),cross(axis,p),Math.sin(t)),axis,dot(axis,p)*(1-Math.cos(t)));
  if(Math.abs(f5Eval(f5Frames[0],p).gap-f5Eval(f5Frames[0],q).gap)>1e-10)return false;
 }
 return clearance===f5Start && level===0 && speed===1;
}));
await page.evaluate("travelFive(front,3);invalidate()");await fiveReady();
await page.screenshot({path:'five-close.png'});
await page.evaluate("travelFive(front,6);invalidate()");await fiveReady();
await page.screenshot({path:'five-inside.png'});
assert(await page.evaluate('level>0 && clearance>0 && gl.getError()===0'));
await page.evaluate("travelFive(right,.35);rotate(.11,.08,.02);invalidate()");await fiveReady();
assert(await page.evaluate("front.every(Number.isFinite) && clearance>0 && gl.getError()===0"));
await press('r');
const deepFive=await page.evaluate(()=>{
 const axis=[0,F5_A,F5_B];
 f5Local=mul(axis,2);front=mul(axis,-1);right=[1,0,0];up=cross(right,front);
 f5Locate();f5Start=clearance;
 let last=0,maxStep=0;
 for(let i=0;i<18000;i++){
  travelFive(front,.06);
  const m=level+Math.log2(f5Start/clearance);
  maxStep=Math.max(maxStep,Math.abs(m-last));last=m;
 }
 invalidate();
 return {level,maxStep,frames:f5Frames.length,zoom:magnification()};
});
console.log('Five deep',deepFive);
assert(deepFive.frames>20 && deepFive.maxStep<.1);
await fiveReady();await page.screenshot({path:'five-deep.png'});
assert(await page.evaluate('clearance>0 && f5View.axes.flat().every(Number.isFinite) && gl.getError()===0'));
await page.evaluate(`for(let i=0;i<30000 && (level>0 || len(f5Local)<2);i++)travelFive(mul(front,-1),.06);invalidate()`);
await fiveReady();
assert(await page.evaluate("f5Frames.length===1 && level===0 && len(f5Local)>=2 && len(f5Local)<2.1 && clearance>0 && gl.getError()===0"));
await page.screenshot({path:'five-out.png'});
console.log('Five exit',await page.evaluate('[level,clearance,magnification()]'));
await press('r');await fiveReady();


for(const [key,idx] of [['8',7],['9',8]]){
 await press(key);
 await page.waitForFunction(idx=>map===idx && sample===9 && !changed,idx);
 await page.screenshot({path:'growth-'+key+'.png'});
 if(idx===7){
  // Fly to a frond, crescent and star arm, then recover from open space.
  assert(await page.evaluate(()=>{
   for(const [x,y] of [[-.51,0],[.395,.14],[-.096,0]]){
    home();rotate(Math.atan(x),Math.atan(y));
    for(let i=0;i<600 && !level;i++)flagIFS.travel(front,.025,true);
    if(!level || !(clearance>0))return false;
   }
   home();rotate(Math.PI,0);setAuto(true);return true;
  }));
  await page.waitForFunction('!auto && !$("flagGuide").hidden');
  await page.click('#flagGuide');
  await page.waitForFunction('auto && !turning && level>0');
  await press('r');
  await page.waitForFunction('!auto && level===0 && !changed && sample===9 && $("flagGuide").hidden');
  // The central transform fixes the star; one period restores local distance.
  assert(await page.evaluate(()=>{
   const initial=clearance;
   for(let i=0;i<64;i++)flagIFS.travel(front,1-Math.pow(flagIFS.base,-1/64));
   const same=level===1 && Math.abs(clearance-initial)<1e-8;
   home();return same;
  }));
 }
 const depth=await page.evaluate(()=>{
  for(let i=0;i<1500 && level<10;i++)worlds[map].travel(front,.045);
  invalidate();return level;
 });
 assert(depth>=10);
 await page.waitForFunction('sample===9 && !changed');
 await page.screenshot({path:'growth-'+key+'-near.png'});
 assert(await page.evaluate(()=>{
  for(let i=0;i<1800 && level;i++)worlds[map].travel(mul(front,-1),.045);
  invalidate();return level===0 && clearance>0 && Number.isFinite(clearance) && gl.getError()===0;
 }));
 await page.waitForFunction('sample===9 && !changed');
}
await press("5");
await page.waitForFunction("map===4 && sample===9 && !changed");

await press('/');await page.click('#dodecInfo summary');await press('Escape');
await press('m');await page.screenshot({path:'test14.png'});await press('m');
await page.evaluate("travelDodeca(front,3.2);invalidate()");await page.waitForFunction("sample===9 && !changed");
await page.screenshot({path:'test15.png'});
await page.evaluate("travelDodeca(front,29);invalidate()");await page.waitForFunction("sample===9 && !changed");
console.log("Default route",await page.evaluate("[level,clearance,magnification(),gl.getError()]"));
await page.screenshot({path:'test16.png'});
await press('r');
await page.evaluate("dPos=[2,2,2];front=unit([-1,-1,-1]);right=unit(cross(front,[0,1,0]));up=cross(right,front);dLocate();travelDodeca(front,1400);invalidate()");
await page.waitForFunction("sample===9 && !changed && level>1000");console.log('Dodecahedron deep',await page.evaluate('[level,magnification(),clearance,gl.getError()]'));
await page.screenshot({path:'test13.png'});
await page.evaluate("for(let i=0;i<26000&&level;i++)travelDodeca(mul(front,-1),.077);invalidate()");
await page.waitForFunction("sample===9 && level===0 && !changed");
console.log('Flight out',await page.evaluate('[level,clearance,gl.getError()]'));
await press("4");await page.waitForFunction("map===3 && sample===9");
await press("5");await page.waitForFunction("map===4 && sample===9");
await press("4");await page.waitForFunction("map===3 && sample===9");
await page.click("#settings");await page.click("#generalTab");
await page.screenshot({path:"test10.png"});
for(const n of ['5','10','6']){
 await page.selectOption('#order',n);
 await page.waitForFunction('sample===9 && !changed');
 console.log("Kleinian",n,await page.evaluate('[kPower,clearance,level,gl.getError()]'));
 assert(Math.abs(await page.evaluate('kPower')-1/(Math.cos(Math.PI/Number(n))**2))<1e-12);
}
await press('Escape');
await page.click('#play');await wait(850);await press('g');await wait(260);
assert(await page.evaluate("!auto && kFolds>0 && level !== 0"));
await press("r");
await page.waitForFunction("map===3 && sample===9 && !changed");
await page.evaluate("travelKlein(front,6200);invalidate()");
await page.waitForFunction("map===3 && sample===9 && !changed");
console.log('Kleinian deep',await page.evaluate('[kFolds,level,magnification(),kBend,gl.getError()]'));
assert(await page.evaluate("kFolds>2500 && Number.isFinite(clearance) && clearance>0 && Number.isFinite(level)"));
await page.screenshot({path:"test11.png"});
await press('3');
await page.waitForFunction("map===2 && sample===9");
await page.click("#settings");assert(!(await page.locator("#order").isVisible()));await press('Escape');
await press('4');
await page.waitForFunction("map===3 && sample===9");
await page.click("#mapButton");await page.screenshot({path:"test12.png"});await page.click("#mapList button:nth-of-type(3)");
await page.waitForFunction("map===2 && sample===9");

await press('/');await page.click('#pyramidInfo summary');await press('Escape');
await page.click('#mapButton');await page.click('#mapList button:nth-of-type(2)');await page.waitForFunction("map===1 && sample===1");
await press('3');await page.waitForFunction("map===2 && sample===9");
await page.click('#play');await wait(680);await press('g');
assert(await page.evaluate("!auto && clearance<tetraStart"));
await press("r");await page.waitForFunction("clearance===tetraStart && sample===9");
await page.evaluate("tetraPos=[0,2,0];front=[0,-1,0];right=[1,0,0];up=[0,0,-1];locateTetra();travelTetra(front,1010);invalidate()");
await page.waitForFunction("sample===9 && level>1000");
console.log("Pyramid deep",await page.evaluate("[level,tetraCount,clearance,magnification(),gl.getError()]"));
await page.screenshot({path:"test9.png"});
await page.evaluate("for(let i=0;i<22000 && level>0;i++)travelTetra([0,1,0],.08);invalidate()");
await page.waitForFunction("sample===9 && level===0");
console.log('Flight out',await page.evaluate('[level,clearance,gl.getError()]'));
await press("r");await page.waitForFunction("clearance===tetraStart && sample===9");
await page.click("#mapButton");assert(await page.locator("#mapList").isVisible());await page.click("#mapList button:first-of-type");
await page.waitForFunction("map===0 && sample===9");
await press("2");await page.waitForFunction("map===1 && sample===1");
await page.click("#play");await wait(720);await press("g");
console.log("Travel ice",await page.evaluate("[level,clearance,iceStart,iceCount,gl.getError()]"));
assert(await page.evaluate("!auto && clearance<iceStart"));
await press("r");await page.waitForFunction("clearance===iceStart && sample===1");
await page.evaluate("icePos=[0,0,1];front=[0,0,-1];right=[1,0,0];up=[0,1,0];locateIce();travelIce(front,1300);invalidate()");
await page.waitForFunction("sample===1 && level>1000");
console.log("Koch deep",await page.evaluate("[level,clearance,iceCount,magnification(),gl.getError()]"));
await page.screenshot({path:"test8.png"});
await press('m');await press('1');await page.waitForFunction('map===0 && sample===9');

await page.screenshot({path:'test3.png'});
await page.mouse.click(990,280);await wait(450);
const x=await page.evaluate('front[0]');console.log('target',x);assert(x>.5);
await page.keyboard.down('w');await wait(760);await page.keyboard.up('w');
console.log('travel',await page.evaluate('[local,clearance,level,magnification()]'));
await page.mouse.move(570,350);await page.mouse.down();await page.mouse.move(380,390,{steps:5});await page.mouse.up();
assert((await page.evaluate('front[0]'))<x);
await page.mouse.wheel(0,-140);await wait(220);
await page.click('#play');await page.selectOption('#speed','2');
await wait(920);assert(await page.evaluate('auto && speed===2'));
await press('g');assert(await page.evaluate('!auto'));
await page.click('#settings');await page.click('#colorTab');await strips.nth(2).click();await page.click('#generalTab');await page.locator('#angle').press('ArrowRight');await press('Escape');
assert(await page.evaluate('palette===2 && !isModal()'));
await press('/');await page.click('summary:visible');await page.screenshot({path:'test4.png'});await press('Escape');
await press('h');assert(await page.evaluate('document.body.classList.contains("clean")'));await press('h');
const download=page.waitForEvent('download');await page.click('#shot');console.log((await download).suggestedFilename());
await press('r');assert(await page.evaluate('clearance===startRadius && level===0 && speed===1 && !auto'));
await page.click('#full');await wait(120);console.log("fullscreen",await page.evaluate('!!document.fullscreenElement'));
await press('f');await wait(120);
await page.evaluate('init([0,0,0],[1,1,0]);travel(front,1800);invalidate()');
await page.waitForFunction('sample===9 && level>1000');
console.log("Deep",await page.evaluate('[level,magnification(),gl.getError()]'));await page.screenshot({path:'test5.png'});
await press('r');
const mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
mobile.on("pageerror",e=>errs.push(e.message));await mobile.goto(url+'#kleinian');await mobile.waitForFunction("worlds[map].key==='kleinian' && sample>0");
assert(await mobile.locator('#pad').isVisible());await mobile.tap('#play');await mobile.waitForTimeout(300);assert(await mobile.evaluate("auto"));
await mobile.tap('#play');await mobile.tap('#home');await mobile.waitForTimeout(500);
await mobile.waitForFunction("sample===9 && !changed");
await mobile.screenshot({path:'test7.png'});
await mobile.tap('#settings');await mobile.tap('#airTab');
await mobile.tap('#airEnabled');
await mobile.waitForFunction("atmosphere.key()==='off' && !changed");
await mobile.tap('#airEnabled');await mobile.tap('#colorTab');
await mobile.tap('#paletteGrid button:nth-child(8)');
await mobile.waitForFunction("palette===7 && !changed && sample>0");
assert.equal(await mobile.locator('#paletteGrid [aria-pressed=true]').textContent(),'Lagoon');
await mobile.screenshot({path:'palettes-mobile.png'});
await mobile.tap('#options .close');
await mobile.tap('#mapButton');await mobile.screenshot({path:'caram-menu.png'});
await mobile.tap('#mapList button:nth-of-type(6)');await mobile.waitForFunction("map===5 && sample>0");
await mobile.tap('#mapButton');await mobile.tap('#mapList button:nth-of-type(7)');
await mobile.waitForFunction("map===6 && sample>0");
const screenRight=await mobile.evaluate("right.slice()");
await mobile.locator('canvas[tabindex]').tap({position:{x:260,y:392}});
await mobile.waitForFunction(axis=>dot(front,axis)>.045,screenRight);
await mobile.tap('#mapButton');
await mobile.tap('#mapList button:nth-of-type(4)');await mobile.waitForFunction("map===3 && sample>0");
await mobile.tap('#mapButton');await mobile.tap('#mapList button:nth-of-type(6)');
await mobile.waitForFunction("map===5 && !changed && sample>0");
await mobile.locator('canvas[tabindex]').tap({position:{x:260,y:392}});
await mobile.waitForTimeout(400);assert(await mobile.evaluate('front[0]>.05'));
for(const key of ['kleinian','kleinian5','carambollage','bayrak','noron','eksen','escher']){
 await mobile.goto(url+'#'+key);await mobile.reload();
 await mobile.waitForFunction(key=>worlds[map].key===key && sample>0,key);
}
assert.equal(await mobile.evaluate('gl.getError()'),0);console.log('Errors',errs);assert(!errs.length);
}finally{await browser.close()}
})();




