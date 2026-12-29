// Historical source inspection only. Share the exact existing Io exterior
// image lease, without attaching its historical orbital pose or game lighting.
import * as T from '../vendor/three/three.module.min.js';
import {acquireIoOuterMap} from './io-orbital-v261.mjs';
const source='https://astrogeology.usgs.gov/search/map/io_galileo_ssi_voyager_color_merged_global_mosaic_1km';
export const IO_GUIDE=Object.freeze({
 id:'io-galileo-voyager',name:'Io · Galileo and Voyager historical surface map',category:'Astronomy · historical mapped moon observations',historicalMap:true,
 fact:'Jupiter moon · mean radius 1,821.49 km · historical merged image mosaic',
 text:'Inspect the historical official USGS merged Galileo SSI and Voyager imagery distributed by NASA Solar System Treks. The Pele ring and Loki Patera are identifiable in the documented source. Galileo color ratios were assigned over finer monochrome images; the colors do not represent calibrated natural color, current volcanic activity, or live appearance. Rotate the registered historical map in its body-fixed geographic axes; the studio view has no simulated current illumination or relief.',
 parts:['Underlying historical monochrome imagery varies roughly 1–10 km; input color scale varies about 1.3–21 km at the equator. Published source nominal 1 km posting is not the same as effective resolution.',
 'Source NASA Trek 32-tile equirectangular matrix, north-up/east-increasing, 0° in the center; source geographic registration documented by the Pele/Loki comparison. Original IAU2000 geographic coordinate convention.',
 'Browser high 2048×1024 and low 1024×512 map downsampled, lossless WebP. No additional measurements or detailed terrain inferred.',
 'Documented source coverage withheld outside ±85° latitude. Dark slate caps are explicit no-data, not shadow, ice, or a real surface color. High source 1,982,464 retained pixels / 114,688 no-data pixels.'],
 source:'USGS Astrogeology Science Center · NASA Galileo/Voyager · NASA Solar System Treks',url:source,
 links:[['NASA Io Trek','https://trek.nasa.gov/io/'],['NASA Trek source capabilities','https://trek.nasa.gov/tiles/Io/EQ/Io_GalileoSSI_Voyager_Global_Mosaic_ClrMerge_1km/1.0.0/WMTSCapabilities.xml'],['USGS copyright and credits','https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits'],['Source map provenance and tile checksums',new URL('../assets/planetary/io/PROVENANCE-io-v220.json',import.meta.url).href]],
 note:'Historical assigned-color optical reference on a normalized viewer sphere, not measured topography, a live orbital image, or a playable surface. Polar slate is an explicit no-data mask. The exact same source image is used in the game exterior only when the true angular size is useful; the viewer is independently orientable in the body-fixed source axis and does not alter flight or save state. Attribution retained, no institutional endorsement.'
});
export async function loadIoGuideGlobe({software=false,quality='balanced',textureLoader,signal}={}){
 if(signal?.aborted)throw Error('Historical Io source cancelled');
 const low=software||quality==='low',lease=acquireIoOuterMap(low,textureLoader?{textureLoader}:undefined);
 let geometry=null,material=null;
 const cancel=()=>lease.release();signal?.addEventListener('abort',cancel,{once:true});
 try{
  const map=await lease.promise;if(signal?.aborted)throw Error('Historical Io source cancelled');
  const n=low?64:112;geometry=new T.SphereGeometry(1,n,n/2);material=new T.MeshBasicMaterial({map,color:0xffffff,toneMapped:false,side:T.FrontSide});
  const shell=new T.Mesh(geometry,material),root=new T.Group();shell.name='Io historical registered map on unlit sphere';root.name=IO_GUIDE.name;root.add(shell);
  root.userData.ioHistoricalGlobe=true;root.userData.ioLease=lease;root.userData.ioGuideSource=Object.freeze({referenceOnly:true,historicalMap:true,live:false,measuredTerrain:false,normalizedRadius:true,meanRadiusKm:1821.49,sourceFrame:'IAU2000 body-fixed geographic axes',sourceURL:source,low});
  return root;
 }catch(e){lease.release();geometry?.dispose();material?.dispose();throw Error('Historical Io source unavailable; no substitute shown. '+e.message);}
 finally{signal?.removeEventListener('abort',cancel);}
}
export function disposeIoGuideGlobe(root){if(!root?.userData?.ioHistoricalGlobe)return false;root.removeFromParent();root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});root.userData.ioLease?.release();root.userData.ioLease=null;root.clear();return true;}
