import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as T from '../vendor/three/three.module.min.js';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {beginAstraPilot,restoreAstraFlight,astraApproach,stepAstraPilot} from '../src/astra-pilot-state-v127.mjs';
import {authorizeBridgePilot,syncVehicleOwner} from '../src/vehicle-control-owner-v127.mjs';
import {SurfaceWorld as PilotWorld} from '../src/surface-world-astra-pilot-v127.mjs';
import {SurfaceWorld as World} from '../src/surface-world-mobile-controls-v149.mjs';
import {BODIES,positionKm} from '../src/cosmos-data-v160.mjs';
import {startFlight,engage,release,step,validFlight} from '../src/navigation-flight-v160.mjs';
import {advanceCourse} from '../src/astra-terminal-v160.mjs';
import {stationFlight,stationStepSnapshot,finishStationStep,frameStationWorld,releaseStationWorld} from '../src/station-world-v168.mjs';

const body=id=>BODIES.find(b=>b.id===id);
const distance=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]));
const near=(actual,expected,tolerance=1e-6)=>assert.ok(Math.abs(actual-expected)<=tolerance,`${actual} differs from ${expected}`);
const fresh=()=>initializeAstraStart({...makeMission(),pendingAstraStart:true});
function pilotMission(){
 const m=fresh();stationFlight(m);
 assert.equal(authorizeBridgePilot(m),true);
 assert.equal(beginAstraPilot(m),true);
 return m;
}
const pilotWorld=m=>({m,disposed:false,root:{hidden:false},overlay:null,_carrierView:{deck:{}},activeAstra:()=>true,onNotice(){}});
function override(object,key,value){
 const descriptor=Object.getOwnPropertyDescriptor(object,key);
 Object.defineProperty(object,key,{configurable:true,writable:true,value});
 return ()=>descriptor?Object.defineProperty(object,key,descriptor):delete object[key];
}

test('restoring a global Astra pose preserves the dock and bridge authorization outside the old local bounds',()=>{
 const m=pilotMission();
 m.astraFlight.active=false;
 m.astraFlight.positionM=[100000,220300,-100000];
 m.manualSpace.positionM=astraApproach(m);
 const expected=m.astraFlight.positionM.slice(),visit=m.carrierVisit;
 assert.equal(syncVehicleOwner(m).docked,true);

 restoreAstraFlight(m);
 assert.deepEqual(m.astraFlight.positionM,expected);
 near(distance(m.manualSpace.positionM,astraApproach(m)),0);
 assert.equal(syncVehicleOwner(m).docked,true);
 assert.equal(m.carrierVisit,visit);
 assert.equal(beginAstraPilot(m),true);
 assert.equal(syncVehicleOwner(m).bridgeAuthorized,true);
 assert.equal(m.carrierVisit,visit);
});

test('residual local inertia cannot cancel station keeping, while explicit pilot thrust releases it',()=>{
 const m=pilotMission(),w=pilotWorld(m),f=m.astraNavigation;
 const held=f.position.slice(),target=f.lock;
 m.astraFlight.velocityGameMps=[200,0,0];
 const before=stationStepSnapshot(w,{});
 m.astraFlight.positionM[0]+=3.17;
 finishStationStep(w,before,1/60,{});
 assert.equal(f.lock,target);
 assert.deepEqual(f.position,held);
 assert.deepEqual(m.astraFlight.velocityGameMps,[0,0,0]);

 const input={jump:true},manualBefore=stationStepSnapshot(w,input);
 m.astraFlight.positionM[0]+=1;
 finishStationStep(w,manualBefore,1/60,input);
 assert.equal(f.lock,null);
 near(distance(f.position,held),.001);
});

test('course ownership clears native pilot momentum and cruise for both route and arrival hold',()=>{
 const m=pilotMission(),w=pilotWorld(m),f=m.astraNavigation;
 assert.equal(engage(f,body('earth'),positionKm('earth')),true);
 for(const phase of ['route','hold']){
  if(phase==='hold')Object.assign(f,{route:null,lock:f.target,offset:[0,0,body(f.target).radiusKm*3.8]});
  m.astraFlight.velocityGameMps=[800,140,-800];
  m.astraFlight.cruiseHold=true;
  advanceCourse(w,{},1/60);
  assert.deepEqual(m.astraFlight.velocityGameMps,[0,0,0],phase);
  assert.equal(m.astraFlight.cruiseHold,false,phase);
  assert.ok(f.route||f.lock,phase);
 }
});

test('surface survey suspends bridge pilot eligibility and commands, then restores eligibility on return',()=>{
 const m=pilotMission(),w={m,ensureOwner:()=>syncVehicleOwner(m),planetSurface:null};
 assert.equal(World.prototype.activeAstra.call(w),true);
 w.planetSurface={active:true};
 assert.equal(World.prototype.activeAstra.call(w),false);
 assert.equal(World.prototype.activateBridge.call(w),false);
 assert.equal(World.prototype.precisionCommand.call(w),false);
 assert.equal(m.astraFlight.active,true);
 assert.equal(m.astraFlight.precision,false);
 w.planetSurface.active=false;
 assert.equal(World.prototype.activeAstra.call(w),true);
});

test('one second of pilot frame catchup crosses the final simulation bridge exactly once per tick',()=>{
 const restoreDocument=override(globalThis,'document',{hidden:false});
 const m=pilotMission(),w=pilotWorld(m),input={},ticks=[];
 release(m.astraNavigation);
 m.astraFlight.velocityGameMps=[200,0,0];
 m.astraFlight.cruiseHold=true;
 const start=m.astraFlight.positionM.slice(),clock=m.elapsedSimulationSeconds;
 w.last=1000;w.input=()=>input;
 let normalFrames=0;
 // Replace the rendering tail with its normal 0.25 s simulation budget.
 // Keep the real catchup loop, final world bridge and native flight physics.
 const nativeBase=Object.getPrototypeOf(World.prototype);
 const pilotBase=Object.getPrototypeOf(PilotWorld.prototype);
 const restoreNative=override(nativeBase,'stepSimulation',function(i,dt){return stepAstraPilot(this.m,i,dt);});
 const restoreFrame=override(pilotBase,'frame',function(){normalFrames++;for(let i=0;i<15;i++)this.stepSimulation(this.input(),1/60);});
 w.stepSimulation=function(i,dt){assert.equal(i,input);ticks.push(dt);return World.prototype.stepSimulation.call(this,i,dt);};
 try{
  PilotWorld.prototype.frame.call(w,2000);
  assert.equal(normalFrames,1);
  assert.equal(ticks.length,60);
  near(ticks.reduce((a,b)=>a+b,0),1);
  const nativeMeters=distance(m.astraFlight.positionM,start);
  near(nativeMeters,200);
  near(m.astraNavigation.coveredKm,nativeMeters/1000,1e-5);
  near(m.elapsedSimulationSeconds-clock,30);
 }finally{restoreFrame();restoreNative();restoreDocument();}
});

test('chosen arrival altitude becomes the actual held radius, and invalid requests preserve the course',()=>{
 const epoch=Date.UTC(2026,11,27,12),get=id=>positionKm(id,epoch),earth=body('earth');
 for(const altitude of [1.5,85,10000]){
  const f=startFlight(earth,get('earth'));
  assert.equal(engage(f,earth,get('earth'),{speed:300,warp:10,arrivalAltitudeKm:altitude}),true);
  for(let i=0;i<1200&&f.route;i++)step(f,1/60,get,new Set());
  assert.equal(f.lock,'earth');
  assert.equal(f.route,null);
  assert.equal(validFlight(f,body),true);
  near(distance(f.position,get('earth'))-earth.radiusKm,altitude,1e-5);
  const snapshot=structuredClone(f);
  for(const invalid of [0,-1,1.49,NaN,Infinity]){
   assert.equal(engage(f,earth,get('earth'),{arrivalAltitudeKm:invalid}),false);
   assert.deepEqual(f,snapshot);
  }
 }
});

test('physical outside view follows the same navigation pose and altitude without moving the walk camera',async()=>{
 const epoch=Date.UTC(2026,11,27,12),get=id=>positionKm(id,epoch);
 const restoreNow=override(Date,'now',()=>epoch);
 const restoreFetch=override(globalThis,'fetch',async url=>{
  const path=new URL(url);
  assert.equal(path.protocol,'file:','scene fixture must use the local star catalogue');
  return new Response(await fs.readFile(path),{status:200});
 });
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(69,16/9,.045,700),deck=new T.Group();
 const oldWorld=new T.Mesh(new T.SphereGeometry(1,8,4),new T.MeshBasicMaterial());
 camera.position.set(12,1.6,0);scene.add(camera,deck,oldWorld);camera.updateMatrixWorld(true);
 const cameraPose=camera.matrixWorld.elements.slice(),m=fresh();
 m.astraNavigation=startFlight(body('mars'),get('mars'));
 const w={m,scene,camera,disposed:false,settings:{quality:'low'},software:true,
  _carrierView:{scene,deck,bg:{world:oldWorld}},activeScene:()=>scene,activeAstra:()=>false,stage:{host:{dataset:{}}}};
 try{
  frameStationWorld(w);
  await scene.userData.catalogueSky?.pending;
  assert.deepEqual(scene.userData.spaceObserverKm,m.astraNavigation.position);
  assert.deepEqual(m.astraWorldPose.positionKm,m.astraNavigation.position);
  assert.equal(oldWorld.visible,false);
  const first=scene.userData.spaceObserverKm.slice();

  assert.equal(engage(m.astraNavigation,body('earth'),get('earth'),{warp:100,arrivalAltitudeKm:1000}),true);
  for(let i=0;i<600&&m.astraNavigation.route;i++)step(m.astraNavigation,1/60,get,new Set());
  assert.equal(m.astraNavigation.lock,'earth');
  frameStationWorld(w);
  const earth=w._stationSkyViews.get(scene).samples.find(s=>s.id==='earth');
  assert.notDeepEqual(scene.userData.spaceObserverKm,first);
  assert.deepEqual(scene.userData.spaceObserverKm,m.astraNavigation.position);
  assert.deepEqual(m.astraWorldPose.positionKm,m.astraNavigation.position);
  assert.equal(w.stage.host.dataset.stationTarget,'earth');
  near(earth.altitudeKm,1000,1e-5);
  near(earth.angularRadiusRad,Math.asin(body('earth').radiusKm/(body('earth').radiusKm+1000)),1e-9);
  assert.deepEqual(camera.matrixWorld.elements,cameraPose);
 }finally{
  releaseStationWorld(w);restoreFetch();restoreNow();
  oldWorld.geometry.dispose();oldWorld.material.dispose();
 }
 assert.equal(oldWorld.visible,true);
});
