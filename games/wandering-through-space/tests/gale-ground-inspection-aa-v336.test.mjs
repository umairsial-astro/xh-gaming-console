import '../qa/node-gltf-shim.mjs';import {fetchLocal} from '../qa/node-gltf-shim.mjs';globalThis.fetch=fetchLocal;
import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';
import {createRequire} from 'node:module';import {readFile} from 'node:fs/promises';
import {loadAstraCarrierDeck,disposeAstraCarrierDeck} from '../src/astra-original-carrier-v116.mjs';
import {loadAstraGaleGround,frameAstraGaleGround,releaseAstraGaleGround} from '../src/astra-gale-ground-v226.mjs';
import {installAstraLandingArt,setAstraLandingArt} from '../src/astra-landing-art-v226.mjs';
import {createAstraPilotVisual,showPilotSections,releaseAstraPilotVisual,stationaryGaleHullAA} from '../src/astra-pilot-art-v127.mjs';
import {frameAstraExteriorCamera} from '../src/astra-stern-visual-v154.mjs';
import {frameGaleSafeOrbit} from '../src/astra-gale-safe-orbit-v231.mjs';
import {updateAstraGaleVisualShadow} from '../src/astra-gale-shadow-v273.mjs';
import {GaleInspectionSourceAA,RenderStage,galeInspectionBudgetSample,compatibilityBudget} from '../src/render-stage-continuity-v124.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {renderMarsSkyPixels} from '../src/mars-sky-raster-v135.mjs';
import {requestBodyPBR} from '../src/station-body-pbr-v275.mjs';import {sourceArt} from '../tests/source-shell-v275.mjs';import {LIGHT_ART} from '../src/astra-station-lighting-v225.mjs';
import {loadAstraGaleHorizon,releaseAstraGaleHorizon} from '../src/astra-gale-horizon-v229.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {beginAstraPilot} from '../src/astra-pilot-state-v127.mjs';
import {ASTRA_INSPECTION_VIEWS} from '../src/astra-target-view-v190.mjs';
const sharp=createRequire(import.meta.url)('sharp'),textureLoader=async url=>{const {data,info}=await sharp(String(url).startsWith('data:')?Buffer.from(String(url).split(',')[1],'base64'):await readFile(new URL(url))).ensureAlpha().raw().toBuffer({resolveWithObject:true});const t=new T.DataTexture(new Uint8Array(data),info.width,info.height,T.RGBAFormat);t.needsUpdate=true;return t;};
test('actual measured Gale stopped source inspection AA matches the spatial source and rejects drift, motion, source changes and slow frames',async()=>{
const quality='balanced',ground=await loadAstraGaleGround({software:true,quality,fetchImpl:fetchLocal,textureLoader}),deck=await loadAstraCarrierDeck({software:true,replacementShell:true,sections:['shell','control','garage','transit','dock','crew']});
const hull=deck.userData.stationV168.hull;await sourceArt(hull,textureLoader);await requestBodyPBR(deck,{load:textureLoader});
const cam=new T.PerspectiveCamera(62,760/522,.00005,18000),pilot=createAstraPilotVisual({_carrierView:{deck},software:true,camera:cam}),root=pilot.root,scene=pilot.space.scene,lights=root.getObjectByName(LIGHT_ART);
showPilotSections(pilot,true);installAstraLandingArt(root);assert(setAstraLandingArt(root,{progress:1,contacts:ground.park.contacts}));
const origin=[ground.park.x,ground.park.y,ground.park.z],chapter={liftM:0,offsetXZ:[0,0]};
const phases=[{x:-.25,y:-.25},{x:.25,y:-.25},{x:-.25,y:.25},{x:.25,y:.25}],raster=new SoftwareRaster();
const draw=(W,H,on,sample=null,r=raster)=>{lights.visible=on;scene.updateMatrixWorld(true);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);const a=renderMarsSkyPixels(cam,scene.userData.sky,W,H),start=performance.now(),stats=r.draw(scene,cam,{data:a,width:W,height:H},W,H,sample);return {a,ms:performance.now()-start,depth:r.buffer.depth.slice(),receiver:r.buffer.receivers.slice(),stats};};
try{
await loadAstraGaleHorizon(ground,{textureLoader,yieldToHost:async()=>{}});assert(ground.horizon);cam.far=15;
const W=480,H=330,v=ASTRA_INSPECTION_VIEWS.find(x=>x.id==='starboard');
cam.aspect=W/H;frameGaleSafeOrbit({root,camera:cam,azimuth:v.yaw,elevation:v.elevation,quality,record:ground,chapter,frame:frameAstraExteriorCamera});
const m=makeMission('2027-01-01T17:00:00Z');m.pendingAstraStart=m.pendingAstraGroundStart=true;initializeAstraStart(m);assert(beginAstraPilot(m));const q=m.astraGroundChapter,p=m.astraFlight;
p.cameraYaw=v.yaw;p.cameraElevation=v.elevation;const world={m,software:true,settings:{camera:'third-person'},_astraGround:ground,_carrierView:{deck},activeAstra:()=>true,_astraGroundSpeed:0},lighting={mode:'normal'};
assert(stationaryGaleHullAA(world,q,true,{},lighting));assert(!stationaryGaleHullAA(world,q,true,{jump:1},lighting));assert(!stationaryGaleHullAA(world,q,true,{strafe:1},lighting));assert(!stationaryGaleHullAA(world,q,true,{}, {mode:'emergency'}));
world.settings.reducedMotion=true;assert(!stationaryGaleHullAA(world,q,true,{},lighting));world.settings.reducedMotion=false;p.cameraYaw+=.01;assert(!stationaryGaleHullAA(world,q,true,{},lighting));p.cameraYaw=v.yaw;world.overlay='map';assert(!stationaryGaleHullAA(world,q,true,{},lighting));world.overlay=null;world._astraGroundSpeed=.1;assert(!stationaryGaleHullAA(world,q,true,{},lighting));world._astraGroundSpeed=0;
const saved=JSON.stringify(m);
const frame=(elapsed,now)=>{assert(frameAstraGaleGround(ground,{view:pilot.space,camera:cam,scale:.001,originM:origin,elapsedSeconds:elapsed}));assert(updateAstraGaleVisualShadow(ground,root,{originM:origin,scale:.001,sun:ground.presentation.clock.direction,day:ground.presentation.clock.day,dust:ground.presentation.weather.dust||0,pads:1,now}));scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);};
const aa=new GaleInspectionSourceAA(),r=new SoftwareRaster();frame(300,1000);assert.equal(aa.begin(scene,cam,W,H,true,20,1000),null);
let dynamic;
for(let p=0;p<4;p++){frame(301+p,1033+p*33);const sample=aa.begin(scene,cam,W,H,true,20,1033+p*33);assert(sample);const result=draw(W,H,true,sample,r),image={data:result.a};assert.equal(aa.resolve(image,sample),p+1);dynamic=image.data;}
const refAA=new GaleInspectionSourceAA(),refR=new SoftwareRaster();assert.equal(refAA.begin(scene,cam,W,H,true,20,1166),null);
let fixed;for(let p=0;p<4;p++){const sample=refAA.begin(scene,cam,W,H,true,20,1199+p*33);assert(sample);const result=draw(W,H,true,sample,refR),image={data:result.a};assert.equal(refAA.resolve(image,sample),p+1);fixed=image.data;}
let sum=0,max=0;for(let i=0;i<fixed.length;i+=4)for(let k=0;k<3;k++){let d=Math.abs(dynamic[i+k]-fixed[i+k]);sum+=d;max=Math.max(max,d);}
assert(sum/(W*H*3)<.005&&max<=2);console.log('actual 30× ground clock dynamic vs same instant four source samples mean/max',sum/(W*H*3),max);
for(let t=0;t<12;t++){frame(305+t,1200+t*33);const sample=aa.begin(scene,cam,W,H,true,20,1200+t*33);assert(sample);const image={data:draw(W,H,true,sample,r).a};assert.equal(aa.resolve(image,sample),4);}
// Independent spatial 2× reference at the identical actual measured source
// and pose, including MARDI and visual projected pad shadow. Each quarter
// phase must land on exactly its corresponding native full-res depth/receiver.
const original=draw(W,H,true,null,new SoftwareRaster()),off=draw(W,H,false,null,new SoftwareRaster());
const ref=draw(W*2,H*2,true,null,new SoftwareRaster()),refOff=draw(W*2,H*2,false,null,new SoftwareRaster());
const a=[],b=[];for(const phase of phases){a.push(draw(W,H,true,phase,new SoftwareRaster()));b.push(draw(W,H,false,phase,new SoftwareRaster()));}
let miss=0,missAA=0,falseAA=0,err=0,errAA=0;
for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,j=2*y*2*W+2*x,ks=[j+2*W+1,j+2*W,j+1,j];for(let p=0;p<4;p++){assert.equal(a[p].receiver[i],ref.receiver[ks[p]]);assert.equal(a[p].depth[i],ref.depth[ks[p]]);}
 let c0=0,c1=0,c2=0;for(let k=0;k<3;k++){const expected=ks.reduce((s,j)=>s+ref.a[j*4+k]-refOff.a[j*4+k],0)/4,old=original.a[i*4+k]-off.a[i*4+k],next=a.reduce((s,p,n)=>s+p.a[i*4+k]-b[n].a[i*4+k],0)/4;c0+=Math.abs(expected);c1+=Math.abs(old);c2+=Math.abs(next);err+=Math.abs(old-expected);errAA+=Math.abs(next-expected);}
 if(c0>4&&c1<=1)miss++;if(c0>4&&c2<=1)missAA++;if(c2>4&&c0<=1)falseAA++;
}
assert(miss>40&&missAA===0&&falseAA===0&&errAA<err*.02);console.log('native actual landed source light missing center→quarter',miss,missAA,'error',err,errAA);
assert.deepEqual(draw(W,H,true,null,r).a,original.a);
let t=2000;aa.clear();assert.equal(aa.begin(scene,cam,W,H,true,20,t),null);let phase=aa.begin(scene,cam,W,H,true,20,t+=33);assert(phase);aa.resolve({data:draw(W,H,true,phase,r).a},phase);
ground.horizon.texture.needsUpdate=true;assert.equal(aa.begin(scene,cam,W,H,true,20,t+=33),null);assert.equal(aa.count,0);phase=aa.begin(scene,cam,W,H,true,20,t+=33);assert(phase);aa.resolve({data:draw(W,H,true,phase,r).a},phase);
ground.material.userData.secondaryTerrainMap.needsUpdate=true;assert.equal(aa.begin(scene,cam,W,H,true,20,t+=33),null);assert.equal(aa.count,0);
assert(aa.begin(scene,cam,W,H,true,20,t+=33));assert.equal(aa.begin(scene,cam,W,H,true,20,t+=100),null);assert.equal(aa.count,0);
assert(aa.begin(scene,cam,W,H,true,20,t+=33));frame(390,t+=33);assert.equal(aa.begin(scene,cam,W,H,true,20,t),null);assert.equal(aa.count,0);
assert.equal(aa.begin(scene,cam,W,H,true,34,t+=33),null);assert.equal(aa.begin(scene,cam,W,H,true,20,t+=33),null);assert.equal(aa.count,0);
assert.equal(aa.begin(scene,cam,W,H,false,20,t+=33),null);assert.equal(aa.sum,null);
// Actual stage integration at stationary explicit ground source; no orbital
// or optical history. Ordinary movement clears immediately.
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas'),canvas=createCanvas(W,H),priorDocument=globalThis.document;globalThis.document={createElement:()=>createCanvas(1,1)};
// Control only the test schedule; CPU load of unrelated native tests must
// not decide the real-time 90ms safety gate. The actual stage renderer,
// source, coverage, depth and resolver remain unchanged.
const stageAA=new GaleInspectionSourceAA(),begin=stageAA.begin.bind(stageAA);let frameTime=0;stageAA.begin=(scene,camera,W,H,eligible,drawMs)=>begin(scene,camera,W,H,eligible,drawMs,frameTime+=33);
const stage={canvas,ctx:canvas.getContext('2d'),host:{dataset:{}},drawMs:20,galeInspectionAA:stageAA};scene.userData.stationaryAstraGaleInspectionAA=true;
try{RenderStage.prototype.cpuDraw.call(stage,scene,cam);const centerPixels=stage.ctx.getImageData(0,0,W,H).data.slice();
 for(let i=0;i<3;i++){RenderStage.prototype.cpuDraw.call(stage,scene,cam);assert.deepEqual(stage.ctx.getImageData(0,0,W,H).data,centerPixels,'incomplete sample keeps the actual center image');}
 RenderStage.prototype.cpuDraw.call(stage,scene,cam);assert.equal(stage.host.dataset.cpuGroundInspectionSamples,'4');assert.equal(stage.host.dataset.cpuInspectionSamples,undefined);assert.equal(stage.host.dataset.cpuOpticalSamples,undefined);
 scene.userData.stationaryAstraGaleInspectionAA=false;RenderStage.prototype.cpuDraw.call(stage,scene,cam);assert.equal(stage.host.dataset.cpuGroundInspectionSamples,undefined);assert.equal(stage.galeInspectionAA.sum,null);
}finally{globalThis.document=priorDocument;}
// Actual stopped source environment and pose use the recorded current
// backing width, not an arbitrary preset minimum. Fast samples reserve
// that width during the prior 5s AA cooldown; actual four samples extend
// it, >32ms immediately releases it and ordinary camera restores adaptation.
scene.userData.stationaryAstraGaleInspectionAA=true;
const budgetStage={renderer:null,canvas:{width:480,height:330},width:1363,height:936,quality:'balanced',cpuWidth:480,drawMs:24.7,host:{dataset:{}},galeInspectionAA:{count:0}};
const sync=now=>RenderStage.prototype.syncGaleInspectionBudget.call(budgetStage,scene,cam,now);
assert(!sync(1000));budgetStage.drawMs=24.2;assert(sync(1033));assert.equal(budgetStage.cpuWidth,480);assert.equal(budgetStage.host.dataset.cpuGroundInspectionBudget,'retained 480x330');
budgetStage.drawMs=26;assert(sync(6000));budgetStage.galeInspectionAA.count=4;budgetStage.drawMs=28;assert(sync(6500));assert(sync(10000));budgetStage.galeInspectionAA.count=0;budgetStage.drawMs=34;assert(!sync(10033));assert.equal(budgetStage.host.dataset.cpuGroundInspectionBudget,undefined);
budgetStage.drawMs=23;assert(!sync(10100));assert(!sync(10133));assert.equal(compatibilityBudget(budgetStage.cpuWidth,'balanced',23),504);
scene.userData.stationaryAstraGaleInspectionAA=false;assert(!sync(10200));assert.equal(budgetStage.galeInspectionBudget,null);assert.equal(budgetStage.host.dataset.cpuGroundInspectionEligible,undefined);
scene.userData.stationaryAstraGaleInspectionAA=true;budgetStage.cpuWidth=528;budgetStage.canvas.width=528;budgetStage.canvas.height=363;assert(!sync(10300));assert(sync(10333));assert.equal(budgetStage.cpuWidth,528);budgetStage.width=1300;assert(!sync(10366));assert.equal(budgetStage.host.dataset.cpuGroundInspectionBudget,undefined);
assert.equal(JSON.stringify(m),saved);
}finally{releaseAstraGaleHorizon(ground);releaseAstraGaleGround(ground);releaseAstraPilotVisual(pilot);disposeAstraCarrierDeck(deck);
}
});

test('bounded adaptive reservation uses already earned fast measurements, never sets resolution and does not hold after failure',()=>{
 const state={fast:0,held:false,tried:false,until:0};
 assert(!galeInspectionBudgetSample(state,24.9,0,1000));assert(galeInspectionBudgetSample(state,24.8,0,1033));
 assert(galeInspectionBudgetSample(state,26.9,0,5500));assert(galeInspectionBudgetSample(state,29.9,0,7400));assert(!galeInspectionBudgetSample(state,24,0,7600));
 assert(!galeInspectionBudgetSample(state,20,0,7700));assert(!galeInspectionBudgetSample(state,20,0,7800));
 const active={fast:0,held:false,tried:false,until:0};assert(galeInspectionBudgetSample(active,29,4,100));assert(galeInspectionBudgetSample(active,31,4,5000));assert(!galeInspectionBudgetSample(active,32.01,0,5033));assert(!galeInspectionBudgetSample(active,23,0,5066));
});

test('Gale center prewarms one reusable scratch pair without allowing a slow first quarter or carrying old samples',()=>{
 const aa=new GaleInspectionSourceAA(),W=12,H=9;
 // Use the existing accepted center state; the real signature and budget
 // eligibility remain exercised in the actual scene test above.
 aa.scene={};aa.environment=[1];aa.W=W;aa.H=H;
 const center={data:new Uint8ClampedArray(W*H*4).fill(83)};
 assert.equal(aa.resolve(center,null),0);assert.equal(aa.sum,null);assert.equal(aa.completed,null);assert.equal(aa.count,0);
 const priorSum=aa.scratchSum,priorOutput=aa.scratchCompleted;assert.equal(priorSum.length,W*H*3);assert.equal(priorOutput.length,W*H*4);
 assert.equal(aa.begin({},null,W,H,true,25,100),null);assert.equal(aa.sum,null);assert.equal(aa.scratchSum,priorSum);
 aa.allocate(W,H);aa.sum.fill(999);aa.completed.fill(222);aa.clear();
 assert.equal(aa.sum,null);assert.equal(aa.completed,null);assert.equal(aa.count,0);
 aa.allocate(W,H);assert.equal(aa.sum,priorSum);assert.equal(aa.completed,priorOutput);
 const phases=[{x:-.25,y:-.25},{x:.25,y:-.25},{x:-.25,y:.25},{x:.25,y:.25}];
 for(let p=0;p<4;p++){const im={data:new Uint8ClampedArray(W*H*4).fill(12+4*p)};assert.equal(aa.resolve(im,phases[p]),p+1);if(p===3)for(let j=0;j<im.data.length;j++)assert.equal(im.data[j],j%4===3?24:18);}
 aa.clear();aa.allocate(W+1,H);assert.notEqual(aa.sum,priorSum);assert.notEqual(aa.completed,priorOutput);assert.equal(aa.sum.length,(W+1)*H*3);
});
