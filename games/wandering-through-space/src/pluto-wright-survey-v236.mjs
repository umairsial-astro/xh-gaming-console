// Historical New Horizons USGS registered source crop, not real landing/flight/navigation.
import * as T from '../vendor/three/three.module.min.js';
const R=1188300,N=129,PI=Math.PI/180,ROW=7608,COL=11712,DX=300;
const lat=(-415950-64*DX)/R,lon=Math.PI+(-219450+64*DX)/R;
const datum=2157.77685546875;
const E=[-Math.sin(lon),Math.cos(lon),0],U=[Math.cos(lat)*Math.cos(lon),Math.cos(lat)*Math.sin(lon),Math.sin(lat)],S=[Math.sin(lat)*Math.cos(lon),Math.sin(lat)*Math.sin(lon),-Math.cos(lat)],O=U.map(v=>v*(R+datum));
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const base=name=>new URL('../assets/planetary/pluto/wright-west/'+name,import.meta.url).href;
const SHA=Object.freeze({'dem-wright.f32le':'67db2e2662863fac24d244cc416e68eb7f8f16bba1985eba5c977163cc2f8b5d','optical-wright.f32le':'2874f6232ce8224bf7a805f8cdbf2ea3fbc6e6b0158f3ed2bfcfece79940f3a7','joint-valid-mask.u8':'cc14b008e2254671740ef4983ab8a3763cff252a9648f6451fd7b3928b7c37d1','optical-display.png':'8fa05687703906d327dbbe8976270ad0dedf4f357a71bb45ab626d096b8d0cfb'});
export const WRIGHT=Object.freeze({siteId:'pluto-wright-west',siteName:'Wright Mons western flank vicinity',latitudeDeg:lat/PI,longitudeDeg:lon/PI,datumElevationM:datum,radiusM:R,sourcePostingM:300});
const eq=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((x,i)=>x===b[i]);
function verifyMeta(m){if(m?.row0!==ROW||m.column0!==COL||!eq(m.samples,[N,N])||m.radiusM!==R||m.postingProjectedM!==DX||!eq(m.gridCellCenterBoundsProjectedM,[-219450,-454350,-181050,-415950])||!Array.isArray(m.centerLatLonDeg)||m.centerLatLonDeg.length!==2||!m.centerLatLonDeg.every(Number.isFinite)||Math.abs(m.centerLatLonDeg[0]-WRIGHT.latitudeDeg)>1e-10||Math.abs(m.centerLatLonDeg[1]-WRIGHT.longitudeDeg)>1e-10||m.sourcePerPixel?.dem?.cropSHA256!==SHA['dem-wright.f32le']||m.sourcePerPixel?.optical?.cropSHA256!==SHA['optical-wright.f32le']||m.sourcePerPixel?.dem?.units!=='m source relative elevation')throw Error('Wright Mons registration metadata mismatch');}
function floats(bytes){if(!(bytes instanceof ArrayBuffer)||bytes.byteLength!==N*N*4)throw Error('Wright Mons source size mismatch');const d=new DataView(bytes);return Float32Array.from({length:N*N},(_,i)=>d.getFloat32(i*4,true));}
export function createWrightSurvey(meta,dem,op,mask,texture,{software=false,quality='balanced'}={}){
 verifyMeta(meta);const h=floats(dem),o=floats(op);if(!(mask instanceof ArrayBuffer)||mask.byteLength!==N*N||!new Uint8Array(mask).every(v=>v===1)||h[64*N+64]!==datum||!h.every(v=>Number.isFinite(v)&&v>=-183&&v<=3086)||!o.every(v=>Number.isFinite(v)&&v>=0&&v<=1)||texture?.image?.width!==N||texture.image.height!==N)throw Error('Wright Mons source values invalid');
 const stride=software||quality==='low'?4:quality==='high'?1:2,n=128/stride+1;
 const p=new Float32Array(n*n*3),u=new Float32Array(n*n*2),idx=new Uint16Array(6*(n-1)**2);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const r=j*stride,c=i*stride,a=(-415950-r*DX)/R,b=Math.PI+(-219450+c*DX)/R,rr=R+h[r*N+c],q=[rr*Math.cos(a)*Math.cos(b)-O[0],rr*Math.cos(a)*Math.sin(b)-O[1],rr*Math.sin(a)-O[2]],k=j*n+i;p.set([dot(E,q),dot(U,q),dot(S,q)],3*k);u.set([(c+.5)/N,(r+.5)/N],2*k);}
 for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;idx.set([a,c,b,b,c,d],6*(j*(n-1)+i));}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(p,3));geo.setAttribute('uv',new T.BufferAttribute(u,2));geo.setIndex(new T.BufferAttribute(idx,1));geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
 const bounds=geo.boundingBox.clone(),size=bounds.getSize(new T.Vector3()),cell=DX*stride,cols=Math.ceil(size.x/cell)+1,rows=Math.ceil(size.z/cell)+1,bin=new Array(cols*rows);
 const bx=x=>Math.min(cols-1,Math.max(0,Math.floor((x-bounds.min.x)/cell))),bz=z=>Math.min(rows-1,Math.max(0,Math.floor((z-bounds.min.z)/cell)));
 for(let t=0;t<idx.length;t+=3){const a=idx[t]*3,b=idx[t+1]*3,c=idx[t+2]*3;for(let j=bz(Math.min(p[a+2],p[b+2],p[c+2]));j<=bz(Math.max(p[a+2],p[b+2],p[c+2]));j++)for(let i=bx(Math.min(p[a],p[b],p[c]));i<=bx(Math.max(p[a],p[b],p[c]));i++)(bin[j*cols+i]??=[]).push(t);}
 function heightAt(x,z){if(!Number.isFinite(x+z)||x<bounds.min.x||x>bounds.max.x||z<bounds.min.z||z>bounds.max.z)return NaN;for(const t of bin[bz(z)*cols+bx(x)]||[]){const a=idx[t]*3,b=idx[t+1]*3,c=idx[t+2]*3,ux=p[b]-p[a],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vz=p[c+2]-p[a+2],wx=x-p[a],wz=z-p[a+2],det=ux*vz-uz*vx,s=(wx*vz-wz*vx)/det,r=(ux*wz-uz*wx)/det;if(s>=-1e-10&&r>=-1e-10&&s+r<=1+1e-10)return p[a+1]+s*(p[b+1]-p[a+1])+r*(p[c+1]-p[a+1]);}return NaN;}
 function geoAt(x,z){const y=heightAt(x,z);if(!Number.isFinite(y))return null;const q=O.map((v,i)=>v+x*E[i]+y*U[i]+z*S[i]),r=Math.hypot(...q);return{latitudeDeg:Math.asin(q[2]/r)/PI,longitudeDeg:(Math.atan2(q[1],q[0])/PI+360)%360,elevationM:r-R,datumRadiusM:R};}
 function coordinateText(x,z){const g=geoAt(x,z);return g?Math.abs(g.latitudeDeg).toFixed(3)+'°'+(g.latitudeDeg<0?'S':'N')+' / '+g.longitudeDeg.toFixed(3)+'°E':null;}
 // Uniform local metre grid strictly for read-only map; no source extrapolation.
 const grid=new Float32Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++)grid[j*N+i]=heightAt(bounds.min.x+size.x*i/128,bounds.min.z+size.z*j/128);
 const x=Math.fround(p[(Math.floor(n/2)*n+Math.floor(n/2))*3]),z=Math.fround(p[(Math.floor(n/2)*n+Math.floor(n/2))*3+2]),y=heightAt(x,z);
 for(let j=-10;j<=10;j++)for(let i=-10;i<=10;i++){const a=heightAt(x+i,z+j),b=heightAt(x+i+1,z+j),c=heightAt(x+i,z+j+1);if(!Number.isFinite(a+b+c)||Math.max(Math.abs(a-b),Math.abs(a-c))>.35){geo.dispose();throw Error('Wright Mons game beacon footprint not walkable');}}
 texture.flipY=false;texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.userData.sourceTopUV=true;texture.userData.orbitalBilinear=true;texture.needsUpdate=true;
 const mat=new T.MeshStandardMaterial({map:texture,color:0xffffff,roughness:1,metalness:0});mat.userData.receiverTerrain=true;
 const root=new T.Group(),mesh=new T.Mesh(geo,mat);root.name='Wright Mons western flank historical registered source crop';mesh.name='PLUTO_WRIGHT_WEST_USGS_REGISTERED';root.add(mesh);root.updateMatrixWorld(true);
 const uncertainty='Reported regional source effective horizontal resolution ~0.945–1.44 km and vertical precision ~90–230 m; no per-cell confidence or exact location accuracy.';
 const sourceLabel='Wright Mons western flank vicinity · New Horizons 2015 / USGS 2017 · 300 m projected postings · '+stride*300+' m projected mesh stride · historical grayscale';
 const field={bounds,size,resolution:N,grid,heightAt,geoAt,coordinateText,start:{x,y,z},siteId:WRIGHT.siteId,siteName:WRIGHT.siteName,sourceEpoch:'2015 flyby / 2017 source release',sourceLabel,sourceSpacingM:300,displaySpacingM:stride*300,opticalPostingM:300,mapSourceLabel:'USGS historical 300 m projected postings · '+stride*300+' m mesh stride · irregular tangent samples; equal local map axes',coordinatePrecision:3,geographicSourceValidated:true,measuredSourceValidated:true,coordinateTitle:'Approximate registered historical game-grid location, not positional accuracy. '+uncertainty,registeredUncertainty:uncertainty,environmentLabel:'Representative N₂ haze/thermal cycle, not observed current weather',sourceNote:'Bounded ~36 × 38.5 km tangent source extent. Historical grayscale contains observation lighting; not global Pluto, metre microrelief or real landing clearance.'};
 return{root,field,measured:true,sourceLabel};
}
async function digest(bytes){return Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');}
async function defaultTexture(bytes){const u=URL.createObjectURL(new Blob([bytes],{type:'image/png'}));try{return await new T.TextureLoader().loadAsync(u);}finally{URL.revokeObjectURL(u);}}
export async function loadWrightSurveyTerrain({software=false,quality='balanced',fetchImpl=globalThis.fetch,textureLoader=defaultTexture}={}){
 const read=async name=>{const r=await fetchImpl(base(name));if(!r.ok)throw Error('Wright Mons source unavailable: '+r.status);return r;};
 const meta=await read('extraction.json').then(r=>r.json());verifyMeta(meta);
 const files=await Promise.all(Object.keys(SHA).map(async n=>{const b=await read(n).then(r=>r.arrayBuffer());if(await digest(b)!==SHA[n])throw Error('Wright Mons source integrity mismatch: '+n);return b;}));
 let tex;try{tex=await textureLoader(files[3]);return createWrightSurvey(meta,...files.slice(0,3),tex,{software,quality});}catch(e){tex?.dispose();throw e;}
}
