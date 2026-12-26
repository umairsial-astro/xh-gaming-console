import {applyRegionalCoordinates,applyAtlasMaterial} from './mars-orbit-detail-v123.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {planetResource,decodeHeightPNG,makePlanetGlobe} from './astra-planets-v104.mjs';
const R=3389500,rad=Math.PI/180;
export const MARS_VISUAL=Object.freeze({radiusM:R,regionLat:-4.6,regionLon:137.4,credit:'NASA/JPL-Caltech; NASA Ames/USGS Viking MDIM2.1; NASA MGS MOLA relief',source:'https://trek.nasa.gov/mars/',datum:'NASA Mars Trek MDIM2.1 equirectangular imagery, processed color; game chart not operational navigation'});
const siteNormal=new T.Vector3(Math.cos(MARS_VISUAL.regionLat*rad)*Math.sin(MARS_VISUAL.regionLon*rad),Math.sin(MARS_VISUAL.regionLat*rad),Math.cos(MARS_VISUAL.regionLat*rad)*Math.cos(MARS_VISUAL.regionLon*rad));
export function orientMarsGeometry(geometry){geometry.applyQuaternion(new T.Quaternion().setFromUnitVectors(siteNormal,new T.Vector3(0,1,0)));return geometry;}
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
  const globeGeometry=new T.SphereGeometry(100,72,36);
  const pos=globeGeometry.attributes.position;
  // Match source MOLA mesh u/v convention exactly, not Three sphere default orientation.
  const uv=globeGeometry.attributes.uv;
  for(let i=0;i<pos.count;i++){const u=Math.max(0,Math.min(1,uv.getX(i))),v=Math.max(0,Math.min(1,uv.getY(i))),lat=(v*180-90)*rad,lon=(u*360-180)*rad;pos.setXYZ(i,100*Math.cos(lat)*Math.sin(lon),100*Math.sin(lat),100*Math.cos(lat)*Math.cos(lon));}
  globeGeometry.computeVertexNormals();orientMarsGeometry(globeGeometry);
  const prev=view.world.geometry;view.world.geometry=globeGeometry;prev.dispose();view.world.name='Mars · NASA/JPL Viking optical map';rec.marsSourceStatus='Viking optical';
  // Lazy only this regional map; same source/UV relief and no extra surface shell.
  const regionalURL=new URL('../assets/mars-orbit/Gale-orbit-atlas-'+(quality==='low'?'low':'high')+'.webp',import.meta.url);
  new T.TextureLoader().load(regionalURL.href,regional=>{
   if(rec.disposed||view.world.material!==mat){regional.dispose();return;}
   applyRegionalCoordinates(view.world.geometry);applyAtlasMaterial(mat,regional);
   view.world.name='Mars · MDIM21 optical with Gale regional detail';rec.marsSourceStatus='Viking optical + Gale regional detail';
  },undefined,()=>{});
  fetch(new URL('../assets/planets/Mars-height.png',import.meta.url)).then(r=>{if(!r.ok)throw Error('DEM unavailable');return r.arrayBuffer();}).then(decodeHeightPNG).then(grid=>{
   if(rec.disposed)return;const m=makePlanetGlobe(body,grid,{quality:software?'low':'high',radius:100,material:mat});const g=orientMarsGeometry(m.geometry);if(mat.userData.secondaryTerrainMap)applyRegionalCoordinates(g);const oldg=view.world.geometry;view.world.geometry=g;oldg.dispose();view.world.name='Mars · actual MOLA relief / Viking optics';rec.marsSourceStatus=mat.userData.secondaryTerrainMap?'Viking regional + MOLA relief':'Viking optical + MOLA relief';
  }).catch(()=>{});
 },undefined,()=>{rec.marsSourceStatus='optical map unavailable; retrying';rec.marsSourceRequested=false;rec.marsRetryAt=Date.now()+4000;});
}
