import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {fetchLocal} from './node-gltf-shim.mjs';
import {SurfaceWorld,groundHorizonDemand,requestGroundHorizon,releaseGroundHorizon} from '../src/surface-world-mobile-controls-v149.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {authorizeBridgePilot,syncVehicleOwner} from '../src/vehicle-control-owner-v127.mjs';
import {beginAstraPilot,stopAstraPilot,isAstraPilot} from '../src/astra-pilot-state-v127.mjs';
import {canWalkCarrier,carrierLook,stepCarrierVisit} from '../src/carrier-state-v124-dock.mjs';
import {wrapYaw} from '../src/stance-v096.mjs';
import {toggleGroundHatch,updateGroundHatch,groundHatchReady,groundCrewMotion,groundPortalAt} from '../src/astra-ground-crew-v226.mjs';
import * as groundModule from '../src/astra-gale-ground-v226.mjs';
import {makeAstraLandingRampSpec} from '../src/astra-landing-ramp-v226.mjs';
import {makeStationOrbitScene} from '../src/station-orbit-scene-v191.mjs';
import {loadAstraOriginalCarrier,disposeAstraCarrierDeck} from '../src/astra-original-carrier-v116.mjs';
import {createAstraPilotVisual,releaseAstraPilotVisual} from '../src/astra-pilot-art-v127.mjs';
const nativeTexture=T.TextureLoader.prototype.load,originalFetch=globalThis.fetch,requests=[],textureLoader=async url=>{const r=await fetchLocal(url);assert(r.ok);const t=new T.Texture(await createImageBitmap(await r.blob()));t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;};
const isCtx=url=>String(url).endsWith('/gale-ctx-regional.webp'),isMdim=url=>String(url).endsWith('/Mars-MDIM21-low.webp'),isHorizonIO=url=>isCtx(url)||isMdim(url);
function fresh(ground){const m=makeMission('2026-12-28T15:00:00.000Z');m.pendingAstraStart=true;if(ground)m.pendingAstraGroundStart=true;initializeAstraStart(m);return m;}
function nativeGroundRay(rec,x,z){rec.root.updateMatrixWorld(true);const scale=rec.root.scale.x,o=rec.root.localToWorld(new T.Vector3(x,80,z)),ray=new T.Raycaster(o,new T.Vector3(0,-1,0),0,120*scale);const h=ray.intersectObject(rec.root,true)[0];assert(h);const local=rec.root.worldToLocal(h.point.clone());assert(Math.abs(local.y-rec.field.heightAt(x,z))<2e-4);return {object:h.object,face:h.faceIndex,distance:h.distance,local:local.toArray()};}
function sameRay(a,b){assert.equal(a.object,b.object);assert.equal(a.face,b.face);assert.equal(a.distance,b.distance);assert.deepEqual(a.local,b.local);}
let delay=null,enter=null,release=null;
test('actual exterior-only runtime horizon demand, native metre/km handoff, guard, source rays and disposal',async()=>{
 globalThis.fetch=fetchLocal;T.TextureLoader.prototype.load=function(url,done,progress,error){const t=new T.Texture();requests.push(url);const hold=isCtx(url)&&delay?delay:null;if(hold)enter?.();Promise.resolve(hold).then(()=>textureLoader(url)).then(source=>{t.image=source.image;t.colorSpace=source.colorSpace;t.needsUpdate=true;source.dispose();done(t);}).catch(error);return t;};
 const rec=await groundModule.loadAstraGaleGround({software:true,quality:'low',fetchImpl:fetchLocal,textureLoader}),ramp=makeAstraLandingRampSpec(rec.field,rec.park),deck=await loadAstraOriginalCarrier({software:true,sections:['shell','garage','dock','crew','transit','control','Hatch_3','Hatch_2','Hatch_1','Garage_Hatch'],replacementShell:true,deferCrewRooms:true}),bg=makeStationOrbitScene(),camera=new T.PerspectiveCamera(60,1,.045,700);bg.scene.add(deck,camera);
 const w=Object.create(SurfaceWorld.prototype);Object.assign(w,{m:fresh(false),disposed:false,overlay:null,software:true,settings:{camera:'first-person',quality:'low'},stage:{host:{dataset:{}}},root:{hidden:false},camera,_carrierView:{bg,scene:bg.scene,deck},_astraGround:rec,_astraGroundModule:groundModule,_astraGroundRamp:ramp,syncGroundHUD(){},activeAstra(){return isAstraPilot(this.m)&&syncVehicleOwner(this.m).owner==='astra-pilot';}});
 try{
  const beforeIO=requests.filter(isHorizonIO).length;assert(!groundHorizonDemand(w,rec));assert.equal(requestGroundHorizon(w,rec),null);assert.equal(requests.filter(isHorizonIO).length,beforeIO);
  w.m=fresh(true);const m=w.m,q=m.astraGroundChapter;w.frameGroundChapter();assert.equal(rec.root.parent,bg.scene);assert(!groundHorizonDemand(w,rec));assert.equal(requestGroundHorizon(w,rec),null);assert.equal(requests.filter(isHorizonIO).length,beforeIO);assert.equal(camera.far,700);
  const initRay=nativeGroundRay(rec,95,95);assert(authorizeBridgePilot(m));assert(beginAstraPilot(m));assert.equal(syncVehicleOwner(m).owner,'astra-pilot');w._astraPilotVisual=createAstraPilotVisual(w);assert(w._astraPilotVisual?.groups.some(g=>g.id==='shell'));w._astraPilotVisual.space.scene.add(camera);camera.near=.000045;camera.far=18000;camera.updateProjectionMatrix();w.frameGroundChapter();assert.equal(rec.root.parent,w._astraPilotVisual.space.scene);assert(!groundHorizonDemand(w,rec));assert.equal(requests.filter(isHorizonIO).length,beforeIO);assert.equal(camera.far,18000);
  const pilotRay=nativeGroundRay(rec,95,95),mOriginal=JSON.stringify(m);
  // Exterior action then switch back into FPP while actual first source is in flight.
  delay=new Promise(r=>release=r);const started=new Promise(r=>enter=r);w.settings.camera='third-person';assert(groundHorizonDemand(w,rec));w.frameGroundChapter();const first=rec.horizonPromise;assert(first);await started;assert.equal(requests.filter(isHorizonIO).length,beforeIO+1);w.settings.camera='first-person';w.frameGroundChapter();assert(!groundHorizonDemand(w,rec));release();delay=null;assert.equal(await first,null);assert(!rec.horizon);assert.equal(requests.filter(isMdim).length,0);assert.equal(JSON.stringify(m),mOriginal);sameRay(pilotRay,nativeGroundRay(rec,95,95));
  // Pause is not exterior demand, even while requested camera is TPP.
  w.settings.camera='third-person';w.overlay='pause';assert(!groundHorizonDemand(w,rec));assert.equal(requestGroundHorizon(w,rec),null);w.overlay=null;w.frameGroundChapter();const second=rec.horizonPromise;assert(second);assert.equal(requestGroundHorizon(w,rec),second);assert(await second);assert(rec.horizon);w.frameGroundChapter();assert.equal(camera.far,15);assert.equal(rec.root.scale.x,.001);sameRay(pilotRay,nativeGroundRay(rec,95,95));assert.equal(requests.filter(isHorizonIO).length,beforeIO+3);assert.equal(JSON.stringify(m),mOriginal);
  // Once loaded, FPP uses the same physical source; no new request or owner change.
  w.settings.camera='first-person';w.frameGroundChapter();assert(!groundHorizonDemand(w,rec));assert.equal(requests.filter(isHorizonIO).length,beforeIO+3);assert.equal(camera.far,15);
  assert(stopAstraPilot(m));m.vehicleControl.bridgeAuthorized=false;assert.equal(syncVehicleOwner(m).owner,'astra-walk');bg.scene.add(camera);camera.near=.045;camera.far=700;camera.updateProjectionMatrix();w.frameGroundChapter();assert.equal(camera.far,15000);assert.equal(rec.root.parent,bg.scene);assert.equal(rec.root.scale.x,1);sameRay(initRay,nativeGroundRay(rec,95,95));assert.equal(requests.filter(isHorizonIO).length,beforeIO+3);
  // Real physical rear ramp: opening it while still inside is not demand.
  const s=m.carrierVisit;s.x=-34.7;s.z=-4.5;assert(canWalkCarrier(s,s.x,s.z));assert(groundPortalAt(m));assert(toggleGroundHatch(m));for(let i=0;i<180;i++){updateGroundHatch(m,1/60);stepCarrierVisit(m,{},1/60);}assert(groundHatchReady(m));assert(!groundHorizonDemand(w,rec));
  for(let i=0;i<2500;i++){const [x,z]=q.crewXZ??[s.x,s.z],d=Math.hypot(-55-x,-4.5-z);if(d<.03)break;const yaw=Math.atan2(-(-55-x),-(-4.5-z));carrierLook(m,-wrapYaw(yaw-s.yaw)/.0024,0,{sensitivity:1});updateGroundHatch(m,1/60);stepCarrierVisit(m,{forward:0,right:0},1/60);groundCrewMotion(m,{forward:Math.min(1,d/(1.45/60)),right:0},1/60,rec,ramp);}
  assert(q.outside&&q.crewXZ);assert(groundHorizonDemand(w,rec));w.frameGroundChapter();assert.equal(requests.filter(isHorizonIO).length,beforeIO+3);assert.equal(syncVehicleOwner(m).owner,'astra-walk');
  let disposals=0,sourceDisposals=0;rec.horizon.texture.addEventListener('dispose',()=>disposals++);rec.root.children[1].material.map.addEventListener('dispose',()=>sourceDisposals++);releaseGroundHorizon(w);assert.equal(disposals,1);assert.equal(sourceDisposals,0);assert(!rec.horizon);assert(!w.stage.host.dataset.astraGroundHorizon);releaseGroundHorizon(w);assert.equal(disposals,1);
  // If destroyed while the first source request is pending, guard denies second fetch and reattachment.
  rec.horizonRequested=false;delay=new Promise(r=>release=r);const startedAgain=new Promise(r=>enter=r);const late=requestGroundHorizon(w,rec);await startedAgain;const count=requests.filter(isHorizonIO).length;w.disposed=true;releaseGroundHorizon(w);groundModule.releaseAstraGaleGround(rec);release();delay=null;assert.equal(await late,null);assert.equal(requests.filter(isHorizonIO).length,count);assert(!rec.horizon);assert.equal(sourceDisposals,1);
 }finally{T.TextureLoader.prototype.load=nativeTexture;globalThis.fetch=originalFetch;releaseGroundHorizon(w);groundModule.releaseAstraGaleGround(rec);if(w._astraPilotVisual)releaseAstraPilotVisual(w._astraPilotVisual);disposeAstraCarrierDeck(deck);}
});
