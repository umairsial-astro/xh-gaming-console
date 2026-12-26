import DATA from '../assets/mars-wide-playable/mola-grid-v126.mjs';
import {GALE_SITE,measuredGaleHeight,galeCoordinates} from './gale-measured-terrain-v118.mjs';
export const REGION_PLAYABLE=Object.freeze({extentM:11400,tileM:38,segments:9600,localSurveyM:152,legacyExtentM:608,source:'NASA MGS MOLA MEGDR 128ppd regional + USGS Gale local DEM',nominalBroadSpacingM:DATA.spacingM});
const [W,H]=DATA.grid,[west,south,east,north]=DATA.bounds;
const bytes=Uint8Array.from(atob(DATA.height),x=>x.charCodeAt(0)),buf=new DataView(bytes.buffer),heights=new Float32Array(W*H);
for(let i=0;i<heights.length;i++){heights[i]=buf.getFloat32(i*4,true);if(!Number.isFinite(heights[i]))throw Error('Invalid MOLA wide source');}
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
export function expandedGaleHeight(x,z){
 const d=Math.max(Math.abs(x),Math.abs(z)),local=measuredGaleHeight(x,z);
 if(local!==null&&d<=REGION_PLAYABLE.legacyExtentM)return local;
 const broad=wideElevationAt(x,z);if(broad===null)return null;
 const relative=broad-GALE_SITE.datumElevationM+LOCAL_ALIGNMENT_M*(1-smooth((d-608)/2400));
 if(local!==null&&d<744)return local+(relative-local)*smooth((d-608)/136);
 return relative;
}
export function playableCoverageAt(x,z){
 const d=Math.max(Math.abs(x),Math.abs(z));
 if(!Number.isFinite(d)||d>REGION_PLAYABLE.extentM)return {playable:false,source:'Outside current playable coverage'};
 if(d<=128)return {playable:true,source:'USGS local Gale 2m/12m detail',nominalSpacingM:2};
 if(d<=608)return {playable:true,source:'USGS Gale context',nominalSpacingM:12};
 if(d<744)return {playable:true,source:'USGS/MOLA source alignment seam',nominalSpacingM:DATA.spacingM};
 return {playable:true,source:'NASA MOLA coarse elevation; interpolated game ground',nominalSpacingM:DATA.spacingM};
}
