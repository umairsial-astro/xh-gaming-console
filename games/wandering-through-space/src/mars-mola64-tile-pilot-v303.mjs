// Source-only two verified NASA MOLA64 Noctis tiles. No runtime activation.
// Do not claim global64 coverage; original source empty bins interpolated.
import * as T from '../vendor/three/three.module.min.js';
const N=322,INTERIOR=320,PPD=64,DEG=5,R=3396190,RAD=Math.PI/180;
const ids=Object.freeze(['19:15','19:16']),U=name=>new URL('../assets/mars-mola64-noctis-pilot/'+name,import.meta.url).href;
const wrap=(x,n)=>((x%n)+n)%n,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
async function sha(bytes){return hex(await crypto.subtle.digest('SHA-256',bytes));}
async function inflate(bytes){return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());}
const verified=new WeakSet(),PINS=Object.freeze({"19:15": {"sha256": "563c6dc3612b48379c94a7c8d2422adf442b5c591749dadf79f0980bd5415b71", "rawSHA256": "19ad7fd8306f135f950bc551baaa615e8e8720e1e056af99021e8418aa09408d", "countSHA256": "ec989e69166b4acd06171a399ea936e6786a69d51d18e21f21c4e86b16553c92", "countRawSHA256": "0009e66673fc8298136b31e9c1da57638b0dcf917e3306875a85aae55a2ef9b4", "bytes": 112779, "countBytes": 35033}, "19:16": {"sha256": "4f5e7deec2d0d1d13c58e440d0bccea1b72a058fcd7d8200a578d057ba6329ce", "rawSHA256": "59444078384f95757b1b4ef2d786a09056d89366eb693069bb2c2560b136f2ef", "countSHA256": "40904b072e479ef2574108a3396e488a3bcbe59f44a1cd12a18f58290bc4b80d", "countRawSHA256": "ae9cfed358dbf40f3b177bb844932417f625ea19722c61716652b82104b2cf07", "bytes": 140045, "countBytes": 35540}});
export const MOLA64_PILOT=Object.freeze({sourcePostingDeg:1/64,projectedEquatorM:2*Math.PI*3396000/360/64,actualTileIDs:ids,sourceLabel:'NASA MGS historical MOLA64 gridded topography · ~926m equatorial source posts · actual count0 cells interpolated by archive · Noctis prototype only'});
function verifyMeta(m){
 if(m?.id!=='mars-global-mola64-pilot-v303'||m.tileDegrees!==DEG||m.interiorPx!==INTERIOR||m.haloPx!==1||m.sourcePostingDeg!==1/PPD||m.sourceProjectionRadiusM!==3396000||m.gameReferenceRadiusM!==R||!Array.isArray(m.tileShape)||m.tileShape[0]!==N||m.tileShape[1]!==N||!ids.every(k=>m.tiles?.[k])||Object.keys(m.tiles).length!==ids.length)throw Error('MOLA64 pilot registration mismatch');
 for(const k of ids)for(const [key,value] of Object.entries(PINS[k]))if(m.tiles[k][key]!==value)throw Error('MOLA64 pilot source pin mismatch');
}
export function pilotTileAt(lat,lon){
 if(!Number.isFinite(lat+lon)||Math.abs(lat)>90)return null;
 const L=wrap(lon+180,360)-180,row=clamp(Math.floor((90-lat)/DEG),0,35),col=clamp(Math.floor((L+180)/DEG),0,71),key=row+':'+col;
 return ids.includes(key)?{row,col,key,lon:L}:null;
}
export async function decodePilotTile(meta,key,compressed,countCompressed=null){
 verifyMeta(meta);if(!ids.includes(key))throw Error('MOLA64 pilot tile unavailable');
 const m=meta.tiles[key],buf=new Uint8Array(compressed);if(buf.length!==m.bytes||await sha(buf)!==m.sha256)throw Error('MOLA64 source integrity mismatch');
 const raw=await inflate(buf),v=new DataView(raw.buffer,raw.byteOffset,raw.byteLength),[row,col]=key.split(':').map(Number);
 if(raw.length!==10+N*N*2||String.fromCharCode(...raw.subarray(0,4))!=='M64T'||v.getUint8(4)!==row||v.getUint8(5)!==col||v.getUint16(6,true)!==N||v.getUint16(8,true)!==N)throw Error('MOLA64 source geographic identity mismatch');
 const data=new Int16Array(N*N),exact=new Uint8Array(N*N*2),ev=new DataView(exact.buffer);let lo=Infinity,hi=-Infinity,p=10;
 for(let y=0;y<N;y++){let h=0;for(let x=0;x<N;x++){const i=y*N+x;h+=v.getInt16(p,true);p+=2;if(h<-8199||h>21218)throw Error('MOLA64 source value outside archive range');data[i]=h;ev.setInt16(i*2,h,true);lo=Math.min(lo,h);hi=Math.max(hi,h);}}
 if(lo!==m.rangeM[0]||hi!==m.rangeM[1]||await sha(exact)!==m.rawSHA256)throw Error('MOLA64 decoded source mismatch');
 let counts=null;
 if(countCompressed!==null){const cb=new Uint8Array(countCompressed);if(cb.length!==m.countBytes||await sha(cb)!==m.countSHA256)throw Error('MOLA64 count source integrity mismatch');counts=await inflate(cb);if(counts.length!==N*N||await sha(counts)!==m.countRawSHA256)throw Error('MOLA64 decoded count source mismatch');}
 const tile={row,col,key,data,counts};verified.add(tile);return tile;
}
export async function loadMola64Pilot({fetchImpl=globalThis.fetch,includeCounts=false,keys=ids,signal}={}){
 if(!Array.isArray(keys)||keys.length===0||keys.length>2||new Set(keys).size!==keys.length||keys.some(k=>!ids.includes(k)))throw Error('MOLA64 pilot request outside actual source');
 const read=async name=>{const r=await fetchImpl(U(name),{signal});if(!r.ok)throw Error('MOLA64 pilot source unavailable: '+r.status);return r;};
 const meta=await read('manifest.json').then(r=>r.json());verifyMeta(meta);const tiles=new Map();
 for(const key of keys){const m=meta.tiles[key],data=await read(m.file).then(r=>r.arrayBuffer()),counts=includeCounts?await read(m.countFile).then(r=>r.arrayBuffer()):null;if(signal?.aborted)throw Error('MOLA64 pilot preparation cancelled');tiles.set(key,await decodePilotTile(meta,key,data,counts));}
 if(signal?.aborted)throw Error('MOLA64 pilot preparation cancelled');return {meta,tiles};
}
function coords(tile,lat,lon){
 const L=wrap(lon+180,360)-180,x=(L+180)*PPD-.5-tile.col*INTERIOR+1,y=(90-lat)*PPD-.5-tile.row*INTERIOR+1;return [x,y];
}
export function sampleMola64Pilot(tiles,lat,lon){
 const c=pilotTileAt(lat,lon),t=c&&tiles.get(c.key);if(!t||!verified.has(t))return null;
 const [x,y]=coords(t,lat,lon),i=clamp(Math.floor(x),0,N-2),j=clamp(Math.floor(y),0,N-2),u=clamp(x-i,0,1),v=clamp(y-j,0,1),a=t.data;
 return (a[j*N+i]*(1-u)+a[j*N+i+1]*u)*(1-v)+(a[(j+1)*N+i]*(1-u)+a[(j+1)*N+i+1]*u)*v;
}
export function observedCountMola64Pilot(tiles,lat,lon){
 const c=pilotTileAt(lat,lon),t=c&&tiles.get(c.key);if(!t||!verified.has(t)||!t.counts)return null;
 const [x,y]=coords(t,lat,lon);return t.counts[clamp(Math.round(y),0,N-1)*N+clamp(Math.round(x),0,N-1)];
}
// Source-only finite, geographically registered mesh comparison around Noctis.
// The existing game floor is untouched; this mesh uses physical local tangent
// coordinates and the exact selected display triangle for floor lookup.
export function createNoctisPilotMesh({sample,meta,quality='balanced',datumElevationM=null}){
 verifyMeta(meta);if(typeof sample!=='function')throw Error('Source sampler required');
 const [lat,lon]=meta.nativePreviewCenterDeg,base=datumElevationM??sample(lat,lon),stride=quality==='high'?1:quality==='low'?4:2,n=128/stride+1,dz=R*RAD/PPD*stride,dx=dz*Math.cos(lat*RAD);
 if(!Number.isFinite(base))throw Error('Source center uncovered');
 const vertex=new Float32Array(n*n*3),grid=new Float32Array(n*n),idx=new Uint32Array(6*(n-1)**2);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){let k=j*n+i;const row=(j-(n-1)/2)*stride,col=(i-(n-1)/2)*stride,raw=sample(lat-row/PPD,lon+col/PPD);if(!Number.isFinite(raw))throw Error('Source preview coverage incomplete');const y=raw-base;vertex.set([col*dx/stride,y,row*dz/stride],k*3);grid[k]=y;}
 for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,e=c+1;idx.set([a,c,b,b,c,e],(j*(n-1)+i)*6);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(vertex,3));geo.setIndex(new T.BufferAttribute(idx,1));geo.computeVertexNormals();geo.computeBoundingBox();const bounds=geo.boundingBox.clone(),size=bounds.getSize(new T.Vector3());
 function heightAt(x,z){if(!Number.isFinite(x+z)||x<bounds.min.x||x>bounds.max.x||z<bounds.min.z||z>bounds.max.z)return NaN;
 const i=clamp(Math.floor((x-bounds.min.x)/dx),0,n-2),j=clamp(Math.floor((z-bounds.min.z)/dz),0,n-2),a=j*n+i,b=a+1,c=a+n,e=c+1,u=(x-vertex[a*3])/(vertex[b*3]-vertex[a*3]),v=(z-vertex[a*3+2])/(vertex[c*3+2]-vertex[a*3+2]);
 return u+v<=1?grid[a]+u*(grid[b]-grid[a])+v*(grid[c]-grid[a]):grid[e]+(1-u)*(grid[c]-grid[e])+(1-v)*(grid[b]-grid[e]);}
 const mat=new T.MeshStandardMaterial({color:0xaaa29c,roughness:1,metalness:0}),mesh=new T.Mesh(geo,mat);mesh.updateMatrixWorld(true);
 return {mesh,bounds,size,grid,heightAt,base,sourceCenterDeg:[lat,lon],n,dispose(){geo.dispose();mat.dispose();}};
}
