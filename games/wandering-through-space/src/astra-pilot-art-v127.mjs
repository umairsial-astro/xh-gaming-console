import {requestCockpitSurroundWhenVisible} from './astra-cockpit-surround-pbr-v288.mjs';
import {requestBodyPBR} from './station-body-pbr-v275.mjs';
import {requestNosePodFinish} from './station-nose-pod-finish-v260.mjs';
import {requestWingCladding} from './station-wing-cladding-v259.mjs';
import {astraGroundChapter,groundLanded} from './astra-ground-chapter-v226.mjs';
import {frameGaleSafeOrbit} from './astra-gale-safe-orbit-v231.mjs';
import {updateAstraNativeFixtures,applyAstraFixtureLight,makeAstraPilotFill,makeAstraForwardPracticalClone} from './astra-station-lighting-v225.mjs';
import {makeAstraFrontViewport,releaseAstraFrontViewport} from './astra-front-viewport-v224.mjs';
import {bridgePilotMount} from './astra-bridge-forward-v222.mjs';
import {requestCockpitPanelWhenVisible} from './astra-cockpit-panel-material-v208.mjs';
import {requestBowFinish} from './station-bow-finish-v204.mjs';
import {requestStationHullArt} from './station-hull-art-v202.mjs';
import {requestStationCladding} from './station-cladding-v193.mjs';
import {trackStationExterior,beginStationManualChase,stationExteriorOrbitAngles,frameStationOpticalView,ASTRA_INSPECTION_VIEWS} from './astra-target-view-v190.mjs';
import {setAstraOuterDoors} from './astra-outer-door-art-v158.mjs';
import {displayAim,frameDisplayAim} from './astra-display-inspect-v155.mjs';
import {installAstraSternVisual,frameAstraSternVisual,resetAstraSternVisual,releaseAstraSternVisual,frameAstraExteriorCamera} from './astra-stern-visual-v154.mjs';
import {poseAstraBridgeControls,resetAstraBridgeControls,releaseAstraBridgeControls} from './astra-bridge-controls-v153.mjs';
import {poseAstraBridgeActor,bridgePilotEye,clearAstraBridgeActor} from './astra-bridge-pilot-pose-v149.mjs';
import {applyAstronautFPP} from './astronaut-fpp-v117.mjs';
import {recenterCatalogueSky} from './catalogue-night-sky-v148.mjs';
import {syncAstraBridgeConsole,BRIDGE_CONSOLE_NAME,BRIDGE_SIGN_NAME} from './astra-bridge-console-v143.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {makeStationOrbitScene,releaseStationOrbitScene} from './station-orbit-scene-v191.mjs';
import {astraPosition,astraStatus} from './astra-pilot-state-v127.mjs';
const S=.001,up=new T.Vector3(0,1,0);
function cloneShared(o){const n=o.isMesh?new T.Mesh(o.geometry,o.material):new T.Group();n.position.copy(o.position);n.quaternion.copy(o.quaternion);n.scale.copy(o.scale);n.name=o.name;n.visible=o.visible;for(const c of o.children)if(!/shadow/i.test(c.name))n.add(cloneShared(c));return n;}
// Actual carrier mesh sections cloned from the already loaded, credited source. Existing game scene retained.
export function createAstraPilotVisual(world){const v=world._carrierView;if(!v?.deck)return null;const space=makeStationOrbitScene();const root=new T.Group();root.name='Astra actual manually piloted source';root.scale.setScalar(S);const groups=[];for(const [id,source]of v.deck.userData.astra.loaded){if(id==='control'||id==='shell'||id==='garage'||id==='dock'||id==='Garage_Hatch'||id==='Hatch_3'){const o=cloneShared(source);root.add(o);groups.push({id,o});}}
 const front=makeAstraFrontViewport(groups.find(g=>g.id==='control')?.o);if(front){root.add(front);groups.push({id:'front-viewport',o:front});const practical=makeAstraForwardPracticalClone(groups.find(g=>g.id==='control')?.o);if(practical){root.add(practical);groups.push({id:'front-practicals',o:practical});}}
 if(v.survey){const o=cloneShared(v.survey);root.add(o);groups.push({id:'docked-surveyor',o});}if(v.hover){const o=cloneShared(v.hover);root.add(o);groups.push({id:'docked-hovercar',o});}space.scene.add(root);const stern=installAstraSternVisual(groups.find(g=>g.id==='shell')?.o,{software:world.software});const practicalFill=world.software?null:makeAstraPilotFill();if(practicalFill)root.add(practicalFill);return{space,root,groups,stern,practicalFill,actor:null,actorParent:null,camera:world.camera};}
// Keep inactive source clones ready but detached. Three updates every
// descendant's world matrix even if its ancestor is invisible. Reattach the
// exact same nodes, in source order, before drawing a different view.
// A fresh FPP pilot never draws the garage or parked hovercar. The real
// source may finish later; retain its exact shared geometry/material before
// the first exterior frame, without creating a second load or ghost craft.
export function syncPilotHoverSource(rec,view){
 if(!view?.hover||rec.groups.some(g=>g.id==='docked-hovercar'))return false;
 const o=cloneShared(view.hover);rec.groups.push({id:'docked-hovercar',o});
 rec.sectionMode=null;return true;
}
export function showPilotSections(rec,exterior){
 const mode=exterior?'exterior':'cockpit';if(rec.sectionMode===mode)return;
 for(const {id,o}of rec.groups){
  o.visible=exterior?id!=='control'&&id!=='Hatch_3':id==='control'||id==='Hatch_3';
  if(!o.visible)o.removeFromParent();
 }
 for(const {o}of rec.groups)if(o.visible&&o.parent!==rec.root)rec.root.add(o);
 rec.sectionMode=mode;
}
// Extra visual-only turn feedback, on a parent of the existing source art.
// Keep root's established game basis, source sky, owner and accepted motion
// untouched. The existing accepted game bank is already smoothed by the
// game loop, so the presentation cannot bank again while paused or stalled.
export function applyAstraPresentationBank(rec,world,exterior,ground){
 const q=world.m.astraFlight,root=rec.root;
 const amount=!ground&&exterior&&!world.settings.reducedMotion&&globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches!==true?T.MathUtils.clamp((q.bank||0)*1.5,-.32,.32):0;
 if(!rec.turnPresentation&&Math.abs(amount)>1e-8){
  const pivot=new T.Group();pivot.name='Astra exterior turn presentation';rec.space.scene.add(pivot);pivot.add(root);rec.turnPresentation=pivot;
 }
 if(rec.turnPresentation){
  if(Math.abs(amount)>1e-8){const axis=new T.Vector3(1,0,0).applyQuaternion(root.quaternion).normalize();rec.turnPresentation.quaternion.setFromAxisAngle(axis,amount);}
  else rec.turnPresentation.quaternion.identity();
  rec.turnPresentation.updateMatrixWorld(true);
 }
 return amount;
}
// Presentation eligibility only, with no state/control changes. The render
// stage separately requires sustained measured headroom and a stationary camera.
export function stationaryAstraExterior(world,exterior,ground,input){
 const q=world.m?.astraFlight,nav=world.m?.astraNavigation;
 const stopped=(v,max)=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)&&Math.hypot(...v)<=max;
 return !!(world.software&&exterior&&!ground&&world._carrierView?.deck&&q?.active&&!nav?.route&&
  stopped(q.velocityGameMps,.02)&&stopped(nav?.velocity,1e-8)&&Math.abs(q.yawRate)<=.002&&Math.abs(q.bank)<=.003&&!q.cruiseHold&&!q.boost&&
  !input?.forward&&!input?.right&&!input?.jump&&!input?.down&&!input?.sprint);
}
// The capped Saturn lens can resolve its historical radial source at only
// tens of backing pixels. Gate the exact existing quarter-pixel resolver
// on the actual stationary camera and resident globe/ring source, never a
// new magnification or blanket celestial rendering change.
export function stationarySaturnOpticalAA(world,scene,camera,framed,lighting){
 const optics=world._stationOptics,H=world.stage?.canvas?.height;
 if(!framed||optics?.id!=='saturn'||optics.zoom!==512||scene.userData.stationaryAstraExterior!==true||
  !['normal','caution'].includes(lighting?.mode)||world.settings?.reducedMotion||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true||
  !Number.isFinite(H)||H<=0||!(camera.fov>0)||!(optics.angleDeg>0))return false;
 const source=world._stationSkyViews?.get(scene)?.sourceReadiness?.('saturn');
 // Registered outer F-ring/equatorial radius ratio, for the sampling budget
 // only. The native source geometry, UVs, physical scale and camera stay exact.
 const span=H*Math.tan(optics.angleDeg*Math.PI/360)/Math.tan(camera.fov*Math.PI/360)*(140612/60268);
 return source?.state==='ready'&&span>=12&&span<=160;
}
// Only an authored, stopped landed source camera can request ground
// history. The stage separately checks actual day, shadow/source changes,
// camera/viewport, sample age and measured rendering headroom.
export function stationaryGaleHullAA(world,ground,exterior,input,lighting){
 const q=world.m?.astraFlight;
 return !!(world.software&&exterior&&ground&&groundLanded(world.m)&&world._astraGround?.field?.measuredSourceValidated&&world._carrierView?.deck&&world.activeAstra?.()&&!world.overlay&&!world.disposed&&!world.crewDeck?.active&&!world.planetSurface?.active&&q?.active&&!ground.outside&&!ground.crewXZ&&!ground.hatchOpen&&ground.ramp===0&&!(Math.abs(world._astraGroundSpeed||0)>.001)&&['normal','caution'].includes(lighting?.mode)&&!world.settings?.reducedMotion&&globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches!==true&&
  !input?.forward&&!input?.right&&!input?.strafe&&!input?.jump&&!input?.down&&!input?.sprint&&
  ASTRA_INSPECTION_VIEWS.some(v=>v.id!=='underside'&&Math.abs(Math.atan2(Math.sin(q.cameraYaw-v.yaw),Math.cos(q.cameraYaw-v.yaw)))<1e-6&&Math.abs(q.cameraElevation-v.elevation)<1e-6));
}
export function frameAstraPilotVisual(rec,world,t=0,input=world.input?.()||{}){const m=world.m,q=m.astraFlight,p=astraPosition(m),space=rec.space,cam=world.camera,exterior=world.settings.camera==='third-person';
 // The actual game observer and station attitude are applied by
 // frameStationWorld after this source camera. Never allocate the separate
 // Surveyor's Mars terrain, procedural backdrop or redundant carrier preview.
 space.scene.add(cam);
 // Exterior hides the full native control section; neither its screens
 // nor the original deck is in this scene. Defer CanvasTexture updates and
 // console clone refresh until the first actual cockpit frame. Flight state
 // remains authoritative and is never paused or modified.
 const source=world._carrierView?.deck;const lighting=updateAstraNativeFixtures(source,m,{reducedMotion:!!world.settings.reducedMotion||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true});if(rec.practicalFill){rec.practicalFill.visible=!exterior;applyAstraFixtureLight(rec.practicalFill,lighting,28e-6);}world.stage.host.dataset.astraLighting=lighting.mode;if(source&&exterior){requestBowFinish(source);requestStationHullArt(source);}if(source&&exterior)requestBodyPBR(source);if(source&&exterior)requestNosePodFinish(source);if(source&&exterior)requestWingCladding(source);if(source&&exterior)requestStationCladding(source);if(source&&!exterior){requestCockpitSurroundWhenVisible(world,source,{near:true});requestCockpitPanelWhenVisible(world,source,{near:true});syncAstraBridgeConsole(source,m,{near:true,isDisposed:()=>world.disposed||world._carrierView?.disposed});const sourceControl=source.userData.astra.loaded.get('control'),cloneControl=rec.groups.find(g=>g.id==='control')?.o;if(cloneControl&&sourceControl){for(const name of [BRIDGE_CONSOLE_NAME,BRIDGE_SIGN_NAME]){const original=sourceControl.getObjectByName(name),copy=cloneControl.getObjectByName(name);if(original&&!copy)cloneControl.add(cloneShared(original));if(!original&&copy)copy.removeFromParent();}}}if(source)world.stage.host.dataset.astraBridgeSource=source.userData.bridgeSourceState||'not loaded';
 const root=rec.root,ground=astraGroundChapter(m);space.scene.userData.cabinExposureActive=!exterior;space.scene.userData.stationaryAstraExterior=stationaryAstraExterior(world,exterior,ground,input);root.visible=true;if(ground)root.rotation.set(0,ground.heading||0,0,'YXZ');else root.rotation.set(q.bank,q.yaw,q.pitch,'YXZ');root.position.set(0,0,0);if(exterior)syncPilotHoverSource(rec,world._carrierView);showPilotSections(rec,exterior);const artBank=applyAstraPresentationBank(rec,world,exterior,ground);world.stage.host.dataset.astraVisualBankDeg=((ground?0:q.bank+artBank)*180/Math.PI).toFixed(2);root.updateMatrixWorld(true);
 setAstraOuterDoors(root,m.carrierVisit);const pilotControl=rec.groups.find(g=>g.id==='control')?.o,pilotMount=bridgePilotMount(pilotControl)||pilotControl,pilotFrame=pilotMount||root;poseAstraBridgeControls(pilotMount,input,world.frameDt,{updateMatrices:!exterior});const nav=m.astraNavigation,groundMotion=!!ground&&ground.liftM>0&&Math.abs(world._astraGroundSpeed||0)>.01,orbitalMotion=!ground&&(Math.hypot(...(Array.isArray(nav?.velocity)?nav.velocity:[]))>1e-7||Math.hypot(...(Array.isArray(q.velocityGameMps)?q.velocityGameMps:[]))>.02),visualBlocked=!!ground&&!ground.liftM||(!ground&&nav?.phase==='Clearance hold'&&!orbitalMotion),propulsion={...q,...(nav?.route?{active:true,boost:nav.boost===true,cruiseHold:true}:{}),visualBlocked,visualMotion:groundMotion||(orbitalMotion&&!!(input.jump||input.sprint||Math.abs(input.forward||0)>.001||Math.abs(input.strafe||0)>.001||q.boost||q.cruiseHold||nav?.route))};const stemPower=frameAstraSternVisual(rec.stern,propulsion,input,world.frameDt,t);world.stage.host.dataset.astraSternVisual=rec.stern?stemPower.toFixed(3):'source unavailable';world.stage.host.dataset.astraEjectWaves=String(rec.stern?.ejectVisible||0);
 cam.up.copy(up);cam.near=.00005;cam.far=18000;cam.fov=exterior?62:74;let actual=false;
 if(!ground&&beginStationManualChase(world,input))world.onNotice?.('MANUAL CHASE · camera follows Astra heading. N opens the flight computer; Frame nearby body restores tracking.');if(exterior){world._astraDisplayFocus=null;releaseBridgeActor(rec);if(!ground)trackStationExterior(world,root);const orbit=ground?{yaw:q.cameraYaw,elevation:q.cameraElevation}:stationExteriorOrbitAngles(world,root);if(ground&&world._astraGround){delete world._stationInspectionFrame;frameGaleSafeOrbit({root,camera:cam,azimuth:orbit.yaw,elevation:orbit.elevation,quality:world.settings.quality,record:world._astraGround,chapter:ground,frame:frameAstraExteriorCamera});}else{
   const inspect=!ground&&world._stationExteriorMode==='orbit'&&world._stationExteriorTracking===false&&world._stationCameraRelative===true&&!world.settings.reducedMotion&&globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches!==true;
   let fitInspection=null;
   if(inspect){
    // The renderer adopts stage aspect during draw. Fit against the same
    // current viewport before drawing, including the first resumed frame.
    // A hidden/unmeasured stage must not consume the resume radius.
    world.stage.resize?.();
    if(world.stage.width>1&&world.stage.height>1){
     cam.aspect=world.stage.width/world.stage.height;world._stationInspectionFrame??={distance:null};world._stationInspectionFrame.dt=world.frameDt;fitInspection=world._stationInspectionFrame;
    }
   }else delete world._stationInspectionFrame;
   frameAstraExteriorCamera(root,cam,orbit.yaw,orbit.elevation,world.settings.quality,fitInspection);
  }}else{delete world._stationInspectionFrame;
  // Same native chair orientation (+Z), actual source pilot eye and independent look.
  const control=pilotMount,actor=world.player,aim=displayAim(world,pilotFrame),lookPitch=aim?aim.pitch:Math.max(-1.13,Math.min(.83,q.lookPitch)),lookYaw=aim?aim.yaw:q.lookYaw;
  if(actor?.userData.userRig?.astraMotion&&control){if(!rec.actor){rec.actor=actor;rec.actorParent=actor.parent;}actual=poseAstraBridgeActor(actor,pilotFrame,control,t*.001,lookYaw,lookPitch);}
  const eye=actual?bridgePilotEye(actor,pilotFrame):pilotFrame.localToWorld(new T.Vector3(12.70,1.48,-1.72)),localDir=new T.Vector3(-Math.sin(lookYaw)*Math.cos(lookPitch),Math.sin(lookPitch),Math.cos(lookYaw)*Math.cos(lookPitch)),dir=localDir.transformDirection(pilotFrame.matrixWorld);
  cam.position.copy(eye);cam.lookAt(eye.clone().add(dir));frameDisplayAim(world,cam,aim);
  if(actual){applyAstronautFPP({root:actor,camera:cam,enabled:true,allowCutaway:true});cam.near=.000016;cam.updateProjectionMatrix();}
 }
 const framedOptics=frameStationOpticalView(world,root,cam,input);
 space.scene.userData.stationaryAstraGaleInspectionAA=stationaryGaleHullAA(world,ground,exterior,input,lighting);
 space.scene.userData.stationaryAstraSaturnOpticsAA=stationarySaturnOpticalAA(world,space.scene,cam,framedOptics,lighting);
 space.scene.userData.stationaryAstraInspectionAA=!!(space.scene.userData.stationaryAstraExterior&&exterior&&!ground&&world._stationExteriorMode==='orbit'&&world._stationExteriorTracking===false&&world._stationCameraRelative===true&&!world._stationOptics&&['normal','caution'].includes(lighting.mode)&&!world.settings.reducedMotion&&globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches!==true);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);recenterCatalogueSky(space.scene,cam);world.player.visible=actual;world.stage.host.dataset.astraPilotGrip=actual?'source-contact':'not visible / exterior';world.hand.visible=world.dash.visible=world.flightDash.visible=false;world.stage.host.dataset.astraPilot='active';world.stage.host.dataset.astraPilotXYZ=p.map(Math.round).join('/');world.stage.host.dataset.astraPilotSource=String(rec.groups.length);return true;}
function releaseBridgeActor(rec){if(!rec?.actor)return;clearAstraBridgeActor(rec.actor,rec.camera,rec.actorParent);rec.actor=null;rec.actorParent=null;}
export function hideAstraPilotVisual(rec){if(rec?.root){resetAstraSternVisual(rec.stern);resetAstraBridgeControls(bridgePilotMount(rec.groups.find(g=>g.id==='control')?.o)||rec.groups.find(g=>g.id==='control')?.o);releaseBridgeActor(rec);if(rec.practicalFill)rec.practicalFill.visible=false;rec.root.visible=false;rec.space.scene.userData.cabinExposureActive=false;delete rec.space.scene.userData.stationaryAstraExterior;delete rec.space.scene.userData.stationaryAstraInspectionAA;delete rec.space.scene.userData.stationaryAstraSaturnOpticsAA;delete rec.space.scene.userData.stationaryAstraGaleInspectionAA;}}
export function releaseAstraPilotVisual(rec){if(!rec)return;releaseAstraSternVisual(rec.stern);releaseAstraBridgeControls(bridgePilotMount(rec.groups.find(g=>g.id==='control')?.o)||rec.groups.find(g=>g.id==='control')?.o);releaseBridgeActor(rec);rec.space.scene.userData.cabinExposureActive=false;delete rec.space.scene.userData.stationaryAstraExterior;delete rec.space.scene.userData.stationaryAstraInspectionAA;delete rec.space.scene.userData.stationaryAstraSaturnOpticsAA;delete rec.space.scene.userData.stationaryAstraGaleInspectionAA;rec.root.removeFromParent();rec.turnPresentation?.removeFromParent();releaseAstraFrontViewport(rec.groups.find(g=>g.id==='front-viewport')?.o);rec.root.clear();releaseStationOrbitScene(rec.space);} // shared source geometry/materials are not owned.
