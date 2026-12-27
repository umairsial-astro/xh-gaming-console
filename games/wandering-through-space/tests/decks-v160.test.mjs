import test from 'node:test';
import assert from 'node:assert/strict';
import {makeMission,normalizeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {canWalkCarrier,carrierTarget,carrierAction} from '../src/carrier-state-v124-dock.mjs';
import {lifts,cabins,canStep,transfer,equip} from '../src/decks-state-v160.mjs';
import {bridgePilotAt} from '../src/vehicle-control-owner-v127.mjs';
const fresh=()=>initializeAstraStart({...makeMission(),pendingAstraStart:true});
test('four distinct lifts and all 100 room thresholds are reachable',()=>{
 const ids=[];
 for(const [i,l] of lifts.entries()){
  assert(canStep('hall',l.x,l.z*.76));
  for(const c of cabins(i)){
   assert(canStep('corridor',c.x*.6,c.z));ids.push(c.room);
  }
 }
 assert.deepEqual(ids,Array.from({length:100},(_,i)=>i+1));
 assert(canStep('suite',0,-2));assert(!canStep('suite',0,-3));assert(!canStep('suite',-3,-1));
});
test('each kit is finite across saved missions and restores wearable systems',()=>{
 const m=fresh();Object.assign(m.player,{suitPercent:10,helmetPercent:20,oxygenPercent:25});
 assert(!equip(m,101));assert(equip(m,100));
 assert.equal(m.player.suitPercent,100);assert.equal(m.player.helmetPercent,100);assert.equal(m.player.oxygenPercent,100);
 const loaded=normalizeMission(m);assert.equal(loaded.player.crewSuit,100);assert(!equip(loaded,100));
});
test('hall doors lead to native bridge and boardable hovercar',()=>{
 const m=fresh();
 transfer(m,false);assert(bridgePilotAt(m));assert(canWalkCarrier(m.carrierVisit,m.carrierVisit.x,m.carrierVisit.z));
 transfer(m,true);assert(canWalkCarrier(m.carrierVisit,m.carrierVisit.x,m.carrierVisit.z));
 assert.equal(carrierTarget(m),'board-hovercar');assert(carrierAction(m).ok);
 assert.equal(m.carrierVisit.mode,'hover-launch');
});
