// Registered regional optical source only. Absolute source coverage follows the
// geographic Gale frame, not a rebased view origin. No elevation/physics edits.
import {GALE_SITE} from './gale-measured-terrain-v118.mjs';
export const GALE_CTX_EDGE=11856;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),smooth=n=>{n=clamp(n,0,1);return n*n*(3-2*n);};
// Native Gale mosaic is equirectangular on the 3396190m source sphere.
// Only the local square (plus 1km fade) needs actual projected metres;
// outside it the atlas weight saturates. No expensive global inverse chart.
const RAD=Math.PI/180,R=3396190;
export function galeOpticalXY(x,z,geo,remote){
 if(!remote)return [x,z];let lon=geo.longitudeDeg-GALE_SITE.longitudeDeg;
 if(lon<-180)lon+=360;else if(lon>180)lon-=360;
 return [lon*RAD*R,(GALE_SITE.latitudeDeg-geo.latitudeDeg)*RAD*R];
}
export const galeOpticalEdge=xy=>Math.max(Math.abs(xy[0]),Math.abs(xy[1]));
// Preserve the exact original source projection/UV coefficient order, including fade.
export const galeCTXUV=([x,z])=>[(x+12017.01875570187)/(14031.432304344808+12017.01875570187),1-(z+12179.098006741804)/(13869.353053304874+12179.098006741804)];
export const galeCTXWeight=d=>.78*smooth((d-608)/180)*smooth((GALE_CTX_EDGE-d)/456);
export const galeAtlasWeight=d=>.82*smooth((d-GALE_CTX_EDGE)/1000);
export function galeOpticalBounds(bounds,coordinateAt,remote){
 if(!remote)return Math.max(...bounds.map(Math.abs));const [l,t,r,b]=bounds,mx=(l+r)/2,mz=(t+b)/2;
 // Corner, edge midpoint and centre checks against the conservative native
 // source square; the documented source mosaic extends farther on all edges.
 const points=[[mx,mz],[l,t],[l,b],[r,t],[r,b],[mx,t],[mx,b],[l,mz],[r,mz]];let edge=0;
 // Far remote tiles short circuit at their centre. Values beyond the
 // conservative square are only used to reject CTX, never for pixel UV.
 for(const [x,z] of points){edge=Math.max(edge,galeOpticalEdge(galeOpticalXY(x,z,coordinateAt(x,z),true)));if(edge>GALE_CTX_EDGE)return edge;}
 return edge;
}
