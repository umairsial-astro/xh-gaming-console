import {regional128Coverage,activeRegional128Sample} from './mars-regional-128-v286.mjs';
import {decodeSourceArray} from "./source-array-decode-v151.mjs";
import {activeMola16Elevation} from './mars-mola16-v144.mjs';
import {BROAD_MARS,globalMolaElevation} from './mars-global-mola4-v132.mjs';
import {CONTINENTAL,continentalElevationAt} from './mars-global-source-v129.mjs';
import DATA from '../assets/mars-wide-playable/mola-grid-v126.mjs';
import {GALE_SITE,measuredGaleHeight,galeCoordinates} from './gale-measured-terrain-v118.mjs';
export const REGION_PLAYABLE=Object.freeze({extentM:BROAD_MARS.extentM,tileM:38,segments:BROAD_MARS.segments,localSurveyM:152,legacyExtentM:608,priorRegionExtentM:11400,source:'NASA MOLA4 global-derived broad chart / MOLA32 continental / MOLA128 Gale / USGS local DEM',nominalBroadSpacingM:BROAD_MARS.coarseNativeM,nominalContinentalSpacingM:CONTINENTAL.nominalSpacingM});
const [W,H]=DATA.grid,[west,south,east,north]=DATA.bounds;
const heights=(()=>{const bytes=decodeSourceArray(DATA.height,Uint8Array),buf=new DataView(bytes.buffer),heights=new Float32Array(W*H);
for(let i=0;i<heights.length;i++){heights[i]=buf.getFloat32(i*4,true);if(!Number.isFinite(heights[i]))throw Error('Invalid MOLA wide source');}return heights;})();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
export function wideElevationAt(x,z){
 if(!Number.isFinite(x+z))return null;const p=galeCoordinates(x,z),lon=p.longitudeDeg,lat=p.latitudeDeg;
 if(lon<west||lon>east||lat<south||lat>north)return null;
 const u=clamp((lon-west)/(east-west)*W-.5,0,W-1),v=clamp((north-lat)/(north-south)*H-.5,0,H-1),i=Math.floor(u),j=Math.floor(v),k=Math.min(i+1,W-1),l=Math.min(j+1,H-1),a=u-i,b=v-j;
 return (heights[j*W+i]*(1-a)+heights[j*W+k]*a)*(1-b)+(heights[l*W+i]*(1-a)+heights[l*W+k]*a)*b;
}
// Source-product alignment correction is derived only from overlap values.
// Preserve every old 2/12m local height exactly. Coarse MOLA becomes unadjusted
// beyond 3km; the transition is interpolation, not new terrain measurements.
const differences=[];for(let x=-600;x<=600;x+=300)for(let z=-600;z<=600;z+=300){const l=measuredGaleHeight(x,z),w=wideElevationAt(x,z);if(l!==null&&w!==null)differences.push(GALE_SITE.datumElevationM+l-w);}
differences.sort((a,b)=>a-b);export const LOCAL_ALIGNMENT_M=differences[Math.floor(differences.length/2)];
function originalGaleHeight(x,z){
 const d=Math.max(Math.abs(x),Math.abs(z)),local=measuredGaleHeight(x,z);
 if(local!==null&&d<=REGION_PLAYABLE.legacyExtentM)return local;
 const broad=wideElevationAt(x,z);if(broad===null)return null;
 const relative=broad-GALE_SITE.datumElevationM+LOCAL_ALIGNMENT_M*(1-smooth((d-608)/2400));
 if(local!==null&&d<744)return local+(relative-local)*smooth((d-608)/136);
 return relative;
}
export function expandedGaleHeight(x,z){
 if(!Number.isFinite(x+z))return null;const d=Math.max(Math.abs(x),Math.abs(z)),old=originalGaleHeight(x,z);
 if(d<=11400&&old!==null)return old;
 const geo=galeCoordinates(x,z),b=continentalElevationAt(geo.latitudeDeg,geo.longitudeDeg);
 // This compact, independently registered Aeolis tile lies inside the existing
 // continental MOLA32 chapter but outside the protected original Gale source.
 // Its boundary feathers against that actual existing source, never against
 // a substituted MOLA16 fallback or the original local/context terrain.
 if(d>=15400&&d<=CONTINENTAL.extentM&&b!==null&&regional128Coverage(geo.latitudeDeg,geo.longitudeDeg).id==='aeolis-upper')return activeRegional128Sample(geo.latitudeDeg,geo.longitudeDeg,b)-GALE_SITE.datumElevationM;
 const low=activeMola16Elevation(geo.latitudeDeg,geo.longitudeDeg,globalMolaElevation(geo.latitudeDeg,geo.longitudeDeg));if(low===null)return old;
 const global=low-GALE_SITE.datumElevationM;
 if(b===null)return global;
 // The native 32ppd window covers 22 degrees. Retain the entire old 1000km
 // chapter; smoothly fade only outside it and inside actual source bounds.
 const [W,S,E,N]=[126.375,-15.59375,148.375,6.40625],edge=Math.min(geo.longitudeDeg-W,E-geo.longitudeDeg,geo.latitudeDeg-S,N-geo.latitudeDeg),blend=d<=CONTINENTAL.extentM?1:smooth(edge/.9);
 const continental=global+(b-GALE_SITE.datumElevationM-global)*blend;
 if(old!==null&&d<15400)return old+(continental-old)*smooth((d-11400)/4000);
 return continental;
}
export function playableCoverageAt(x,z){
 const d=Math.max(Math.abs(x),Math.abs(z));
 if(!Number.isFinite(d)||d>REGION_PLAYABLE.extentM)return {playable:false,source:'Outside current continental source chapter'};
 if(d<=128)return {playable:true,source:'USGS local Gale 2m/12m detail',nominalSpacingM:2};
 if(d<=608)return {playable:true,source:'USGS Gale context',nominalSpacingM:12};
 if(d<=11400)return {playable:true,source:'NASA MOLA 128ppd coarse Gale region',nominalSpacingM:DATA.spacingM};
 const geo=galeCoordinates(x,z);if(d<=CONTINENTAL.extentM)return {playable:true,source:d<15400?'MOLA 128/32ppd source seam':'NASA MOLA continental 32ppd (coarse interpolated game ground)',nominalSpacingM:CONTINENTAL.nominalSpacingM};
 if(continentalElevationAt(geo.latitudeDeg,geo.longitudeDeg)!==null)return {playable:true,source:'MOLA32 / global MOLA4 coarse source seam',nominalSpacingM:BROAD_MARS.coarseNativeM};
 return {playable:true,source:'NASA MOLA global 4ppd (14.8km native; coarse interpolated game ground)',nominalSpacingM:BROAD_MARS.coarseNativeM};
}
