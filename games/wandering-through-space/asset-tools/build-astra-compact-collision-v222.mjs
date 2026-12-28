// Reproducible conservative native game-art collision envelope. No real vehicle
// engineering. Run from this exact build, after compact art source is frozen.
import {fetchLocal} from '../qa/node-gltf-shim.mjs';
globalThis.fetch=fetchLocal;
import * as T from '../vendor/three/three.module.min.js';
import {loadAstraCarrierDeck,disposeAstraCarrierDeck} from '../src/astra-original-carrier-v116.mjs';
import {setAstraOuterDoors,OUTER_BAY_NAME} from '../src/astra-outer-door-art-v158.mjs';
import {LIGHT_ART} from '../src/astra-station-lighting-v225.mjs';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const names=['station-wing-art-v218','station-compact-body-v222','station-enclosure-fairing-v221','station-design-v168','astra-stern-visual-v154','astra-station-lighting-v225'];
const wanted=['8b3f62ba60856e3f20df0905aafb431de5e1ada62d496e446a0f648db0265f96','b3fdcba2bb7cb3e8c9bceaa0efd86aef77001e5ebf9f63d1972b94e72f3f680a','812dd4973c8a56946e66232f1a97a9bf735aaeaddea10759e721bacfec4de74c','6bf261b156789230f1dd9dbfbc9093678b8daf0d3e7644c2c5a72dfa54d62890','836dc7a6157b2fb041a1d31daaaff51357c056308dd16b5bdeacfcd3123415bc','8ce955862bf94e98ed479380bf5f92685bfdadaac372ed0a6f644064fef0be28'];
for(let i=0;i<names.length;i++){const b=await readFile(new URL('../src/'+names[i]+'.mjs',import.meta.url));assert.equal(createHash('sha256').update(b).digest('hex'),wanted[i],names[i]+' exact frozen artwork');}
const M=new Map(),door=new T.Box3(),v=[new T.Vector3(),new T.Vector3(),new T.Vector3()];let count=0;
for(const software of [true,false]){
 const d=await loadAstraCarrierDeck({software,replacementShell:true,sections:['shell','garage']});d.updateMatrixWorld(true);const light=d.userData.stationV168.hull.getObjectByName(LIGHT_ART);assert(light?.children.length===4&&light.children.every(o=>o.isMesh));
 for(const id of ['shell','garage'])d.userData.astra.loaded.get(id).traverseVisible(o=>{if(!o.isMesh||o.parent?.parent?.name===OUTER_BAY_NAME||o.parent===light)return;const p=o.geometry.attributes.position,ix=o.geometry.index;for(let i=0;i<(ix?.count??p.count);i+=3){for(let j=0;j<3;j++)v[j].fromBufferAttribute(p,ix?ix.getX(i+j):i+j).applyMatrix4(o.matrixWorld);const x=Math.floor(v.reduce((s,q)=>s+q.x,0)/24),z=Math.floor(v.reduce((s,q)=>s+q.z,0)/24),k=x+','+z,b=M.get(k)||new T.Box3();for(const q of v)b.expandByPoint(q);M.set(k,b);count++;}});
 for(const prog of [0,1]){setAstraOuterDoors(d,{outerDoorProgress:{dock:prog,garage:prog}});d.updateMatrixWorld(true);d.getObjectByName(OUTER_BAY_NAME).traverseVisible(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,ix=o.geometry.index;for(let i=0;i<(ix?.count??p.count);i++)door.expandByPoint(v[0].fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(o.matrixWorld));});}disposeAstraCarrierDeck(d);
}
const pair=b=>[b.min.toArray().map(x=>(Math.floor(x*100)-1)/100),b.max.toArray().map(x=>(Math.ceil(x*100)+1)/100)];
const src=[...M.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([k,b])=>pair(b));src.push(pair(door));
console.error('verified native triangle count',count,'boxes',src.length);
console.log('// Exact indexed low+high current compact rendered fictional artwork, 8m centroid cells, outward rounded 1cm. All moving shutters endpoint union.\nexport const COMPACT_SOURCE_BOXES=Object.freeze('+JSON.stringify(src)+'.map(b=>Object.freeze(b.map(Object.freeze))));');
