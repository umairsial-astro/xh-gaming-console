import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const base=process.env.GUIDE_TEST_URL||'http://127.0.0.1:19381/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-gpu']});
const qa=new URL('../qa/',import.meta.url);await mkdir(qa,{recursive:true});
const shot=(page,n)=>page.screenshot({path:new URL(n+'.png',qa).pathname});
const layout=page=>page.evaluate(()=>Object.fromEntries(['#guide','.archive-header','.guide-scroll','.archive-body','.guide-navigation','.guide-filter','#object-list','.object-view','#model-host','.guide-photo-credit','.guide-extra-tools','.object-info','#model-name'].map(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect(),c=getComputedStyle(e);return [s,{top:r.top,bottom:r.bottom,height:r.height,scroll:e.scrollTop,scrollHeight:e.scrollHeight,clientHeight:e.clientHeight,overflow:c.overflowY}];})));
try{
 for(const [width,height,fix] of [[1363,936,false],[1363,936,true],[1024,768,true],[901,550,true],[390,844,true]]){
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1});
  const page=await context.newPage();
  if(!fix)await page.route('**/styles-guide-columns-v183.css',r=>r.fulfill({contentType:'text/css',body:''}));
  page.on('pageerror',e=>console.log('pageerror',e.message));
  await page.goto(base,{waitUntil:'domcontentloaded',timeout:30000});
  await page.locator('#options').click({timeout:30000});await page.locator('#guide-open').click();
  const neptune=page.locator('[data-model="neptune-opal-2018c"]');
  await neptune.waitFor({state:'visible',timeout:30000});
  await neptune.click();await page.getByRole('button',{name:'Show archive contrast'}).waitFor({state:'visible'});
  await page.waitForFunction(()=>!document.querySelector('[data-guide-action="opal-view"]').disabled);
  const source=await layout(page);
  await page.getByRole('button',{name:'Show archive contrast'}).click();
  await page.waitForFunction(()=>document.querySelector('[data-guide-action="opal-view"]')?.textContent==='Show source reflectance color'&&!document.querySelector('[data-guide-action="opal-view"]').disabled);
  const contrast=await layout(page);await shot(page,width+'x'+height+'-'+(fix?'fixed':'baseline')+'-contrast');
  console.log(width,height,fix,{parentScroll:contrast['.guide-scroll'].scroll,canvasTop:contrast['#model-host'].top,canvasBottom:contrast['#model-host'].bottom,canvasHeight:contrast['#model-host'].height,scrollTop:contrast['.guide-scroll'].top,scrollBottom:contrast['.guide-scroll'].bottom,list:contrast['#object-list'].scroll,right:contrast['.object-info'].scroll,detailTop:contrast['#model-name'].top});
  if(width>=901&&fix){
   assert.equal(contrast['.guide-scroll'].scroll,0);assert.equal(contrast['.guide-scroll'].overflow,'clip');assert(contrast['#model-host'].bottom<=contrast['.guide-scroll'].bottom);if(width>901)assert(contrast['#model-host'].top>=contrast['.guide-scroll'].top);else assert(contrast['#model-host'].height>=120);assert(contrast['#model-name'].top>=contrast['.guide-scroll'].top);assert(contrast['.object-info'].scrollHeight>contrast['.object-info'].clientHeight);assert.equal(contrast['.object-info'].overflow,'auto');assert(contrast['#object-list'].scroll>0);assert(contrast['.guide-photo-credit'].top>=contrast['#model-host'].bottom);if(width===1363){assert(contrast['#model-host'].height>=350&&contrast['#model-host'].height<=470);assert(Math.abs(source['#model-host'].height+source['.guide-photo-credit'].height-contrast['#model-host'].height-contrast['.guide-photo-credit'].height)<=2);}
   await page.locator('.object-info').evaluate(e=>e.scrollTop=e.scrollHeight);const right=await layout(page);assert(right['.object-info'].scroll>0);assert.equal(right['.guide-scroll'].scroll,0);assert.equal(right['#model-host'].top,contrast['#model-host'].top);assert.equal(right['#object-list'].scroll,contrast['#object-list'].scroll);
   await page.getByRole('button',{name:'Show source reflectance color'}).click();await page.waitForFunction(()=>document.querySelector('[data-guide-action="opal-view"]')?.textContent==='Show archive contrast'&&!document.querySelector('[data-guide-action="opal-view"]').disabled);const back=await layout(page);assert.equal(back['.guide-scroll'].scroll,0);if(width>901)assert.equal(back['#model-host'].top,contrast['#model-host'].top);assert(back['.object-info'].scroll>0);
   await page.locator('[data-model="neptune-webb"]').click();assert.equal(await page.locator('.object-info').evaluate(e=>e.scrollTop),0);await neptune.click();await page.waitForFunction(()=>!document.querySelector('[data-guide-action="opal-view"]').disabled);
   // Source library toggle excludes the separate atmosphere iframe from desktop clip.
   await page.locator('#guide-atmosphere').click();await page.waitForFunction(()=>!document.querySelector('#guide-atmosphere-slot').hidden);assert.equal(await page.locator('.guide-scroll').evaluate(e=>getComputedStyle(e).overflowY),'auto');await page.locator('#guide-atmosphere').click();assert.equal(await page.locator('.guide-scroll').evaluate(e=>getComputedStyle(e).overflowY),'clip');
  }else if(!fix){assert(contrast['.guide-scroll'].scroll>0);assert(contrast['#model-host'].top<contrast['.guide-scroll'].top);}else{
   assert.equal(contrast['.guide-scroll'].overflow,'auto');assert(contrast['.guide-scroll'].scrollHeight>contrast['.guide-scroll'].clientHeight);assert(await page.getByRole('button',{name:'Show source reflectance color'}).isVisible());
  }
  await context.close();
 }
 console.log('PASS actual native Object Library source selection/contrast, independent desktop scroll, unchanged mobile stack and atmosphere panel');
}finally{await browser.close();}
