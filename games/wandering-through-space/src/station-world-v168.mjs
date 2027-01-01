import {tritonVoyagerAsset} from './triton-voyager-render-v265.mjs';
import {updateBodyLocator,hideBodyLocator,clearBodyLocator} from './body-reference-marker-v221.mjs';
import {updateGaleMarker,hideGaleMarker,clearGaleMarker} from './gale-survey-globe-reference-v218.mjs';
import {plutoMvicAsset} from './pluto-mvic-render-v203.mjs';
import {ensureMarsGameDatum} from './mars-game-datum-v199.mjs';
import {updateCeresReference,clearCeresReference} from './ceres-contact-v199.mjs';
import {marsMdimAsset} from './mars-mdim-render-v198.mjs';
import {createGameNavigation,gameBodyCenter,gameCelestialSource,gameHasDatedMarsMoons,gameHasDatedGalileanMoons,gameHasDatedOuterMoons,gameHasDatedUranianMoons} from './game-celestial-reference-v177.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {BODIES} from './cosmos-data-v160.mjs';
import {validFlight,startFlight,heading,release} from './navigation-flight-v160.mjs';
import {recordMotion} from './flight-plan-v166.mjs';
import {astraApproach,astraManualTravelFactor,astraDriveGear,clearAstraManualTravel} from './astra-pilot-state-v127.mjs';
import {firstEncounter} from './flight-clearance-v163.mjs';
import {scaleAstraLightDrive,acceptAstraLightDrive,clearAstraLightDrive,astraLightDriveStatus,ASTRA_LIGHT_BOOST_KMS} from './astra-light-drive-v327.mjs';
import {createSpaceView,SPACE_BODY_IDS} from './space-view-v168.mjs';
import {PLANET_ASSET_IDS,loadPlanetModule} from './planetary-assets-v168.mjs';
const byId=id=>BODIES.find(b=>b.id===id),axis=new T.Vector3(1,0,0);
export function stationFlight(m){if(!validFlight(m.astraNavigation,byId))m.astraNavigation=createGameNavigation(m,byId('mars'),startFlight);return m.astraNavigation;}
const attitude=f=>new T.Quaternion().setFromUnitVectors(axis,new T.Vector3(...heading(f)).normalize());
// Manual game movement uses local azimuth only; decorative banking and
// nose inclination on the native mesh/camera do not rotate translation.
const localRotation=m=>new T.Quaternion().setFromEuler(new T.Euler(0,m.astraFlight?.yaw||0,0,'YXZ'));
const wrapAngle=x=>Math.atan2(Math.sin(x),Math.cos(x));
function applyManualAngles(f,q,before){
 const turn=wrapAngle(q.yaw-before.yaw),tilt=q.pitch-before.pitch;
 if(Math.abs(turn)>1e-12)f.yaw=wrapAngle(f.yaw-turn);
 if(Math.abs(tilt)>1e-12)f.pitch=T.MathUtils.clamp(f.pitch+tilt,-Math.PI/2,Math.PI/2);
}
export function stationStepSnapshot(w){
 if(!w.activeAstra?.()||w.overlay)return null;const f=stationFlight(w.m);if(f.route)return null;
 return {position:w.m.astraFlight.positionM.slice(),basis:attitude(f).multiply(localRotation(w.m).invert()),locked:!!f.lock,yaw:w.m.astraFlight.yaw,pitch:w.m.astraFlight.pitch};
}
// Restore the accepted game-local displacement and attached docked craft
// together. The original Surveyor surface-return anchor never changes.
function acceptLocalStop(m,before,acceptedKm,factor=1,gear=1,light=false){
 const q=m.astraFlight,local=new T.Vector3(...acceptedKm).applyQuaternion(before.basis.clone().invert()).multiplyScalar(1000);
 local.x/=factor*gear;local.y/=gear;local.z/=factor*gear;
 // A contact correction cannot create an uncommanded local axis displacement
 // in the original docked ship frame when the fictional boost is active.
 if(light)for(let i=0;i<3;i++)if(Math.abs(q.positionM[i]-before.position[i])<1e-9)local.setComponent(i,0);
 q.positionM=before.position.map((n,i)=>n+local.getComponent(i));q.velocityGameMps=[0,0,0];q.cruiseHold=false;
 if(m.manualSpace){m.manualSpace.positionM=astraApproach(m);m.manualSpace.velocityGameMps=[0,0,0];m.spaceTravel.altitudeM=m.manualSpace.positionM[1];}
}
export function finishStationStep(w,before,dt,input,{lightDrive=false}={}){
 if(!before||!(dt>0)){if(lightDrive&&(w.overlay||w.m?.astraNavigation?.route||!w.activeAstra?.()))clearAstraLightDrive(w.m);return;}const m=w.m,f=stationFlight(m),q=m.astraFlight;
 const factor=astraManualTravelFactor(m),gear=astraDriveGear(m),delta=new T.Vector3(...q.positionM).sub(new T.Vector3(...before.position)).multiplyScalar(.001);
 delta.x*=factor;delta.z*=factor;delta.multiplyScalar(gear);delta.applyQuaternion(before.basis);
 const requested=lightDrive&&input.sprint===true&&q.boost===true,now=Date.now(),get=id=>gameBodyCenter(f,id,now);
 // Fictional game clearance assist: look ahead along this actual proposed
 // game direction before engaging extreme boost. Near a body, retain very
 // fast but bounded approach instead of crashing the ship immediately.
 // The final accepted swept intersection remains authoritative.
 let limit=ASTRA_LIGHT_BOOST_KMS;
 if(lightDrive&&(requested||astraLightDriveStatus(m))&&delta.lengthSq()>1e-20){const look=delta.clone().normalize().multiplyScalar(ASTRA_LIGHT_BOOST_KMS*2),probeEnd=f.position.map((n,i)=>n+look.getComponent(i)),contactAhead=firstEncounter(f.position,probeEnd,BODIES,get);if(contactAhead)limit=Math.max(1,Math.min(limit,contactAhead.t*look.length()/1.5));}
 const boostFactor=scaleAstraLightDrive(m,delta,dt,{enabled:lightDrive,requested,translation:!!(input.forward||input.jump||input.down||q.cruiseHold),limit});
 const manual=!!(input.forward||input.right||input.jump||input.down||input.sprint||q.cruiseHold);
 // Hold the existing fictional contact boundary until actual game displacement
 // is outward or tangent. Steering continues even while translation is blocked.
 const contact=Array.isArray(f.offset)&&f.clearanceBody&&(
  f.phase==='Clearance hold'&&f.clearanceBody===f.lock||
  f.phase==='Manual'&&!f.lock&&q.cruiseHold);
 if(contact&&(delta.lengthSq()<1e-16||delta.dot(new T.Vector3(...f.offset).normalize())< -1e-9)){
  acceptLocalStop(m,before,[0,0,0]);clearAstraLightDrive(m);clearAstraManualTravel(m);f.velocity=[0,0,0];f.lock=f.clearanceBody;f.phase='Clearance hold';
  if(manual)recordMotion(f,f.position,f.position,dt,'manual');
  applyManualAngles(f,q,before);return;
 }
 // Confirmed arrival is a positional lock, not an attitude lock. A/D-only
 // rotation at exactly zero game displacement must not revoke the already
 // authorized survey or append a fictitious manual leg. Explicit translation,
 // cruise, existing route cancellation and clearance handling stay unchanged.
 const attitudeOnly=before.locked&&f.lock===f.target&&f.phase==='Station keeping'&&!f.route&&Number.isFinite(input.right)&&input.right!==0&&!input.forward&&!input.jump&&!input.down&&!input.sprint&&!q.cruiseHold&&delta.lengthSq()===0;
 if(f.lock&&(!manual||attitudeOnly)){clearAstraLightDrive(m);q.positionM=before.position.slice();q.velocityGameMps=[0,0,0];applyManualAngles(f,q,before);return;}
 if(delta.lengthSq()<1e-16&&!manual){applyManualAngles(f,q,before);return;}if(f.lock||f.route)release(f);
 const start=f.position.slice(),next=f.position.map((n,i)=>n+delta.getComponent(i)),hit=firstEncounter(start,next,BODIES,get);
 if(hit){const center=get(hit.body.id);f.target=f.lock=f.clearanceBody=hit.body.id;f.offset=hit.normal.map(n=>n*(hit.body.radiusKm+1.25));f.position=center.map((n,i)=>n+f.offset[i]);f.velocity=[0,0,0];f.phase='Clearance hold';const accepted=f.position.map((n,i)=>n-start[i]);
  // Legacy source overlap recovery can exceed the requested local step.
  // Never propagate that existing world-space correction into dock geometry.
  acceptLocalStop(m,before,Math.hypot(...accepted)<=delta.length()+1e-6?accepted:[0,0,0],factor,gear*boostFactor,boostFactor!==1);clearAstraLightDrive(m);clearAstraManualTravel(m);}
 else{if(contact)delete f.clearanceBody;f.position=next;f.velocity=delta.toArray().map(n=>n/dt);f.phase='Manual station flight';acceptAstraLightDrive(m,Math.hypot(...f.velocity));}
 recordMotion(f,start,f.position,dt,'manual');
 applyManualAngles(f,q,before);
}
function clearBackdrops(w,scene,controller){
 const v=w._carrierView,space=w._astraPilotVisual?.space,keep=new Set([controller.group,w.camera,w.player,v?.deck,v?.cabin,v?.shadow,w._astraPilotVisual?.root,scene.userData.catalogueSky?.asset?.mesh]);
 controller.hiddenObjects??=new Map();
 for(const child of scene.children){if(child.isLight||child.isCamera||keep.has(child)||/catalogue/i.test(child.name))continue;if(child===v?.bg?.world||child===space?.world||child===space?.shipAnchor||/stars|stellar|atmospher|Mars|globe|surface|relief|horizon|optical|planet|ground/i.test(child.name)){if(!controller.hiddenObjects.has(child))controller.hiddenObjects.set(child,child.visible);child.visible=false;}}
 scene.background=new T.Color(0);scene.fog=null;
 if(scene.userData.sky){const black=new T.Color(0);Object.assign(scene.userData.sky,{zenith:black,horizon:black,ground:black,day:1});}
}
function suspendOtherSkyViews(w,active,now){for(const [,other]of w._stationSkyViews||[])if(other!==active&&now-(other.lastActiveAt||0)>8000&&!other.streamSuspended){other.releaseStreamTextures();other.streamSuspended=true;}}
export function frameStationWorld(w){
 if(!w.m?.carrierVisit&&w._stationSkyViews?.size){releaseStationWorld(w);return;}
 if(w.disposed||!w.m?.carrierVisit||!w._carrierView?.deck){hideBodyLocator(w);hideGaleMarker(w);return;}
 if(w.crewDeck?.active||w.planetSurface?.active||w.m.planetExpedition){hideBodyLocator(w);hideGaleMarker(w);suspendOtherSkyViews(w,null,Date.now());return;}
 const scene=w.activeScene();if(!scene||!w.camera){hideBodyLocator(w);hideGaleMarker(w);return;}const f=stationFlight(w.m);w._stationSkyViews??=new Map();let controller=w._stationSkyViews.get(scene);
 // The prior software scene selected the real mobile HYG catalogue on its
 // legacy first frame. Preserve that actual tier without constructing it.
 if(!controller){controller=createSpaceView({scene,camera:w.camera,mobile:w.software||w.settings.quality==='low',software:w.software,loadDefaults:false,streamingAssets:true,bodyIds:[...SPACE_BODY_IDS,'ross128',...(gameHasDatedMarsMoons(f)?['phobos','deimos']:[]),...(gameHasDatedGalileanMoons(f)?['io','europa','ganymede','callisto']:[]),...(gameHasDatedOuterMoons(f)?['titan','enceladus','triton']:[]),...(gameHasDatedUranianMoons(f)?['ariel','umbriel','titania','oberon','miranda']:[])],lookup:(id,ms)=>gameBodyCenter(w.m.astraNavigation,id,ms)});w._stationSkyViews.set(scene,controller);
  if(gameHasDatedOuterMoons(f))controller.setPlanetAssets({triton:tritonVoyagerAsset(w.software,w.settings.quality)});
  controller.setPlanetAssets({sol:{map:new URL('../assets/astronomy/sun-v164.webp',import.meta.url).href}});
  for(const id of PLANET_ASSET_IDS)loadPlanetModule(id).then(({profile:p})=>{if(controller.disposed)return;return controller.setPlanetAssets({[id]:{map:p.globeTextureUrl,cloudMap:id==='venus'?undefined:p.cloudTextureUrl,ringMap:p.ringTextureUrl,profile:p,cloudOpacity:.65,cloudWindMps:id==='earth'?12:id==='mars'?20:0,source:p.provenance||p.sources,...(id==='mars'?marsMdimAsset(w.settings.quality):{}),...(id==='pluto'?plutoMvicAsset(w.software,w.settings.quality):{})}});}).catch(e=>{scene.userData.planetAssetError=String(e.message);});
 }
 clearBackdrops(w,scene,controller);const rotation=attitude(f).invert();if(w.activeAstra?.()&&w._astraPilotVisual?.root)rotation.premultiply(w._astraPilotVisual.root.quaternion);
 const epoch=Date.now();controller.lastActiveAt=epoch;suspendOtherSkyViews(w,controller,epoch);controller.streamSuspended=false;controller.update({observerKm:f.position,unixMs:epoch,marsMapEpochMs:ensureMarsGameDatum(w.m,epoch),phobosEpochMs:gameHasDatedMarsMoons(f)?f.celestialReference?.epochMs:null,ioEpochMs:gameHasDatedGalileanMoons(f)?f.celestialReference?.epochMs:null,tritonEpochMs:gameHasDatedOuterMoons(f)?f.celestialReference?.epochMs:null,orientation:rotation,starVisibility:.82,selectedBodyId:w._stationOptics?.id||w._stationViewTarget||f.target,opticalBodyId:w._stationOptics?.id||null,assetViewport:w.software&&w.stage?.canvas?{width:w.stage.canvas.width,height:w.stage.canvas.height}:null});updateCeresReference(w,rotation);updateGaleMarker(w,rotation,controller,scene.userData.spaceMarsMapEpochMs);if(w._ceresReference)hideGaleMarker(w);updateBodyLocator(w,rotation,controller,epoch);
 // Match ship illumination to the same Sun direction; leave cabin point lights intact.
 controller.sunDirection??=new T.Vector3();const sun=gameBodyCenter(f,'sol',epoch);controller.sunDirection.set(sun[0]-f.position[0],sun[1]-f.position[1],sun[2]-f.position[2]).normalize().applyQuaternion(rotation);
 for(const view of [w._carrierView?.bg,w._astraPilotVisual?.space])if(view?.scene===scene&&view.sun){controller.lightDefaults??=new Map();if(!controller.lightDefaults.has(view))controller.lightDefaults.set(view,{position:view.sun.position.clone(),intensity:view.sun.intensity,sunPosition:view.sunPosition?.clone()});view.sun.position.copy(controller.sunDirection).multiplyScalar(300);view.sun.intensity=2.5;view.sunPosition?.copy(controller.sunDirection);}
 scene.userData.celestialReference=gameCelestialSource(f);scene.userData.sunDirection=controller.sunDirection;if(scene.userData.sky)scene.userData.sky.direction=controller.sunDirection;
 // One heliocentric pose drives console and world; interiors use a floating origin.
 w.m.astraWorldPose={frame:'heliocentric-ecliptic-km',positionKm:f.position.slice(),velocityKmS:f.velocity.slice(),target:f.target,phase:f.phase,coveredKm:f.coveredKm||0,epochMs:epoch,autopilot:!!f.route,...(f.celestialReference?{celestialReference:gameCelestialSource(f)}:{})};
 const host=w.stage?.host;if(host){host.dataset.stationCelestialSource=gameCelestialSource(f,f.target).label;host.dataset.stationSurfaceSource=controller.visualSource(f.target)?.label||'';host.dataset.stationWorldPosition=f.position.join(',');host.dataset.stationTarget=f.target;host.dataset.stationPhysicalView='true';host.dataset.stationVelocityKmS=String(Math.hypot(...f.velocity));host.dataset.stationCoursePhase=f.phase;host.dataset.stationDistanceKm=String(f.coveredKm||0);host.dataset.stationAutopilot=String(!!f.route);host.dataset.stationAsset=w._carrierView.deck.userData.stationV168?'v168':'loading';if(epoch-(controller.streamReportAt||0)>=250||w._reportedStationSky!==controller){controller.streamReportAt=epoch;w._reportedStationSky=controller;const residency=controller.streamInventory();host.dataset.stationPlanetTextures=residency.resident.join(',');host.dataset.stationPlanetPending=String(residency.pending);host.dataset.stationPlanetDecodedBytes=String(residency.ownedDecodedBytes);host.dataset.stationPlanetRequests=String(residency.requests);}}
}
export function releaseStationWorld(w){clearBodyLocator(w);clearGaleMarker(w);clearCeresReference(w);delete w._stationViewTarget;delete w._reportedStationSky;for(const [scene,v] of w._stationSkyViews?.entries()||[]){delete scene.userData.celestialReference;for(const [o,visible]of v.hiddenObjects||[])o.visible=visible;for(const [view,p]of v.lightDefaults||[]){view.sun.position.copy(p.position);view.sun.intensity=p.intensity;if(p.sunPosition)view.sunPosition?.copy(p.sunPosition);}v.dispose();}w._stationSkyViews?.clear();if(w.stage?.host?.dataset){delete w.stage.host.dataset.stationCelestialSource;delete w.stage.host.dataset.stationSurfaceSource;for(const k of ['stationPlanetTextures','stationPlanetPending','stationPlanetDecodedBytes','stationPlanetRequests'])delete w.stage.host.dataset[k];}}
