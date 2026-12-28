// Fixed path, same number of frames and pixels per build. No GPU readback
// during the timed interval. RAF cadence is a proxy, not a display sensor.
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const files=[...process.argv.slice(2),path.join(__dirname,'../index.html')];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  for(const file of files){
   const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'});
   page.on('pageerror',console.error);
   await page.goto(pathToFileURL(path.resolve(file)).href);
   await page.waitForFunction('!queued && !changed && sample===9');
   console.log(file);
   await page.evaluate(()=>{
    // Lock wall-clock dependent simulation and adaptive rendering for A/B.
    const step=advance;
    advance=()=>step(1/60);
    adapt=()=>{};
   });
   for(const [index,width] of [[3,1120],[5,800],[6,800]]){
    const row=await page.evaluate(async({index,width})=>{
     const h=width*9/16;
     selectMap(index);home();budget=width*h;
     const times=[];
     setAuto(true);
     for(let j=0;j<151;j++){
      const t=await new Promise(resolve=>requestAnimationFrame(resolve));
      if(j>=30)times.push(t);
      if(canvas.width!==width || canvas.height!==h || !auto)throw Error('Uncontrolled flight');
     }
     setAuto(false);
     const spans=times.slice(1).map((t,j)=>t-times[j]).sort((a,b)=>a-b);
     const pixels=new Uint8Array(width*h*4);
     gl.readPixels(0,0,width,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
     if(gl.getError())throw Error('WebGL');
     const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',pixels))).map(b=>b.toString(16).padStart(2,'0')).join('');
     return {map:worlds[index].key,width,h,fps:+(120000/(times.at(-1)-times[0])).toFixed(2),
       p95ms:+spans[113].toFixed(1),over25ms:spans.filter(dt=>dt>25).length,hash};
    },{index,width});
    console.log(row);
   }
   await page.close();
  }
 }finally{await browser.close()}
})();
