import test from 'node:test';
import assert from 'node:assert/strict';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {authorizeBridgePilot,syncVehicleOwner} from '../src/vehicle-control-owner-v127.mjs';
import {ASTRA,beginAstraPilot,stepAstraPilot,stopAstraPilot,restoreAstraFlight,setAstraCruiseHold} from '../src/astra-pilot-state-v127.mjs';
import {stationFlight,stationStepSnapshot,finishStationStep} from '../src/station-world-v168.mjs';
import {advanceCourse,tickStationCourse} from '../src/astra-terminal-v160.mjs';
import {engage} from '../src/navigation-flight-v160.mjs';
import {BODIES,positionKm} from '../src/cosmos-data-v160.mjs';

function pilot(t){
 t.mock.method(Date,'now',()=>Date.UTC(2026,11,27,12));
 const m=initializeAstraStart({...makeMission(),pendingAstraStart:true});
 stationFlight(m);
 assert.ok(authorizeBridgePilot(m));
 assert.ok(beginAstraPilot(m));
 return {m,activeAstra:()=>m.astraFlight.active,onNotice(){}};
}
function fly(w,input){
 const before=stationStepSnapshot(w);
 assert.ok(stepAstraPilot(w.m,input,1/60));
 finishStationStep(w,before,1/60,input);
}
function warp(w){
 const f=w.m.astraNavigation;
 assert.ok(engage(f,BODIES.find(b=>b.id==='earth'),positionKm('earth'),{speed:2000,warp:100}));
 advanceCourse(w,{},.1);
 assert.ok(f.route&&Math.hypot(...f.velocity)>100000);
}
function checkParked(w){
 const {astraNavigation:f,astraFlight:q}=w.m;
 const p=f.position.slice(),km=f.coveredKm;
 assert.equal(q.active,false);
 assert.deepEqual(q.velocityGameMps,[0,0,0]);
 for(let i=0;i<100;i++)advanceCourse(w,{},.1);
 assert.deepEqual(f.position,p,'walking on the bridge for ten seconds must not move parked Astra');
 assert.equal(f.coveredKm,km);
 assert.deepEqual(f.velocity,[0,0,0]);
}

test('leaving the seat at low speed parks the manual flight in both coordinate frames',t=>{
 const w=pilot(t),m=w.m;
 for(let i=0;i<60;i++)fly(w,{jump:true});
 const speed=()=>Math.hypot(...m.astraFlight.velocityGameMps);
 for(let i=0;i<120&&speed()>ASTRA.exitSpeedGameMps;i++)fly(w,{});
 assert.ok(speed()>0&&Math.hypot(...m.astraNavigation.velocity)>0);
 assert.ok(stopAstraPilot(m));
 checkParked(w);
});

test('restoring a manual save keeps motion until an explicit parked restore',t=>{
 const w=pilot(t),m=w.m;
 for(let i=0;i<12;i++)fly(w,{jump:true});
 const velocity=m.astraNavigation.velocity.slice();
 assert.ok(Math.hypot(...velocity)>0);
 m.astraNavigation=structuredClone(m.astraNavigation);
 restoreAstraFlight(m);
 assert.deepEqual(m.astraNavigation.velocity,velocity);
 restoreAstraFlight(m,{park:true});
 checkParked(w);
});

test('a rejected high speed exit preserves manual motion and pilot control',t=>{
 const w=pilot(t);
 for(let i=0;i<12;i++)fly(w,{jump:true});
 const {astraNavigation:f,astraFlight:q}=w.m;
 const before=structuredClone([f,q]);
 assert.equal(stopAstraPilot(w.m),false);
 assert.deepEqual([f,q],before);
});

test('leaving the seat and a parked restore both preserve a committed course or station hold',t=>{
 const w=pilot(t),m=w.m;
 for(const mode of ['hold','route']){
  if(mode==='route'){
   assert.ok(beginAstraPilot(m));
   warp(w);
  }
  const f=m.astraNavigation,snapshot=structuredClone(f);
  assert.ok(stopAstraPilot(m));
  assert.deepEqual(f,snapshot);
  restoreAstraFlight(m,{park:true});
  assert.deepEqual(f,snapshot);
  advanceCourse(w,{},.1);
  if(mode==='route')assert.ok(f.route.t>snapshot.route.t);
  else assert.equal(f.lock,'mars');
 }
});

test('local cruise takes over from warp without carrying stellar velocity into the next frame',t=>{
 const w=pilot(t),m=w.m,f=m.astraNavigation;
 warp(w);
 const position=f.position.slice(),km=f.coveredKm;
 assert.ok(setAstraCruiseHold(m,true));
 assert.equal(f.route,null);
 assert.equal(f.lock,null);
 assert.equal(f.boost,false);
 assert.deepEqual(f.position,position);
 assert.deepEqual(f.velocity,[0,0,0]);
 assert.equal(f.coveredKm,km);
 fly(w,{});
 const speed=Math.hypot(...f.velocity);
 assert.ok(speed>0&&speed<=ASTRA.cruiseGameMps/1000);
});

test('ownership loss parks both frames and clears the published speed immediately',t=>{
 const w=pilot(t),m=w.m;
 for(let i=0;i<20;i++)fly(w,{sprint:true});
 m.vehicleControl.bridgeAuthorized=false;
 syncVehicleOwner(m);
 assert.equal(m.astraFlight.boost,false);
 assert.equal(m.astraWorldPose.phase,'Parked');
 assert.deepEqual(m.astraWorldPose.positionKm,m.astraNavigation.position);
 assert.deepEqual(m.astraWorldPose.velocityKmS,[0,0,0]);
 checkParked(w);
});

test('cruise refusal at zero energy preserves the active course',t=>{
 const w=pilot(t);
 warp(w);
 w.m.astraFlight.energyPercent=0;
 const before=structuredClone(w.m.astraNavigation);
 assert.equal(setAstraCruiseHold(w.m,true),false);
 assert.deepEqual(w.m.astraNavigation,before);
});

test('manual steering after a clearance stop cannot rewind to its old offset on exit',t=>{
 const w=pilot(t),m=w.m,f=m.astraNavigation;
 const offset=[0,0,BODIES.find(b=>b.id==='mars').radiusKm+1.25];
 f.clearanceBody='mars';
 f.phase='Clearance hold';
 f.offset=offset;
 f.position=positionKm('mars').map((n,i)=>n+offset[i]);
 const start=f.position.slice();
 fly(w,{forward:1});
 assert.notDeepEqual(f.position,start);
 assert.equal(f.clearanceBody,undefined);
 assert.ok(stopAstraPilot(m));
 checkParked(w);
});

test('course shares the first native interval but skips hidden time when no frames run',t=>{
 const w=pilot(t);
 warp(w);
 const f=w.m.astraNavigation,initial=f.route.t;
 w.input=()=>({});
 w.last=1000;
 tickStationCourse(w,1050);
 assert.ok(Math.abs(f.route.t-initial-.05)<1e-9);
 const prior=f.route.t;
 // The native visibilitychange handler clears last even when the browser
 // suspends animation callbacks before the game can see document.hidden.
 w.last=0;
 tickStationCourse(w,100000);
 assert.equal(f.route.t,prior);
 w.last=100000;
 tickStationCourse(w,100050);
 assert.ok(Math.abs(f.route.t-prior-.05)<1e-9);
 w._astraCourseClock=null;
 tickStationCourse(w,101000);
 assert.ok(Math.abs(f.route.t-prior-.05)<1e-9);
});
