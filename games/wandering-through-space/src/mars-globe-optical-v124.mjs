import {makeContinuityGlobe,eastUpSouth,makeContinuityLocalPatch,localPatchOpacity,CTX_ORTHO,regionalPatchOpacity} from './mars-geo-continuity-v124.mjs';
import {applyRegionalCoordinates,applyAtlasMaterial} from './mars-orbit-detail-v123.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {planetResource,decodeHeightPNG,makePlanetGlobe} from './astra-planets-v104.mjs';
const R=3389500,rad=Math.PI/180;
export const MARS_VISUAL=Object.freeze({radiusM:R,regionLat:-4.6,regionLon:137.4,credit:'NASA/JPL-Caltech; NASA Ames/USGS Viking MDIM2.1; NASA MGS MOLA relief',source:'https://trek.nasa.gov/mars/',datum:'NASA Mars Trek MDIM2.1 equirectangular imagery, processed color; game chart not operational navigation'});
const siteNormal=new T.Vector3(Math.cos(MARS_VISUAL.regionLat*rad)*Math.sin(MARS_VISUAL.regionLon*rad),Math.sin(MARS_VISUAL.regionLat*rad),Math.cos(MARS_VISUAL.regionLat*rad)*Math.cos(MARS_VISUAL.regionLon*rad));
export function orientMarsGeometry(geometry){const p=geometry.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){eastUpSouth(v.fromBufferAttribute(p,i));p.setXYZ(i,v.x,v.y,v.z);}geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;}
function clearPatch(rec,key){if(rec[key]){rec[key].removeFromParent();rec[key].geometry.dispose();rec[key].material.dispose();rec[key]=null;}}
export function refreshGaleLocal(view,rec){
 clearPatch(rec,'localPatch');clearPatch(rec,'regionalPatch');
 if(rec.regionalTexture){const p=makeContinuityLocalPatch(view.world.geometry,rec.regionalTexture,{bounds:CTX_ORTHO,liftM:.16});if(p){rec.regionalPatch=p;p.renderOrder=1;p.userData.marsContinuityLayer=1;p.name='NASA MRO CTX observed optical context (art tint)';view.world.add(p);}}
 if(rec.localTexture){const p=makeContinuityLocalPatch(view.world.geometry,rec.localTexture);if(p){rec.localPatch=p;view.world.add(p);}}
}
export function frameGaleLocal(view,rec,altitude){
 if(!rec.localRequested&&typeof Image!=='undefined'){rec.localRequested=true;for(const [key,file] of [['localTexture','gale-local-ortho-feather.webp'],['regionalTexture','gale-ctx-regional.webp']])new T.TextureLoader().load(new URL('../assets/mars-continuity/'+file,import.meta.url).href,tex=>{if(rec.disposed){tex.dispose();return;}tex.colorSpace=T.SRGBColorSpace;tex.userData.orbitalBilinear=true;rec[key]=tex;refreshGaleLocal(view,rec);},undefined,()=>{});}
 if(rec.localPatch){const opacity=localPatchOpacity(altitude);rec.localPatch.material.opacity=opacity;rec.localPatch.visible=opacity>.001;}
 if(rec.regionalPatch){const opacity=regionalPatchOpacity(altitude);rec.regionalPatch.material.opacity=opacity;rec.regionalPatch.visible=opacity>.001;}
}
export function releaseGaleLocal(rec){
 clearPatch(rec,'localPatch');clearPatch(rec,'regionalPatch');
 rec.localTexture?.dispose();rec.localTexture=null;rec.regionalTexture?.dispose();rec.regionalTexture=null;
}
export function attachMarsOptical(view,rec,{software=false,quality='balanced'}={}){
 if(rec.marsSourceRequested||Date.now()<(rec.marsRetryAt||0))return;rec.marsSourceRequested=true;
 if(typeof Image==='undefined')return; // Node fixture no browser image loader
 const url=new URL('../assets/mars-globe/Mars-MDIM21-'+(quality==='low'?'low':'high')+'.webp',import.meta.url);
 view.world.name='Mars visual source loading';rec.marsSourceStatus='loading';
 new T.TextureLoader().load(url.href,texture=>{
  if(rec.disposed){texture.dispose();return;}texture.colorSpace=T.SRGBColorSpace;texture.wrapS=T.RepeatWrapping;texture.anisotropy=4;texture.userData.orbitalBilinear=true;
  const old=view.world.material,mat=new T.MeshStandardMaterial({map:texture,color:0xffffff,roughness:1,metalness:0});
  view.world.material=mat;old.map?.dispose();old.dispose();
  // Globe initially sphere with approximate visual map orientation; replace geometry with source measured DEM below.
  const body=planetResource('mars');
  const globeGeometry=makeContinuityGlobe(null,{software,radius:100,wide:rec.wide,anchor:rec.anchor});
  const prev=view.world.geometry;view.world.geometry=globeGeometry;prev.dispose();refreshGaleLocal(view,rec);view.world.name='Mars · NASA/JPL Viking optical map';rec.marsSourceStatus='Viking optical';
  // Lazy only this regional map; same source/UV relief and no extra surface shell.
  const regionalURL=new URL('../assets/mars-orbit/Gale-orbit-atlas-'+(quality==='low'?'low':'high')+'.webp',import.meta.url);
  new T.TextureLoader().load(regionalURL.href,regional=>{
   if(rec.disposed||view.world.material!==mat){regional.dispose();return;}
   applyRegionalCoordinates(view.world.geometry);applyAtlasMaterial(mat,regional);
   view.world.name='Mars · MDIM21 optical with Gale regional detail';rec.marsSourceStatus='Viking optical + Gale regional detail';
  },undefined,()=>{});
  fetch(new URL('../assets/planets/Mars-height.png',import.meta.url)).then(r=>{if(!r.ok)throw Error('DEM unavailable');return r.arrayBuffer();}).then(decodeHeightPNG).then(grid=>{
   if(rec.disposed)return;rec.molaGrid=grid;const g=makeContinuityGlobe(grid,{software,radius:100,wide:rec.wide,anchor:rec.anchor});if(mat.userData.secondaryTerrainMap)applyRegionalCoordinates(g);const oldg=view.world.geometry;view.world.geometry=g;oldg.dispose();refreshGaleLocal(view,rec);view.world.name='Mars · actual MOLA relief / Viking optics';rec.marsSourceStatus=mat.userData.secondaryTerrainMap?'Viking regional + MOLA relief':'Viking optical + MOLA relief';
  }).catch(()=>{});
 },undefined,()=>{rec.marsSourceStatus='optical map unavailable; retrying';rec.marsSourceRequested=false;rec.marsRetryAt=Date.now()+4000;});
}
