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
const wait=ms=>page.waitForTimeout(ms),press=s=>page.keyboard.press(s);


await page.waitForFunction("map===worlds.length-1 && sample>0 && !changed");
const maps=await page.evaluate(()=>worlds.map(w=>w.key));
assert.equal(maps.length,new Set(maps).size);
assert.equal(await page.locator('#mapList button').count(),maps.length);
await page.waitForFunction("sample===9");
await page.screenshot({path:"Onizleme.png"});
for(let i=0;i<maps.length;i++){
 await press('m');
 await page.locator('#mapList button').nth(i).click();
 await page.waitForFunction(i=>map===i && !changed && sample>0,i);
 assert(await page.evaluate(()=>Number.isFinite(clearance) && clearance>0 && gl.getError()===0 && !!document.getElementById(worlds[map].info) && !!document.querySelector(worlds[map].symbol)));
}
console.log('Maps',maps);
// Exercise the final colour pass of every renderer, including mesh post-processing.
const rampNames=['Solstice','Eclipse','Iris','Lagoon','Ember','Glacier','Orchid','Classic'];
await page.click('#settings');
assert.deepEqual(await page.locator('#paletteGrid button').allTextContents(),rampNames);
assert.equal(await page.locator('#palette option').count(),12);
await page.getByRole('button',{name:'Iris',exact:true}).click();
await page.waitForFunction("sample===9 && !changed && palette===6");
assert.equal(await page.locator('#palette').inputValue(),'Iris');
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
 ctx.drawImage(canvas,0,0);
 const after=ctx.getImageData(0,0,png.width,png.height).data;
 return before.every((v,i)=>v===after[i]);
},saved.toString('base64')));
await page.click('#settings');
await page.selectOption('#palette',{index:0});
assert.equal(await page.locator('#paletteGrid [aria-pressed=true]').count(),0);
await press('Escape');
const rampResults=await page.evaluate(()=>{
 const results=[];
 for(let i=0;i<worlds.length;i++){
  selectMap(i);
  const sums=new Set();
  for(const index of [0,4,5,6,7,8,9,10,11]){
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
console.log('Map colour counts (native + 8 ramps)',rampResults);
assert(rampResults.every(n=>n===9));


await press('6');await press('7');
const carReady=()=>page.waitForFunction("map===6 && sample===9 && !changed");
await carReady();
assert.equal(await page.locator('#mapButton span').innerText(),'Carambollage');
assert.equal(await page.locator('#angle').inputValue(),'53');
await page.click('#controls');await page.click('#caramInfo summary');
assert(await page.locator('#caramInfo p').first().isVisible());await press('Escape');
await page.click('#settings');assert(!(await page.locator('#order').isVisible()));
await page.selectOption('#palette',{index:2});await press('Escape');await carReady();
assert.equal(await page.evaluate('palette'),2);
await page.click('#settings');await page.selectOption('#palette',{index:0});await press('Escape');
await page.click('#fast');await press('Space');
await page.waitForFunction('caNumber(caCoord[1])<1.25');
await press('Space');
assert(await page.evaluate('speed===2 && !auto && clearance>0'));
await press('r');await carReady();
assert(await page.evaluate("caStart===clearance && Math.abs(caStart-.8950984)<1e-6 && level===0 && speed===1"));
await page.evaluate("travelCarambollage(front,2.1);changed=true");await carReady();
await page.screenshot({path:'caram-near.png'});
await page.evaluate("travelCarambollage(front,9);changed=true");await carReady();
await page.screenshot({path:'caram-arch.png'});
const caShot=page.waitForEvent('download');await press('p');assert((await caShot).suggestedFilename().endsWith('.png'));
await page.evaluate("travelCarambollage(right,.41);travelCarambollage(up,.1);rotate(.17,-.08);changed=true");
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
 changed=true;
 return {level,bits:caBits,maxStep,zoom:magnification(),finite:[...view.axes.flat(),...view.origin,view.radius,...view.bend].every(Number.isFinite)};
});
console.log('Carambollage deep',carDeep);
assert(carDeep.level>300 && carDeep.bits>carDeep.level+60 && carDeep.maxStep<.13 && carDeep.finite);
await carReady();await page.screenshot({path:'caram-deep.png'});
assert(await page.evaluate('gl.getError()===0 && clearance>0'));
await page.evaluate(`for(let i=0;i<10000 && (level>0 || caNumber(caCoord[1])<caEye[1]);i++)travelCarambollage(mul(front,-1),.05);changed=true`);
await carReady();
assert(await page.evaluate("level===0 && caBits===112 && clearance>0 && len(add(caCoord.map(x=>caNumber(x)),caEye,-1))<.055 && gl.getError()===0"));
await page.screenshot({path:'caram-out.png'});
console.log('Carambollage exit',await page.evaluate('[level,clearance,magnification()]'));
await press('r');await carReady();


await press('4');await press('6');
const fiveReady=()=>page.waitForFunction("map===5 && sample===9 && !changed");
await fiveReady();
assert.equal(await page.locator('#mapButton span').innerText(),'Kleinian 5-Fold');
await page.click('#controls');await page.click('#fiveInfo summary');
assert(await page.locator('#fiveInfo p').first().isVisible());await press('Escape');
await page.click('#settings');assert(!(await page.locator('#order').isVisible()));
await page.selectOption('#palette',{index:3});await press('Escape');await fiveReady();
assert.equal(await page.evaluate('palette'),3);
await page.click('#settings');await page.selectOption('#palette',{index:0});await press('Escape');
await page.click('#fast');await press('Space');await wait(420);await press('Space');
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
await page.evaluate("travelFive(front,3);changed=true");await fiveReady();
await page.screenshot({path:'five-close.png'});
await page.evaluate("travelFive(front,6);changed=true");await fiveReady();
await page.screenshot({path:'five-inside.png'});
assert(await page.evaluate('level>0 && clearance>0 && gl.getError()===0'));
await page.evaluate("travelFive(right,.35);rotate(.11,.08,.02);changed=true");await fiveReady();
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
 changed=true;
 return {level,maxStep,frames:f5Frames.length,zoom:magnification()};
});
console.log('Five deep',deepFive);
assert(deepFive.frames>20 && deepFive.maxStep<.1);
await fiveReady();await page.screenshot({path:'five-deep.png'});
assert(await page.evaluate('clearance>0 && f5View.axes.flat().every(Number.isFinite) && gl.getError()===0'));
await page.evaluate(`for(let i=0;i<30000 && (level>0 || len(f5Local)<2);i++)travelFive(mul(front,-1),.06);changed=true`);
await fiveReady();
assert(await page.evaluate("f5Frames.length===1 && level===0 && len(f5Local)>=2 && len(f5Local)<2.1 && clearance>0 && gl.getError()===0"));
await page.screenshot({path:'five-out.png'});
console.log('Five exit',await page.evaluate('[level,clearance,magnification()]'));
await press('r');await fiveReady();


await press("5");
await page.waitForFunction("map===4 && sample===9 && !changed");

await page.click('#controls');await page.click('#dodecInfo summary');await press('Escape');
await press('m');await page.screenshot({path:'test14.png'});await press('m');
await page.evaluate("travelDodeca(front,3.2);changed=true");await page.waitForFunction("sample===9 && !changed");
await page.screenshot({path:'test15.png'});
await page.evaluate("travelDodeca(front,29);changed=true");await page.waitForFunction("sample===9 && !changed");
console.log("Default route",await page.evaluate("[level,clearance,magnification(),gl.getError()]"));
await page.screenshot({path:'test16.png'});
await press('r');
await page.evaluate("dPos=[2,2,2];front=unit([-1,-1,-1]);right=unit(cross(front,[0,1,0]));up=cross(right,front);dLocate();travelDodeca(front,1400);changed=true");
await page.waitForFunction("sample===9 && !changed && level>1000");console.log('Dodecahedron deep',await page.evaluate('[level,magnification(),clearance,gl.getError()]'));
await page.screenshot({path:'test13.png'});
await page.evaluate("for(let i=0;i<26000&&level;i++)travelDodeca(mul(front,-1),.077);changed=true");
await page.waitForFunction("sample===9 && level===0 && !changed");
console.log('Flight out',await page.evaluate('[level,clearance,gl.getError()]'));
await press("4");await page.waitForFunction("map===3 && sample===9");
await press("5");await page.waitForFunction("map===4 && sample===9");
await press("4");await page.waitForFunction("map===3 && sample===9");
await page.click("#settings");
await page.screenshot({path:"test10.png"});
for(const n of ['5','10','6']){
 await page.selectOption('#order',n);
 await page.waitForFunction('sample===9 && !changed');
 console.log("Kleinian",n,await page.evaluate('[kPower,clearance,level,gl.getError()]'));
 assert(Math.abs(await page.evaluate('kPower')-1/(Math.cos(Math.PI/Number(n))**2))<1e-12);
}
await press('Escape');
await page.click('#play');await wait(850);await press('Space');await wait(260);
assert(await page.evaluate("!auto && kFolds>0 && level !== 0"));
await press("r");
await page.waitForFunction("map===3 && sample===9 && !changed");
await page.evaluate("travelKlein(front,6200);changed=true");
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

await page.click('#controls');await page.click('#pyramidInfo summary');await press('Escape');
await page.click('#mapButton');await page.click('#mapList button:nth-of-type(2)');await page.waitForFunction("map===1 && sample===1");
await press('3');await page.waitForFunction("map===2 && sample===9");
await page.click('#play');await wait(680);await press('Space');
assert(await page.evaluate("!auto && clearance<tetraStart"));
await press("r");await page.waitForFunction("clearance===tetraStart && sample===9");
await page.evaluate("tetraPos=[0,2,0];front=[0,-1,0];right=[1,0,0];up=[0,0,-1];locateTetra();travelTetra(front,1010);changed=true");
await page.waitForFunction("sample===9 && level>1000");
console.log("Pyramid deep",await page.evaluate("[level,tetraCount,clearance,magnification(),gl.getError()]"));
await page.screenshot({path:"test9.png"});
await page.evaluate("for(let i=0;i<22000 && level>0;i++)travelTetra([0,1,0],.08);changed=true");
await page.waitForFunction("sample===9 && level===0");
console.log('Flight out',await page.evaluate('[level,clearance,gl.getError()]'));
await press("r");await page.waitForFunction("clearance===tetraStart && sample===9");
await page.click("#mapButton");assert(await page.locator("#mapList").isVisible());await page.click("#mapList button:first-of-type");
await page.waitForFunction("map===0 && sample===9");
await press("2");await page.waitForFunction("map===1 && sample===1");
await page.click("#play");await wait(720);await press("Space");
console.log("Travel ice",await page.evaluate("[level,clearance,iceStart,iceCount,gl.getError()]"));
assert(await page.evaluate("!auto && clearance<iceStart"));
await press("r");await page.waitForFunction("clearance===iceStart && sample===1");
await page.evaluate("icePos=[0,0,1];front=[0,0,-1];right=[1,0,0];up=[0,1,0];locateIce();travelIce(front,1300);changed=true");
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
await page.click('#fast');await page.click('#play');
await wait(920);assert(await page.evaluate('auto && speed===2'));
await press('Space');assert(await page.evaluate('!auto'));
await page.click('#settings');await page.selectOption('#palette',{index:2});await page.locator('#angle').press('ArrowRight');await press('Escape');
assert(await page.evaluate('palette===2 && !isModal()'));
await page.click('#controls');await page.click('summary:visible');await page.screenshot({path:'test4.png'});await press('Escape');
await press('h');assert(await page.evaluate('document.body.classList.contains("clean")'));await press('h');
const download=page.waitForEvent('download');await page.click('#shot');console.log((await download).suggestedFilename());
await press('r');assert(await page.evaluate('clearance===startRadius && level===0 && speed===1 && !auto'));
await page.click('#full');await wait(120);console.log("fullscreen",await page.evaluate('!!document.fullscreenElement'));
await press('f');await wait(120);
await page.evaluate('init([0,0,0],[1,1,0]);travel(front,1800);changed=true');
await page.waitForFunction('sample===9 && level>1000');
console.log("Deep",await page.evaluate('[level,magnification(),gl.getError()]'));await page.screenshot({path:'test5.png'});
await press('r');
const mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
mobile.on("pageerror",e=>errs.push(e.message));await mobile.goto(url);await mobile.waitForFunction("map===worlds.length-1 && sample>0");
assert(await mobile.locator('#pad').isVisible());await mobile.tap('#play');await mobile.waitForTimeout(300);assert(await mobile.evaluate("auto"));
await mobile.tap('#play');await mobile.tap('#home');await mobile.waitForTimeout(500);
await mobile.waitForFunction("sample===9 && !changed");
await mobile.screenshot({path:'test7.png'});
await mobile.tap('#settings');await mobile.tap('#paletteGrid button:nth-child(4)');
await mobile.waitForFunction("palette===7 && !changed && sample>0");
assert.equal(await mobile.locator('#paletteGrid [aria-pressed=true]').textContent(),'Lagoon');
await mobile.screenshot({path:'palettes-mobile.png'});
await mobile.tap('#options .close');
await mobile.tap('#mapButton');await mobile.screenshot({path:'caram-menu.png'});
await mobile.tap('#mapList button:nth-of-type(6)');await mobile.waitForFunction("map===5 && sample>0");
await mobile.tap('#mapButton');await mobile.tap('#mapList button:nth-of-type(7)');
await mobile.waitForFunction("map===6 && sample>0");
const screenRight=await mobile.evaluate("right.slice()");
await mobile.locator('canvas').tap({position:{x:260,y:392}});
await mobile.waitForFunction(axis=>dot(front,axis)>.045,screenRight);
await mobile.tap('#mapButton');
await mobile.tap('#mapList button:nth-of-type(4)');await mobile.waitForFunction("map===3 && sample>0");
await mobile.tap('#mapButton');await mobile.tap('#mapList button:nth-of-type(6)');
await mobile.waitForFunction("map===5 && !changed && sample>0");
await mobile.locator('canvas').tap({position:{x:260,y:392}});
await mobile.waitForTimeout(400);assert(await mobile.evaluate('front[0]>.05'));
for(const key of ['kleinian','kleinian5','carambollage']){
 await mobile.goto(url+'#'+key);await mobile.reload();
 await mobile.waitForFunction(key=>worlds[map].key===key && sample>0,key);
}
assert.equal(await mobile.evaluate('gl.getError()'),0);console.log('Errors',errs);assert(!errs.length);
}finally{await browser.close()}
})();



