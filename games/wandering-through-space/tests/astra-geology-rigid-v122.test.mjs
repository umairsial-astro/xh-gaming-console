import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {decodeGeology,seatRigidGeology,installAstraGeology} from '../src/astra-geology-rigid-v122.mjs';
import {GEOLOGY_SITES} from '../src/astra-geology-layout-v117.mjs';
import {terrainHeight,ENV,SITES} from '../src/surface-physics-core-mars-v118.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
test('Original 72 closed source blocks survive each LOD as genuine nonzero 3D solids',async()=>{
 for(const lod of ['low','high']){const d=(await import('../assets/geology/caprock_wall-'+lod+'-solid-v122.mjs')).default,g=decodeGeology(d),a=g.attributes.position,i=g.index.array;assert.equal(d.components.length,72);assert.equal(d.components.filter(c=>c.talus).length,17);assert(d.triangles>2416&&d.triangles<5000);
 for(const c of d.components){assert(c.closed);assert(c.volumeM3>.02);assert(c.indexCount>=60);const edges=new Map(),vtx=new Map();let vol=0;
  const q=(id)=>{let key=a.getX(id).toFixed(5)+','+a.getY(id).toFixed(5)+','+a.getZ(id).toFixed(5);if(!vtx.has(key))vtx.set(key,vtx.size);return vtx.get(key)};
  for(let k=c.indexStart;k<c.indexStart+c.indexCount;k+=3){const ids=[i[k],i[k+1],i[k+2]];assert(ids.every(id=>id>=c.start&&id<c.start+c.count));const P=ids.map(id=>new T.Vector3().fromBufferAttribute(a,id));const area=P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])).length();assert(area>1e-7,'nonzero physical face');vol+=P[0].dot(P[1].clone().cross(P[2]))/6;
  for(let e=0;e<3;e++){const x=q(ids[e]),y=q(ids[(e+1)%3]),key=x<y?x+':'+y:y+':'+x;edges.set(key,(edges.get(key)||0)+1);}}
  assert(Math.abs(vol)>.02);assert([...edges.values()].every(n=>n===2),'all UV-split-welded edges manifold');
 }
 }
});
test('Every actual Mars caprock seating stays rigid; talus has physical ground contact and no floating bottom rim',async()=>{
 const d=(await import('../assets/geology/caprock_wall-low-solid-v122.mjs')).default,g=decodeGeology(d),mat=new T.MeshStandardMaterial(),src=g.attributes.position;
 for(const q of GEOLOGY_SITES.filter(q=>q.id==='caprock_wall')){
  const h=terrainHeight(q.x,q.z),hx=(terrainHeight(q.x+.8,q.z)-terrainHeight(q.x-.8,q.z))/1.6,hz=(terrainHeight(q.x,q.z+.8)-terrainHeight(q.x,q.z-.8))/1.6,m=new T.Mesh(g.clone(),mat);m.position.set(q.x,h-Math.min(.25,q.height*.04),q.z);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-hx,1,-hz).normalize()).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),q.yaw));
  seatRigidGeology(m,q,terrainHeight);const audit=m.userData.supportAudit,b=m.geometry.attributes.position;assert.equal(m.position.x,q.x);assert.equal(m.position.z,q.z);assert(audit.baseParts>1);assert(Math.abs(audit.mainMaxClearM+.025)<.0001);assert.equal(audit.talus.length,17);
  for(const t of audit.talus)assert(Math.abs(t.after+.018)<.001,'entire talus support');
  for(const c of d.components){const delta=new T.Vector3(b.getX(c.start)-src.getX(c.start),b.getY(c.start)-src.getY(c.start),b.getZ(c.start)-src.getZ(c.start));
   if(!c.talus)assert(delta.length()<1e-7,'assembled strata intact');
   for(let i=c.start;i<c.start+c.count;i++){const diff=new T.Vector3(b.getX(i)-src.getX(i),b.getY(i)-src.getY(i),b.getZ(i)-src.getZ(i));assert(diff.distanceTo(delta)<2e-6,'entire component rigid');}}
  m.geometry.dispose();
 }
});
test('Runtime streams repaired geometry at actual licensed source mesh distance with unchanged physics scale and bounded CPU meshes',async()=>{
 const scene=new T.Scene(),g=installAstraGeology(scene,terrainHeight,'balanced',true);g.update(-43,19);await sleep(200);const rock=g.root.children.find(x=>x.name==='Astra / caprock_wall');assert(rock);assert.equal(rock.geometry.index.count/3,2684);assert(rock.userData.supportAudit.talus.length===17);assert(scene.userData.astraGeology.models<=18);assert(scene.userData.astraGeology.triangles<16000);assert.equal(ENV.extentM*2,1000160);
 g.update(580,580);await sleep(100);assert(g.root.children.every(x=>Math.hypot(x.position.x-580,x.position.z-580)<90));
});
