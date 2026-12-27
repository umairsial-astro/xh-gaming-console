import {test} from 'node:test';import assert from 'node:assert/strict';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {carrierAction,carrierTarget,carrierTargetLabel,carrierShipPose,stepCarrierVisit,surveyorDispatchScope,restoreCarrierVisit,CARRIER_TRAVEL} from '../src/carrier-state-v124-dock.mjs';
import {outerDoorProgress} from '../src/astra-outer-door-state-v158.mjs';
const nav=(lock='mars',target=lock,route=null)=>({position:[100,200,300],lock,target,route,velocity:[0,0,0],phase:route?'Cruise':'Station keeping'});
function mission(f){const m=makeMission();m.pendingAstraStart=true;initializeAstraStart(m);if(f)m.astraNavigation=f;else delete m.astraNavigation;Object.assign(m.carrierVisit,{mode:'ship-cabin',seated:false,cabinX:0,cabinZ:-2.85});assert.equal(carrierTarget(m),'undock');return m;}
const snap=m=>JSON.stringify({owner:m.vehicleControl,anchor:m.spaceTravel.anchor,manual:m.manualSpace,flight:m.surface.flight,navigation:m.astraNavigation});
test('remote wrong-world manual dispatch is not executed; no mutation to owner/anchor/route or crew',()=>{
 for(const f of [nav('venus'),nav('moon'),nav('earth'),nav('jupiter'),nav(null,'saturn'),nav(null,'mars',{t:2,duration:15})]){
  const m=mission(f),before=JSON.stringify(m);assert(surveyorDispatchScope(m).blocked);assert.match(carrierTargetLabel(m),/unavailable here/);assert.equal(carrierAction(m).ok,false);assert.equal(JSON.stringify(m),before);
 }
});
test('legacy no-navigation and original Mars local chapter retain actual source undock path',()=>{
 for(const f of [null,nav('mars'),nav(null,'mars')]){
  const m=mission(f),before=snap(m);if(f){assert(surveyorDispatchScope(m).chapter);assert.match(carrierTargetLabel(m),/original Mars local chapter/);}else assert.equal(carrierTargetLabel(m),'Undock Surveyor');
  const action=carrierAction(m);assert(action.ok);if(f)assert.match(action.message,/not continuous from the displayed heliocentric/);let event,pose=-26;
  for(let i=0;i<1200&&m.carrierVisit;i++){event=stepCarrierVisit(m,{},.05);if(m.carrierVisit?.mode==='departing'){const q=carrierShipPose(m.carrierVisit);assert(q.x<=pose+1e-10);pose=q.x;}}
  assert.equal(event,'astra-undocked');assert.equal(m.carrierVisit,undefined);assert.equal(snap(m),before);
 }
});
test('legacy in-progress remote dispatch reverses exactly from current rendered pose, retaining owner and anchor',()=>{
 for(const t of [.05,1,3,5.95,6]){
  const m=mission(nav('venus'));Object.assign(m.carrierVisit,{mode:'departing',t,hatchTarget:false,hatch:0,stairs:0});restoreCarrierVisit(m);
  const before=snap(m),p=carrierShipPose(m.carrierVisit),e=stepCarrierVisit(m,{},.05);assert.equal(e,'astra-remote-dispatch-held');assert.equal(m.carrierVisit.mode,'approach');const next=carrierShipPose(m.carrierVisit);for(const k of ['x','y','z','yaw','gear'])assert(Math.abs(next[k]-p[k])<1e-9,k+' '+p[k]+' '+next[k]);assert.equal(snap(m),before);
  let docked=false,prior=next.x;
  for(let i=0;i<1200;i++){const z=stepCarrierVisit(m,{},.05);assert(m.carrierVisit);const pose=carrierShipPose(m.carrierVisit);assert(pose.x>=prior-1e-10);prior=pose.x;if(z==='astra-docked'){docked=true;break;}}
  assert(docked);assert.equal(m.carrierVisit.mode,'ship-cabin');assert.equal(carrierShipPose(m.carrierVisit).x,CARRIER_TRAVEL.dockX);assert.equal(snap(m),before);
 }
 const m=mission(nav('moon'));Object.assign(m.carrierVisit,{mode:'securing',t:.4});const before=snap(m),x=carrierShipPose(m.carrierVisit).x;assert.equal(stepCarrierVisit(m,{},.05),'astra-remote-dispatch-held');assert.equal(m.carrierVisit.mode,'ship-cabin');assert.equal(carrierShipPose(m.carrierVisit).x,x);assert.equal(snap(m),before);
});
test('actual ownership synchronizer keeps remote reversal authorized and completes seated dock ownership',async()=>{
 const {syncVehicleOwner}=await import('../src/vehicle-control-owner-v127.mjs');
 const m=mission(nav('venus'));Object.assign(m.carrierVisit,{mode:'departing',t:3,hatchTarget:false,hatch:0,stairs:0});restoreCarrierVisit(m);
 const r=syncVehicleOwner(m);assert.equal(r.owner,'surveyor-docking');assert(r.docked);const key=r.anchorKey,anchor=structuredClone(m.spaceTravel.anchor),pose=carrierShipPose(m.carrierVisit);
 assert.equal(stepCarrierVisit(m,{},.05),'astra-remote-dispatch-held');assert.equal(carrierShipPose(m.carrierVisit).x,pose.x);assert.equal(syncVehicleOwner(m).owner,'surveyor-docking');
 let docked=false;for(let i=0;i<1200;i++){const e=stepCarrierVisit(m,{},.05),q=syncVehicleOwner(m);assert(q.docked);assert.equal(q.anchorKey,key);assert.deepEqual(m.spaceTravel.anchor,anchor);if(e==='astra-docked'){assert.equal(q.owner,'surveyor-docked');docked=true;break;}}
 assert(docked);assert(m.carrierVisit.seated);
});
