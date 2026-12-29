import {syncAstraSleepRoomPBR,releaseAstraSleepDeckPBR} from './astra-sleep-room-pbr-v292.mjs';
import {requestCockpitSurroundWhenVisible} from './astra-cockpit-surround-pbr-v288.mjs';
import {requestBodyPBR,releaseBodyPBR} from './station-body-pbr-v275.mjs';
import {parkedHovercarOccludedFromBridge,dockedSurveyorOccludedFromBridge} from './carrier-hover-source-demand-v199.mjs';
import {requestNosePodFinish,releaseNosePodFinish} from './station-nose-pod-finish-v260.mjs';
import {requestWingCladding,releaseWingCladding} from './station-wing-cladding-v259.mjs';
import {updateAstraNativeFixtures,applyAstraFixtureLight} from './astra-station-lighting-v225.mjs';
import {requestCockpitPanelWhenVisible} from './astra-cockpit-panel-material-v208.mjs';
import {requestBowFinish,releaseBowFinish} from './station-bow-finish-v204.mjs';
import {requestStationHullArt,releaseStationHullArt} from './station-hull-art-v202.mjs';
import {requestStationCladding,releaseStationCladding} from './station-cladding-v193.mjs';
import {setAstraOuterDoors} from './astra-outer-door-art-v158.mjs';
import {catalogueOrientation,updateCatalogueSky,releaseCatalogueSky} from './catalogue-night-sky-v148.mjs';
import {marsSolarContext} from './mars-solar-context-v147.mjs';
import {astraPosition} from './astra-pilot-state-v127.mjs';
import {syncAstraBridgeConsole} from './astra-bridge-console-v143.mjs';
import {setDockAccessClearance,releaseDockAccessClearance} from './dock-access-clearance-v141.mjs';
import {syncNativeMachineRoom} from './native-machine-room-v138.mjs';
import {requestSurveyorGalley,updateSurveyorGalley} from './surveyor-galley-v132.mjs';
import {requestSurveyorLocker,updateSurveyorLocker} from './surveyor-locker-v136.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {makeStationOrbitScene,releaseStationOrbitScene} from './station-orbit-scene-v191.mjs';
import {applyServiceDoors,disposeAstraCrewServices,nearCrewServices} from './astra-crew-services-v196.mjs';
import {loadAstraOriginalCarrier,ASTRA_LAYOUT,setAstraDoor,requestAstraCrewServices,requestAstraCrewRooms,releaseAstraDetachedSourceCaches} from './astra-original-carrier-v116.mjs';
import {loadLionsharpHovercar,poseLionsharpHovercar} from './lionsharp-hovercar-v102.mjs';
import {setJazooneAccess} from './jazoone-access-v103.mjs';
import {makeInterior,syncDoors} from './interior-carrier-v117-dock.mjs';
import {clearScene} from './render-stage-v101.mjs';
import {SHIP_DECK,deckWalk} from './ship-deck-v124.mjs';
import {carrierShipPose,carrierFootY,canWalkCarrier,isCarrierVisit} from './carrier-state-v124-dock.mjs';
import {STANCES,normalizeStance} from './stance-v096.mjs';
import {carrierTransitEyeZ} from './carrier-transit-eye-v178.mjs';
const up=new T.Vector3(0,1,0),cameraRay=new T.Raycaster();
function cameraObstacles(roots,excluded=[]){
 const list=[];for(const root of roots.filter(Boolean))root.traverseVisible(o=>{if(excluded.some(q=>{for(let p=o;p;p=p.parent)if(p===q)return true;return false;}))return;if(o.isMesh&&o.geometry?.attributes.position&&o.material?.visible&&!o.material.transparent&&!o.material.userData?.astraGlass)list.push(o)});return list;
}
// Actual mesh ray, not the broad body collision rectangle. Glass remains in
// scene; doors and source bulkheads are not hidden to make a camera work.
export function shortenCarrierCamera(rootList,anchor,desired,safety=.31,skip=[]){
 const v=desired.clone().sub(anchor),length=v.length();if(length<.02)return desired.clone();
 v.multiplyScalar(1/length);for(const r of rootList)r?.updateWorldMatrix(true,true);
 cameraRay.set(anchor,v);cameraRay.near=.06;cameraRay.far=length;
 const hit=cameraRay.intersectObjects(cameraObstacles(rootList,skip),false).find(h=>!skip.includes(h.object));
 return anchor.clone().addScaledVector(v,hit?Math.max(.04,hit.distance-safety):length);
}
function interiorReflections(){
 // Original neutral light-panel environment, not external imagery. Only used
 // for local interior materials; no decorative object or solid shield.
 const W=64,H=32,rgba=new Uint8Array(W*H*4);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const u=x/W,v=y/H;let t=.16+.25*Math.pow(Math.max(0,Math.cos((v-.25)*Math.PI)),4);
  const panel=(v>.13&&v<.32&&(u%0.25)>.035&&(u%0.25)<.20)? .72:0;
  let r=Math.min(255,Math.round((t+panel)*255)),i=(y*W+x)*4;rgba.set([r,Math.min(255,r+3),Math.min(255,r+7),255],i);
 }
 const tex=new T.DataTexture(rgba,W,H);tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;return tex;
}
function footShadow(){
 const n=64,p=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,r=Math.hypot((x+.5-n/2)/(n/2),(y+.5-n/2)/(n/2));p[i+3]=Math.round(115*Math.pow(Math.max(0,1-r),1.7));}
 const map=new T.DataTexture(p,n,n);map.needsUpdate=true;const o=new T.Mesh(new T.PlaneGeometry(1.15,.86),new T.MeshBasicMaterial({map,color:0x000000,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,side:T.DoubleSide}));o.name='Localized astronaut deck contact shadow';o.rotation.x=-Math.PI/2;return o;
}
// Actual source model shared geometry/materials with source (never disposed by carrier).
// Map original articulation nodes to clone while avoiding cyclic source userData.
function cloneSurveyor(source){
 const map=new Map();
 function copy(o){
  if(/plume|smoke|dust|exhaust|flight effects|motes/i.test(o.name||''))return null;
  const n=o.isMesh?new T.Mesh(o.geometry,o.material):new T.Group();map.set(o,n);n.name=o.name;n.position.copy(o.position);n.quaternion.copy(o.quaternion);n.scale.copy(o.scale);n.visible=o.visible;n.castShadow=o.castShadow;n.receiveShadow=o.receiveShadow;
  for(const c of o.children){const v=copy(c);if(v)n.add(v);}return n;
 }
 const root=copy(source);root.position.set(0,0,0);root.rotation.set(0,0,0);root.scale.setScalar(1);root.visible=true;
 source.traverse(o=>{const a=o.userData?.jazooneAccess,n=map.get(o);if(a&&n){n.userData.jazooneAccess={door:map.get(a.door),bay:map.get(a.bay),fixed:map.get(a.fixed||o.children.find(q=>q.name==='Conforming recessed aperture and sill')),stairs:map.get(a.stairs),sections:a.sections.map(x=>map.get(x)),rails:a.rails.map(x=>({r:map.get(x.r),side:x.side})),hullMesh:map.get(a.hullMesh)};}});
 root.userData.setAccess=(d,p)=>setJazooneAccess(root,d,p);let gear;root.traverse(o=>{if(o.name==='Surface-anchored retractable fictional landing pads')gear=o;});
 root.userData.setGear=v=>{if(gear){gear.visible=v>.015;gear.position.y=(1-v)*1.5;gear.scale.y=Math.max(.02,v);}};
 root.userData.isActual=source.userData.sourceTriangles>0&&!!gear;return root;
}
// Source-only optional garage asset. Failed imports no longer permanently
// produce an invisible craft or a silent ghost; retain independent deck.
export function requestCarrierHovercar(view,{force=false,clock=performance.now(),load=loadLionsharpHovercar}={}){
 if(!view||view.disposed)return Promise.resolve(false);
 cancelDeferredCarrierHovercar(view);
 if(view.hover){view.hover.visible=true;if(view.hover.parent!==view.deck)view.deck.add(view.hover);return Promise.resolve(true);}
 if(view.hoverPending)return view.hoverPending;
 if(!force&&clock<(view.hoverRetryAt||0))return Promise.resolve(false);
 const attempt=view.hoverAttempts||0,software=attempt>=2&&attempt%2===0?!view.hoverSoftware:view.hoverSoftware;
 view.hoverAttempts=attempt+1;view.hoverStatus=attempt?'retrying':'loading';
 const p=load({software,retryToken:attempt?Math.round(clock)+'-'+attempt:null}).then(root=>{
  if(view.disposed){clearScene(root);return false;}
  if(!root?.userData?.hovercar?.triangles)throw Error('Native hovercar unavailable');
  view.hover=root;root.visible=true;poseLionsharpHovercar(root,{x:-30.2,y:0,z:9.2,yaw:-Math.PI/2});view.deck.add(root);view.hoverStatus='ready';view.hoverError=null;return true;
 }).catch(e=>{if(!view.disposed){view.hoverError=String(e?.message||e);view.hoverStatus='unavailable';view.hoverRetryAt=performance.now()+5000;}return false;}).finally(()=>{view.hoverPending=null;});
 view.hoverPending=p;return p;
}
// First complete bridge frame may request an idle native prefetch; no
// eager hovercar decode on the source-ready critical path. Explicit player
// demand takes precedence and deduplicates the same existing source loader.
export function cancelDeferredCarrierHovercar(view){
 const pending=view?.hoverIdle;if(!pending)return;view.hoverIdle=null;try{pending.cancel?.call(globalThis,pending.handle);}catch{}
}
export function scheduleDeferredCarrierHovercar(view,{schedule=globalThis.requestIdleCallback,cancel=globalThis.cancelIdleCallback,load=loadLionsharpHovercar}={}){
 if(!view?.hoverDeferred||view.disposed||view.hover||view.hoverPending||view.hoverIdleScheduled||typeof schedule!=='function')return false;
 view.hoverIdleScheduled=true;const pending={handle:null,cancel};view.hoverIdle=pending;
 try{pending.handle=schedule.call(globalThis,()=>{if(view.hoverIdle!==pending)return;view.hoverIdle=null;if(!view.disposed&&!view.hover)requestCarrierHovercar(view,{load});});return true;}catch{view.hoverIdle=null;return false;}
}
export async function makeCarrierView({source,software,quality,deferHovercar=false,crewServicesRequired=false}){
 await source.userData.materialsReady;
 if(!source.userData.sourceTriangles)throw Error('Surveyor source model unavailable; docking cannot be shown faithfully.');
 const bg=makeStationOrbitScene();
 const deck=await loadAstraOriginalCarrier({software:software||quality==='low',dockedCraft:'both',hallSourceDetail:software===false||quality==='high',crewServicesRequired,deferCrewRooms:software&&deferHovercar&&!crewServicesRequired}),survey=cloneSurveyor(source);if(!survey.userData.isActual)throw Error('Source hatch missing');
 survey.userData.setAccess(0,0);survey.userData.setGear(0);deck.add(survey);bg.scene.add(deck);

 // Render accents on the existing architecture; CPU material emissive remains visible.
 const lights=[];
 if(!software){
  for(const [x,y,z,w] of [[-31,6.5,0,60],[-23,6.5,0,65],[-13,2.7,0,25],[-4,2.8,0,24],[3,2.8,0,24],[12,2.7,0,28],[-30,2.9,8.6,28]]){const l=new T.PointLight(0xd5e9fa,w,13,2);l.position.set(x,y,z);bg.scene.add(l);lights.push(l);}
 }
 const ambient=new T.AmbientLight(0xdfe5e8,.68);ambient.name='Astra interior ambient fill';bg.scene.add(ambient);bg.scene.userData.sunDirection=new T.Vector3(-.4,1,.45).normalize();
 const reflections=software?null:interiorReflections(),shadow=footShadow();bg.scene.add(shadow);const view={bg,scene:bg.scene,deck,survey,hover:null,hoverSoftware:software||quality==='low',hoverAttempts:0,hoverDeferred:deferHovercar===true,hoverStatus:deferHovercar?'deferred · parked bay closed':'not loaded',hoverError:null,hoverPending:null,hoverRetryAt:0,cabin:null,lights,interiorAmbient:ambient,reflections,shadow,disposed:false};if(!deferHovercar)await requestCarrierHovercar(view);return view;
}
function makeCabin(view,software,shipPose){
 if(!view.cabin){view.cabin=makeInterior('ship',software);view.scene.add(view.cabin);}
 view.cabin.position.set(shipPose.x,1.94,0);view.cabin.rotation.set(0,shipPose.yaw+Math.PI,0);view.cabin.visible=true;return view.cabin;
}
const vec=(yaw,pitch)=>new T.Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
export function frameCarrierView(view,w,t,input){
 const m=w.m,s=m.carrierVisit,pose=carrierShipPose(s),p=m.player,c=w.camera,walk=s.mode==='carrier'||s.mode==='ship-cabin',inside=s.mode==='ship-cabin',hover=s.mode.startsWith('hover'),fpp=w.settings.camera==='first-person';
 syncAstraSleepRoomPBR(w,view.deck);
 const lighting=updateAstraNativeFixtures(view.deck,m,{reducedMotion:!!w.settings.reducedMotion||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true});for(const l of view.lights||[]){l.userData.astraBaseIntensity??=l.intensity;applyAstraFixtureLight(l,lighting,l.userData.astraBaseIntensity);}w.stage.host.dataset.astraLighting=lighting.mode;
 if(!walk){requestBowFinish(view.deck);requestStationHullArt(view.deck);}if(!walk)requestStationCladding(view.deck);if(!walk)requestBodyPBR(view.deck);if(!walk)requestNosePodFinish(view.deck);if(!walk)requestWingCladding(view.deck);
 view.survey.position.set(pose.x,pose.y,pose.z);view.survey.rotation.set(pose.pitch||0,pose.yaw,pose.bank||0,'YXZ');view.survey.userData.setAccess(s.hatch,s.stairs);view.survey.userData.setGear(pose.gear);view.survey.visible=!dockedSurveyorOccludedFromBridge(m,pose,w.software);
 // In the independent cabin, keep actual exterior access pieces but not
 // the source solid hull enclosing camera. External view keeps full source.
 view.survey.traverse(o=>{const a=o.userData?.jazooneAccess;if(a){
  a.hullMesh.visible=!inside;setDockAccessClearance(a,inside);
  a.door.visible=!inside||s.hatch>.02;
  a.bay.visible=!inside||s.stairs>.02;
  a.stairs.visible=s.stairs>.002;
 }if(o.name==='Surface-anchored retractable fictional landing pads'&&inside)o.visible=false;});
 for(const [id,value]of Object.entries(s.doorProgress))setAstraDoor(view.deck,id,value);const crewSource=view.deck.userData.astra;if(crewSource.deferCrewRooms&&!crewSource.sleepChamber&&!crewSource.crewRoomsPending&&s.mode==='carrier'&&s.x<9.6&&performance.now()>=(crewSource.crewRoomsRetryAt||0))requestAstraCrewRooms(view.deck);if(nearCrewServices(s)&&!crewSource.crewServices&&!crewSource.crewServicesPending&&performance.now()>=(crewSource.crewServicesRetryAt||0))requestAstraCrewServices(view.deck);applyServiceDoors(crewSource.crewServices,s.crewServices?.progress);crewSource.crewServiceProgress=s.crewServices?.progress;w.stage.host.dataset.astraCrewServices=crewSource.crewServicesStatus;setAstraOuterDoors(view.deck,s);w.stage.host.dataset.astraOuterDock=(s.outerDoorProgress?.dock||0).toFixed(3);w.stage.host.dataset.astraOuterGarage=(s.outerDoorProgress?.garage||0).toFixed(3);
 if(s.mode==='carrier'&&s.x>=10.5){requestCockpitSurroundWhenVisible(w,view.deck,{near:true});requestCockpitPanelWhenVisible(w,view.deck,{near:true});}
 if(s.mode==='carrier'&&(s.x>4.2||view.deck.userData.bridgeConsole)){syncAstraBridgeConsole(view.deck,m,{near:s.x>4.2,isDisposed:()=>view.disposed||w.disposed});w.stage.host.dataset.astraBridgeSource=view.deck.userData.bridgeSourceState||'not loaded';}
 if(!view.hover){
  if(hover||s.mode==='carrier'&&(s.x>=-36&&s.x<=-25&&s.z>4||view.hoverDeferred&&(s.doors?.Hatch_3===true||s.x<7.4)))requestCarrierHovercar(view);
  else if(view.hoverDeferred&&w.stage.lastDrawAt>0&&w.stage.host.dataset.sourceModels==='ready')scheduleDeferredCarrierHovercar(view);
 }
 if(view.hover){view.hover.visible=!parkedHovercarOccludedFromBridge(m,w.software);if(view.hover.parent!==view.deck)view.deck.add(view.hover);poseLionsharpHovercar(view.hover,{x:s.hover.x,y:s.hover.y-(hover ? .001 : 0),z:s.hover.z,yaw:s.hover.yaw,hoverM:hover ? .001 : 0,time:t*.001,boost:s.mode==='hover-flight'&&s.hover.boost===true&&!w.overlay&&!w.disposed});}
 if(inside){const cabin=makeCabin(view,w.software,pose);cabin.add(c,w.player);syncDoors(cabin,{surface:{shipDoors:s.shipDoors,shipDoorProgress:s.shipDoorProgress,actualHatchProgress:s.hatch}});
 // Same original source cabinetry while docked; carrier's preexisting
 // interaction state is unchanged, so these displays honestly remain read-only.
 const local={kind:'ship',x:s.cabinX,z:s.cabinZ};
 syncNativeMachineRoom(T,cabin,'ship',{interior:local,mission:m,dt:w.frameDt,software:w.software,quality:w.settings.quality,interactive:false,isDisposed:()=>view.disposed||w.disposed});
 if(local.z>.72||cabin.userData.interior.galley){requestSurveyorGalley(cabin,SHIP_DECK.racks,{interactive:false});updateSurveyorGalley(cabin,m);}
 if(local.z>1.38||cabin.userData.interior.locker){requestSurveyorLocker(cabin,SHIP_DECK.racks,{interactive:false});updateSurveyorLocker(cabin,m);}
 }
 else{view.scene.add(c,w.player);if(view.cabin)view.cabin.visible=false;}
 c.up.copy(up);c.near=.045;c.far=700;c.fov=walk?69:60;c.updateProjectionMatrix();w.hand.visible=w.dash.visible=w.flightDash.visible=false;
 const outsideGround=!!w.groundCrewPose?.();
 // The carrier-only fill is uniform across the entire scene in WebGL.
 // On the measured independent Gale surface it must not brighten terrain
 // and hull beyond the pilot's same local solar ambient. Keep original
 // source practicals and nearby interior point lights, and restore the
 // existing fill immediately on return to the native deck.
 if(view.interiorAmbient)view.interiorAmbient.visible=!outsideGround;
 view.scene.userData.interiorActive=walk&&!outsideGround;w._astraCameraClipped=false;
 view.scene.environment=walk&&!outsideGround?view.reflections:null;view.scene.environmentIntensity=.60;
 view.shadow.visible=false;
 if(inside&&s.seated){
  // Seated eye lies forward of actual chair/headrest, not behind its pad.
  const eye=new T.Vector3(0,1.31,-3.24),direction=vec(s.yaw,s.pitch);
  c.position.copy(eye);c.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(eye,eye.clone().add(direction),up));w.player.visible=false;w.player.position.set(0,0,-3.08);w.eyeM=1.31;w.centreM=.85;
  for(const l of view.lights)l.visible=Math.abs(l.position.x+26)<13;
 }else if(walk){
  const ground=inside?null:w.groundCrewPose?.(),x=ground?.x??(inside?s.cabinX:s.x),z=ground?.z??(inside?s.cabinZ:s.z),y=ground?.y??(inside?0:carrierFootY(s,x,z));const stance=STANCES[normalizeStance(p.stance)];w.eyeM=stance.eyeM;w.centreM=stance.centreM;
  w.player.position.set(x,y,z);w.poseBodyYaw(s.yaw);w.poseView();const direction=vec(s.yaw,s.pitch);w.player.visible=!fpp;
  let reach=fpp?0:3.1;
  if(!fpp){for(let d=.20;d<=3.1;d+=.2){const xx=x-direction.x*d,zz=z-direction.z*d;if(inside?!deckWalk(xx,zz,.24,s.shipDoors):ground?!Number.isFinite(w.groundCrewFloor?.(xx,zz)):!canWalkCarrier(s,xx,zz)){reach=Math.max(0,d-.25);break;}}}
  if(!fpp&&reach>=1.25){
   const anchor=new T.Vector3(x,y+stance.centreM,z),wanted=new T.Vector3(x-direction.x*reach,y+Math.min(2.03,stance.centreM+1.32),z-direction.z*reach),root=inside?view.cabin:view.deck;
   if(inside){root.updateWorldMatrix(true,true);root.localToWorld(anchor);root.localToWorld(wanted);}
   const clipped=shortenCarrierCamera([root],anchor,wanted,.31,[w.player,c]);
   if(inside)root.worldToLocal(clipped);
   const horizontal=Math.hypot(clipped.x-x,clipped.z-z);reach=Math.min(reach,horizontal);w._astraCameraClipped=horizontal<3.05;w._astraCameraPosition=clipped;
  }else w._astraCameraPosition=null;
  if(reach<1.25){if(!fpp)w._astraCameraClipped=true;w.player.visible=false;const eyeZ=inside||ground?z:carrierTransitEyeZ(x,z);c.position.set(x,y+stance.eyeM,eyeZ);c.lookAt(c.position.clone().add(direction));}
  else{if(w._astraCameraPosition)c.position.copy(w._astraCameraPosition);else c.position.set(x-direction.x*reach,y+Math.min(2.03,stance.centreM+1.32),z-direction.z*reach);c.lookAt(x,y+stance.centreM,z);}
  // local look on parented Surveyor cabin: calculate local quaternion rather than global lookAt.
  if(inside){c.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(c.position,reach<1.25?c.position.clone().add(direction):new T.Vector3(x,y+stance.centreM,z),up));}
  if(w.player.visible){
   (inside?view.cabin:view.scene).add(view.shadow);view.shadow.position.set(x,y+.009,z);view.shadow.rotation.set(-Math.PI/2,0,-s.yaw);view.shadow.visible=true;
   const g=w.gaitInput(input,true);g.climbing=ground?ground.kind==='ramp'&&w._carrierDistance>1e-6&&Number.isFinite(w._groundCrewDeltaX)&&Math.abs(w._groundCrewDeltaX)>1e-6:!inside&&y>.15;g.speed=w._carrierSpeed||0;g.strideDistance=w._carrierDistance||0;
   // Existing rig pose helper provided by SurfaceWorld subclass.
   w.poseCarrierCrew(g);}
  for(const l of view.lights)l.visible=Math.abs(l.position.x-(inside?-26:x))<13;
 }else{
  w.player.visible=false;
  if(hover){const h=s.hover,dir=new T.Vector3(Math.sin(h.yaw),0,Math.cos(h.yaw));const chase=h.yaw+s.yaw*.55;const anchor=new T.Vector3(h.x,h.y+.95,h.z),wanted=new T.Vector3(h.x-Math.sin(chase)*6.8,h.y+2.8+s.pitch*1.5,h.z-Math.cos(chase)*6.8);
  // The garage is open at x=-35. Initial trailing camera would sit behind
  // the sealed forward garage bulkhead; stage from the real open bay mouth.
  if(s.mode!=='hover-flight'&&h.x>-38){let t=T.MathUtils.smoothstep(h.x,-38,-35);wanted.lerp(new T.Vector3(Math.min(-36.4,h.x-3),1.65,9.2),t);}const roots=[...view.deck.children.filter(g=>g!==view.hover&&g!==view.survey),view.survey];
  c.position.copy(shortenCarrierCamera(roots,anchor,wanted,.37));if(c.position.distanceTo(anchor)<2.0){const side=new T.Vector3(h.x+Math.cos(chase)*4.3,h.y+2,h.z-Math.sin(chase)*4.3);const alt=shortenCarrierCamera(roots,anchor,side,.37);if(alt.distanceTo(anchor)>c.position.distanceTo(anchor))c.position.copy(alt);}c.lookAt(h.x+dir.x*.32,h.y+.95,h.z+dir.z*.32);}
  else{c.position.set(pose.x-12,12,17);c.lookAt(Math.max(pose.x+8,-41),3,0);}
  for(const l of view.lights)l.visible=true;
 }
 const furniture=view.scene.userData.astraCrewFurnitureVisibility??(view.scene.userData.astraCrewFurnitureVisibility={});Object.assign(furniture,{deck:view.deck,root:view.deck.userData.astra.crewServices,progress:s.crewServices?.progress,mode:s.mode,firstPerson:fpp});w.stage.host.dataset.cameraMode=w.settings.camera;w.stage.host.dataset.astraCameraOcclusion=String(!!w._astraCameraClipped);w.stage.host.dataset.astraSeated=String(inside&&!!s.seated);w.stage.host.dataset.astraInnerAirlock=String(view.cabin?.userData.interior.airlock?.userData.openProgress||0);w.stage.host.dataset.astraVehicle=hover?'Lionsharp civilian hovercar':inside?'Surveyor':'Astra';w.stage.host.dataset.interior=inside?'astra-surveyor':s.mode==='carrier'?'astra-carrier':hover?'astra-hovercar':'astra-docking';w.stage.host.dataset.carrierMode=s.mode;w.stage.host.dataset.carrierTriangles=String(view.deck.userData.astra.triangles);w.stage.host.dataset.hovercar=String(!!view.hover);w.stage.host.dataset.hovercarSource=view.hoverStatus||'not loaded';
 // Same Mars inertial field as the manual Astra view, transformed into the stationary source deck frame. The deck camera may be parented to the Surveyor cabin.
 const a=m.astraFlight,proxy={...m,manualSpace:m.manualSpace?{...m.manualSpace,positionM:astraPosition(m)}:null},q=catalogueOrientation('mars',m.elapsedSimulationSeconds,marsSolarContext(proxy));
 const deckRotation=new T.Quaternion().setFromEuler(new T.Euler(a?.bank||0,a?.yaw||0,a?.pitch||0,'YXZ'));
 const orient=deckRotation.invert().multiply(q);c.updateWorldMatrix(true,false);if(!m.astraGroundChapter)updateCatalogueSky(view.scene,c,{visibility:1,upperOnly:false,mobile:w.software||w.settings.quality==='low',orientation:orient});
 return true;
}
export function releaseCarrierView(view,camera,player){
 if(!view||view.disposed)return;view.disposed=true;releaseAstraSleepDeckPBR(view.deck);if(view.deck.userData.astra)view.deck.userData.astra.disposed=true;cancelDeferredCarrierHovercar(view);releaseCatalogueSky(view.scene);camera?.removeFromParent();player?.removeFromParent();
 // Detach the shared Surveyor clone before normal scene disposal.
 releaseDockAccessClearance(view.survey);view.survey.removeFromParent();view.survey.clear();view.scene.environment=null;view.reflections?.dispose();view.shadow.removeFromParent();view.shadow.geometry.dispose();view.shadow.material.map.dispose();view.shadow.material.dispose();
 if(view.cabin){view.cabin.userData.interior.disposed=true;view.cabin.removeFromParent();clearScene(view.cabin);}
 view.hover?.removeFromParent();if(view.hover)clearScene(view.hover);
 // normal deck geometry/materials are owned by this view
 delete view.scene.userData.astraCrewFurnitureVisibility;releaseBodyPBR(view.deck);releaseNosePodFinish(view.deck);releaseWingCladding(view.deck);releaseBowFinish(view.deck);releaseStationHullArt(view.deck);releaseStationCladding(view.deck);view.deck.removeFromParent();disposeAstraCrewServices(view.deck.userData.astra?.crewServices);releaseAstraDetachedSourceCaches(view.deck);clearScene(view.deck);releaseStationOrbitScene(view.bg,camera);view.interiorAmbient?.removeFromParent();for(const l of view.lights||[])l.removeFromParent();
}
