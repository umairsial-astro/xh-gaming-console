// Source-only historical HRSC visible-filter context; no production activation.
// Derived RGB image license CC BY-SA 3.0 IGO; see source PROVENANCE.md.
import * as T from '../vendor/three/three.module.min.js';
const B=Object.freeze([-36806.25, -1415968.75, -30356.25, -1409518.75]),N=129,R=3396000,RAD=Math.PI/180,MERIDIAN=327;
const ID='mars-eberswalde-hrsc-visible-v302',SITE='mars-eberswalde-ctx';
const imageHash='db530fadeafaa9e003460d98538f4242ce350a629814070ea283aee817c0f2ed';
export const HRSC_CONTEXT=Object.freeze({id:ID,siteId:SITE,sourceEpoch:'15 August 2009, orbit7208',sourcePostingM:50,sourceLabel:'Independent Mars Express HRSC historical observed RE4/GR4/BL4 visible-filter context · 50m native source · approximate display, flatter/coarser source, not human-eye natural/current color',credit:'ESA/DLR/FU Berlin (G. Neukum) · CC BY-SA 3.0 IGO',license:'https://creativecommons.org/licenses/by-sa/3.0/igo/'});
const url=name=>new URL('../assets/planetary/mars/eberswalde-hrsc-visible/'+name,import.meta.url).href;
export function sourceUV(latitudeDeg,longitudeDeg){
 if(!Number.isFinite(latitudeDeg+longitudeDeg)||Math.abs(latitudeDeg)>90)return null;
 const dl=((longitudeDeg-MERIDIAN+540)%360)-180,x=R*dl*RAD*Math.cos(latitudeDeg*RAD),y=R*latitudeDeg*RAD;
 const u=(x-B[0])/(B[2]-B[0]),v=(B[3]-y)/(B[3]-B[1]);
 return u>=0&&u<=1&&v>=0&&v<=1?[u,v]:null;
}
function verify(m){
 const b=m?.registration?.pixelOuterBoundsM;
 if(m?.id!==ID||m.registration.radiusM!==R||m.registration.centerLongitudeDeg!==MERIDIAN||m.registration.postingM!==50||!Array.isArray(b)||b.length!==4||!b.every((v,i)=>v===B[i])||m.registration.shape?.[0]!==N||m.registration.shape?.[1]!==N||m.files?.['visible-rgb-context.png']?.sha256!==imageHash||m.license!=='CC BY-SA 3.0 IGO')throw Error('HRSC context registration mismatch');
}
/** Create an independently disposable view from the existing exact CTX mesh.
 * No source field/geometry/material/owner mutation. Not a gameplay mode. */
export function createEberswaldeHrscContext(meta,texture,field,originalGeometry){
 verify(meta);if(field?.siteId!==SITE||!field.geographicSourceValidated||!field.measuredSourceValidated||typeof field.geoAt!=='function'||!originalGeometry?.attributes?.position||texture?.image?.width!==N||texture.image.height!==N)throw Error('HRSC context requires registered Eberswalde source and native image');
 const geometry=originalGeometry.clone();
 try{
 const pos=geometry.attributes.position,uv=new Float32Array(pos.count*2);
 for(let i=0;i<pos.count;i++){const geo=field.geoAt(pos.getX(i),pos.getZ(i)),mapped=geo&&sourceUV(geo.latitudeDeg,geo.longitudeDeg);if(!mapped)throw Error('HRSC source does not cover complete CTX mesh');uv.set(mapped,i*2);}
 geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
 texture.flipY=false;texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.userData.sourceTopUV=true;texture.userData.orbitalBilinear=true;texture.needsUpdate=true;
 const mat=new T.MeshBasicMaterial({map:texture,color:0xffffff}),mesh=new T.Mesh(geometry,mat);mesh.name='EBERSWALDE_HRSC_OBSERVATION_ONLY';mesh.updateMatrixWorld(true);return {mesh,sourceLabel:HRSC_CONTEXT.sourceLabel,credit:HRSC_CONTEXT.credit,dispose(){geometry.dispose();mat.dispose();texture.dispose();}};
 }catch(e){geometry.dispose();throw e;}
}
async function digest(bytes){return Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');}
async function defaultTexture(b){const u=URL.createObjectURL(new Blob([b],{type:'image/png'}));try{return await new T.TextureLoader().loadAsync(u);}finally{URL.revokeObjectURL(u);}}
export async function loadEberswaldeHrscContext({field,geometry,fetchImpl=globalThis.fetch,textureLoader=defaultTexture}={}){
 const read=async name=>{const r=await fetchImpl(url(name));if(!r.ok)throw Error('HRSC observation source unavailable: '+r.status);return r;};
 const [meta,bytes]=await Promise.all([read('manifest.json').then(r=>r.json()),read('visible-rgb-context.png').then(r=>r.arrayBuffer())]);verify(meta);if(await digest(bytes)!==imageHash)throw Error('HRSC context integrity mismatch');
 let tex;try{tex=await textureLoader(bytes);return createEberswaldeHrscContext(meta,tex,field,geometry);}catch(e){tex?.dispose();throw e;}
}
