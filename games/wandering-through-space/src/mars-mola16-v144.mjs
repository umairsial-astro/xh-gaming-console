// NASA PDS source elevation; game terrain data only. No networking until an
// explicit prepare() request. No collision change until a safe atomic commit.
import {activeRegional128Sample,regional128Revision} from './mars-regional-128-v286.mjs';
import META from '../assets/mars-global-16ppd/index.mjs';
export const MOLA16=Object.freeze(META);
const px=MOLA16.interiorPx,deg=MOLA16.tileDegrees,rows=MOLA16.tileRows,cols=MOLA16.tileCols,N=px+2,FADE=.25,POLAR_CAP=90-.5/16;
const wrap=(x,n)=>((x%n)+n)%n,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const key=(r,c)=>r+':'+wrap(c,cols);
const valid=(lat,lon)=>Number.isFinite(lat+lon)&&Math.abs(lat)<=90;
export function mola16TileAt(lat,lon){if(!valid(lat,lon))return null;const L=wrap(lon+180,360)-180,row=clamp(Math.floor((90-lat)/deg),0,rows-1),column=clamp(Math.floor((L+180)/deg),0,cols-1);return {row,column,key:key(row,column)};}
export function mola16KeysAround(lat,lon,radius=1){const c=mola16TileAt(lat,lon);if(!c||!Number.isInteger(radius)||radius<0||radius>1)return [];const result=[];for(let r=Math.max(0,c.row-radius);r<=Math.min(rows-1,c.row+radius);r++)for(let x=c.column-radius;x<=c.column+radius;x++)result.push(key(r,x));return result;}
export function mola16KeysForBounds(w,s,e,n){if(![w,s,e,n].every(Number.isFinite)||s>n||n>90||s< -90)return [];let span=e-w;if(span<0)span=wrap(span,360);if(span<0||span>360)return [];w=wrap(w+180,360)-180;e=w+span;const r0=clamp(Math.floor((90-n)/deg),0,rows-1),r1=clamp(Math.floor((90-s)/deg),0,rows-1),c0=Math.floor((w+180)/deg),c1=Math.min(c0+cols-1,Math.floor((e+180)/deg));const out=[];for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++)out.push(key(r,c));return out;}
const validKey=k=>typeof k==='string'&&Object.hasOwn(MOLA16.tiles,k);
export function mola16TileURL(k){return validKey(k)?new URL('../assets/mars-global-16ppd/'+MOLA16.tiles[k].file,import.meta.url).href:null;}
const hex=bytes=>Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
export async function decodeMola16Tile(k,compressed,{verify=true}={}){
 if(!validKey(k))throw Error('Invalid MOLA16 source tile ID');
 const expected=MOLA16.tiles[k],buf=compressed instanceof Uint8Array?compressed:new Uint8Array(compressed);
 if(buf.byteLength!==expected.bytes)throw Error('MOLA16 source tile byte count mismatch');
 if(verify){if(!globalThis.crypto?.subtle)throw Error('Source checksum verification unavailable');if(hex(await crypto.subtle.digest('SHA-256',buf))!==expected.sha256)throw Error('MOLA16 source tile checksum mismatch');}
 const raw=new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());if(raw.length!==10+N*N*2||String.fromCharCode(...raw.subarray(0,4))!=='M16T')throw Error('Invalid MOLA16 tile structure');
 const [row,col]=k.split(':').map(Number),v=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);if(v.getUint8(4)!==row||v.getUint8(5)!==col||v.getUint16(6,true)!==N||v.getUint16(8,true)!==N)throw Error('MOLA16 tile geographic identity mismatch');
 const data=new Int16Array(N*N);let p=10,lo=Infinity,hi=-Infinity;
 for(let y=0;y<N;y++){let prior=0;for(let x=0;x<N;x++){prior+=v.getInt16(p,true);p+=2;if(prior<-8177||prior>21171)throw Error('MOLA16 elevation outside exact source range');data[y*N+x]=prior;lo=Math.min(lo,prior);hi=Math.max(hi,prior);}}
 if(lo!==expected.rangeM[0]||hi!==expected.rangeM[1])throw Error('MOLA16 tile source range mismatch');
 return {key:k,row,col,data};
}
function rawSample(tile,lat,lon){const L=wrap(lon+180,360)-180;
 const x=(L+180)*16-.5-tile.col*px+1,y=clamp((90-lat)*16-.5,0,2880-1)-tile.row*px+1;
 const i=clamp(Math.floor(x),0,N-2),j=clamp(Math.floor(y),0,N-2),u=clamp(x-i,0,1),v=clamp(y-j,0,1),a=tile.data;return (a[j*N+i]*(1-u)+a[j*N+i+1]*u)*(1-v)+(a[(j+1)*N+i]*(1-u)+a[(j+1)*N+i+1]*u)*v;
}
const poleMean=lat=>lat>=0?MOLA16.poleRingMeansM.north:MOLA16.poleRingMeansM.south;
export function sampleMola16Raw(tiles,lat,lon){const c=mola16TileAt(lat,lon);if(!c)return null;const tile=tiles.get(c.key);if(!tile)return null;const h=rawSample(tile,lat,lon),a=clamp((Math.abs(lat)-POLAR_CAP)*32,0,1);return h+(poleMean(lat)-h)*a;}
function edgeWeight(tiles,c,lat,lon){const L=wrap(lon+180,360)-180,w=c.column*deg-180,e=w+deg,n=90-c.row*deg,s=n-deg;let d=FADE;if(L-w>=FADE&&e-L>=FADE&&n-lat>=FADE&&lat-s>=FADE)return 1;
 if(!tiles.has(key(c.row,c.column-1)))d=Math.min(d,L-w);
 if(!tiles.has(key(c.row,c.column+1)))d=Math.min(d,e-L);
 if(c.row>0&&!tiles.has(key(c.row-1,c.column)))d=Math.min(d,n-lat);
 if(c.row<rows-1&&!tiles.has(key(c.row+1,c.column)))d=Math.min(d,lat-s);
 // At a diagonal gap the rectangular source boundary must fade in BOTH axes;
 // adjacent tiles have the same exact halo, so no feather inside a filled seam.
 for(const [dr,dc,dy,dx] of [[-1,-1,n-lat,L-w],[-1,1,n-lat,e-L],[1,-1,lat-s,L-w],[1,1,lat-s,e-L]])if(c.row+dr>=0&&c.row+dr<rows&&!tiles.has(key(c.row+dr,c.column+dc)))d=Math.min(d,Math.hypot(dx,dy));
 return smooth(d/FADE);
}
export function sampleMola16Blended(tiles,lat,lon,base){if(!Number.isFinite(base)||!valid(lat,lon))return base;const c=mola16TileAt(lat,lon),tile=tiles.get(c.key);let result=base;
 if(tile){const h=rawSample(tile,lat,lon);result=base+(h-base)*edgeWeight(tiles,c,lat,lon);}
 // Half-native cap to measured pole-ring mean, independent of longitude even
 // for partial polar windows. No fabricated exact pole observation.
 const a=clamp((Math.abs(lat)-POLAR_CAP)*32,0,1);if(a>0&&[...tiles.values()].some(t=>t.row===(lat>=0?0:rows-1)))result+=(poleMean(lat)-result)*a;return result;}
export function mola16SourceAt(tiles,lat,lon){const c=mola16TileAt(lat,lon);if(!c)return {active:false,weight:0};const has=tiles.has(c.key),w=has?edgeWeight(tiles,c,lat,lon):0,a=clamp((Math.abs(lat)-POLAR_CAP)*32,0,1),polar=a>0&&[...tiles.values()].some(t=>t.row===(lat>=0?0:rows-1)),weight=polar?w+(1-w)*a:w;return {active:has||polar,weight,postingM:MOLA16.sourcePostingM,key:has?c.key:null,polarRingBlend:polar};}
let activeStore=null,sourceRevision=0;
export const mola16SourceRevision=()=>sourceRevision+regional128Revision();
export const activeMola16Keys=()=>activeStore?.keys()||[];
export function activeMola16Elevation(lat,lon,base){return activeRegional128Sample(lat,lon,activeStore?activeStore.sample(lat,lon,base):base);}
// Read-only source sample, independent of blended gameplay height. Null if the actual tile is not loaded.
export function activeMola16RawElevation(lat,lon){return activeStore?.raw(lat,lon)??null;}
export function activeMola16Coverage(lat,lon){return activeStore?.coverage(lat,lon)||{active:false,weight:0};}
function identical(a,b){return a.size===b.size&&[...a.keys()].every(k=>b.has(k));}
function covers(tiles,lat,lon,guardLat,guardLon){if(!valid(lat,lon))return false;const keys=mola16KeysForBounds(lon-guardLon,Math.max(-90,lat-guardLat),lon+guardLon,Math.min(90,lat+guardLat));return keys.length>0&&keys.every(k=>tiles.has(k));}
// Cache active + candidate only (18 max decoded arrays), at most 3 in flight.
// No auto-commit. Callers must keep old source active until explicit safe handoff.
export function createMola16Store({fetchImpl=globalThis.fetch,decoder=decodeMola16Tile}={}){
 let active=new Map(),candidate=null,generation=0,controller=null,pending=null,pendingId=null,disposed=false,requestCount=0,maxObserved=0;const cache=new Map();
 function trim(keep=new Set()){for(const k of cache.keys())if(!active.has(k)&&!keep.has(k))cache.delete(k);}
 async function obtain(k,signal){if(cache.has(k))return cache.get(k);requestCount++;const response=await fetchImpl(mola16TileURL(k),{signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!response.ok)throw Error('MOLA16 source tile unavailable');const tile=await decoder(k,await response.arrayBuffer());if(signal.aborted||disposed)throw Error('MOLA16 preparation superseded');cache.set(k,tile);maxObserved=Math.max(maxObserved,cache.size);return tile;}
 function prepare(keys){const unique=[...new Set(keys||[])].sort();if(disposed||!unique.length||unique.length>9||unique.some(k=>!validKey(k)))return Promise.resolve({ok:false,reason:'Invalid or over-budget source region'});const id=unique.join('|');if(pendingId===id&&pending)return pending;if(candidate?.id===id&&candidate.generation===generation)return Promise.resolve(candidate);
 controller?.abort();controller=new AbortController();const signal=controller.signal,ticket=++generation;trim(new Set(unique));candidate=null;pendingId=id;const tiles=new Map();
 pending=(async()=>{try{let i=0;await Promise.all(Array.from({length:Math.min(3,unique.length)},async()=>{while(i<unique.length){const k=unique[i++],tile=await obtain(k,signal);if(signal.aborted||ticket!==generation)return;tiles.set(k,tile);}}));if(disposed||signal.aborted||ticket!==generation)return {ok:false,reason:'Source region superseded'};candidate={ok:true,id,generation:ticket,tiles};return candidate;}catch(error){if(ticket===generation&&!disposed){controller?.abort();trim();}return {ok:false,reason:error.message||'Source region unavailable'};}finally{if(ticket===generation){pending=null;pendingId=null;}}})();return pending;}
 const api={
 prepareKeys:prepare,prepareAround(lat,lon,radius=1){return prepare(mola16KeysAround(lat,lon,radius));},
 canCommit(next,{terrainInactive=false,protectedGeo=null,guardDegrees=.5,guardLatDegrees=guardDegrees,guardLonDegrees=guardDegrees}={}){
  if(disposed||next!==candidate||!next?.ok||next.generation!==generation)return {ok:false,reason:'No complete current verified source region'};
  if(activeStore===api&&identical(active,next.tiles))return {ok:true,unchanged:true};
  if(terrainInactive)return {ok:true}; // call only before destination ground geometry / collision is in use
  if(activeStore!==api||!active.size)return {ok:false,reason:'Initial source change requires inactive terrain'};
  if(!protectedGeo||![guardLatDegrees,guardLonDegrees].every(Number.isFinite)||guardLatDegrees<.25||guardLatDegrees>4||guardLonDegrees<.25||guardLonDegrees>14)return {ok:false,reason:'Protected source guard required'};
  const {latitudeDeg:lat,longitudeDeg:lon}=protectedGeo,guardLat=guardLatDegrees+FADE,guardLon=guardLonDegrees+FADE;
  return covers(active,lat,lon,guardLat,guardLon)&&covers(next.tiles,lat,lon,guardLat,guardLon)?{ok:true}:{ok:false,reason:'Source change would touch protected ground; keep prior elevation'};
 },
 commit(next,opts){const allowed=api.canCommit(next,opts);if(!allowed.ok)return allowed;if(allowed.unchanged)return allowed;active=new Map(next.tiles);activeStore=api;sourceRevision++;trim();return {ok:true,revision:sourceRevision,keys:api.keys()};},
 sample:(lat,lon,base)=>sampleMola16Blended(active,lat,lon,base),raw:(lat,lon)=>sampleMola16Raw(active,lat,lon),coverage:(lat,lon)=>mola16SourceAt(active,lat,lon),keys:()=>[...active.keys()].sort(),
 stats:()=>({active:active.size,cached:cache.size,requestCount,maxObserved,pending:!!pending}),
 dispose({terrainInactive=false}={}){if(activeStore===api&&!terrainInactive)return false;disposed=true;generation++;controller?.abort();cache.clear();active.clear();candidate=null;pending=null;if(activeStore===api){activeStore=null;sourceRevision++;}return true;}
 };return api;
}
