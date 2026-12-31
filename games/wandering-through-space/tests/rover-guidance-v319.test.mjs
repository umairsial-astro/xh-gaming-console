import test from 'node:test';
import assert from 'node:assert/strict';
import {makeMission} from '../src/state-mars-v119.mjs';
import {ensureSurface} from '../src/surface-physics-machinery-mars-v124.mjs';
import {roverDriverStatus,roverGoalBearing,roverSeatExitAllowed,leaveRoverSeat,ROVER_SEAT_EXIT_MAX_MPS} from '../src/rover-cabin-state-v118.mjs';

test('actual rover guidance distinguishes motion and shared original seat exit gate',()=>{
 const m=ensureSurface(makeMission()),r=m.surface.rover;
 r.driving=true;const v=m.roverCabinVisit={version:1,mode:'drive',x:0,z:.1,yaw:0,pitch:0,door:1,target:false};
 assert.equal(roverDriverStatus(v,r).label,'Securing rear doors · wait to drive');
 const saved=structuredClone(m);roverDriverStatus(v,r);assert.deepEqual(m,saved);
 v.door=0;
 assert.equal(roverDriverStatus(v,r).label,'Parked · seat exit available');
 for(const speed of [1,-1,ROVER_SEAT_EXIT_MAX_MPS+.00001,-ROVER_SEAT_EXIT_MAX_MPS-.00001]){
  r.speedMps=speed;const s=roverDriverStatus(v,r);
  assert.equal(s.canExit,false);
  assert.equal(s.label,(speed<0?'Reverse':'Forward')+' · brake to exit');
  assert.equal(leaveRoverSeat(m),false);assert.equal(r.speedMps,speed);
 }
 r.speedMps=ROVER_SEAT_EXIT_MAX_MPS;
 assert(roverSeatExitAllowed(v,r));assert.equal(roverDriverStatus(v,r).label,'Low speed · seat exit available');
 r.speedMps=-ROVER_SEAT_EXIT_MAX_MPS;assert(roverSeatExitAllowed(v,r));assert(leaveRoverSeat(m));assert.equal(r.speedMps,0);assert.equal(v.mode,'walk');
 v.mode='drive';r.chargePercent=0;assert.equal(roverDriverStatus(v,r).label,'Charge depleted · seat exit available');
});

test('rover direct objective bearing follows actual nose, not look or reverse velocity',()=>{
 const r={x:1,z:2,yawRad:0,speedMps:0},site={x:1,z:-8};
 assert.deepEqual(roverGoalBearing(r,site),{distanceM:10,relativeDegrees:0,label:'10 m direct · ahead'});
 assert.equal(roverGoalBearing(r,{x:11,z:2}).label,'10 m direct · right 90°');
 assert.equal(roverGoalBearing(r,{x:-9,z:2}).label,'10 m direct · left 90°');
 assert.equal(roverGoalBearing(r,{x:1,z:12}).label,'10 m direct · behind');
 r.yawRad=Math.PI/2;assert.equal(roverGoalBearing(r,{x:-9,z:2}).label,'10 m direct · ahead');
 assert.equal(roverGoalBearing(r,site).label,'10 m direct · right 90°');
 r.speedMps=-8;assert.equal(roverGoalBearing(r,site).label,'10 m direct · right 90°');
 assert.equal(roverGoalBearing(r,{x:1,z:2.1}).label,'At reference');
 assert.equal(roverGoalBearing(r,{x:-2000,z:2}).label,'2.0 km direct · ahead');
 assert.equal(roverGoalBearing(r,{x:NaN,z:0}),null);
});
