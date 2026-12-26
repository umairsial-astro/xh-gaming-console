import {fetchLocal} from './node-gltf-shim.mjs';globalThis.fetch=fetchLocal;
import test from 'node:test';import assert from 'node:assert/strict';
import {loadJazooneHullAccess,setJazooneAccess} from '../src/jazoone-access-v103.mjs';import {setDockAccessClearance,releaseDockAccessClearance,CABIN_THRESHOLD_X} from '../src/dock-access-clearance-v141.mjs';
import {createHash} from 'node:crypto';
const hash=g=>{const h=createHash('sha256');for(const a of Object.values(g.attributes))h.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));if(g.index)h.update(Buffer.from(g.index.array.buffer,g.index.array.byteOffset,g.index.array.byteLength));return h.digest('hex');};
const key=(p,a,b,c)=>[a,b,c].flatMap(i=>[p.getX(i),p.getY(i),p.getZ(i)]).join(',');
test('Actual original source hatch recess clips only interior-view crossing triangles; exact source geometry restored and owned clip disposed',async()=>{
 const root=await loadJazooneHullAccess({software:true}),access=root.userData.jazooneAccess;access.fixed=root.getObjectByName('Conforming recessed aperture and sill');
 assert(access.fixed);const original=access.fixed.children.map(m=>({m,g:m.geometry,hash:hash(m.geometry)})),originalDoor=access.door,originalStairs=access.stairs,originalBay=access.bay;
 let originalCount=0,keptCount=0,exteriorUncut=0,clippedDisposed=0,sourceDisposed=0;
 setJazooneAccess(root,0,0);assert(!access.stairs.visible);setDockAccessClearance(access,true);
 for(const p of access.cabinClearance.pieces){const {mesh,original:o,trimmed:t}=p;assert.equal(mesh.geometry,t);const a=o.attributes.position,b=t.attributes.position,index=o.index,triSet=new Set();originalCount+=(index?.count??a.count)/3;keptCount+=b.count/3;
  for(let j=0;j<b.count;j++)assert.ok(b.getX(j)>=CABIN_THRESHOLD_X-1e-6,'remaining mesh lies beyond cabin threshold');
  for(let j=0;j<b.count;j+=3)triSet.add(key(b,j,j+1,j+2));
  for(let j=0;j<(index?.count??a.count);j+=3){const ids=[0,1,2].map(k=>index?index.getX(j+k):j+k);if(ids.every(i=>a.getX(i)>=CABIN_THRESHOLD_X+1e-7)){exteriorUncut++;assert(triSet.has(key(a,...ids)),'fully exterior source triangle retained exactly');}}
  o.addEventListener('dispose',()=>sourceDisposed++);t.addEventListener('dispose',()=>clippedDisposed++);
 }
 assert.ok(exteriorUncut>0&&keptCount>0);assert.equal(keptCount>0,true);
 setJazooneAccess(root,1,1);assert(access.stairs.visible);assert.equal(access.door,originalDoor);assert.equal(access.bay,originalBay);assert.equal(access.stairs,originalStairs);
 setDockAccessClearance(access,false);for(const o of original){assert.equal(o.m.geometry,o.g);assert.equal(hash(o.g),o.hash);}
 setDockAccessClearance(access,true);releaseDockAccessClearance(root);assert.equal(sourceDisposed,0);assert.equal(clippedDisposed,original.length);for(const o of original){assert.equal(o.m.geometry,o.g);assert.equal(hash(o.g),o.hash);}
 console.log({originalCount,keptCount,exteriorUncut,clippedDisposed,sourceDisposed});
});
