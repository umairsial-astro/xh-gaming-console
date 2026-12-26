/*
 * Astro assets: a selected-body globe and metric surface sampler for the game.
 * Source files supplied in Astra; no changes to the fictional crash planet.
 * Runtime only loads the requested body's 16-bit elevations and color image.
 */
import * as T from '../vendor/three/three.module.min.js';
const W=1440,H=720,RAD=Math.PI/180;
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const wrap=(x,n)=>((x%n)+n)%n;
const BASE=new URL('../assets/planets/',import.meta.url);
const entries={
 mars:Object.freeze({id:'mars',system:'solar-system',name:'Mars',radiusM:3389500,altitudeDatum:'MOLA areoid-relative elevation',surfaceData:'NASA Mars Global Surveyor MOLA, 4 px/degree, measured altimetry + interpolated gaps',visualData:'Invented elevation-color ramp, NOT observed Martian surface color',source:'https://pds-geosciences.wustl.edu/missions/mgs/megdr.html',credit:'NASA/MGS/MOLA Team/David E. Smith/GSFC',nominalEquatorSpacingM:Math.PI*3389500/720,filePrefix:'Mars',extentM:[-8068,21134]}),
 moon:Object.freeze({id:'moon',system:'solar-system',name:'Moon',radiusM:1737400,altitudeDatum:'LOLA elevation above 1737.4 km sphere',surfaceData:'NASA LRO LOLA global relief, 4 px/degree',visualData:'NASA LROC WAC processed natural-color mosaic (not live imagery)',source:'https://science.nasa.gov/svs/cgi-moon-kit/',credit:'NASA/GSFC/ASU (LROC WAC imagery); NASA GSFC SVS/Ernie Wright (USRA), LRO LOLA relief',nominalEquatorSpacingM:Math.PI*1737400/720,filePrefix:'Moon',extentM:[-8878,10504]})
};
export const PLANET_RESOURCES=Object.freeze(entries);
export const HRSC_REFERENCE=Object.freeze({name:'Mars Express HRSC – Valles Marineris perspective',credit:'ESA/DLR/FU Berlin/G. Michael',source:'https://www.geo.fu-berlin.de/en/geol/fachrichtungen/planet/presse/2023_20th_anniversary/index.html',license:'CC BY-SA 3.0 IGO',licenseURL:'https://creativecommons.org/licenses/by-sa/3.0/igo/',modified:'Resized and converted to WebP, perspective reference panel only, not a global surface texture'});
export function planetResource(worldId,systemId='solar-system'){
 if(systemId!=='solar-system'||typeof worldId!=='string')return null;
 return Object.hasOwn(entries,worldId.toLowerCase())?entries[worldId.toLowerCase()]:null;
}
function paeth(a,b,c){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
/* PNG native 16-bit unsigned grayscale, no browser canvas conversion.
   Minimal restricted decoder for Astra files; no palette, gamma, interlace or 8-bit truncation. */
export async function decodeHeightPNG(buffer){
 const u=buffer instanceof Uint8Array?buffer:new Uint8Array(buffer);
 if(u.length<33||![137,80,78,71,13,10,26,10].every((n,i)=>u[i]===n))throw Error('Invalid elevation PNG');
 const v=new DataView(u.buffer,u.byteOffset,u.byteLength),w=v.getUint32(16),h=v.getUint32(20);
 if(w!==W||h!==H||u[24]!==16||u[25]!==0||u[26]||u[27]||u[28])throw Error('Unsupported Astra elevation PNG format');
 const chunks=[];let offset=8,foundEnd=false;
 while(offset+12<=u.length){
  const n=v.getUint32(offset),tag=String.fromCharCode(...u.subarray(offset+4,offset+8));
  if(n>u.length-offset-12)throw Error('Truncated elevation PNG chunk');
  if(tag==='IDAT')chunks.push(u.subarray(offset+8,offset+8+n));
  if(tag==='IEND'){foundEnd=true;break;}
  offset+=n+12;
 }
 if(!foundEnd||!chunks.length)throw Error('Incomplete elevation PNG');
 const compressed=new Blob(chunks).stream().pipeThrough(new DecompressionStream('deflate'));
 const scan=new Uint8Array(await new Response(compressed).arrayBuffer()),stride=w*2;
 if(scan.length!==(stride+1)*h)throw Error('Invalid elevation scan length');
 const heights=new Int16Array(w*h);let prev=new Uint8Array(stride),row=new Uint8Array(stride),p=0;
 for(let y=0;y<h;y++){
  const filter=scan[p++];if(filter>4)throw Error('Invalid PNG filter');
  for(let k=0;k<stride;k++){
   const a=k>1?row[k-2]:0,b=prev[k],c=k>1?prev[k-2]:0;
   const predictor=filter===0?0:filter===1?a:filter===2?b:filter===3?Math.floor((a+b)/2):paeth(a,b,c);
   row[k]=(scan[p++]+predictor)&255;
  }
  for(let x=0;x<w;x++)heights[y*w+x]=(row[x*2]<<8|row[x*2+1])-32768;
  [row,prev]=[prev,row];
 }
 return {width:w,height:h,heights};
}
/* Data are pixel-centered: longitude -179.875 east, latitude 89.875 north.
   Seam samples wrap; no navigation-grade claim. Pole values are clamped to nearest rows. */
const polarMeans=new WeakMap();
function gridPoleMeans(grid){let m=polarMeans.get(grid);if(m)return m;let n=0,s=0;for(let i=0;i<W;i++){n+=grid.heights[i];s+=grid.heights[(H-1)*W+i];}m=[n/W,s/W];polarMeans.set(grid,m);return m;}
export function sampleElevation(grid,latDeg,lonDeg){
 if(!grid||grid.width!==W||grid.height!==H||!Number.isFinite(latDeg)||!Number.isFinite(lonDeg)||Math.abs(latDeg)>90)throw Error('Latitude/longitude or grid is invalid');
 const x=wrap(lonDeg+180,360)*4-.5,y=clamp((90-latDeg)*4-.5,0,H-1),ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
 const x0=wrap(ix,W),x1=wrap(ix+1,W),y1=Math.min(iy+1,H-1),d=grid.heights;
 const h=(d[iy*W+x0]*(1-fx)+d[iy*W+x1]*fx)*(1-fy)+(d[y1*W+x0]*(1-fx)+d[y1*W+x1]*fx)*fy,cap=90-.5/4;if(Math.abs(latDeg)<=cap)return h;const t=(Math.abs(latDeg)-cap)/(90-cap),pole=gridPoleMeans(grid)[latDeg>0?0:1];return h+(pole-h)*t;
}
export function geoOffset(body,latDeg,lonDeg,eastM,northM){
 if(!body||![latDeg,lonDeg,eastM,northM].every(Number.isFinite)||Math.abs(latDeg)>90)throw Error('Invalid geographic offset');
 const d=Math.hypot(eastM,northM)/body.radiusM,az=Math.atan2(eastM,northM),phi=latDeg*RAD,lam=lonDeg*RAD;
 const nextPhi=Math.asin(clamp(Math.sin(phi)*Math.cos(d)+Math.cos(phi)*Math.sin(d)*Math.cos(az),-1,1));
 const nextLam=lam+Math.atan2(Math.sin(az)*Math.sin(d)*Math.cos(phi),Math.cos(d)-Math.sin(phi)*Math.sin(nextPhi));
 return {latDeg:nextPhi/RAD,lonDeg:wrap(nextLam/RAD+180,360)-180};
}
export function createLocalElevationSampler(body,grid,latDeg,lonDeg){
 const zero=sampleElevation(grid,latDeg,lonDeg);
 // +x east, +z south (same game axis convention); local relative metres.
 const heightAt=(x,z)=>{const p=geoOffset(body,latDeg,lonDeg,x,-z);return sampleElevation(grid,p.latDeg,p.lonDeg)-zero;};
 return {originElevationM:zero,heightAt,label:body.surfaceData,nominalEquatorSpacingM:body.nominalEquatorSpacingM};
}
export function makePlanetGlobe(body,grid,{quality='high',radius=1,material=null}={}){
 if(!body||!grid||!(radius>0))throw Error('Missing elevation data or invalid radius');
 const n=quality==='low'?72:288,m=n/2,p=[],uv=[],ix=[];
 for(let y=0;y<=m;y++){
  const lat=90-180*y/m,a=lat*RAD,ca=Math.cos(a),sa=Math.sin(a);
  for(let x=0;x<=n;x++){
   const lon=-180+x*360/n,b=lon*RAD;
   // zero relief at singular poles, matching supplied Astra mesh pole policy.
   const elev=y===0||y===m?0:sampleElevation(grid,lat,lon);
   const r=radius*(1+elev/body.radiusM);
   p.push(r*ca*Math.sin(b),r*sa,r*ca*Math.cos(b));uv.push(x/n,1-y/m);
  }
 }
 for(let y=0;y<m;y++)for(let x=0;x<n;x++){
  const a=y*(n+1)+x,b=a+1,c=a+n+1,d=c+1;
  if(y!==0)ix.push(a,c,b);if(y!==m-1)ix.push(b,c,d);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();geo.computeBoundingSphere();
 // smooth duplicate seam to avoid obvious split from independently generated normals
 const normal=geo.attributes.normal;for(let y=1;y<m;y++){const a=y*(n+1),b=a+n,q=new T.Vector3().fromBufferAttribute(normal,a).add(new T.Vector3().fromBufferAttribute(normal,b)).normalize();normal.setXYZ(a,q.x,q.y,q.z);normal.setXYZ(b,q.x,q.y,q.z);}
 const mesh=new T.Mesh(geo,material||new T.MeshStandardMaterial({roughness:1,color:0xd1d1d1}));mesh.name=body.name+' (Astra source relief)';mesh.userData={bodyId:body.id,source:body.source,credit:body.credit,visualData:body.visualData,datum:body.altitudeDatum,displayScale:radius/body.radiusM};return mesh;
}
const dispose=r=>{if(!r)return;r.mesh.removeFromParent();r.mesh.geometry.dispose();r.texture?.dispose();r.mesh.material.dispose();};
const loadTexture=(url,signal)=>new Promise((res,rej)=>{
 if(signal.aborted)return rej(new DOMException('Aborted','AbortError'));
 const abort=()=>rej(new DOMException('Aborted','AbortError'));signal.addEventListener('abort',abort,{once:true});
 new T.TextureLoader().load(url,t=>{signal.removeEventListener('abort',abort);if(signal.aborted){t.dispose();return;}t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.anisotropy=4;res(t);},undefined,e=>{signal.removeEventListener('abort',abort);rej(e);});
});
/* Lifecycle: call load ONLY upon explicit selected world/system/LOD transition.
   Previous globe is disposed immediately; stale terrain responses are discarded.
   Unknown/fictional worlds return null without fetching any Astra data. */
export function createPlanetResources({base=BASE,fetchImpl=globalThis.fetch,textureLoader=loadTexture}={}){
 let active=null,controller=null,generation=0;
 const clear=()=>{generation++;controller?.abort();controller=null;dispose(active);active=null;};
 return {clear,get active(){return active;},async load(worldId,{systemId='solar-system',quality='high',radius=1}={}){
  const body=planetResource(worldId,systemId);clear();if(!body)return null;
  quality=quality==='low'?'low':'high';const ticket=generation;controller=new AbortController();const signal=controller.signal;
  const heightURL=new URL(body.filePrefix+'-height.png',base).href,colorURL=new URL(body.filePrefix+'-'+quality+'.webp',base).href;
  let mesh=null,texture=null;
  try{
   const response=await fetchImpl(heightURL,{signal});if(!response.ok)throw Error('Elevation data request failed: '+response.status);
   const grid=await decodeHeightPNG(await response.arrayBuffer());
   if(ticket!==generation||signal.aborted)return null;
   texture=await textureLoader(colorURL,signal);
   if(ticket!==generation||signal.aborted){texture?.dispose();return null;}
   const material=new T.MeshStandardMaterial({map:texture,color:0xffffff,roughness:1,metalness:0});try{mesh=makePlanetGlobe(body,grid,{quality,radius,material});}catch(err){material.dispose();throw err;}
   active={body,mesh,grid,texture,quality,createLocalSampler:(lat,lon)=>createLocalElevationSampler(body,grid,lat,lon)};return active;
  }catch(err){texture?.dispose();if(mesh){mesh.geometry.dispose();mesh.material.dispose();}if(ticket!==generation||signal.aborted)return null;throw err;}
 }};
}
export function hrscReferenceURL(quality='low',base=BASE){return new URL('HRSC-perspective-'+(quality==='high'?'high':'low')+'.webp',base).href;}
