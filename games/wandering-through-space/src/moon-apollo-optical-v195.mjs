// Only the explicitly selected and successfully registered Apollo survey.
// Preserve original geometry, collision, UV and old 2m optical fallback.
import * as T from '../vendor/three/three.module.min.js';
const file=name=>new URL('../assets/planetary/moon/apollo11-optical/'+name,import.meta.url).href;
const SHA='2e5da31eb0aa797dad994bd0545e2fd1bd1091f3a2e23de0459dc321b26e046b';
const exact=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((n,i)=>n===b[i]);
function validate(m){
 if(m?.id!=='moon-apollo11-registered-optical-50cm-v1'||m.product!=='NAC_DTM_APOLLO11_M150368601_50CM'||m.oldOrthoSource!=='NAC_DTM_APOLLO11_M150368601_2M'||m.nativePostingM!==.5||
 !exact(m.cropWindowZeroBased,[5590,33598,1024,1024])||!exact(m.cropProjectedEdgesM,[-4745958,20696,-4745446,20184])||m.radiusM!==1737400||m.sampleProjectionOffset!==9497505.5||m.lineProjectionOffset!==74989.5||m.sourceValidFraction!==1||
 m.oldHeightUnchangedSHA256!=='6460495824c7e90ce5dec33836843e81d093983e4a987ade3f95092c9b6784f2'||m.files?.['ortho50cm.webp']?.sha256!==SHA)throw Error('Apollo optical registration mismatch');
}
function mapSource(texture){texture.flipY=false;texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;texture.generateMipmaps=true;texture.userData.sourceTopUV=true;texture.userData.orbitalBilinear=true;texture.needsUpdate=true;}
async function digest(bytes){const v=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(v),x=>x.toString(16).padStart(2,'0')).join('');}
async function decode(bytes){const blob=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));try{return await new T.TextureLoader().loadAsync(blob);}finally{URL.revokeObjectURL(blob);}}
export async function prepareApolloSurveyOptical({root,field,software=false,quality='balanced',fetchImpl=globalThis.fetch,textureLoader=decode}={}){
 if(field?.geographicSourceValidated!==true||field.siteName!=='Apollo 11 source region')return false;
 const mesh=root?.getObjectByName('Moon_Apollo11_Measured_Terrain'),g=mesh?.geometry,uv=g?.attributes?.uv,pos=g?.attributes?.position,mat=mesh?.material,old=mat?.map;
 if(!pos||!uv||old?.flipY!==false||old.image?.width!==256||old.image?.height!==256||pos.count!==129*129||uv.count!==pos.count)throw Error('Unexpected Apollo source mesh/texture');
 // Registration has already validated all vertices; keep its UV buffer exact.
 mapSource(old);field.opticalPostingM=2;
 const addLabel=()=>{field.sourceLabel+=' · '+field.opticalPostingM+' m historical grayscale optical';field.mapSourceLabel+=' · '+field.opticalPostingM+' m optical';};
 if(software||quality==='low'){addLabel();return true;}
 // Hardware higher tier loads only this optional source, no eager high texture.
 const read=async name=>{const res=await fetchImpl(file(name));if(!res.ok)throw Error('Apollo high optical unavailable: '+res.status);return res;};
 let texture;
 try{
  const [m,b]=await Promise.all([read('manifest.json').then(r=>r.json()),read('ortho50cm.webp').then(r=>r.arrayBuffer())]);validate(m);if(await digest(b)!==SHA)throw Error('Apollo optical integrity mismatch');
  texture=await textureLoader(b);if(texture?.image?.width!==1024||texture.image.height!==1024)throw Error('Apollo high optical dimension mismatch');
  mapSource(texture);mat.map=texture;mat.needsUpdate=true;old.dispose();texture=null;field.opticalPostingM=.5;
 }catch(error){texture?.dispose();field.opticalSourceFallback='Higher source optical unavailable; retaining actual 2 m observation';}
 addLabel();return true;
}
