import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {field} from '../src/region-fields-v164.mjs';
import {BODIES} from '../src/cosmos-data-v160.mjs';

function sample(id){
 let n=1729;
 const group=new T.Group();
 field({id},group,()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296));
 return group;
}

test('survey samples are deterministic and animate without rewriting instance buffers',()=>{
 for(const b of BODIES.filter(b=>b.region)){
  const a=sample(b.id),copy=sample(b.id);
  assert.equal(a.children.length,3);
  a.update(0);
  a.update(31000);
  for(const [i,m] of a.children.entries()){
   assert.ok(m.isInstancedMesh&&m.count<=300);
   assert.notEqual(m.rotation.y,0);
   assert.deepEqual(m.instanceMatrix.array,copy.children[i].instanceMatrix.array);
   assert.deepEqual(m.instanceColor.array,copy.children[i].instanceColor.array);
   const matrix=new T.Matrix4();
   for(let k=0;k<m.count;k++){
    m.getMatrixAt(k,matrix);
    assert.ok(matrix.determinant()>0);
    const p=new T.Vector3().setFromMatrixPosition(matrix);
    assert.ok(p.length()<1.1);
    if(b.id==='main-belt')assert.ok(Math.hypot(p.x,p.z)>.4&&Math.abs(p.y)<.08);
   }
  }
 }
});

test('mirrored Trojan swarms stay compact, Kuiper is inclined and Oort spans both poles',()=>{
 const l4=sample('trojans-l4'),l5=sample('trojans-l5');
 for(let t=0;t<600000;t+=10000){
  l4.update(t);l5.update(t);
  l4.children.forEach((m,i)=>{
   assert.equal(m.rotation.y,-l5.children[i].rotation.y);
   assert.ok(Math.abs(m.rotation.y)<=.13);
  });
 }
 const kuiper=sample('kuiper').children;
 assert.ok(kuiper[2].rotation.x-kuiper[0].rotation.x>.4);
 const y=Array.from(sample('oort').children[2].instanceMatrix.array).filter((_,i)=>i%16===13);
 assert.ok(Math.min(...y)<-.8&&Math.max(...y)>.8);
});
