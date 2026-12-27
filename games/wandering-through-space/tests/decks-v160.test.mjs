import test from 'node:test';
import assert from 'node:assert/strict';
import {makeMission,normalizeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {canWalkCarrier,carrierTarget,carrierAction,stepCarrierVisit} from '../src/carrier-state-v124-dock.mjs';
import {lifts,cabins,canStep,equip} from '../src/decks-state-v160.mjs';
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
test('crew passage returns to the native hatches and garage by walking, without a car-bay transfer',()=>{
 const m=fresh(),s=m.carrierVisit;Object.assign(s,{x:3.2,z:0,yaw:0});
 function walk(x,z){for(let i=0;i<1500;i++){const dx=x-s.x,dz=z-s.z;if(Math.hypot(dx,dz)<.025)return;s.yaw=Math.atan2(-dx,-dz);stepCarrierVisit(m,{forward:1},1/60);}assert.fail('blocked '+s.x+','+s.z);}
 function open(id){assert.equal(carrierTarget(m),id);assert.ok(carrierAction(m,id).ok);for(let i=0;i<60;i++)stepCarrierVisit(m,{},1/60);}
 walk(-6.6,0);open('Hatch_2');walk(-16.2,0);open('Hatch_1');walk(-18,0);walk(-18,4.1);walk(-29.3,4.1);walk(-29.3,5.3);open('Garage_Hatch');walk(-29.3,7.25);walk(-33.4,7.2);
 s.yaw=Math.atan2(-3.2,-2);
 assert.equal(carrierTarget(m),'board-hovercar');assert(carrierAction(m).ok);assert.equal(s.mode,'hover-launch');
});
