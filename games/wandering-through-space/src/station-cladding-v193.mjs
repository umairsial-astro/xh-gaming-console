import * as T from '../vendor/three/three.module.min.js';
// Original cladding on two independently authored v168 pressure enclosures.
// Exact existing low/high source topology and UV0; never touch the supplied
// main hull, original logo, native shutters, source rails or collisions.
export const STATION_CLADDING=Object.freeze([
 Object.freeze({node:'XH_Crew_Pressure_Module',file:'pressure-module-cladding.png',vertices:292,indexCount:522,hash:'3a814666'}),
 Object.freeze({node:'XH_Raised_Crew_Hall',file:'crew-hall-cladding.png',vertices:288,indexCount:426,hash:'565fb35c'})
]);
const url=file=>new URL('../assets/station-v168/cladding-v193/'+file,import.meta.url).href;
function fingerprint(g){let h=2166136261>>>0;for(const a of [g?.attributes?.position?.array,g?.attributes?.normal?.array,g?.attributes?.uv?.array,g?.index?.array]){if(!a)return null;for(const c of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))h=Math.imul(h^c,16777619)>>>0;}return h.toString(16).padStart(8,'0');}
export function prepareStationCladding(hull){
 if(!hull||hull.userData.stationCladding)return hull?.userData.stationCladding||null;
 const entries=[];
 for(const spec of STATION_CLADDING){
  const o=hull.getObjectByName(spec.node),g=o?.geometry,m=o?.material;
  if(!o?.isMesh||!m?.isMeshStandardMaterial||m.name!=='XH_Pearl_White_Metal'||m.map||g?.attributes?.position?.count!==spec.vertices||g?.index?.count!==spec.indexCount||fingerprint(g)!==spec.hash)return null;
  entries.push({o,original:m,spec});
 }
 // Clone the two *materials only* before the pilot's shared source clone
 // is made. Later source/clone views share one atlas and one material.
 for(const e of entries){const m=e.original.clone();m.userData={...m.userData,stationCladdingV193:true};e.o.material=m;e.material=m;}
 return hull.userData.stationCladding={entries,disposed:false,ready:false,pending:null,lease:null,error:null,retryAt:0};
}
function defaultLoader(path){return new Promise((ok,fail)=>new T.TextureLoader().load(path,ok,undefined,fail));}
let shared=null;const YES=Promise.resolve(true),NO=Promise.resolve(false);
function configure(t){
 t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;
 // glTF UV v=0 is top row. CPU and GPU read the identical authored atlas.
 t.userData.sourceTopUV=true;t.userData.stationCladdingV193=true;t.userData.orbitalBilinear=true;t.needsUpdate=true;return t;
}
function acquire(load){
 let s=shared;
 if(!s){s={refs:0,retired:false,maps:null,promise:null};shared=s;
  s.promise=Promise.allSettled(STATION_CLADDING.map(q=>Promise.resolve().then(()=>load(url(q.file))))).then(results=>{
   const good=results.filter(r=>r.status==='fulfilled').map(r=>r.value),bad=results.find(r=>r.status==='rejected');
   if(bad||good.some(t=>!t?.isTexture||t.image?.width!==1024||t.image?.height!==1024)){for(const t of good)t?.dispose?.();throw bad?.reason||Error('Original station cladding atlas dimensions unavailable');}
   const maps=good.map(configure);
   if(s.retired){for(const t of maps)t.dispose();throw Error('Station cladding owner released');}
   s.maps=maps;return maps;
  }).catch(e=>{if(shared===s)shared=null;throw e;});
 }
 s.refs++;let released=false;
 return {promise:s.promise,release(){if(released)return;released=true;if(--s.refs===0){s.retired=true;if(shared===s)shared=null;for(const t of s.maps||[])t.dispose();s.maps=null;}}};
}
const record=deck=>deck?.userData?.stationV168?.hull?.userData?.stationCladding||deck?.userData?.stationCladding;
export function requestStationCladding(deck,{load=typeof document==='undefined'?null:defaultLoader,now=performance.now()}={}){
 const r=record(deck);if(!r||r.disposed||!load)return NO;
 if(r.ready)return YES;if(r.pending)return r.pending;if(now<r.retryAt)return NO;
 const lease=acquire(load);r.lease=lease;
 const p=lease.promise.then(maps=>{
  if(r.disposed||r.lease!==lease)return false;
  for(let i=0;i<r.entries.length;i++){const m=r.entries[i].material;m.map=maps[i];m.needsUpdate=true;}
  r.ready=true;r.error=null;return true;
 }).catch(error=>{if(r.lease===lease){lease.release();r.lease=null;if(!r.disposed){r.error=String(error?.message||error);r.retryAt=Math.max(now,performance.now())+10000;}}return false;}).finally(()=>{if(r.pending===p)r.pending=null;});
 r.pending=p;return p;
}
export function releaseStationCladding(deck){
 const r=record(deck);if(!r||r.disposed)return;r.disposed=true;
 // Remove shared texture references before normal source model disposal;
 // the shared lease disposes atlas textures only after the last source owner.
 for(const e of r.entries){e.material.map=null;e.material.needsUpdate=true;}
 r.lease?.release();r.lease=null;r.ready=false;
}
