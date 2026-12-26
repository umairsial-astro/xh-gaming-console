import assert from 'node:assert/strict';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {carrierAction,stepCarrierVisit,restoreCarrierVisit,hoverReturnSeconds} from '../src/carrier-state-v124-dock.mjs';
import {OUTER_HATCH,outerDoorProgress} from '../src/astra-outer-door-state-v158.mjs';
for(const [x,y,z,dt] of [[-600,20,300,1/60],[-600,12,-300,.08],[-43,.6,9.2,1/60],[-100,14,95,.05]]){
 const m=makeMission();m.pendingAstraStart=true;initializeAstraStart(m);const s=m.carrierVisit;s.mode='hover-flight';Object.assign(s.hover,{x,y,z,yaw:1.2,charge:57});assert(carrierAction(m).ok);const duration=hoverReturnSeconds(s.hover);let elapsed=0,checked=0,saved=false;while(m.carrierVisit.mode==='hover-return'&&elapsed<duration+2){const q=m.carrierVisit;stepCarrierVisit(m,{},dt);elapsed+=dt;const a=m.carrierVisit;if(Math.abs(a.hover.x-OUTER_HATCH.garageX)<OUTER_HATCH.hoverRadius+.15){assert(outerDoorProgress(a,'garage')>.99999);checked++;}if(!saved&&elapsed>duration*.77){const json=JSON.parse(JSON.stringify(m));restoreCarrierVisit(json);m.carrierVisit=json.carrierVisit;saved=true;}}
 assert.equal(m.carrierVisit.mode,'carrier');assert.equal(m.carrierVisit.hover.x,-30.2);assert(checked>0);for(let i=0;i<Math.ceil(2/dt);i++)stepCarrierVisit(m,{},dt);assert.equal(m.carrierVisit.outerDoorProgress.garage,0);console.log('PASS far hover return',x,y,z,'seconds',duration,'elapsed',elapsed,'aperture frames',checked);
}
