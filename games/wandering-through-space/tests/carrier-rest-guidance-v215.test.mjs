import test from 'node:test';
import assert from 'node:assert/strict';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {carrierAction,carrierTarget,carrierStatus,stepCarrierVisit,canWalkCarrier} from '../src/carrier-state-v124-dock.mjs';
import {carrierRestStatus,carrierRestAtBerth} from '../src/carrier-rest-v155.mjs';
import {carrierWalkGuidance} from '../src/carrier-walk-guidance-v143.mjs';
test('ordinary original physical berth route, helpful guidance, finite rest/cancel and unchanged suit room',()=>{
 const m=makeMission();m.pendingAstraStart=true;initializeAstraStart(m);const c=m.carrierVisit;
 function walk(x,z){let i=0;for(;i<3000&&Math.hypot(c.x-x,c.z-z)>.055;i++){const dx=x-c.x,dz=z-c.z,r=Math.hypot(dx,dz),f=(-dx*Math.sin(c.yaw)-dz*Math.cos(c.yaw))/r,h=(dx*Math.cos(c.yaw)-dz*Math.sin(c.yaw))/r;stepCarrierVisit(m,{forward:f,right:h,jump:false,sprint:false},1/60);}assert(Math.hypot(c.x-x,c.z-z)<.07);assert(canWalkCarrier(c,c.x,c.z));console.log('walk',x,z,'ticks',i,'target',carrierTarget(m),'room',carrierStatus(m).room);}
 function door(id){assert.equal(carrierTarget(m),id);assert(carrierAction(m).ok);for(let i=0;i<55;i++)stepCarrierVisit(m,{},1/60);assert(c.doorProgress[id]>.99);}
 walk(11.2,0);walk(8,0);door('Hatch_3');walk(-6.8,0);door('Hatch_2');walk(-13.975,-.3);walk(-13.975,-1.35);
 assert.equal(carrierRestAtBerth(m),false);assert.equal(carrierTarget(m),null);assert.match(carrierWalkGuidance(m).detail,/clear aisle aft/);
 walk(-15.25,-1.27);assert.equal(carrierTarget(m),'sleep-request');assert.match(carrierWalkGuidance(m,carrierTarget(m)).detail,/chooses/);
 m.player.healthPercent=83;const start=m.elapsedSimulationSeconds,oxygen=m.player.oxygenPercent,suit=m.player.suitPercent,energy=m.surface.flight.energyPercent,pos=[c.x,c.z],surface=JSON.stringify(m.surface);
 assert(carrierAction(m).ok);assert.equal(m.elapsedSimulationSeconds,start);assert.equal(carrierTarget(m),'sleep-confirm');assert.match(carrierWalkGuidance(m,carrierTarget(m)).detail,/confirms/);assert(carrierAction(m).ok);assert.equal(carrierRestStatus(m).phase,'active');assert.match(carrierWalkGuidance(m,carrierTarget(m)).detail,/Resting/);
 let ev;for(let i=0;i<480;i++)ev=stepCarrierVisit(m,{},1/60);assert.equal(ev,'rest-complete');assert(Math.abs(m.elapsedSimulationSeconds-start-1800)<1e-6);assert.equal(m.player.healthPercent,89);assert.equal(m.player.oxygenPercent,oxygen);assert.equal(m.player.suitPercent,suit);assert.equal(m.surface.flight.energyPercent,energy);assert.deepEqual([c.x,c.z],pos);assert.equal(JSON.stringify(m.surface),surface);assert.equal(carrierRestStatus(m),null);assert.equal(m.vehicleControl.owner,'astra-walk');
 assert(carrierAction(m).ok);assert(carrierAction(m).ok);const second=m.elapsedSimulationSeconds;for(let i=0;i<60;i++)stepCarrierVisit(m,{},1/60);assert(Math.abs(carrierRestStatus(m).progress-.125)<1e-8);assert(carrierAction(m).ok);assert.equal(m.player.healthPercent,89);assert(Math.abs(m.elapsedSimulationSeconds-second-225)<1e-6);assert.equal(carrierRestStatus(m),null);
 walk(-13.975,-1.35);walk(-13.975,-.3);walk(-11.675,.3);walk(-11.675,1.3);walk(-15.25,1.36);assert.equal(carrierRestAtBerth(m),false);assert.equal(carrierTarget(m),null);assert.match(carrierWalkGuidance(m).detail,/clothing change not yet modeled/);assert.equal(m.vehicleControl.owner,'astra-walk');
});
