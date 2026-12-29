import * as T from '../vendor/three/three.module.min.js';
// Original illustrated fictional cladding on the two native authored decorative
// lofts, not an actual spacecraft structure or a recovered source texture.
// Preserve the exact positions/normals/indices, original PBR and all other parts.
const W=512,H=512,records=new WeakMap();
const url=new URL('../assets/station-v168/nose-pod-finish-v260/nose-pod-satin.webp',import.meta.url).href;
const defaultLoad=url=>new Promise((ok,fail)=>new T.TextureLoader().load(url,ok,undefined,fail));
const atlas=(u,v,pod)=>[(pod?258:2)/W+u*252/W,2/H+v*508/H];
export function prepareNosePodFinish(hull){
 if(!hull||records.has(hull))return false;
 const nose=hull.getObjectByName('Astra authored symmetric forward visual shroud'),wing=hull.getObjectByName('Astra decorative matched wing shells');
 const n=nose?.children.filter(o=>/^(Symmetric forward satin shell|Symmetric forward graphite shoulder bands)$/.test(o.name))||[];
 const pods=[];for(const g of wing?.children||[])for(const o of g.children)if(o.name.startsWith('Layered outer visual housing / '))pods.push(o);
 if(n.length!==2||pods.length!==6)return false;
 const entries=[],mapped=new Map();
 for(const o of [...n,...pods]){
  const pod=pods.includes(o),g=o.geometry,p=g.attributes.position,rows=pod?8:11,cols=pod?24:10;
  if(!o.isMesh||!o.material?.isMeshStandardMaterial||o.material.map||g.attributes.uv||p.count!==rows*cols||!g.index)return false;
  const expected=pod?(o.material.name==='XH_Pearl_White_Metal'?420:o.material.name==='XH_Brushed_Silver'?432:o.material.name==='XH original decorative graphite satin'?288:0):(o.name==='Symmetric forward satin shell'?504:120);
  if(g.index.count!==expected)return false;
  const stationX=pod?[-2.8,-4.4,-8,-19.4,-25.2,-29.2,-33,-34.35]:[11.6,13.8,16.25,19.5,23.5,27.5,31,35,38.6,41.4,42.4];
  const uv=new Float32Array(p.count*2);
  for(let i=0;i<rows;i++){
   const x=p.getX(i*cols),range=pod?[-34.35,-2.8]:[11.6,42.4];if(Math.abs(x-stationX[i])>.0001)return false;
   let width=0;for(let j=0;j<cols;j++){if(Math.abs(p.getX(i*cols+j)-x)>.0001)return false;width=Math.max(width,Math.abs(p.getZ(i*cols+j)));}if(!pod&&width<.1)return false;
   const v=pod?(range[1]-x)/(range[1]-range[0]):(x-range[0])/(range[1]-range[0]);
   for(let j=0;j<cols;j++){const k=i*cols+j,u=pod?Math.min(j,cols-j)/(cols/2):.5+.5*p.getZ(k)/width;uv.set(atlas(Math.max(0,Math.min(1,u)),Math.max(0,Math.min(1,v)),pod),2*k);}
  }entries.push({o,uv:new T.BufferAttribute(uv,2)});
 }
 for(const {o,uv} of entries){if(!mapped.has(o.material)){const m=o.material.clone();m.userData={...m.userData,stationNosePodFinish:true};mapped.set(o.material,m);}o.material=mapped.get(o.material);o.geometry.setAttribute('uv',uv);}
 records.set(hull,{materials:[...mapped.values()],pending:null,released:false,map:null,retryAt:0});return true;
}
const record=deck=>records.get(deck?.userData?.stationV168?.hull||deck);
let shared=null;
function acquire(load){let s=shared;if(!s){s={refs:0,retired:false,map:null};shared=s;s.promise=Promise.resolve().then(()=>load(url)).then(map=>{if(!map?.isTexture||map.image?.width!==W||map.image?.height!==H){map?.dispose?.();throw Error('Original nose and outer artwork unavailable');}if(s.retired){map.dispose();throw Error('Nose and outer finish owner retired');}map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.wrapS=map.wrapT=T.ClampToEdgeWrapping;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=true;map.userData.sourceTopUV=true;map.userData.orbitalBilinear=true;map.needsUpdate=true;return s.map=map;}).catch(e=>{if(shared===s)shared=null;throw e;});}s.refs++;let done=false;return{promise:s.promise,release(){if(done)return;done=true;if(--s.refs===0){s.retired=true;if(shared===s)shared=null;s.map?.dispose();s.map=null;}}};}
const YES=Promise.resolve(true),NO=Promise.resolve(false);
export function requestNosePodFinish(deck,{load=typeof document==='undefined'?null:defaultLoad,now=performance.now()}={}){
 const r=record(deck);if(!r||r.released||!load||now<r.retryAt)return NO;if(r.map)return YES;if(r.pending)return r.pending;const lease=acquire(load);r.lease=lease;
 const p=lease.promise.then(map=>{if(r.released||r.lease!==lease)return false;for(const m of r.materials){m.map=map;m.needsUpdate=true;}r.map=map;return true;}).catch(()=>{if(r.lease===lease){lease.release();r.lease=null;if(!r.released)r.retryAt=Math.max(now,performance.now())+10000;}return false;}).finally(()=>{if(r.pending===p)r.pending=null;});return r.pending=p;
}
export function releaseNosePodFinish(deck){const r=record(deck);if(!r||r.released)return;r.released=true;for(const m of r.materials){m.map=null;m.needsUpdate=true;}r.map=null;r.lease?.release();r.lease=null;}
