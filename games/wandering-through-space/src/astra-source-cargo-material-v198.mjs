import * as T from '../vendor/three/three.module.min.js';
// Exact genuine native low transit source cargo components, not a new model or texture. Existing source CPU atlas already decoded by material loader.
const SOURCE=Object.freeze({vertices:32811,indices:67632,firstFace:15956,lastFace:16415,hash:0x3f9abdac,pivot:[-1.2333681499999996,1.48,-.4671238]});
function fingerprint(arrays){let h=2166136261;for(const a of arrays)for(const x of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))h=Math.imul(h^x,16777619)>>>0;return h;}
export function restoreAstraCargoMaterial(group,{software=false,hallSourceDetail=false}={}){
 if(!group||!software||hallSourceDetail||group.userData.sourceCargoAtlas)return false;
 const m=group.children.find(o=>o.isMesh&&o.material?.name==='hall__1___Default'&&o.geometry?.attributes.position.count===SOURCE.vertices&&o.geometry.index?.count===SOURCE.indices);if(!m)return false;
 const g=m.geometry,mat=m.material,map=mat.map,img=map?.image;if(!img||img.width!==512||img.height!==512||m.position.toArray().some((x,j)=>Math.abs(x-SOURCE.pivot[j])>1e-9)||!g.attributes.normal||!g.attributes.uv)return false;
 const index=g.index.array;if(fingerprint([g.attributes.position.array,g.attributes.normal.array,g.attributes.uv.array,index])!==SOURCE.hash)return false;
 const start=SOURCE.firstFace*3,end=(SOURCE.lastFace+1)*3,selection=index.subarray(start,end),remap=new Map(),unique=[],ci=new Uint16Array(selection.length);
 for(let i=0;i<selection.length;i++){let n=remap.get(selection[i]);if(n===undefined){n=unique.length;unique.push(selection[i]);remap.set(selection[i],n);}ci[i]=n;}
 const cargoG=new T.BufferGeometry();for(const [key,attr]of Object.entries(g.attributes)){const ar=new attr.array.constructor(unique.length*attr.itemSize);for(let i=0;i<unique.length;i++)ar.set(attr.array.subarray(unique[i]*attr.itemSize,(unique[i]+1)*attr.itemSize),i*attr.itemSize);cargoG.setAttribute(key,new T.BufferAttribute(ar,attr.itemSize,attr.normalized));}cargoG.setIndex(new T.BufferAttribute(ci,1));cargoG.computeBoundingBox();cargoG.computeBoundingSphere();
 const rest=new index.constructor(index.length-selection.length);rest.set(index.subarray(0,start),0);rest.set(index.subarray(end),start);g.setIndex(new T.BufferAttribute(rest,1));
 const cargo=new T.Mesh(cargoG,mat);cargo.name='Native transit cargo / original authored atlas';cargo.position.copy(m.position);cargo.quaternion.copy(m.quaternion);cargo.scale.copy(m.scale);cargo.castShadow=m.castShadow;cargo.receiveShadow=m.receiveShadow;cargo.userData.astraSourceCargoAtlas=true;group.add(cargo);
 group.userData.sourceCargoAtlas={sourceFaces:selection.length/3,remainingFaces:rest.length/3,sourceVertexIds:unique.length,sourceHash:SOURCE.hash.toString(16)};return true;
}
