import test from 'node:test';
import assert from 'node:assert/strict';
import '../qa/node-gltf-shim.mjs';
import {fetchLocal} from '../qa/node-gltf-shim.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {makeExpeditionCargoWorld} from '../src/expedition-cargo-world-v303.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';
import {ensureSurface} from '../src/surface-physics-machinery-mars-v124.mjs';
import {cargoState,cargoAction} from '../src/expedition-cargo-state-v303.mjs';
import {loadNativeAstraHabitat} from '../src/astra-hab-native-material-v117.mjs';
import {makeEquipmentFixtures} from '../src/equipment-props-material-v117.mjs';
const check=async condition=>{for(let i=0;i<2000;i++){if(condition())return;await new Promise(r=>setTimeout(r,3));}throw Error('source lifecycle not settled');};
test('actual cassette source failure does not debit, late destroyed world cannot mount; new owner reuses verified original and disposes',async()=>{
 globalThis.fetch=fetchLocal;
 const hab=await loadNativeAstraHabitat({T,software:true,quality:'low'}),fixtures=await makeEquipmentFixtures(T,{software:true,quality:'low'});
 hab.add(fixtures);hab.userData.asset=true;hab.userData.equipmentFixtures=fixtures;
 class Base{
  constructor(){const m=this.m=ensureSurface(makeMission());m.vehicleControl={version:1,owner:'crew'};m.phase='surface';m.surface.habDeployed=true;m.surface.interior={kind:'hab',x:-24.85,z:1.40};this.settings={quality:'low'};this.software=true;this.hab=hab;this.disposed=false;}
  input(){return {}}cameraFrame(){} destroy(){this.disposed=true;}
 }
 const W=makeExpeditionCargoWorld(Base), a=new W(),original=JSON.stringify(a.m);let fetched=0,delayedResolve;
 globalThis.fetch=(url,...args)=>String(url).includes('reserve-cassette-low.glb')?(fetched++,Promise.resolve(new Response(null,{status:404}))):fetchLocal(url,...args);
 a.cameraFrame();await check(()=>a._expeditionCargoArt?.unavailable);
 assert.equal(fetched,1);assert.equal(a._expeditionCargoArt.root,null);assert.equal(JSON.stringify(a.m),original);assert(!cargoAction(a.m,'load',{sourceReady:false}).ok);assert.equal(JSON.stringify(a.m),original);a.destroy();
 globalThis.fetch=(url,...args)=>String(url).includes('reserve-cassette-low.glb')?(fetched++,new Promise(r=>{delayedResolve=()=>r(fetchLocal(url,...args));})):fetchLocal(url,...args);
 const b=new W();b.cameraFrame();await check(()=>delayedResolve);const children=hab.children.slice();b.destroy();delayedResolve();
 const c=new W(), before=JSON.stringify(c.m);c.cameraFrame();await check(()=>c._expeditionCargoArt?.root);
 const root=c._expeditionCargoArt.root;assert.equal(fetched,2);assert.equal(root.parent,hab);assert.equal(root.userData.reserveArt.tier,'low');assert.deepEqual(hab.children.filter(o=>o!==root),children);assert.equal(b._expeditionCargoArt,null);assert.equal(JSON.stringify(c.m),before);assert.deepEqual(cargoState(c.m),{stage:'empty',airSeconds:0,powerPoints:0});
 const disposed=new Set();root.traverse(o=>{if(o.isMesh){o.geometry.addEventListener('dispose',()=>disposed.add(o.geometry));for(const m of Array.isArray(o.material)?o.material:[o.material])m.addEventListener('dispose',()=>disposed.add(m));}});
 c.destroy();assert.equal(root.parent,null);assert(disposed.size>0);assert.deepEqual(hab.children,children);
 globalThis.fetch=fetchLocal;
});
