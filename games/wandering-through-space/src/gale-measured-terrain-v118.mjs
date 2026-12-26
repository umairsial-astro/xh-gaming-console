// MSL Gale representative tile -4.6 N/137.4 E (negative latitude = south).
// Source manifests retain exact projected bounds and original physical metres.
// Render and collision use a shared fixed triangle heightfield, sampled from
// these measured source windows; no fictional ridge extrapolation.
import TILES from '../assets/terrain/gale-height-tiles-v118.mjs';
export const GALE_SITE=Object.freeze({latitudeDeg:-4.6,longitudeDeg:137.4,datumElevationM:TILES.local.datumElevationM,extentM:608,grid:512,innerSampleM:2,contextSampleM:12,detailBlendM:12,gameLocalOrigin:true});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
function decode(d){const bytes=Uint8Array.from(atob(d.height),c=>c.charCodeAt(0)),view=new DataView(bytes.buffer),a=new Float32Array(d.grid[0]*d.grid[1]);if(bytes.length!==a.length*4)throw new Error('Incomplete Gale source tile');for(let i=0;i<a.length;i++){a[i]=view.getFloat32(i*4,true);if(!Number.isFinite(a[i]))throw Error('Non-finite terrain source');}return {...d,array:a};}
const local=decode(TILES.local),context=decode(TILES.context);
function sample(tile,x,z){const [L,T,R,B]=tile.bounds,[w,h]=tile.grid;if(!Number.isFinite(x+z)||x<L||x>R||z<T||z>B)return null;const u=clamp((x-L)/(R-L)*w-.5,0,w-1),v=clamp((z-T)/(B-T)*h-.5,0,h-1),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,I=Math.min(w-1,i+1),J=Math.min(h-1,j+1),A=tile.array;return (A[j*w+i]*(1-a)+A[j*w+I]*a)*(1-b)+(A[J*w+i]*(1-a)+A[J*w+I]*a)*b;}
export function measuredGaleHeight(x,z){const broad=sample(context,x,z);if(broad===null)return null;const inner=sample(local,x,z);if(inner===null)return broad;const [L,T,R,B]=local.bounds,weight=smooth(Math.min(x-L,R-x,z-T,B-z)/GALE_SITE.detailBlendM);return broad+(inner-broad)*weight;}
export function galeSourceAt(x,z){const y=measuredGaleHeight(x,z);if(y===null)return null;const [L,T,R,B]=local.bounds;const w=smooth(Math.min(x-L,R-x,z-T,B-z)/GALE_SITE.detailBlendM);return {relativeM:y,absoluteM:y+GALE_SITE.datumElevationM,source:w>=.999?'USGS Gale DEM 2m sample':w>0?'USGS Gale DEM resolution seam 2m/12m blend':'USGS Gale DEM 12m context',innerWeight:w};}
export function galeCoordinates(x,z){const r=3396190,rad=180/Math.PI;return {latitudeDeg:GALE_SITE.latitudeDeg-z/r*rad,longitudeDeg:GALE_SITE.longitudeDeg+x/r*rad};}
