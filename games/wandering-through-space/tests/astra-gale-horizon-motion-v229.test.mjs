import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import * as T from '../vendor/three/three.module.min.js';
import {fetchLocal} from './node-gltf-shim.mjs';
import {SurfaceWorld,groundHorizonDemand,requestGroundHorizon,releaseGroundHorizon,toggleAstraView} from '../src/surface-world-mobile-controls-v149.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {authorizeBridgePilot,syncVehicleOwner} from '../src/vehicle-control-owner-v127.mjs';
import {beginAstraPilot} from '../src/astra-pilot-state-v127.mjs';
import * as groundModule from '../src/astra-gale-ground-v226.mjs';
import {makeAstraLandingRampSpec} from '../src/astra-landing-ramp-v226.mjs';
import {makeStationOrbitScene} from '../src/station-orbit-scene-v191.mjs';
import {loadAstraOriginalCarrier,disposeAstraCarrierDeck} from '../src/astra-original-carrier-v116.mjs';
import {createAstraPilotVisual,releaseAstraPilotVisual} from '../src/astra-pilot-art-v127.mjs';
import * as old from '../src/astra-gale-horizon-v228.mjs';
import * as current from '../src/astra-gale-horizon-v229.mjs';
const DT=1/60,textureLoader=async url=>{const r=await fetchLocal(url);assert(r.ok);const t=new T.Texture(await createImageBitmap(await r.blob()));t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;},hash=a=>createHash('sha256').update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
function ownerInvariant(w,owner,anchor){assert.equal(w.ensureOwner().owner,'astra-pilot');assert.equal(JSON.stringify(w.m.vehicleControl),owner);assert.equal(JSON.stringify(w.m.spaceTravel),anchor);}
function pose(q){return {lift:q.liftM,heading:q.heading,x:q.offsetXZ[0],z:q.offsetXZ[1]};}
test('actual native SurfaceWorld held keyboard motion advances across real optional horizon work and cancellation',async()=>{
 const nativeTexture=T.TextureLoader.prototype.load,originalFetch=globalThis.fetch,originalDocument=globalThis.document;globalThis.fetch=fetchLocal;
 const rec=await groundModule.loadAstraGaleGround({software:true,quality:'low',fetchImpl:fetchLocal,textureLoader}),ramp=makeAstraLandingRampSpec(rec.field,rec.park),deck=await loadAstraOriginalCarrier({software:true,sections:['shell','garage','dock','crew','transit','control','Hatch_3','Hatch_2','Hatch_1','Garage_Hatch'],replacementShell:true,deferCrewRooms:true}),bg=makeStationOrbitScene(),camera=new T.PerspectiveCamera(60,1,.000045,18000);bg.scene.add(deck,camera);
 const m=makeMission('2026-12-28T15:00:00.000Z');m.pendingAstraStart=m.pendingAstraGroundStart=true;initializeAstraStart(m);
 const w=Object.create(SurfaceWorld.prototype);Object.assign(w,{m,disposed:false,overlay:null,software:true,settings:{camera:'third-person',quality:'low'},stage:{host:{dataset:{}}},root:{hidden:false},camera,keys:new Set(),touch:{forward:0,right:0},_carrierView:{bg,scene:bg.scene,deck},_astraGround:rec,_astraGroundModule:groundModule,_astraGroundRamp:ramp,syncGroundHUD(){},cameraFrame(){this.frameGroundChapter();},updateHUD(){},onNotice(){}});
 globalThis.document={hidden:false};
 assert.equal(w.ensureOwner().owner,'astra-walk');assert(authorizeBridgePilot(m));assert(beginAstraPilot(m));assert(w.activeAstra());const q=m.astraGroundChapter,owner=JSON.stringify(m.vehicleControl),anchor=JSON.stringify(m.spaceTravel);
 w._astraPilotVisual=createAstraPilotVisual(w);assert(w._astraPilotVisual?.groups.some(g=>g.id==='shell'));w._astraPilotVisual.space.scene.add(camera);
 let sourceDecoded=0,atDecode,requests=[],frames=[],timer,tickError;
 T.TextureLoader.prototype.load=function(url,done,progress,error){const t=new T.Texture();requests.push(String(url));textureLoader(url).then(source=>{t.image=source.image;t.colorSpace=source.colorSpace;t.needsUpdate=true;source.dispose();if(String(url).endsWith('Mars-MDIM21-low.webp')){sourceDecoded=performance.now();atDecode=pose(q);}done(t);}).catch(error);return t;};
 try{
  // Normal world demand path, real default cooperative scheduling. Held W is
  // read through actual SurfaceWorld.input and accepted by native simulation.
  w.keys.add('KeyW');assert.equal(w.input().forward,1);assert(groundHorizonDemand(w,rec));w.frameGroundChapter();const pending=rec.horizonPromise;assert(pending);const initial=pose(q);
  timer=setInterval(()=>{try{if(rec.horizon||!rec.horizonPromise)return;const start=performance.now(),before=pose(q);w.stepSimulation(w.input(),DT);ownerInvariant(w,owner,anchor);frames.push({start,postDecode:sourceDecoded>0,before,after:pose(q)});}catch(e){tickError=e;clearInterval(timer);}},1000/60);
  assert(await pending);clearInterval(timer);timer=null;if(tickError)throw tickError;
  const post=frames.filter(f=>f.postDecode);assert(post.length>0,'actual simulated input ran after last source decode and before horizon ready');assert(q.liftM>initial.lift);assert(q.liftM>atDecode.lift);for(const e of post)assert(Math.abs(e.after.lift-e.before.lift-4*DT)<1e-8);ownerInvariant(w,owner,anchor);
  console.log('normal top demand, held W frames during source',frames.length,'postdecode before ready',post.length,'lift at last decode',atDecode.lift,'lift at ready',q.liftM,'owner',w.ensureOwner().owner);
  // Existing world source only: position and heading change through actual
  // held W/Space/D, not a forced fixture coordinate. A fixed simulation step
  // is scheduled as a real host task at each cooperative row yield to isolate
  // actual native controls from external host scheduling variability.
  releaseGroundHorizon(w);assert(!rec.horizon);for(let i=0;i<180;i++)w.stepSimulation(w.input(),DT);assert(q.liftM>=12&&q.pads===0);w.keys.clear();w.keys.add('Space');w.keys.add('KeyD');assert(w.input().jump&&w.input().right===1);
  const start=pose(q),rowTicks=[];const second=current.loadAstraGaleHorizon(rec,{textureLoader,isCurrent:()=>groundHorizonDemand(w,rec),yieldToHost:phase=>new Promise(resolve=>setTimeout(()=>{if(phase==='rows'){const before=pose(q);w.stepSimulation(w.input(),DT);rowTicks.push({before,after:pose(q)});ownerInvariant(w,owner,anchor);}resolve();},0))});
  assert(await second);assert(rowTicks.length>0,'held controls accepted during actual row phase');assert(q.heading<start.heading);assert(Math.hypot(q.offsetXZ[0]-start.x,q.offsetXZ[1]-start.z)>0);// Independently integrate the actual game press onset during the row
  // yields: exact .7 rad/s cap and unchanged 6 m/s forward displacement.
  let rate=0;for(const e of rowTicks){const filtered=1+(rate-1)*Math.exp(-DT/.045),next=filtered,average=1+.045*(rate-next)/DT;assert(Math.abs(e.after.heading-e.before.heading+.7*average*DT)<1e-8);assert(Math.abs(Math.hypot(e.after.x-e.before.x,e.after.z-e.before.z)-6*DT)<1e-8);rate=next;}
  console.log('explicit row phase, actual Space/D motion',rowTicks.length,'from',start,'to',pose(q));current.releaseAstraGaleHorizon(rec);
  // Pause mid-row: actual native step rejects held input while overlay active,
  // demand cancels, owner and game pose unchanged, resume accepts next input.
  const pauseStart=pose(q);let paused=false;
  const pausedLoad=current.loadAstraGaleHorizon(rec,{textureLoader,isCurrent:()=>groundHorizonDemand(w,rec),yieldToHost:phase=>new Promise(resolve=>setTimeout(()=>{if(phase==='rows'&&!paused){w.overlay='pause';paused=true;w.stepSimulation(w.input(),DT);assert.deepEqual(pose(q),pauseStart);ownerInvariant(w,owner,anchor);}resolve();},0))});
  assert.equal(await pausedLoad,null);assert(paused);assert(!rec.horizon&&!rec.horizonPending);assert.deepEqual(pose(q),pauseStart);
  w.overlay=null;w.stepSimulation(w.input(),DT);assert.notDeepEqual(pose(q),pauseStart);ownerInvariant(w,owner,anchor);
  // Actual TPP→FPP action while a source row slice yields. Camera selection
  // is presentation-only; optional horizon cancels, actual pilot input persists.
  let toggled=false;const viewStart=pose(q);
  const switched=current.loadAstraGaleHorizon(rec,{textureLoader,isCurrent:()=>groundHorizonDemand(w,rec),yieldToHost:phase=>new Promise(resolve=>setTimeout(()=>{if(phase==='rows'&&!toggled){assert(toggleAstraView(w));assert.equal(w.settings.camera,'first-person');toggled=true;assert.deepEqual(pose(q),viewStart);w.stepSimulation(w.input(),DT);ownerInvariant(w,owner,anchor);}resolve();},0))});
  assert.equal(await switched,null);assert(toggled);assert(!rec.horizon&&!rec.horizonPending);assert.notDeepEqual(pose(q),viewStart);assert(!groundHorizonDemand(w,rec));assert.equal(requestGroundHorizon(w,rec),null);ownerInvariant(w,owner,anchor);console.log('pause/resume and actual TPP→FPP row cancellation preserve owner and controls',pose(q));
 }finally{if(timer)clearInterval(timer);T.TextureLoader.prototype.load=nativeTexture;globalThis.fetch=originalFetch;if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;w.disposed=true;releaseGroundHorizon(w);current.releaseAstraGaleHorizon(rec);groundModule.releaseAstraGaleGround(rec);releaseAstraPilotVisual(w._astraPilotVisual);disposeAstraCarrierDeck(deck);}
});
test('high-tier actual source edge geometry and optical bytes match v228, native source only',async()=>{
 const prior=globalThis.fetch;globalThis.fetch=fetchLocal;const rec=await groundModule.loadAstraGaleGround({software:false,quality:'high',fetchImpl:fetchLocal,textureLoader});
 try{
  const context=rec.root.children[1],read=h=>({pixels:hash(h.texture.image.data),indices:hash(h.mesh.geometry.index.array),attrs:Object.fromEntries(Object.entries(h.mesh.geometry.attributes).map(([k,a])=>[k,hash(a.array)])),N:h.mesh.userData.innerVertices});
  const a=await old.loadAstraGaleHorizon(rec,{textureLoader});assert(a);const expected=read(a);old.releaseAstraGaleHorizon(rec);
  const b=await current.loadAstraGaleHorizon(rec,{textureLoader});assert(b);assert.deepEqual(read(b),expected);assert.equal(expected.N,504);assert.equal(b.mesh.geometry.index.count/3,8064);
  const p=b.mesh.geometry.attributes.position.array,n=b.mesh.geometry.attributes.normal.array,sourceP=context.geometry.attributes.position.array,sourceN=context.geometry.attributes.normal.array;for(let i=0;i<expected.N*3;i++){assert.equal(p[i],sourceP[sourceP.length-expected.N*3+i]);assert.equal(n[i],sourceN[sourceN.length-expected.N*3+i]);}assert(Number.isNaN(rec.field.heightAt(2000,0)));
  console.log('high-tier native source parity',expected.N,'edge vertices',b.mesh.geometry.index.count/3,'triangles, RGBA',expected.pixels);
 }finally{current.releaseAstraGaleHorizon(rec);groundModule.releaseAstraGaleGround(rec);globalThis.fetch=prior;}
});
