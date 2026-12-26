import * as T from '../vendor/three/three.module.min.js';
export const CTX_STREAM=Object.freeze({id:'CTX_beta01_uncontrolled_5m_Caltech',level:11,tilePx:512,columns:4096,rows:2048,extentDeg:360/4096,nominalEquatorSpacingM:3396190*Math.PI/180*(360/4096)/512,capabilities:'https://trek.nasa.gov/tiles/Mars/EQ/CTX_beta01_uncontrolled_5m_Caltech/1.0.0/WMTSCapabilities.xml',endpoint:'https://astro.arcgis.com/arcgis/rest/services/OnMars/CTX/MapServer/tile/',credit:'NASA/JPL/MSSS/The Murray Lab',documentation:'https://murray-lab.caltech.edu/CTX/beta01.html',note:'Public uncontrolled CTX orbital optical mosaic; not live, true-color, precise DEM or exact local objects. Native grayscale game tint.'});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=(v,n)=>((v%n)+n)%n;
export function ctxTileAt(lat,lon){if(!Number.isFinite(lat+lon)||lat<-88||lat>88)return null;const s=CTX_STREAM;return {row:clamp(Math.floor((90-lat)/s.extentDeg),1,s.rows-2),column:wrap(Math.floor((lon+180)/s.extentDeg),s.columns)};}
export function ctxTileURL(row,col){return CTX_STREAM.endpoint+[CTX_STREAM.level,row,wrap(col,CTX_STREAM.columns)].join('/');}
export function ctxMosaicBounds(center){const s=CTX_STREAM;return {west:(center.column-1)*s.extentDeg-180,east:(center.column+2)*s.extentDeg-180,north:90-(center.row-1)*s.extentDeg,south:90-(center.row+2)*s.extentDeg};}
export function ctxMosaicUV(bounds,lat,lon){let x=lon;while(x<bounds.west-180)x+=360;while(x>bounds.east+180)x-=360;if(x<bounds.west||x>bounds.east||lat<bounds.south||lat>bounds.north)return null;return [(x-bounds.west)/(bounds.east-bounds.west),(lat-bounds.south)/(bounds.north-bounds.south)];}
const browserDecode=async blob=>{if(typeof createImageBitmap==='function')return createImageBitmap(blob);return new Promise((ok,fail)=>{const img=new Image(),url=URL.createObjectURL(blob);img.onload=()=>{URL.revokeObjectURL(url);ok(img);};img.onerror=()=>{URL.revokeObjectURL(url);fail(Error('CTX image decode failed'));};img.src=url;});};
function browserMosaic(images,center){
 const n=CTX_STREAM.tilePx*3,c=document.createElement('canvas');c.width=c.height=n;const ctx=c.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Canvas unavailable');
 images.forEach((img,i)=>ctx.drawImage(img,(i%3)*CTX_STREAM.tilePx,Math.floor(i/3)*CTX_STREAM.tilePx,CTX_STREAM.tilePx,CTX_STREAM.tilePx));
 const data=ctx.getImageData(0,0,n,n),p=data.data;
 // Keep mapped photographic luminance; explicit warm Mars game tint, not true color.
 for(let i=0;i<p.length;i+=4){const y=.2126*p[i]+.7152*p[i+1]+.0722*p[i+2];p[i]=Math.min(255,y*1.10+13);p[i+1]=Math.min(255,y*.89+7);p[i+2]=Math.min(255,y*.70+5);}
 ctx.putImageData(data,0,0);const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.anisotropy=2;texture.userData.orbitalBilinear=true;texture.userData.ctxSource=CTX_STREAM.id;return texture;
}
export function createCTXStreamer({fetchImpl=globalThis.fetch,decode=browserDecode,makeMosaic=browserMosaic,onReady=()=>{},onStatus=()=>{},maxCache=18,now=()=>Date.now()}={}){
 const cache=new Map();let current=null,pending=false,wanted=null,disposed=false,retryAt=0,generation=0,lastRequestAt=-Infinity;let requestCount=0,maxObserved=0;
 function evict(){while(cache.size>maxCache){const k=cache.keys().next().value,entry=cache.get(k);cache.delete(k);entry.image?.close?.();}}
 async function tile(row,col){const key=row+':'+wrap(col,CTX_STREAM.columns);if(cache.has(key)){const e=cache.get(key);cache.delete(key);cache.set(key,e);return e.image;}requestCount++;
  const response=await fetchImpl(ctxTileURL(row,col),{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer'});if(!response.ok)throw Error('CTX tile unavailable');const image=await decode(await response.blob());if(image.width!==512||image.height!==512){image.close?.();throw Error('CTX tile size mismatch');}if(disposed){image.close?.();throw Error('CTX streamer disposed');}cache.set(key,{image});evict();maxObserved=Math.max(maxObserved,cache.size);return image;}
 async function pump(){if(disposed||pending||!wanted||now()<retryAt||now()-lastRequestAt<8000)return;const center=wanted,key=center.row+':'+center.column;if(current?.key===key)return;pending=true;lastRequestAt=now();const ticket=++generation;onStatus('CTX photographic tiles loading; Viking optical fallback remains visible');
  try{const coords=[];for(let r=-1;r<=1;r++)for(let c=-1;c<=1;c++)coords.push([center.row+r,center.column+c]);const imgs=new Array(9);let work=0;await Promise.all(Array.from({length:3},async()=>{while(work<coords.length){const i=work++;imgs[i]=await tile(...coords[i]);}}));
   if(disposed||ticket!==generation)return;const texture=await makeMosaic(imgs,center);if(disposed||ticket!==generation){texture.dispose?.();return;}const previous=current;current={key,bounds:ctxMosaicBounds(center),texture};onReady(current);previous?.texture.dispose?.();retryAt=0;onStatus('NASA/JPL/MSSS/Murray Lab CTX uncontrolled optical tiles · approx 10m output; game tint');
  }catch(e){if(!disposed){retryAt=now()+30000;onStatus('CTX tiles unavailable; actual Viking optical fallback retained');}}
  finally{pending=false;if(!disposed&&wanted&&(wanted.row+':'+wanted.column)!==current?.key&&now()>=retryAt&&now()-lastRequestAt>=8000)queueMicrotask(pump);}
 }
 return {update(lat,lon){if(disposed)return;const center=ctxTileAt(lat,lon);if(!center)return;wanted=center;pump();},get current(){return current;},get pending(){return pending;},stats(){return {cache:cache.size,maxCache,maxObserved,requestCount,pending};},dispose(){disposed=true;generation++;for(const e of cache.values())e.image?.close?.();cache.clear();current?.texture.dispose?.();current=null;}};
}
