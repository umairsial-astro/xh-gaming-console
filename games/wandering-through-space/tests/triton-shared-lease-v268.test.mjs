import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {acquireTritonVoyagerMap,tritonVoyagerAsset,tritonVoyagerTier} from '../src/triton-voyager-render-v265.mjs';
import {loadTritonGuideGlobe,disposeTritonGuideGlobe} from '../src/field-guide-triton-v268.mjs';
import {createSpaceView} from '../src/space-view-v168.mjs';
const tick=()=>new Promise(r=>setImmediate(r)),epoch=Date.parse('2026-12-27T17:15:00Z');
function fixtureTexture(width=1024,height=512){const tex=new T.DataTexture(new Uint8Array(width*height*4),width,height);let disposals=0;tex.addEventListener('dispose',()=>disposals++);return {tex,get disposals(){return disposals;}};}
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return{promise,resolve,reject};}

test('guide first and actual exterior second share one tier and preserve last owner on retirement',async()=>{
 const f=fixtureTexture(),calls=[];const guide=await loadTritonGuideGlobe({software:true,textureLoader:url=>{calls.push(url);return Promise.resolve(f.tex);}});
 assert.equal(tritonVoyagerTier(calls[0]),'low');assert.equal(guide.children[0].material.map,f.tex);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,4/3,.01,700);camera.lookAt(-1,0,0);
 let exteriorRequests=0;const controller=createSpaceView({scene,camera,software:true,mobile:true,streamingAssets:true,loadDefaults:false,bodyIds:['triton'],lookup:id=>id==='triton'?[0,0,0]:[1e5,0,0],textureLoader:{load(){exteriorRequests++;throw Error('shared source should not load twice');}},fetchImpl:async()=>new Response('',{status:404})});
 await controller.setPlanetAssets({triton:tritonVoyagerAsset(true)});assert(!controller.visualSource('triton').ready);
 controller.update({observerKm:[4200,0,0],unixMs:epoch,tritonEpochMs:epoch,selectedBodyId:'triton',starVisibility:0});await tick();
 assert(controller.visualSource('triton').ready);assert.equal(exteriorRequests,0);assert.equal(calls.length,1);assert.equal(controller.streamInventory().requests,0,'no physical new source request');
 const globe=controller.group.children.find(o=>o.name==='Triton / CPU orbital view').userData.globe;assert.equal(globe.material.map,f.tex);assert.equal(controller.streamInventory().ownedDecodedBytes,1024*512*4);
 controller.releaseStreamTextures();assert(!controller.visualSource('triton').ready);assert.equal(controller.streamInventory().ownedDecodedBytes,0);controller.dispose();assert.equal(f.disposals,0);
 assert.equal(guide.children[0].material.map,f.tex);assert(disposeTritonGuideGlobe(guide));assert.equal(f.disposals,1);
});

test('pending shared source cancellation, failure, dimension rejection and retry release once',async()=>{
 const f=fixtureTexture(),a=deferred(),calls=[];const first=acquireTritonVoyagerMap(true,{textureLoader:url=>{calls.push(url);return a.promise;}});
 const second=acquireTritonVoyagerMap(true,{textureLoader:()=>{throw Error('duplicate');}});assert(first.started&&!second.started);assert.equal(calls.length,1);
 first.release();a.resolve(f.tex);assert.equal(await second.promise,f.tex);assert.equal(f.disposals,0);second.release();second.release();assert.equal(f.disposals,1);
 const late=fixtureTexture(),b=deferred(),lateOwner=acquireTritonVoyagerMap(true,{textureLoader:()=>b.promise});lateOwner.release();b.resolve(late.tex);await lateOwner.promise;assert.equal(late.disposals,1);
 const bad=fixtureTexture(42,21),x=acquireTritonVoyagerMap(true,{textureLoader:()=>Promise.resolve(bad.tex)}),y=acquireTritonVoyagerMap(true,{textureLoader:()=>{throw Error('duplicate invalid source');}});
 await assert.rejects(x.promise,/dimensions mismatch/);await assert.rejects(y.promise,/dimensions mismatch/);x.release();y.release();assert.equal(bad.disposals,1);
 const retry=fixtureTexture(),r=acquireTritonVoyagerMap(true,{textureLoader:()=>Promise.resolve(retry.tex)});assert(r.started);assert.equal(await r.promise,retry.tex);r.release();assert.equal(retry.disposals,1);
});

test('aborted Options selection does not retire the independently held pending source',async()=>{
 const f=fixtureTexture(),d=deferred(),owner=acquireTritonVoyagerMap(true,{textureLoader:()=>d.promise}),controller=new AbortController();
 const guide=loadTritonGuideGlobe({software:true,signal:controller.signal,textureLoader:()=>{throw Error('duplicate');}});
 controller.abort();d.resolve(f.tex);assert.equal(await owner.promise,f.tex);await assert.rejects(guide,/cancelled/);assert.equal(f.disposals,0);owner.release();assert.equal(f.disposals,1);
});
