import {inertialCatalogueOrientation,updateCatalogueSky,releaseCatalogueSky} from './catalogue-night-sky-v148.mjs';
import {planetLightPhase} from './planet-day-reference-v148.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {createGiantObservationResources,frameSaturnPlate} from './giant-observation-art-v140.mjs';
import {giantObservationProfile,isFixedObservation} from './giant-observation-profile-v140.mjs';
import {createPlanetResources} from './astra-planets-v104.mjs';
import {isPlanetExpedition,expeditionVisualProgress,environmentProfile} from './planet-expedition-state-v125.mjs';
import {DISPLAY_METRES,buildKnownRegion,frameKnownRegion} from './known-region-art-v121.mjs';
import {makeSiteDetail} from './planet-site-detail-v121.mjs';
import {planetaryResource} from './planetary-assets-v168.mjs';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
function browserTexture(url,signal){return new Promise((resolve,reject)=>{
 if(signal.aborted){reject(new DOMException('Aborted','AbortError'));return;}
 const abort=()=>reject(new DOMException('Aborted','AbortError'));signal.addEventListener('abort',abort,{once:true});
 new T.TextureLoader().load(url,map=>{signal.removeEventListener('abort',abort);if(signal.aborted){map.dispose();return;}map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.anisotropy=4;resolve(map);},undefined,error=>{signal.removeEventListener('abort',abort);reject(error);});
 });}
export function createExpeditionPlanetResources({software=false,quality='balanced',textureLoader=browserTexture,fetchImpl=globalThis.fetch}={}){
 const mapBase=new URL('../assets/mars-globe/',import.meta.url);
 const planet=createPlanetResources({fetchImpl,textureLoader:(url,signal)=>{
  const high=software&&quality!=='low',tier=high||url.endsWith('-high.webp')?'high':'low';
  if(url.includes('/Mars-'))return textureLoader(new URL('Mars-MDIM21-'+tier+'.webp',mapBase).href,signal);
  return textureLoader(high?url.replace(/-low\.webp$/,'-high.webp'):url,signal);
 }});
 let current=null,generation=0;
 const clear=()=>{generation++;planet.clear();current?.dispose();current=null;};
 return {get active(){return planet.active??current;},clear,async load(id,opts){clear();const token=generation;if(giantObservationProfile(id)){const result=await planetaryResource(id,{radius:12});if(token!==generation){result.dispose();return null;}current=result;return result;}return planet.load(id,opts);}};
}
export function makePlanetExpeditionView({quality='balanced',software=false,resources=null,detailFactory=makeSiteDetail}={}){
 // High source optical/DEM-color texture improves CPU presentation without
 // increasing the low geometry triangle count. Only the chosen body loads.
 resources??=createExpeditionPlanetResources({software,quality});

 const scene=new T.Scene(),black=new T.Color(0x010203),sunPos=new T.Vector3(-1,.45,1).normalize();
 scene.background=black;scene.userData.sky={zenith:black,horizon:black,ground:black,day:1,direction:sunPos.clone()};scene.userData.sunDirection=sunPos;
 const sun=new T.DirectionalLight(0xfff2e2,2.2);sun.position.copy(sunPos).multiplyScalar(70);scene.add(sun,new T.AmbientLight(0xabb9c6,.17));
 const holder=new T.Group();holder.name='Current verified destination globe';scene.add(holder);
 const qualityLOD=software||quality==='low'?'low':'high';
 let bodyId=null,loaded=null,pending=null,generation=0,failed=null,disposed=false,atmosphere=null;
 function clearBody(){generation++;if(view.region){view.region.dispose();view.region=null;}resources.clear();holder.clear();if(atmosphere){atmosphere.geometry.dispose();atmosphere.material.dispose();atmosphere=null;}bodyId=null;loaded=null;pending=null;failed=null;}
 const detail=detailFactory({software});
 const view={scene,holder,software,qualityLOD,get stars(){return scene.userData.catalogueSky?.asset?.mesh||null;},sun,sunPos,region:null,displayRadius:12,detail,activeScene:scene,fade:0,get globe(){return loaded?.mesh||null;},get atmosphere(){return atmosphere;},get bodyId(){return bodyId;},get ready(){return !!loaded;},get error(){return failed;},get body(){return loaded?.body||null;},
  prepare(id){
   if(disposed||!environmentProfile(id))return Promise.resolve(null);
   if(bodyId===id&&(pending||loaded))return pending||Promise.resolve(loaded);
   clearBody();bodyId=id;const token=generation;
   pending=resources.load(id,{systemId:'solar-system',quality:qualityLOD,radius:environmentProfile(id).radiusM/DISPLAY_METRES}).then(result=>{
    if(disposed||token!==generation)return null;if(!result)throw Error('Destination resource missing');
    loaded=result;if(id==='mars'){result.mesh.userData.visualData='NASA Mars Trek Viking MDIM2.1 processed optical color; not live imagery';result.mesh.userData.opticalSource='https://astrogeology.usgs.gov/search/map/mars_viking_colorized_global_mosaic_232m';}view.displayRadius=result.displayRadius??result.body.radiusM/DISPLAY_METRES;holder.add(result.mesh);view.region=result.observationOnly?null:buildKnownRegion(result,{software});if(view.region)holder.add(view.region.mesh);
    if(id==='mars'){
     // A purely illustrative optically thin silhouette, no sourced atmospheric texture.
     atmosphere=new T.Mesh(new T.SphereGeometry(view.displayRadius+.055,software?72:120,software?36:60),new T.MeshBasicMaterial({color:0xc48d63,transparent:true,side:T.BackSide,depthWrite:false,opacity:.12}));
     atmosphere.name='Illustrative thin Martian limb — not a measured atmosphere render';holder.add(atmosphere);
    }
    return result;
   }).catch(e=>{if(!disposed&&token===generation)failed=e.message||'Destination asset load failed';return null;}).finally(()=>{if(token===generation)pending=null;});
   return pending;
  },
  dispose(){if(disposed)return;disposed=true;releaseCatalogueSky(scene);detail.dispose();clearBody();scene.traverse(o=>{if(o.isMesh){o.geometry?.dispose();o.material?.dispose();}});scene.clear();}
 };
 return view;
}
export function framePlanetExpeditionView(view,m,camera){
 if(!view||!isPlanetExpedition(m)||!camera)return false;
 const s=m.planetExpedition,phase=s.phase,t=expeditionVisualProgress(m),p=smooth((t-.58)/.42),angle=s.lookYaw,lat=s.lookPitch,exposure=phase==='observing'?1:p;
 view.activeScene=view.scene;view.fade=0;
 const sky=(visible)=>updateCatalogueSky(view.scene,camera,{visibility:visible,upperOnly:false,mobile:view.software||view.qualityLOD==='low',orientation:inertialCatalogueOrientation()});
 if(phase==='observing'&&s.detail?.progress>0&&view.detail.ready){
  const d=s.detail.progress;
  // Brief visual fade on source-scale handoff; preserve the actual geographic
  // crop, not a fake continuous spacecraft approach.
  view.fade=Math.max(0,1-Math.abs(d-.5)/.22);
  if(d>=.5){sky(0);view.activeScene=view.detail.scene;view.activeScene.add(camera);return view.detail.frame(camera,m,(d-.5)*2);}
 }
 view.scene.add(camera);
 view.globe?.update?.(Date.now());
 if(phase==='observing'&&frameKnownRegion(view,m,camera)){sky(0);return true;}
 const phaseLight=planetLightPhase(s.bodyId,s.elapsedGameSeconds??0),lightDirection=phaseLight?new T.Vector3(...phaseLight.direction):view.sunPos;view.scene.userData.sunDirection=lightDirection;view.sun.position.copy(lightDirection).multiplyScalar(70);view.scene.userData.sky.direction.copy(lightDirection);if(view.region)view.region.mesh.visible=false;if(view.globe)view.globe.visible=true;if(view.atmosphere)view.atmosphere.visible=true;if(view.stars)view.stars.visible=true;const black=new T.Color(0x010203);view.scene.background=black;Object.assign(view.scene.userData.sky,{zenith:black,horizon:black,ground:black});
 // Illustrative globe viewer, not orbital or geographical navigation. Radius
 // metadata remains SI; display scale/viewpoint are fixed for readability.
 view.holder.visible=view.ready&&exposure>.02;view.holder.scale.setScalar(Math.max(.08,exposure));
 if(isFixedObservation(giantObservationProfile(s.bodyId))&&view.ready){sky(0);return frameSaturnPlate(view,m,camera,exposure);}
 const fit=Math.max(1,1/Math.max(.25,camera.aspect||1));
 const dist=(phase==='observing'?view.displayRadius*3:view.displayRadius*(3+(1-exposure)*1.83))*fit;
 camera.up.set(0,1,0);camera.position.set(dist*Math.sin(angle)*Math.cos(lat),dist*Math.sin(lat)+(giantObservationProfile(s.bodyId)?0:2),dist*Math.cos(angle)*Math.cos(lat));camera.lookAt(0,0,0);
 camera.near=.1;camera.far=240;camera.fov=54;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);sky(isFixedObservation(giantObservationProfile(s.bodyId))?0:1);view.scene.updateMatrixWorld(true);
 return true;
}
export function releasePlanetExpeditionView(view,camera){view?.dispose();if(camera){camera.up.set(0,1,0);camera.near=.08;camera.far=190;camera.fov=69;camera.updateProjectionMatrix();}}
