import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';import {loadAstraOriginalCarrier} from '../src/astra-original-carrier-v116.mjs';import {relocateGarageCap,ASTRA_CAP_SHIFT_M} from '../src/astra-garage-cap-v131.mjs';
for(const lod of ['low','high'])test(lod+' source exact roof relocation',async()=>{
 const original=(await import('../assets/carrier/astra-original-'+lod+'-shell-v105.mjs')).default;
 const p=original.parts.find(p=>p.material==='panelDark');
 const get=p=>Float32Array.from(new Int16Array(Uint8Array.from(atob(p.p),c=>c.charCodeAt(0)).buffer),x=>x*p.scale);
 const raw=new Int16Array(Uint8Array.from(atob(p.p),c=>c.charCodeAt(0)).buffer),start=lod==='low'?8016:12058,end=lod==='low'?8455:13055;const expected=Float32Array.from(raw,(x,i)=>(x+(i%3===2&&Math.floor(i/3)>=start&&Math.floor(i/3)<=end?Math.round(8.6/p.scale):0))*p.scale);const arr=get(p),old=arr.slice();assert(relocateGarageCap(original,p,arr,lod));
 let count=0,maxErr=0;for(let i=0;i<arr.length;i++){const err=Math.abs(arr[i]-expected[i]);maxErr=Math.max(err,maxErr);assert(err<.000003);if(arr[i]!==old[i]){assert.equal(i%3,2);count++;}}
 assert.equal(count,lod==='low'?440:998);assert(!relocateGarageCap(original,p,arr,lod),'idempotent bounds guard');
 const deck=await loadAstraOriginalCarrier({software:lod==='low',sections:['shell','garage']});const mesh=deck.children.find(o=>o.name==='Astra shell').children.find(o=>o.name==='shell / panelDark');assert.deepEqual(mesh.geometry.attributes.position.array,arr);assert.deepEqual(mesh.geometry.index.array,new Uint16Array(Uint8Array.from(atob(p.i),c=>c.charCodeAt(0)).buffer));
 deck.updateMatrixWorld(true);const ray=new T.Raycaster();for(const [a,dir] of [[[-29.2104,3.2242,-.24],[-1,.3,0]],[[-28.2197,3.369,0],[1,.3,0]]]){ray.set(new T.Vector3(...a),new T.Vector3(...dir).normalize());assert(!ray.intersectObject(mesh,false).some(h=>h.distance<1));}
 ray.set(new T.Vector3(-30,5,8.6),new T.Vector3(0,-1,0));assert(ray.intersectObject(mesh,false).some(h=>h.point.y>3.38&&h.point.y<4.31),'restored physical garage cap');
 console.log(lod,'unchanged original indices and normals; exact vertex count',count,'max float delta to independently encoded asset',maxErr);
});
