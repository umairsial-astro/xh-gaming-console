import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {materialPixels,ridgeHeight,fitHand,noise} from '../src/surface-art-v051.mjs';
import {makeCrew,poseCrew} from '../src/crew-art-v051.mjs';
import {triangleTextureTransform} from '../src/render-stage-v051.mjs';
import {SurfaceAudio,noiseBuffer} from '../src/surface-audio.mjs';
test('original tile deterministic, repeatable across seam and valid normal map',()=>{
 const a=materialPixels(32),b=materialPixels(32);assert.deepEqual(a.color,b.color);assert.equal(a.normal.length,32*32*4);assert.ok(new Set(a.color).size>40);assert.ok(a.normal.every(v=>v>=0&&v<=255));assert.ok(Math.abs(noise(1.3,2.5,4)-noise(5.3,2.5,4))<1e-12);
});
test('continuous ridge ring joins interior, closes at 2π, has non-zero relief',()=>{
 assert.equal(ridgeHeight(0,76),0);for(let r of [95,117,132]){assert.ok(ridgeHeight(.2,r)>1);assert.ok(Math.abs(ridgeHeight(0,r)-ridgeHeight(2*Math.PI,r))<1e-9);}
});
test('affine projected texture maps all triangle UV vertices exactly',()=>{
 const uv=[2,3,4,3,2,5],xy=[30,40,90,55,60,110],m=triangleTextureTransform(uv,xy);assert.ok(m);for(let j=0;j<3;j++){const u=uv[j*2],v=uv[j*2+1];assert.ok(Math.abs(m[0]*u+m[2]*v+m[4]-xy[j*2])<1e-6);assert.ok(Math.abs(m[1]*u+m[3]*v+m[5]-xy[j*2+1])<1e-6);}assert.equal(triangleTextureTransform([0,0,0,0,0,0],xy),null);
});
test('portrait meter fits field of view, wide version stays bounded',()=>{
 for(let aspect of [.41,.46,.7,1.77,2.16]){const f=fitHand(aspect);const tolerance=Math.tan(69/2*Math.PI/180)*aspect;assert.ok(f.x/(-f.z)+.095*f.scale/(-f.z)<tolerance);assert.ok(f.scale>0&&f.scale<=.54);}
});
test('detailed avatar keeps human scale and moves joints from distance-travelled gait',()=>{
 const crew=makeCrew(true),box=new T.Box3().setFromObject(crew),height=box.max.y-box.min.y;assert.ok(height>1.70&&height<2);let l=crew.userData.rig.limbs[0],old=l.hip.rotation.x;poseCrew(crew,{strideDistance:.31,speed:1.55,grounded:true});assert.notEqual(l.hip.rotation.x,old);poseCrew(crew,{speed:0,grounded:true});assert.equal(l.hip.rotation.x,0);
});
test('audio is original deterministic noise and disabled sound cannot allocate context',()=>{
 assert.deepEqual(noiseBuffer(15,8),noiseBuffer(15,8));assert.notDeepEqual(noiseBuffer(15,8),noiseBuffer(16,8));globalThis.window={AudioContext:class {constructor(){throw Error('must not instantiate')}}};let a=new SurfaceAudio({sound:false,masterVolume:100});a.activate();assert.equal(a.ctx,null);a.destroy();assert.equal(a.dead,true);
});
test('audio gesture starts original breath, gait emits steps, paused/destroy handled',()=>{
 let closed=0,started=0;
 const param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(x){this.value=x;}});
 const node=()=>({gain:param(),frequency:param(),Q:param(),connect(){return this;},disconnect(){},start(){started++},stop(){}});
 globalThis.window={AudioContext:class {constructor(){this.state='running';this.currentTime=1;this.sampleRate=1000;this.destination={};}createGain(){return node()}createBiquadFilter(){return node()}createOscillator(){return node()}createBufferSource(){return node()}createBuffer(c,l){return {length:l,copyToChannel(){}}}close(){closed++;return Promise.resolve()}}};
 let a=new SurfaceAudio({sound:true,masterVolume:45});assert.equal(a.ctx,null);a.activate();assert.ok(a.ctx);assert.ok(started>=1);for(let i=0;i<12;i++)a.update(.1,{speed:1.55,grounded:true,oxygen:90});assert.ok(a.events>0);a.update(0,{paused:true});assert.equal(a.breath.gain.value,0);a.destroy();assert.equal(closed,1);assert.equal(a.ctx,null);
});
test('actual decimated NASA reference has finite aligned geometry, no textures and correct scale',async()=>{
 const {makeEMU}=await import('../src/nasa-emu-v041.mjs'),g=await makeEMU();let n=0;g.traverse(o=>{if(o.isMesh){n+=o.geometry.index.count/3;assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));assert.equal(o.material.map,null);}});assert.equal(n,18000);const b=new T.Box3().setFromObject(g);assert.ok(b.max.y-b.min.y>1.8&&b.max.y-b.min.y<2.1);
});
