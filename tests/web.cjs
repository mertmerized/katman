const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,hasTouch:true});
  const audio=[],errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://game.test/**',route=>{
   const file=new URL(route.request().url()).pathname.slice(1);
   if(file.endsWith('.mp3'))audio.push(file);
   return route.fulfill({path:path.join(__dirname,'../dist',file)});
  });
  await page.addInitScript(()=>{
   const decode=AudioContext.prototype.decodeAudioData;
   window.decoded=0;
   AudioContext.prototype.decodeAudioData=async function(data){
    const buffer=await decode.call(this,data);
    if(buffer.duration>0)window.decoded++;
    return buffer;
   };
  });
  await page.goto('https://game.test/index.html');
  await page.waitForFunction('sample>0');
  assert.deepEqual(audio,[]);
  await page.tap('#settings');
  await page.waitForFunction('decoded===1');
  await page.selectOption('#quality',{index:3});
  await page.keyboard.press('Escape');
  const count=await page.evaluate("worlds.length"); for(let i=0;i<count;i++){
   await page.evaluate(i=>{selectMap(i);setAuto(true)},i);
   await page.waitForFunction('!changed && sample===0 && canvas.width*canvas.height<121000');
   await page.evaluate(()=>setAuto(false));
   await page.waitForFunction('!queued && !changed && sample===(map===1?1:3)');
   assert.equal(await page.evaluate('gl.getError()'),0);
  }
  await page.evaluate(()=>{const s=$('soundscape');s.selectedIndex=1;s.onchange()});
  await page.waitForFunction('decoded===2');
  assert.deepEqual(audio,['audio/bulutsu.mp3','audio/kristal.mp3']);
  assert.deepEqual(errors,[]);
  console.log('Web OK: lazy audio, Turbo flight and rest on all maps');
 }finally{await browser.close()}
})();
