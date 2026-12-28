import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const T=await import(pathToFileURL(resolve(process.argv[2], 'vendor/three/three.module.min.js')).href);
const here=new URL('.',import.meta.url),read=(f,Type)=>{const b=readFileSync(new URL(f,here));return new Type(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));};
const p=read('mesh-pos-enu-south.f32le',Float32Array),ix=read('mesh-index.u16le',Uint16Array),uv=read('mesh-uv.f32le',Float32Array),mask=read('joint-valid-mask.u8',Uint8Array);
assert.equal(p.length,16641*3);assert.equal(ix.length,32768*3);assert.equal(uv.length,16641*2);assert.equal(mask.length,16641);assert(mask.every(a=>a===1));
const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(ix,1));g.computeBoundingBox();g.computeBoundingSphere();
const root=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));root.updateMatrixWorld(true);
const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),q=new T.Vector3(),ray=new T.Raycaster();ray.near=0;ray.far=20000;
let maxErr=0,maxUv=0,N=0;
const faces=[0,1,32766,32767,2*77*128,2*78*128];
for(let j=0;j<300;j++)faces.push((j*137+89)%32768);
for(const f of faces){
 const i=ix[f*3],j=ix[f*3+1],k=ix[f*3+2];
 a.fromArray(p,i*3);b.fromArray(p,j*3);c.fromArray(p,k*3);
 // Strict interior barycentric point, not ambiguous edge.
 q.copy(a).multiplyScalar(.25).addScaledVector(b,.35).addScaledVector(c,.4);
 ray.set(new T.Vector3(q.x,10000,q.z),new T.Vector3(0,-1,0));const hits=ray.intersectObject(root,false);
 assert(hits.length);assert.equal(hits[0].faceIndex,f);maxErr=Math.max(maxErr,Math.abs(hits[0].point.y-q.y));
 const u=uv[i*2]*.25+uv[j*2]*.35+uv[k*2]*.4,v=uv[i*2+1]*.25+uv[j*2+1]*.35+uv[k*2+1]*.4;maxUv=Math.max(maxUv,Math.abs(u-hits[0].uv.x),Math.abs(v-hits[0].uv.y));N++;
}
assert(maxErr<1e-6);assert(maxUv<1e-9);
console.log(JSON.stringify({vertices:p.length/3,triangles:ix.length/3,nativeRays:N,maxRayErrorM:maxErr,maxUvError:maxUv,bounds:[g.boundingBox.min,g.boundingBox.max]}));g.dispose();root.material.dispose();
