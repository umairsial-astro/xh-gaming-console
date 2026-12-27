import * as T from '../vendor/three/three.module.min.js';
export const HULL_ART=Object.freeze({node:'XH_Supplied_Hull_White_Metal',material:'XH_Pearl_White_Metal',bounds:[13,28,-27,-19],artRange:[15.5,24.35,-24.8,-21.65],minY:4.7,normalY:.35});
const signatures=new Map([[38325,[25302,'14a2b603','3adfe6bb']],[155994,[79956,'5a7df09d','4967a0b7']]]);
export function geometryFingerprint(g){let h=2166136261>>>0;for(const a of [g?.attributes.position?.array,g?.attributes.normal?.array,g?.index?.array]){if(!a)return null;for(const c of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))h=Math.imul(h^c,16777619)>>>0;}return h.toString(16).padStart(8,'0');}
export function splitHullArt(hull){
 const root=hull.getObjectByName(HULL_ART.node),o=root?.children.find(v=>v.isMesh&&v.material?.name===HULL_ART.material);if(!o||o.material.map||o.position.lengthSq()!==0||o.scale.distanceToSquared(new T.Vector3(1,1,1))!==0||hull.userData.outerHullArt)return null;
 const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,index=g.index;const signature=signatures.get(index?.count);if(!p||!n||!uv||!index||signature?.[0]!==p.count||geometryFingerprint(g)!==signature[1]||geometryFingerprint(root.getObjectByName('Mesh_1')?.geometry)!==signature[2])return null;
 const keep=[],region=[],vertices=[],normals=[],proj=[],srcUV=[],byVertex=new Map(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),ab=new T.Vector3(),ac=new T.Vector3(),normal=new T.Vector3();
 const [x0,x1,z0,z1]=HULL_ART.bounds,[minX,maxX,minZ,maxZ]=HULL_ART.artRange;
 for(let i=0;i<index.count;i+=3){
  const ia=index.array[i],ib=index.array[i+1],ic=index.array[i+2];a.fromBufferAttribute(p,ia);b.fromBufferAttribute(p,ib);c.fromBufferAttribute(p,ic);
  normal.crossVectors(ab.subVectors(b,a),ac.subVectors(c,a)).normalize();
  const selected=normal.y>HULL_ART.normalY&&Math.min(a.y,b.y,c.y)>HULL_ART.minY&&Math.max(a.x,b.x,c.x)>minX&&Math.min(a.x,b.x,c.x)<maxX&&Math.max(a.z,b.z,c.z)>minZ&&Math.min(a.z,b.z,c.z)<maxZ;
  if(!selected){keep.push(ia,ib,ic);continue;}
  for(const v of [ia,ib,ic]){let k=byVertex.get(v);if(k===undefined){k=byVertex.size;byVertex.set(v,k);const x=p.getX(v),y=p.getY(v),z=p.getZ(v);vertices.push(x,y,z);normals.push(n.getX(v),n.getY(v),n.getZ(v));proj.push((x-x0)/(x1-x0),(z-z0)/(z1-z0));srcUV.push(uv.getX(v),uv.getY(v));}region.push(k);}
 }
 if(!region.length)return null;
 // Retain original mesh attributes. Partition only the original index list; no positions/normals/triangles or source file altered.
 const originalIndex=index,regionG=new T.BufferGeometry();regionG.setAttribute('position',new T.Float32BufferAttribute(vertices,3));regionG.setAttribute('normal',new T.Float32BufferAttribute(normals,3));regionG.setAttribute('uv',new T.Float32BufferAttribute(proj,2));regionG.setAttribute('uv1',new T.Float32BufferAttribute(srcUV,2));regionG.setIndex(region);regionG.computeBoundingBox();regionG.computeBoundingSphere();
 const mat=o.material.clone();mat.userData={...mat.userData,stationHullStencilV202:true};const part=new T.Mesh(regionG,mat);part.name='XH original hull 02 finish (source faces)';part.castShadow=o.castShadow;part.receiveShadow=o.receiveShadow;part.frustumCulled=o.frustumCulled;part.renderOrder=o.renderOrder;
 g.setIndex(new T.BufferAttribute(new index.array.constructor(keep),1));root.add(part);
 g.userData.stationHullArtPartition={original:signature[1],silver:signature[2],remaining:geometryFingerprint(g),part:geometryFingerprint(regionG),total:originalIndex.count};
 return hull.userData.outerHullArt={o,part,material:mat,sourceIndices:originalIndex.count,kept:keep.length,selected:region.length,release:false,pending:null,map:null};
}
export function applyAtlas(record,map){if(!record||record.release||!map?.isTexture||map.image?.width!==1024||map.image?.height!==512)return false;
 map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.wrapS=map.wrapT=T.ClampToEdgeWrapping;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=true;map.userData.sourceTopUV=true;map.userData.orbitalBilinear=true;map.needsUpdate=true;record.material.map=map;record.material.needsUpdate=true;record.map=map;return true;
}

// A camera still uses its audited support if the original triangles are exactly the measured partition.
// Source clone shares the same geometry and exact recorded partition, no camera parameter changes.
export function verifiedHullArtCameraSignature(root){const mesh=root?.getObjectByName('Mesh'),silver=root?.getObjectByName('Mesh_1'),part=root?.getObjectByName('XH original hull 02 finish (source faces)'),r=mesh?.geometry?.userData.stationHullArtPartition;if(!r||!part?.isMesh||!silver?.isMesh||r.total!==mesh.geometry.index.count+part.geometry.index.count||!signatures.has(r.total)||geometryFingerprint(mesh.geometry)!==r.remaining||geometryFingerprint(part.geometry)!==r.part||geometryFingerprint(silver.geometry)!==r.silver)return null;const signature=signatures.get(r.total);return r.original===signature[1]&&r.silver===signature[2]?r.original+'/'+r.silver:null;}
const path=new URL('../assets/station-v168/outer-hull-v202/outer-hull-02.png',import.meta.url).href;
const defaultLoad=path=>new Promise((ok,fail)=>new T.TextureLoader().load(path,ok,undefined,fail));
const record=deck=>deck?.userData?.stationV168?.hull?.userData?.outerHullArt||deck?.userData?.outerHullArt;
let shared=null;
const NO=Promise.resolve(false),YES=Promise.resolve(true);
function acquire(load){let a=shared;if(!a){a={refs:0,retired:false,map:null,promise:null};shared=a;a.promise=Promise.resolve().then(()=>load(path)).then(map=>{if(!map?.isTexture||map.image?.width!==1024||map.image?.height!==512){map?.dispose?.();throw Error('Original hull finish dimensions unavailable');}if(a.retired){map.dispose();throw Error('Hull finish owner released');}a.map=map;return map;}).catch(e=>{if(shared===a)shared=null;throw e;});}a.refs++;let released=false;return {promise:a.promise,release(){if(released)return;released=true;if(--a.refs===0){a.retired=true;if(shared===a)shared=null;a.map?.dispose();a.map=null;}}};}
export function requestStationHullArt(deck,{load=typeof document==='undefined'?null:defaultLoad,now=performance.now()}={}){const r=record(deck);if(!r||r.release||!load)return NO;if(r.map)return YES;if(r.pending)return r.pending;if(now<(r.retryAt||0))return NO;const lease=acquire(load);r.lease=lease;const p=lease.promise.then(map=>{if(r.release||r.lease!==lease)return false;return applyAtlas(r,map);}).catch(e=>{if(r.lease===lease){lease.release();r.lease=null;if(!r.release){r.error=String(e?.message||e);r.retryAt=Math.max(now,performance.now())+10000;}}return false;}).finally(()=>{if(r.pending===p)r.pending=null;});r.pending=p;return p;}
export function releaseStationHullArt(deck){const r=record(deck);if(!r||r.release)return;r.release=true;r.material.map=null;r.material.needsUpdate=true;r.map=null;r.lease?.release();r.lease=null;}
