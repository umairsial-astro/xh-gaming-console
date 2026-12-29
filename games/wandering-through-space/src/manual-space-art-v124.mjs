import {requestBodyPBR} from './station-body-pbr-v275.mjs';
import {requestNosePodFinish} from './station-nose-pod-finish-v260.mjs';
import {requestWingCladding} from './station-wing-cladding-v259.mjs';
import {surveyorTransitMarks} from './astra-local-chart-v153.mjs';
import {requestBowFinish} from './station-bow-finish-v204.mjs';
import {requestStationHullArt} from './station-hull-art-v202.mjs';
import {requestStationCladding} from './station-cladding-v193.mjs';
import {frameFlash,clearFlash} from './astra-flash-v160.mjs';
import {updateCatalogueSky,releaseCatalogueSky} from './catalogue-night-sky-v148.mjs';
import {marsSolarContext} from './mars-solar-context-v147.mjs';
import {mola16SourceRevision} from './mars-mola16-v144.mjs';
import {galeLocalOffset} from './gale-measured-terrain-v118.mjs';
import {radialFromGeo} from './mars-geodesic-flight-v133.mjs';
import {manualWeatherFog} from './mars-manual-weather-v146.mjs';
import {updateHandoffClip} from './mars-handoff-clip-v146.mjs';
import {applyRegionalCoordinates} from './mars-orbit-detail-v123.mjs';
import {HANDOFF_CAMERA,manualMapPoint} from './manual-control-continuity-v128.mjs';
import {solarAt} from './environment-mars-v119.mjs';
import {frameLocalGroundHandoff,releaseLocalGroundHandoff} from './mars-local-handoff-v124.mjs';
import {makeContinuityGlobe,manualPlanetFrame,marsAtmosphericLook} from './mars-geo-continuity-v124.mjs';
import {attachMarsOptical,frameGaleLocal,releaseGaleLocal,refreshGaleLocal} from './mars-globe-optical-v146.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {LOCAL_SPACE} from './local-space-state-v105.mjs';
import {MANUAL} from './manual-space-state-v124.mjs';
import {manualStatus} from './manual-space-state-v127.mjs';
import {loadAstraOriginalCarrier,disposeAstraCarrierDeck} from './astra-original-carrier-v116.mjs';
const S=.001, R=MANUAL.bodyRadiusM*S,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export function releaseManualPreview(view){const v=view?.manualPreview;if(!v)return;clearFlash(v);v.disposed=true;releaseCatalogueSky(view.scene);updateHandoffClip(view,null,0);if(v.skyMesh){v.skyMesh.removeFromParent();v.skyMesh.geometry.dispose();v.skyMesh.material.dispose();}view.scene.fog=null;releaseGaleLocal(v);releaseLocalGroundHandoff(v);const mat=view.world.material;if(mat?.userData?.secondaryTerrainMap){mat.userData.secondaryTerrainMap.dispose();delete mat.userData.secondaryTerrainMap;mat.onBeforeCompile=()=>{};mat.customProgramCacheKey=()=>'';mat.needsUpdate=true;}if(v.shell){v.shell.removeFromParent();disposeAstraCarrierDeck(v.shell);}view.world.position.set(0,0,0);view.world.quaternion.identity();view.world.scale.setScalar(1);const rim=view.scene.children.find(o=>o.name==='Illustrative thin atmospheric rim');if(rim){rim.position.set(0,0,0);rim.scale.setScalar(1);rim.visible=true;}const stars=view.scene.children.find(o=>o.name==='Fictional field stars');if(stars){stars.scale.setScalar(1);stars.visible=true;stars.material.opacity=1;}const sun=view.scene.children.find(o=>o.name==='Illustrative local stellar light');if(sun){sun.position.copy(view.sunPosition).multiplyScalar(420);sun.scale.setScalar(1);}for(const [wrapper,original] of v.wrapperDefaults||[]){wrapper.scale.copy(original.scale);if(original.clone)original.clone.position.copy(original.position);}view.manualPreview=null;}
function remoteVisualFocus(q,geo,wasRemote=false){if(!q.globalFlight||!geo||Math.hypot(...galeLocalOffset(geo.latitudeDeg,geo.longitudeDeg))<(wasRemote?80000:120000))return null;return {latitudeDeg:geo.latitudeDeg,longitudeDeg:geo.longitudeDeg};}
function focusDistance(a,b){return radialFromGeo(a.latitudeDeg,a.longitudeDeg).angleTo(radialFromGeo(b.latitudeDeg,b.longitudeDeg))*3396190;}
function init(view,software,anchor,sourceGround,remoteFocus=null){if(view.manualPreview)return view.manualPreview;const old=view.world.geometry,geo=makeContinuityGlobe(null,{software,radius:100,anchor,remoteFocus});view.world.geometry=geo;old.dispose();const oldMat=view.world.material;view.world.material=new T.MeshStandardMaterial({color:0xa58b72,roughness:1});oldMat.map?.dispose();oldMat.dispose();view.world.name='Mars measured local relief · optical loading';const sourceScene=sourceGround?.parent,sky=sourceScene?.userData?.sky;
 const sourceSky=sky?{zenith:sky.zenith?.clone(),horizon:sky.horizon?.clone(),ground:sky.ground?.clone(),day:sky.day}:null;
 const sourceFog=sourceScene?.fog?{color:sourceScene.fog.color.clone(),density:sourceScene.fog.density||.0055}:null;
 let skyMesh=null;if(sourceScene?.userData?.skyMesh){const m=sourceScene.userData.skyMesh.material.clone();m.depthWrite=false;if(m.fragmentShader?.includes('c=mix(c,authored,0.64);')){m.uniforms.continuitySkyBlend={value:.64};m.fragmentShader='uniform float continuitySkyBlend;\n'+m.fragmentShader.replace('c=mix(c,authored,0.64);','c=mix(c,authored,continuitySkyBlend);');m.needsUpdate=true;}skyMesh=new T.Mesh(new T.SphereGeometry(16000,32,20),m);skyMesh.name='Continuous source Mars sky';skyMesh.frustumCulled=false;skyMesh.renderOrder=-1000;view.scene.add(skyMesh);}
 return view.manualPreview={anchor,remoteFocus,sourceRevision:mola16SourceRevision(),wrapperDefaults:new Map(),sourceSky,sourceFog,skyMesh,shell:null,pending:null,error:null,retryAt:0,disposed:false,originalWrapperScale:view.shipAnchor.children[0]?.scale.x};}
export function frameManualSpace(view,m,camera,settings,software=false,sourceGround=null,sourceAssets=[],sourceHorizon=null){const q=manualStatus(m);if(!view||!q||q.emergency)return false;const rec=init(view,software,m.spaceTravel.anchor,sourceGround,remoteVisualFocus(q,q.mappedLocation?.coordinates));attachMarsOptical(view,rec,{software,quality:settings.quality});const agl=q.groundClearanceM??q.altitudeM;m.manualSpace.cameraMode=settings.camera;const p=q.positionM,heading=q.heading,lookYaw=m.spaceTravel.lookYaw||0,lookPitch=m.spaceTravel.lookPitch||0,up=new T.Vector3(0,1,0),forward=new T.Vector3(Math.sin(heading),0,Math.cos(heading));
 // Each object uses the same SI-to-render scale, camera-relative origin, and model radius. No artificial ship enlargement.
 const geoframe=manualPlanetFrame(m,q),center=geoframe.center;view.scene.userData.marsGeo=geoframe.coordinates;frameGaleLocal(view,rec,agl,geoframe.coordinates);
 const fogSample=manualWeatherFog(m.elapsedSimulationSeconds,[geoframe.absoluteX,geoframe.anchorGround+p[1],geoframe.absoluteZ],agl,settings.camera,geoframe.coordinates),fogDensity=fogSample.densityRender;
 // Source horizon opacity uses the same current simulated atmosphere as the
 // manual scene, not the dormant surface scene's last launch-time fog.
 if(sourceHorizon&&agl<1000&&(!q.globalFlight||geoframe.groundReady))sourceHorizon.updateVisibility(geoframe.absoluteX,geoframe.absoluteZ,fogSample.densityPerM);
 // The same physical source sphere is reoriented into the current local
 // chart tangent, not translated as a flat false backdrop. Camera/game owner,
 // heading and carrier coordinates remain intact.
 view.world.quaternion.copy(geoframe.quaternion);
 view.world.position.copy(center);view.world.scale.setScalar(R/100);
 const focus=remoteVisualFocus(q,geoframe.coordinates,!!rec.remoteFocus),revision=mola16SourceRevision();let rebuild=revision!==rec.sourceRevision;
 if(focus){if(!rec.remoteFocus||focusDistance(focus,rec.remoteFocus)>35000){rec.remoteFocus=focus;rebuild=true;}}
 else {if(rec.remoteFocus){rec.remoteFocus=null;rebuild=true;}const xy=q.globalFlight?galeLocalOffset(geoframe.coordinates.latitudeDeg,geoframe.coordinates.longitudeDeg):[geoframe.absoluteX,geoframe.absoluteZ];if(agl<12000&&Math.hypot(xy[0]-rec.anchor.x,xy[1]-rec.anchor.z)>4000){rec.anchor={x:xy[0],z:xy[1]};rebuild=true;}}
 if(rebuild){rec.sourceRevision=revision;const g=makeContinuityGlobe(null,{software,radius:100,wide:rec.wide,anchor:rec.anchor,remoteFocus:rec.remoteFocus});if(view.world.material.userData.secondaryTerrainMap)applyRegionalCoordinates(g);view.world.geometry.dispose();view.world.geometry=g;refreshGaleLocal(view,rec);}
 if(q.globalFlight&&!geoframe.groundReady){releaseLocalGroundHandoff(rec);updateHandoffClip(view,null,agl);}else frameLocalGroundHandoff(view,rec,sourceGround,center,agl,{x:geoframe.absoluteX,y:geoframe.anchorGround+p[1],z:geoframe.absoluteZ,rotationY:geoframe.rotationY||0},q.globalFlight&&m.pendingGroundFrame?[]:sourceAssets);const rim=view.scene.children.find(o=>o.name==='Illustrative thin atmospheric rim');if(rim){rim.position.copy(center);rim.scale.setScalar(R/100);rim.visible=agl>2500;rim.material.opacity=marsAtmosphericLook(agl).limb;rim.material.color.set(0xcba28c);}
 const atmospheric=marsAtmosphericLook(agl),dark=atmospheric.space,solar=solarAt(m.elapsedSimulationSeconds,marsSolarContext(m)),fade=clamp((agl-170)/4000),seam=fade*fade*(3-2*fade);
 const sky=rec.sourceSky?.zenith?rec.sourceSky.zenith.clone().lerp(atmospheric.sky,seam):atmospheric.sky,horizon=rec.sourceSky?.horizon?rec.sourceSky.horizon.clone().lerp(atmospheric.horizon,seam):atmospheric.horizon,ground=rec.sourceSky?.ground?rec.sourceSky.ground.clone().lerp(atmospheric.ground,seam):atmospheric.ground;
 // Night does not turn into daylight at an arbitrary height. Keep the
 // original dark surface palette and smoothly thin it towards the same
 // vacuum reference as the daytime artwork. This is a display approximation.
 if(solar.day<.06){const night=1-solar.day/.06,black=new T.Color(0x020305),thin=clamp((agl-170)/38000),air=1-thin*thin*(3-2*thin);sky.lerp(black.clone().lerp(new T.Color(0x050608),air),night);horizon.lerp(black.clone().lerp(new T.Color(0x131017),air),night);ground.lerp(black.clone().lerp(new T.Color(0x100d0d),air),night);}view.scene.background=sky;Object.assign(view.scene.userData.sky,{zenith:sky,horizon,ground,day:solar.day,direction:solar.direction});view.scene.userData.sunDirection=solar.direction;view.sunPosition.copy(solar.direction);view.sun.position.copy(solar.direction).multiplyScalar(300);view.sun.intensity=2.5*solar.day;
 if(rec.skyMesh){const u=rec.skyMesh.material.uniforms;u.zenith?.value.copy(sky);u.horizon?.value.copy(horizon);u.ground?.value.copy(ground);u.sunDir?.value.copy(solar.direction);if(u.day)u.day.value=solar.day*(1-seam*.9);if(u.astraDayBlend)u.astraDayBlend.value=solar.day;if(u.astraTwilightExposure)u.astraTwilightExposure.value=clamp((solar.direction.y+.23)/.21);if(u.astraPressureVisual)u.astraPressureVisual.value=atmospheric.haze;if(u.astraTwilightHalo){const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};u.astraTwilightHalo.value=(1-ease(.07,.24,Math.abs(solar.direction.y)))*ease(-.16,-.02,solar.direction.y);}if(u.continuitySkyBlend)u.continuitySkyBlend.value=.64*(1-seam);}
 view.scene.userData.manualFog={densityPerM:fogSample.densityPerM,visibilityM:fogSample.visibilityM,weather:fogSample.weather.weather,clearanceM:agl};
 if(fogDensity>1e-7){if(!view.scene.fog)view.scene.fog=new T.FogExp2(horizon,fogDensity);view.scene.fog.color.copy((rec.sourceFog?.color||horizon).clone().lerp(horizon,seam));view.scene.fog.density=fogDensity;}else view.scene.fog=null;
 const stars=view.scene.children.find(o=>o.name==='Fictional field stars');if(stars)stars.visible=false;const night=Math.max(0,1-solar.day/.06),dust=fogSample.weather.dust||0,starVisibility=Math.max(dark,night*Math.max(0,1-dust/.55));
 const sun=view.scene.children.find(o=>o.name==='Illustrative local stellar light');if(sun){sun.position.copy(view.sunPosition).multiplyScalar(11000);sun.scale.setScalar(15);}
 view.shipAnchor.position.set(0,0,0);view.shipAnchor.rotation.set(-q.pitch,heading,q.bank,'YXZ');view.shipAnchor.scale.setScalar(S);const wrapper=view.shipAnchor.children[0];if(wrapper){const clone=wrapper.children[0];if(!rec.wrapperDefaults.has(wrapper))rec.wrapperDefaults.set(wrapper,{scale:wrapper.scale.clone(),clone,position:clone?.position.clone()});wrapper.scale.setScalar(1);clone?.position.set(0,0,0);}view.shipAnchor.visible=settings.camera!=='first-person';if(view.travelArt)view.travelArt.group.visible=view.travelArt.power>.015&&settings.camera!=='first-person';
 const shellDist=Math.hypot(...q.carrierRelativeM),now=performance.now();
 // Load authentic carrier shell and garage once near the orbital layer; keep
 // their scene scale and location exactly as charted. No marker substitutes for failed geometry.
 if(!q.globalFlight&&(q.aboveBoundary||shellDist<25000)&&!rec.shell&&!rec.pending&&now>=rec.retryAt){rec.error=null;rec.pending=loadAstraOriginalCarrier({software:software||settings.quality==='low',sections:['shell','garage']}).then(shell=>{if(rec.disposed){disposeAstraCarrierDeck(shell);return;}rec.shell=shell;view.scene.add(shell);const current=manualStatus(m);if(!current){shell.visible=false;return;}shell.position.set(...current.carrierRelativeM.map(x=>x*S));shell.rotation.y=m.astraFlight?.yaw||0;shell.scale.setScalar(S);shell.visible=!current.globalFlight;}).catch(e=>{rec.error=String(e?.message||e);rec.retryAt=performance.now()+5000;}).finally(()=>{rec.pending=null;});}
 if(rec.shell){if(!q.globalFlight&&shellDist<250){requestBowFinish(rec.shell);requestStationHullArt(rec.shell);}if(!q.globalFlight&&shellDist<250)requestStationCladding(rec.shell);if(!q.globalFlight&&shellDist<250)requestBodyPBR(rec.shell);if(!q.globalFlight&&shellDist<250)requestNosePodFinish(rec.shell);if(!q.globalFlight&&shellDist<250)requestWingCladding(rec.shell);rec.shell.position.set(...q.carrierRelativeM.map(x=>x*S));rec.shell.rotation.y=m.astraFlight?.yaw||0;rec.shell.scale.setScalar(S);rec.shell.visible=!q.globalFlight;}
 frameFlash(rec,view.scene,m.manualSpace);
 view.scene.userData.astraHullState=rec.shell?'loaded':rec.pending?'loading':rec.error?'retrying':'awaiting orbital layer';

 const dir=new T.Vector3(Math.sin(heading+lookYaw)*Math.cos(lookPitch+q.pitch),Math.sin(lookPitch+q.pitch),Math.cos(heading+lookYaw)*Math.cos(lookPitch+q.pitch));const exterior=settings.camera!=='first-person';camera.up.copy(up);camera.near=.00005;camera.far=18000;camera.fov=exterior?q.cameraFov:72;
 if(exterior){const az=q.cameraYaw,el=q.cameraElevation,orbit=new T.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));const target=new T.Vector3(0,HANDOFF_CAMERA.targetM*S,0);camera.position.copy(orbit).multiplyScalar(q.cameraDistanceM*S).add(target);camera.lookAt(target);}
 else{camera.position.copy(forward).multiplyScalar(.004).add(new T.Vector3(0,.0015,0));camera.lookAt(camera.position.clone().add(dir));}
 camera.updateProjectionMatrix();camera.updateMatrixWorld(true);updateCatalogueSky(view.scene,camera,{body:'mars',seconds:m.elapsedSimulationSeconds,context:marsSolarContext(m),visibility:starVisibility,upperOnly:agl<20000,mobile:software||settings.quality==='low',sceneRadius:15000});view.scene.updateMatrixWorld(true);return true;
}
export function drawManualMap(canvas,m,large=false){const q=manualStatus(m),ctx=canvas?.getContext('2d');if(!q||!ctx)return;const W=canvas.width,H=canvas.height,s=Math.min(W,H),scale=s/(Math.max(300,Math.hypot(q.relativeM[0],q.relativeM[2])*2.4,q.returnDistanceM*2.25));const x=W/2,y=H/2;ctx.clearRect(0,0,W,H);ctx.fillStyle='#071014';ctx.fillRect(0,0,W,H);ctx.strokeStyle='#46585d';ctx.lineWidth=1;
 for(const frac of [.15,.3,.45]){ctx.beginPath();ctx.arc(x,y,s*frac,0,Math.PI*2);ctx.stroke();}ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();
 const point=(dx,dz)=>manualMapPoint(dx,dz,x,y,scale);
 ctx.strokeStyle='#b7e8e3';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.sin(q.heading)*s*.1,y+Math.cos(q.heading)*s*.1);ctx.stroke();surveyorTransitMarks(ctx,[point(-q.positionM[0],-q.positionM[2]),point(q.carrierRelativeM[0],q.carrierRelativeM[2]),point(q.relativeM[0],q.relativeM[2]),point(0,0)],large);
}
