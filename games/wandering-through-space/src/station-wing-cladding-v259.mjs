import * as T from '../vendor/three/three.module.min.js';
// Original fictional visual artwork for the independently authored satin
// swept panels only; no source hull, operational hardware or geometry change.
// U runs aft→leading chord, V follows the exact original wing loft stations.
const W=256,H=512,roots=new WeakMap();
const atlasUrl=new URL('../assets/station-v168/wing-cladding-v259/wing-satin.webp',import.meta.url).href;
function configure(map){map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.wrapS=map.wrapT=T.ClampToEdgeWrapping;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=true;map.userData.sourceTopUV=true;map.userData.orbitalBilinear=true;map.needsUpdate=true;return map;}
const defaultLoad=url=>new Promise((ok,fail)=>new T.TextureLoader().load(url,ok,undefined,fail));
export function prepareWingCladding(root){
 if(!root||roots.has(root))return false;
 const wings=root.children.filter(o=>o.name.startsWith('Matched decorative wing '));if(wings.length!==2)return false;
 const slots=[],cache=new Map();
 for(const wing of wings){const panels=wing.children.filter(o=>o.isMesh&&o.name.startsWith('Swept metallic panel shell / '));if(panels.length!==3)return false;
 for(const o of panels){const g=o.geometry,p=g.attributes.position;if(p.count!==64||!g.index||g.attributes.uv||o.material.map)return false;const a=new Float32Array(p.count*2);for(let i=0;i<8;i++){
 let min=Infinity,max=-Infinity,z=0;for(let j=0;j<8;j++){const k=i*8+j;min=Math.min(min,p.getX(k));max=Math.max(max,p.getX(k));z=Math.abs(p.getZ(k));}
 if(max-min<.1||z<9.39||z>46.21)return false;
 for(let j=0;j<8;j++){const k=i*8+j;a[2*k]=(p.getX(k)-min)/(max-min);a[2*k+1]=(z-9.4)/36.8;}
 }slots.push({o,uv:new T.BufferAttribute(a,2)});}
 }
 for(const {o,uv} of slots){if(!cache.has(o.material)){const m=o.material.clone();m.userData={...m.userData,stationWingCladding:true};cache.set(o.material,m);}o.material=cache.get(o.material);o.geometry.setAttribute('uv',uv);}
 roots.set(root,{materials:[...cache.values()],released:false,map:null,pending:null,retryAt:0});return true;
}
const record=deck=>{const hull=deck?.userData?.stationV168?.hull||deck;return roots.get(hull?.getObjectByName('Astra decorative matched wing shells'));};
let shared=null;
function acquire(load){let s=shared;if(!s){s={refs:0,retired:false,map:null};shared=s;s.promise=Promise.resolve().then(()=>load(atlasUrl)).then(map=>{if(!map?.isTexture||map.image?.width!==W||map.image?.height!==H){map?.dispose?.();throw Error('Original wing cladding atlas invalid');}if(s.retired){map.dispose();throw Error('Wing cladding retired');}s.map=configure(map);return map;}).catch(e=>{if(shared===s)shared=null;throw e;});}s.refs++;let done=false;return{promise:s.promise,release(){if(done)return;done=true;if(--s.refs===0){s.retired=true;if(shared===s)shared=null;s.map?.dispose();s.map=null;}}};}
const YES=Promise.resolve(true),NO=Promise.resolve(false);
export function requestWingCladding(deck,{load=typeof document==='undefined'?null:defaultLoad,now=performance.now()}={}){
 const r=record(deck);if(!r||r.released||!load||now<r.retryAt)return NO;if(r.map)return YES;if(r.pending)return r.pending;const lease=acquire(load);r.lease=lease;
 const p=lease.promise.then(map=>{if(r.released||r.lease!==lease)return false;for(const m of r.materials){m.map=map;m.needsUpdate=true;}r.map=map;return true;}).catch(()=>{if(r.lease===lease){lease.release();r.lease=null;if(!r.released)r.retryAt=Math.max(now,performance.now())+10000;}return false;}).finally(()=>{if(r.pending===p)r.pending=null;});return r.pending=p;
}
export function releaseWingCladding(deck){const r=record(deck);if(!r||r.released)return;r.released=true;for(const m of r.materials){m.map=null;m.needsUpdate=true;}r.map=null;r.lease?.release();r.lease=null;}
