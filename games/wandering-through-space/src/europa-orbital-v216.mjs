// Historical Galileo/Voyager source for the physical-direction outer sky.
// Geographic map axes preserved; game body rotation and phase are illustrative.
import * as T from '../vendor/three/three.module.min.js';
const sourceURL='https://astrogeology.usgs.gov/search/map/europa_voyager_galileo_ssi_global_mosaic_500m';
const label='Historical Galileo/Voyager USGS grayscale mosaic · variable native resolution, dark slate = absent source, including south cap · illustrative rotation/phase; not live';
const fallback='Untextured reconstructed Europa · no loaded historical Galileo/Voyager map; illustrative rotation/phase';
const absent='Europa not rendered in this saved sky reference mode';
export function europaOuterVisualStatus(state='unrequested'){
 return Object.freeze({bodyId:'europa',state,sourceURL,ready:state==='ready',referenceOnly:true,live:false,rotationCalibrated:false,measuredTerrain:false,label:state==='ready'?label:state==='absent'?absent:fallback});
}
export function shouldLoadEuropaOuter({bounds,angularRadiusRad,selected=false}){
 // Angular radius, not arbitrary world proxy; never start offscreen.
 return !!bounds&&Number.isFinite(angularRadiusRad)&&angularRadiusRad>=(selected ? .002 : .006);
}
const paths=Object.freeze({low:new URL('../assets/planetary/europa/galileo-voyager-500m-low.webp',import.meta.url).href,high:new URL('../assets/planetary/europa/galileo-voyager-500m-high.webp',import.meta.url).href});
export const europaOuterMapURL=low=>paths[low?'low':'high'];
const entries=new Map();
const defaultLoader=url=>new T.TextureLoader().loadAsync(url);
// One in-flight source request per URL, shared across sky scenes. Each
// controller owns a lease; on final release the texture is disposed, including
// the case where the scene closed while image decode was still pending.
export function acquireEuropaOuterMap(low,{textureLoader=defaultLoader}={}){
 const url=europaOuterMapURL(low),width=low?1024:2048;
 let entry=entries.get(url);
 if(!entry){
  entry={refs:0,texture:null,failed:false,promise:null};entries.set(url,entry);
  entry.promise=Promise.resolve().then(()=>textureLoader(url)).then(tex=>{
   if(tex?.image?.width!==width||tex.image.height!==width/2){tex?.dispose?.();throw Error('Europa Galileo/Voyager source map dimensions mismatch');}
   tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping;tex.wrapT=T.ClampToEdgeWrapping;tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=false;tex.anisotropy=low?1:4;tex.userData.orbitalBilinear=true;tex.needsUpdate=true;
   entry.texture=tex;if(!entry.refs){tex.dispose();if(entries.get(url)===entry)entries.delete(url);}return tex;
  }).catch(error=>{entry.failed=true;if(entries.get(url)===entry)entries.delete(url);throw error;});
 }
 ++entry.refs;let released=false;
 return {promise:entry.promise,release(){if(released)return;released=true;if(--entry.refs===0&&(entry.texture||entry.failed)){entry.texture?.dispose();if(entries.get(url)===entry)entries.delete(url);}}};
}
