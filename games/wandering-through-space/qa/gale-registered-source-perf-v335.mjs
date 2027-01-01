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
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {renderMarsSkyPixels} from '../src/mars-sky-raster-v135.mjs';
import {requestBodyPBR} from '../src/station-body-pbr-v275.mjs';import {sourceArt} from '../tests/source-shell-v275.mjs';import {LIGHT_ART} from '../src/astra-station-lighting-v225.mjs';
import {loadAstraGaleHorizon,releaseAstraGaleHorizon} from '../src/astra-gale-horizon-v229.mjs';
import {ASTRA_INSPECTION_VIEWS} from '../src/astra-target-view-v190.mjs';
const sharp=createRequire(import.meta.url)('sharp'),textureLoader=async url=>{const {data,info}=await sharp(String(url).startsWith('data:')?Buffer.from(String(url).split(',')[1],'base64'):await readFile(new URL(url))).ensureAlpha().raw().toBuffer({resolveWithObject:true});const t=new T.DataTexture(new Uint8Array(data),info.width,info.height,T.RGBAFormat);t.needsUpdate=true;return t;};
const quality='balanced',ground=await loadAstraGaleGround({software:true,quality,fetchImpl:fetchLocal,textureLoader}),deck=await loadAstraCarrierDeck({software:true,replacementShell:true,sections:['shell','control','garage','transit','dock','crew']});
const hull=deck.userData.stationV168.hull;await sourceArt(hull,textureLoader);await requestBodyPBR(deck,{load:textureLoader});
const cam=new T.PerspectiveCamera(62,760/522,.00005,18000),pilot=createAstraPilotVisual({_carrierView:{deck},software:true,camera:cam}),root=pilot.root,scene=pilot.space.scene,lights=root.getObjectByName(LIGHT_ART);
showPilotSections(pilot,true);installAstraLandingArt(root);assert(setAstraLandingArt(root,{progress:1,contacts:ground.park.contacts}));
const origin=[ground.park.x,ground.park.y,ground.park.z],chapter={liftM:0,offsetXZ:[0,0]};
const phases=[{x:-.25,y:-.25},{x:.25,y:-.25},{x:-.25,y:.25},{x:.25,y:.25}],raster=new SoftwareRaster();
const draw=(W,H,on,sample=null,r=raster)=>{lights.visible=on;scene.updateMatrixWorld(true);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);const a=renderMarsSkyPixels(cam,scene.userData.sky,W,H),start=performance.now(),stats=r.draw(scene,cam,{data:a,width:W,height:H},W,H,sample);return {a,ms:performance.now()-start,depth:r.buffer.depth.slice(),receiver:r.buffer.receivers.slice(),stats};};
await loadAstraGaleHorizon(ground,{textureLoader,yieldToHost:async()=>{}});cam.far=15;
for(const [W,H] of [[480,330],[760,522]])for(const id of ['aft-quarter','forward-quarter','starboard']){
const v=ASTRA_INSPECTION_VIEWS.find(x=>x.id===id);
cam.aspect=W/H;frameGaleSafeOrbit({root,camera:cam,azimuth:v.yaw,elevation:v.elevation,quality,record:ground,chapter,frame:frameAstraExteriorCamera});frameAstraGaleGround(ground,{view:pilot.space,camera:cam,scale:.001,originM:origin,elapsedSeconds:300});updateAstraGaleVisualShadow(ground,root,{originM:origin,scale:.001,sun:ground.presentation.clock.direction,day:ground.presentation.clock.day,dust:0,pads:1,now:300});
const baseline=new SoftwareRaster(),candidate=new SoftwareRaster(),before=draw(W,H,true,null,baseline);draw(W,H,true,null,candidate);
baseline.buffer.galeRegisteredSourceTriangle=baseline.buffer.triangle;
const original=candidate.buffer.galeRegisteredSourceTriangle,slow=candidate.buffer.triangle;let calls=0,fallbacks=0;candidate.buffer.triangle=function(...args){fallbacks++;return slow.apply(this,args);};
candidate.buffer.galeRegisteredSourceTriangle=function(...args){calls++;return original.apply(this,args);};
const a=draw(W,H,true,null,baseline),b=draw(W,H,true,null,candidate);assert.deepEqual(a.a,b.a);assert.deepEqual(a.depth,b.depth);assert.deepEqual(a.receiver,b.receiver);assert.deepEqual(a.stats,b.stats);console.log(W,H,id,'exact',calls,'registered calls of',fallbacks,'generic calls; fragments',a.stats.fragments);
candidate.buffer.triangle=slow;candidate.buffer.galeRegisteredSourceTriangle=original;
for(let i=0;i<8;i++){draw(W,H,true,null,baseline);draw(W,H,true,null,candidate);}
const ts=[],tc=[];for(let i=0;i<41;i++){const [x,y]=i%2?[candidate,baseline]:[baseline,candidate];const p=draw(W,H,true,null,x),q=draw(W,H,true,null,y);ts.push(i%2?q.ms:p.ms);tc.push(i%2?p.ms:q.ms);}
ts.sort((a,b)=>a-b);tc.sort((a,b)=>a-b);console.log('paired actual source median',W,id,ts[20].toFixed(2),tc[20].toFixed(2));
}
releaseAstraGaleHorizon(ground);releaseAstraGaleGround(ground);releaseAstraPilotVisual(pilot);disposeAstraCarrierDeck(deck);
