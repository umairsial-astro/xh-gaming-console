import test from 'node:test';import assert from 'node:assert/strict';import {DepthBuffer} from '../src/software-raster-source-occlusion-v149.mjs';
let seed=912345;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const eq=(a,b)=>{assert.equal(a.length,b.length);let d=0;for(let i=0;i<a.length;i++)if(!Object.is(a[i],b[i]))d++;assert.equal(d,0);};
test('exact reciprocal source glass blend and completed-depth parity, all unchanged guard fallback paths',()=>{
 const W=73,H=51,n=W*H;
 let chosen=0;for(let k=0;k<1200;k++){
  const p=Uint8ClampedArray.from({length:n*4},()=>rnd()*255),a=new DepthBuffer(W,H,p.slice()),b=new DepthBuffer(W,H,p.slice());
  const d=Float32Array.from({length:n},()=>rnd()<.3?rnd()*3:0),receivers=Uint8Array.from({length:n},()=>rnd()<.5?1:0);a.depth.set(d);b.depth.set(d);a.receivers.set(receivers);b.receivers.set(receivers);
  const v=()=>{const q=.001+rnd()*3;return [(rnd()*1.8-.4)*W,(rnd()*1.8-.4)*H,q,0,0,rnd()*q,rnd()*q,rnd()*q,0];},tri=[v(),v(),v()];
  const alpha=k%2?.072:.085;let params=[null,[48,64,97],alpha,false,null,false,null,null,null,1,null];
  // Force genuine incompatible input conditions, never use optimized blend.
  if(k%12===1)params[2]=.1;if(k%12===2)params[5]=true;if(k%12===3)tri[0][8]=.03;if(k%12===4)params[3]=true;if(k%12===5)params[7]=1;if(k%12===6){a.depthTilesEnabled=b.depthTilesEnabled=false;}if(k%12===7)tri[1][2]=.000000001;if(k%12===8){tri[1][0]=tri[0][0]+.01;tri[1][1]=tri[0][1]+.01;}
  const actual=b.triangle;let fallback=false;b.triangle=function(...x){fallback=true;return actual.apply(this,x);};
  const r=a.triangle(...tri,...params),s=b.astraClearGlassTriangle(...tri,...params);if(!fallback)chosen++;assert.equal(r,s);eq(a.pixels,b.pixels);eq(a.depth,b.depth);eq(a.receivers,b.receivers);assert.equal(a.triangles,b.triangles);assert.equal(a.fragments,b.fragments);
  // Exact non-writing source glass does not touch depth summary.
  eq(a.depthTileMin,b.depthTileMin);eq(a.depthTileDirty,b.depthTileDirty);
 }
 console.log('exact eligible random source blend cases',chosen,'of 1200');assert(chosen>200);
});
