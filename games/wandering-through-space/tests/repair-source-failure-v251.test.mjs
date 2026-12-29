import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';import {registerHooks} from 'node:module';
test('unavailable original patch source does not hide or replace the other original HAB supplies',async()=>{
 const hook=registerHooks({load(url,ctx,next){if(url.includes('/equip-patches-low-v110.mjs'))throw Error('controlled unavailable original source');return next(url,ctx);}});
 try{const {makeEquipmentFixtures,syncEquipmentFixtures}=await import('../src/equipment-props-material-v117.mjs');const {makeMission}=await import('../src/state-mars-v119.mjs');const {ensureSurface}=await import('../src/surface-physics-machinery-mars-v124.mjs');
 const root=await makeEquipmentFixtures(T,{software:true}),items=root.userData.items,m=ensureSurface(makeMission());m.surface.environment.patchPacks.hab=4;syncEquipmentFixtures(root,m);assert.equal(root.userData.patchSource,'unavailable');assert.equal(items.patches,null);assert(items.water.visible&&items.ration.visible&&items.med.visible&&items.tankL.visible);assert.equal(m.surface.environment.patchPacks.hab,4);assert(!root.getObjectByName('Astra / Repair patch pack'));
 }finally{hook.deregister();}
});
