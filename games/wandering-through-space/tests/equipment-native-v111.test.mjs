import * as T from '../vendor/three/three.module.min.js';
import assert from 'node:assert/strict';
import {loadEquipment,META,socketMatrix,socketPlace,scannerReading,updateScanner} from '../src/astra-equipment-v110.mjs';
import {makeEquipmentFixtures} from '../src/equipment-props-v110.mjs';
let total=0,models=0,maxError=0;
for(const id of Object.keys(META))for(const quality of ['low','high']){
 const m=await loadEquipment(id,{T,quality,software:false});const box=new T.Box3().setFromObject(m),b=META[id].lods[quality];let error=Math.max(...box.min.toArray().map((v,i)=>Math.abs(v-b.min[i])),...box.max.toArray().map((v,i)=>Math.abs(v-b.max[i])));
 // Static illustrative scanner labels and graph intentionally stripped; body extents should remain identical.
 maxError=Math.max(maxError,error);assert(error<.004,id+' '+quality+' bounds '+error);models++;total+=m.userData.equipment.triangles;
 if(id==='scanner'){assert(m.userData.equipment.excludedIllustrativeReadouts.length>0);assert.deepEqual(m.userData.readings,['MODEL PREVIEW','NO LIVE DATA','—','—']);updateScanner(m,{temperatureK:245,pressurePa:723,oxygen:64});assert.deepEqual(m.userData.readings,['LOCAL / SIM','245 K','723 Pa','SUIT O₂ 64%']);}
 const target=new T.Matrix4().makeRotationY(.45).setPosition(1,2,3);socketPlace(T,m,META[id].markers.GRIP,target);m.updateMatrix();const actual=m.matrix.clone().multiply(socketMatrix(T,META[id].markers.GRIP));assert(actual.elements.every((v,i)=>Math.abs(v-target.elements[i])<1e-5));
}
const fixture=await makeEquipmentFixtures(T,{software:true}),bbox=new T.Box3().setFromObject(fixture);assert.equal(fixture.children.length,2);assert.equal(fixture.userData.items.med.parent,fixture.children[0]);assert(bbox.min.x<-32);console.log(JSON.stringify({models,total,maxError,fixture:fixture.children.map(c=>c.name)}));
