import test from 'node:test';
import assert from 'node:assert/strict';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {parkedHovercarOccludedFromBridge as occluded} from '../src/carrier-hover-source-demand-v199.mjs';
const fresh=()=>initializeAstraStart({...makeMission(),pendingAstraStart:true});
test('only software fresh closed native bridge with original parked vehicle can suppress occluded render traversal',()=>{
 const m=fresh(),bytes=JSON.stringify(m);assert.equal(occluded(m,true),true);assert.equal(occluded(m,false),false);assert.equal(JSON.stringify(m),bytes);
 for(const change of [
  q=>{q.carrierVisit.doors.Hatch_3=true},q=>{q.carrierVisit.doorProgress.Hatch_3=.01},q=>{q.carrierVisit.doors.Garage_Hatch=true},
  q=>{q.carrierVisit.outerDoorProgress.dock=.1},q=>{q.carrierVisit.x=7.4},q=>{q.carrierVisit.z=3.01},q=>{q.carrierVisit.mode='ship-cabin'},
  q=>{q.carrierVisit.hover.x+=.01},q=>{q.carrierVisit.hover.y=.1},q=>{q.carrierVisit.hover.yaw=0},q=>{q.carrierVisit.hover.boost=true},
  q=>{q.vehicleControl.owner='astra-pilot'},q=>{q.vehicleControl.bridgeAuthorized=true},q=>{q.astraFlight={active:true}},q=>{q.crewLocation={area:'hall'}},
  q=>{q.savedAt='saved'},q=>{q.astraGroundChapter={}},q=>{q.planetExpedition={}}]){
   const f=fresh();change(f);const before=JSON.stringify(f);assert.equal(occluded(f,true),false);assert.equal(JSON.stringify(f),before);
  }
});

import {dockedSurveyorOccludedFromBridge as surveyOccluded} from '../src/carrier-hover-source-demand-v199.mjs';
import {carrierShipPose} from '../src/carrier-state-v124-dock.mjs';
test('Surveyor gate requires original stowed dock access and pose, independent from Hovercar',()=>{
 const m=fresh(),pose=carrierShipPose(m.carrierVisit),before=JSON.stringify(m);
 assert(surveyOccluded(m,pose,true));assert(!surveyOccluded(m,pose,false));assert.equal(JSON.stringify(m),before);
 for(const change of [q=>q.carrierVisit.hatchTarget=true,q=>q.carrierVisit.hatch=.01,q=>q.carrierVisit.stairs=.01,q=>q.carrierVisit.mode='approach',q=>q.carrierVisit.mode='ship-cabin',q=>q.carrierVisit.doors.Hatch_3=true,q=>q.carrierVisit.doorProgress.Hatch_3=.01,q=>q.carrierVisit.outerDoorProgress.dock=.01,q=>q.carrierVisit.x=7.4,q=>q.carrierVisit.z=3.01,q=>q.vehicleControl.owner='surveyor-cabin',q=>q.vehicleControl.bridgeAuthorized=true,q=>q.savedAt='saved',q=>q.crewLocation={},q=>q.astraGroundChapter={},q=>q.planetExpedition={},q=>q.astraFlight={active:true}]){
  const f=fresh();change(f);const bytes=JSON.stringify(f);assert(!surveyOccluded(f,carrierShipPose(f.carrierVisit),true));assert.equal(JSON.stringify(f),bytes);
 }
 for(const change of [{x:-25.9},{y:.1},{z:.1},{yaw:0},{gear:0},{pitch:.1},{bank:.1}])assert(!surveyOccluded(m,{...pose,...change},true));
 m.carrierVisit.hover.x=-31;assert(surveyOccluded(m,pose,true));
});
