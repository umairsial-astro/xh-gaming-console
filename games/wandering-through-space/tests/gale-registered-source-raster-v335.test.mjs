import '../qa/node-gltf-shim.mjs';import {fetchLocal} from '../qa/node-gltf-shim.mjs';globalThis.fetch=fetchLocal;
import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';
import {createRequire} from 'node:module';import {readFile} from 'node:fs/promises';
import {loadAstraCarrierDeck,disposeAstraCarrierDeck} from '../src/astra-original-carrier-v116.mjs';
import {loadAstraGaleGround,frameAstraGaleGround,releaseAstraGaleGround} from '../src/astra-gale-ground-v226.mjs';
import {installAstraLandingArt,setAstraLandingArt} from '../src/astra-landing-art-v226.mjs';
import {createAstraPilotVisual,showPilotSections,releaseAstraPilotVisual} from '../src/astra-pilot-art-v127.mjs';
import {frameAstraExteriorCamera} from '../src/astra-stern-visual-v154.mjs';
import {frameGaleSafeOrbit} from '../src/astra-gale-safe-orbit-v231.mjs';
import {updateAstraGaleVisualShadow} from '../src/astra-gale-shadow-v273.mjs';
import {SoftwareRaster,DepthBuffer} from '../src/software-raster-source-occlusion-v149.mjs';
import {renderMarsSkyPixels} from '../src/mars-sky-raster-v135.mjs';
import {requestBodyPBR} from '../src/station-body-pbr-v275.mjs';import {sourceArt} from '../tests/source-shell-v275.mjs';import {LIGHT_ART} from '../src/astra-station-lighting-v225.mjs';
import {loadAstraGaleHorizon,releaseAstraGaleHorizon} from '../src/astra-gale-horizon-v229.mjs';
import {ASTRA_INSPECTION_VIEWS} from '../src/astra-target-view-v190.mjs';
const sharp=createRequire(import.meta.url)('sharp'),textureLoader=async url=>{const {data,info}=await sharp(String(url).startsWith('data:')?Buffer.from(String(url).split(',')[1],'base64'):await readFile(new URL(url))).ensureAlpha().raw().toBuffer({resolveWithObject:true});const t=new T.DataTexture(new Uint8Array(data),info.width,info.height,T.RGBAFormat);t.needsUpdate=true;return t;};
test('actual measured Gale close/context/MARDI source and projected shadow keep exact CPU output in registered fast path',async()=>{
const quality='balanced',ground=await loadAstraGaleGround({software:true,quality,fetchImpl:fetchLocal,textureLoader}),deck=await loadAstraCarrierDeck({software:true,replacementShell:true,sections:['shell','control','garage','transit','dock','crew']});
const hull=deck.userData.stationV168.hull;await sourceArt(hull,textureLoader);await requestBodyPBR(deck,{load:textureLoader});
const cam=new T.PerspectiveCamera(62,760/522,.00005,18000),pilot=createAstraPilotVisual({_carrierView:{deck},software:true,camera:cam}),root=pilot.root,scene=pilot.space.scene,lights=root.getObjectByName(LIGHT_ART);
showPilotSections(pilot,true);installAstraLandingArt(root);assert(setAstraLandingArt(root,{progress:1,contacts:ground.park.contacts}));
const origin=[ground.park.x,ground.park.y,ground.park.z],chapter={liftM:0,offsetXZ:[0,0]};
const phases=[{x:-.25,y:-.25},{x:.25,y:-.25},{x:-.25,y:.25},{x:.25,y:.25}],raster=new SoftwareRaster();
const draw=(W,H,on,sample=null,r=raster)=>{lights.visible=on;scene.updateMatrixWorld(true);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);const a=renderMarsSkyPixels(cam,scene.userData.sky,W,H),start=performance.now(),stats=r.draw(scene,cam,{data:a,width:W,height:H},W,H,sample);return {a,ms:performance.now()-start,depth:r.buffer.depth.slice(),receiver:r.buffer.receivers.slice(),stats};};
try{
await loadAstraGaleHorizon(ground,{textureLoader,yieldToHost:async()=>{}});assert(ground.horizon);cam.far=15;assert(ground.material.userData.secondaryTerrainMap?.userData.moonMicroDetail);
let fastInvocations=0,actualFragments=0;
for(const [W,H,id,lift,dx,elapsed] of [[480,330,'aft-quarter',0,0,300],[480,330,'forward-quarter',0,0,300],[480,330,'starboard',0,0,300],[760,522,'aft-quarter',0,0,300],[760,522,'forward-quarter',0,0,300],[760,522,'starboard',0,0,300],[480,330,'aft-quarter',13,48,900],[480,330,'starboard',12,250,46000]]){
 const v=ASTRA_INSPECTION_VIEWS.find(x=>x.id===id),originM=[origin[0]+dx,origin[1]+lift,origin[2]],q={liftM:lift,offsetXZ:[dx,0]};cam.aspect=W/H;
 frameGaleSafeOrbit({root,camera:cam,azimuth:v.yaw,elevation:v.elevation,quality,record:ground,chapter:q,frame:frameAstraExteriorCamera});
 assert(frameAstraGaleGround(ground,{view:pilot.space,camera:cam,scale:.001,originM,elapsedSeconds:elapsed}));assert(setAstraLandingArt(root,{progress:lift?0:1,contacts:ground.park.contacts}));
 updateAstraGaleVisualShadow(ground,root,{originM,scale:.001,sun:ground.presentation.clock.direction,day:ground.presentation.clock.day,dust:0,pads:lift?0:1,now:elapsed*1000});
 const baseline=new SoftwareRaster(),candidate=new SoftwareRaster();draw(W,H,true,null,baseline);draw(W,H,true,null,candidate);baseline.buffer.galeRegisteredSourceTriangle=baseline.buffer.triangle;
 let inside=false,didFallback=false,original=candidate.buffer.galeRegisteredSourceTriangle,slow=candidate.buffer.triangle;
 candidate.buffer.triangle=function(...args){if(inside)didFallback=true;return slow.apply(this,args);};candidate.buffer.galeRegisteredSourceTriangle=function(...args){inside=true;didFallback=false;try{return original.apply(this,args);}finally{if(!didFallback)fastInvocations++;inside=false;}};
 const exact=sample=>{const a=draw(W,H,true,sample,baseline),b=draw(W,H,true,sample,candidate);assert.deepEqual(a.a,b.a,id+' RGBA');assert.deepEqual(a.depth,b.depth,id+' depth');assert.deepEqual(a.receiver,b.receiver,id+' receivers');assert.deepEqual(a.stats,b.stats,id+' fragments/shadow');assert.equal(baseline.buffer.nearFilterBudget,candidate.buffer.nearFilterBudget,id+' detail budget');actualFragments+=b.stats.fragments;};
 exact(null);if(W===480&&id==='aft-quarter'&&!lift)for(const phase of phases)exact(phase);
 if(!lift&&id==='aft-quarter'&&W===480){assert(ground.visualShadow.mesh.visible);ground.visualShadow.mesh.visible=false;exact(null);ground.visualShadow.mesh.visible=true;}
}
assert(fastInvocations>4000);assert(actualFragments>1000000);console.log('actual registered exact fast triangle invocations',fastInvocations,'source scene raster fragments',actualFragments);
// Guarded numerical parity on actual decoded maps including real repeated
// MARDI source, positive reciprocal depths, near detail threshold, both UV
// orientations, randomized masks/previous depths and incompatible states.
const maps=new SoftwareRaster(),local=maps.texture(ground.material.map),detail=maps.texture(ground.material.userData.secondaryTerrainMap),context=maps.texture(ground.root.children[1].material.map);assert(local.opaque&&detail.moonMicroDetail&&context.opaque);
let seed=334225,fast=0,fallbackCount=0;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
for(let n=0;n<460;n++){
 const W=59,H=43,N=W*H,p=Uint8ClampedArray.from({length:N*4},()=>rnd()*255),old=new DepthBuffer(W,H,p.slice()),next=new DepthBuffer(W,H,p.slice());old.depthTilesEnabled=next.depthTilesEnabled=n%2===0;
 const d=Float32Array.from({length:N},()=>rnd()<.2?rnd()*120:0),r=Uint8Array.from({length:N},()=>rnd()<.5?1:0);old.depth.set(d);next.depth.set(d);old.receivers.set(r);next.receivers.set(r);
 const vertex=()=>{const q=.02+rnd()*110;return [(rnd()*1.4-.2)*W,(rnd()*1.4-.2)*H,q,(rnd()*2-.5)*q,(rnd()*2-.5)*q,rnd()*q,rnd()*q,rnd()*q,rnd()*q,(rnd()*100-50)*q,(rnd()*100-50)*q,rnd()*q];};const tr=[vertex(),vertex(),vertex()];
 const localCase=n%3!==0,params=[localCase?local:context,[112,91,80],1,localCase,localCase?detail:null,true,null,null,null,localCase&&n%2===0?1000:1,null];
 if(n%15===1)params[0]={...params[0],repeatS:true};if(n%15===2)params[2]=.8;if(n%15===3)params[5]=false;if(n%15===4)params[7]=1;if(n%15===5)params[4]=null;if(n%15===6&&params[4])params[4]={...params[4],repeatT:false};if(n%15===7)params[1]=Object.assign(params[1],{skyPixels:new Uint8Array(N*4).fill(255)});if(n%15===8)tr[1][2]=1e-12;if(n%15===9){tr[1][0]=tr[0][0]+.001;tr[1][1]=tr[0][1]+.001;}
 const generic=next.triangle;let used=false;next.triangle=function(...args){used=true;return generic.apply(this,args);};
 assert.equal(old.triangle(...tr,...params),next.galeRegisteredSourceTriangle(...tr,...params));if(used)fallbackCount++;else fast++;
 assert.deepEqual(old.pixels,next.pixels);assert.deepEqual(old.depth,next.depth);assert.deepEqual(old.receivers,next.receivers);assert.deepEqual(old.depthTileDirty,next.depthTileDirty);assert.equal(old.fragments,next.fragments);assert.equal(old.triangles,next.triangles);assert.equal(old.nearFilterBudget,next.nearFilterBudget);
}
assert(fast>100&&fallbackCount>50);console.log('registered real texture triangle parity fast / guarded fallback',fast,fallbackCount);
}finally{releaseAstraGaleHorizon(ground);releaseAstraGaleGround(ground);releaseAstraPilotVisual(pilot);disposeAstraCarrierDeck(deck);
}
});
