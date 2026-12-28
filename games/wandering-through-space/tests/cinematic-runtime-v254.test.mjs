import * as T from '../vendor/three/three.module.min.js';
import fs from 'node:fs/promises';import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),sharp=require('sharp'),{createCanvas}=require('@napi-rs/canvas');
globalThis.Image=class{};globalThis.self=globalThis;globalThis.navigator??={userAgent:'Node'};
const listeners=new Map;globalThis.document={hidden:false,addEventListener(k,v){listeners.set(k,v)},removeEventListener(k,v){listeners.delete(k)},createElement(tag){if(tag==='canvas'){const c=createCanvas(512,512),get=c.getContext.bind(c);c.getContext=(type,...a)=>type==='webgl2'?null:get(type,...a);c.style={};c.setAttribute=()=>{};return c;}return {style:{},setAttribute(){}}}};
globalThis.ResizeObserver=class{observe(){}disconnect(){}};globalThis.devicePixelRatio=1;
const raf=new Map;let id=0;globalThis.requestAnimationFrame=cb=>{const n=++id;raf.set(n,cb);return n};globalThis.cancelAnimationFrame=n=>raf.delete(n);
const host=()=>({dataset:{},children:[],className:'',style:{},parentElement:{style:{setProperty(){},removeProperty(){}}},replaceChildren(...x){this.children=x},append(x){this.children.push(x)},getBoundingClientRect(){return {width:740,height:420}}});

const baseFetch=globalThis.fetch;
globalThis.fetch=async (url,opts)=>{const s=typeof url==='string'?url:url.url||String(url);if(s.startsWith('file:')){const b=await fs.readFile(fileURLToPath(s));return new Response(b,{status:200});}return baseFetch(url,opts);};
globalThis.createImageBitmap=async blob=>{const {data,info}=await sharp(Buffer.from(await blob.arrayBuffer())).ensureAlpha().raw().toBuffer({resolveWithObject:true});return {data:new Uint8Array(data),width:info.width,height:info.height,close(){}};};
T.TextureLoader.prototype.load=function(url,ok,progress,fail){const t=new T.DataTexture();(async()=>{const b=url.startsWith('data:')?Buffer.from(url.split(',')[1],'base64'):await fs.readFile(url.startsWith('file:')?fileURLToPath(url):url);const {data,info}=await sharp(b).ensureAlpha().raw().toBuffer({resolveWithObject:true});t.image={data:new Uint8Array(data),width:info.width,height:info.height};t.flipY=true;t.needsUpdate=true;ok?.(t);})().catch(fail);return t;};

const {Cinematic,SHOTS,cinematicPlan,cinemaTick}=await import('../src/cinematic-v131.mjs');
const {SITES,terrainHeight,ensureSurface}=await import('../src/surface-physics-machinery-mars-v124.mjs');const {makeMission,saveSlot,loadSlot,STORY}=await import('../src/state-mars-v119.mjs');
assert.equal(STORY.length,SHOTS.length);
for(let i=0;i<3;i++)for(let k=0;k<=1000;k++){const p=cinematicPlan(i,k/1000);assert(p.camera.every(Number.isFinite)&&p.look.every(Number.isFinite));assert(p.fade>=0&&p.fade<=1);if(p.mode==='hole')assert.equal(p.listener,'external');if(p.mode==='descent'){assert(p.altitude>=0);assert(Math.abs(p.ship[1]-terrainHeight(p.ship[0],p.ship[2])-p.altitude)<1e-5);}}
const last=cinematicPlan(2,1);assert.deepEqual(last.ship,[SITES.ship.x,terrainHeight(SITES.ship.x,SITES.ship.z),SITES.ship.z]);const mission=ensureSurface(makeMission());assert.deepEqual(last.crew,mission.player.positionM);assert(Math.abs(last.yaw-mission.surface.flight.heading)<1e-9);
assert.equal(cinemaTick(100,0,1000,false).elapsed,1100);assert.equal(cinemaTick(100,0,10000,false).elapsed,100);assert.equal(cinemaTick(100,0,1000,true).elapsed,100);
let advances=0,progress=[];const h=host(),plate=host();const cine=new Cinematic(h,plate,'low',()=>advances++,(u,s,loc)=>progress.push([u,s,loc]),false,{camera:'third-person',sound:false});cine.stage.draw=()=>{};
await cine.show(1,5200);assert(cine.record);assert.equal(cine.elapsedMs,5200);assert.equal(h.dataset.cut,'playing');assert(raf.size>0);const state=cine.elapsedMs;
document.hidden=true;listeners.get('visibilitychange')();for(const [key,fn]of [...raf]){raf.delete(key);fn(performance.now()+1000);}assert.equal(cine.elapsedMs,state);document.hidden=false;listeners.get('visibilitychange')();for(const [key,fn]of [...raf]){raf.delete(key);fn(performance.now()+1000);}assert.equal(cine.elapsedMs,state);
mission.phase='prologue';mission.chapter=1;mission.storyTimeMs=cine.elapsedMs;const mem=new Map,storage={getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v)};assert(saveSlot(storage,1,mission).ok);const saved=loadSlot(storage,1).mission;assert.equal(saved.chapter,1);assert.equal(saved.storyTimeMs,5200);
let now=performance.now()+1000;for(let i=0;i<30&&advances<1;i++){for(const [key,fn]of [...raf]){raf.delete(key);fn(now+=500);}}assert.equal(advances,1);assert.equal(cine.elapsedMs,SHOTS[1].duration);assert.equal(h.dataset.cut,'complete');cine.destroy();assert(!raf.size);assert(!listeners.has('visibilitychange'));
const skipped=new Cinematic(host(),host(),'low',()=>advances++,()=>{},false,{sound:false});

skipped.stage.draw=()=>{};const loading=skipped.show(0,0);skipped.destroy();await loading;assert(skipped.dead);assert(!skipped.record);assert.equal(advances,1);assert(!raf.size);console.log('PASS cinematic actual source lifecycle, 3 saved chapters, exact Mars ship/spawn, visible 1 FPS elapsed, pause/hidden freeze, save/resume, skip while loading no late advance');
// Deterministic native runtime frame failure, after the initial chapter has loaded.
// No actual browser GPU failure is claimed.
let failures=0,lateAdvance=0,sceneError=null;
const fh=host(),fp=host(),runtime=new Cinematic(fh,fp,'low',()=>lateAdvance++,()=>{},false,{sound:false},null,(error)=>{failures++;sceneError=error;});
let draws=0,pauseCount=0;const nativePause=runtime.audio.pause.bind(runtime.audio);runtime.audio.pause=()=>{pauseCount++;nativePause();};
runtime.stage.draw=()=>{if(++draws===3)throw Error('controlled runtime draw failure')};
await runtime.show(0,1200);assert.equal(fh.dataset.cut,'playing');assert.equal(raf.size,1);
let next=performance.now()+100;for(const [key,fn]of [...raf]){raf.delete(key);fn(next);}
const shown=runtime.elapsedMs,beforePause=pauseCount;
let escaped=null;for(const [key,fn]of [...raf]){raf.delete(key);try{fn(next+100);}catch(e){escaped=e;}}
assert.equal(escaped,null,'runtime frame failure must not escape animation callback');
assert.equal(failures,1);assert.match(sceneError.message,/controlled runtime draw failure/);assert.equal(lateAdvance,0);assert.equal(raf.size,0);assert.equal(runtime.elapsedMs,shown,'resume uses last completed visible frame');assert(pauseCount>beforePause,'runtime audio is stopped');assert.equal(fh.dataset.cut,'rendering unavailable');
runtime.destroy();assert(!raf.size);assert(!listeners.has('visibilitychange'));
console.log('PASS controlled native draw failure pauses at last visible cinematic frame without late story advance or audio');
