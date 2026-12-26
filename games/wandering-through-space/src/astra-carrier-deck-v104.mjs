import * as T from '../vendor/three/three.module.min.js';
import layout from '../assets/carrier/astra-layout-v104.mjs';
// Independently sourced deck/corridor/pilot seat. Franchise hull and old Surveyor display excluded.
export const ASTRA_LAYOUT=layout;
export const ASTRA_SECTIONS=Object.freeze(['dock','crew','transit','control','Hatch_1','Hatch_2','Hatch_3']);
const clamp=x=>Math.max(0,Math.min(1,Number(x)||0)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const decode=(s,C)=>new C(Uint8Array.from(atob(s),x=>x.charCodeAt(0)).buffer);
const doorIndex=id=>layout.doors.findIndex(d=>d.id===id);
const files={
 high:{dock:()=>import('../assets/carrier/astra-deck-high-dock-v104.mjs'),crew:()=>import('../assets/carrier/astra-deck-high-crew-v104.mjs'),transit:()=>import('../assets/carrier/astra-deck-high-transit-v104.mjs'),control:()=>import('../assets/carrier/astra-deck-high-control-v104.mjs'),Hatch_1:()=>import('../assets/carrier/astra-deck-high-Hatch_1-v104.mjs'),Hatch_2:()=>import('../assets/carrier/astra-deck-high-Hatch_2-v104.mjs'),Hatch_3:()=>import('../assets/carrier/astra-deck-high-Hatch_3-v104.mjs'),materials:()=>import('../assets/carrier/astra-materials-high-v104.mjs'),base:()=>import('../assets/carrier/astra-maps-high-base-v104.mjs'),pbr:()=>import('../assets/carrier/astra-maps-high-pbr-v104.mjs')},
 low:{dock:()=>import('../assets/carrier/astra-deck-low-dock-v104.mjs'),crew:()=>import('../assets/carrier/astra-deck-low-crew-v104.mjs'),transit:()=>import('../assets/carrier/astra-deck-low-transit-v104.mjs'),control:()=>import('../assets/carrier/astra-deck-low-control-v104.mjs'),Hatch_1:()=>import('../assets/carrier/astra-deck-low-Hatch_1-v104.mjs'),Hatch_2:()=>import('../assets/carrier/astra-deck-low-Hatch_2-v104.mjs'),Hatch_3:()=>import('../assets/carrier/astra-deck-low-Hatch_3-v104.mjs'),materials:()=>import('../assets/carrier/astra-materials-low-v104.mjs'),base:()=>import('../assets/carrier/astra-maps-low-base-v104.mjs'),pbr:()=>import('../assets/carrier/astra-maps-low-pbr-v104.mjs')}
};
function texture(data,srgb){return new Promise((ok,fail)=>new T.TextureLoader().load(data,t=>{t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=4;t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;ok(t);},undefined,fail))}
function material(s,name){
 let cached=s.materialCache.get(name);if(cached)return cached;
 let md=null;for(const o of Object.values(s.meta)){if(o[name]){md=o[name];break}}
 if(!md)throw Error('missing Astra material '+name);
 const m=new T.MeshStandardMaterial({color:new T.Color(...md.color.slice(0,3)),roughness:md.roughness,metalness:md.metalness,emissive:new T.Color(...md.emissive.slice(0,3)),emissiveIntensity:md.emissiveIntensity,side:T.DoubleSide,transparent:md.alpha<.995,opacity:md.alpha,depthWrite:md.alpha>=.995});m.name=name;
 cached=(async()=>{
  if(typeof Image!=='undefined'){
   async function map(kind,prop,srgb,finish){const texName=md.maps[kind];if(!texName)return;let tex=s.textureCache.get(texName+'|'+srgb);if(!tex){const pkg=kind==='base'?s.base:s.pbr;if(!pkg)return;const data=(await pkg)[texName];if(!data)return;tex=texture(data,srgb);s.textureCache.set(texName+'|'+srgb,tex)}try{m[prop]=await tex;finish?.();}catch{}}
   const work=[map('base','map',true,()=>m.color.set(0xffffff))];
   if(!s.software)work.push(map('normal','normalMap',false),map('rough','roughnessMap',false,()=>m.roughness=1),map('metal','metalnessMap',false,()=>m.metalness=1),map('emissive','emissiveMap',true,()=>m.emissive.set(0xffffff)),map('ao','aoMap',false));
   await Promise.all(work);
  }m.needsUpdate=true;return m;
 })();s.materialCache.set(name,cached);return cached;
}
export async function ensureAstraSection(root,id){
 const s=root.userData.astra;if(!s||!ASTRA_SECTIONS.includes(id))throw Error('unknown section '+id);
 if(s.loaded.has(id))return s.loaded.get(id);
 if(s.pending.has(id))return s.pending.get(id);
 const pending=(async()=>{
  const {default:d}=await files[s.lod][id]();const group=new T.Group();group.name='Astra '+id;
  const di=doorIndex(id);if(di>=0)group.position.set(...layout.doors[di].closed);
  const mats=await Promise.all(d.parts.map(p=>material(s,p.material)));
  for(let i=0;i<d.parts.length;i++){
   const p=d.parts[i],geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.BufferAttribute(Float32Array.from(decode(p.p,Int16Array),x=>x*p.scale),3));
   geo.setAttribute('normal',new T.BufferAttribute(Float32Array.from(decode(p.n,Int16Array),x=>x/32767),3));
   const uv=Float32Array.from(decode(p.uv,Uint16Array),(x,j)=>p.uvMin[j%2]+p.uvRange[j%2]*x/65535);
   geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setAttribute('uv1',new T.BufferAttribute(uv.slice(),2));
   geo.setIndex(new T.BufferAttribute(decode(p.i,Uint16Array),1));geo.computeBoundingBox();geo.computeBoundingSphere();
   const mesh=new T.Mesh(geo,mats[i]);mesh.position.set(...p.pivot);mesh.name=id+' / '+p.material;mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  }
  if(s.disposed){group.traverse(o=>o.geometry?.dispose());return null;}
  root.add(group);s.loaded.set(id,group);s.triangles+=d.triangles;
  if(di>=0)setAstraDoor(root,id,s.doorProgress[id]);return group;
 })();s.pending.set(id,pending);try{return await pending}finally{s.pending.delete(id)}
}
export async function loadAstraCarrierDeck({software=false,sections=ASTRA_SECTIONS,dockedCraft='surveyor'}={}){
 const root=new T.Group();root.name='Astra independently authored carrier interior / original exterior pending';
 const lod=software?'low':'high',meta=(await files[lod].materials()).default;
 const state={lod,software,meta,loaded:new Map(),pending:new Map(),doorProgress:Object.fromEntries(layout.doors.map(d=>[d.id,0])),materialCache:new Map(),textureCache:new Map(),triangles:0,dockedCraft,disposed:false,base:typeof Image!=='undefined'?files[lod].base().then(m=>m.default):null,pbr:!software&&typeof Image!=='undefined'?files[lod].pbr().then(m=>m.default):null};
 root.userData.astra=state;await Promise.all([...new Set(sections)].map(id=>ensureAstraSection(root,id)));return root;
}
export function astraZone(x,z,pad=0){return layout.zones.find(q=>x>=q.minX+pad-1e-7&&x<=q.maxX-pad+1e-7&&Math.abs(z)<q.width*.5-pad+1e-7)?.id||null;}
export function setAstraDoor(root,id,progress){
 const s=root.userData.astra,d=layout.doors.find(x=>x.id===id);if(!s||!d)return false;
 const p=clamp(progress),v=smooth(p);s.doorProgress[id]=p;const g=s.loaded.get(id);if(g)g.position.set(...d.closed.map((a,j)=>a+(d.open[j]-a)*v));return true;
}
export function getAstraDoorBox(id,progress){const d=layout.doors.find(x=>x.id===id);if(!d)return null;const v=smooth(progress);return {id,center:d.closed.map((a,j)=>a+(d.open[j]-a)*v),size:d.size};}
export function setAstraDockedCraft(root,craft){if(!['surveyor','hovercar',null].includes(craft))return false;root.userData.astra.dockedCraft=craft;return true;}
export function astraDoorProgress(root,id){return root.userData.astra?.doorProgress[id]||0;}
export function astraCollisionBoxes(root,{dockedCraft=root?.userData.astra?.dockedCraft??null}={}){
 const s=root?.userData.astra;return [...layout.boxes,...layout.doors.map(d=>getAstraDoorBox(d.id,s?.doorProgress[d.id]||0)),...(dockedCraft==='surveyor'?[layout.surveyor.proxy]:dockedCraft==='hovercar'?[layout.hovercar.proxy]:[])];
}
function intersects(box,x,y,z,r,height){
 const [cx,cy,cz]=box.center,[sx,sy,sz]=box.size;if(cy+sy/2<=y+.025||cy-sy/2>=y+height)return false;const dx=Math.max(0,Math.abs(x-cx)-sx/2),dz=Math.max(0,Math.abs(z-cz)-sz/2);return dx*dx+dz*dz<r*r;
}
export function canWalkAstra(root,x,z,{footY=0,radius=.28,height=1.76,allowMouthExit=false,dockedCraft=root?.userData.astra?.dockedCraft??null}={}){
 if(![x,z,footY,radius,height].every(Number.isFinite)||radius<0||height<=0)return false;
 const union=layout.zones.some(q=>x>=q.minX-radius&&x<=q.maxX+radius&&Math.abs(z)<=q.width*.5-radius);
 if(!union&&!(allowMouthExit&&x<-35&&Math.abs(z)<6-radius))return false;
 if(!allowMouthExit&&(x<-35+radius||x>16-radius))return false;
 return !astraCollisionBoxes(root,{dockedCraft}).some(b=>intersects(b,x,footY,z,radius,height));
}
export function astraFloorY(x,z){return layout.zones.some(q=>x>=q.minX&&x<=q.maxX&&Math.abs(z)<=q.width*.5)?0:null;}
export function moveAstraCapsule(root,from,to,opts={}){
 const dx=to[0]-from[0],dz=to[1]-from[1],n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.10)),out=[...from];
 for(let i=1;i<=n;i++){let x=from[0]+dx*i/n,z=from[1]+dz*i/n;if(!canWalkAstra(root,x,z,opts))return {position:out,blocked:true};out[0]=x;out[1]=z;}return {position:out,blocked:false};
}
export function placeAstraDockedCraft(root,craft,kind='surveyor'){
 if(!craft||!setAstraDockedCraft(root,kind))return false;
 const d=kind==='surveyor'?layout.surveyor:kind==='hovercar'?{center:layout.hovercar.alternateSlot,yaw:layout.hovercar.yaw}:null;if(!d)return false;
 craft.position.set(...d.center);craft.rotation.set(0,d.yaw,0);craft.name='Astra docked '+kind;root.add(craft);return true;
}
export function disposeAstraCarrierDeck(root){
 const s=root?.userData.astra;if(!s)return;s.disposed=true;for(const g of s.loaded.values()){g.traverse(o=>o.geometry?.dispose());g.removeFromParent()}
 for(const p of s.materialCache.values())p.then(m=>m.dispose());for(const p of s.textureCache.values())p.then(t=>t.dispose()).catch(()=>{});s.loaded.clear();
}
