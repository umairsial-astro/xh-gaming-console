// Historical Galileo/Voyager source for the physical-direction outer sky.
// Geographic map axes preserved; nominal IAU orientation at the same historical centre epoch; phase representative.
import * as T from '../vendor/three/three.module.min.js';
const sourceURL='https://astrogeology.usgs.gov/search/map/callisto_galileo_voyager_global_mosaic_1km';
const label='Historical Galileo/Voyager USGS grayscale mosaic · input 0.4–60 km, 1 km nominal map · dark slate = unavailable/partial source including polar gaps · nominal IAU_CALLISTO orientation at frozen JPL centre epoch, representative phase; no live activity';
const fallback='Untextured reconstructed Callisto · no loaded historical Galileo/Voyager map; historical texture not resident; no live activity';
const absent='Callisto not rendered in this saved sky reference mode';
export function callistoOuterVisualStatus(state='unrequested',epoch=null){
 return Object.freeze({bodyId:'callisto',state,sourceURL,ready:state==='ready',referenceOnly:true,live:false,rotationCalibrated:false,sourceEpochUTC:Number.isFinite(epoch)?new Date(epoch).toISOString():null,orientationModel:'IAU_CALLISTO PCK00011, same dated snapshot; no apparent/light-time claim',measuredTerrain:false,label:state==='ready'?label:state==='absent'?absent:state==='resident'?'Historical Callisto map cached from earlier eligible view; outside current source visibility/detail demand.':fallback});
}
export function shouldLoadCallistoOuter({bounds,angularRadiusRad,selected=false}){
 // Angular radius, not arbitrary world proxy; never start offscreen.
 return !!bounds&&Number.isFinite(angularRadiusRad)&&angularRadiusRad>=(selected ? .002 : .006);
}
const paths=Object.freeze({low:new URL('../assets/planetary/callisto/galileo-voyager-low.webp',import.meta.url).href,high:new URL('../assets/planetary/callisto/galileo-voyager-high.webp',import.meta.url).href});
export const callistoOuterMapURL=low=>paths[low?'low':'high'];
const entries=new Map();
const defaultLoader=url=>new T.TextureLoader().loadAsync(url);
// One in-flight source request per URL, shared across sky scenes. Each
// controller owns a lease; on final release the texture is disposed, including
// the case where the scene closed while image decode was still pending.
export function acquireCallistoOuterMap(low,{textureLoader=defaultLoader}={}){
 const url=callistoOuterMapURL(low),width=low?1024:2048;
 let entry=entries.get(url);
 if(!entry){
  entry={refs:0,texture:null,failed:false,promise:null};entries.set(url,entry);
  entry.promise=Promise.resolve().then(()=>textureLoader(url)).then(tex=>{
   if(tex?.image?.width!==width||tex.image.height!==width/2){tex?.dispose?.();throw Error('Callisto Galileo/Voyager source map dimensions mismatch');}
   tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping;tex.wrapT=T.ClampToEdgeWrapping;tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=false;tex.anisotropy=low?1:4;tex.userData.orbitalBilinear=true;tex.needsUpdate=true;
   entry.texture=tex;if(!entry.refs){tex.dispose();if(entries.get(url)===entry)entries.delete(url);}return tex;
  }).catch(error=>{entry.failed=true;if(entries.get(url)===entry)entries.delete(url);throw error;});
 }
 ++entry.refs;let released=false;
 return {promise:entry.promise,release(){if(released)return;released=true;if(--entry.refs===0&&(entry.texture||entry.failed)){entry.texture?.dispose();if(entries.get(url)===entry)entries.delete(url);}}};
}
