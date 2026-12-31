import test from 'node:test';
import assert from 'node:assert/strict';
import {makeMission,normalizeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {stepAstraGroundChapter,groundCanAlign,beginGroundPadAlign,groundLanded,GROUND_CHAPTER} from '../src/astra-ground-chapter-v226.mjs';
const DT=1/60;
function scenario(){
 const m=makeMission('2026-12-31T14:44:00.000Z');m.pendingAstraStart=true;m.pendingAstraGroundStart=true;initializeAstraStart(m);
 const q=m.astraGroundChapter,state={rate:0};
 const step=(i,n=1,dt=DT)=>{for(let j=0;j<n;j++)assert(stepAstraGroundChapter(m,i,dt,{authorized:true,turnState:state}));};
 step({forward:1},180);assert(q.liftM>10&&q.pads===0);
 return {m,q,state,step};
}
test('actual lifted game heading eases on press, reversal and release with unchanged maximum speed, no saved turn bias',()=>{
 const {m,q,state,step}=scenario(),initial=q.heading;
 step({right:1});const first=initial-q.heading;assert(first>0&&first<GROUND_CHAPTER.yawRps*DT*.25);
 let previous=q.heading,previousDelta=first;
 for(let k=0;k<24;k++){step({right:1});const d=previous-q.heading;assert(d+1e-12>=previousDelta&&d<=GROUND_CHAPTER.yawRps*DT+1e-12);previous=q.heading;previousDelta=d;}
 assert(Math.abs(state.rate-1)<.0002);assert(Math.abs(previousDelta-GROUND_CHAPTER.yawRps*DT)<.00001);
 step({right:-1});assert(state.rate<1&&state.rate>0);assert(q.heading<previous);
 step({right:-1},25);assert(Math.abs(state.rate+1)<.0003);
 const h=q.heading;step({});assert(q.heading>h);step({},40);assert.equal(state.rate,0);
 const stable=q.heading;step({},120);assert(Math.abs(q.heading-stable)<1e-12);
 assert.deepEqual(q.offsetXZ,[0,0]);assert.equal(q.pads,0);assert(!JSON.stringify(m).includes('"rate":'));
 assert.equal(normalizeMission(m).astraGroundChapter.heading,q.heading);
 console.log({firstRate:first/DT,maxRate:previousDelta/DT,stable});
});
test('game turn envelope gives equal integrated heading across frame steps, cancels on landing and pad alignment',()=>{
 const angles=[];
 for(const dt of [1/60,1/30,.1]){
  const {q,state,step}=scenario();step({right:1},Math.round(1/dt),dt);step({},Math.round(1/dt),dt);assert.equal(state.rate,0);angles.push(q.heading);
 }
 for(const a of angles)assert(Math.abs(a+GROUND_CHAPTER.yawRps)<1e-9);
 const {m,q,state,step}=scenario();step({right:1},6);assert(state.rate>0);assert(groundCanAlign(m));
 assert(beginGroundPadAlign(m,{authorized:true}));step({},90);assert.equal(q.heading,0);assert.equal(state.rate,0);
 step({forward:-1},300);assert(groundLanded(m));assert.equal(q.pads,1);assert.equal(q.liftM,0);
 const q2=scenario();q2.step({right:1},6);assert(q2.state.rate>0);
 const prior=q2.q.heading;q2.step({forward:-1});assert.equal(q2.state.rate,0);assert(Math.abs(q2.q.heading-prior)<1e-12);
 assert.equal(stepAstraGroundChapter(q2.m,{right:1},DT,{authorized:false,turnState:q2.state}),false);assert.equal(q2.state.rate,0);
 const taps=scenario();taps.step({right:1},6);taps.step({right:-1},6);taps.step({},60);assert.equal(taps.state.rate,0);assert(Math.abs(taps.q.heading)<1e-9,'equal rapid opposing taps cancel after smooth settling');
});
