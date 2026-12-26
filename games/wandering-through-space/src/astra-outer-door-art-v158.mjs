import * as T from '../vendor/three/three.module.min.js';
import {outerDoorProgress} from './astra-outer-door-state-v158.mjs';
const decode=(s,C)=>new C(Uint8Array.from(atob(s),x=>x.charCodeAt(0)).buffer);
const file={low:()=>import('../assets/carrier/astra-outer-hatches-low-v158.mjs'),high:()=>import('../assets/carrier/astra-outer-hatches-high-v158.mjs')};
export const OUTER_BAY_NAME='Astra exterior armored docking shutters';
const prefix='Astra outer shutter ';
export async function installAstraOuterDoors(shell,lod,sourceMaterials){
 const {default:d}=await file[lod]();const root=new T.Group();root.name=OUTER_BAY_NAME;const groups=new Map(),material=new Map();
 for(const p of d.parts){
  let g=groups.get(p.section);if(!g){g=new T.Group();g.name=prefix+p.section;groups.set(p.section,g);root.add(g);}
  const geo=new T.BufferGeometry();const pp=Float32Array.from(decode(p.p,Int16Array),v=>v*p.scale),nn=Float32Array.from(decode(p.n,Int16Array),v=>v/32767),uv=new Float32Array(pp.length/3*2);
  for(let i=0;i<pp.length/3;i++){uv[i*2]=(pp[i*3+2]+p.pivot[2])*.45;uv[i*2+1]=(pp[i*3+1]+p.pivot[1])*.45;}
  geo.setAttribute('position',new T.BufferAttribute(pp,3));geo.setAttribute('normal',new T.BufferAttribute(nn,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setIndex(new T.BufferAttribute(decode(p.i,Uint16Array),1));geo.computeBoundingBox();geo.computeBoundingSphere();
  let m=material.get(p.material);if(!m){m=sourceMaterials?.get(p.material);if(!m){const q=d.materials[p.material];m=new T.MeshStandardMaterial({color:new T.Color(...q.color),metalness:q.metalness,roughness:q.roughness,emissive:new T.Color(...q.color),emissiveIntensity:q.emission,side:T.DoubleSide});m.name=p.material;}material.set(p.material,m);}
  const mesh=new T.Mesh(geo,m);mesh.position.set(...p.pivot);mesh.name=p.section+' / '+p.material;mesh.castShadow=true;mesh.receiveShadow=true;g.add(mesh);
 }
 shell.add(root);setAstraOuterDoors(root,null);return d.triangles;
}
// Clone-safe native source names. Closed default and exact per-leaf nested pose.
export function setAstraOuterDoors(root,state){
 const g=root?.name===OUTER_BAY_NAME?root:root?.getObjectByName(OUTER_BAY_NAME);if(!g)return false;
 for(const [id,h,n]of [['dock',6.94,4],['garage',3.04,3]]){const q=outerDoorProgress(state,id),p=q*q*(3-2*q),dy=h/n;
  for(let i=0;i<n;i++){const panel=g.getObjectByName(prefix+id+'-'+i);if(!panel)continue;panel.position.set((.24+i*.37)*p,(h+.025+dy*.5-(i+.5)*dy)*p,0);}
 }
 return true;
}
