// Historical source inspection only. Share the exact existing Callisto exterior
// image lease, without attaching its historical orbital pose or game lighting.
import * as T from '../vendor/three/three.module.min.js';
import {acquireCallistoOuterMap} from './callisto-orbital-v262.mjs';
const source='https://astrogeology.usgs.gov/search/map/callisto_galileo_voyager_global_mosaic_1km';
export const CALLISTO_GUIDE=Object.freeze({
 id:'callisto-galileo-voyager',name:'Callisto · Galileo and Voyager historical surface map',category:'Astronomy · historical mapped moon observations',historicalMap:true,
 fact:'Jupiter moon · mean radius 2,410.3 km · historical grayscale image mosaic',
 text:'Inspect the historical official USGS Galileo SSI and Voyager 1/2 image mosaic distributed by NASA Solar System Treks. The bright Valhalla and Asgard impact-ring regions are identifiable in the registered source. This is an actual historical grayscale mosaic, not natural color or live appearance. Rotate the map in its body-fixed geographic axes; the studio view has no simulated current illumination or fabricated relief.',
 parts:['Original source map nominal 1 km per pixel, input images vary from 0.4 km to 60 km including coarse observed gap fill. Effective detail varies; the source map posting does not imply exact ground accuracy.',
 'Source NASA Trek 32-tile equirectangular matrix: north-up, east-increasing, 0° at center; native planetary CRS IAU2000::50400. The known Valhalla/Asgard brightness locations agree with the published geographic axes.',
 'Browser high 2048×1024 and low 1024×512 lossless WebP, approx 7.4 km and 14.8 km equatorial output postings. No new measurements or color inferred.',
 'Dark slate marks missing or partially covered source, including actual polar gaps, not shadow or terrain. High source 2,003,684 fully covered pixels / 93,468 withheld pixels; low 498,903 fully covered pixels of 524,288.'],
 source:'USGS Astrogeology Science Center · NASA Galileo/Voyager · NASA Solar System Treks',url:source,
 links:[['NASA Callisto Trek','https://trek.nasa.gov/callisto/'],['NASA Trek source capabilities','https://trek.nasa.gov/tiles/Callisto/EQ/Callisto_Voyager_GalileoSSI_global_mosaic_1km/1.0.0/WMTSCapabilities.xml'],['USGS copyright and credits','https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits'],['Source map provenance and tile checksums',new URL('../assets/planetary/callisto/PROVENANCE-callisto-v262.json',import.meta.url).href]],
 note:'Historical grayscale optical reference on a normalized viewer sphere, not measured topography, a live orbital image, or a playable surface. Slate is an explicit no-data mask, including polar gaps. The exact same source image is used in the game exterior only when the true angular size is useful; the viewer is independently orientable in the body-fixed source axis and does not alter flight or save state. Attribution retained, no institutional endorsement.'
});
export async function loadCallistoGuideGlobe({software=false,quality='balanced',textureLoader,signal}={}){
 if(signal?.aborted)throw Error('Historical Callisto source cancelled');
 const low=software||quality==='low',lease=acquireCallistoOuterMap(low,textureLoader?{textureLoader}:undefined);
 let geometry=null,material=null;
 const cancel=()=>lease.release();signal?.addEventListener('abort',cancel,{once:true});
 try{
  const map=await lease.promise;if(signal?.aborted)throw Error('Historical Callisto source cancelled');
  const n=low?64:112;geometry=new T.SphereGeometry(1,n,n/2);material=new T.MeshBasicMaterial({map,color:0xffffff,toneMapped:false,side:T.FrontSide});
  const shell=new T.Mesh(geometry,material),root=new T.Group();shell.name='Callisto historical registered map on unlit sphere';root.name=CALLISTO_GUIDE.name;root.add(shell);
  root.userData.callistoHistoricalGlobe=true;root.userData.callistoLease=lease;root.userData.callistoGuideSource=Object.freeze({referenceOnly:true,historicalMap:true,live:false,measuredTerrain:false,normalizedRadius:true,meanRadiusKm:2410.3,sourceFrame:'IAU2000::50400 body-fixed geographic axes',sourceURL:source,low});
  return root;
 }catch(e){lease.release();geometry?.dispose();material?.dispose();throw Error('Historical Callisto source unavailable; no substitute shown. '+e.message);}
 finally{signal?.removeEventListener('abort',cancel);}
}
export function disposeCallistoGuideGlobe(root){if(!root?.userData?.callistoHistoricalGlobe)return false;root.removeFromParent();root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});root.userData.callistoLease?.release();root.userData.callistoLease=null;root.clear();return true;}
