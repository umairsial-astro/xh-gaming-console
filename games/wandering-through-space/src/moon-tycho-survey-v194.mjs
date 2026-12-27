// Optional local game survey from a single registered LROC PDS pair.
// No real spacecraft landing or route solver; never substitutes Apollo terrain.
import * as T from '../vendor/three/three.module.min.js';
const RAD=Math.PI/180,R=1737400,STD=-43.3,LON=348.6,X=-743,Z=-1316911,NATIVE=257,DATUM=-2001.3885498046875;
const LAT=Z/R/RAD,COS=Math.cos(LAT*RAD)/Math.cos(STD*RAD),asset=name=>new URL('../assets/planetary/moon/tycho-west-flank/'+name,import.meta.url).href;
export const TYCHO=Object.freeze({siteName:'Tycho central peak · western flank',latitudeDeg:LAT,longitudeDeg:LON+X/(R*Math.cos(STD*RAD))/RAD,datumElevationM:DATUM,sourcePostingM:2,relativeVerticalLEM:2.38,lolaRMSM:2.11});
const expected={
 height:'102c05f7e04918049a645cc283c8154c5028403cee23be3c876fefaf89378e13',
 ortho:'3d75d5497b3e67d140cf8cdb1e81d5b252f276edf5e2507c5101581264b96de5',
 orthoHigh:'1e07308362393fe030e7295fd7b783b9cf24f960153a98e51dad3844c17b40f2'
};
const equal=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((n,i)=>n===b[i]);
const near=(a,b)=>Number.isFinite(a)&&Math.abs(a-b)<1e-9;
function verifyMeta(m){
 if(m?.id!=='moon-tycho-west-flank-nac-v1'||!equal(m.grid,[NATIVE,NATIVE])||m.radiusM!==R||m.sourcePostingM!==2||m.extentM!==512||m.sourceValidFraction!==1||
 !equal(m.sourceWindowZeroBased,[5420,15974,257,257])||!equal(m.centerProjectedM,[X,Z])||m.datumElevationM!==DATUM||!near(m.centerLatitudeDeg,TYCHO.latitudeDeg)||!near(m.centerLongitudeDeg,TYCHO.longitudeDeg)||!near(m.localEastScale,COS)||
 m.sourceProjectionParameters?.standardParallelDeg!==STD||m.sourceProjectionParameters.centralMeridianDeg!==LON||m.sourceProjectionParameters.lineProjectionOffset!==-642353.5||m.sourceProjectionParameters.sampleProjectionOffset!==5919.5||
 m.sources?.dtm?.product!=='NAC_DTM_TYCHOPK_E434S3486'||m.sources?.ortho?.product!=='NAC_DTM_TYCHOPK_MOSAIC_2M'||m.files?.['height.bin']?.sha256!==expected.height||m.files?.['ortho.webp']?.sha256!==expected.ortho||m.sources?.orthoHigh?.product!=='NAC_DTM_TYCHOPK_MOSAIC_80CM'||m.files?.['ortho-high.webp']?.sha256!==expected.orthoHigh||m.orthophotoHigh?.postingM!==.8||!equal(m.orthophotoHigh.grid,[642,642])||!equal(m.orthophotoHigh.sourceWindowZeroBased,[13551,39936,642,642])||!equal(m.orthophotoHigh.sourceProjectionOffsets,[14800.5,-1605882.5])||!equal(m.orthophotoHigh.cropCenterIndicesAtMeshNW,[.75,.25])||m.orthophotoHigh.sourceValidFraction!==1||m.relativeVerticalLEM!==2.38||m.lolaRMSM!==2.11)throw Error('Tycho source registration metadata mismatch');
}
export function createTychoSurvey(meta,bytes,texture,{software=false,quality='balanced',opticalHigh=!(software||quality==='low')}={}){
 const high=opticalHigh,optSize=high?642:NATIVE;
 verifyMeta(meta);if(!(bytes instanceof ArrayBuffer)||bytes.byteLength!==NATIVE*NATIVE*4||!(texture?.image?.width===optSize&&texture.image.height===optSize))throw Error('Tycho source crop size mismatch');
 const v=new DataView(bytes),source=new Float32Array(NATIVE*NATIVE);let min=Infinity,max=-Infinity;for(let i=0;i<source.length;i++){const h=v.getFloat32(i*4,true);if(!Number.isFinite(h)||Math.abs(h)>500)throw Error('Tycho source invalid elevation');source[i]=h;min=Math.min(min,h);max=Math.max(max,h);}
 if(min!==meta.relativeHeightRangeM[0]||max!==meta.relativeHeightRangeM[1]||source[128*NATIVE+128]!==0)throw Error('Tycho source datum mismatch');
 // Same true local tangent scale for both fixed LODs; no vertical exaggeration.
 const stride=software||quality==='low'?4:quality==='high'?1:2,n=256/stride+1,dx=2*stride*COS,dz=2*stride;
 const pos=new Float32Array(n*n*3),uv=new Float32Array(n*n*2),grid=new Float32Array(n*n),idx=new Uint32Array((n-1)*(n-1)*6);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,x=(i*stride-128)*2*COS,z=(j*stride-128)*2,y=source[j*stride*NATIVE+i*stride];pos.set([x,y,z],k*3);grid[k]=y;uv.set(high?[(i*stride*2/.8+1.25)/642,(j*stride*2/.8+.75)/642]:[(i*stride+.5)/NATIVE,(j*stride+.5)/NATIVE],k*2);}
 for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;idx.set([a,c,b,b,c,d],(j*(n-1)+i)*6);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setIndex(new T.BufferAttribute(idx,1));geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
 // Positive source rows point south. GL and CPU both sample top V=0.
 texture.flipY=false;texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.userData.sourceTopUV=true;texture.userData.orbitalBilinear=true;texture.needsUpdate=true;
 const mat=new T.MeshStandardMaterial({map:texture,color:0xffffff,roughness:1,metalness:0});mat.userData.receiverTerrain=true;
 const root=new T.Group(),mesh=new T.Mesh(geo,mat);root.name='Tycho registered LROC local survey';mesh.name='TYCHO_NAC_PDS_REGISTERED';root.add(mesh);root.updateMatrixWorld(true);
 const bounds=geo.boundingBox.clone(),size=bounds.getSize(new T.Vector3());
 // Same displayed triangle/float32 geometry, never a smoother hidden collision.
 function heightAt(x,z){if(!Number.isFinite(x+z)||x<bounds.min.x||x>bounds.max.x||z<bounds.min.z||z>bounds.max.z)return NaN;
  const i=Math.min(n-2,Math.max(0,Math.floor((x-bounds.min.x)/dx))),j=Math.min(n-2,Math.max(0,Math.floor((z-bounds.min.z)/dz))),a=j*n+i,b=a+1,c=a+n,d=c+1;
  const u=(x-pos[a*3])/(pos[b*3]-pos[a*3]),v=(z-pos[a*3+2])/(pos[c*3+2]-pos[a*3+2]);return u+v<=1?grid[a]+u*(grid[b]-grid[a])+v*(grid[c]-grid[a]):grid[d]+(1-u)*(grid[c]-grid[d])+(1-v)*(grid[b]-grid[d]);
 }
 function geoAt(x,z){const y=heightAt(x,z);if(!Number.isFinite(y))return null;return {latitudeDeg:(Z-z)/R/RAD,longitudeDeg:LON+(X+x/COS)/(R*Math.cos(STD*RAD))/RAD,elevationM:DATUM+y,datumRadiusM:R};}
 function coordinateText(x,z){const q=geoAt(x,z);if(!q)return null;return Math.abs(q.latitudeDeg).toFixed(4)+'°'+(q.latitudeDeg<0?'S':'N')+' / '+q.longitudeDeg.toFixed(4)+'°E';}
 // Common native sample on the observed gentle bench, validated in both LODs.
 const x=Math.fround(88*COS),z=-56,y=heightAt(x,z);
 const safe=[];for(let j=-10;j<=10;j++)for(let i=-3;i<=3;i++){const a=heightAt(x+i,z+j),b=heightAt(x+i+1,z+j),c=heightAt(x+i,z+j+1);safe.push(Math.abs(a-b),Math.abs(a-c));}
 if(!Number.isFinite(y)||safe.some(v=>!Number.isFinite(v)||v>.26)){geo.dispose();mat.dispose();throw Error('Tycho source beacon footprint is not walkable');}
 const sourceLabel='Tycho central peak · NASA/GSFC/ASU LROC · 2 m source / '+stride*2+' m mesh · '+(high?'0.8':'2')+' m historical grayscale optical';
 const uncertainty='Tycho NAC relative vertical LE 2.38 m; LOLA RMS 2.11 m are source elevation diagnostics, not absolute horizontal accuracy.';
 const field={bounds,size,resolution:n,grid,heightAt,geoAt,coordinateText,start:{x,y,z},siteName:TYCHO.siteName,sourceEpoch:meta.sourceEpoch,sourceLabel,sourceSpacingM:2,displaySpacingM:stride*2,opticalPostingM:high?.8:2,mapSourceLabel:'LROC 2 m source · '+stride*2+' m mesh · '+(high?'0.8':'2')+' m optical',coordinatePrecision:4,geographicSourceValidated:true,measuredSourceValidated:true,coordinateTitle:'LROC registered game grid; four decimals are display precision, not accuracy. '+uncertainty,registeredUncertainty:uncertainty,environmentLabel:'Airless representative solar heating; observed grayscale contains historical lighting · bounded measured source crop',sourceNote:'512 m-class source area only, not seamless lunar travel.'};
 return {root,field,measured:true,sourceLabel};
}
async function digest(bytes){const value=await globalThis.crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(value),x=>x.toString(16).padStart(2,'0')).join('');}
async function defaultTexture(bytes){const u=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));try{return await new T.TextureLoader().loadAsync(u);}finally{URL.revokeObjectURL(u);}}
export async function loadTychoSurveyTerrain({software=false,quality='balanced',fetchImpl=globalThis.fetch,textureLoader=defaultTexture}={}){
 const read=async name=>{const response=await fetchImpl(asset(name));if(!response.ok)throw Error('Tycho source unavailable: '+response.status);return response;};
 const high=!(software||quality==='low'),optName=high?'ortho-high.webp':'ortho.webp';
 const [meta,heights]=await Promise.all([read('manifest.json').then(r=>r.json()),read('height.bin').then(r=>r.arrayBuffer())]);
 verifyMeta(meta);if(await digest(heights)!==expected.height)throw Error('Tycho source crop integrity mismatch');
 async function loadOptical(name,isHigh){
  const bytes=await read(name).then(r=>r.arrayBuffer());
  if(await digest(bytes)!==(isHigh?expected.orthoHigh:expected.ortho))throw Error('Tycho source crop integrity mismatch');
  let texture;try{texture=await textureLoader(bytes);const size=isHigh?642:NATIVE;if(texture?.image?.width!==size||texture.image.height!==size)throw Error('Tycho source optical crop size mismatch');return texture;}catch(error){texture?.dispose();throw error;}
 }
 let texture,opticalHigh=high;
 try{texture=await loadOptical(optName,high);}catch(error){
  if(!high)throw error;
  // Optional historical high-resolution optical failure never substitutes
  // invented art or disables a valid registered terrain.
  opticalHigh=false;texture=await loadOptical('ortho.webp',false);
 }
 try{const result=createTychoSurvey(meta,heights,texture,{software,quality,opticalHigh});
  if(high&&!opticalHigh){result.field.sourceNote+=' Optional 0.8 m optical unavailable; verified 2 m observation retained.';}
  return result;
 }catch(error){texture?.dispose();throw error;}
}
