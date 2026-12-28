// npm run perf [-- path/to/earlier/index.html]
// Run one copy at a time. A GPU readback measures completed work, not submission.
const {chromium}=require('playwright-core');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const file=path.resolve(process.argv[2]||path.join(__dirname,'../index.html'));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const viewport={width:1280,height:720};
  const page=await browser.newPage({viewport});
  page.on('pageerror',console.error);
  // Schedule frames manually so both versions follow the same camera path.
  await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
  await page.goto(pathToFileURL(file).href);
  console.log(await page.evaluate(()=>{
   const ext=gl.getExtension('WEBGL_debug_renderer_info');
   return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
  }));
  const maps=await page.evaluate(()=>worlds.map(w=>w.key));
  for(const key of maps){
   const result=await page.evaluate(key=>{
    const index=worlds.findIndex(w=>w.key===key),world=worlds[index];
    selectMap(index);
    const pixel=new Uint8Array(4);
    function run(motion){
     home();
     setAuto(motion);
     const times=[];
     for(let j=0;j<15;j++){
      const start=performance.now();
      if(motion)world.travel(front,.035);
      changed=motion;
      world.render(motion?640:960,motion?360:540,0);
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
      if(j>=4)times.push(performance.now()-start);
     }
     if(gl.getError())throw Error('WebGL '+key);
     return +times.sort((a,b)=>a-b)[5].toFixed(2);
    }
    return {motion640ms:run(true),still960ms:run(false)};
   },key);
   console.log(key,result);
  }
  console.log('Deep camera CPU',await page.evaluate(()=>{
   selectMap(6);home();
   for(let j=0;j<7000;j++)travelCarambollage(front,.05);
   // 300 look directions at one location, including the initial cold transform.
   const start=performance.now();
   let sum=0;
   for(let j=0;j<300;j++){rotate(.002,0);sum+=caOrbit(true).radius}
   const look=performance.now()-start;
   for(let j=0;j<300;j++){travelCarambollage(front,.005);sum+=caOrbit(true).radius}
   if(!Number.isFinite(sum))throw Error('Invalid deep view');
   return {look300ms:+look.toFixed(2),travel300ms:+(performance.now()-start-look).toFixed(2)};
  }));
  await page.close();
  const live=await browser.newPage({viewport,reducedMotion:'reduce'});
  live.on('pageerror',console.error);
  await live.addInitScript(()=>{
   const request=window.requestAnimationFrame.bind(window);
   window.framesRequested=0;
   window.requestAnimationFrame=cb=>{window.framesRequested++;return request(cb)};
  });
  await live.goto(pathToFileURL(file).href+'#carambollage');
  await live.waitForFunction('sample===9 && !changed');
  console.log('Idle callbacks requested in 1 s',await live.evaluate(async()=>{
   const before=framesRequested;
   await new Promise(r=>setTimeout(r,1000));
   return framesRequested-before;
  }));
  // Animated specks change canvas pixels independently of the cached scene.
  await live.waitForFunction('!atmosphere.animated() && !atmosphere.idle && sample===9 && !changed && homeCache?.key===homeKey()');
  console.log('Reset ms',await live.evaluate(async()=>{
   const next=()=>new Promise(resolve=>requestAnimationFrame(resolve)),times=[];
   const first=canvas.toDataURL();
   for(let i=0;i<5;i++){
    setAuto(true);await next();await next();setAuto(false);
    const start=performance.now();
    home();
    while(sample!==9 || changed)await next();
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
    times.push(Math.round(performance.now()-start));
    if(gl.getError() || first!==canvas.toDataURL())throw Error('Reset image changed');
   }
   return times;
  }));
  await live.emulateMedia({reducedMotion:'no-preference'});
  const qualityIndex=Number(process.env.PERF_QUALITY||0);
  console.log('Quality',qualityIndex);
  for(const i of [6,5,3]){
   await live.evaluate(([i,q])=>{quality=q;selectMap(i);home()},[i,qualityIndex]);
   await live.waitForFunction('sample===(quality===3?3:quality===1?5:9) && !changed');
   // Measure completed animation callbacks during auto flight after warmup.
   console.log(await live.evaluate(async()=>{
    const times=[],widths=[];
    setSpeed(.5);setAuto(true);
    const start=performance.now();
    await new Promise(done=>requestAnimationFrame(function check(now){
     if(now-start>450){times.push(now);widths.push(canvas.width)}
     if(now-start<3450)requestAnimationFrame(check);else done();
    }));
    setAuto(false);
    if(times.length<2 || gl.getError())throw Error('Flight failed');
    const fps=(times.length-1)*1000/(times.at(-1)-times[0]);
    return {map:worlds[map].key,fps:+fps.toFixed(1),p95ms:+times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)[Math.floor(.95*(times.length-1))].toFixed(1),minWidth:Math.min(...widths),maxWidth:Math.max(...widths)};
   }));
  }
 }finally{await browser.close()}
})();
