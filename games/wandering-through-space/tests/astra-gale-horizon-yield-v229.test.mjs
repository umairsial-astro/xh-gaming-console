import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import * as T from '../vendor/three/three.module.min.js';
import {fetchLocal} from './node-gltf-shim.mjs';
import {loadAstraGaleGround,releaseAstraGaleGround} from '../src/astra-gale-ground-v226.mjs';
import * as old from '../src/astra-gale-horizon-v228.mjs';
import * as current from '../src/astra-gale-horizon-v229.mjs';
const sleep=()=>new Promise(r=>setTimeout(r,0)),hash=a=>createHash('sha256').update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
globalThis.fetch=fetchLocal;
const load=async url=>{const r=await fetchLocal(url);assert(r.ok);const t=new T.Texture(await createImageBitmap(await r.blob()));t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;};
async function timed(ground,mod,harmonize){
 global.gc?.();
 const before=process.memoryUsage(),began=performance.now(),source=[],gaps=[];let decoded,timerDone,timer,interval,last;const h=await mod.loadAstraGaleHorizon(ground,{harmonize,textureLoader:async url=>{
  const t=performance.now(),map=await load(url);source.push({url:url.split('/').at(-1),ms:performance.now()-t});if(url.endsWith('Mars-MDIM21-low.webp')){decoded=last=performance.now();timer=new Promise(resolve=>setTimeout(()=>{timerDone=performance.now();resolve();},0));interval=setInterval(()=>{const now=performance.now();gaps.push(now-last);last=now;},4);}return map;}});
 const done=performance.now(),timerBeforeReady=Number.isFinite(timerDone),after=process.memoryUsage();await timer;clearInterval(interval);assert(h&&h.texture.image.data.byteLength===6553600);
 const geom=h.mesh.geometry,attrs=Object.fromEntries(Object.entries(geom.attributes).map(([id,a])=>[id,hash(a.array)]));
 const data={tint:harmonize,requests:source.map(x=>x.url),decodeMs:source.map(x=>+x.ms.toFixed(1)),totalMs:+(done-began).toFixed(1),postDecodeMs:+(done-decoded).toFixed(1),firstTimerMs:+(timerDone-decoded).toFixed(1),maxObservedTaskGapMs:+Math.max(timerDone-decoded,done-last,...gaps).toFixed(1),timerBeforeReady,textureBytes:h.texture.image.data.byteLength,arrayBufferDeltaMB:+((after.arrayBuffers-before.arrayBuffers)/1e6).toFixed(3),heapDeltaMB:+((after.heapUsed-before.heapUsed)/1e6).toFixed(3),rgba:hash(h.texture.image.data),attrs,indices:hash(geom.index.array),missing:h.mesh.userData.opticalMissing,partial:h.mesh.userData.opticalPartial,gain:h.mesh.userData.opticalGain};
 mod.releaseAstraGaleHorizon(ground);return data;
}
test('same actual source bytes, terrain geometry and source metadata with cooperative real task yielding',async()=>{
 const ground=await loadAstraGaleGround({software:true,quality:'low',fetchImpl:fetchLocal,textureLoader:load});
 try{
  const metrics=[];for(const [i,harmonize] of [true,false,true].entries()){
   // Alternate ordering so no systematic warm source decode advantage.
   let a,b;if(i%2){b=await timed(ground,current,harmonize);a=await timed(ground,old,harmonize);}else{a=await timed(ground,old,harmonize);b=await timed(ground,current,harmonize);}
   assert.deepEqual(a.requests,b.requests);assert.equal(a.rgba,b.rgba);assert.deepEqual(a.attrs,b.attrs);assert.equal(a.indices,b.indices);assert.deepEqual(a.gain,b.gain);assert.equal(a.missing,b.missing);assert.equal(a.partial,b.partial);
   assert.equal(a.timerBeforeReady,false,'old all-rows work blocks queued timer');assert.equal(b.timerBeforeReady,true,'new real task yield lets queued timer run before mesh is ready');assert.equal(ground.root.children.length,2);
   console.log('cold/warm paired actual source',JSON.stringify({old:a,new:b}));metrics.push({a,b});
  }
  // Cancellation at the actual RGBA readback boundary (after the CTX byte
  // view is acquired, prior to any row work); neither output nor source mesh
  // may be attached. Native image decode supplies raw RGBA; browser Canvas
  // getImageData itself is synchronous and cannot be preempted by JS.
  let readbackDisposed=0,readbackDemand=true,readbackPhases=[];
  const readbackLoader=async url=>{const t=await load(url);t.addEventListener('dispose',()=>readbackDisposed++);return t;};
  const readbackCancelled=current.loadAstraGaleHorizon(ground,{textureLoader:readbackLoader,isCurrent:()=>readbackDemand,
   yieldToHost:async phase=>{readbackPhases.push(phase);await sleep();if(phase==='readback-ctx')readbackDemand=false;}});
  assert.equal(await readbackCancelled,null);assert.equal(readbackDisposed,2);assert(readbackPhases.includes('readback-ctx'));assert(!readbackPhases.includes('before-rows'));assert(!readbackPhases.includes('rows'));assert.equal(ground.root.children.length,2);assert(!ground.horizon&&!ground.horizonPending);console.log('source readback cancellation',readbackPhases);
  // Release during actual rows, after both source textures were decoded. No
  // partial output texture/mesh may enter the live scene, raw maps disposed.
  let disposed=0,rows=0,events=[];const ownTextureLoader=async url=>{const t=await load(url);t.addEventListener('dispose',()=>disposed++);return t;};const pending=current.loadAstraGaleHorizon(ground,{textureLoader:ownTextureLoader,yieldToHost:async phase=>{events.push(phase);await sleep();if(phase==='rows'){rows++;current.releaseAstraGaleHorizon(ground);}}});
  assert.equal(await pending,null);assert(rows===1,'cancelled after actual composite row slice');assert.equal(disposed,2);assert.equal(ground.root.children.length,2);assert(!ground.horizon&&!ground.horizonPending);console.log('cooperative row cancellation',events);
  let demand=true;disposed=0;const cancelled=current.loadAstraGaleHorizon(ground,{textureLoader:ownTextureLoader,isCurrent:()=>demand,yieldToHost:async phase=>{await sleep();if(phase==='rows')demand=false;}});
  assert.equal(await cancelled,null);assert.equal(disposed,2);assert.equal(ground.root.children.length,2);assert(!ground.horizon);
  // Same rec can successfully re-request after actual exterior demand returns.
  const retry=await current.loadAstraGaleHorizon(ground,{textureLoader:load,isCurrent:()=>true});assert(retry);assert.equal(hash(retry.texture.image.data),metrics[0].a.rgba);current.releaseAstraGaleHorizon(ground);
 }finally{releaseAstraGaleGround(ground);}
});
