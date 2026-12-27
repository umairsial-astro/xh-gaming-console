import assert from 'node:assert/strict';
import test from 'node:test';
import {Group} from '../vendor/three/three.module.min.js';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {carrierAction,carrierTarget,stepCarrierVisit,canWalkCarrier} from '../src/carrier-state-v124-dock.mjs';
import {bindPassage,HALL_PORT} from '../src/bridge-passage-v166.mjs';

function system(){
 const m=initializeAstraStart({...makeMission(),pendingAstraStart:true});
 const deck=new Group();
 const w={m,_carrierView:{deck},overlay:null,crewDeck:{active:false},visits:0,enterCrewDeck(){this.crewDeck.active=true;this.visits++;}};
 bindPassage(w);
 const s=m.carrierVisit;
 function tick(input={}){
  stepCarrierVisit(m,input,1/60);w.stepPassage(1/60,input);
 }
 function walk(x,z){
  for(let i=0;i<1000;i++){
   const dx=x-s.x,dz=z-s.z;
   if(Math.hypot(dx,dz)<.025)return;
   s.yaw=Math.atan2(-dx,-dz);
   tick({forward:1});
  }
  assert.fail('blocked near '+[s.x,s.z]);
 }
 return {m,s,w,deck,tick,walk};
}

test('walk from native pilot spawn via the actual Hatch_3 into the central hall and return',()=>{
 const {m,s,w,deck,tick,walk}=system();
 const anchor=structuredClone(m.spaceTravel.anchor);
 walk(11.2,0);walk(8.2,0);
 assert.equal(carrierTarget(m),'Hatch_3');
 assert.ok(carrierAction(m,'Hatch_3').ok);
 for(let i=0;i<60;i++)tick();
 assert.equal(s.doorProgress.Hatch_3,1);
 const left=deck.getObjectByName('Crew port left');
 assert.equal(left.position.x,HALL_PORT.x-HALL_PORT.halfWidth/2);
 walk(HALL_PORT.x,0);
 assert.equal(w.visits,0);
 assert.ok(left.position.x<HALL_PORT.x-1.28);
 s.yaw=0;
 for(let i=0;i<90&&!w.crewDeck.active;i++)tick({forward:1});
 assert.equal(w.visits,1);
 assert.equal(w.crewDeck.active,true);assert.equal(w.overlay,null);
 w.stepPassage(1/60,{forward:1});assert.equal(w.visits,1);
 Object.assign(m.player,{stance:'crouch',bodyYawRad:.62});
 w.returnCrewBridge();w.crewDeck.active=false;
 assert.equal(s.x,HALL_PORT.x);assert.equal(s.yaw,Math.PI);
 assert.equal(m.player.stance,'crouch');assert.equal(m.player.bodyYawRad,.62);
 assert.ok(canWalkCarrier(s,s.x,s.z));
 walk(s.x,0);walk(8.2,0);
 assert.equal(left.position.x,HALL_PORT.x-HALL_PORT.halfWidth/2);
 assert.equal(w.visits,1);
 assert.deepEqual(m.spaceTravel.anchor,anchor);
});

test('closed leaves and jambs stop the capsule, crossing along the docking aisle never transfers',()=>{
 const {s,w,deck,tick,walk}=system();
 Object.assign(s,{x:HALL_PORT.x,z:.8,yaw:0});
 tick();
 s.z=-.65;tick({forward:1});
 assert.ok(s.z>=HALL_PORT.leaf+.32);
 for(let i=0;i<60;i++)tick();
 assert.equal(w.visits,0);
 s.z=-1.04;tick();
 assert.equal(w.visits,0);
 s.x+=.73;
 tick({forward:1});
 assert.ok(s.z>=-.36);
 walk(6.7,0);walk(-6.6,0);
 assert.equal(w.visits,0);
 assert.equal(deck.children.length,1);
});
