import '../qa/node-gltf-shim.mjs';import {fetchLocal} from '../qa/node-gltf-shim.mjs';globalThis.fetch=fetchLocal;
import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';
import {createRequire} from 'node:module';import {readFile} from 'node:fs/promises';
import {loadAstraCarrierDeck,disposeAstraCarrierDeck} from '../src/astra-original-carrier-v116.mjs';
import {loadAstraGaleGround,frameAstraGaleGround,releaseAstraGaleGround} from '../src/astra-gale-ground-v226.mjs';
import {installAstraLandingArt,setAstraLandingArt} from '../src/astra-landing-art-v226.mjs';
import {createAstraPilotVisual,showPilotSections,releaseAstraPilotVisual} from '../src/astra-pilot-art-v127.mjs';
import {frameAstraExteriorCamera} from '../src/astra-stern-visual-v154.mjs';
import {frameGaleSafeOrbit} from '../src/astra-gale-safe-orbit-v231.mjs';
import {updateAstraGaleVisualShadow} from '../src/astra-gale-shadow-v273.mjs';
import {GaleInspectionSourceAA,RenderStage} from '../src/render-stage-continuity-v124.mjs';
import {paintMarsSky} from '../src/mars-sky-raster-v135.mjs';
import {requestBodyPBR} from '../src/station-body-pbr-v275.mjs';import {sourceArt} from '../tests/source-shell-v275.mjs';
import {loadAstraGaleHorizon,releaseAstraGaleHorizon} from '../src/astra-gale-horizon-v229.mjs';
import {ASTRA_INSPECTION_VIEWS} from '../src/astra-target-view-v190.mjs';
const sharp=createRequire(import.meta.url)('sharp'),textureLoader=async url=>{const {data,info}=await sharp(String(url).startsWith('data:')?Buffer.from(String(url).split(',')[1],'base64'):await readFile(new URL(url))).ensureAlpha().raw().toBuffer({resolveWithObject:true});const t=new T.DataTexture(new Uint8Array(data),info.width,info.height,T.RGBAFormat);t.needsUpdate=true;return t;};
// Usage: node qa/gale-stationary-sky-scratch-perf-v337.mjs /absolute/path/to/.224/games/wandering-through-space
// Paired native actual source scene, complete stage and sky paint timings;
// exact pixels are mandatory. Timings are measurements, never fixed test gates.
import {pathToFileURL} from 'node:url';import {resolve} from 'node:path';
assert(process.argv[2],'provide baseline game directory');
const {RenderStage:OldStage,GaleInspectionSourceAA:OldAA}=await import(pathToFileURL(resolve(process.argv[2],'src/render-stage-continuity-v124.mjs')));
const {paintMarsSky:oldPaint}=await import(pathToFileURL(resolve(process.argv[2],'src/mars-sky-raster-v135.mjs')));
const quality='balanced',ground=await loadAstraGaleGround({software:true,quality,fetchImpl:fetchLocal,textureLoader}),deck=await loadAstraCarrierDeck({software:true,replacementShell:true,sections:['shell','control','garage','transit','dock','crew']});
const hull=deck.userData.stationV168.hull;await sourceArt(hull,textureLoader);await requestBodyPBR(deck,{load:textureLoader});
const cam=new T.PerspectiveCamera(62,760/522,.00005,18000),pilot=createAstraPilotVisual({_carrierView:{deck},software:true,camera:cam}),root=pilot.root,scene=pilot.space.scene;
showPilotSections(pilot,true);installAstraLandingArt(root);assert(setAstraLandingArt(root,{progress:1,contacts:ground.park.contacts}));
const origin=[ground.park.x,ground.park.y,ground.park.z],chapter={liftM:0,offsetXZ:[0,0]};
await loadAstraGaleHorizon(ground,{textureLoader,yieldToHost:async()=>{}});cam.far=15;
for(const [W,H,id] of [[480,330,'starboard'],[480,330,'port'],[528,363,'starboard'],[480,330,'aft-quarter']]){
 const v=ASTRA_INSPECTION_VIEWS.find(x=>x.id===id);cam.aspect=W/H;frameGaleSafeOrbit({root,camera:cam,azimuth:v.yaw,elevation:v.elevation,quality,record:ground,chapter,frame:frameAstraExteriorCamera});
 const frame=(elapsed,now)=>{assert(frameAstraGaleGround(ground,{view:pilot.space,camera:cam,scale:.001,originM:origin,elapsedSeconds:elapsed}));assert(updateAstraGaleVisualShadow(ground,root,{originM:origin,scale:.001,sun:ground.presentation.clock.direction,day:ground.presentation.clock.day,dust:ground.presentation.weather.dust||0,pads:1,now}));scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);};
 const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');globalThis.document={createElement:()=>createCanvas(1,1)};
 const paintTimes=[[],[]],paintContexts=[createCanvas(W,H).getContext('2d'),createCanvas(W,H).getContext('2d')];
 const median=v=>v.sort((a,b)=>a-b)[Math.floor(v.length/2)];
 for(let k=0;k<140;k++){
  frame(300+k,1000+k*33);const captures=[];
  for(const n of k%2?[1,0]:[0,1]){const ctx=paintContexts[n];ctx.clearRect(0,0,W,H);const t=performance.now(),undisc=(n?paintMarsSky:oldPaint)(ctx,W,H,cam,scene.userData.sky),ms=performance.now()-t;captures[n]={undisc,pixels:ctx.getImageData(0,0,W,H).data};if(k>=20)paintTimes[n].push(ms);}
  assert.deepEqual(captures[0],captures[1]);
 }
 console.log('actual exact sky clock paint',W,H,id,paintTimes.map(median));
 const ts=[[],[]],cts=[[],[]],warm=[[],[]],stages=[];scene.userData.stationaryAstraGaleInspectionAA=true;
 for(const [Stage,AA] of [[OldStage,OldAA],[RenderStage,GaleInspectionSourceAA]]){
  const canvas=createCanvas(W,H),aa=new AA();let time=0;const begin=aa.begin.bind(aa);aa.begin=(s,c,w,h,e,ms)=>begin(s,c,w,h,e,ms,time+=33);
  stages.push({Stage,stage:{canvas,ctx:canvas.getContext('2d'),host:{dataset:{}},drawMs:20,galeInspectionAA:aa}});
 }
 for(let k=0;k<96;k++){
  frame(300+k,1000+k*33);const captures=[];
  for(const n of k%2?[1,0]:[0,1]){
   const {Stage,stage}=stages[n];if(k%8===0)stage.galeInspectionAA.clear();
   const t=performance.now();Stage.prototype.cpuDraw.call(stage,scene,cam);const elapsed=performance.now()-t;
   captures[n]=stage.ctx.getImageData(0,0,W,H).data;
   if(k>=16){if(k%8===0)cts[n].push(elapsed);else if(k%8===1)ts[n].push(elapsed);else warm[n].push(elapsed);}
   assert.equal(stage.host.dataset.cpuGroundInspectionSamples,k%8===0?undefined:String(Math.min(k%8,4)));
  }assert.deepEqual(captures[0],captures[1]);
 }
 console.log('actual complete stage exact',W,H,id,'center',cts.map(median),'cold first',ts.map(median),'other',warm.map(median));
}
releaseAstraGaleHorizon(ground);releaseAstraGaleGround(ground);releaseAstraPilotVisual(pilot);disposeAstraCarrierDeck(deck);