import * as T from '../vendor/three/three.module.min.js';
import {GEOLOGY_CATALOG,GEOLOGY_SITES} from './astra-geology-layout-v117.mjs';
const decode=(s,Type)=>new Type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
const geometryCache=new Map();
async function data(q,lod){let k=q.id+'-'+lod;if(!geometryCache.has(k))geometryCache.set(k,import('../assets/geology/'+k+(q.id==='caprock_wall'?'-solid-v122':'')+'.mjs').then(m=>m.default).catch(e=>{geometryCache.delete(k);throw e;}));return geometryCache.get(k);}
export function decodeGeology(d){
 const g=new T.BufferGeometry(),p=Float32Array.from(decode(d.p,Int16Array),n=>n*d.scale),n=Float32Array.from(decode(d.n,Int8Array),n=>n/127),uv=Float32Array.from(decode(d.uv,Int16Array),n=>n/512),i=decode(d.i,Uint16Array);
 if(p.some(v=>!Number.isFinite(v))||i.some(v=>v>=p.length/3))throw Error('Invalid Astra geology geometry');
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(i,1));if(d.components)g.userData.components=d.components;g.computeBoundingSphere();g.computeBoundingBox();return g;
}
async function tex(name,kind,software){const useDetail=kind==='color'&&(software||name==='crust');const src=(await (name==='strata'&&kind==='color'?import('../assets/geology/strata-gale-photo-v122.mjs'):import('../assets/geology/'+name+(useDetail?'-detail-v118':'-'+kind)+'.mjs'))).default;if(typeof Image==='undefined')return null;const t=await new T.TextureLoader().loadAsync(src);t.wrapS=t.wrapT=name==='crust'?T.ClampToEdgeWrapping:T.RepeatWrapping;t.colorSpace=kind==='color'?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=software?1:4;return t;}
// Preserve actual solid volume. A whole source assemblage is seated
// against the measured DEM; separate loose talus is translated rigidly,
// never warped into paper-thin planes. Positions remain illustrative game art.
export function seatRigidGeology(mesh,q,terrainHeight){
 const g=mesh.geometry,a=g.attributes.position,parts=g.userData.components||[{start:0,count:a.count,min:g.boundingBox.min.toArray(),max:g.boundingBox.max.toArray(),talus:false}];
 const inv=mesh.quaternion.clone().invert(),v=new T.Vector3(),delta=new T.Vector3();
 function bottomIndices(part){const ids=[],floor=part.min[1],band=Math.max(.025,Math.min(.10,(part.max[1]-floor)*.13));for(let i=part.start;i<part.start+part.count;i++)if(a.getY(i)<=floor+band)ids.push(i);return ids;}
 function bottomClear(part,indices=bottomIndices(part)){let high=-Infinity,low=Infinity,count=0;
  for(const i of indices){v.fromBufferAttribute(a,i).applyQuaternion(mesh.quaternion).add(mesh.position);const h=terrainHeight(v.x,v.z);if(!Number.isFinite(h))continue;const d=v.y-h;high=Math.max(high,d);low=Math.min(low,d);count++;}
  return {high,low,count};
 }
 let base=parts.filter(r=>!r.talus&&r.min[1]<.15);
 if(!base.length)base=[parts.reduce((best,r)=>r.min[1]<best.min[1]?r:best,parts[0])];
 const before=base.map(r=>bottomClear(r)),max=Math.max(...before.map(r=>r.high));
 if(Number.isFinite(max))mesh.position.y-=max+.025;
 const main=base.map(r=>bottomClear(r)),talus=[];
 for(const r of parts.filter(t=>t.talus)){
  const indices=bottomIndices(r),b=bottomClear(r,indices);if(!Number.isFinite(b.high))continue;const dy=-b.high-.018;
  // Convert a world-vertical translation back into the unchanged local frame.
  delta.set(0,dy,0).applyQuaternion(inv);for(let i=r.start;i<r.start+r.count;i++)a.setXYZ(i,a.getX(i)+delta.x,a.getY(i)+delta.y,a.getZ(i)+delta.z);
  const after=bottomClear(r,indices);talus.push({before:b.high,after:after.high,low:after.low,count:after.count,translationM:dy,componentStart:r.start});
 }
 a.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();
 mesh.userData.supportAudit={mainMaxClearM:Math.max(...main.map(r=>r.high)),mainMinClearM:Math.min(...main.map(r=>r.low)),baseParts:base.length,talus,method:'rigid source component seating against measured field height'};
 return mesh;
}
export function installAstraGeology(scene,terrainHeight,quality,software){
 const root=new T.Group();root.name='Astra field geology · original metre-scale analogue assets';scene.add(root);
 const meshes=new Map(),geometries=new Map(),materials=new Map();let key='',serial=0;
 function material(name){if(!materials.has(name)){const m=new T.MeshStandardMaterial({color:name==='oxide'?0xbfa68e:name==='crust'?0xdbc1a4:0xbdb1a1,roughness:.94});if(name==='crust'){m.transparent=true;m.depthWrite=false;m.alphaTest=.025;}materials.set(name,m);if(typeof Image!=='undefined')Promise.all([tex(name,'color',software),...(!software?[tex(name,'normal',false),tex(name,'rough',false)]:[])]).then(([color,normal,rough])=>{if(!root.parent){[color,normal,rough].forEach(x=>x?.dispose());return;}m.map=color;m.color.set(0xffffff);m.normalMap=normal||null;m.roughnessMap=rough||null;m.normalScale.set(.64,.64);m.needsUpdate=true;}).catch(()=>{});}return materials.get(name);}
 function place(q,g,m){const mesh=new T.Mesh(g,m);mesh.name='Astra / '+q.id;mesh.rotation.y=q.yaw;mesh.castShadow=!software&&q.height>.7;mesh.receiveShadow=!software;const c=Math.cos(q.yaw),s=Math.sin(q.yaw);if(q.id==='desiccation'){mesh.geometry=g.clone();mesh.userData.ownGeometry=true;const p=mesh.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),wx=q.x+x*c+z*s,wz=q.z-x*s+z*c;p.setY(i,terrainHeight(wx,wz)+p.getY(i)+.046);}p.needsUpdate=true;mesh.geometry.computeVertexNormals();mesh.geometry.computeBoundingSphere();mesh.position.set(q.x,0,q.z);mesh.material=m;mesh.material.polygonOffset=true;mesh.material.polygonOffsetFactor=-1;return mesh;}
 // Seat under the highest support point only enough to avoid floating feet.
 // Align to local tangent; actual base depression remains below ground.
 const hx=(terrainHeight(q.x+.8,q.z)-terrainHeight(q.x-.8,q.z))/1.6,hz=(terrainHeight(q.x,q.z+.8)-terrainHeight(q.x,q.z-.8))/1.6;
 const normal=new T.Vector3(-hx,1,-hz).normalize();mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),normal).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),q.yaw));
 mesh.position.set(q.x,terrainHeight(q.x,q.z)-Math.min(.25,q.height*.04),q.z);
 // Each source component keeps original dimensions and normals. Only
 // translational adjustments are made, and the ground stays unmodified.
 mesh.geometry=g.clone();mesh.userData.ownGeometry=true;seatRigidGeology(mesh,q,terrainHeight);return mesh;}
 function syncOccluders(){scene.userData.astraGeologyOccluders=[...meshes.values()].filter(e=>e.q.solid&&e.q.height>.55).map(({q})=>{const c=Math.abs(Math.cos(q.yaw)),s=Math.abs(Math.sin(q.yaw));return {x:q.x,z:q.z,rx:q.rx*c+q.rz*s,rz:q.rx*s+q.rz*c,height:q.height,opacity:q.id==='caprock_wall'?.58:.48};});}
 function remove(entry){root.remove(entry.mesh);if(entry.mesh.userData.ownGeometry)entry.mesh.geometry.dispose();}
 function update(x,z){const k=Math.floor(x/12)+':'+Math.floor(z/12);if(k===key)return;key=k;const token=++serial;const chosen=GEOLOGY_SITES.map(q=>[q,Math.hypot(x-q.x,z-q.z)]).filter(([,r])=>r<(software?76:105)).sort((a,b)=>a[1]-b[1]).slice(0,software?18:25);const desired=new Map(chosen.map(([q,r],i)=>[q.key,{q,lod:!software&&quality!=='low'&&r<(quality==='high'?25:13)&&i<3?'high':'low'}]));
 for(const [id,e] of meshes)if(!desired.has(id)){remove(e);meshes.delete(id);syncOccluders();}
 for(const [id,{q,lod}] of desired){if(meshes.get(id)?.lod===lod)continue;const gkey=q.id+'-'+lod,mat=material(GEOLOGY_CATALOG[q.id].texture);if(!geometries.has(gkey))geometries.set(gkey,data(q,lod).then(decodeGeology));geometries.get(gkey).then(g=>{if(token!==serial||!root.parent)return;const old=meshes.get(id);if(old)remove(old);const mesh=place(q,g,mat);root.add(mesh);meshes.set(id,{mesh,q,lod});syncOccluders();scene.userData.astraGeology={models:meshes.size,triangles:Array.from(meshes.values()).reduce((n,e)=>n+e.mesh.geometry.index.count/3,0),fictional:true,quality:software?'CPU low':quality};}).catch(()=>{scene.userData.astraGeologyError='Asset unavailable';});}}
 update(0,0);return {root,update};
}
