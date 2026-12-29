// Explicit finite separate game survey, not a source replacement or physical landing.
import {MOLA64_PILOT,loadMola64Pilot,sampleMola64Pilot,createNoctisPilotMesh} from './mars-mola64-tile-pilot-v303.mjs';
import * as T from '../vendor/three/three.module.min.js';
const R=3396190,RAD=Math.PI/180,STEP=R*RAD/64,wrap=x=>((x+180)%360+360)%360-180;
import {NOCTIS_GROUND_SITE,NOCTIS_GROUND_REFERENCE,noctisGroundOffset} from './mars-noctis-site-v304.mjs';
export {NOCTIS_GROUND_SITE,NOCTIS_GROUND_REFERENCE,noctisGroundOffset};
const url=name=>new URL('../assets/mars-mola64-noctis-pilot/'+name,import.meta.url).href;
const optical={width:60,height:32,x:425,y:539};
export const noctisOpticalUV=(lat,lon)=>[((wrap(lon)+180)/360*2048-optical.x)/optical.width,((90-lat)/180*1024-optical.y)/optical.height];
const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
async function defaultTexture(b){const u=URL.createObjectURL(new Blob([b],{type:'image/png'}));try{return await new T.TextureLoader().loadAsync(u);}finally{URL.revokeObjectURL(u);}}
export function createNoctisSurvey({meta,tiles},geo,texture,{software=false,quality='balanced'}={}){
 const o=noctisGroundOffset(geo);if(!o)throw Error('Noctis complete source survey window unavailable');
 if(texture?.image?.width!==optical.width||texture?.image?.height!==optical.height)throw Error('Noctis registered optical context mismatch');
 const [lat,lon]=o.centerDeg,sample=(a,b)=>sampleMola64Pilot(tiles,a,b);
 const tier=software||quality==='low'?'balanced':quality==='high'?'high':'balanced';
 const f=createNoctisPilotMesh({meta:{...meta,nativePreviewCenterDeg:o.centerDeg},sample,quality:tier});
 try{
  const {mesh,bounds,size,heightAt,base,grid,n}=f,pos=mesh.geometry.attributes.position,uv=new Float32Array(n*n*2),cos=Math.cos(lat*RAD);
  const at=(x,z)=>({latitudeDeg:lat-z/(R*RAD),longitudeDeg:((lon+x/(R*RAD*cos))%360+360)%360});
  for(let i=0;i<pos.count;i++){const q=at(pos.getX(i),pos.getZ(i));uv.set(noctisOpticalUV(q.latitudeDeg,q.longitudeDeg),2*i);}
  mesh.geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
  texture.flipY=false;texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.userData.sourceTopUV=true;texture.userData.orbitalBilinear=true;texture.needsUpdate=true;
  mesh.material.map=texture;mesh.material.color.set(0xffffff);mesh.material.userData.receiverTerrain=true;mesh.material.needsUpdate=true;
  const root=new T.Group();root.name='Historical Noctis MOLA64 source survey';root.add(mesh);root.updateMatrixWorld(true);
  const geoAt=(x,z)=>{const y=heightAt(x,z);if(!Number.isFinite(y))return null;return {...at(x,z),elevationM:base+y,datum:'MOLA GMM3 areoid'};};
  const start={x:o.x,z:o.z,y:heightAt(o.x,o.z)};
  const coordinateText=(x,z)=>{const a=geoAt(x,z);return a?Math.abs(a.latitudeDeg).toFixed(3)+'°S / '+a.longitudeDeg.toFixed(3)+'°E':null;};
  const displaySpacingM=STEP*(128/(n-1)),sourceLabel='NASA MGS MOLA64 historical topography · ~926m equatorial source posts / '+Math.round(displaySpacingM)+'m game mesh stride · MDIM2.1 processed optical context ~10.4km pixels';
  const uncertainty='Original MOLA64 archived source includes count0 interpolated bins (53.686% of this 2-tile source had ≥1 observations); not every height directly measured, no fine local relief or absolute accuracy claim. Separate MOLA16 and MOLA64 differ.';
  const field={bounds,size,heightAt,geoAt,coordinateText,start,grid,resolution:n,siteId:NOCTIS_GROUND_SITE,siteName:NOCTIS_GROUND_REFERENCE.name,sourceScannerSupported:false,sourceEpoch:'NASA MGS MOLA historical MEGDR v2 (2003 labels); Viking historical MDIM2.1',sourceLabel,sourceSpacingM:MOLA64_PILOT.projectedEquatorM,displaySpacingM,opticalPostingM:360/2048*R*RAD,mapSourceLabel:sourceLabel+' · equal approximate local axes',coordinatePrecision:3,geographicSourceValidated:true,measuredSourceValidated:true,coordinateTitle:uncertainty,registeredUncertainty:uncertainty,environmentLabel:'Representative Mars environment, no observed local weather or fine texture',sourceNote:'Finite 2° x 2° registered source window, both Noctis tiles loaded only on explicit entry; no height offsets or seamless source change. '+uncertainty};
  return {root,field,measured:true,sourceLabel};
 }catch(e){f.dispose();throw e;}
}
export async function loadNoctisSurvey({geo,software=false,quality='balanced',fetchImpl=globalThis.fetch,textureLoader=defaultTexture}={}){
 if(!noctisGroundOffset(geo))throw Error('Noctis complete source survey window unavailable');
 const data=await loadMola64Pilot({fetchImpl,includeCounts:false});
 const response=await fetchImpl(url('mdim21-context.png'));if(!response.ok)throw Error('Noctis MDIM21 optical context unavailable');
 const bytes=await response.arrayBuffer();if(await digest(bytes)!==OPTICAL_SHA)throw Error('Noctis optical source integrity mismatch');
 let tex;try{tex=await textureLoader(bytes);return createNoctisSurvey(data,geo,tex,{software,quality});}catch(e){tex?.dispose();throw e;}
}
const OPTICAL_SHA='b48b0cd0dc9bb686afea3f75c9180b6307bb8235516adf8bb503f654b7b87ba9';
