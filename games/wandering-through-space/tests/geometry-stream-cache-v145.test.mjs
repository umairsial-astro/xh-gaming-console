import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';import{MarsGeometryCache}from'../src/mars-stream-geometry-cache-v145.mjs';
test('Detached geometry cache bounded, exact source/resolution keys, frame release and no double reuse',()=>{
 const c=new MarsGeometryCache(2),a={ix:0,iz:0,size:38,res:16,mapped:'ctx'},b={...a,ix:1},d={...a,ix:2};let disposed=0;const g=()=>{const x=new T.BufferGeometry();x.addEventListener('dispose',()=>disposed++);return x;},g1=g(),g2=g(),g3=g();
 c.put(a,g1);c.put(b,g2);assert.equal(c.take({...a,mapped:'global'}),null);assert.equal(c.take(a),g1);assert.equal(c.take(a),null);c.put(a,g1);c.put(d,g3);assert.equal(disposed,1);assert.equal(c.stats().detached,2);assert.equal(c.take(d),g3);c.clear();assert.equal(disposed,2);g3.dispose();assert.equal(disposed,3);
});
