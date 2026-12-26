import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {OBJECTS,loadGuideModel,filterObjects} from '../src/field-guide-immersive-hab-v125.mjs';
import {OBJECTS as prior} from '../src/field-guide-immersive-v119.mjs';
const hab=OBJECTS.find(o=>o.id==='hab');
assert.equal(OBJECTS.length,prior.length);
assert.deepEqual(OBJECTS.filter(o=>o.id!=='hab'),prior.filter(o=>o.id!=='hab'));
assert.equal(filterObjects('MDRS').find(o=>o.id==='hab'),hab);
for(const opts of [{software:true,quality:'low'},{software:false,quality:'high'}]){
 const root=await loadGuideModel(hab,opts);assert(root.userData.habExteriorRepair);assert(root.getObjectByName('scan')&&!root.getObjectByName('scan').visible);assert(root.getObjectByName('wing').visible);assert(root.userData.astraHabitat.nodes.size===6);
 const source=await loadGuideModel(hab,{...opts,variant:'original'});assert(source.userData.archiveSource?.sourceOnly);assert(source.userData.archiveSource?.repaired===false);assert.equal(source.visible,true);assert(!source.userData.habExteriorRepair);assert(!source.getObjectByName('wing'));assert(source.children.every(o=>o.isMesh&&o.material?.name.startsWith('hab_')));
 let archiveTris=0,visibleTris=0;source.traverseVisible(o=>{if(o.geometry)archiveTris+=o.geometry.index.count/3});root.traverseVisible(o=>{if(o.geometry)visibleTris+=o.geometry.index.count/3});assert.equal(archiveTris,root.userData.habExteriorRepair.sourceTriangles);assert(visibleTris<archiveTris);
 const open=await loadGuideModel(hab,{...opts,variant:'interior'});assert(open.userData.habExteriorRepair);for(const d of open.userData.astraHabitat.nodes.values())assert(d.position.length()>0);
 const sb=new T.Box3().setFromObject(source).getSize(new T.Vector3());assert(sb.x>7&&sb.x<9);assert(sb.y>7&&sb.y<8);
 console.log(opts.quality,'gameplay',visibleTris,'original-only',archiveTris,'source dimensions',sb.toArray(),'hatches',open.userData.astraHabitat.nodes.size);
}
const scanner=await loadGuideModel(OBJECTS.find(o=>o.id==='scanner'),{software:true,quality:'low'});assert(scanner.userData.equipment);console.log('PASS 37 unaffected catalog, source-only original and repaired gameplay variants, scanner unchanged');
