import * as T from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three-loader/GLTFLoader.js';
import {BODIES} from './cosmos-data-v160.mjs';
export const PLANET_ASSET_IDS=Object.freeze(['mercury','venus','earth','mars','jupiter','saturn','uranus','neptune','moon','pluto']);
const modules=new Map();
export function loadPlanetModule(id){
 if(!PLANET_ASSET_IDS.includes(id))return Promise.reject(new RangeError('Unknown planetary asset '+id));
 if(!modules.has(id))modules.set(id,import(new URL('./planetary/'+id+'.mjs',import.meta.url).href).catch(e=>{modules.delete(id);throw e;}));
 return modules.get(id);
}
export function releaseModel(root){
 const geometries=new Set(),materials=new Set(),textures=new Set();
 root?.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});
 root?.removeFromParent();geometries.forEach(g=>g.dispose());textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());
}
export async function loadModel(url){
 const response=await fetch(url);if(!response.ok)throw new Error('Model unavailable: '+response.status);
 const gltf=await new GLTFLoader().parseAsync(await response.arrayBuffer(),new URL('.',url).href);return gltf.scene;
}
// Only exclusive survey GLTF parses own their original decoded bitmaps.
// Keep ownership separately from mutable material slots: Apollo high optical
// replaces the old source map while the survey is still active.
const surveyBitmapOwners=new WeakMap(),retiredSurveyRoots=new WeakSet();
export async function loadSurveyModel(url){
 const exclusive=!T.Cache.enabled,root=await loadModel(url),Bitmap=globalThis.ImageBitmap;
 // An enabled global Three cache could share decoded external images. Never
 // claim or close a shared/cache-owned image, even if it is an ImageBitmap.
 if(!exclusive||T.Cache.enabled||typeof Bitmap!=='function')return root;
 const images=new Set();root.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[])for(const t of Object.values(m)){const image=t?.isTexture?t.image:null;if(image instanceof Bitmap)images.add(image);}});
 if(images.size)surveyBitmapOwners.set(root,images);
 return root;
}
export function releaseSurveyModel(root){
 if(!root||retiredSurveyRoots.has(root))return;
 const images=new Set();retiredSurveyRoots.add(root);root.traverse(o=>{const owned=surveyBitmapOwners.get(o);if(!owned)return;surveyBitmapOwners.delete(o);retiredSurveyRoots.add(o);for(const image of owned)images.add(image);});
 // Release renderer-side resources first. Native GLTFLoader ImageBitmaps are
 // caller-owned and Texture.dispose() alone does not close their decoded data.
 try{releaseModel(root);}finally{for(const image of images)image.close();}
}
/** Synchronous handle, deferred bytes. Each owner disposes only its own model. */
export function makePlanetGlobe(id){
 const body=BODIES.find(b=>b.id===id),g=new T.Group(),axis=new T.Group();
 if(!body)throw new RangeError('Unknown planet '+id);
 g.name=body.name+' / uploaded Blender asset';g.userData.assetStatus='loading';g.add(axis);
 let disposed=false,loaded=null,weatherVisible=true,visualUpdate=null;const clouds=[];axis.rotation.z=(body.tiltDeg||0)*Math.PI/180;
 g.ready=loadPlanetModule(id).then(async module=>{
  const root=await loadModel(module.profile.globeUrl);if(disposed){releaseModel(root);return null;}
  loaded=root;axis.add(root);g.userData.profile=module.profile;g.userData.sampleWeather=module.sampleWeather;visualUpdate=module.updateVisual;
  if(id==='saturn'&&module.profile.rings?.historicalRadialSource==='PIA11142'){
   let texture=null;
   try{texture=await new T.TextureLoader().loadAsync(module.profile.ringTextureUrl);if(disposed){texture.dispose();return null;}
    const ring=root.getObjectByName(module.profile.globeNodes.rings),pos=ring?.geometry?.attributes.position,uv=ring?.geometry?.attributes.uv;
    if(!ring?.isMesh||!pos||!uv||uv.count!==pos.count||!ring.material?.map)throw Error('Native Saturn ring source missing');
    for(let i=0;i<pos.count;i++){const r=Math.hypot(pos.getX(i),pos.getZ(i))*module.profile.equatorialRadiusKm,u=(r-66900)/(140612-66900);if(Math.abs(u-uv.getX(i))>1e-5||Math.abs(uv.getY(i)-.5)>1e-6)throw Error('Native Saturn radial UV mismatch');}
    texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;texture.generateMipmaps=false;texture.userData.orbitalBilinear=true;texture.needsUpdate=true;
    const old=ring.material.map;ring.material.map=texture;ring.material.transparent=true;ring.material.depthWrite=false;ring.material.needsUpdate=true;ring.receiveShadow=false;old.dispose();g.userData.saturnRingSource='PIA11142 · historical radial reference';texture=null;
   }catch(err){texture?.dispose();if(disposed)return null;g.userData.saturnRingSource='Reconstructed source fallback (Cassini radial reference unavailable)';}
  }
  const historicalJupiter=id==='jupiter'&&new URL(module.profile.globeUrl).pathname.endsWith('/jupiter-cassini-rings.glb');
  if(historicalJupiter){g.name='Jupiter / historical Cassini cloud mosaic';root.traverse(o=>{if(!o.isMesh)return;if(o.name===module.profile.globeNodes?.surface&&o.material?.map?.flipY===false){o.material.map.userData.sourceTopUV=true;} });}
  root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=!(historicalJupiter&&o.name.startsWith('Jupiter_Ring_'))&&!(id==='saturn'&&o.name===module.profile.globeNodes?.rings);const name=o.name+' '+(o.material?.name||'');const opaque=o.name===module.profile.globeNodes?.surface||id==='venus'||module.profile.opaqueCloudBase&&/cloud[_ ]deck/i.test(name);if(/cloud|atmosphere|haze/i.test(name)&&!opaque){clouds.push(o);o.visible=weatherVisible;}for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){m.depthWrite=!m.transparent;m.needsUpdate=true;}}});
  g.userData.assetStatus='ready';return root;
 }).catch(error=>{if(!disposed){g.userData.assetStatus='unavailable';g.userData.assetError=error.message;}return null;});
 g.setWeather=visible=>{weatherVisible=!!visible;for(const cloud of clouds)cloud.visible=weatherVisible;};
 g.update=ms=>{
  const t=Number.isFinite(ms)?ms:0,period=Math.abs(body.siderealHours||24)*3600000;
  if(loaded){loaded.rotation.y=(t%period)/period*Math.PI*2*Math.sign(body.siderealHours||1);visualUpdate?.(loaded,t/1000);}
  if(!visualUpdate)for(const cloud of clouds){cloud.userData.baseRotationY??=cloud.rotation.y;const p=g.userData.profile,w=g.userData.sampleWeather?.({timeSeconds:t/1000,latitudeDeg:0,longitudeDeg:0});const speed=Number(w?.cloudWindMps??w?.windMps)||0;cloud.rotation.y=cloud.userData.baseRotationY+(t/1000*speed/Math.max(1,(p?.radiusKm||body.radiusKm)*1000))%(Math.PI*2);}
 };
 g.dispose=()=>{if(disposed)return;disposed=true;g.removeFromParent();releaseModel(loaded);axis.clear();};return g;
}
export async function planetaryResource(id,{radius=12}={}){
 const module=await loadPlanetModule(id),mesh=makePlanetGlobe(id),root=await mesh.ready;if(!root)throw new Error(mesh.userData.assetError||'Planet asset unavailable');mesh.scale.setScalar(radius);
 return {mesh,displayRadius:radius,body:{...module.profile,radiusM:module.profile.radiusKm*1000},profile:module.profile,sampleWeather:module.sampleWeather,observationOnly:true,dispose:()=>mesh.dispose()};
}
