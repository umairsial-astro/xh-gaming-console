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
for(const [W,H,id] of [[480,330,'starboard'],[480,330,'port'],[528,363,'starboard'],[480,330,'aft-quarter']]){
 const v=ASTRA_INSPECTION_VIEWS.find(x=>x.id===id);cam.aspect=W/H;frameGaleSafeOrbit({root,camera:cam,azimuth:v.yaw,elevation:v.elevation,quality,record:ground,chapter,frame:frameAstraExteriorCamera});
 const frame=(elapsed,now)=>{assert(frameAstraGaleGround(ground,{view:pilot.space,camera:cam,scale:.001,originM:origin,elapsedSeconds:elapsed}));assert(updateAstraGaleVisualShadow(ground,root,{originM:origin,scale:.001,sun:ground.presentation.clock.direction,day:ground.presentation.clock.day,dust:ground.presentation.weather.dust||0,pads:1,now}));scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);};
 const base=new SoftwareRaster(),r=new SoftwareRaster(),aa=new GaleInspectionSourceAA(),ts0=[],ts1=[];let now=1000,s4=0,maxCount=0;
 for(let p=0;p<67;p++){frame(300+p,now+=33);const once=(withAA)=>{const start=performance.now(),sample=withAA?aa.begin(scene,cam,W,H,true,20,now):null,beginCost=performance.now()-start;const v=draw(W,H,true,sample,withAA?r:base);const time=performance.now();if(withAA){const image={data:v.a};const n=aa.resolve(image,sample);if(n===4)s4++;maxCount=Math.max(maxCount,n);}return beginCost+v.ms+performance.now()-time;};let b,c;if(p%2){c=once(true);b=once(false);}else{b=once(false);c=once(true);}if(p>6){ts0.push(b);ts1.push(c);}}
 ts0.sort((a,b)=>a-b);ts1.sort((a,b)=>a-b);console.log('native paired draw + signature / resolve',W,H,id,ts0[29].toFixed(2),ts1[29].toFixed(2),'4 samples',s4,'max',maxCount);
}
releaseAstraGaleHorizon(ground);releaseAstraGaleGround(ground);releaseAstraPilotVisual(pilot);disposeAstraCarrierDeck(deck);
