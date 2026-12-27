import {test} from 'node:test';import assert from 'node:assert/strict';import './node-gltf-shim.mjs';
import {readFile} from 'node:fs/promises';import {readFileSync} from 'node:fs';import * as T from '../vendor/three/three.module.min.js';import {GLTFLoader} from '../vendor/three-loader/GLTFLoader.js';
import {RenderStage as After,compatibilityBudget} from '../src/render-stage-continuity-v124.mjs';
const Before=After; // Fresh/no-hint control uses the same active renderer and public source assets.
globalThis.devicePixelRatio=1;
function stage(C,quality='balanced',viewport=[1363,936]){
 const host={dataset:{},getBoundingClientRect(){return {width:viewport[0],height:viewport[1]}}},canvas={width:1,height:1};let pixels;
 const ctx={clearRect(){pixels=new Uint8ClampedArray(canvas.width*canvas.height*4)},getImageData(){return {data:pixels.slice(),width:canvas.width,height:canvas.height}},putImageData(im){pixels=im.data.slice()}};
 const w=Object.create(C.prototype);Object.assign(w,{host,canvas,ctx,quality,renderer:null,mode:'software',width:0,height:0,disposed:false,last:0,lastDrawAt:0,drawMs:0,drawFps:0,mapCache:new WeakMap()});w.resize();return {w,viewport,read:()=>pixels};
}
async function nativeScene(){
 const s=new T.Scene();s.userData={interiorActive:false,sunDirection:new T.Vector3(-.2,1,.4)};
 for(const f of ['station-shell-low.glb','station-interior-detail.glb']){const b=await readFile(new URL('../assets/station-v168/'+f,import.meta.url));s.add((await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene);}
 const c=new T.PerspectiveCamera(69,1363/936,.045,700);c.position.set(11.2,1.65,-1.73);c.lookAt(18,1.65,-1.73);return {s,c};
}
const median=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)];
test('exact native source first resumed frame retains measured balanced 480x330; baseline restarts 760x522; equal-resolution RGBA/depth/counters exact',async()=>{
 const {s,c}=await nativeScene(),old=stage(After);old.w.cpuWidth=480;old.w.draw(s,c.clone(),100);old.w.lastAdapt=100;
 const hint=old.w.captureCompatibilityResume();assert.deepEqual(hint,{width:480,viewportW:1363,viewportH:936});assert.equal(old.w.quality,'balanced');
 const before=stage(Before),after=stage(After);after.w.prepareCompatibilityResume(hint);before.w.draw(s,c.clone(),100);after.w.draw(s,c.clone(),100);
 assert.equal(before.w.host.dataset.cpuResolution,'760x522');assert.equal(after.w.host.dataset.cpuResolution,'480x330');assert.equal(after.w.host.dataset.cpuResumeBudget,'retained 480');assert.equal(after.w.resumeCompatibilityHint,null);
 assert(Number(after.w.host.dataset.rasterFragments)<Number(before.w.host.dataset.rasterFragments));
 const beforeLargeFragments=Number(before.w.host.dataset.rasterFragments),afterSmallFragments=Number(after.w.host.dataset.rasterFragments);
 const exact=stage(Before);exact.w.cpuWidth=480;exact.w.draw(s,c.clone(),100);assert.deepEqual(exact.read(),after.read());assert.deepEqual(exact.w.raster.buffer.depth,after.w.raster.buffer.depth);
 for(const k of ['visibleTriangles','scannedTriangles','rasterFragments','shadowedPixels'])assert.equal(exact.w.host.dataset[k],after.w.host.dataset[k]);
 const a=[],b=[];for(let i=0;i<13;i++){const fn=(Cls,arr,h)=>{const x=stage(Cls);if(h)x.w.prepareCompatibilityResume(h);let t=performance.now();x.w.draw(s,c.clone(),100);arr.push(performance.now()-t);};if(i%2){fn(After,b,hint);fn(Before,a);}else{fn(Before,a);fn(After,b,hint);}}
 console.log(JSON.stringify({baselinePx:760*522,retainedPx:480*330,baselineFragments:beforeLargeFragments,retainedFragments:afterSmallFragments,baselineNativeMs:median(a),retainedNativeMs:median(b)}));
});
test('hint single-use, no GPU, High, Low, different viewport, unmeasured or unsettled render; existing quality adaptation preserved',async()=>{
 const {s,c}=await nativeScene(),hint={width:480,viewportW:1363,viewportH:936};
 const fresh=stage(After);fresh.w.draw(s,c.clone(),100);assert.equal(fresh.w.host.dataset.cpuResolution,'760x522');assert.equal(fresh.w.host.dataset.cpuResumeBudget,undefined);
 assert.equal(stage(After).w.captureCompatibilityResume(),null);
 for(const [quality,vp] of [['high',[1363,936]],['low',[1363,936]],['balanced',[667,375]]]){const x=stage(After,quality,vp);x.w.prepareCompatibilityResume(hint);x.w.draw(s,c.clone(),100);assert.equal(x.w.host.dataset.cpuResumeBudget,undefined);assert.equal(x.w.quality,quality);assert.equal(x.w.resumeCompatibilityHint,null);}
 const x=stage(After);x.w.cpuWidth=480;x.w.draw(s,c.clone(),100);x.w.cpuWarmup={done:false};assert.equal(x.w.captureCompatibilityResume(),null);
 const GPU=stage(After);GPU.w.renderer={setPixelRatio(){},setSize(){},render(){}};GPU.w.prepareCompatibilityResume(hint);GPU.w.draw(s,c.clone(),100);assert.equal(GPU.w.host.dataset.cpuResumeBudget,undefined);assert.equal(GPU.w.captureCompatibilityResume(),null);assert.equal(GPU.w.resumeCompatibilityHint,null);
 assert.equal(compatibilityBudget(600,'balanced',40),600);assert.equal(compatibilityBudget(600,'balanced',20),624);assert.equal(compatibilityBudget(600,'balanced',80),528);
 // Actual source interior warm-up remains unchanged for fresh starts; resumed
 // measured nondefault intermediate width does not silently fall back to minimum.
 s.userData.interiorActive=true;const cold=stage(After);cold.w.draw(s,c.clone(),100);assert.equal(cold.w.cpuWarmup.frames,1);assert.equal(cold.w.host.dataset.cpuResolution,'480x330');
 const intermediate=stage(After);intermediate.w.prepareCompatibilityResume({...hint,width:610});intermediate.w.draw(s,c.clone(),100);assert.equal(intermediate.w.host.dataset.cpuResolution,'610x419');assert.equal(intermediate.w.cpuWarmup.done,true);assert.equal(intermediate.w.lastAdapt,100);
});
test('actual source menu captures only completed active pilot pause, routes same mission identity and same current settings to core stage prior to source-ready draw; no settings or save mutation',()=>{
 const menu=readFileSync(new URL('../src/menu-v142.mjs',import.meta.url),'utf8'),core=readFileSync(new URL('../src/surface-world-core-mars-v125.mjs',import.meta.url),'utf8');
 assert.match(menu,/compatibilityResumeByMission=new WeakMap\(\)/);assert.match(menu,/if\(!startup&&world\?\.activeAstra\?\.\(\)\)\{const budget=world.stage\?\.captureCompatibilityResume/);
 assert.match(menu,/compatibilityResumeByMission.set\(mission,\{camera:settings.camera,quality:settings.quality,budget\}\)/);
 assert.match(menu,/resumeInMemory\?compatibilityResumeByMission.get\(loadingMission\):null;compatibilityResumeByMission.delete\(loadingMission\)/);
 assert.match(menu,/resumeHint\?\.camera===settings.camera&&resumeHint\?\.quality===settings.quality\?resumeHint.budget:null/);
 assert.match(menu,/new PreparedSurfaceWorld[^;]*?resumeInMemory,compatibilityResume,onRetry/);assert.match(core,/if\(resumeInMemory&&compatibilityResume\)this.stage.prepareCompatibilityResume\(compatibilityResume\)/);
 assert(core.indexOf('prepareCompatibilityResume(compatibilityResume)')<core.indexOf('this.stage.draw(this.activeScene()'));
});
