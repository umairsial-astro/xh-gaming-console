import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {beginAstraPilot,stopAstraPilot,stepAstraPilot,astraApproach,astraPosition,selectAstraManualPace} from '../src/astra-pilot-state-v127.mjs';
import {stationFlight,stationStepSnapshot,finishStationStep,frameStationWorld,releaseStationWorld} from '../src/station-world-v168.mjs';
import {advanceCourse,tickStationCourse} from '../src/astra-terminal-v160.mjs';
import {authorizeBridgePilot,syncVehicleOwner,authorizeVehicleDock} from '../src/vehicle-control-owner-v127.mjs';
import {carrierAction,carrierTarget,isCarrierVisit,surveyorDispatchScope,stepCarrierVisit,beginCarrierDock} from '../src/carrier-state-v124-dock.mjs';
import {placeAfterUndock,canManualDock} from '../src/manual-space-state-v127.mjs';
import {gameBodyCenter} from '../src/game-celestial-reference-v177.mjs';
import {BODIES} from '../src/cosmos-data-v160.mjs';
import {engage} from '../src/navigation-flight-v160.mjs';
const epoch='2026-12-28T12:00:00Z',json=JSON.stringify,mag=(p,q)=>Math.hypot(...p.map((v,i)=>v-q[i]));

function mission(){
 const m=makeMission(epoch);m.pendingAstraStart=true;initializeAstraStart(m);
 assert(authorizeBridgePilot(m));assert(beginAstraPilot(m));
 const w={m,activeAstra:()=>m.astraFlight.active,overlay:null,input:()=>({}),root:{hidden:false},onNotice(){}};
 return {m,w,f:stationFlight(m)};
}
function pilotStep(w,input){
 advanceCourse(w,input,1/60);const before=stationStepSnapshot(w);
 stepAstraPilot(w.m,input,1/60);finishStationStep(w,before,1/60,input);
}
test('detached local Mars chapter keeps exact native station pose and returns without banking hidden course clock',()=>{
 const {m,w,f}=mission();
 assert(selectAstraManualPace(m,'travel1000'));f.yaw=Math.PI;
 for(let i=0;i<70;i++)pilotStep(w,{jump:true});
 for(let i=0;i<300&&Math.hypot(...m.astraFlight.velocityGameMps)>11;i++)pilotStep(w,{});
 assert(Math.hypot(...f.velocity)>1&&Math.hypot(...m.astraFlight.velocityGameMps)<12);
 assert(stopAstraPilot(m));m.vehicleControl.bridgeAuthorized=false;syncVehicleOwner(m);
 // Valid native saved crew-cabin pose at the physical pilot departure control.
 // All dispatch, clocks, approach and docking below use genuine game actions.
 Object.assign(m.carrierVisit,{mode:'ship-cabin',seated:false,cabinX:0,cabinZ:-2.85});
 assert.equal(syncVehicleOwner(m).owner,'surveyor-cabin');
 assert.equal(carrierTarget(m),'undock');assert(!surveyorDispatchScope(m).blocked);assert.match(surveyorDispatchScope(m).reason,/not continuous/);
 const request=carrierAction(m);assert(request.ok);assert.match(request.message,/not continuous/);
 let n=0,t=0;while(m.carrierVisit&&n++<1500){tickStationCourse(w,t+=50);const e=stepCarrierVisit(m,{},.05);if(e==='astra-undocked')placeAfterUndock(m);}
 assert(!isCarrierVisit(m));assert.equal(syncVehicleOwner(m).owner,'surveyor');
 const observer=f.position.slice(),saved=json(f),local=astraPosition(m),anchor=json(m.spaceTravel.anchor),owner=json(m.vehicleControl),bytes=json(m.manualSpace);
 for(let i=0;i<200;i++)tickStationCourse(w,t+=50);
 assert.equal(json(f),saved,'native hidden observer and its accepted distance must remain fixed in separate local chapter');assert.equal(w._astraCourseClock,null);
 assert.deepEqual(astraPosition(m),local);assert.equal(json(m.spaceTravel.anchor),anchor);assert.equal(json(m.manualSpace),bytes);assert.equal(json(m.vehicleControl),owner);
 assert(canManualDock(m));assert(beginCarrierDock(m).ok);assert(authorizeVehicleDock(m));
 // First outer scene uses the actual retained heliocentric game observer.
 const scene=new T.Scene(),deck=new T.Group();deck.userData.stationV168=true;scene.add(deck);
 w.camera=new T.PerspectiveCamera(62,1.45,.001,1000);w.settings={quality:'low'};w.software=true;w._carrierView={deck};w.activeScene=()=>scene;w.stage={host:{dataset:{}}};
 frameStationWorld(w);assert.deepEqual(scene.userData.spaceObserverKm,observer);releaseStationWorld(w);
 tickStationCourse(w,t+=5000);assert.deepEqual(f.position,observer,'first returning view must not replay detached elapsed time');
 let k=0;while(m.carrierVisit.mode!=='ship-cabin'&&k++<1500){tickStationCourse(w,t+=50);stepCarrierVisit(m,{},.05);assert.equal(json(f),saved,'hold source observer until actual docking animation completes');}
 assert.equal(m.carrierVisit.mode,'ship-cabin');assert.equal(syncVehicleOwner(m).owner,'surveyor-docked');
 tickStationCourse(w,t+=5000);assert.deepEqual(f.position,observer,'first fully docked tick starts a new clock');
 tickStationCourse(w,t+=50);assert(mag(f.position,observer)>0&&mag(f.position,observer)<Math.hypot(...f.velocity)*.05+.001,'only new aboard interval advances native game observer');
 assert.deepEqual(astraPosition(m),local);assert.equal(json(m.spaceTravel.anchor),anchor);
 console.log('native detached 10s observer held exactly; existing source dock returned with same local carrier and anchor');
});
test('actual onboard crew route does not lose course authority',()=>{
 const {m,w,f}=mission(),body=BODIES.find(b=>b.id==='earth');
 assert(stopAstraPilot(m));m.vehicleControl.bridgeAuthorized=false;syncVehicleOwner(m);
 assert(isCarrierVisit(m));assert.equal(syncVehicleOwner(m).owner,'astra-walk');
 assert(engage(f,body,gameBodyCenter(f,'earth'),{pace:'scale',speed:300,warp:1}));
 const p=f.position.slice();tickStationCourse(w,0);tickStationCourse(w,1000);
 assert(f.route&&mag(f.position,p)>100);
 // A chart or pause overlays still suspend exactly as prior behavior.
 const before=json(f);w.overlay='map';tickStationCourse(w,10000);assert.equal(json(f),before);w.overlay=null;
 tickStationCourse(w,11000);assert.equal(json(f),before);
 tickStationCourse(w,12000);assert.notEqual(json(f),before);
 assert.equal(syncVehicleOwner(m).owner,'astra-walk');
});
