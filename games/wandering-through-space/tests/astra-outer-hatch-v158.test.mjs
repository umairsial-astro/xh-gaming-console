import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {loadAstraCarrierDeck} from '../src/astra-original-carrier-v116.mjs';
import {setAstraOuterDoors,OUTER_BAY_NAME} from '../src/astra-outer-door-art-v158.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';
import {ensureSurface,terrainHeight,ENV} from '../src/surface-physics-machinery-mars-v124.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {beginCarrierDock,stepCarrierVisit,carrierShipPose,restoreCarrierVisit,carrierAction,carrierTarget,returnHovercarToGarage} from '../src/carrier-state-v124-dock.mjs';
import {OUTER_HATCH,outerDoorProgress,tickOuterDoors,outerDoorTransitClear} from '../src/astra-outer-door-state-v158.mjs';
for(const software of [true,false]){
 const deck=await loadAstraCarrierDeck({software,sections:['shell','garage']});const h=deck.getObjectByName(OUTER_BAY_NAME);assert(h);
 const ray=new T.Raycaster();let count=0;
 const check=(y,z,closed)=>{deck.updateMatrixWorld(true);ray.set(new T.Vector3(-42,y,z),new T.Vector3(1,0,0));ray.near=.002;ray.far=9;const hit=ray.intersectObject(h,true);assert.equal(hit.length>0,closed,JSON.stringify({y,z,closed,hit:hit[0]?.point?.toArray()}));count++;};
 setAstraOuterDoors(deck,null);
 for(const z of [-5.65,-4,-2,0,2,4,5.65])for(const y of [.05,.5,1.74,2.5,3.48,4.6,5.23,6.85])check(y,z,true);
 for(const z of [6.35,7.5,8.6,10.0,10.9])for(const y of [.05,.5,1.01,1.9,2.03,2.98])check(y,z,true);
 setAstraOuterDoors(deck,{outerDoorProgress:{dock:1,garage:1}});
 for(const z of [-5.65,-4,-2,0,2,4,5.65])for(const y of [.05,.5,1.74,2.5,3.48,4.6,5.23,6.85])check(y,z,false);
 for(const z of [6.35,7.5,8.6,10.0,10.9])for(const y of [.05,.5,1.01,1.9,2.03,2.98])check(y,z,false);
 console.log('source actual shutter ray checks',software,count);
}
const m=makeMission();m.pendingAstraStart=true;initializeAstraStart(m);let s=m.carrierVisit;assert.equal(s.mode,'carrier');assert.deepEqual(s.outerDoorProgress,{dock:0,garage:0});
const dt=1/60;function tick(n=1){for(let i=0;i<n;i++){const old=m.carrierVisit;if(!old)return;stepCarrierVisit(m,{},dt);const q=m.carrierVisit;if(!q)return;
 const x=carrierShipPose(q).x;if(Math.abs(x-OUTER_HATCH.dockX)<OUTER_HATCH.dockRadius+.15)assert(outerDoorProgress(q,'dock')>.99999);
 if(Math.abs(q.hover.x-OUTER_HATCH.garageX)<OUTER_HATCH.hoverRadius+.15)assert(outerDoorProgress(q,'garage')>.99999);
 }}
s.x=-32;s.z=7.4;assert.equal(carrierTarget(m),'board-hovercar');assert(carrierAction(m).ok);tick(20);assert(s.outerDoorProgress.garage>0&&s.outerDoorProgress.garage<1);tick(180);assert.equal(s.mode,'hover-flight');tick(70);assert.equal(s.outerDoorProgress.garage,0);
assert(carrierAction(m).ok);tick(250);assert.equal(s.mode,'carrier');tick(80);assert.equal(s.outerDoorProgress.garage,0);assert.equal(s.hover.x,-30.2);
s.mode='ship-cabin';s.seated=false;s.cabinX=.61;s.cabinZ=-2.85;assert.equal(carrierTarget(m),'undock');assert(carrierAction(m).ok);tick(15);assert.equal(s.mode,'securing');assert(s.outerDoorProgress.dock>0&&s.outerDoorProgress.dock<1);tick(500);assert(!m.carrierVisit);
assert(beginCarrierDock(m).ok);s=m.carrierVisit;tick(400);assert.equal(s.mode,'ship-cabin');tick(80);assert.equal(s.outerDoorProgress.dock,0);
// Legacy moving-save restoration: do not close through a craft.
s.mode='approach';s.t=3.7;delete s.outerDoorProgress;restoreCarrierVisit(m);assert.equal(m.carrierVisit.outerDoorProgress.dock,1);
const transient={mode:'carrier',outerDoorProgress:{dock:1,garage:1}};tickOuterDoors(transient,1,{dockX:-35.32,hoverX:-35.31});assert.deepEqual(transient.outerDoorProgress,{dock:1,garage:1});
console.log('PASS native launch/return and Surveyor approach/undock, exact old saved phase and occupancy protection');
