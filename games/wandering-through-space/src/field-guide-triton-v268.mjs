// Historical map inspection only. Reuse the exact view-demand exterior source;
// rotate the body-fixed reference sphere independently, without its dated pose.
import * as T from '../vendor/three/three.module.min.js';
import {TRITON_VOYAGER,acquireTritonVoyagerMap} from './triton-voyager-render-v265.mjs';

export const TRITON_GUIDE=Object.freeze({
 id:'triton-voyager',name:'Triton · Voyager 2 historical map',category:'Astronomy · historical mapped moon observations',historicalMap:true,
 fact:'Neptune moon · mean radius 1,352.6 km · Voyager 2 August 1989 processed colour',
 text:'Inspect the NASA Photojournal PIA18668 historical Triton map from Voyager 2 observations, released in 2014. This is the original processed-colour map on a normalized body-fixed globe, not a measured live appearance or topography. North is up and longitude increases east. The initial view favors the observed southern region while the charcoal northern data gap remains visible; rotate freely to inspect the whole source globe without changing the mission or its dated exterior attitude.',
 parts:['USGS registered source: planetocentric equirectangular, 600 m nominal map posting, projection radius 1,350 km. Browser images are the original NASA map downsampled and rewrapped to 0–360° east, not an interpolated substitute.',
 'Low 1024×512 and high 2048×1024 WebP. Approx. 66.8% sphere-area source-mask estimate (not directly resolved observation coverage). Charcoal north gap is withheld no-data, not shadow or known dark surface. Faint historical gridline artifacts are retained.',
 'Bland, Martin & Patthoff (2024) found approximately 0.7° feature displacement in their comparison of the 2014 Schenk mosaic (about 16.5 km equatorial arc). This is a registration comparison, not a uniform correction or global error bound.',
 'The game exterior may apply its separately sourced, nominal IAU_TRITON PCK00011 model at the frozen centre epoch. This guide uses the same source image but is independently orientable, with no current attitude or terrain inferred.'],
 source:TRITON_VOYAGER.credit+' · Voyager 2 / PIA18668',url:TRITON_VOYAGER.source,
 links:[['NASA Photojournal PIA18668',TRITON_VOYAGER.source],['USGS Astrogeology geographic registration',TRITON_VOYAGER.metadata],['LPI author map registration','https://www.lpi.usra.edu/icy_moons/neptune/triton/'],['Bland et al. (2024), source registration comparison','https://doi.org/10.3847/PSJ/ad33ca'],['Source map provenance and exact checksums',new URL('../assets/planetary/triton/pia18668/manifest.json',import.meta.url).href]],
 note:'Historical processed colour on a normalized, unlit body-fixed reference sphere. Charcoal north is explicit unavailable source. No observed current conditions, fabricated relief, playable surface or institutional endorsement. Exact same source map as the exterior, loaded only when selected or useful in view.'
});

export async function loadTritonGuideGlobe({software=false,quality='balanced',textureLoader,signal}={}){
 if(signal?.aborted)throw Error('Historical Triton source cancelled');
 const low=software||quality==='low',lease=acquireTritonVoyagerMap(low,textureLoader?{textureLoader}:undefined);
 let geometry=null,material=null;
 const cancel=()=>lease.release();signal?.addEventListener('abort',cancel,{once:true});
 try{
  const map=await lease.promise;if(signal?.aborted)throw Error('Historical Triton source cancelled');
  const n=low?64:112;geometry=new T.SphereGeometry(1,n,n/2);material=new T.MeshBasicMaterial({map,color:0xffffff,toneMapped:false,side:T.FrontSide});
  const shell=new T.Mesh(geometry,material),root=new T.Group();shell.name='Triton historical registered map on unlit sphere';root.name=TRITON_GUIDE.name;root.add(shell);
  root.userData.tritonHistoricalGlobe=true;root.userData.tritonLease=lease;root.userData.tritonGuideSource=Object.freeze({referenceOnly:true,historicalMap:true,live:false,measuredTerrain:false,normalizedRadius:true,meanRadiusKm:1352.6,sourceFrame:'body-fixed planetocentric positive east',sourceURL:TRITON_VOYAGER.source,low});
  return root;
 }catch(e){lease.release();geometry?.dispose();material?.dispose();throw Error('Historical Triton source unavailable; no substitute shown. '+e.message);}
 finally{signal?.removeEventListener('abort',cancel);}
}
export function disposeTritonGuideGlobe(root){if(!root?.userData?.tritonHistoricalGlobe)return false;root.removeFromParent();root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});root.userData.tritonLease?.release();root.userData.tritonLease=null;root.clear();return true;}
