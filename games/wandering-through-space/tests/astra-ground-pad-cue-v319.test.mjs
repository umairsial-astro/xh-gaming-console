import test from 'node:test';
import assert from 'node:assert/strict';
import {groundPadReturnCue,groundFlightLimits,groundCanAlign,GROUND_CHAPTER,stepAstraGroundChapter,beginGroundPadAlign,groundLanded} from '../src/astra-ground-chapter-v226.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {authorizeBridgePilot,syncVehicleOwner} from '../src/vehicle-control-owner-v127.mjs';
import {beginAstraPilot} from '../src/astra-pilot-state-v127.mjs';
const rad=x=>x*Math.PI/180;

test('fictional local pad cue uses exact relative game orientation and switches to heading only in the existing align radius',()=>{
 const examples=[
  [[15.2,0],-49.5,'right',131,false],[[15.2,0],-179.1,'ahead',1,false],
  [[-20,0],0,'ahead',0,false],[[0,20],0,'left',90,false],[[0,-20],0,'right',90,false],
  [[20,0],0,'either',180,false],[[20,0],179,'ahead',1,false],
  [[20,0],-179,'ahead',1,false],[[0,20],179,'right',89,false],
  [[.90,.21],-179.1,'left',179,true],[[.90,.21],179.1,'right',179,true],
  [[0,0],0,'ahead',0,true],[[1,0],0,'ahead',0,true],[[1.001,0],0,'either',180,false]
 ];
 for(const [offsetXZ,heading,side,degrees,headingOnly] of examples){
  const q=Object.freeze({offsetXZ:Object.freeze(offsetXZ),heading:rad(heading)});
  const actual=groundPadReturnCue(q);assert.equal(actual.side,side,JSON.stringify(q));assert.equal(actual.degrees,degrees,JSON.stringify(q));assert.equal(actual.headingOnly,headingOnly);assert.equal(actual.rangeM,Math.hypot(...offsetXZ));assert(actual.label.length<32);
 }
 assert.equal(groundPadReturnCue({offsetXZ:[NaN,0],heading:0}),null);assert.equal(groundPadReturnCue({offsetXZ:[0,0],heading:Infinity}),null);
});

test('actual game motion follows the cue from displaced Gale pilot back to original pad; observing never changes mission, alignment gate, or return anchor',()=>{
 const m=initializeAstraStart({...makeMission('2026-12-28T15:00:00.000Z'),pendingAstraStart:true,pendingAstraGroundStart:true});const q=m.astraGroundChapter;
 assert(authorizeBridgePilot(m));assert(beginAstraPilot(m));assert.equal(syncVehicleOwner(m).owner,'astra-pilot');
 const DT=1/60,tick=(input,n)=>{for(let i=0;i<n;i++)assert(stepAstraGroundChapter(m,input,DT,{authorized:true}));};
 const read=()=>{const before=JSON.stringify(m),cue=groundPadReturnCue(q);assert.equal(JSON.stringify(m),before);return cue;};
 const state=()=>JSON.stringify(Object.fromEntries(Object.entries(m).filter(([k])=>k!=='astraGroundChapter'))),initial=state();
 tick({forward:1},235);tick({jump:true},152);tick({right:1},74);
 assert.equal(read().side,'right');assert(!groundCanAlign(m));const range=read().rangeM;
 // Pilot performs original controls; cue does not issue any movement command.
 tick({right:1},195);assert.equal(read().side,'ahead');tick({jump:true},146);assert(read().rangeM<1);assert(read().rangeM<range);assert(read().headingOnly);assert(!groundCanAlign(m));assert(read().degrees>170);
 tick({right:-1},269);assert(groundCanAlign(m));assert(beginGroundPadAlign(m,{authorized:true}));tick({},180);assert.deepEqual(q.offsetXZ,[0,0]);assert.equal(q.heading,0);assert(groundPadReturnCue(q).headingOnly);
 tick({forward:-1},300);assert(groundLanded(m));assert.equal(state(),initial,'no unrequested game ownership/import/state changes');
});

test('rebased measured game flight limits report both exact circles, whichever constrains movement, without changing the chapter',()=>{
 for(const [park,offset,currentM,originalM,remainingM,limiting] of [
  [[0,0],[250,0],250,250,0,'both'],
  [[26,0],[224,0],224,250,0,'original'],
  [[26,0],[-250,0],250,224,0,'current'],
  [[26,0],[0,0],0,26,224,'original'],
  [[-30,40],[30,-40],50,0,200,'current']
 ]){
  const q=Object.freeze({groundPose:Object.freeze({x:park[0],z:park[1]}),offsetXZ:Object.freeze(offset)}),before=JSON.stringify(q);
  const got=groundFlightLimits(q);assert.deepEqual(got,{currentM,originalM,remainingM,limiting,rebased:!!(park[0]||park[1])});assert.equal(JSON.stringify(q),before);
 }
 assert.equal(groundFlightLimits({offsetXZ:[0,0],groundPose:{x:NaN,z:0}}),null);
});
