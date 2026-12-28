import {decodeSourceArray} from "./source-array-decode-v151.mjs";
import DATA from '../assets/mars-regional-32ppd/mola32-grid-v129.mjs';
export const CONTINENTAL=Object.freeze({extentM:500080,tileM:38,macroM:152,segments:421120,legacyExtentM:11400,nominalSpacingM:DATA.spacingM,source:'NASA MGS MOLA MEGDR 32ppd regional derivative',bodyRadiusM:3396190});
export const SOURCE_REGIONS=Object.freeze([
 Object.freeze({id:'mars-global-mola4',coverage:'global reference',nominalSpacingM:14818,source:'NASA MGS MOLA MEGDR 4px/degree',asset:'assets/planets/Mars-height.png'}),
 Object.freeze({id:'gale-continental-mola32',coverage:'22° regional source window',bounds:DATA.bounds,nominalSpacingM:DATA.spacingM,source:'NASA MGS MOLA MEGDR actual 32px/degree',asset:'assets/mars-regional-32ppd/mola32-height.bin'}),
 Object.freeze({id:'gale-regional-mola128',coverage:'regional Gale source window',nominalSpacingM:463.08,source:'NASA MGS MOLA MEGDR 128px/degree'}),
 Object.freeze({id:'gale-local-usgs',coverage:'original local playable terrain',nominalSpacingM:2,source:'USGS Gale MSL 2/12m source derivatives'})
]);
const [W,H]=DATA.grid,[west,south,east,north]=DATA.bounds;
// Keep the exact embedded source bytes resident; build the integer grid only
// on its first valid sample. No asynchronous dependency or substitute height.
let sourceHeights=null;const decodeHeights=()=>sourceHeights??=(()=>{const raw=decodeSourceArray(DATA.rowDeltaZigzagVarint,Uint8Array),heights=new Int16Array(W*H);
let ptr=0;for(let row=0;row<H;row++){let prev=0;for(let col=0;col<W;col++){let u=0,shift=0,b;do{if(ptr>=raw.length||shift>21)throw Error('Invalid MOLA32 source encoding');b=raw[ptr++];u|=(b&127)<<shift;shift+=7;}while(b&128);prev+=(u>>>1)^-(u&1);if(prev<-32768||prev>32767)throw Error('Invalid source elevation');heights[row*W+col]=prev;}}
if(ptr!==raw.length)throw Error('MOLA32 source byte count mismatch');return heights;})();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function continentalElevationAt(lat,lon){
 if(!Number.isFinite(lat+lon)||lat<south||lat>north||lon<west||lon>east)return null;
 const heights=decodeHeights();
 // Source raster uses pixel centers; bilinear reconstruction, not newly measured elevations.
 const u=clamp((lon-west)/(east-west)*W-.5,0,W-1),v=clamp((north-lat)/(north-south)*H-.5,0,H-1),i=Math.floor(u),j=Math.floor(v),k=Math.min(i+1,W-1),l=Math.min(j+1,H-1),a=u-i,b=v-j;
 return (heights[j*W+i]*(1-a)+heights[j*W+k]*a)*(1-b)+(heights[l*W+i]*(1-a)+heights[l*W+k]*a)*b;
}
export function continentalNativeSample(row,col){return row>=0&&row<H&&col>=0&&col<W?decodeHeights()[row*W+col]:null;}
export function sourceTileKey(lat,lon,degrees=15){if(!Number.isFinite(lat+lon)||lat<-90||lat>90||!(degrees>0))return null;let l=((lon+180)%360+360)%360-180;return {row:Math.min(Math.ceil(180/degrees)-1,Math.floor((90-lat)/degrees)),column:Math.floor((l+180)/degrees),degrees};}
// On-demand global coarse reference for future source windows / educational
// map. The active chapter reads only its compact source grid synchronously;
// the global PNG is not loaded or allocated by walking/rover physics.
let globalPromise=null;
export async function loadGlobalMarsReference({fetchImpl=globalThis.fetch}={}){
 if(globalPromise)return globalPromise;globalPromise=(async()=>{const {decodeHeightPNG,sampleElevation}=await import('./astra-planets-v104.mjs'),r=await fetchImpl(new URL('../assets/planets/Mars-height.png',import.meta.url).href);if(!r.ok)throw Error('Global MOLA reference unavailable');const grid=await decodeHeightPNG(await r.arrayBuffer());return {width:grid.width,height:grid.height,sample:(lat,lon)=>sampleElevation(grid,lat,lon)};})();
 try{return await globalPromise;}catch(e){globalPromise=null;throw e;}
}
