import {test} from 'node:test';
import assert from 'node:assert/strict';
import './node-gltf-shim.mjs';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as T from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three-loader/GLTFLoader.js';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {syncAstraMotionBlur,resetAstraMotionBlur,astraExposureAlpha} from '../src/astra-motion-blur-v190.mjs';
import {normalizeSettings,DEFAULT_SETTINGS} from '../src/state-mars-v119.mjs';
const {createCanvas,ImageData}=createRequire(import.meta.url)('@napi-rs/canvas');
const hash=b=>createHash('sha256').update(b).digest('hex');
function fixture(scene){
 const list=[],host={append(...a){list.push(...a)}};
 globalThis.document={hidden:false,createElement(){const c=createCanvas(1,1);c.style={opacity:'0'};c.setAttribute=()=>{};c.remove=()=>{const i=list.indexOf(c);if(i>=0)list.splice(i,1)};return c}};
 globalThis.window={matchMedia:()=>({matches:false})};const settings={...DEFAULT_SETTINGS};
 const canvas=createCanvas(480,330),w={m:{vehicleControl:{owner:'astra-pilot'},astraNavigation:{position:[0,0,0],velocity:[.01,0,0],lock:null}},settings,stage:{canvas,host,lastDrawAt:100,drawMs:12,width:1363,height:936,cpuWarmup:{done:true}},_astraPilotVisual:{space:{scene}}};
 return{w,list,canvas};
}
async function nativeScene(){
 const scene=new T.Scene();scene.userData={sunDirection:new T.Vector3(-.2,1,.4)};
 for(const f of ['station-shell-low.glb','station-interior-detail.glb']){const b=await readFile(new URL('../assets/station-v168/'+f,import.meta.url));scene.add((await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene);}
 const camera=new T.PerspectiveCamera(69,480/330,.045,700),raster=new SoftwareRaster();
 function draw(canvas,x,z){camera.position.set(x,1.65,z);camera.lookAt(18,1.65,-1.73);scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const im=new ImageData(new Uint8ClampedArray(480*330*4),480,330);raster.draw(scene,camera,im,480,330);canvas.getContext('2d').putImageData(im,0,0);}
 return{scene,draw};
}
// Source rendering and actual drawImage remain native; only the cost clock
// in behavioral tests is deterministic. The independent benchmark below
// reports real elapsed cost without asserting against the shared scheduler.
const syntheticCost=ms=>{let i=0;return()=>Math.floor(i/2)*10+(i++%2?ms:0);};
const fastCost=syntheticCost(.2);
function completed(w,{move=.00014,cost=fastCost,gap=33}={}){
 const prior=w.stage.lastDrawAt;w.stage.lastDrawAt+=gap;w.m.astraNavigation.position[0]+=move;
 const snapshot=JSON.stringify(w.m),result=syncAstraMotionBlur(w,prior,cost);
 assert.equal(JSON.stringify(w.m),snapshot,'exposure must never change mission/vehicle state');return result;
}
function prime(w,cost=fastCost){for(let i=0;i<4;i++)assert.equal(completed(w,{cost}),0);}
test('real source temporal history follows actual motion only; same source and HUD untouched; no ghosts on stop, resize, switch or pause',async()=>{
 const {scene,draw}=await nativeScene();const {w,list,canvas}=fixture(scene);
 draw(canvas,11.2,-1.73);const first=hash(canvas.getContext('2d').getImageData(0,0,480,330).data);
 for(let i=0;i<3;i++){assert.equal(completed(w),0);assert.equal(list.length,0,'cold or unproven device cannot allocate/copy history');}
 assert.equal(completed(w),0);assert.equal(list.length,2);
 draw(canvas,11.34,-1.60);
 const base=hash(canvas.getContext('2d').getImageData(0,0,480,330).data),a=completed(w);
 assert(a>0&&a<=.1);assert.notEqual(base,first);assert.equal(hash(canvas.getContext('2d').getImageData(0,0,480,330).data),base);
 const display=list.find(c=>Number(c.style.opacity)>0);assert(display);assert(display.width<=240);assert(display.width*display.height<=43200);
 const composed=createCanvas(480,330),ctx=composed.getContext('2d');ctx.drawImage(canvas,0,0);ctx.globalAlpha=a;ctx.drawImage(display,0,0,480,330);assert.notEqual(hash(ctx.getImageData(0,0,480,330).data),base);
 // At equal positions across completed draws, actual velocity alone cannot invent blur.
 assert.equal(completed(w,{move:0}),0);assert(list.every(c=>c.style.opacity==='0'));
 for(const reason of ['pause','camera switch','resize','slow','reduced','owner','lock','hidden','opt-out','warmup','gap']){
  resetAstraMotionBlur(w);w.settings={...DEFAULT_SETTINGS};w.stage.drawMs=12;w.stage.width=1363;w.stage.cpuWarmup={done:true};w.m.vehicleControl.owner='astra-pilot';w.m.astraNavigation.lock=null;w.overlay=null;document.hidden=false;
  prime(w);assert(completed(w)>0,reason+' fixture must actually have visible history');assert(list.find(c=>Number(c.style.opacity)>0));
  if(reason==='pause')w.overlay='map';if(reason==='camera switch')w.settings.camera='third-person';if(reason==='resize')w.stage.width=1000;if(reason==='slow')w.stage.drawMs=44;if(reason==='reduced')w.settings.reducedMotion=true;if(reason==='owner')w.m.vehicleControl.owner='astra-walk';if(reason==='lock')w.m.astraNavigation.lock='mars';if(reason==='hidden')document.hidden=true;if(reason==='opt-out')w.settings.motionBlur=false;if(reason==='warmup')w.stage.cpuWarmup={done:false};
  assert.equal(completed(w,{gap:reason==='gap'?60:33}),0,reason);assert(list.every(c=>c.style.opacity==='0'),reason);
 }
 resetAstraMotionBlur(w,{dispose:true});assert.equal(list.length,0);assert.equal(w._astraMotionBlur,undefined);
});
test('actual runtime cost guard disables on expensive copy and never retries; CPU/GPU fast thresholds require four completed draws',()=>{
 for(const budget of [2.6,1.3]){
  const {w,list}=fixture({});const cost=syntheticCost(budget);prime(w,cost);
  if(budget===1.3){assert.equal(w._astraMotionBlur.disabled,false);assert.equal(completed(w,{cost}),0);}
  assert.equal(w._astraMotionBlur.disabled,true);assert(list.every(c=>c.style.opacity==='0'));
  let attempts=0;for(let i=0;i<6;i++)assert.equal(completed(w,{cost:()=>{attempts++;return 0;}}),0);assert.equal(attempts,0);
 }
 for(const [renderer,ms,eligible]of [[null,17,false],[null,16,true],[{},21,false],[{},20,true]]){
  const {w,list}=fixture({});w.stage.renderer=renderer;w.stage.drawMs=ms;
  for(let i=0;i<3;i++){assert.equal(completed(w),0);assert.equal(list.length,0);}
  assert.equal(completed(w),0);assert.equal(list.length,eligible?2:0);
 }
});
test('bounded low-res actual native canvas copy and non-fabricated movement policy; unchanged options defaults except explicit opt-out',()=>{
 assert.equal(normalizeSettings({}).motionBlur,true);assert.equal(normalizeSettings({motionBlur:false}).motionBlur,false);assert.equal(astraExposureAlpha([0,0,0],33),0);assert.equal(astraExposureAlpha([0,0,.1],500),0);
 const from=createCanvas(760,522),to=createCanvas(240,165),src=from.getContext('2d'),dst=to.getContext('2d');dst.imageSmoothingEnabled=false;src.fillStyle='#ffd121';src.fillRect(0,0,760,522);
 const durations=[];for(let i=0;i<200;i++){const t=performance.now();dst.clearRect(0,0,240,165);dst.drawImage(from,0,0,240,165);durations.push(performance.now()-t);}
 durations.sort((a,b)=>a-b);console.log('native 760x522 → 240x165 actual copy median/p95 ms',durations[100],durations[190]);assert(durations.every(t=>Number.isFinite(t)&&t>=0));
});

test('accepted yaw/pitch at zero translation alone enables past native source frame; independent camera look, unchanged heading and low quality do not',async()=>{
 const {scene,draw}=await nativeScene();const {w,list,canvas}=fixture(scene),f=w.m.astraNavigation;f.velocity=[0,0,0];f.yaw=0;f.pitch=0;
 // Actual previous/current source camera frames; no synthetically generated
 // streak or new image, and no alpha until accepted game direction differs.
 draw(canvas,11.2,-1.73);
 for(let i=0;i<5;i++)assert.equal(completed(w,{move:0}),0);
 assert.equal(list.length,0);
 for(let i=0;i<4;i++){f.yaw+=.015;assert.equal(completed(w,{move:0}),0);}
 assert.equal(list.length,2);
 draw(canvas,11.34,-1.60);f.yaw+=.015;const rotation=completed(w,{move:0});assert(rotation>0&&rotation<=.1);
 const prev=list.find(c=>+c.style.opacity>0);assert(prev);
 f.pitch+=.015;assert(completed(w,{move:0})>0,'accepted pure pitch at the same observer position');
 // Independent look moves the actual native scene pixels, but because the
 // accepted game heading is constant it cannot create a blur overlay.
 draw(canvas,11.5,-1.65);assert.equal(completed(w,{move:0}),0);assert(list.every(c=>c.style.opacity==='0'));
 for(const reason of ['pause','resize','low','hidden','lock','quality','view','slow','gap']){
  resetAstraMotionBlur(w);w.settings={...DEFAULT_SETTINGS};w.stage.drawMs=12;w.stage.width=1363;w.overlay=null;document.hidden=false;f.lock=null;
  completed(w,{move:0});for(let i=0;i<5;i++){f.yaw+=.015;completed(w,{move:0});}assert(list.some(c=>+c.style.opacity>0));
  if(reason==='pause')w.overlay='map';if(reason==='resize')w.stage.width=900;if(reason==='low')w.settings.quality='low';if(reason==='hidden')document.hidden=true;if(reason==='lock')f.lock='mars';if(reason==='quality')w.settings.reducedMotion=true;if(reason==='view')w.settings.camera='third-person';if(reason==='slow')w.stage.drawMs=32;
  f.yaw+=.015;assert.equal(completed(w,{move:0,gap:reason==='gap'?60:33}),0,reason);assert(list.every(c=>c.style.opacity==='0'));
 }
 assert.equal(astraExposureAlpha([0,0,0],33,0),0);assert(astraExposureAlpha([0,0,0],33,.015)>0);assert.equal(astraExposureAlpha([0,0,0],500,.015),0);
});
