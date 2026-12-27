import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SERVICE_ROOMS} from '../src/astra-crew-services-v196.mjs';
import {beginCarrierDock,stepCarrierVisit,canWalkCarrier,carrierTarget,carrierAction,carrierTargetLabel,restoreCarrierVisit} from '../src/carrier-state-v124-dock.mjs';
const mission=()=>({spaceTravel:{version:1,phase:'orbit',anchor:{x:2,z:3,altitudeM:170,heading:.2}},surface:{flight:{energyPercent:100},equipment:{pack:{water:3,ration:2,patches:1}}},elapsedSimulationSeconds:0,solIndex:1,player:{healthPercent:100,stance:'stand',yawRad:0,bodyYawRad:0,pitchRad:0},vehicleControl:{owner:'astra-walk',docked:true,bridgeAuthorized:false}});
function start(room,z=0){const m=mission();assert(beginCarrierDock(m).ok);Object.assign(m.carrierVisit,{mode:'carrier',x:room.doorX,z,seated:false,yaw:room.doorZ>0?Math.PI:0});return m;}
function step(m,seconds,input={}){for(let i=0;i<Math.ceil(seconds*60);i++)stepCarrierVisit(m,input,1/60);}
for(const q of Object.values(SERVICE_ROOMS)){
 const id='service-door-'+q.id,sign=Math.sign(q.doorZ);
 test(q.id+': closed approach stays physically blocked; explicit E, inspect, return, close',()=>{
  const m=start(q),s=m.carrierVisit,d=s.crewServices;
  step(m,1,{forward:1});
  assert(s.z*sign>.405&&s.z*sign<.46,'actor reaches closed leaf within former automatic-opening band: '+s.z);
  assert.equal(d.wanted[q.id],false);assert.equal(d.progress[q.id],0);
  assert.equal(carrierTarget(m),id);assert.match(carrierTargetLabel(m),/^Open /);
  assert(!canWalkCarrier(s,q.doorX,q.doorZ));assert(canWalkCarrier(s,s.x,s.z));
  step(m,.8,{forward:1});assert.equal(d.progress[q.id],0);
  assert(carrierAction(m).ok);step(m,.8);assert.equal(d.progress[q.id],1);assert(canWalkCarrier(s,q.doorX,q.doorZ));assert.match(carrierTargetLabel(m),/^Close /);
  step(m,.91,{forward:1});assert(s.z*sign>1.55&&s.z*sign<1.9);
  assert.equal(carrierTarget(m),'service-inspect-'+q.id);const pack=JSON.stringify(m.surface.equipment.pack);assert(carrierAction(m).ok);assert.equal(JSON.stringify(m.surface.equipment.pack),pack);
  step(m,1.04,{forward:-1});assert(s.z*sign>.15&&s.z*sign<.4);
  assert.equal(carrierTarget(m),id);assert(carrierAction(m).ok);step(m,.8);assert.equal(d.progress[q.id],0);
  step(m,.8,{forward:1});assert.equal(d.wanted[q.id],false);assert.equal(d.progress[q.id],0);assert(!canWalkCarrier(s,q.doorX,q.doorZ));assert(canWalkCarrier(s,s.x,s.z));
 });
 test(q.id+': occupied closing leaf reopens only while still moving; cannot explicitly close through actor',()=>{
  const m=start(q,.25*sign),s=m.carrierVisit,d=s.crewServices;
  assert(carrierAction(m,id).ok);step(m,.8);assert.equal(d.progress[q.id],1);
  assert(carrierAction(m,id).ok);step(m,.10);assert(d.progress[q.id]>0&&d.progress[q.id]<1&&!d.wanted[q.id]);
  step(m,.16,{forward:1});assert(s.z*sign>.42);
  assert(d.wanted[q.id],'actual walking entered pinch band while closure moving');step(m,.8);assert.equal(d.progress[q.id],1);assert(!carrierAction(m,id).ok);
  step(m,.22,{forward:-1});assert(s.z*sign<.39);assert(carrierAction(m,id).ok);step(m,.8);assert.equal(d.progress[q.id],0);
 });
 test(q.id+': actual saved leaf overlap recovery; legal nearby modern and legacy positions preserved',()=>{
  for(const legacy of [true,false]){
   const m=start(q,.43*sign),s=m.carrierVisit;assert(canWalkCarrier(s,s.x,s.z));if(legacy)delete s.crewServices;
   const r=restoreCarrierVisit(m);assert.deepEqual([r.x,r.z],[q.doorX,.43*sign]);assert.equal(r.crewServices.wanted[q.id],false);assert.equal(r.crewServices.progress[q.id],0);step(m,1);assert.equal(r.crewServices.progress[q.id],0);
   r.z=q.doorZ;if(legacy)delete r.crewServices;const a=restoreCarrierVisit(m);assert.deepEqual([a.x,a.z],[q.doorX,q.doorZ]);assert.equal(a.crewServices.wanted[q.id],true);assert.equal(a.crewServices.progress[q.id],1);assert(canWalkCarrier(a,a.x,a.z));
  }
  const m=start(q,1.80*sign);const s=m.carrierVisit;assert(canWalkCarrier(s,s.x,s.z));const closed=restoreCarrierVisit(m);assert.deepEqual([closed.x,closed.z],[q.doorX,1.80*sign]);assert.equal(closed.crewServices.progress[q.id],0);
  delete closed.crewServices;const old=restoreCarrierVisit(m);assert.deepEqual([old.x,old.z],[q.doorX,1.80*sign]);assert.equal(old.crewServices.progress[q.id],1);
 });
}
