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
const DT=1/60,close=(a,b,eps=1e-7)=>assert(Math.abs(a-b)<eps,a+' vs '+b),textureLoader=async url=>{const r=await fetchLocal(url);assert(r.ok);const t=new T.Texture(await createImageBitmap(await r.blob()));t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;};
test('actual native local crew/pilot clock uses the same accepted 30× ticks, pauses freeze, source daylight evolves without any time jump',async()=>{
 const nativeTexture=T.TextureLoader.prototype.load,originalFetch=globalThis.fetch,originalDocument=globalThis.document,originalRAF=globalThis.requestAnimationFrame;globalThis.fetch=fetchLocal;
 const rec=await groundModule.loadAstraGaleGround({software:true,quality:'low',fetchImpl:fetchLocal,textureLoader}),ramp=makeAstraLandingRampSpec(rec.field,rec.park),deck=await loadAstraOriginalCarrier({software:true,sections:['shell','garage','dock','crew','transit','control','Hatch_3','Hatch_2','Hatch_1','Garage_Hatch'],replacementShell:true,deferCrewRooms:true}),bg=makeStationOrbitScene(),camera=new T.PerspectiveCamera(60,480/330,.045,700);bg.scene.add(deck,camera);camera.position.set(85,32,85);camera.lookAt(0,10,0);camera.updateMatrixWorld(true);
 const m=makeMission('2026-12-28T15:00:00.000Z');m.pendingAstraStart=m.pendingAstraGroundStart=true;initializeAstraStart(m);
 let drawCalls=0,pausedAudio=0;const w=Object.create(SurfaceWorld.prototype);Object.assign(w,{m,disposed:false,overlay:null,software:true,settings:{camera:'first-person',quality:'low'},stage:{host:{dataset:{}},draw(_s,_c,t){this.lastDrawAt=t;drawCalls++;}},root:{hidden:false},camera,keys:new Set(),touch:{forward:0,right:0},_carrierReady:true,_carrierView:{bg,scene:bg.scene,deck},_astraGround:rec,_astraGroundModule:groundModule,_astraGroundRamp:ramp,scene:new T.Scene(),ship:{userData:{}},trackLayer:{userData:{}},player:new T.Group(),audio:{enabled:false,events:0,cabinSound:false,update(_dt,opts){if(opts?.paused)pausedAudio++;},setForegroundSurvey(){}},acc:0,last:0,lastHUD:0,syncGroundHUD(){},cameraFrame(){this.frameGroundChapter();},updateHUD(){},onNotice(){}});
 globalThis.document={hidden:false,getElementById:()=>null};globalThis.requestAnimationFrame=()=>1;
 T.TextureLoader.prototype.load=function(url,done,progress,error){const t=new T.Texture();textureLoader(url).then(source=>{t.image=source.image;t.colorSpace=source.colorSpace;t.needsUpdate=true;source.dispose();done(t);}).catch(error);return t;};
 try{
  assert.equal(w.ensureOwner().owner,'astra-walk');w.frameGroundChapter();assert.equal(m.elapsedSimulationSeconds,0);close(rec.presentation.clock.hour,10.5);assert.equal(rec.presentation.clock.day,1);assert.equal(rec.presentation.live,false);const initialWeather=structuredClone(rec.presentation.weather),initialSky=renderMarsSkyPixels(camera,bg.scene.userData.sky,64,44);
  // Native ordinary stationary crew accepted ticks, source view in metres.
  for(let i=0;i<600;i++)w.stepSimulation(w.input(),DT);close(m.elapsedSimulationSeconds,300);w.frameGroundChapter();assert.equal(rec.root.parent,bg.scene);close(rec.presentation.clock.hour,10.5+300*24/SOLAR_DAY_SECONDS.mars);
  const crewClock=m.elapsedSimulationSeconds;assert(authorizeBridgePilot(m));assert(beginAstraPilot(m));assert(w.activeAstra());w._astraPilotVisual=createAstraPilotVisual(w);assert(w._astraPilotVisual);w._astraPilotVisual.space.scene.add(camera);camera.near=.000045;camera.far=18000;camera.position.multiplyScalar(.001);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  const owner=JSON.stringify(m.vehicleControl),anchor=JSON.stringify(m.spaceTravel);
  w.keys.add('KeyW');for(let i=0;i<60;i++)w.stepSimulation(w.input(),DT);close(m.elapsedSimulationSeconds,crewClock+30);close(m.astraGroundChapter.liftM,4);
  w.keys.clear();const lift=m.astraGroundChapter.liftM,start=m.elapsedSimulationSeconds;for(let i=0;i<600;i++)w.stepSimulation(w.input(),DT);close(m.elapsedSimulationSeconds,start+300);close(m.astraGroundChapter.liftM,lift);assert.equal(JSON.stringify(m.vehicleControl),owner);assert.equal(JSON.stringify(m.spaceTravel),anchor);
  w.frameGroundChapter();assert.equal(rec.root.parent,w._astraPilotVisual.space.scene);close(rec.presentation.clock.hour,10.5+m.elapsedSimulationSeconds*24/SOLAR_DAY_SECONDS.mars);assert.equal(rec.presentation.clock.day,1);assert.equal(rec.presentation.live,false);
  const actualStep=SurfaceWorld.prototype.stepSimulation,ticks=[];w.stepSimulation=function(input,dt){ticks.push(dt);return actualStep.call(this,input,dt);};
  // Actual inherited frame loop: steady and slower frame path. Track
  // exactly the accepted native tick dt values, do not infer clock from RAF.
  w.last=1000;w.acc=0;let time0=m.elapsedSimulationSeconds;for(let i=1;i<=60;i++)w.frame(1000+i*1000/60);const sum=ticks.reduce((a,b)=>a+b,0);close(m.elapsedSimulationSeconds-time0,sum*LOCAL_SPACE.clockRate);assert(sum>=.97&&sum<=1.01);assert(drawCalls===60);console.log('ordinary actual native RAF60 ticks',ticks.length,'accepted dt',sum,'clock delta',m.elapsedSimulationSeconds-time0);
  ticks.length=0;time0=m.elapsedSimulationSeconds;w.frame(2333);const slow=ticks.reduce((a,b)=>a+b,0);close(m.elapsedSimulationSeconds-time0,slow*LOCAL_SPACE.clockRate);assert(slow>.30&&slow<.35);console.log('actual native slower frame accepted dt',slow,'clock delta',m.elapsedSimulationSeconds-time0);
  const frozen=m.elapsedSimulationSeconds,frozenSun=rec.presentation.clock.direction.toArray(),drawBefore=drawCalls;for(const overlay of ['pause','map']){w.overlay=overlay;ticks.length=0;w.frame(w.last+5000);assert.equal(ticks.length,0);assert.equal(m.elapsedSimulationSeconds,frozen);assert.deepEqual(rec.presentation.clock.direction.toArray(),frozenSun);}w.overlay=null;document.hidden=true;ticks.length=0;w.frame(w.last+5000);assert.equal(ticks.length,0);assert.equal(m.elapsedSimulationSeconds,frozen);assert.equal(drawCalls,drawBefore);assert(pausedAudio>=3);await new Promise(r=>setTimeout(r,15));assert.equal(m.elapsedSimulationSeconds,frozen,'absence of RAF cannot advance game clock');
  document.hidden=false;w.last=0;w.acc=0;ticks.length=0;w.frame(20000);assert.equal(ticks.length,0);assert.equal(m.elapsedSimulationSeconds,frozen);w.frame(20034);assert(ticks.length>0);close(m.elapsedSimulationSeconds-frozen,ticks.reduce((a,b)=>a+b,0)*30);delete w.stepSimulation;
  // Ordinary stationary accepted controller ticks progress to 22:00 local
  // (no mission clock assignment or accelerated wall-time fixture).
  const nightTarget=SOLAR_DAY_SECONDS.mars*(22-10.5)/24,dayClock=rec.presentation.clock.hour;for(let i=0;i<18000&&m.elapsedSimulationSeconds<nightTarget;i++)w.stepSimulation(w.input(),.1);assert(m.elapsedSimulationSeconds>=nightTarget&&m.elapsedSimulationSeconds<nightTarget+3.0001);w.settings.camera='third-person';w.frameGroundChapter();if(rec.horizonPromise)await rec.horizonPromise;w.frameGroundChapter();
  const sample=rec.presentation,pilotView=w._astraPilotVisual.space,expectedSun=marsLocalSolar(m.elapsedSimulationSeconds,sample.geo.latitudeDeg,sample.geo.longitudeDeg),expectedWeather=conditionsAt(m.elapsedSimulationSeconds,[rec.park.x,rec.park.y+m.astraGroundChapter.liftM,rec.park.z],sample.altitudeM,sample.geo);
  close(sample.clock.hour,expectedSun.hour);assert(sample.clock.hour>=22&&sample.clock.hour<22.002);assert.equal(sample.clock.day,0);close(sample.weather.temperatureK,expectedWeather.temperatureK);close(sample.weather.pressurePa,expectedWeather.pressurePa);assert(sample.weather.temperatureK<initialWeather.temperatureK);assert.equal(pilotView.sun.intensity,0);close(pilotView.ambient.intensity,.13);assert(sample.clock.direction.y<0);assert.equal(sample.live,false);
  const sky=renderMarsSkyPixels(camera,pilotView.scene.userData.sky,64,44),rgbSum=a=>a.reduce((v,x,i)=>i%4===3?v:v+x,0);assert(rgbSum(sky)<rgbSum(initialSky)*.5);
  console.log('actual elapsed local night after accepted stationary pilot ticks',sample.clock.hour,'Sun elevation',sample.clock.altitudeRad*180/Math.PI,'temp',sample.weather.temperatureK,'pressure',sample.weather.pressurePa,'daytime prior',dayClock);
  // Same clock crosses scientific mean solar day through actual accepted
  // ticks. No new saved schema or external time mutation.
  for(let i=0;i<18000&&m.elapsedSimulationSeconds<SOLAR_DAY_SECONDS.mars+2;i++)w.stepSimulation(w.input(),.1);assert(m.elapsedSimulationSeconds>=SOLAR_DAY_SECONDS.mars);assert.equal(m.solIndex,2);assert.equal(JSON.stringify(m.vehicleControl),owner);assert.equal(JSON.stringify(m.spaceTravel),anchor);
  // Native ordinary pilot descent, complete pads at original marked pad,
  // then crew scene handoff must not jump or double-advance reference time.
  w.keys.add('KeyS');for(let i=0;i<600&&!groundLanded(m);i++)w.stepSimulation(w.input(),DT);w.keys.clear();assert(groundLanded(m));time0=m.elapsedSimulationSeconds;assert(stopAstraPilot(m));m.vehicleControl.bridgeAuthorized=false;assert.equal(syncVehicleOwner(m).owner,'astra-walk');bg.scene.add(camera);camera.near=.045;camera.far=700;camera.position.set(85,32,85);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);w.frameGroundChapter();assert.equal(m.elapsedSimulationSeconds,time0);assert.equal(rec.root.parent,bg.scene);close(rec.presentation.clock.hour,marsLocalSolar(time0,rec.presentation.geo.latitudeDeg,rec.presentation.geo.longitudeDeg).hour);
  for(let i=0;i<60;i++)w.stepSimulation(w.input(),DT);close(m.elapsedSimulationSeconds,time0+30);assert.equal(m.solIndex,2);const revived=normalizeMission(m);assert(revived);close(revived.elapsedSimulationSeconds,m.elapsedSimulationSeconds);assert.equal(revived.solIndex,2);
 }finally{w.disposed=true;releaseGroundHorizon(w);groundModule.releaseAstraGaleGround(rec);if(w._astraPilotVisual)releaseAstraPilotVisual(w._astraPilotVisual);disposeAstraCarrierDeck(deck);T.TextureLoader.prototype.load=nativeTexture;globalThis.fetch=originalFetch;if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;if(originalRAF===undefined)delete globalThis.requestAnimationFrame;else globalThis.requestAnimationFrame=originalRAF;}
});
