import * as T from '../vendor/three/three.module.min.js';
import fs from 'node:fs/promises';import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),sharp=require('sharp'),{createCanvas,loadImage,ImageData}=require('@napi-rs/canvas');
globalThis.Image=class{};globalThis.self=globalThis;globalThis.navigator??={userAgent:'Node'};
const listeners=new Map;let imageCreated=0,imageAssigned=0;globalThis.document={hidden:false,addEventListener(k,v){listeners.set(k,v)},removeEventListener(k,v){listeners.delete(k)},createElement(tag){if(tag==='canvas'){const c=createCanvas(512,512),get=c.getContext.bind(c);c.getContext=(type,...a)=>type==='webgl2'?null:get(type,...a);Object.defineProperty(c,'data',{value:undefined});c.style={};c.setAttribute=()=>{};return c;}if(tag==='img'){imageCreated++;return {style:{},setAttribute(){},set src(v){this._src=v;imageAssigned++},get src(){return this._src}}}return {style:{},setAttribute(){}}}};
globalThis.ResizeObserver=class{observe(){}disconnect(){}};globalThis.devicePixelRatio=1;
const raf=new Map;let id=0;globalThis.requestAnimationFrame=cb=>{const n=++id;raf.set(n,cb);return n};globalThis.cancelAnimationFrame=n=>raf.delete(n);
const host=()=>({dataset:{},children:[],className:'',style:{},parentElement:{style:{setProperty(){},removeProperty(){}}},replaceChildren(...x){this.children=x},append(x){this.children.push(x)},getBoundingClientRect(){return {width:740,height:420}}});

const baseFetch=globalThis.fetch;
globalThis.fetch=async (url,opts)=>{const s=typeof url==='string'?url:url.url||String(url);if(s.startsWith('file:')){const b=await fs.readFile(fileURLToPath(s));return new Response(b,{status:200});}return baseFetch(url,opts);};
globalThis.createImageBitmap=async blob=>{const {data,info}=await sharp(Buffer.from(await blob.arrayBuffer())).ensureAlpha().raw().toBuffer({resolveWithObject:true});return {data:new Uint8Array(data),width:info.width,height:info.height,close(){}};};
T.TextureLoader.prototype.load=function(url,ok,progress,fail){const t=new T.DataTexture();(async()=>{const b=url.startsWith('data:')?Buffer.from(url.split(',')[1],'base64'):await fs.readFile(url.startsWith('file:')?fileURLToPath(url):url);const {data,info}=await sharp(b).ensureAlpha().raw().toBuffer({resolveWithObject:true});t.image={data:new Uint8Array(data),width:info.width,height:info.height};t.flipY=true;t.needsUpdate=true;ok?.(t);})().catch(fail);return t;};



const {Cinematic,SHOTS,cinematicPlan,cinematicAnomalyPlate}=await import('../src/cinematic-v131.mjs');
const {RenderStage}=await import('../src/render-stage-continuity-v124.mjs');

const {SoftwareRaster}=await import('../src/software-raster-source-occlusion-v149.mjs');
const source=(await import('../assets/cinematics/blackhole.mjs')).default,bytes=Buffer.from(source.split(',')[1],'base64'),meta=await sharp(bytes).metadata();
const dir=process.env.WTS_QA_DIR;if(dir)await fs.mkdir(dir,{recursive:true});
for(let index=0;index<3;index++)for(let j=0;j<=1000;j++){const p=cinematicPlan(index,j/1000),art=cinematicAnomalyPlate(index,p.mode,p);
 if(index===1&&p.mode==='cockpit'){assert.equal(art.opacity,'1');assert.match(art.transform,/^translate\(-8\.3%, -30%\) scale\(0\.(70|7|88)\)$/);}
 else {assert.equal(art.opacity,p.mode==='hole'?'1':'0');assert.equal(art.transform,'scale('+(p.mode==='hole'?(p.holeScale||1.12):1)+')');}
}
assert.deepEqual(cinematicAnomalyPlate(1,'hole',{mode:'cockpit'}),{opacity:'1',transform:'scale(1.12)'}); // actual source-failure fallback unchanged
// Reproduce existing CSS contain+centred transform against the actual source
// native output, mathematically compositing only under transparent pixels.
// This is a native composition test, not a hardware or browser CSS benchmark.
async function composite(native,w,h,style){assert.equal(style.opacity,'1');const m=style.transform.match(/translate\((-?[\d.]+)%,\s*(-?[\d.]+)%\) scale\(([\d.]+)\)/);assert(m);
 const cx=w*(.5+Number(m[1])/100),cy=h*(.5+Number(m[2])/100),scale=Number(m[3]),bw=Math.round(Math.min(w,h*meta.width/meta.height)*scale),bh=Math.round(bw*meta.height/meta.width),left=Math.round(cx-bw/2),top=Math.round(cy-bh/2),x=Math.max(0,left),y=Math.max(0,top),rw=Math.min(bw,w-left)-Math.max(0,-left),rh=Math.min(bh,h-top)-Math.max(0,-top);assert(rw>0&&rh>0);
 const plate=await sharp(bytes).resize(bw,bh,{fit:'fill'}).extract({left:Math.max(0,-left),top:Math.max(0,-top),width:rw,height:rh}).png().toBuffer();
 return sharp({create:{width:w,height:h,channels:4,background:'#000000'}}).composite([{input:plate,left:x,top:y},{input:Buffer.from(native),raw:{width:w,height:h,channels:4},left:0,top:0}]).raw().toBuffer();
}
for(const [w,h]of [[840,560],[844,390]]){
 const dst=host(),plate=host();dst.getBoundingClientRect=()=>({width:w,height:h});let advances=0,last=null;
 const cine=new Cinematic(dst,plate,'low',()=>advances++,()=>{},false,{camera:'first-person',sound:false});let capture=false;
 cine.stage.draw=(scene,camera)=>{last={scene,camera,pose:[camera.position.toArray(),camera.quaternion.toArray(),camera.fov],mode:dst.dataset.cinematicScene};if(capture){camera.aspect=w/h;camera.updateProjectionMatrix();scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const r=new SoftwareRaster(),rgba=new Uint8ClampedArray(w*h*4);r.draw(scene,camera,{data:rgba},w,h);last.rgba=rgba;}};
 const priorImages=imageCreated,priorAssigned=imageAssigned;
 capture=true;await cine.show(1,2400);capture=false;assert.equal(imageCreated-priorImages,1);assert.equal(imageAssigned-priorAssigned,1);let img=plate.children.find(o=>o.className?.includes('cinematic-hole'));assert(img);assert.equal(img.src,source);assert.equal(dst.dataset.cinematicScene,'cockpit');assert.equal(cine.elapsedMs,2400);
 async function check(tag){assert(last.rgba);const style={opacity:img.style.opacity,transform:img.style.transform};const result=await composite(last.rgba,w,h,style);let opaque=0,visible=0;for(let i=0;i<last.rgba.length;i+=4){if(last.rgba[i+3]===255){opaque++;assert.equal(result[i],last.rgba[i]);assert.equal(result[i+1],last.rgba[i+1]);assert.equal(result[i+2],last.rgba[i+2]);}else if(last.rgba[i+3]===0&&Math.max(result[i],result[i+1],result[i+2])>8)visible++;}assert(opaque>100000);assert(visible>8000);assert.equal(dst.dataset.location,cinematicPlan(1,cine.elapsedMs/SHOTS[1].duration).location);assert.deepEqual(last.camera.position.toArray(),cinematicPlan(1,cine.elapsedMs/SHOTS[1].duration).camera);console.log('actual native',w,h,tag,'opaque exact',opaque,'actual NASA pixels visible',visible,style);
  // The real browser holds one decoded HTML image and applies a constant
  // CSS transform. Measure a separate native canvas *cached* two-layer
  // composition, rather than charging image decode/PNG encode every frame.
  const fg=createCanvas(w,h),fc=fg.getContext('2d');fc.putImageData(new ImageData(last.rgba,w,h),0,0);
  const bg=await loadImage(bytes),out=createCanvas(w,h),ctx=out.getContext('2d'),scale=Number(style.transform.match(/scale\(([\d.]+)\)/)[1]),sw=Math.min(w,h*meta.width/meta.height)*scale,sh=sw*meta.height/meta.width;
  const times=[[],[]];for(let j=0;j<70;j++)for(const k of j%2?[1,0]:[0,1]){const start=process.cpuUsage();ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);if(k)ctx.drawImage(bg,w*.417-sw/2,h*.20-sh/2,sw,sh);ctx.drawImage(fg,0,0);const c=process.cpuUsage(start);if(j>=10)times[k].push((c.user+c.system)/1000);}console.log('native cached canvas composite CPU median ms (not browser CSS cost)',times.map(a=>a.sort((x,y)=>x-y)[a.length>>1]));
  if(dir){await sharp(Buffer.from(last.rgba),{raw:{width:w,height:h,channels:4}}).png().toFile(dir+'/'+w+'x'+h+'-'+tag+'-before.png');await sharp(result,{raw:{width:w,height:h,channels:4}}).png().toFile(dir+'/'+w+'x'+h+'-'+tag+'-after.png');}}
 await check('first');
 // Exact source stage advances in ordinary RAF updates, no second image
 // request. Stop at the known exterior shot and final cabin insert.
 let now=performance.now()+30;function tick(ms){const [key,fn]=[...raf][0];raf.delete(key);fn(now+=ms);}
 tick(0);
 while(cine.elapsedMs<8700)tick(Math.min(700,8700-cine.elapsedMs));
 assert.equal(dst.dataset.cinematicScene,'hole');assert.equal(img.style.transform,'scale('+cinematicPlan(1,cine.elapsedMs/15000).holeScale+')');assert.equal(img.style.opacity,'1');assert.equal(imageAssigned-priorAssigned,1);
 const prior=cine.elapsedMs,priorStyle=img.style.transform;document.hidden=true;listeners.get('visibilitychange')();tick(700);assert.equal(cine.elapsedMs,prior);assert.equal(img.style.transform,priorStyle);document.hidden=false;listeners.get('visibilitychange')();tick(0);assert.equal(cine.elapsedMs,prior);
 while(cine.elapsedMs<11600)tick(Math.min(700,11600-cine.elapsedMs));capture=true;tick(700);capture=false;assert(Math.abs(cine.elapsedMs-12300)<1e-7);assert.equal(dst.dataset.cinematicScene,'cockpit');assert.equal(imageAssigned-priorAssigned,1);await check('final');
 assert.equal(advances,0);assert.equal(cine.record.lastMode,'cockpit');cine.destroy();assert.equal(raf.size,0);assert(!cine.record);assert(!listeners.has('visibilitychange'));
 // Restore exact chapter time directly; header/story location and plate
 // return immediately, no need to replay prior chapter or alter a save.
 const rest=new Cinematic(host(),host(),'low',()=>advances++,()=>{},false,{sound:false});rest.stage.draw=()=>{};await rest.show(1,12300);const img2=rest.plate.children.find(o=>o.className?.includes('cinematic-hole'));assert.equal(rest.elapsedMs,12300);assert.equal(img2.style.transform,'translate(-8.3%, -30%) scale(0.88)');rest.destroy();assert.equal(raf.size,0);
}
console.log('PASS actual source anomaly cockpit two inserts, desktop and native mobile landscape, same chapter timing/camera, one already existing plate per show, source-failure fallback and exterior unchanged, pause/restore/destroy');
