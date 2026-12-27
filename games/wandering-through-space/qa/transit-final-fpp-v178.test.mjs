import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';
import {loadUserAstronaut} from '../src/antropik-motion-v113.mjs';
import {readFile} from 'node:fs/promises';
// Recreate prior final-frame behavior from the active exact source, removing
// only the correction call; all rig and camera code stays identical.
const moduleUrl=new URL('../src/surface-fpp-grip-mixin-v119.mjs',import.meta.url);
const source=(await readFile(moduleUrl,'utf8')).replace(" if(carrierWalk&&visit.mode==='carrier')alignCarrierTransitSourceEye(root,cam,visit);","");
const baselineSource=source.replace(/from '([^']+)'/g,(_,spec)=>"from '"+new URL(spec,moduleUrl).href+"'");
const {frameSourceHelmet:baseline}=await import('data:text/javascript;base64,'+Buffer.from(baselineSource).toString('base64'));
import {frameSourceHelmet as candidate} from '../src/surface-fpp-grip-mixin-v119.mjs';
import {astronautEyeLocal} from '../src/astronaut-fpp-v117.mjs';
import {canWalkCarrier} from '../src/carrier-state-v124-dock.mjs';
import {loadTransit,ray} from './measure-transit.mjs';
const owner={mode:'carrier-walk',owner:'crew'},doorProgress={Hatch_1:1,Hatch_2:1,Hatch_3:1,Garage_Hatch:1};
const eps=1e-7;
async function world(stance,z,x=-6.5){const s=new T.Scene(),player=await loadUserAstronaut({software:true}),camera=new T.PerspectiveCamera(69,1.5,.045,700);s.add(player,camera);const m={player:{stance},surface:{grounded:true},carrierVisit:{mode:'carrier',x,z,yaw:-Math.PI/2,pitch:0,stairs:0,doorProgress:structuredClone(doorProgress)},vehicleControl:structuredClone(owner)};return {m,scene:s,player,camera,settings:{camera:'first-person'},_carrierView:{scene:s},_carrierDistance:0,_carrierSpeed:0,bodyYaw:-Math.PI/2,stage:{host:{dataset:{}}},gaitInput:()=>({stance,grounded:true,speed:0,dt:.20}),input:()=>({})}}
function step(w,fn){const v=w.m.carrierVisit;w.player.position.set(v.x,0,v.z);w.player.rotation.y=Math.PI/2;w.camera.position.set(v.x,1.61,Math.max(-.72,Math.min(.72,v.z)));w.camera.lookAt(w.camera.position.clone().add(new T.Vector3(1,0,0)));assert.ok(fn(w,0,{},0));}
test('final original Antropik helmet stage cannot overwrite the source aisle safety eye',async()=>{const low=await loadTransit('low'),high=await loadTransit('high');let worst=Infinity,oldBehind=0,comparisons=[];
 for(const stance of ['stand','crouch','prone'])for(const z of [-1.21,1.21]){const a=await world(stance,z),b=await world(stance,z);assert.equal(a.player.userData.userRig.global.length,71);assert.ok(a.player.userData.userRig.astraMotion);const before=JSON.stringify(b.m);assert.ok(canWalkCarrier(b.m.carrierVisit,-6.5,z));
  for(let frame=0;frame<(stance==='prone'?60:20);frame++){step(a,baseline);step(b,candidate);assert.equal(JSON.stringify(b.m),before);assert.ok(Math.abs(b.camera.position.z)<=.72+eps);assert.ok(a.camera.quaternion.angleTo(b.camera.quaternion)<1e-6);assert.ok(Math.abs(a.camera.position.y-b.camera.position.y)<eps);assert.ok(Math.abs(a.camera.position.x-b.camera.position.x)<eps);
   const aLocal=a.player.worldToLocal(a.camera.getWorldPosition(new T.Vector3())),bLocal=b.player.worldToLocal(b.camera.getWorldPosition(new T.Vector3()));assert.ok(aLocal.distanceTo(bLocal)<1e-6);assert.ok(bLocal.distanceTo(astronautEyeLocal(b.player))<1e-6);assert.equal(b.player.userData.astraFPP.headAligned,true);
   const [x,y,bz]=b.camera.position.toArray();for(const g of [low,high]){const sign=Math.sign(z),h=ray(g,x,y,0,sign);if(!h)continue;worst=Math.min(worst,h.distance-Math.abs(bz));assert.ok(h.distance-Math.abs(bz)>.08);if(h.distance<Math.abs(a.camera.position.z))oldBehind++;}
  }
  comparisons.push({stance,sign:Math.sign(z),old:a.camera.position.toArray(),fixed:b.camera.position.toArray(),clip:b.player.userData.motionClip});
 }
 assert.ok(oldBehind>0);console.log(JSON.stringify({oldBehind,worstActualEyeClearanceM:worst,comparisons})) ;
});
test('actual final source wrapper leaves centre, nontransit, third-person and other carrier-mode eyes unchanged',async()=>{
 for(const [x,z,mode]of [[0,0,'carrier'],[-12,1.21,'carrier'],[-30.2,7.25,'carrier'],[0,1.21,'ship-cabin']]){const a=await world('stand',z,x),b=await world('stand',z,x);a.m.carrierVisit.mode=b.m.carrierVisit.mode=mode;step(a,baseline);step(b,candidate);assert.ok(a.camera.position.distanceTo(b.camera.position)<1e-7);assert.ok(a.player.position.distanceTo(b.player.position)<1e-7)}
 const w=await world('stand',1.21);w.settings.camera='third-person';const before=w.player.position.clone();assert.equal(candidate(w,0,{},0),false);assert.ok(before.distanceTo(w.player.position)<1e-7);
});
