// Verified historical MRO CTX local source. No invented global continuity,
// real-life landing prediction or terrain below the source's actual resolution.
import * as T from '../vendor/three/three.module.min.js';
const N=257,R=3396190,STEP=20.184095496130162,X=8704486.833320571,Y=1481865.1044690304,DATUM=11884.25390625,RAD=Math.PI/180,LAT=Y/R/RAD,LON=((X/R/RAD)%360+360)%360,COS=Math.cos(LAT*RAD);
const source=name=>new URL('../assets/planetary/mars/elysium-mons-ctx/'+name,import.meta.url).href;
const expected={height:'5304ab6089f50f9f71180acbe595808822918b6c68dbc208fd3aa4276e9c7e7d',optical:'14fb75bf4ef330034852f865fab98b03ddf05779c995aafa980757a283beca89'};
export const ELYSIUM_MONS_CTX=Object.freeze({siteId:'mars-elysium-mons-ctx',siteName:'Elysium Mons western upper slope',latitudeDeg:LAT,longitudeDeg:LON,datumElevationM:DATUM,sourcePostingM:STEP});
const equal=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((x,i)=>x===b[i]);
function verifyMeta(m){
 const p=m?.projection;
 if(m?.id!=='mars-elysium-mons-ctx-v293'||p?.radiusM!==R||!equal(p.grid,[N,N])||!equal(p.cropRowColZeroBased,[2024,1105])||!equal(p.sourceTransform,[8679589.751526095,20.184095496130162,0.0,1525311.3700244506,0.0,-20.184095496130162])||!equal(p.sourceShape,[6677,2295])||!equal(p.centerProjectedM,[X,Y])||p.projectedPostingM!==STEP||m.datumElevationM!==DATUM||m.sourceValidFraction!==1||m.sourceOpticalValidFraction!==1||m.files?.['height.bin']?.sha256!==expected.height||m.files?.['ortho.png']?.sha256!==expected.optical)throw Error('Elysium Mons CTX source registration mismatch');
}
export function createElysiumMonsCtxSurvey(meta,bytes,texture,{software=false,quality='balanced'}={}){
 verifyMeta(meta);if(!(bytes instanceof ArrayBuffer)||bytes.byteLength!==N*N*4||texture?.image?.width!==N||texture.image.height!==N)throw Error('Elysium Mons CTX source crop size mismatch');
 const d=new DataView(bytes),h=new Float32Array(N*N);let min=Infinity,max=-Infinity;
 for(let i=0;i<h.length;i++){const v=d.getFloat32(i*4,true);if(!Number.isFinite(v)||v<-386.1513671875||v>345.1005859375)throw Error('Elysium Mons CTX source invalid height');h[i]=v;min=Math.min(min,v);max=Math.max(max,v);}
 if(!equal(meta.relativeHeightRangeM,[min,max])||h[128*N+128]!==0)throw Error('Elysium Mons CTX source datum mismatch');
 const stride=software||quality==='low'?8:quality==='high'?1:4,n=256/stride+1,dx=STEP*COS*stride,dz=STEP*stride;
 const pos=new Float32Array(n*n*3),uv=new Float32Array(n*n*2),grid=new Float32Array(n*n),idx=new Uint32Array((n-1)**2*6);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,x=(i*stride-128)*STEP*COS,z=(j*stride-128)*STEP,y=h[j*stride*N+i*stride];pos.set([x,y,z],k*3);uv.set([(i*stride+.5)/N,(j*stride+.5)/N],k*2);grid[k]=y;}
 for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,e=c+1;idx.set([a,c,b,b,c,e],(j*(n-1)+i)*6);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setIndex(new T.BufferAttribute(idx,1));geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();const bounds=geo.boundingBox.clone(),size=bounds.getSize(new T.Vector3());
 // Exact displayed physical triangle floor, including Float32 vertex positions.
 function heightAt(x,z){
  if(!Number.isFinite(x+z)||x<bounds.min.x||x>bounds.max.x||z<bounds.min.z||z>bounds.max.z)return NaN;
  const i=Math.min(n-2,Math.max(0,Math.floor((x-bounds.min.x)/dx))),j=Math.min(n-2,Math.max(0,Math.floor((z-bounds.min.z)/dz))),a=j*n+i,b=a+1,c=a+n,e=c+1;
  const u=(x-pos[a*3])/(pos[b*3]-pos[a*3]),v=(z-pos[a*3+2])/(pos[c*3+2]-pos[a*3+2]);
  return u+v<=1?grid[a]+u*(grid[b]-grid[a])+v*(grid[c]-grid[a]):grid[e]+(1-u)*(grid[c]-grid[e])+(1-v)*(grid[b]-grid[e]);
 }
 function geoAt(x,z){const y=heightAt(x,z);if(!Number.isFinite(y))return null;return {latitudeDeg:(Y-z)/R/RAD,longitudeDeg:((X+x/COS)/R/RAD%360+360)%360,elevationM:DATUM+y,datum:'Mars areoid elevation'};}
 function coordinateText(x,z){const a=geoAt(x,z);return a?Math.abs(a.latitudeDeg).toFixed(4)+'°'+(a.latitudeDeg<0?'S':'N')+' / '+a.longitudeDeg.toFixed(4)+'°E':null;}
 // The centre sample is shared by all display tiers. Reject insufficient
 // source footing at startup rather than create a local flat substitute.
 const start={x:0,y:heightAt(0,0),z:0};
 for(let j=-10;j<=10;j++)for(let i=-3;i<=3;i++){const a=heightAt(i,j),b=heightAt(i+1,j),c=heightAt(i,j+1);if(!Number.isFinite(a+b+c)||Math.abs(a-b)>.26||Math.abs(a-c)>.26){geo.dispose();throw Error('Elysium Mons source game beacon is not walkable');}}
 texture.flipY=false;texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.userData.sourceTopUV=true;texture.userData.orbitalBilinear=true;texture.needsUpdate=true;
 const mat=new T.MeshStandardMaterial({map:texture,color:0xffffff,roughness:1,metalness:0});mat.userData.receiverTerrain=true;
 const root=new T.Group(),mesh=new T.Mesh(geo,mat);root.name='Historical Elysium Mons CTX source survey';mesh.name='ELYSIUM_MONS_CTX_REGISTERED';root.add(mesh);root.updateMatrixWorld(true);
 const uncertainty='20.18 m projected CTX posts; effective relief is coarser, small ~150 m features may be unresolved. Full source MOLA comparison mean −12.125 m, SD74.156 m; not exact location/landing accuracy.';
 const sourceLabel='Elysium Mons western upper slope · NASA MRO CTX / USGS 2023 CC0 · 20.18 m projected source posts / '+(stride*STEP).toFixed(2)+' m mesh stride';
 const field={bounds,size,resolution:n,grid,heightAt,geoAt,coordinateText,start,siteId:ELYSIUM_MONS_CTX.siteId,siteName:ELYSIUM_MONS_CTX.siteName,sourceEpoch:meta.sourceEpoch,sourceLabel,sourceSpacingM:STEP,displaySpacingM:stride*STEP,opticalPostingM:STEP,mapSourceLabel:sourceLabel+' · equal approximate local axes',coordinatePrecision:4,geographicSourceValidated:true,measuredSourceValidated:true,coordinateTitle:'Approximate local projected source display, not absolute accuracy. '+uncertainty,registeredUncertainty:uncertainty,environmentLabel:'Representative Mars environment only; optical historical grayscale, not current weather',sourceNote:'Bounded ~4.68 × 5.17 km source region; no full Mars terrain or actual landing claim. Historical Elysium Mons western upper-slope relief measured relative to the Mars areoid.'};
 return {root,field,measured:true,sourceLabel};
}
async function digest(b){return Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');}
async function defaultTexture(b){const u=URL.createObjectURL(new Blob([b],{type:'image/png'}));try{return await new T.TextureLoader().loadAsync(u);}finally{URL.revokeObjectURL(u);}}
export async function loadElysiumMonsCtxSurvey({software=false,quality='balanced',fetchImpl=globalThis.fetch,textureLoader=defaultTexture}={}){
 const read=async name=>{const r=await fetchImpl(source(name));if(!r.ok)throw Error('Elysium Mons CTX source unavailable: '+r.status);return r;};
 const [m,h,o]=await Promise.all([read('manifest.json').then(r=>r.json()),read('height.bin').then(r=>r.arrayBuffer()),read('ortho.png').then(r=>r.arrayBuffer())]);verifyMeta(m);
 if(await digest(h)!==expected.height||await digest(o)!==expected.optical)throw Error('Elysium Mons CTX source integrity mismatch');
 let tex;try{tex=await textureLoader(o);return createElysiumMonsCtxSurvey(m,h,tex,{software,quality});}catch(e){tex?.dispose();throw e;}
}
