import {decodeSourceArray} from "./source-array-decode-v151.mjs";
import TILES from '../assets/terrain/gale-ortho-luminance-v118.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const decode=d=>({...d,array:decodeSourceArray(d.luminance,Uint8Array)}),local=decode(TILES.local),context=decode(TILES.context);
function inside(d,x,z){const [L,T,R,B]=d.bounds;return Number.isFinite(x+z)&&x>=L&&x<=R&&z>=T&&z<=B;}
function sample(d,x,z){if(!inside(d,x,z))return null;const [L,T,R,B]=d.bounds,w=d.width,h=d.height,A=d.array,u=clamp((x-L)/(R-L)*w-.5,0,w-1),v=clamp((z-T)/(B-T)*h-.5,0,h-1),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,I=Math.min(w-1,i+1),J=Math.min(h-1,j+1);return (A[j*w+i]*(1-a)+A[j*w+I]*a)*(1-b)+(A[J*w+i]*(1-a)+A[J*w+I]*a)*b;}
function weight(d,x,z){const [L,T,R,B]=d.bounds;return smooth(Math.min(x-L,R-x,z-T,B-z)/12);}
export function galeCoverage(x,z){return weight(context,x,z);}
export function galeOrthoSample(x,z){const a=sample(context,x,z);if(a===null)return null;const b=sample(local,x,z);return b===null?a:a+(b-a)*weight(local,x,z);}
export function galeMacroBrightness(x,z){const a=sample(context,x,z);if(a===null)return 1;const n=v=>clamp(v,.72,1.28),b=sample(local,x,z),base=n((a+25)/(context.mean+25)),fine=b===null?base:n((b+25)/(local.mean+25)),gain=base+(fine-base)*weight(local,x,z);return 1+galeCoverage(x,z)*(gain-1)*.86;}
export const GALE_OPTICAL_INFO=Object.freeze({source:'USGS MSL Gale Orthophoto Mosaic v3',innerBounds:local.bounds,contextBounds:context.bounds,innerPostingM:2,contextPostingM:12,usage:'Measured grayscale macro-luminance mapped at local terrain vertices; not exact surface hue or microtopography.'});
