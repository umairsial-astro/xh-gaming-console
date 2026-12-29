import test from 'node:test';import assert from 'node:assert/strict';
import {makeMission} from '../src/state-mars-v119.mjs';
import {ensureSurface,terrainHeight} from '../src/surface-physics-machinery-mars-v124.mjs';
import {finishFlight} from '../src/flight-machinery-mars-v124.mjs';
test('accepted settled parked completion canonicalizes residual game clearance, never snaps midair or changes reserves/position',()=>{
 const setup=h=>{const m=ensureSurface(makeMission());Object.assign(m.surface.flight,{piloting:true,landing:true,altitudeM:h,x:12,z:17,energyPercent:57.598525,climbMps:0,speedMps:0});return m;};
 const rejected=setup(.0151),unchanged=JSON.stringify(rejected);assert.equal(finishFlight(rejected),false);assert.equal(JSON.stringify(rejected),unchanged);
 const midair=setup(170),prior=JSON.stringify(midair);assert.equal(finishFlight(midair),false);assert.equal(JSON.stringify(midair),prior);
 const m=setup(.011158350150526025),f=m.surface.flight,reserves=structuredClone(m.surface.cabins),markers=structuredClone(m.markers),health=m.player.healthPercent,condition=m.vehicle.conditionPercent,energy=f.energyPercent;
 assert(finishFlight(m));assert.equal(f.altitudeM,0);assert(!f.piloting&&!f.landing);assert.equal(f.x,12);assert.equal(f.z,17);assert.equal(f.energyPercent,energy);assert.equal(m.player.healthPercent,health);assert.equal(m.vehicle.conditionPercent,condition);assert.deepEqual(m.surface.cabins,reserves);assert.deepEqual(m.markers,markers);assert.deepEqual(m.player.positionM,[12,terrainHeight(12,17),17]);assert.equal(m.surface.interior.kind,'ship');assert(!finishFlight(m));assert.equal(f.altitudeM,0);
});
