// node tests/compare.cjs <previous index.html> [width]
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const width=Number(process.argv[3]||480),height=Math.round(width*9/16);
const old=process.argv[2],current=path.join(__dirname,'../index.html');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  async function run(file){
   const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
   page.on('pageerror',console.error);
   await page.addInitScript(()=>window.requestAnimationFrame=()=>0);
   await page.goto(pathToFileURL(path.resolve(file)).href);
   const frames=await page.evaluate(async()=>{
    const frames={};
    const rgba=new Uint8Array(innerWidth*innerHeight*4);
    async function check(name){
     gl.readPixels(0,0,innerWidth,innerHeight,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
     if(gl.getError())throw Error(name);
     frames[worlds[map].key+'/'+name]=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',rgba))).join('.');
    }
    for(let i=0;i<worlds.length;i++){
     selectMap(i);home();
     const render=pass=>worlds[i].render(innerWidth,innerHeight,pass,pass===(i===1?1:8));
     changed=false;
     for(let j=i===1?1:0;j<= (i===1?1:8);j++)render(j);
     await check('home');
     setAuto(true);
     for(const d of [.15,1.25,2.8]){
      worlds[i].travel(front,d);rotate(.06,.035);render(0);
      await check('move'+d);
     }
     setAuto(false);setPalette(7);changed=false;render(i===1?1:0);
     await check('near');
     if(i===6){
      home();for(let j=0;j<7000;j++)travelCarambollage(front,.05);
      changed=false;render(0);await check('deep');
     }
    }
    return frames;
   });
   await page.close();
   return frames;
  }
  const a=await run(old),b=await run(current);
  const diff=Object.keys(a).filter(k=>a[k]!==b[k]);
  console.log(width,height,Object.keys(a).length,'frames. Different:',diff);
  assert.deepEqual(diff,[]);
 }finally{await browser.close()}
})();
