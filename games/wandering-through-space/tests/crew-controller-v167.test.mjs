import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {bindDecks} from '../src/decks-v160.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {carrierLook,stepCarrierVisit} from '../src/carrier-state-v124-dock.mjs';
import {rememberCrewLocation,readCrewLocation,canStep,cabins} from '../src/decks-state-v160.mjs';
const near=(a,b,tolerance=1e-9)=>assert.ok(Math.abs(a-b)<tolerance,`${a} != ${b}`);
const fresh=()=>initializeAstraStart({...makeMission(),pendingAstraStart:true});
async function environment(run){
 const previous=globalThis.document;
 const lock={id:'world-host'};
 globalThis.document={hidden:false,pointerLockElement:lock,getElementById(){return null;},exitPointerLock(){assert.fail('crew must retain native pointer lock');},createElement(){return {getContext(){return {fillText(){},fillRect(){}};}};}};
 const worlds=[];
 async function make(pose=null){
  const m=fresh();Object.assign(m.carrierVisit,{x:3.2,z:-.8,yaw:0,pitch:0});if(pose)rememberCrewLocation(m,pose);
  const nativeScene=new T.Scene(),deck=new T.Group(),shadow=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial());nativeScene.add(deck,shadow);
  const w={m,root:{hidden:false},settings:{sensitivity:1.7,invertY:true},handlers:new AbortController(),scene:new T.Scene(),camera:new T.PerspectiveCamera(),player:new T.Group(),_carrierView:{scene:nativeScene,deck,shadow},overlay:null,keys:new Set(['KeyW']),keyboardKeys:new Set(['KeyW']),holdPointers:new Map(),touch:{forward:1,right:0},joystick:{id:19},crewPassageClearance:.846,
   updateHUD(){},release(){assert.fail('crew must retain native inputs');},toggle(){assert.fail('crew walking is not an overlay');},listen(){assert.fail('crew must not install separate input handlers');},returnCrewBridge(p){Object.assign(m.carrierVisit,{x:p.x,z:p.z,yaw:p.yaw,pitch:p.pitch});},viewCrewPassage(){},input(){return {forward:this.touch.forward,right:this.touch.right};}};
  nativeScene.add(w.camera,w.player);worlds.push(w);const controller=bindDecks(w);await Promise.resolve();return {w,c:controller};
 }
 try{await run(make,lock);}finally{for(const w of worlds)w.handlers.abort();if(previous)globalThis.document=previous;else delete globalThis.document;}
}
const hall={area:'hall',index:0,room:0,x:0,z:0,yaw:.73,pitch:-.22};

test('crew movement matches native carrier pace, diagonals, stance and ignored sprint/jump inputs',async()=>environment(async make=>{
 for(const stance of ['stand','crouch','prone']){
  const {w,c}=await make(hall),native=fresh(),start=c.view.pose;
  w.m.player.stance=native.player.stance=stance;Object.assign(native.carrierVisit,{x:3.2,z:0,yaw:start.yaw,pitch:start.pitch});
  const before={x:native.carrierVisit.x,z:native.carrierVisit.z},input={forward:.4,right:-.7,sprint:true,jump:true};
  for(let i=0;i<24;i++){const result=c.step(input,1/60);stepCarrierVisit(native,input,1/60);assert.ok(result.distanceM<=1.45/60+1e-9);}
  near(c.view.pose.x-start.x,native.carrierVisit.x-before.x);near(c.view.pose.z-start.z,native.carrierVisit.z-before.z);
  near(w.m.player.bodyYawRad,native.player.bodyYawRad);near(w.m.player.yawRad,c.view.pose.yaw);near(w.m.player.pitchRad,c.view.pose.pitch);
  assert.equal(w.overlay,null);assert.deepEqual(w.m.carrierVisit.x,3.2);assert.deepEqual(w.m.carrierVisit.z,-.8);
 }
}));

test('normal carrier look sensitivity, inversion, wrapping and full pitch range remain saved',async()=>environment(async make=>{
 const {w,c}=await make(hall),native=fresh();Object.assign(native.carrierVisit,{yaw:c.view.pose.yaw,pitch:c.view.pose.pitch});
 for(const [dx,dy] of [[25,-18],[10000,30000],[-12412,-30000],[NaN,10],[0,0]]){
  carrierLook(native,dx,dy,w.settings);c.look(dx,dy);
  near(c.view.pose.yaw,native.carrierVisit.yaw);near(c.view.pose.pitch,native.carrierVisit.pitch);
  assert.ok(readCrewLocation(w.m));near(readCrewLocation(w.m).pitch,native.carrierVisit.pitch);
 }
 near(w.m.carrierVisit.yaw,0);near(w.m.carrierVisit.pitch,0);
}));

test('held input and pointer lock survive entry/exit; centering and reversing use current native input',async()=>environment(async(make,lock)=>{
 const {w,c}=await make(),keys=w.keys,touch=w.touch,joystick=w.joystick;w.m.player.stance='crouch';
 assert.equal(w.enterCrewDeck({x:3.2,z:-.86,yaw:0,pitch:.3}),true);
 assert.equal(c.active,true);assert.equal(w.keys,keys);assert.equal(w.touch,touch);assert.equal(w.joystick,joystick);assert.equal(document.pointerLockElement,lock);
 for(let i=0;i<20;i++)c.step(w.input(),1/60);
 touch.forward=0;const stopped={...c.view.pose};for(let i=0;i<20;i++)c.step(w.input(),1/60);assert.deepEqual(c.view.pose,stopped);
 touch.forward=-1;for(let i=0;i<60&&c.active;i++)c.step(w.input(),1/60);
 assert.equal(c.active,false);assert.equal(w.overlay,null);assert.equal(w.m.player.stance,'crouch');assert.equal(w.keys,keys);assert.equal(w.touch,touch);assert.equal(w.joystick,joystick);assert.equal(document.pointerLockElement,lock);
 assert.ok(w.m.carrierVisit.z>-.85&&w.m.carrierVisit.z<-.83);near(w.m.carrierVisit.yaw,0);near(w.m.carrierVisit.pitch,.3);assert.equal(readCrewLocation(w.m),null);
 assert.equal(w._carrierView.deck.parent,w._carrierView.scene);
}));

test('all 100 suites cross into their gallery and back with continuous position and held direction',async()=>environment(async make=>{
 for(let index=0;index<4;index++)for(const cabin of cabins(index)){
  const {w,c}=await make({area:'suite',index,room:cabin.room,x:0,z:3.1,yaw:Math.PI,pitch:.31});
  const initial=c.view.pose;
  for(const [input,from,to] of [[{forward:1},'suite','corridor'],[{forward:-1},'corridor','suite']]){
   for(let i=0;i<120&&w.m.crewLocation.area===from;i++){
    const before=c.view.pose;c.step(input,1/60);const after=c.view.pose;
    assert.ok(Math.hypot(after.x-before.x,after.z-before.z)<=1.45/60+1e-9);near(after.y,before.y);near(after.yaw,initial.yaw);near(after.pitch,.31);
   }
   assert.equal(w.m.crewLocation.area,to,'suite '+cabin.room);assert.equal(w.m.crewLocation.index,index);
  }
  assert.equal(w.m.crewLocation.room,cabin.room);assert.equal(w.overlay,null);assert.ok(readCrewLocation(w.m));c.close(null,true);
 }
}));

test('shared avatar, camera attachments and foot shadow survive compartment streaming and disposal',async()=>environment(async make=>{
 const {w,c}=await make({area:'suite',index:3,room:100,x:0,z:3.1,yaw:Math.PI,pitch:0});
 const attached=[new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial()),new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial()),w._carrierView.shadow];
 w.player.add(attached[0]);w.camera.add(attached[1]);let disposed=0;
 for(const o of attached){o.geometry.addEventListener('dispose',()=>disposed++);o.material.addEventListener('dispose',()=>disposed++);}
 c.scene.add(w.player,w.camera,w._carrierView.shadow);
 for(let i=0;i<120&&w.m.crewLocation.area==='suite';i++)c.step({forward:1},1/60);
 assert.equal(w.m.crewLocation.area,'corridor');assert.equal(disposed,0);
 for(const o of [w.camera,w.player,w._carrierView.shadow])assert.equal(o.parent,w._carrierView.scene);
 c.scene.add(w.player,w.camera,w._carrierView.shadow);c.close(null,true);
 assert.equal(disposed,0);for(const o of [w.camera,w.player,w._carrierView.shadow])assert.equal(o.parent,w._carrierView.scene);assert.ok(readCrewLocation(w.m));
}));

test('moving lifts keep walking and look live; pause freezes lift progression and saves the same pose',async()=>environment(async make=>{
 const saved={area:'lift',index:4,room:0,x:0,z:0,yaw:0,pitch:.12,lift:{version:1,from:'lower',phase:'moving',progress:.25,door:0}};
 const {w,c}=await make(saved),before=c.view.pose,clock=w.m.elapsedSimulationSeconds;
 const stationary=c.step({},1/60);near(stationary.distanceM,0);near(stationary.speedMps,0);assert.ok(stationary.verticalMps>0);near(c.view.pose.x,before.x);near(c.view.pose.z,before.z);
 c.look(12,-7);const heading=c.view.pose.yaw,walking=c.step({right:1},1/60);
 near(walking.distanceM,1.45/60);assert.ok(walking.verticalMps>0);near(c.view.pose.yaw,heading);assert.equal(w.m.crewLocation.lift.phase,'moving');
 const snapshot=structuredClone(w.m.crewLocation);w.overlay='inventory';for(let i=0;i<60;i++)c.step({forward:1},1/60);c.look(20,30);
 assert.deepEqual(w.m.crewLocation,snapshot);assert.equal(w.m.elapsedSimulationSeconds,clock);w.overlay=null;
 const resumed=readCrewLocation(w.m);assert.ok(resumed);assert.ok(canStep(resumed.area,resumed.x,resumed.z,resumed.index,resumed.room,resumed.lift));
 const next=await make(resumed);assert.deepEqual(next.w.m.crewLocation,snapshot);near(next.c.view.pose.y,c.view.pose.y);near(next.c.view.pose.yaw,c.view.pose.yaw);
}));

test('pending source gait distance transfers once at both portal directions without modifying audio totals',async()=>environment(async make=>{
 const {w,c}=await make();w._carrierDistance=.06;w._carrierSpeed=1.45;w._deckAudioFrame={distanceM:.06};
 w.enterCrewDeck({x:3.2,z:-.86,yaw:0,pitch:0});near(c.view.distanceM,.06);near(w._carrierDistance,0);
 let walked=0;for(let i=0;i<2;i++)walked+=c.step({forward:1},1/60).distanceM;
 for(let i=0;i<10&&c.active;i++)walked+=c.step({forward:-1},1/60).distanceM;
 assert.equal(c.active,false);near(w._carrierDistance,.06+walked);near(w._carrierSpeed,1.45);near(w._deckAudioFrame.distanceM,.06);
}));
