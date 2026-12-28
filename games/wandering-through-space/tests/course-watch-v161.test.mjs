import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceCourse} from '../src/astra-terminal-v160.mjs';
import {startFlight,engage} from '../src/navigation-flight-v160.mjs';
import {BODIES,positionKm} from '../src/cosmos-data-v160.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {makeMission,saveSlot,loadSlot} from '../src/state-mars-v119.mjs';

const mars=BODIES.find(b=>b.id==='mars');
const walk={forward:1,right:.5,sprint:true};
function crew(){
 const m=initializeAstraStart({...makeMission(),pendingAstraStart:true});
 const f=m.astraNavigation=startFlight(mars,positionKm(mars.id));
 engage(f,BODIES[0],positionKm(BODIES[0].id));
 const notices=[];
 return {m,notices,root:{hidden:false},overlay:null,crewDeck:{active:true},activeAstra:()=>false,onNotice:msg=>notices.push(msg)};
}

test('crew walking advances autopilot without taking control, pilot thrust cancels it',()=>{
 const w=crew(),f=w.m.astraNavigation;
 advanceCourse(w,walk,.05);
 assert.equal(f.route?.t,.05);
 assert.equal(f.boost,true);
 w.crewDeck.active=false;
 advanceCourse(w,walk,.05);
 assert.equal(f.route?.t,.10);
 w.activeAstra=()=>true;
 advanceCourse(w,{jump:true},.05);
 assert.equal(f.route,null);
 assert.equal(f.lock,null);
 assert.equal(w.notices.length,1);
});

test('genuine pause and other screens freeze the course; flight computer uses its one world-owned step',()=>{
 const w=crew(),original=structuredClone(w.m.astraNavigation);
 for(const overlay of ['inventory','map','pause']){
  advanceCourse({...w,overlay},walk,.05);
  assert.deepEqual(w.m.astraNavigation,original,overlay);
 }
 advanceCourse({...w,root:{hidden:true}},walk,.05);
 advanceCourse({...w,disposed:true},walk,.05);
 const descriptor=Object.getOwnPropertyDescriptor(globalThis,'document');
 try{
  Object.defineProperty(globalThis,'document',{configurable:true,value:{hidden:true}});
  for(const active of [false,true])advanceCourse({...w,crewDeck:{active}},walk,.05);
 }finally{
  if(descriptor)Object.defineProperty(globalThis,'document',descriptor);
  else delete globalThis.document;
 }
 assert.deepEqual(w.m.astraNavigation,original);
 assert.equal(w.notices.length,0);
 advanceCourse(w,walk,.05);
 assert.equal(w.m.astraNavigation.route.t,.05);
 const old=structuredClone(w.m.astraNavigation),before=w.m.astraWorldPose;
 w.activeAstra=()=>true;advanceCourse({...w,overlay:'navigation'},walk,.05);
 assert.equal(w.m.astraNavigation.route.t,.10,'navigation remains live while walking keys cannot cancel');
 assert.ok(w.m.astraNavigation.coveredKm>old.coveredKm);
 assert.notDeepEqual(w.m.astraWorldPose.positionKm,before.positionKm);
 assert.equal(w.notices.length,0);
});

test('each catalog route survives a mid-flight save and arrives once during a crew walk',()=>{
 const w=crew(),anchor=structuredClone(w.m.spaceTravel.anchor);
 const slots=new Map(),store={getItem:key=>slots.get(key)??null,setItem:(key,value)=>slots.set(key,value)};
 assert.ok(BODIES.length>=70);
 for(const b of BODIES){
  const f=w.m.astraNavigation;
  engage(f,b,positionKm(b.id));
  w.notices.length=0;
  for(let i=0;i<10;i++)advanceCourse(w,walk,.05);
  assert.ok(f.route?.t>0,b.id);
  assert.ok(saveSlot(store,1,w.m,{overwrite:true}).ok,b.id);
  w.m=loadSlot(store,1).mission;
  const restored=w.m.astraNavigation;
  assert.deepEqual(restored.route,f.route,b.id);
  for(let i=0;i<680&&restored.route;i++)advanceCourse(w,walk,.05);
  assert.equal(restored.lock,b.id,b.id);
  assert.equal(restored.boost,false,b.id);
  assert.deepEqual(restored.velocity,[0,0,0],b.id);
  for(let i=0;i<3;i++)advanceCourse(w,walk,.05);
  assert.equal(w.notices.length,1,b.id);
  assert.ok(w.notices[0].includes(b.name),b.id);
  assert.deepEqual(w.m.spaceTravel.anchor,anchor,b.id);
 }
});

import {bearing,watchSnapshot,rangeLabel} from '../src/course-watch-v161.mjs';
test('bearings follow the ship, independent of the walking camera',()=>{
 const approx=(actual,want)=>actual.forEach((x,i)=>assert.ok(Math.abs(x-want[i])<1e-8));
 approx(bearing([0,0,-1],0,0),[0,0]);
 approx(bearing([1,0,0],0,0),[.5,0]);
 approx(bearing([0,1,0],0,0),[0,-.5]);
 approx(bearing([1,0,0],Math.PI/2,0),[0,0]);
 approx(bearing([0,1,0],0,Math.PI/2),[0,0]);
 approx(bearing([0,0,1],0,0),[0,1]);
});
test('deck watch refreshes moving contacts, follows a hold and hides without a valid course',()=>{
 const w=crew(),f=w.m.astraNavigation,now=Date.now();
 const a=watchSnapshot(f,now),b=watchSnapshot(f,now+3600000);
 assert.equal(a.rows.length,BODIES.length);
 assert.equal(a.selected.body.id,f.target);
 assert.notDeepEqual(a.rows.find(x=>x.body===mars).delta,b.rows.find(x=>x.body===mars).delta);
 assert.equal(a.progress,0);
 assert.equal(watchSnapshot({...f,route:{...f.route,duration:0}},now),null);
 assert.equal(watchSnapshot(undefined,now),null);
 assert.equal(watchSnapshot({...f,route:null},now),null);
 while(f.route)advanceCourse(w,walk,.05);
 const at=watchSnapshot(f,Date.now());
 assert.equal(at.progress,1);assert.equal(at.phase,'Station keeping');
 assert.equal(rangeLabel(149597870.7),'1.000 AU');
 assert.equal(rangeLabel(1234),'1,234 km');
});
