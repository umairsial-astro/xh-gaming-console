import * as T from '../vendor/three/three.module.min.js';
import {geometryFingerprint} from './station-hull-art-v202.mjs';
const signatures=new Map([[38289,{before:'c6c8d739',kept:33798,selected:4491,remaining:'6391a22e',part:'bbfb7c54',wing:'d3c6e3cc',original:'14a2b603',silver:'3adfe6bb',total:38325}],[155811,{before:'83a312c4',kept:146175,selected:9636,remaining:'785187cb',part:'893f5161',wing:'6740b23c',original:'5a7df09d',silver:'4967a0b7',total:155994}]]);
export function splitBow(hull){
 const root=hull.getObjectByName('XH_Supplied_Hull_White_Metal'),o=root?.children.find(v=>v.isMesh&&v.material?.name==='XH_Pearl_White_Metal');if(!o||o.material.map||hull.userData.bowFinishV204||o.position.lengthSq()!==0||o.scale.distanceToSquared(new T.Vector3(1,1,1))!==0)return null;
 const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,index=g.index;
 const sig=signatures.get(index?.count),wing=root.getObjectByName('XH original hull 02 finish (source faces)'),silver=root.getObjectByName('Mesh_1');if(!p||!n||!uv||!sig||geometryFingerprint(g)!==sig.before||geometryFingerprint(wing?.geometry)!==sig.wing||geometryFingerprint(silver?.geometry)!==sig.silver)return null;
 const keep=[],region=[],vertices=[],normals=[],proj=[],srcUV=[],byVertex=new Map(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),ab=new T.Vector3(),ac=new T.Vector3(),normal=new T.Vector3();
 function radius(q){return Math.hypot(q.x+24.8,q.z+3.4)}
 for(let i=0;i<index.count;i+=3){
  const ia=index.array[i],ib=index.array[i+1],ic=index.array[i+2];a.fromBufferAttribute(p,ia);b.fromBufferAttribute(p,ib);c.fromBufferAttribute(p,ic);normal.crossVectors(ab.subVectors(b,a),ac.subVectors(c,a)).normalize();
  let r1=radius(a),r2=radius(b),r3=radius(c);
  const selected=normal.y>.30 && Math.min(a.y,b.y,c.y)>5.7 && Math.max(a.y,b.y,c.y)<9.7 && Math.max(a.x,b.x,c.x)<-30 && Math.max(r1,r2,r3)>22.4&&Math.min(r1,r2,r3)<28.6;
  if(!selected){keep.push(ia,ib,ic);continue;}
  for(const v of [ia,ib,ic]){let k=byVertex.get(v);if(k===undefined){k=byVertex.size;byVertex.set(v,k);const x=p.getX(v),y=p.getY(v),z=p.getZ(v);vertices.push(x,y,z);normals.push(n.getX(v),n.getY(v),n.getZ(v));proj.push((x+54)/24,(z+30)/54);srcUV.push(uv.getX(v),uv.getY(v));}region.push(k);}
 }
 if(region.length!==sig.selected||keep.length!==sig.kept)return null;
 const regionG=new T.BufferGeometry();regionG.setAttribute('position',new T.Float32BufferAttribute(vertices,3));regionG.setAttribute('normal',new T.Float32BufferAttribute(normals,3));regionG.setAttribute('uv',new T.Float32BufferAttribute(proj,2));regionG.setAttribute('uv1',new T.Float32BufferAttribute(srcUV,2));regionG.setIndex(region);regionG.computeBoundingBox();regionG.computeBoundingSphere();
 const mat=o.material.clone();mat.userData={...mat.userData,stationBowSatin:true};const part=new T.Mesh(regionG,mat);part.name='XH leading curved source finish';part.castShadow=o.castShadow;part.receiveShadow=o.receiveShadow;part.frustumCulled=o.frustumCulled;part.renderOrder=o.renderOrder;
 g.setIndex(new T.BufferAttribute(new index.array.constructor(keep),1));root.add(part);
 g.userData.stationBowFinishPartition={before:sig.before,remaining:sig.remaining,part:sig.part};
 if(geometryFingerprint(g)!==sig.remaining||geometryFingerprint(regionG)!==sig.part){g.setIndex(index);delete g.userData.stationBowFinishPartition;root.remove(part);regionG.dispose();mat.dispose();return null;}
 return hull.userData.bowFinishV204={o,part,material:mat,sourceIndices:index.count,kept:keep.length,selected:region.length,released:false,pending:null,map:null};
}
export function applyBow(rec,map){if(!rec||rec.released||!map?.isTexture||map.image?.width!==640||map.image?.height!==896)return false;map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.wrapS=map.wrapT=T.ClampToEdgeWrapping;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=true;map.userData.sourceTopUV=true;map.userData.orbitalBilinear=true;map.needsUpdate=true;rec.material.map=map;rec.material.needsUpdate=true;rec.map=map;return true;}

export function verifiedBowCameraSignature(root){
 const mesh=root?.getObjectByName('Mesh'),silver=root?.getObjectByName('Mesh_1'),wing=root?.getObjectByName('XH original hull 02 finish (source faces)'),bow=root?.getObjectByName('XH leading curved source finish'),r=mesh?.geometry?.userData.stationBowFinishPartition,art=mesh?.geometry?.userData.stationHullArtPartition;
 if(!r||!art||!mesh?.isMesh||!silver?.isMesh||!wing?.isMesh||!bow?.isMesh)return null;
 const sig=signatures.get(mesh.geometry.index.count+bow.geometry.index.count);
 if(!sig||sig.total!==mesh.geometry.index.count+bow.geometry.index.count+wing.geometry.index.count||r.before!==sig.before||art.remaining!==sig.before||art.original!==sig.original||art.silver!==sig.silver||art.part!==sig.wing||geometryFingerprint(mesh.geometry)!==sig.remaining||geometryFingerprint(bow.geometry)!==sig.part||geometryFingerprint(wing.geometry)!==sig.wing||geometryFingerprint(silver.geometry)!==sig.silver)return null;
 return sig.original+'/'+sig.silver;
}
const path=new URL('../assets/station-v168/bow-finish-v204/bow-satin.webp',import.meta.url).href;
const defaultLoad=url=>new Promise((ok,fail)=>new T.TextureLoader().load(url,ok,undefined,fail));
const record=deck=>deck?.userData?.stationV168?.hull?.userData?.bowFinishV204||deck?.userData?.bowFinishV204;
let shared=null;const NO=Promise.resolve(false),YES=Promise.resolve(true);
function acquire(load){
 let a=shared;if(!a){a={refs:0,retired:false,map:null,promise:null};shared=a;a.promise=Promise.resolve().then(()=>load(path)).then(map=>{if(!map?.isTexture||map.image?.width!==640||map.image?.height!==896){map?.dispose?.();throw Error('Bow finish dimensions unavailable');}if(a.retired){map.dispose();throw Error('Bow finish owner released');}a.map=map;return map;}).catch(e=>{if(shared===a)shared=null;throw e;});}
 a.refs++;let released=false;return {promise:a.promise,release(){if(released)return;released=true;if(--a.refs===0){a.retired=true;if(shared===a)shared=null;a.map?.dispose();a.map=null;}}};
}
export function requestBowFinish(deck,{load=typeof document==='undefined'?null:defaultLoad,now=performance.now()}={}){
 const r=record(deck);if(!r||r.released||!load)return NO;if(r.map)return YES;if(r.pending)return r.pending;if(now<(r.retryAt||0))return NO;const lease=acquire(load);r.lease=lease;
 const p=lease.promise.then(map=>r.released||r.lease!==lease?false:applyBow(r,map)).catch(e=>{if(r.lease===lease){lease.release();r.lease=null;if(!r.released){r.error=String(e?.message||e);r.retryAt=Math.max(now,performance.now())+10000;}}return false;}).finally(()=>{if(r.pending===p)r.pending=null;});r.pending=p;return p;
}
export function releaseBowFinish(deck){const r=record(deck);if(!r||r.released)return;r.released=true;r.material.map=null;r.material.needsUpdate=true;r.map=null;r.lease?.release();r.lease=null;}
