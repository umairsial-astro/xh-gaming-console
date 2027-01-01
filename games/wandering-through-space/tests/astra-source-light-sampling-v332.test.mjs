import '../qa/node-gltf-shim.mjs';import {fetchLocal} from '../qa/node-gltf-shim.mjs';globalThis.fetch=fetchLocal;
import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';import {createRequire} from 'node:module';import {readFile} from 'node:fs/promises';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {InspectionSourceAA} from '../src/render-stage-continuity-v124.mjs';
import {loadAstraCarrierDeck,disposeAstraCarrierDeck,astraCollisionBoxes} from '../src/astra-original-carrier-v116.mjs';
import {createAstraPilotVisual,showPilotSections,frameAstraPilotVisual,releaseAstraPilotVisual} from '../src/astra-pilot-art-v127.mjs';
import {frameAstraExteriorCamera} from '../src/astra-stern-visual-v154.mjs';
import {requestBodyPBR} from '../src/station-body-pbr-v275.mjs';import {sourceArt} from './source-shell-v275.mjs';import {LIGHT_ART} from '../src/astra-station-lighting-v225.mjs';
import {makeMission,DEFAULT_SETTINGS} from '../src/state-mars-v119.mjs';import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';import {beginAstraPilot,stepAstraPilot} from '../src/astra-pilot-state-v127.mjs';import {stationFlight,stationStepSnapshot,finishStationStep} from '../src/station-world-v168.mjs';
const sharp=createRequire(import.meta.url)('sharp'),load=async url=>{const {data,info}=await sharp(await readFile(new URL(url))).ensureAlpha().raw().toBuffer({resolveWithObject:true});const t=new T.DataTexture(new Uint8Array(data),info.width,info.height,T.RGBAFormat);t.needsUpdate=true;return t;};
const exact=(a,b,label)=>assert.equal(Buffer.compare(Buffer.from(a.buffer,a.byteOffset,a.byteLength),Buffer.from(b.buffer,b.byteOffset,b.byteLength)),0,label);
const offsets=[{x:-.25,y:-.25},{x:.25,y:-.25},{x:-.25,y:.25},{x:.25,y:.25}];
test('actual Astra source light geometry: real quarter samples recover ring/tube coverage with exact occlusion, cached phase and ordinary center parity',async()=>{
 const deck=await loadAstraCarrierDeck({software:true,replacementShell:true,sections:['shell','control','garage','dock','Garage_Hatch','Hatch_3']}),hull=deck.userData.stationV168.hull;await sourceArt(hull,load);await requestBodyPBR(deck,{load});
 const camera=new T.PerspectiveCamera(62,480/330,.00005,18000),rec=createAstraPilotVisual({_carrierView:{deck},software:true,camera});assert(rec);showPilotSections(rec,true);const scene=rec.space.scene;scene.add(camera);scene.background=new T.Color(0);scene.userData.sunDirection=new T.Vector3(.4,1,.65).normalize();
 const lights=rec.root.getObjectByName(LIGHT_ART);assert.equal(lights.children.length,4);assert.equal(lights.children.reduce((n,o)=>n+o.geometry.index.count/3,0),1424);
 const lightSource=lights.children.map(o=>[o.geometry,o.material,o.material.color.clone(),o.geometry.attributes.position,o.geometry.index]),boxes=astraCollisionBoxes(deck);
 const raster=new SoftwareRaster(),freshRasters=Array.from({length:5},()=>new SoftwareRaster()),referenceRaster=new SoftwareRaster(),aa=new InspectionSourceAA(),draw=(W,H,on,sample=null,r=raster)=>{lights.visible=on;scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const image={data:new Uint8ClampedArray(W*H*4)};for(let i=3;i<image.data.length;i+=4)image.data[i]=255;let stats=r.draw(scene,camera,image,W,H,sample);return{image,depth:r.buffer.depth.slice(),receivers:r.buffer.receivers.slice(),stats};};
 function average(W,H,on){lights.visible=on;scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);aa.clear();let now=0;assert.equal(aa.begin(scene,camera,W,H,true,15,now),null);
  const sum=new Uint16Array(W*H*4);let complete;
  for(let cycle=0;cycle<2;cycle++)for(let phase=0;phase<4;phase++){const t=aa.begin(scene,camera,W,H,true,15,now+=33);assert.deepEqual(t,offsets[phase]);const actual=draw(W,H,on,t),fresh=draw(W,H,on,t,freshRasters[phase]);
   exact(actual.image.data,fresh.image.data,'cached projected phase exact');exact(actual.depth,fresh.depth,'cached depth');exact(actual.receivers,fresh.receivers,'cached receiver');assert.equal(actual.stats.fragments,fresh.stats.fragments);assert.equal(actual.stats.visible,fresh.stats.visible);
   if(!cycle)for(let i=0;i<sum.length;i++)sum[i]+=fresh.image.data[i];
   const count=aa.resolve(actual.image,t);assert.equal(count,cycle?4:phase+1);if(phase===3)complete=actual.image.data.slice();
  }exact(complete,Uint8ClampedArray.from(sum,v=>v/4),'four sample resolve');return complete;
 }
 const views=[['rear',-1.9,.4],['aft',-.9,.19],['quarter',.8,.35],['side',1.5,.12],['front',2.1,.32],['top',.8,.83],['under',1.8,-.35]];
 let missed=0,missedAA=0,falseAA=0,err=0,errAA=0,sourceContribution=0;
 for(const [W,H]of [[480,330],[760,522]])for(const [name,az,el]of views){
  camera.aspect=W/H;frameAstraExteriorCamera(rec.root,camera,az,el,'balanced');camera.updateProjectionMatrix();
  const base=draw(W,H,true,null,freshRasters[4]).image.data,off=draw(W,H,false,null,freshRasters[4]).image.data,ref=draw(W*2,H*2,true,null,referenceRaster).image.data,refOff=draw(W*2,H*2,false,null,referenceRaster).image.data;
  const onAA=average(W,H,true),offAA=average(W,H,false);
  let n0=0,n1=0,n2=0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){let i=(y*W+x)*4,j=((2*y)*(2*W)+2*x)*4,a=0,b=0,c=0;for(let k=0;k<3;k++){
    const r=(ref[j+k]-refOff[j+k]+ref[j+4+k]-refOff[j+4+k]+ref[j+8*W+k]-refOff[j+8*W+k]+ref[j+8*W+4+k]-refOff[j+8*W+4+k])/4;
    const old=base[i+k]-off[i+k],newV=onAA[i+k]-offAA[i+k];a+=Math.abs(old);b+=Math.abs(r);c+=Math.abs(newV);err+=Math.abs(old-r);errAA+=Math.abs(newV-r);sourceContribution+=Math.abs(r);
   }if(b>4&&a<=1)n0++;if(b>4&&c<=1)n1++;if(c>4&&b<=1)n2++;
  }missed+=n0;missedAA+=n1;falseAA+=n2;
  // Leaving inspection restores identical original centre render, including
  // exact foreground depth and receiver buffers despite cached jitter phases.
  const center=draw(W,H,true,null),fresh=draw(W,H,true,null,freshRasters[4]);exact(center.image.data,fresh.image.data,'center pixels');exact(center.depth,fresh.depth,'center depth');exact(center.receivers,fresh.receivers,'center receiver');
 }
 assert(missed>800,missed);assert(missedAA<=2,missedAA);assert(falseAA<=2,falseAA);assert(errAA<err*.02,[err,errAA]);assert(sourceContribution>100000);
 console.log('Actual source light samples missed',missed,'→',missedAA,'false AA contributions',falseAA,'RGB contribution error vs exact spatial 2×',err,'→',errAA);
 // State gates are real camera/source geometry and actual gameplay.
 let now=1000;const W=480,H=330;camera.aspect=W/H;frameAstraExteriorCamera(rec.root,camera,-.9,.19,'balanced');camera.updateProjectionMatrix();lights.visible=true;scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);aa.clear();assert.equal(aa.begin(scene,camera,W,H,true,15,now),null);let a=aa.begin(scene,camera,W,H,true,15,now+=33);assert(a);aa.resolve(draw(W,H,true,a).image,a);lights.children[0].material.color.set(0xff0000);assert.equal(aa.begin(scene,camera,W,H,true,15,now+=33),null);assert.equal(aa.count,0);assert.equal(aa.sum,null);lights.children[0].material.color.copy(lightSource[0][2]);
 assert.equal(aa.begin(scene,camera,W,H,true,15,now+=33),null);assert(aa.begin(scene,camera,W,H,true,15,now+=33));assert.equal(aa.begin(scene,camera,W,H,false,15,now+=33),null);assert.equal(aa.sum,null);
 assert.equal(aa.begin(scene,camera,W,H,true,35,now+=33),null);assert.equal(aa.begin(scene,camera,W,H,true,15,now+=33),null);
 const epoch=Date.parse('2027-01-01T15:30:00Z'),m=makeMission(new Date(epoch).toISOString());m.pendingAstraStart=true;initializeAstraStart(m);assert(beginAstraPilot(m));const f=stationFlight(m),owner=JSON.stringify(m.vehicleControl),world={m,settings:{...DEFAULT_SETTINGS,camera:'third-person'},software:true,camera,player:new T.Group(),hand:new T.Group(),dash:new T.Group(),flightDash:new T.Group(),_carrierView:{deck},_astraPilotVisual:rec,stage:{host:{dataset:{}}},activeAstra:()=>true,activeScene:()=>scene,frameDt:1/60,_stationExteriorTracking:false,_stationExteriorMode:'orbit',_stationCameraRelative:true};
 const nav=JSON.stringify(f);frameAstraPilotVisual(rec,world,0,{});assert.equal(scene.userData.stationaryAstraInspectionAA,true);assert.equal(JSON.stringify(f),nav);
 m.player.oxygenPercent=0;frameAstraPilotVisual(rec,world,0,{});assert.equal(scene.userData.stationaryAstraInspectionAA,false);m.player.oxygenPercent=100;frameAstraPilotVisual(rec,world,0,{});assert.equal(scene.userData.stationaryAstraInspectionAA,true);
 const input={right:1},before=stationStepSnapshot(world);assert(stepAstraPilot(m,input,1/60));finishStationStep(world,before,1/60,input);frameAstraPilotVisual(rec,world,16,input);assert.equal(scene.userData.stationaryAstraInspectionAA,false);assert.equal(JSON.stringify(m.vehicleControl),owner);
 for(let i=0;i<lightSource.length;i++){const o=lights.children[i],[g,mat,color,p,idx]=lightSource[i];assert.equal(o.geometry,g);assert.equal(o.material,mat);assert(o.material.color.equals(color));assert.equal(g.attributes.position,p);assert.equal(g.index,idx);}assert.deepEqual(astraCollisionBoxes(deck),boxes);releaseAstraPilotVisual(rec);assert.equal(scene.userData.stationaryAstraInspectionAA,undefined);disposeAstraCarrierDeck(deck);
});
