import test from 'node:test';import assert from 'node:assert/strict';
import {carrierTransitEyeZ} from '../src/carrier-transit-eye-v178.mjs';
import {canWalkCarrier} from '../src/carrier-state-v124-dock.mjs';
import {loadTransit,ray} from './measure-transit.mjs';
const state={mode:'carrier',stairs:0,doorProgress:{Hatch_1:1,Hatch_2:1,Hatch_3:1,Garage_Hatch:1}};
test('exact source low and high corridor eye stays inside protruding geometry in every posture',async()=>{
 let worst=Infinity,checked=0,oldHits=0;
 for(const lod of ['low','high']){const g=await loadTransit(lod);
  for(let x=-7.4;x<=7.4;x+=.20)for(const y of [.30,.42,.54,1.06,1.18,1.30,1.49,1.61,1.73])for(const sign of [-1,1]){
   const h=ray(g,x,y,0,sign);if(!h)continue;checked++;
   const candidate=carrierTransitEyeZ(x,sign*1.21);assert.equal(candidate,sign*.72);
   const clearance=h.distance-Math.abs(candidate);worst=Math.min(worst,clearance);assert.ok(clearance>.11,`${lod} ${x},${y},${sign}: ${clearance}`);if(h.distance<1.21)oldHits++;
  }
  assert.ok(canWalkCarrier(state,-6.5,1.21),'old eye location was a legal capsule position');
  const old=ray(g,-6.5,1.61,0,1),fixed=ray(g,-6.5,1.61,carrierTransitEyeZ(-6.5,1.21),1);
  assert.ok(old.distance<1.21,`old eye was behind the same visible source wall: ${old.distance}`);
  assert.ok(fixed.distance>.11,'outward view remains blocked by the visible wall');
  assert.ok(Math.abs(old.distance-(fixed.distance+.72))<.001);
 }
 assert.ok(oldHits>100);console.log({checked,oldHits,worstClearanceM:worst});
});
test('eye-only offset does not move feet or change actual doorway passage or hide bulkheads',()=>{
 for(let x=-7.8;x<=7.8;x+=.05){assert.ok(canWalkCarrier(state,x,0));assert.equal(carrierTransitEyeZ(x,0),0);for(const z of [-.5,.5])assert.equal(carrierTransitEyeZ(x,z),z)};
 for(const x of [-7.4,7.4]){assert.ok(canWalkCarrier(state,x,.5));assert.equal(carrierTransitEyeZ(x,.5),.5);const closed={...state,doorProgress:{...state.doorProgress,Hatch_2:0,Hatch_3:0}};assert.equal(canWalkCarrier(closed,x,.5),false)};
 const actor={x:0,z:1.21,yaw:2};const bytes=JSON.stringify(actor);const eye=carrierTransitEyeZ(actor.x,actor.z);assert.equal(eye,.72);assert.equal(JSON.stringify(actor),bytes);
 for(const [x,z]of [[-8,1.21],[9,1.21],[-30.2,9.2],[-7.4,2.1]])assert.equal(carrierTransitEyeZ(x,z),z);
});
