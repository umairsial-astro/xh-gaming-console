import test from 'node:test';
import assert from 'node:assert/strict';
import {makeMission,normalizeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {beginAstraPilot,stepAstraPilot,setAstraCruiseHold,astraApproach} from '../src/astra-pilot-state-v127.mjs';
import {stationFlight,stationStepSnapshot,finishStationStep} from '../src/station-world-v168.mjs';
import {advanceCourse} from '../src/astra-terminal-v160.mjs';
import {authorizeBridgePilot,syncVehicleOwner} from '../src/vehicle-control-owner-v127.mjs';
import {arrivedSurveyBody,surveyPanelState} from '../src/planet-survey-authorization-v171.mjs';
import {engage,heading} from '../src/navigation-flight-v160.mjs';
import {BODIES} from '../src/cosmos-data-v160.mjs';
import {gameBodyCenter} from '../src/game-celestial-reference-v177.mjs';
const epoch=Date.parse('2026-12-31T08:15:06.893Z');Date.now=()=>epoch;
function world(m){if(!m){m=makeMission(new Date(epoch).toISOString());m.pendingAstraStart=true;initializeAstraStart(m);}assert(authorizeBridgePilot(m));assert(beginAstraPilot(m));return {m,activeAstra(){return this.m.astraFlight.active&&syncVehicleOwner(this.m).owner==='astra-pilot';},overlay:null,onNotice(){}};}
function run(w,input,n=1,dt=1/60){for(let i=0;i<n;i++){advanceCourse(w,input,dt);const before=stationStepSnapshot(w);assert(stepAstraPilot(w.m,input,dt));finishStationStep(w,before,dt,input);assert(w.activeAstra());assert.deepEqual(w.m.manualSpace.positionM,astraApproach(w.m));}}
test('real station keeping keeps authorized parked survey through attitude-only steering without motion or route history mutation',()=>{
 for(const dt of [1/120,1/60,1/30,.1]){
  const w=world(),f=stationFlight(w.m),old=structuredClone(f),anchor=JSON.stringify(w.m.spaceTravel.anchor),q=w.m.astraFlight,local=q.positionM.slice();
  assert(arrivedSurveyBody(f,'mars'));assert(surveyPanelState(f,'mars').eligible);assert.equal(surveyPanelState(f,'mars').progress,1);
  run(w,{right:1},Math.ceil(2/dt),dt);assert.notDeepEqual(heading(f),heading(old));assert.notEqual(q.yaw,0);assert.deepEqual(q.positionM,local);assert.deepEqual(f.position,old.position);assert.deepEqual(f.offset,old.offset);assert.deepEqual(f.velocity,[0,0,0]);assert.equal(f.lock,'mars');assert.equal(f.phase,'Station keeping');assert.equal(f.target,'mars');assert.deepEqual(f.track,old.track);assert.equal(f.coveredKm,old.coveredKm);assert.equal(f.route,old.route);assert.equal(JSON.stringify(w.m.spaceTravel.anchor),anchor);assert(arrivedSurveyBody(f,'mars'));assert(surveyPanelState(f,'mars').eligible);assert.equal(surveyPanelState(f,'mars').progress,1);assert(!surveyPanelState(f,'earth').eligible);
  run(w,{right:-1},Math.ceil(2.5/dt),dt);run(w,{},Math.ceil(1/dt),dt);assert(arrivedSurveyBody(f,'mars'));assert.deepEqual(f.position,old.position);assert.deepEqual(f.track,old.track);
  const restored=normalizeMission(JSON.parse(JSON.stringify(w.m)));assert(restored);assert(arrivedSurveyBody(restored.astraNavigation,'mars'));assert.deepEqual(restored.astraNavigation.position,old.position);
 }
});
test('actual translation, cruise hold, and manual cancellation of a committed course retain prior behavior',()=>{
 for(const input of [{forward:1},{forward:-1},{jump:true},{sprint:true},{right:1,jump:true},{right:-1,forward:1}]){
  const w=world(),f=stationFlight(w.m),old=f.position.slice();run(w,input,30);assert.notDeepEqual(f.position,old);assert(!f.lock);assert(!arrivedSurveyBody(f,'mars'));assert.equal(f.phase,'Manual station flight');assert(f.coveredKm>0);
 }
 const held=world(),f=stationFlight(held.m);assert(setAstraCruiseHold(held.m,true));assert(!f.lock);run(held,{},30);assert(!arrivedSurveyBody(f,'mars'));assert(f.coveredKm>0);
 const outbound=world(),route=stationFlight(outbound.m),earth=BODIES.find(x=>x.id==='earth');assert(engage(route,earth,gameBodyCenter(route,'earth',epoch),{speed:300,warp:1}));assert(route.route);run(outbound,{right:1},30);assert(!route.route);assert(!route.lock);assert(!arrivedSurveyBody(route,'mars'));assert(!arrivedSurveyBody(route,'earth'));
 const unlocked=world(),state=stationFlight(unlocked.m);state.lock=null;state.phase='Manual station flight';run(unlocked,{right:1},30);assert(!state.lock);assert(!arrivedSurveyBody(state,'mars'));
});
