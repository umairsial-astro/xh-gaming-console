import * as T from '../vendor/three/three.module.min.js';
// Seven complete, welded original side-panel components of the exact low
// transit source; genuine already-decoded hall atlas. No new artwork, UVs,
// geometry, gameplay collision, or texture allocation. GPU/high retain their
// entire original atlas and never use this render-only material partition.
const SOURCE=Object.freeze({vertices:32811,indices:66252,hash:0x206463c5,pivot:[-1.2333681499999996,1.48,-.4671238],ranges:[[2475,2499],[2511,2585],[4548,4570],[4582,4656],[6591,6614],[6626,6697],[8643,8667],[8679,8751],[10293,10318],[10330,10407],[14164,14187],[14199,14270],[14857,14879],[14891,14963]]});
function fingerprint(arrays){let h=2166136261;for(const a of arrays)for(const x of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))h=Math.imul(h^x,16777619)>>>0;return h;}
export function restoreAstraTransitPanels(group,{software=false,hallSourceDetail=false}={}){
 if(!group||!software||hallSourceDetail||group.userData.sourceTransitPanels||group.userData.sourceCargoAtlas?.sourceHash!=='3f9abdac')return false;
 const mesh=group.children.find(o=>o.name==='transit / hall__1___Default'&&o.isMesh&&o.material?.name==='hall__1___Default'),g=mesh?.geometry,source=mesh?.material,img=source?.map?.image,a=g?.attributes;
 if(!a?.position||a.position.count!==SOURCE.vertices||g.index?.count!==SOURCE.indices||!a.normal||!a.uv||!a.uv1||!img||img.width!==512||img.height!==512||source.map.colorSpace!==T.SRGBColorSpace||mesh.position.toArray().some((x,i)=>Math.abs(x-SOURCE.pivot[i])>1e-9))return false;
 const idx=g.index.array;if(fingerprint([a.position.array,a.normal.array,a.uv.array,a.uv1.array,idx])!==SOURCE.hash)return false;
 const selected=new Uint8Array(idx.length/3);for(const [lo,hi]of SOURCE.ranges)selected.fill(1,lo,hi+1);
 const remap=new Map(),unique=[],panelIndex=new Uint16Array(688*3),rest=new idx.constructor(idx.length-panelIndex.length);let p=0,r=0;
 for(let f=0;f<selected.length;f++)for(let j=0;j<3;j++){const k=idx[f*3+j];if(selected[f]){let v=remap.get(k);if(v===undefined){v=unique.length;remap.set(k,v);unique.push(k);}panelIndex[p++]=v;}else rest[r++]=k;}
 if(p!==panelIndex.length||r!==rest.length||unique.length!==866)return false;
 const panelG=new T.BufferGeometry();for(const [key,attr]of Object.entries(a)){const ar=new attr.array.constructor(unique.length*attr.itemSize);for(let i=0;i<unique.length;i++)ar.set(attr.array.subarray(unique[i]*attr.itemSize,(unique[i]+1)*attr.itemSize),i*attr.itemSize);panelG.setAttribute(key,new T.BufferAttribute(ar,attr.itemSize,attr.normalized));}panelG.setIndex(new T.BufferAttribute(panelIndex,1));panelG.computeBoundingBox();panelG.computeBoundingSphere();
 const panel=new T.Mesh(panelG,source);panel.name='Native transit side panels / original authored atlas';panel.position.copy(mesh.position);panel.quaternion.copy(mesh.quaternion);panel.scale.copy(mesh.scale);panel.castShadow=mesh.castShadow;panel.receiveShadow=mesh.receiveShadow;panel.userData.astraSourceTransitPanels=true;
 g.setIndex(new T.BufferAttribute(rest,1));group.add(panel);group.userData.sourceTransitPanels={sourceFaces:688,sourceVertices:866,remainingFaces:rest.length/3,sourceHash:SOURCE.hash.toString(16)};return true;
}
