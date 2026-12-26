import {decodeSourceArray} from "./source-array-decode-v151.mjs";
// MSL Gale representative tile -4.6 N/137.4 E (negative latitude = south).
// Source manifests retain exact projected bounds and original physical metres.
// Render and collision use a shared fixed triangle heightfield, sampled from
// these measured source windows; no fictional ridge extrapolation.
import TILES from '../assets/terrain/gale-height-tiles-v118.mjs';
export const GALE_SITE=Object.freeze({latitudeDeg:-4.6,longitudeDeg:137.4,datumElevationM:TILES.local.datumElevationM,extentM:608,grid:512,innerSampleM:2,contextSampleM:12,detailBlendM:12,gameLocalOrigin:true});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
function decode(d){const bytes=decodeSourceArray(d.height,Uint8Array),view=new DataView(bytes.buffer),a=new Float32Array(d.grid[0]*d.grid[1]);if(bytes.length!==a.length*4)throw new Error('Incomplete Gale source tile');for(let i=0;i<a.length;i++){a[i]=view.getFloat32(i*4,true);if(!Number.isFinite(a[i]))throw Error('Non-finite terrain source');}return {...d,array:a};}
const local=decode(TILES.local),context=decode(TILES.context);
function sample(tile,x,z){const [L,T,R,B]=tile.bounds,[w,h]=tile.grid;if(!Number.isFinite(x+z)||x<L||x>R||z<T||z>B)return null;const u=clamp((x-L)/(R-L)*w-.5,0,w-1),v=clamp((z-T)/(B-T)*h-.5,0,h-1),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,I=Math.min(w-1,i+1),J=Math.min(h-1,j+1),A=tile.array;return (A[j*w+i]*(1-a)+A[j*w+I]*a)*(1-b)+(A[J*w+i]*(1-a)+A[J*w+I]*a)*b;}
export function measuredGaleHeight(x,z){const broad=sample(context,x,z);if(broad===null)return null;const inner=sample(local,x,z);if(inner===null)return broad;const [L,T,R,B]=local.bounds,weight=smooth(Math.min(x-L,R-x,z-T,B-z)/GALE_SITE.detailBlendM);return broad+(inner-broad)*weight;}
export function galeSourceAt(x,z){const y=measuredGaleHeight(x,z);if(y===null)return null;const [L,T,R,B]=local.bounds;const w=smooth(Math.min(x-L,R-x,z-T,B-z)/GALE_SITE.detailBlendM);return {relativeM:y,absoluteM:y+GALE_SITE.datumElevationM,source:w>=.999?'USGS Gale DEM 2m sample':w>0?'USGS Gale DEM resolution seam 2m/12m blend':'USGS Gale DEM 12m context',innerWeight:w};}
const GEO_R=3396190,RAD=Math.PI/180;
const wrapLongitude=x=>((x+180)%360+360)%360-180;
function legacyCoordinates(x,z){return {latitudeDeg:GALE_SITE.latitudeDeg-z/GEO_R/RAD,longitudeDeg:GALE_SITE.longitudeDeg+x/GEO_R/RAD};}
function sphericalCoordinates(x,z){const d=Math.hypot(x,z)/GEO_R,az=Math.atan2(x,-z),phi=GALE_SITE.latitudeDeg*RAD,lam=GALE_SITE.longitudeDeg*RAD;
 const next=Math.asin(Math.max(-1,Math.min(1,Math.sin(phi)*Math.cos(d)+Math.cos(phi)*Math.sin(d)*Math.cos(az))));
 const lon=lam+Math.atan2(Math.sin(az)*Math.sin(d)*Math.cos(phi),Math.cos(d)-Math.sin(phi)*Math.sin(next));return {latitudeDeg:next/RAD,longitudeDeg:wrapLongitude(lon/RAD)};}
export function galeCoordinates(x,z){
 // Legacy local USGS equirectangular chart exactly retained to 25km radius.
 // Beyond 50km, use source-datum spherical azimuthal-equidistant mapping.
 const d=Math.hypot(x,z);if(d<=25000)return legacyCoordinates(x,z);if(d>=50000)return sphericalCoordinates(x,z);
 const p=legacyCoordinates(x,z),q=sphericalCoordinates(x,z),t=(d-25000)/25000,w=t*t*(3-2*t);
 return {latitudeDeg:p.latitudeDeg+(q.latitudeDeg-p.latitudeDeg)*w,longitudeDeg:wrapLongitude(p.longitudeDeg+wrapLongitude(q.longitudeDeg-p.longitudeDeg)*w)};
}
export function galeLocalOffset(lat,lon){
 const p=GALE_SITE.latitudeDeg*RAD,q=lat*RAD,dl=wrapLongitude(lon-GALE_SITE.longitudeDeg)*RAD;
 const c=Math.acos(Math.max(-1,Math.min(1,Math.sin(p)*Math.sin(q)+Math.cos(p)*Math.cos(q)*Math.cos(dl))));
 const az=Math.atan2(Math.sin(dl)*Math.cos(q),Math.cos(p)*Math.sin(q)-Math.sin(p)*Math.cos(q)*Math.cos(dl));let x=GEO_R*c*Math.sin(az),z=-GEO_R*c*Math.cos(az);
 if(c*GEO_R<=24900)return [(lon-GALE_SITE.longitudeDeg)*RAD*GEO_R,(GALE_SITE.latitudeDeg-lat)*RAD*GEO_R];
 if(c*GEO_R>=50100)return [x,z];
 // Invert only the short source-projection transition with a convergent
 // local residual. This is map georeferencing, not real navigation guidance.
 for(let i=0;i<8;i++){const g=galeCoordinates(x,z),dx=wrapLongitude(lon-g.longitudeDeg)*RAD*GEO_R*Math.cos(q),dz=-(lat-g.latitudeDeg)*RAD*GEO_R;x+=dx;z+=dz;if(Math.hypot(dx,dz)<.0001)break;}
 return [x,z];
}
