// Genuine 2023 corrected Thomas/ESA/NAIF shape in the existing historical sky. The original
// GLB remains metre-scaled; only the outer camera proxy's uniform scale is
// changed to express its real angular extent. No collision or route use.
import * as T from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three-loader/GLTFLoader.js';
export const DEIMOS_SOURCE=Object.freeze({url:new URL('../assets/planetary/deimos/deimos-relief.glb',import.meta.url).href,bytes:91852,sha256:'ce54bbd5993fc4c44ba257ff659c686143e23158fb53a0c332e11a9b7e3bc611',vertices:2522,triangles:5040});
export function disposeDeimosSource(root){if(!root)return;root.removeFromParent();root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});root.clear();}
export async function loadDeimosSource({signal,fetchImpl=globalThis.fetch}={}){
 let root;try{
 if(signal?.aborted)throw Error('Deimos source cancelled');
 const response=await fetchImpl(DEIMOS_SOURCE.url,{signal});if(!response.ok)throw Error('Deimos source unavailable');
 const bytes=await response.arrayBuffer(),sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 if(bytes.byteLength!==DEIMOS_SOURCE.bytes||sha!==DEIMOS_SOURCE.sha256||signal?.aborted)throw Error('Deimos source integrity or cancellation');
 root=(await new GLTFLoader().parseAsync(bytes,'')).scene;if(signal?.aborted)throw Error('Deimos source cancelled');
 const mesh=root.getObjectByProperty('isMesh',true),g=mesh?.geometry;
 if(g?.attributes.position.count!==2522||g.index?.count!==15120||g.attributes.normal?.count!==2522||g.attributes.uv||mesh.material.map)throw Error('Deimos source topology mismatch');
 return root;
 }catch(e){disposeDeimosSource(root);throw e;}
}

import {deimosSourceToGame,deimosOrientationEpochValid,DEIMOS_ORIENTATION_SOURCE} from './deimos-orbit-orientation-v259.mjs';
export const DEIMOS_OUTER=Object.freeze({maxRadiusKm:8.707,meanRadiusKm:6.2,minAngularRadiusRad:.025,source:'https://naif.jpl.nasa.gov/pub/naif/MEX/kernels/dsk/DEIMOS_K005_THO_V02.BDS',orientation:DEIMOS_ORIENTATION_SOURCE.pck});
export const deimosShapeEpochValid=deimosOrientationEpochValid;
export function deimosOuterStatus(state='unrequested',mode='sphere',reason='angular size below source load threshold',epoch=null){
 const ready=state==='ready'&&mode==='shape';
 const label=ready?'Thomas/ESA corrected 2023 Deimos historical source shape · nominal IAU_DEIMOS orientation model at same frozen JPL centre epoch; neutral relief/representative phase, not optical or live. 5° Viking-derived source grid; exact source plates. Mean-radius game reference unchanged.':state==='loading'?'Deimos mean-radius reference sphere · historical Thomas/ESA shape loading':state==='unavailable'?'Deimos mean-radius reference sphere · historical shape unavailable':'Deimos mean-radius reference sphere · '+reason;
 return {bodyId:'deimos',state,ready,referenceOnly:true,live:false,source:DEIMOS_OUTER.source,orientationSource:DEIMOS_OUTER.orientation,sourceEpochUTC:deimosShapeEpochValid(epoch)?new Date(epoch).toISOString():null,meanRadiusKm:DEIMOS_OUTER.meanRadiusKm,sourceMaximumRadiusKm:DEIMOS_OUTER.maxRadiusKm,label};
}
export async function loadDeimosOuterShape({software=false,mobile=false,signal,fetchImpl=globalThis.fetch}={}){
 const root=await loadDeimosSource({signal,fetchImpl});
 try{
  const mesh=root.getObjectByProperty('isMesh',true),g=mesh.geometry,n=g.attributes.normal;
  g.setAttribute('color',new T.BufferAttribute(new Float32Array(n.count*3),3));const original=mesh.material;
  // GPU joins the existing ordered transparent celestial pass. Depth-write
  // enables native self-occlusion; callers conservatively avoid source mesh
  // where a later (nearer) analytic disk overlaps its screen bounds.
  mesh.material=new T.MeshBasicMaterial({color:0xb6aca1,vertexColors:true,transparent:!software,opacity:1,depthWrite:true,depthTest:true,side:T.FrontSide,toneMapped:false,fog:false});original.dispose();
  mesh.name='Deimos / Thomas/ESA corrected 2023 source shape';root.name='Deimos / historical source relief';root.visible=false;
  let closed=false;return {root,mesh,epoch:null,modelQ:new T.Quaternion(),shadeSun:new T.Vector3(Infinity,Infinity,Infinity),inverse:new T.Quaternion(),dispose(){if(closed)return;closed=true;disposeDeimosSource(root);}};
 }catch(error){disposeDeimosSource(root);throw error;}
}
export function frameDeimosOuterShape(rec,sample,epoch,basisQ,camera,order){
 if(!rec||!deimosShapeEpochValid(epoch)||sample.rangeKm<=DEIMOS_OUTER.maxRadiusKm)return false;
 if(rec.epoch!==epoch){if(!deimosSourceToGame(epoch,rec.modelQ))return false;rec.epoch=epoch;}
 const ratio=DEIMOS_OUTER.maxRadiusKm/sample.rangeKm,distance=Math.min(camera.far*.68,camera.far*.96/(1+ratio)),eye=camera.getWorldPosition(new T.Vector3());
 rec.root.position.fromArray(sample.direction).applyQuaternion(basisQ).multiplyScalar(distance).add(eye);
 rec.root.quaternion.copy(rec.modelQ).premultiply(basisQ);rec.root.scale.setScalar(distance/(1000*sample.rangeKm));rec.root.visible=true;
 rec.mesh.renderOrder=-1500+order;rec.mesh.userData.cpuCelestialRangeKm=sample.rangeKm;
 const light=new T.Vector3().fromArray(sample.toSun).applyQuaternion(rec.inverse.copy(rec.modelQ).invert()).normalize();
 // Fixed source epoch/centre implies the same model-local solar direction
 // when looking from a new camera. No repeated per-vertex lighting work.
 if(!rec.shadeSun.equals(light)){rec.shadeSun.copy(light);const n=rec.mesh.geometry.attributes.normal,c=rec.mesh.geometry.attributes.color,v=new T.Vector3();for(let i=0;i<n.count;i++){v.fromBufferAttribute(n,i).normalize();const k=.004+1.22*Math.max(0,v.dot(light));c.setXYZ(i,k,k,k);}c.needsUpdate=true;}
 return true;
}
export function deimosGeometryBytes(rec){const g=rec?.mesh?.geometry;if(!g)return 0;return (g.index?.array.byteLength||0)+Object.values(g.attributes).reduce((n,a)=>n+(a.array?.byteLength||0),0);}
