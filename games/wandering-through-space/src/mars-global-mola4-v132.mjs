import {decodeSourceArray} from "./source-array-decode-v151.mjs";
import DATA from '../assets/mars-global-4ppd/mola4-grid-v132.mjs';
// 8,000km map remains a bounded, single Gale-centred geodesic chart, not a
// full-sphere traversal. Preserve identical 2.375m terrain lattice alignment.
const MACRO=152,TILE=38;
const extentM=Math.floor(4000000/MACRO)*MACRO;
export const BROAD_MARS=Object.freeze({extentM,tileM:TILE,segments:extentM*2/2.375,coarseNativeM:14818.67,source:'NASA MGS MOLA MEGDR 4ppd global raster; interpolated terrain'});
const [W,H]=DATA.grid;
// Keep the exact embedded source bytes resident; build the integer grid only
// on its first valid sample. No asynchronous dependency or substitute height.
let sourceHeights=null;const decodeHeights=()=>sourceHeights??=(()=>{const raw=decodeSourceArray(DATA.data,Uint8Array),heights=new Int16Array(W*H);let p=0;
for(let j=0;j<H;j++){let last=0;for(let i=0;i<W;i++){let u=0,b,shift=0;do{if(p>=raw.length||shift>21)throw Error('Invalid global source bytes');b=raw[p++];u|=(b&127)<<shift;shift+=7;}while(b&128);last+=(u>>>1)^-(u&1);if(last< -32768||last>32767)throw Error('Invalid elevation');heights[j*W+i]=last;}}
if(p!==raw.length)throw Error('Extra global source bytes');return heights;})();
const wrap=(x,n)=>((x%n)+n)%n;
// A pixel-centred source grid has no measurement exactly at either pole.
// Interpolate only the half-posting cap to the measured adjacent row mean.
// Longitude is undefined at the pole; never assign different heights to the same point.
const poleMean=row=>{const heights=decodeHeights();let sum=0;for(let i=0;i<W;i++)sum+=heights[row*W+i];return sum/W;},capLat=90-.5/4;let poleCache=null;const poles=()=>poleCache??=[poleMean(0),poleMean(H-1)];

export function globalNativeSample(row,col){return row>=0&&row<H&&col>=0&&col<W?decodeHeights()[row*W+col]:null;}
export function globalMolaElevation(lat,lon){if(!Number.isFinite(lat+lon)||Math.abs(lat)>90)return null;const heights=decodeHeights(),x=wrap(lon+180,360)*4-.5,y=Math.max(0,Math.min(H-1,(90-lat)*4-.5)),i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=wrap(i,W),b=wrap(i+1,W),k=Math.min(H-1,j+1);const h=(heights[j*W+a]*(1-u)+heights[j*W+b]*u)*(1-v)+(heights[k*W+a]*(1-u)+heights[k*W+b]*u)*v;if(Math.abs(lat)<=capLat)return h;const t=(Math.abs(lat)-capLat)/(90-capLat),pole=poles()[lat>0?0:1];return h+(pole-h)*t;}
