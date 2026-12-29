// Genuine 2014 DLR/NAIF shape in the existing historical sky. The original
// GLB remains metre-scaled; only the outer camera proxy's uniform scale is
// changed to express its real angular extent. No collision or route use.
import * as T from '../vendor/three/three.module.min.js';
import {phobosSourceToGame,phobosOrientationEpochValid,PHOBOS_ORIENTATION_SOURCE} from './phobos-orbit-orientation-v258.mjs';
export const PHOBOS_OUTER=Object.freeze({maxRadiusKm:13.924,meanRadiusKm:11.08,minAngularRadiusRad:.025,source:'https://naif.jpl.nasa.gov/pub/naif/generic_kernels/dsk/satellites/phobos_2014_09_22.cmt',orientation:PHOBOS_ORIENTATION_SOURCE.pck});
export const phobosShapeEpochValid=phobosOrientationEpochValid;
export function phobosOuterStatus(state='unrequested',mode='sphere',reason='angular size below source load threshold',epoch=null){
 const ready=state==='ready'&&mode==='shape';
 const label=ready?'DLR 2014 Phobos historical source shape · nominal IAU_PHOBOS orientation model at same frozen JPL centre epoch; neutral relief/representative phase, not optical or live. Mean-radius game reference unchanged.':state==='loading'?'Phobos mean-radius reference sphere · historical DLR shape loading':state==='unavailable'?'Phobos mean-radius reference sphere · historical shape unavailable':'Phobos mean-radius reference sphere · '+reason;
 return {bodyId:'phobos',state,ready,referenceOnly:true,live:false,source:PHOBOS_OUTER.source,orientationSource:PHOBOS_OUTER.orientation,sourceEpochUTC:phobosShapeEpochValid(epoch)?new Date(epoch).toISOString():null,meanRadiusKm:PHOBOS_OUTER.meanRadiusKm,sourceMaximumRadiusKm:PHOBOS_OUTER.maxRadiusKm,label};
}
export async function loadPhobosOuterShape({software=false,mobile=false,signal,fetchImpl=globalThis.fetch}={}){
 const {loadPhobosGuideShape,disposePhobosGuideShape}=await import('./field-guide-phobos-v256.mjs');
 const root=await loadPhobosGuideShape({software:software||mobile,quality:software||mobile?'low':'high',signal,fetchImpl});
 try{
  const mesh=root.getObjectByProperty('isMesh',true),g=mesh.geometry,n=g.attributes.normal;
  g.setAttribute('color',new T.BufferAttribute(new Float32Array(n.count*3),3));const original=mesh.material;
  // GPU joins the existing ordered transparent celestial pass. Depth-write
  // enables native self-occlusion; callers conservatively avoid source mesh
  // where a later (nearer) analytic disk overlaps its screen bounds.
  mesh.material=new T.MeshBasicMaterial({color:0xb6aca1,vertexColors:true,transparent:!software,opacity:1,depthWrite:true,depthTest:true,side:T.FrontSide,toneMapped:false,fog:false});original.dispose();
  mesh.name='Phobos / DLR 2014 source shape';root.name='Phobos / historical source relief';root.visible=false;
  let closed=false;return {root,mesh,epoch:null,modelQ:new T.Quaternion(),shadeSun:new T.Vector3(Infinity,Infinity,Infinity),inverse:new T.Quaternion(),dispose(){if(closed)return;closed=true;disposePhobosGuideShape(root);}};
 }catch(error){disposePhobosGuideShape(root);throw error;}
}
export function framePhobosOuterShape(rec,sample,epoch,basisQ,camera,order){
 if(!rec||!phobosShapeEpochValid(epoch)||sample.rangeKm<=PHOBOS_OUTER.maxRadiusKm)return false;
 if(rec.epoch!==epoch){if(!phobosSourceToGame(epoch,rec.modelQ))return false;rec.epoch=epoch;}
 const ratio=PHOBOS_OUTER.maxRadiusKm/sample.rangeKm,distance=Math.min(camera.far*.68,camera.far*.96/(1+ratio)),eye=camera.getWorldPosition(new T.Vector3());
 rec.root.position.fromArray(sample.direction).applyQuaternion(basisQ).multiplyScalar(distance).add(eye);
 rec.root.quaternion.copy(rec.modelQ).premultiply(basisQ);rec.root.scale.setScalar(distance/(1000*sample.rangeKm));rec.root.visible=true;
 rec.mesh.renderOrder=-1500+order;rec.mesh.userData.cpuCelestialRangeKm=sample.rangeKm;
 const light=new T.Vector3().fromArray(sample.toSun).applyQuaternion(rec.inverse.copy(rec.modelQ).invert()).normalize();
 // Fixed source epoch/centre implies the same model-local solar direction
 // when looking from a new camera. No repeated per-vertex lighting work.
 if(!rec.shadeSun.equals(light)){rec.shadeSun.copy(light);const n=rec.mesh.geometry.attributes.normal,c=rec.mesh.geometry.attributes.color,v=new T.Vector3();for(let i=0;i<n.count;i++){v.fromBufferAttribute(n,i).normalize();const k=.004+1.22*Math.max(0,v.dot(light));c.setXYZ(i,k,k,k);}c.needsUpdate=true;}
 return true;
}
export function phobosGeometryBytes(rec){const g=rec?.mesh?.geometry;if(!g)return 0;return (g.index?.array.byteLength||0)+Object.values(g.attributes).reduce((n,a)=>n+(a.array?.byteLength||0),0);}
