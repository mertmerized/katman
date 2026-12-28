// Compare complete frames at identical resolution. Run builds sequentially.
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const current=path.join(__dirname,'../index.html');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  for(const file of [...process.argv.slice(2),current]){
   const page=await browser.newPage({viewport:{width:960,height:540},reducedMotion:'reduce'});
   page.on('pageerror',console.error);
   await page.goto(pathToFileURL(path.resolve(file)).href);
   const flight=process.env.FLIGHT_GPU==='1';
   await page.waitForFunction(flight?'sample>0':'!queued && !changed && sample===9');
   console.log(file);
   console.log('Completed frame batches, ms per frame',await page.evaluate(async flight=>{
    const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
    const pixel=new Uint8Array(4);
    const result={};
    function sync(){
     gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
     if(gl.getError())throw Error('WebGL error');
    }
    const median=arr=>+arr.sort((a,b)=>a-b)[arr.length>>1].toFixed(2);
    // Each synchronous batch follows exactly the same path. Avoid measuring
    // a separate GPU round trip for every draw or timing shader compilation.
    for(const i of (flight?[4,3,6,5]:[3,5,6,1,2,0,4])){
     const times=[],queries=[];
     selectMap(i);
     for(let n=0;n<(flight?9:6);n++){
      home();setAuto(true);
      if(flight)worlds[map].travel(front,1.3);
      sync();
      const q=ext && gl.createQuery();
      if(q)gl.beginQuery(ext.TIME_ELAPSED_EXT,q);
      const t=performance.now();
      for(let j=0;j<8;j++){
       worlds[map].travel(front,.035);
       worlds[map].render(flight?800:640,flight?450:360,0);
      }
      if(q)gl.endQuery(ext.TIME_ELAPSED_EXT);
      sync();
      if(n)times.push((performance.now()-t)/8);
      if(q)queries.push(q);
     }
     const row={wall:median(times)};
     if(ext){
      const gpu=[];
      for(let i=0;i<20 && !gl.getQueryParameter(queries.at(-1),gl.QUERY_RESULT_AVAILABLE);i++)
       await new Promise(r=>setTimeout(r,5));
      const disjoint=gl.getParameter(ext.GPU_DISJOINT_EXT);
      for(const q of queries){
       if(q!==queries[0] && !disjoint && gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))
        gpu.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/8e6);
       gl.deleteQuery(q);
      }
      if(gpu.length)row.gpu=median(gpu);
     }
     result[worlds[i].key]=row;
     setAuto(false);home();
    }
    return result;
   },flight));
   if(flight){await page.close();continue}
   await page.evaluate(()=>{selectMap(6);home()});
   await page.waitForFunction('!queued && !changed && sample===9');
   console.log('Atmosphere changes at 960x540',await page.evaluate(async()=>{
    const air=document.querySelectorAll('#airOptions input[type=range]')[1];
    const render=worlds[map].render,times=[],draws=[];
    let count=0;
    worlds[map].render=(...args)=>{count++;return render(...args)};
    for(const value of [33,55,77,44,22]){
     count=0;
     const t=performance.now();
     air.value=value;air.oninput();
     while(queued||changed||sample!==9)await new Promise(r=>requestAnimationFrame(r));
     gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
     if(gl.getError())throw Error('WebGL error');
     times.push(Math.round(performance.now()-t));draws.push(count);
    }
    return {times,draws};
   }));
   await page.close();
  }
 }finally{await browser.close()}
})();
