import test from 'node:test';
import assert from 'node:assert/strict';
import {makeMission,saveSlot,loadSlot} from '../src/state-mars-v119.mjs';
import {captureMissionRecovery,readMissionRecovery} from '../src/mission-recovery-v150.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {readCrewLocation,rememberCrewLocation,equip} from '../src/decks-state-v160.mjs';
import {startFlight,engage,step} from '../src/navigation-flight-v160.mjs';
import {BODIES,positionKm} from '../src/cosmos-data-v160.mjs';

const fresh=()=>initializeAstraStart({...makeMission(),pendingAstraStart:true});
const hall={area:'hall',index:0,room:0,x:-8.25,z:5.5,yaw:.75,pitch:-.45};
const suite={area:'suite',index:3,room:100,x:.6,z:-1.9,yaw:-.25,pitch:.62};

test('manual slots and interrupted-session recovery preserve all 105 compartments and the in-flight mission',()=>{
 const data=new Map();
 const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 const m=fresh(),now=Date.UTC(2026,11,27);
 const body=id=>BODIES.find(b=>b.id===id),get=id=>positionKm(id,now);
 const f=m.astraNavigation=startFlight(body('mars'),get('mars'));
 engage(f,body('earth'),get('earth'));
 step(f,.1,get,new Set());
 const flight=structuredClone(f),anchor=structuredClone(m.spaceTravel.anchor);
 assert.ok(flight.route.t>0);
 assert.ok(equip(m,100));
 const poses=[hall];
 for(let index=0;index<4;index++){
  poses.push({...hall,area:'corridor',index,x:-1.6,z:36-index*6});
  for(let i=1;i<=25;i++)poses.push({...suite,index,room:index*25+i});
 }
 for(const pose of poses){
  const tag=pose.area+' '+pose.index+' '+pose.room;
  rememberCrewLocation(m,pose);
  assert.deepEqual(m.crewLocation,{version:1,...pose},tag);
  assert.ok(saveSlot(storage,2,m,{overwrite:true}).ok,tag);
  assert.ok(captureMissionRecovery(storage,m,true,now),tag);
  rememberCrewLocation(m,null);
  assert.ok(!Object.hasOwn(m,'crewLocation'),tag);
  for(const restored of [loadSlot(storage,2).mission,readMissionRecovery(storage,now+500).mission]){
   assert.deepEqual(readCrewLocation(restored),pose,tag);
   assert.deepEqual(restored.spaceTravel.anchor,anchor,tag);
   assert.deepEqual(restored.astraNavigation,flight,tag);
   assert.equal(restored.player.crewSuit,100,tag);
   assert.equal(equip(restored,100),false,tag);
  }
 }
});

test('older saves and damaged crew positions fall back without entering blocked geometry',()=>{
 const m=fresh();
 assert.equal(readCrewLocation(m),null);
 for(const patch of [
  {area:'hangar'},{version:2},{index:-1},{index:4},{index:2.5},{index:0},
  {room:0},{room:101},{room:99.5},{room:75},{x:'1'},{z:null},{x:Infinity},
  {x:-2,z:.1},{x:2.9,z:.3},{z:-3},{yaw:NaN},{yaw:Infinity},{pitch:-1.281},{pitch:1.281},
  {...hall,x:13},{...hall,z:-10},{...hall,area:'corridor',x:2.1},
  {...hall,area:'corridor',x:1,z:40}
 ]){
  m.crewLocation={version:1,...suite,...patch};
  assert.equal(readCrewLocation(m),null,JSON.stringify(patch));
 }
 m.crewLocation={version:1,...suite,unused:'ignore'};
 assert.deepEqual(readCrewLocation(m),suite);
});

test('a stored crew position cannot displace pilot or hovercar control',()=>{
 const m=fresh();
 rememberCrewLocation(m,suite);
 assert.deepEqual(readCrewLocation(m),suite);
 m.astraFlight={...m.astraFlight,active:true};
 assert.equal(readCrewLocation(m),null);
 m.astraFlight.active=false;
 for(const mode of ['hover-launch','hover-flight','hover-return']){
  m.carrierVisit.mode=mode;
  m.crewLocation={version:1,...suite};
  assert.equal(readCrewLocation(m),null,mode);
 }
});
