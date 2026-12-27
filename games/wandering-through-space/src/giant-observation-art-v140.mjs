import * as T from '../vendor/three/three.module.min.js';
import {giantObservationProfile,isFixedObservation,LEGACY_GIANT_PROFILES} from './giant-observation-profile-v140.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),DEG=Math.PI/180;
export const GIANT_DISPLAY_RADIUS=12;
export function makeGiantObservation(body,texture,quality='low'){
 const R=GIANT_DISPLAY_RADIUS,n=quality==='low'?64:112,group=new T.Group();group.name=body.name+' · '+body.visualKind;group.userData={bodyId:body.id,source:body.imageSource,credit:body.terrainCredit,date:body.observed,referenceOnly:true,visualKind:body.visualKind,displayScale:'Normalized observation presentation, not relative scene distance'};
 if(body.id==='jupiter'){
  const theta=10.1*DEG;
  const mapped=new T.Mesh(new T.SphereGeometry(R,n,n/2,0,2*Math.PI,theta,Math.PI-2*theta),new T.MeshStandardMaterial({map:texture,color:0xffffff,roughness:1,metalness:0}));mapped.name='Observed OPAL atmospheric latitudes ±79.9°';mapped.userData.sourceCoverage=[-79.9,79.9];group.add(mapped);group.userData.observedMesh=mapped;
  for(const start of [0,Math.PI-theta]){const cap=new T.Mesh(new T.SphereGeometry(R,n,6,0,2*Math.PI,start,theta),new T.MeshBasicMaterial({color:0x333b46}));cap.name='Unobserved polar area · source data absent';cap.userData.noSourceCoverage=true;group.add(cap);}
 }else if(body.visualKind==='mapped-surface'){const mapped=new T.Mesh(new T.SphereGeometry(R,n,n/2),new T.MeshStandardMaterial({map:texture,color:0xffffff,roughness:1,metalness:0}));mapped.name='NASA Blue Marble monthly MODIS global composite';mapped.rotation.y=-Math.PI/2;group.add(mapped);group.userData.observedMesh=mapped;
 }else{
  const [w,h]=body.imageSize;const img=new T.Mesh(new T.PlaneGeometry(R*2,R*2*h/w),new T.MeshBasicMaterial({map:texture,color:0xffffff,side:T.DoubleSide}));img.name=body.name+' · '+body.visualKind+' · fixed source image';group.add(img);group.userData.observedMesh=img;
 }
 return group;
}
export function disposeGiantObservation(resource){if(!resource)return;resource.mesh.removeFromParent();resource.mesh.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});resource.texture.dispose();}
export function createGiantObservationResources({textureLoader}={}){
 let active=null,controller=null,generation=0;
 function clear(){generation++;controller?.abort();controller=null;disposeGiantObservation(active);active=null;}
 return {clear,get active(){return active;},async load(id,{quality='low'}={}){clear();const body=giantObservationProfile(id);if(!body)return null;const token=generation;controller=new AbortController();const signal=controller.signal;let texture=null;try{const url=body.embedded==='earth'?(await import('../assets/cinematics/earth.mjs')).default:new URL('../assets/astronomy/'+body.file,import.meta.url).href;if(signal.aborted||token!==generation)return null;texture=await textureLoader(url,signal);if(signal.aborted||token!==generation){texture?.dispose();return null;}const mesh=makeGiantObservation(body,texture,quality);active={body,mesh,texture,quality,displayRadius:GIANT_DISPLAY_RADIUS,giant:body.giant,observationOnly:true};return active;}catch(e){texture?.dispose();if(signal.aborted||token!==generation)return null;throw e;}}};
}
// Fixed-source observation plate only. Mouse drag pan/zoom never creates an unseen view.
export function frameSaturnPlate(view,m,camera,exposure){
 const s=m.planetExpedition,body=LEGACY_GIANT_PROFILES[s.bodyId];if(!isFixedObservation(body))return false;const aspect=Math.max(.25,camera.aspect||1),halfH=GIANT_DISPLAY_RADIUS*body.observedBounds[1]/body.imageSize[0],halfW=GIANT_DISPLAY_RADIUS*body.observedBounds[0]/body.imageSize[0]; // Aspect and fit from source image dimensions / observed nonblack bounds.
 if(view.stars)view.stars.visible=false;view.scene.background.set(0x000000);
 const zoom=clamp(1+s.lookPitch*.95,.78,2.1),distance=Math.max(halfW/aspect,halfH)/Math.tan(54*DEG/2)*1.38/zoom;
 const halfViewW=distance*Math.tan(54*DEG/2)*aspect,panLimit=zoom>1.02?Math.max(0,halfW-halfViewW*.66):0,pan=clamp(s.lookYaw/2,-1,1)*panLimit;
 const x=pan*exposure,z=distance*(1+(1-exposure)*1.6);camera.up.set(0,1,0);camera.position.set(x,0,z);camera.lookAt(x,0,0);camera.near=.1;camera.far=240;camera.fov=54;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);view.scene.updateMatrixWorld(true);return true;
}
