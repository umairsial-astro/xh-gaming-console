import * as T from '../vendor/three/three.module.min.js';
import {TRITON_ORIENTATION_SOURCE,tritonOrientationEpochValid} from './triton-orbit-orientation-v266.mjs';
// PIA18668 historical map. Source registration, not a current body attitude.
export const TRITON_VOYAGER=Object.freeze({source:'https://science.nasa.gov/photojournal/map-of-triton/',metadata:'https://astrogeology.usgs.gov/search/map/triton_voyager_2_global_color_mosaic_600m',credit:'NASA/JPL-Caltech/Lunar & Planetary Institute / Paul Schenk',id:'PIA18668',low:[1024,512],high:[2048,1024],lowCoverage:66.755451,highCoverage:66.843128});
const tritonPaths=Object.freeze({low:new URL('../assets/planetary/triton/pia18668/triton-voyager-low.webp',import.meta.url).href,high:new URL('../assets/planetary/triton/pia18668/triton-voyager-high.webp',import.meta.url).href});
export function tritonVoyagerAsset(software=false,quality='balanced'){
 const low=software||quality==='low';return {map:tritonPaths[low?'low':'high'],tritonVoyagerSource:true,tritonVoyagerSize:low?TRITON_VOYAGER.low:TRITON_VOYAGER.high,tritonVoyagerCoverage:low?TRITON_VOYAGER.lowCoverage:TRITON_VOYAGER.highCoverage,source:TRITON_VOYAGER.credit+' · Voyager 2 1989 historical processed colour, map released 2014'};
}
export function tritonVoyagerVisualStatus(spec,ready,epoch=null){
 const nominal=tritonOrientationEpochValid(epoch);
 return {ready:!!ready,source:TRITON_VOYAGER.source,orientationEpochMs:nominal?epoch:null,orientationSource:nominal?TRITON_ORIENTATION_SOURCE.pck:null,label:ready?'NASA/JPL-Caltech/LPI PIA18668 '+spec.tritonVoyagerSize.join('×')+' · Voyager 2 1989 processed colour · ~'+Math.round(spec.tritonVoyagerCoverage)+'% sphere-area source-mask estimate; charcoal north gap is no-data, faint gridlines retained; '+(nominal?'nominal IAU_TRITON PCK00011 at '+new Date(epoch).toISOString()+' (not measured current attitude)':'illustrative spin, no valid dated attitude'):'Triton Voyager PIA18668 source map not resident yet · no observed source texture currently shown'};
}
export function tritonSourceUV(direction){
 const [x,y,z]=direction,n=Math.hypot(x,y,z);if(!(n>0))return null;const u=((Math.atan2(z,-x)/(2*Math.PI)%1)+1)%1,lat=Math.asin(Math.max(-1,Math.min(1,y/n)));return {u,v:.5+lat/Math.PI,longitudeDeg:Math.hypot(x,z)<1e-12?null:u*360,latitudeDeg:lat*180/Math.PI};
}

// One exact historical image lease per tier, shared between the exterior
// controller and the Options viewer. No alternate source or generated fill.
const tritonEntries=new Map();
export function tritonVoyagerTier(url){
 if(url===tritonPaths.low)return 'low';
 if(url===tritonPaths.high)return 'high';
 return null;
}
export function loadTritonVoyagerTexture(loader,url){
 return new Promise((resolve,reject)=>{
  let pending;try{pending=loader.load(url,loaded=>queueMicrotask(()=>resolve(loaded||pending)),undefined,()=>queueMicrotask(()=>{pending?.dispose();reject(Error('Triton Voyager source unavailable: '+url));}));}
  catch(e){pending?.dispose();reject(e);}
 });
}
export function acquireTritonVoyagerMap(low,{textureLoader=url=>loadTritonVoyagerTexture(new T.TextureLoader(),url)}={}){
 const spec=tritonVoyagerAsset(low,low?'low':'high'),url=spec.map,[width,height]=spec.tritonVoyagerSize;
 let entry=tritonEntries.get(url),started=false;
 if(!entry){
  started=true;entry={refs:0,texture:null,failed:false,promise:null};tritonEntries.set(url,entry);
  // Invoke the real loader immediately so existing stream demand and its
  // concurrency budget retain their original scheduling behavior.
  entry.promise=new Promise((resolve,reject)=>{try{resolve(textureLoader(url));}catch(e){reject(e);}}).then(tex=>{
   if(!tex?.isTexture||tex.image?.width!==width||tex.image?.height!==height){tex?.dispose?.();throw Error('Triton Voyager source map dimensions mismatch');}
   tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping;tex.anisotropy=low?1:4;tex.userData.orbitalBilinear=true;tex.needsUpdate=true;
   entry.texture=tex;if(!entry.refs){tex.dispose();if(tritonEntries.get(url)===entry)tritonEntries.delete(url);}return tex;
  }).catch(error=>{entry.failed=true;if(tritonEntries.get(url)===entry)tritonEntries.delete(url);throw error;});
 }
 ++entry.refs;let released=false;
 return {started,promise:entry.promise,get texture(){return released?null:entry.texture;},release(){
  if(released)return;released=true;if(--entry.refs===0&&(entry.texture||entry.failed)){entry.texture?.dispose();if(tritonEntries.get(url)===entry)tritonEntries.delete(url);}
 }};
}
