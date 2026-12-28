import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {fetchLocal} from './node-gltf-shim.mjs';
import {SurfaceWorld,releaseGroundHorizon} from '../src/surface-world-mobile-controls-v149.mjs';
import {makeMission,normalizeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {authorizeBridgePilot,syncVehicleOwner} from '../src/vehicle-control-owner-v127.mjs';
import {beginAstraPilot,stopAstraPilot} from '../src/astra-pilot-state-v127.mjs';
import * as groundModule from '../src/astra-gale-ground-v226.mjs';
import {makeAstraLandingRampSpec} from '../src/astra-landing-ramp-v226.mjs';
import {makeStationOrbitScene} from '../src/station-orbit-scene-v191.mjs';
import {loadAstraOriginalCarrier,disposeAstraCarrierDeck} from '../src/astra-original-carrier-v116.mjs';
import {createAstraPilotVisual,releaseAstraPilotVisual} from '../src/astra-pilot-art-v127.mjs';
import {marsLocalSolar,SOLAR_DAY_SECONDS} from '../src/planet-solar-time-v147.mjs';
import {LOCAL_SPACE} from '../src/local-space-state-v105.mjs';
import {conditionsAt} from '../src/atmosphere-survival-mars-v119.mjs';
import {groundLanded} from '../src/astra-ground-chapter-v226.mjs';
import {renderMarsSkyPixels} from '../src/mars-sky-raster-v135.mjs';
import {bindDecks} from '../src/decks-v160.mjs';
const DT=1/60,close=(a,b,eps=1e-7)=>assert(Math.abs(a-b)<eps,a+' vs '+b),textureLoader=async url=>{const r=await fetchLocal(url);assert(r.ok);const t=new T.Texture(await createImageBitmap(await r.blob()));t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;};
test('native separate Gale crew deck readout advances external model without outdoor terrain, horizon or sky framing',async()=>{
 const nativeTexture=T.TextureLoader.prototype.load,originalFetch=globalThis.fetch,originalDocument=globalThis.document,originalRAF=globalThis.requestAnimationFrame;globalThis.fetch=fetchLocal;
 const rec=await groundModule.loadAstraGaleGround({software:true,quality:'low',fetchImpl:fetchLocal,textureLoader}),ramp=makeAstraLandingRampSpec(rec.field,rec.park),deck=await loadAstraOriginalCarrier({software:true,sections:['shell','garage','dock','crew','transit','control','Hatch_3','Hatch_2','Hatch_1','Garage_Hatch'],replacementShell:true,deferCrewRooms:true}),bg=makeStationOrbitScene(),camera=new T.PerspectiveCamera(60,480/330,.045,700);bg.scene.add(deck,camera);camera.position.set(85,32,85);camera.lookAt(0,10,0);camera.updateMatrixWorld(true);
 const m=makeMission('2026-12-28T15:00:00.000Z');m.pendingAstraStart=m.pendingAstraGroundStart=true;initializeAstraStart(m);
 let drawCalls=0,pausedAudio=0;const w=Object.create(SurfaceWorld.prototype);Object.assign(w,{m,disposed:false,overlay:null,software:true,settings:{camera:'first-person',quality:'low'},stage:{host:{dataset:{}},draw(_s,_c,t){this.lastDrawAt=t;drawCalls++;}},root:{hidden:false,dataset:{}},camera,keys:new Set(),touch:{forward:0,right:0},_carrierReady:true,_carrierView:{bg,scene:bg.scene,deck},_astraGround:rec,_astraGroundModule:groundModule,_astraGroundRamp:ramp,scene:new T.Scene(),ship:{userData:{}},trackLayer:{userData:{}},player:new T.Group(),audio:{enabled:false,events:0,cabinSound:false,update(_dt,opts){if(opts?.paused)pausedAudio++;},setForegroundSurvey(){}},acc:0,last:0,lastHUD:0,cameraFrame(){this.frameGroundChapter();this.syncGroundHUD();},updateHUD(){this.syncGroundHUD();},onNotice(){}});
 globalThis.document={hidden:false,getElementById:()=>null};globalThis.requestAnimationFrame=()=>1;
 T.TextureLoader.prototype.load=function(url,done,progress,error){const t=new T.Texture();textureLoader(url).then(source=>{t.image=source.image;t.colorSpace=source.colorSpace;t.needsUpdate=true;source.dispose();done(t);}).catch(error);return t;};
 const node=()=>({textContent:'',hidden:false,attrs:{},getAttribute(k){return this.attrs[k]},setAttribute(k,v){this.attrs[k]=v}});
 const weather=node(),map=node(),radar=node(),title=node(),subtitle=node(),host=node();
 document.getElementById=id=>({'weather-reading':weather,'world-map':map,'radar-caption':radar,'map-title':title,'map-subtitle':subtitle,'world-host':host}[id]||null);
 const mapLabel=(label,caption)=>{assert.equal(map.attrs['aria-label'],label);assert.equal(radar.textContent,caption);};
 document.createElement=()=>({getContext:()=>({fillText(){},fillRect(){}})});
 w.handlers=new AbortController();
 try{
  assert.equal(w.ensureOwner().owner,'astra-walk');w.frameGroundChapter();
  assert.match(weather.textContent,/^GALE 10:30 · 236 K · 911 Pa$/);mapLabel('Expand native Astra deck map','DECK MAP');
  let renders=0,reads=0,fetches=0;w._astraGroundModule={...groundModule,
   frameAstraGaleGround(...args){renders++;return groundModule.frameAstraGaleGround(...args)},
   sampleAstraGaleEnvironment(...args){reads++;return groundModule.sampleAstraGaleEnvironment(...args)}};
  globalThis.fetch=(...args)=>{fetches++;return fetchLocal(...args)};
  rec.skyFetch=globalThis.fetch;
  const sourcePresentation=rec.presentation,rootParent=rec.root.parent,rootTransform=rec.root.matrixWorld.elements.slice(),initialSun=bg.sun.position.toArray(),initialSky=bg.scene.userData.sky;
  bindDecks(w);assert(w.enterCrewDeck({x:3.2,z:-.86,yaw:0,pitch:0}));assert(w.crewDeck.active);
  w.crewDeck.hud();assert.equal(title.textContent,'Astra / Bridge passage');assert.equal(subtitle.textContent,'CREW DECK PLAN / METRES');w.syncGroundHUD();mapLabel('Expand current Astra crew deck plan','CREW DECK PLAN');assert.equal(title.textContent,'Astra / Bridge passage');assert.equal(subtitle.textContent,'CREW DECK PLAN / METRES');
 assert.match(weather.textContent,/^GALE OUTSIDE MODEL 10:30/);assert.match(weather.attrs.title,/not cabin measurements or live observed weather/);
  assert.notEqual(w.crewDeck.scene,rootParent);assert.notEqual(rec.root.parent,w.crewDeck.scene);
  const owner=JSON.stringify(m.vehicleControl),anchor=JSON.stringify(m.spaceTravel);
  for(let i=0;i<600;i++)w.stepSimulation(w.input(),DT);
  close(m.elapsedSimulationSeconds,300);w.cameraFrame();
  const expected=groundModule.sampleAstraGaleEnvironment(rec,{elapsedSeconds:300});
  close(expected.clock.hour,10.581103691645836);assert.match(weather.textContent,/^GALE OUTSIDE MODEL 10:34/);
  assert(weather.textContent.endsWith(Math.round(expected.weather.temperatureK)+' K · '+Math.round(expected.weather.pressurePa)+' Pa'));
  assert.equal(renders,0);assert(reads>0);assert.equal(fetches,0);assert.equal(rec.presentation,sourcePresentation);assert.equal(rec.root.parent,rootParent);
  assert.deepEqual(rec.root.matrixWorld.elements,rootTransform);assert.deepEqual(bg.sun.position.toArray(),initialSun);assert.equal(bg.scene.userData.sky,initialSky);assert.equal(rec.horizonPromise,undefined);assert.equal(rec.nightSky,null);
  assert.equal(JSON.stringify(m.vehicleControl),owner);assert.equal(JSON.stringify(m.spaceTravel),anchor);
  const before=weather.textContent;const frozen=m.elapsedSimulationSeconds;w.last=1000;w.acc=0;
  for(const overlay of ['pause','map']){w.overlay=overlay;w.frame(w.last+5000);assert.equal(m.elapsedSimulationSeconds,frozen);w.syncGroundHUD();assert.equal(weather.textContent,before);}
  w.overlay=null;document.hidden=true;w.frame(w.last+5000);assert.equal(m.elapsedSimulationSeconds,frozen);w.syncGroundHUD();assert.equal(weather.textContent,before);document.hidden=false;
  assert.equal(renders,0);assert.equal(fetches,0);assert.equal(rec.presentation,sourcePresentation);mapLabel('Expand current Astra crew deck plan','CREW DECK PLAN');
  console.log('Crew exterior modeled HUD:',before,'after actual accepted elapsed:',m.elapsedSimulationSeconds,'outdoor frames:',renders,'source requests:',fetches);
  w.crewDeck.close();assert(!w.crewDeck.active);w.frameGroundChapter();assert.equal(renders,1);assert.equal(rec.root.parent,rootParent);
  assert.match(weather.textContent,/^GALE 10:34/);mapLabel('Expand native Astra deck map','DECK MAP');close(rec.presentation.clock.hour,expected.clock.hour);assert.equal(rec.presentation.live,false);
  const orbital=makeMission('2026-12-28T15:00:00.000Z');orbital.pendingAstraStart=true;initializeAstraStart(orbital);const savedM=w.m;w.m=orbital;weather.textContent='Exterior vacuum approximation';const priorReads=reads;
  w.syncGroundHUD();assert.equal(w.root.dataset.groundInspection,undefined);assert.equal(weather.textContent,'Exterior vacuum approximation');assert.equal(reads,priorReads);w.m=savedM;
  w.handlers.abort();
 }finally{w.handlers?.abort();w.disposed=true;releaseGroundHorizon(w);groundModule.releaseAstraGaleGround(rec);if(w._astraPilotVisual)releaseAstraPilotVisual(w._astraPilotVisual);disposeAstraCarrierDeck(deck);T.TextureLoader.prototype.load=nativeTexture;globalThis.fetch=originalFetch;if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;if(originalRAF===undefined)delete globalThis.requestAnimationFrame;else globalThis.requestAnimationFrame=originalRAF;}
});
