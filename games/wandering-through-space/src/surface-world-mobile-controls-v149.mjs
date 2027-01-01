import {requestCarrierHovercar} from './carrier-art-dock-clearance-v141.mjs';
import {JEZERO_HIRISE_GROUND_SITE,GALE_HIRISE_GROUND_SITE} from './mars-ctx-ground-sites-v289.mjs';
import {ctxGroundOffer,syncCtxGroundPrompt,syncHiriseGroundPrompt,syncGaleHiriseGroundPrompt} from './mars-olympus-ground-entry-v287.mjs';
import {updateAstraGaleVisualShadow} from './astra-gale-shadow-v273.mjs';
import {bindGroundMarkerUI,updateGroundMarkerUI,hideGroundMarkerUI} from './astra-ground-marker-v230.mjs';
import {drawAstraGroundMap} from './astra-ground-map-v226.mjs';
import {groundPortalAt,groundHatchReady,groundPilotSafe,toggleGroundHatch,updateGroundHatch,groundCrewPose,groundCrewMotion,groundCrewFloor} from './astra-ground-crew-v226.mjs';
import {astraGroundChapter,groundLanded,groundPadAligned,groundCanAlign,groundPadReturnCue,groundFlightLimits,beginGroundPadAlign,cancelGroundPadAlign,stepAstraGroundChapter,GROUND_CREW_EXTENT_M,GROUND_CHAPTER} from './astra-ground-chapter-v226.mjs';
import {installAstraLandingArt,setAstraLandingArt} from './astra-landing-art-v226.mjs';
import {surfaceGroundLandingPlan} from './astra-ground-landing-site-v326.mjs';
import {makeAstraLandingRampSpec,installAstraLandingRamp,setAstraLandingRamp} from './astra-landing-ramp-v226.mjs';
import {applyAstraExteriorReadout,clearAstraExteriorReadout} from './astra-exterior-readout-v194.mjs';
import {stationTrackingSummary,preserveVisibleCockpitContact,canReframeStationExteriorContact,reframeStationExteriorContact,stationReframeContactName,stationSkyContactOptions,frameStationSkyContact,canStationOpticalView,toggleStationOpticalView,stationDeepOpticalZoom,toggleStationDeepOpticalView,clearStationOpticalView,canStationInspection,ASTRA_INSPECTION_VIEWS} from './astra-target-view-v190.mjs';
import {syncAstraMotionBlur,resetAstraMotionBlur} from './astra-motion-blur-v190.mjs';
import {syncAstraLightStreaks,resetAstraLightStreaks} from './astra-light-streak-v327.mjs';
import {clearAstraLightDrive,astraLightDriveStatus} from './astra-light-drive-v327.mjs';
import {stationMapContext,applyStationMapUI,clearStationMapUI,drawStationMap} from './astra-context-map-v189.mjs';
import {updateCompactStationChart,clearCompactStationChart} from './astra-compact-chart-v235.mjs';
import {isRegionalObservation} from './venus-ovda-observation-v173.mjs';
import {planetSurfaceMapContext,applyPlanetSurfaceMapUI} from './planet-surface-map-ui-v169.mjs';
import {stationFlight,stationStepSnapshot,finishStationStep,frameStationWorld,releaseStationWorld} from './station-world-v168.mjs';
import {deployPlanetSurface,stepPlanetSurface,framePlanetSurface,lookPlanetSurface,usePlanetSurface,closePlanetSurface,surfaceInstrument,surfaceMap} from './planet-surface-v168.mjs';
import {syncSurveyFieldReference} from './survey-log-map-v314.mjs';
import {bindPassage} from './bridge-passage-v166.mjs';
import {bindTerminal,tickStationCourse,atNavDesk} from './astra-terminal-v160.mjs';
import {bindDecks} from './decks-v160.mjs';
import {selectAstraManualPace,astraDriveGear,changeAstraDriveGear,ASTRA_DRIVE_MAX,astraManualPace,setAstraCruiseHold} from './astra-pilot-state-v127.mjs';
import {gameAtmosphereWarning} from './astra-game-warning-v157.mjs';
import {bindAstraDisplayInspection,syncAstraDisplaySelector} from './astra-display-inspect-v155.mjs';
import {applyAstraPilotHUD,resetAstraPilotHUD} from './astra-pilot-hud-v152.mjs';
import {SurfaceWorld as Base} from './surface-world-deck-audio-v145.mjs';
import {isLocalSpace,LOCAL_SPACE} from './local-space-state-v105.mjs';
import {SOLAR_DAY_SECONDS} from './planet-solar-time-v147.mjs';
import {isCarrierVisit,stepCarrierVisit} from './carrier-state-v124-dock.mjs';
import {isPlanetExpedition} from './planet-expedition-state-v125.mjs';
import {moonSortieActive} from './moon-sortie-state-v139.mjs';
import {cockpitFor,activatePilotInstrument} from './pilot-instruments-astra-v127.mjs';
const $=id=>document.getElementById(id),mobile=()=>document.documentElement?.dataset?.mobileLandscape==='true';
// Preserve all original command buttons and their existing listeners. Moving
// nodes (instead of cloning and redirecting click events) keeps a single action
// owner, a unique id, current disabled state and source-specific aria-label.
const MOVABLE=['astra-speed-control','astra-cruise-hold','astra-sky-select','astra-frame-sky','astra-optical-view','astra-optical-deep','astra-inspection-open','gale-hull-angle','expedition-open','expedition-survey','expedition-site','moon-sortie-start','expedition-retry','travel-mode-button','local-space-button','precision-mode-button','surveyor-expedition-pace','surveyor-expedition-pace-extended','survey-scanner-toggle','survey-scanner-log','astra-drive-gear'];
const allowed=o=>{if(!o)return false;for(let p=o;p;p=p.parentElement)if(p.hidden)return false;return true;};
// Presentation only: the same seated Astra source root and station route
// continue updating. Do not release controls, advance the clock, open an
// overlay, acquire a vehicle, or reset the route in this action.
export const astraViewAvailable=w=>!w.disposed&&!w.overlay&&!w.root?.hidden&&!document.hidden&&!!w.activeAstra?.()&&!!w._carrierView?.deck&&!w.crewDeck?.active&&!w.planetSurface?.active;
// The local Mars chapter has no orbital flight computer. Offer the same
// authored hull angles while physically landed; the underside is deliberately
// absent because the measured terrain constrains the camera below the ship.
export function canGaleHullInspect(w){return !!(groundLanded(w.m)&&w.settings?.camera==='third-person'&&astraViewAvailable(w)&&w._astraGround?.field?.measuredSourceValidated&&w._astraPilotVisual?.root);}
export function galeHullAngle(w){const q=w.m?.astraFlight;if(!q||!canGaleHullInspect(w))return '';return ASTRA_INSPECTION_VIEWS.find(v=>v.id!=='underside'&&Math.abs(Math.atan2(Math.sin(q.cameraYaw-v.yaw),Math.cos(q.cameraYaw-v.yaw)))<1e-6&&Math.abs(q.cameraElevation-v.elevation)<1e-6)?.id||'';}
export function setGaleHullAngle(w,id){if(!canGaleHullInspect(w))return false;const v=ASTRA_INSPECTION_VIEWS.find(q=>q.id===id&&q.id!=='underside');if(!v)return false;
 const q=w.m.astraFlight;q.cameraYaw=v.yaw;q.cameraElevation=v.elevation;
 // Same ordinary measured, terrain-safe native exterior camera. No new
 // camera mode, simulation tick, flight, route, location or owner mutation.
 w.cameraFrame();w.updateHUD();w.stage.host.focus?.({preventScroll:true});return true;
}
function syncGaleHullAngle(w){const el=$('gale-hull-angle');if(!el)return;const show=canGaleHullInspect(w);el.hidden=!show;el.disabled=!show;const id=show?galeHullAngle(w):'';if(el.value!==id)el.value=id;}

// Reuse the existing compact optics caption. It is transient in ordinary
// tracked exterior flight and follows the actual view, never a route target.
export function syncAstraSkySourceCaption(w,caption){
 if(!caption)return;
 const optical=w?._stationOptics,host=w?.stage?.host?.dataset,controller=w?._stationSkyViews?.get(w.activeScene?.());
 const active=!!(w&&!w.disposed&&!w.overlay&&w.settings?.camera==='third-person'&&canReframeStationExteriorContact(w));
 const id=active?(optical?.id||(w._stationExteriorTracking!==false?(w._stationViewTarget||host?.stationViewContact||w._stationLocalViewId):null)):null;
 const source=id?controller?.sourceReadiness?.(id):null,body=controller?.samples?.find(s=>s.id===id)?.body;
 const show=!!(id&&(optical||source&&['waiting','loading','retry','partial'].includes(source.state)));
 caption.hidden=!show;
 if(!show){if(caption.textContent)caption.textContent='';if(caption.dataset.sourceState!==undefined){caption.removeAttribute('title');delete caption.dataset.sourceState;delete caption.dataset.sourceContact;}return;}
 const status=source?.text||'Source status unavailable · not live imagery',name=optical?.name||body?.name||id;
 const text=optical?'OPTICS · '+name+' · '+optical.zoom+'× · '+Math.round(optical.rangeKm).toLocaleString('en-US')+' km · true angular diameter '+(optical.angleDeg>=1?optical.angleDeg.toFixed(2)+'°':(optical.angleDeg*60).toFixed(2)+'′')+' · '+status:name+' · '+status;
 if(caption.textContent!==text)caption.textContent=text;
 const detail=source?.detail||status;if(caption.getAttribute('title')!==detail)caption.setAttribute('title',detail);caption.dataset.sourceState=source?.state||'unknown';caption.dataset.sourceContact=id;
}
export function toggleAstraView(w){if(!astraViewAvailable(w))return false;if(w.settings.camera==='first-person'&&w.requireDeferredHoverSource&&!w.requireDeferredHoverSource('exterior view'))return false;if(w.settings.camera==='first-person')preserveVisibleCockpitContact(w);clearStationOpticalView(w);resetAstraMotionBlur(w);w.settings.camera=w.settings.camera==='first-person'?'third-person':'first-person';if(w.settings.camera==='third-person')w.unlockAstraExteriorPointer?.();w.cameraFrame();w.updateHUD();w.onNotice(w.settings.camera==='first-person'?'Astra cockpit view':astraGroundChapter(w.m)?'Astra exterior view · measured Gale local inspection':'Astra exterior view · '+stationTrackingSummary(w));return true;}

// Shared presentation-only camera action. Fixed geometry/observation contexts
// keep their existing authored view; do not acquire ownership or persist settings.
export function localCameraBlock(w){const m=w.m,visit=m?.carrierVisit,moon=moonSortieActive(m),rover=m?.roverCabinVisit;if(w.planetSurface?.active)return isRegionalObservation(w.planetSurface)?'Regional observation exterior only':'Local survey first-person only';if(moon)return !w._moonView?.ready?'Loading original Moon scene':'';if(isPlanetExpedition(m))return 'Expedition exterior observation only';if(rover?.mode==='walk'&&m.surface?.rover?.driving)return 'Compact rover passage first-person only';if(visit?.mode?.startsWith('hover'))return 'Hovercar exterior camera only';if(visit&&(!['carrier','ship-cabin'].includes(visit.mode)||!w._carrierView?.deck))return 'Carrier transition / source loading';return '';}
export const gameViewAvailable=w=>!w._inputLoading&&!w.disposed&&!w.overlay&&!w.root?.hidden&&!document.hidden&&(astraViewAvailable(w)||(!w.activeAstra?.()&&!localCameraBlock(w)));
export function toggleGameView(w){if(!gameViewAvailable(w))return false;if(astraViewAvailable(w))return toggleAstraView(w);if(w.settings.camera==='first-person'){const roomsReady=!w.requireDeferredCrewRoomsSource||w.requireDeferredCrewRoomsSource('camera view'),hoverReady=!w.requireDeferredHoverSource||w.requireDeferredHoverSource('camera view');if(!roomsReady||!hoverReady)return false;}w.settings.camera=w.settings.camera==='first-person'?'third-person':'first-person';w.cameraFrame();w.updateHUD();w.onNotice(w.settings.camera==='first-person'?'First-person camera selected.':'Third-person camera selected.');return true;}

// The explicit X / VIEW action is presentation only. Unlike garage, E,
// navigation camera and other source readiness guards, a requested ordinary
// pilot exterior can complete once the exact native asset is ready. Retain
// one cancellable intent tied to this physical pilot session, never a save.
export function cancelAstraExteriorIntent(w,announce=false){
 if(!w._astraExteriorIntent)return false;
 delete w._astraExteriorIntent;
 if(announce){w.onNotice('Exterior view request cancelled · cockpit unchanged.');w.updateHUD();}
 return true;
}
export function requestGameView(w,{request=requestCarrierHovercar}={}){
 if(!gameViewAvailable(w))return false;
 if(w._astraExteriorIntent){cancelAstraExteriorIntent(w,true);return false;}
 const v=w._carrierView;
 if(!astraViewAvailable(w)||astraGroundChapter(w.m)||w.settings.camera!=='first-person'||!v?.hoverDeferred||v.hover)return toggleGameView(w);
 const intent={v,mission:w.m,flight:w.m.astraFlight,visit:w.m.carrierVisit,settings:w.settings,focus:w._astraDisplayFocus??null};
 w._astraExteriorIntent=intent;
 w.onNotice('Loading original hovercar for exterior view · X / VIEW cancels.');
 w.updateHUD();
 const current=()=>w._astraExteriorIntent===intent&&w._carrierView===v&&!v.disposed&&w.m===intent.mission&&w.m.astraFlight===intent.flight&&w.m.carrierVisit===intent.visit&&w.settings===intent.settings&&w.settings.camera==='first-person'&&(w._astraDisplayFocus??null)===intent.focus&&!astraGroundChapter(w.m)&&gameViewAvailable(w)&&astraViewAvailable(w);
 const finish=ok=>{
  if(!current()){if(w._astraExteriorIntent===intent)cancelAstraExteriorIntent(w);return;}
  delete w._astraExteriorIntent;
  if(ok&&v.hover?.userData?.hovercar?.triangles>0&&v.hover.parent===v.deck&&toggleAstraView(w))return;
  w.onNotice('Original hovercar source unavailable · X / VIEW to retry.');w.updateHUD();
 };
 try{Promise.resolve(request(v,{force:true})).then(finish,()=>finish(false));}catch{finish(false);}
 return false;
}


// Actual exterior demand only: never on startup inside the bridge/crew rooms,
// on the normal orbital mission, during pause, or while merely opening a hatch.
export function groundHorizonDemand(w,rec){
 const q=astraGroundChapter(w.m);
 return !!q&&!!rec&&rec===w._astraGround&&!rec.disposed&&!w.disposed&&!w.overlay&&!w.root?.hidden&&!globalThis.document?.hidden&&!w.crewDeck?.active&&
 (q.outside===true&&Array.isArray(q.crewXZ)||w.activeAstra?.()&&w.settings?.camera==='third-person'&&!!w._astraPilotVisual);
}
export function requestGroundHorizon(w,rec){
 if(!groundHorizonDemand(w,rec)||rec.horizon||rec.horizonRequested)return rec?.horizonPromise??null;
 rec.horizonRequested=true;const current=()=>groundHorizonDemand(w,rec);
 let pending;pending=import('./astra-gale-horizon-v229.mjs').then(async mod=>{
  if(!current()){rec.horizonRequested=false;return null;}
  w._astraGroundHorizonModule=mod;const h=await mod.loadAstraGaleHorizon(rec,{isCurrent:current});
  if(!h||!current()){mod.releaseAstraGaleHorizon(rec);rec.horizonRequested=false;return null;}
  if(w.stage.host?.dataset)w.stage.host.dataset.astraGroundHorizon='Measured MOLA/CTX visual relief only · no expanded collision';return h;
 }).catch(()=>{if(!current()){rec.horizonRequested=false;return null;}if(w.stage.host?.dataset)w.stage.host.dataset.astraGroundHorizon='Unavailable · retaining measured local crop';return null;}).finally(()=>{if(rec.horizonPromise===pending)rec.horizonPromise=null;});rec.horizonPromise=pending;return pending;
}
export function releaseGroundHorizon(w){
 w._astraGroundHorizonModule?.releaseAstraGaleHorizon(w._astraGround);w._astraGroundHorizonModule=null;
 if(w.stage?.host?.dataset)delete w.stage.host.dataset.astraGroundHorizon;
}

export class SurfaceWorld extends Base{
 async prepareInitialScene(gate){await super.prepareInitialScene(gate);if(!astraGroundChapter(this.m)||this.disposed)return true;gate.heading.textContent='Preparing measured Gale surface';gate.caption.textContent='Loading the actual local Mars terrain, source carrier and landing artwork. The game remains paused.';
  const groundModule=await import('./astra-gale-ground-v226.mjs');if(this.disposed)return false;const rec=await groundModule.loadAstraGaleGround({software:this.software,quality:this.settings.quality});if(this.disposed){groundModule.releaseAstraGaleGround(rec);return false;}const saved=astraGroundChapter(this.m).groundPose;if(saved.x!==0||saved.z!==0){const park=groundModule.sampleAstraGalePark(rec.field,rec.root.children[0],{...saved,contextMesh:rec.root.children[1]});if(!park){groundModule.releaseAstraGaleGround(rec);throw Error('Saved landing site no longer matches the measured terrain support');}rec.park=park;}const deck=this._carrierView?.deck,spec=makeAstraLandingRampSpec(rec.field,rec.park);if(!spec||!installAstraLandingArt(deck)||!installAstraLandingRamp(deck,spec)){groundModule.releaseAstraGaleGround(rec);throw Error('Native Astra ground landing artwork could not load');}
  if(astraGroundChapter(this.m)?.crewXZ&&!groundCrewPose(this.m,rec,spec)){groundModule.releaseAstraGaleGround(rec);throw Error('Saved local ramp position does not match measured source');}this._astraGroundModule=groundModule;this._astraGround=rec;this._astraGroundRamp=spec;return true;
 }
 frameGroundChapter(){const q=astraGroundChapter(this.m),rec=this._astraGround;if(!q||!rec||this.crewDeck?.active)return;
  const pilot=this.activeAstra()&&this._astraPilotVisual,view=pilot?pilot.space:this._carrierView?.bg,root=pilot?pilot.root:this._carrierView?.deck;if(!view||!root)return;
  if(this._stationSkyViews?.size)releaseStationWorld(this);
  requestGroundHorizon(this,rec);const scale=pilot ? .001 : 1;if(rec.horizon&&this.camera.far!==15000*scale){this.camera.far=15000*scale;this.camera.updateProjectionMatrix();}
  if(!this._astraGroundModule?.frameAstraGaleGround(rec,{view,camera:this.camera,scale,originM:[rec.park.x+q.offsetXZ[0],rec.park.y+q.liftM,rec.park.z+q.offsetXZ[1]],elapsedSeconds:this.m.elapsedSimulationSeconds}))return;
  installAstraLandingArt(root);setAstraLandingArt(root,{progress:q.pads,contacts:rec.park.contacts});installAstraLandingRamp(root,this._astraGroundRamp);setAstraLandingRamp(root,q.ramp||0);
  const visual=rec.presentation;if(visual)updateAstraGaleVisualShadow(rec,root,{originM:[rec.park.x+q.offsetXZ[0],rec.park.y+q.liftM,rec.park.z+q.offsetXZ[1]],scale,sun:visual.clock.direction,day:visual.clock.day,dust:visual.weather.dust||0,pads:q.pads,ramp:q.ramp||0});
  if(this.stage.host?.dataset){this.stage.host.dataset.astraGroundMode=q.mode;this.stage.host.dataset.astraGroundLift=q.liftM.toFixed(3);this.stage.host.dataset.astraGroundPads=q.pads.toFixed(3);}
  this.syncGroundHUD();
 }
 exitAstraPilot(options){if(astraLightDriveStatus(this.m)?.accepted>.012){this.onNotice('Release Shift and slow before leaving the pilot seat.');return false;}if(astraGroundChapter(this.m)&&!groundLanded(this.m)){this.onNotice('Land on verified measured terrain and fully extend the landing pads before leaving the pilot seat.');return false;}return super.exitAstraPilot(options);}
 activeAstra(){return !this.planetSurface?.active&&super.activeAstra();}
 activateBridge(){if(astraGroundChapter(this.m)&&!groundPilotSafe(this.m)){this.onNotice('Return aboard, close and retract the native ground ramp before lift.');return false;}if(this.planetSurface?.active)return false;const ok=super.activateBridge();if(ok&&astraGroundChapter(this.m))this.onNotice('Gale inspection pilot active. W/S lift, Space forward, A/D turn, Q/F strafe. Hold S over terrain to assess a landing; E aligns to the marked pad or exits when landed.');return ok;}
 precisionCommand(){return this.planetSurface?.active||astraGroundChapter(this.m)?false:super.precisionCommand();}
 travelCommand(){if(!this.planetSurface?.active&&!astraGroundChapter(this.m))return super.travelCommand();}
 spaceCommand(){if(astraGroundChapter(this.m)&&this.activeAstra()){this.onNotice('Local inspection: W/S lift, A/D turn, Space forward; hold S to assess a landing or return to the marked pad.');return;}return this.planetSurface?.active?usePlanetSurface(this):super.spaceCommand();}
 setStance(wanted){if(!this.planetSurface?.active)return super.setStance(wanted);}
 openExpeditionDialog(){if(astraGroundChapter(this.m)){this.onNotice('Orbital routes are separate from this local Mars inspection scenario.');return;}if(!this.planetSurface?.active)return super.openExpeditionDialog();}
 frame(t){if(this.overlay||globalThis.document?.hidden||!this.activeAstra?.()||!astraGroundChapter(this.m))this._astraGroundTurn=null;if(this.overlay||this.m.astraNavigation?.route||!this.activeAstra?.())clearAstraLightDrive(this.m);if(!astraGroundChapter(this.m))tickStationCourse(this,t);this.audio?.setForegroundSurvey?.(this.planetSurface?.active?this.planetSurface:null);const prior=this.stage?.lastDrawAt;const result=super.frame(t);syncAstraMotionBlur(this,prior);syncAstraLightStreaks(this,prior);return result;}
 stepSimulation(input,dt){
  if(this.planetSurface?.active)return stepPlanetSurface(this,input,dt);
  const ground=astraGroundChapter(this.m);this._groundCrewDeltaX=0;if(ground&&this.activeAstra()){if(!this.overlay&&!globalThis.document?.hidden&&!this.disposed&&this._astraGround&&this._carrierView?.deck){this._astraGroundTurn??={rate:0};const motion=stepAstraGroundChapter(this.m,input,dt,{authorized:true,turnState:this._astraGroundTurn,paceFactor:Math.min(10,astraDriveGear(this.m)||1),resolveLanding:(pose,lift)=>surfaceGroundLandingPlan(this,pose,lift)});this._groundLandingStatus=motion?.landingStatus||null;this._astraGroundSpeed=Math.hypot(motion?.speedGameMps||0,motion?.horizontalMps||0);if(motion){this.m.elapsedSimulationSeconds+=dt*LOCAL_SPACE.clockRate;this.m.solIndex=1+Math.floor(this.m.elapsedSimulationSeconds/SOLAR_DAY_SECONDS.mars);}}else this._astraGroundTurn=null;return null;}
  this._astraGroundTurn=null;
  if(ground&&this._astraGround){updateGroundHatch(this.m,dt);if(ground.crewXZ||(groundPortalAt(this.m)&&groundHatchReady(this.m))){const e=stepCarrierVisit(this.m,{...input,forward:0,right:0},dt);const motion=groundCrewMotion(this.m,input,dt,this._astraGround,this._astraGroundRamp);this._carrierSpeed=(motion?.distance||0)/dt;this._carrierDistance=motion?.distance||0;this._groundCrewDeltaX=motion?.rampDeltaX||0;if(this._deckAudioFrame&&motion?.surfaceKind){
    const a=this._deckAudioFrame;if(a.galeKind!==motion.surfaceKind){a.galeKind=motion.surfaceKind;a.distanceM=0;a.galeRampTravelM=0;a.galeRampDeltaX=0;}
    a.distanceM+=motion.distance||0;a.galeRampTravelM+=Math.abs(motion.rampDeltaX||0);a.galeRampDeltaX+=motion.rampDeltaX||0;
   }return e;}}
  if(!ground)stationFlight(this.m);
  if(this.crewDeck?.active){
   // Crew compartments share the native fixed simulation tick and controls.
   // Keep the bridge anchor still while its doors and mission clock advance.
   const event=stepCarrierVisit(this.m,{...input,forward:0,right:0},dt);
   const motion=this.crewDeck.step(input,dt);
   if(this._deckAudioFrame)this._deckAudioFrame.distanceM+=motion?.distanceM||0;
   return event;
  }
  const before=ground?null:stationStepSnapshot(this);const result=super.stepSimulation(input,dt);if(!ground)finishStationStep(this,before,dt,input,{lightDrive:true});this.stepPassage?.(dt,input);return result;
 }
 groundCrewPose(){return groundCrewPose(this.m,this._astraGround,this._astraGroundRamp);}
 groundCrewFloor(x,z){return groundCrewFloor(this.m,this._astraGround,this._astraGroundRamp,x,z);}
  activeScene(){return this.planetSurface?.active?this.planetSurface.scene:this.crewDeck?.active?this.crewDeck.scene:super.activeScene();}
 specialAtlasContext(){if(this.crewDeck?.active&&this.crewDeck.mapContext)return this.crewDeck.mapContext();const ground=astraGroundChapter(this.m);if(ground){if(ground.crewXZ||this.activeAstra())return{localLabel:'Gale terrain',description:ground.crewXZ?'Measured Gale exterior walking chart; X/Z ±'+GROUND_CREW_EXTENT_M+' m, separate astronomical reference atlas.':'Measured local pad and bounded game inspection, separate astronomical reference atlas.'};return null;}return planetSurfaceMapContext(this)||stationMapContext(this)||super.specialAtlasContext?.()||null;}
 updateWaypoint(){if(this.crewDeck?.active&&this.crewDeck.updateMapUI){if(!this.atlasBridge?.active){clearStationMapUI();hideGroundMarkerUI(this);this.crewDeck.updateMapUI();}this.atlasBridge?.refreshContext?.();return;}const ground=astraGroundChapter(this.m);if(ground&&(this.activeAstra()||ground.crewXZ)&&this.atlasBridge?.active){hideGroundMarkerUI(this);return;}if(ground&&(this.activeAstra()||ground.crewXZ)&&!this.atlasBridge?.active){clearStationMapUI();const title=$('map-title'),sub=$('map-subtitle'),label=$('waypoint-label');if(title){const day=this._astraGround?.presentation?.clock?.day;title.textContent='Gale '+(day===0?'night':Number.isFinite(day)&&day<1?'twilight':'daylight')+' · measured local terrain';}if(sub)sub.textContent=ground.crewXZ?'EXTERIOR SOURCE WALK · ±'+GROUND_CREW_EXTENT_M+' M X/Z · '+2*GROUND_CREW_EXTENT_M+'×'+2*GROUND_CREW_EXTENT_M+' M':'LOCAL SOURCE CHART · '+GROUND_CHAPTER.maxOffsetM+' M FLIGHT RADIUS';const ramp=this._astraGroundRamp;if(label)label.textContent=(ground.crewXZ?'Measured Gale local crop · X/Z ±'+GROUND_CREW_EXTENT_M+' m walk boundary'+(ramp?' · rear ramp foot X'+ramp.lowerX+' Z'+ramp.centerZ:'')+' · no walk beyond this chapter':groundFlightLimits(ground)?.rebased?'Gold ring: current pad (local X0 Z0) · Gold square: original pad · Solid original limit / dashed current limit: stay inside both '+GROUND_CHAPTER.maxOffsetM+' m rings · White arrow: heading · Cyan diamond: reference · +X right / +Z down':'Gold ring: pad X0 Z0 · White arrow: Astra heading · Cyan diamond: reference · +X right / +Z down · '+GROUND_CHAPTER.maxOffsetM+' m inspection radius; no orbital route')+(this._astraGround?.horizon?' · Distant MOLA/CTX horizon visual only, not walkable.':'');updateGroundMarkerUI(this);return;}hideGroundMarkerUI(this);const model=ground?null:stationMapContext(this);if(!model)clearStationMapUI();if(applyPlanetSurfaceMapUI(this,{local:true})){this.atlasBridge?.refreshContext?.();return;}const result=super.updateWaypoint();if(model){applyStationMapUI(this,model);this.atlasBridge?.refreshContext?.();}return result;}
 map(canvas,large){const ground=astraGroundChapter(this.m);if(!large){if(!ground&&updateCompactStationChart(this,canvas))return true;clearCompactStationChart(this);}if(ground&&(this.activeAstra()||ground.crewXZ)&&!this.atlasBridge?.active){if(large)this.updateWaypoint();return drawAstraGroundMap(canvas,this._astraGround,ground,this._astraGroundRamp);}const model=large&&!this.atlasBridge?.active&&!ground?stationMapContext(this):null;if(large&&!model&&!this.atlasBridge?.active)clearStationMapUI();if(this.planetSurface?.active){if(large)applyPlanetSurfaceMapUI(this,{local:true});return surfaceMap(this,canvas);}if(this.crewDeck?.active)return this.crewDeck.map(canvas,large);if(model){applyStationMapUI(this,model);return drawStationMap(canvas,model);}return super.map(canvas,large);}
 input(){const base=super.input();const active=this.m.carrierVisit?.mode==='hover-flight'&&!this.overlay&&!document.hidden&&!!this._carrierView?.hover;return {...base,hoverBoost:!!active&&this.keys.has('KeyB')};}
 cameraFrame(t=0,input=this.input()){
  if(this.overlay||document.hidden||!astraGroundChapter(this.m)?.crewXZ)this._groundCrewDeltaX=0;
  // The fixed simulation can accept several steps per render frame. Give the
  // visible source rig the same accumulated, final-surface travel as audio.
  // Non-render or blocked ticks must not replay a stale stride.
  const groundFrame=this._deckAudioFrame;
  if(groundFrame&&!this.overlay&&!document.hidden&&(groundFrame.galeKind||astraGroundChapter(this.m)?.crewXZ)){
   const consumed=groundFrame.galeRigConsumed===true;groundFrame.galeRigConsumed=true;
   this._carrierDistance=consumed?0:groundFrame.distanceM||0;
   this._carrierSpeed=this._carrierDistance/Math.max(.001,this.frameDt||0);
   this._groundCrewDeltaX=consumed?0:groundFrame.galeRampDeltaX||0;
  }
  this.audio?.setForegroundSurvey?.(this.planetSurface?.active?this.planetSurface:null);
  if(this.planetSurface?.active){framePlanetSurface(this);surfaceInstrument(this);frameStationWorld(this);syncAstraDisplaySelector(this);return;}
  if(this.m.astraFlight?.cruiseHold&&(!this.activeAstra?.()||!this._carrierView?.deck||this.overlay||document.hidden))setAstraCruiseHold(this.m,false);
  const h=this.m.carrierVisit?.hover;if(h&&(this.m.carrierVisit.mode!=='hover-flight'||!this._carrierView?.hover||!this.keys.has('KeyB')||this.overlay||document.hidden))h.boost=false;
  if(this.crewDeck?.active){
   this.initCarrier();
   if(!this._carrierView&&!this._carrierLoad&&!this._carrierError)this.loadCarrier().then(v=>{if(v&&!this.disposed){this.cameraFrame();this.updateHUD();}});
   this.crewDeck.frame(t,input);this.writeOwnerHUD();
   if(astraGroundChapter(this.m))this.frameGroundChapter();else frameStationWorld(this); // inactive physical sky only: suspend source textures after the existing grace
   if(this.root?.dataset)this.root.dataset.bridgeDisplay='';syncAstraDisplaySelector(this);
   return;
  }
  const result=super.cameraFrame(t,input);this._groundCrewDeltaX=0;if(astraGroundChapter(this.m))this.frameGroundChapter();else frameStationWorld(this);if(this.root?.dataset)this.root.dataset.bridgeDisplay=this._astraDisplayFocus||'';syncAstraDisplaySelector(this);return result;
 }
 bind(){super.bind();bindGroundMarkerUI(this);const hull=$('gale-hull-angle');if(hull)this.listen(hull,'change',()=>{if(!setGaleHullAngle(this,hull.value)){syncGaleHullAngle(this);this.stage.host.focus?.({preventScroll:true});}});const galeCloseup=$('gale-hirise-closeup');if(galeCloseup)this.listen(galeCloseup,'click',()=>{if(ctxGroundOffer(this,{site:GALE_HIRISE_GROUND_SITE}))return deployPlanetSurface(this,'mars',{site:GALE_HIRISE_GROUND_SITE});});const closeup=$('jezero-hirise-closeup');if(closeup)this.listen(closeup,'click',()=>{if(ctxGroundOffer(this,{site:JEZERO_HIRISE_GROUND_SITE}))return deployPlanetSurface(this,'mars',{site:JEZERO_HIRISE_GROUND_SITE});});this.listen(document,'visibilitychange',()=>{this._astraCourseClock=null;if(document.hidden){this._astraGroundTurn=null;clearStationOpticalView(this);clearAstraLightDrive(this.m);resetAstraLightStreaks(this);cancelAstraExteriorIntent(this);}});bindTerminal(this);bindDecks(this);bindPassage(this);const display=$('astra-display-select');if(display)this.listen(display,'change',()=>{if(cancelAstraExteriorIntent(this))this.syncMobileCommands();});bindAstraDisplayInspection(this);const speed=$('astra-speed-select'),cruise=$('astra-cruise-hold'),minus=$('astra-drive-minus'),plus=$('astra-drive-plus');const drive=direction=>{if(this.disposed||this.overlay||this.planetSurface?.active||document.hidden||!this.activeAstra?.()||!this._carrierView?.deck)return false;const ground=!!astraGroundChapter(this.m),gear=changeAstraDriveGear(this.m,direction,{ground});if(!gear)return false;this.updateHUD();this.stage?.host?.focus?.({preventScroll:true});return true;};if(minus)this.listen(minus,'click',()=>drive(-1));if(plus)this.listen(plus,'click',()=>drive(1));this.listen(document,'keydown',e=>{if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target?.isContentEditable||e.target?.matches?.('input,select,textarea,button'))return;const direction=['Equal','NumpadAdd'].includes(e.code)?1:['Minus','NumpadSubtract'].includes(e.code)?-1:0;if(direction&&drive(direction)){e.preventDefault();e.stopImmediatePropagation?.();}},{capture:true});if(speed)this.listen(speed,'change',()=>{if(this.overlay||astraGroundChapter(this.m)||!this.activeAstra?.()||!this._carrierView?.deck)return;selectAstraManualPace(this.m,speed.value);this.updateHUD();});const toggle=()=>{if(this.overlay||astraGroundChapter(this.m)||!this.activeAstra?.()||!this._carrierView?.deck)return;setAstraCruiseHold(this.m,!this.m.astraFlight.cruiseHold);this.updateHUD();};if(cruise)this.listen(cruise,'click',toggle);this.listen(document,'keydown',e=>{if(e.code!=='KeyV'||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target?.matches?.('input,select,textarea,button')||this.overlay||!this.activeAstra?.())return;e.preventDefault();e.stopImmediatePropagation?.();toggle();},{capture:true});const view=$('mobile-view-control'),light=$('mobile-cabin-light');if(view)this.listen(view,'click',()=>{if(!view.disabled)requestGameView(this);});const sky=$('astra-frame-sky');if(sky)this.listen(sky,'click',()=>{if(sky.hidden||sky.disabled||!canReframeStationExteriorContact(this))return;clearStationOpticalView(this);const contact=reframeStationExteriorContact(this);if(contact){this.cameraFrame();this.updateHUD();this.onNotice('SKY · actual angular-size contact · '+stationTrackingSummary(this));this.stage.host.focus?.({preventScroll:true});}});const skySelect=$('astra-sky-select');if(skySelect)this.listen(skySelect,'change',()=>{if(skySelect.hidden||skySelect.disabled)return;const contact=frameStationSkyContact(this,skySelect.value);if(contact){this.cameraFrame();this.updateHUD();this.onNotice('SKY · camera only · '+stationTrackingSummary(this));this.stage.host.focus?.({preventScroll:true});}else this.syncMobileCommands();});const optic=$('astra-optical-view');if(optic)this.listen(optic,'click',()=>{if(optic.hidden||optic.disabled)return;const result=toggleStationOpticalView(this);if(result){this.cameraFrame();this.updateHUD();this.onNotice(result.closed?'Normal exterior view · true angular scale':'OPTICAL OBSERVATION · '+result.zoom+'× magnification · camera only · movement exits');this.stage.host.focus?.({preventScroll:true});}});const deep=$('astra-optical-deep');if(deep)this.listen(deep,'click',()=>{if(deep.hidden||deep.disabled)return;const result=toggleStationDeepOpticalView(this);if(result){this.cameraFrame();this.updateHUD();this.onNotice((result.deep?'DEEP OPTICS':'STANDARD OPTICS')+' · '+result.zoom+'× camera-only magnification');this.stage.host.focus?.({preventScroll:true});}});const inspect=$('astra-inspection-open');if(inspect)this.listen(inspect,'click',()=>{if(!inspect.hidden&&this.settings.camera==='third-person'&&astraViewAvailable(this)&&canStationInspection(this))this.openFlightDesk?.({inspection:true});});
  this.listen(document,'keydown',e=>{if(e.code!=='KeyX'||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target?.isContentEditable||e.target?.matches?.('input,select,textarea')||!gameViewAvailable(this))return;e.preventDefault();e.stopImmediatePropagation?.();requestGameView(this);},{capture:true});
  if(light)this.listen(light,'click',()=>{if(this.overlay||!mobile()||this.disposed||light.hidden)return;activatePilotInstrument(this,'light');this.updateHUD();});
 }
 use(){
  if(cancelAstraExteriorIntent(this))this.syncMobileCommands();
  if(this.planetSurface?.active)return usePlanetSurface(this);
  const ctxEntry=ctxGroundOffer(this);if(ctxEntry)return deployPlanetSurface(this,'mars',{site:ctxEntry.siteId});
  const ground=astraGroundChapter(this.m);if(ground&&!this.overlay&&this.activeAstra()&&!groundLanded(this.m)){if(beginGroundPadAlign(this.m,{authorized:true})){this.onNotice('Aligning with the marked local game landing pad. Movement cancels alignment.');this.updateHUD();}else this.onNotice('Hold S at the desired measured location to assess a landing, or return to the marked pad to align.');return;}if(ground&&!this.overlay&&!this.activeAstra()&&this._astraGround){if(ground.crewXZ){this.onNotice('Walk up the same deployed ramp to return aboard.');return;}if(groundPortalAt(this.m)){if(toggleGroundHatch(this.m)){this.onNotice(ground.hatchOpen?'Opening the native rear hatch and deploying the source-fit ramp.':'Retracting the ramp and sealing the native rear hatch.');this.updateHUD();return;}}}
  if(this.crewDeck?.active)return this.crewDeck.use();
  if(!this.overlay&&atNavDesk(this))return this.openFlightDesk();
  return super.use();
 }
 // Ownership labels are refreshed by cameraFrame between periodic HUD
 // updates. The reachable desk must remain the final interaction owner there.
 writeOwnerHUD(){super.writeOwnerHUD();if(this.planetSurface?.active)surfaceInstrument(this);else if(this.crewDeck?.active)this.crewDeck.hud();else{this.syncNavDeskPrompt();syncCtxGroundPrompt(this);}syncHiriseGroundPrompt(this);syncGaleHiriseGroundPrompt(this);if(astraGroundChapter(this.m))this.syncGroundHUD();if(this.crewDeck?.active)this.syncViewHint();}
 syncViewHint(){const c=$('world-controls');if(c){const text=c.textContent.replace(/ · X view/g,'').replace(' · FPP / TPP in Options',''),next=text+(gameViewAvailable(this)?' · X view':'');if(c.textContent!==next)c.textContent=next;}}
 syncNavDeskPrompt(){
  if(this.disposed||this.overlay||this.crewDeck?.active||!atNavDesk(this)||isPlanetExpedition(this.m)||moonSortieActive(this.m))return;
  const action=$('world-interact'),label=$('interaction-text');
  if(action){action.hidden=false;action.disabled=false;action.setAttribute('aria-label','Use navigation desk');}
  if(label)label.textContent='E · Use navigation desk';
 }
 // Presentation follows the physical scene, not whether its map is open.
 // Clearing bridgeView during an overlay exposed the inherited flight panel
 // (including Surveyor return) behind the crew map. Hide the non-owner
 // controls semantically too, including a button moved to the mobile rail.
 syncBridgePresentation(){
  const v=this.m.carrierVisit;
  const aboard=!this.planetSurface?.active&&isCarrierVisit(this.m)&&v.mode==='carrier'&&!isPlanetExpedition(this.m)&&!moonSortieActive(this.m);
  const view=aboard?(this.activeAstra?.()?'pilot':'walk'):'';
  if(this.root?.dataset)this.root.dataset.bridgeView=view;
  if(view==='walk')for(const id of ['flight-telemetry','local-space-button','expedition-open']){const el=$(id);if(el)el.hidden=true;}
  return aboard;
 }
 updateHUD(){clearAstraExteriorReadout(this);resetAstraPilotHUD(this);super.updateHUD();applyAstraPilotHUD(this);this.syncAstraGameControls();
  const aboard=this.syncBridgePresentation();
  if(!astraGroundChapter(this.m))applyAstraExteriorReadout(this,aboard,$);
  if(this.planetSurface?.active)surfaceInstrument(this);else if(this.crewDeck?.active)this.crewDeck.hud();else{this.syncNavDeskPrompt();syncCtxGroundPrompt(this);}syncHiriseGroundPrompt(this);syncGaleHiriseGroundPrompt(this);this.syncGroundHUD();this.syncMobileCommands();this.syncViewHint();syncAstraDisplaySelector(this);
 }

 syncGroundHUD(){
  const q=astraGroundChapter(this.m),r=this._astraGround,active=this.activeAstra();if(!q||!r){if(this.root?.dataset)delete this.root.dataset.groundInspection;this.syncGroundTouchPresentation('');return;}
  const mode=active?'pilot':q.crewXZ?'outside':'walk';this.root.dataset.groundInspection=mode;const localWarning=$('astra-warning-live');if(localWarning?.textContent)localWarning.textContent='';this.syncGroundTouchPresentation(mode);this.syncAstraDriveGear();
  for(const id of ['astra-speed-control','astra-cruise-hold','expedition-open','expedition-survey','expedition-site','moon-sortie-start','local-space-button','precision-mode-button','travel-mode-button','local-space-phase','local-space-progress']){const el=$(id);if(el)el.hidden=true;}
  const set=(id,v)=>{const el=$(id);if(el&&el.textContent!==v)el.textContent=v;},attr=(id,key,val)=>{const el=$(id);if(el&&el.getAttribute(key)!==val)el.setAttribute(key,val);};
  const tele=$('flight-telemetry');if(tele)tele.hidden=!active;
  const crew=!!this.crewDeck?.active,map=$('world-map');if(map)map.hidden=false;set('radar-caption',active||q.crewXZ?'GALE MAP':crew?'CREW DECK PLAN':'DECK MAP');attr('world-map','aria-label',active||q.crewXZ?'Expand measured Gale local game map':crew?'Expand current Astra crew deck plan':'Expand native Astra deck map');
  const signed=(v,n=2)=>{const f=Number(v.toFixed(n));return (f>=0?'+':'−')+Math.abs(f).toFixed(n);},deg=q.heading*180/Math.PI,dist=Math.hypot(...q.offsetXZ),landed=groundLanded(this.m),aligned=groundPadAligned(q),canAlign=groundCanAlign(this.m)&&!q.aligning;
  // The separate crew-room camera intentionally skips outdoor framing. Read
  // current simulated external conditions without touching the terrain/sky.
  const environment=crew?this._astraGroundModule?.sampleAstraGaleEnvironment(r,{originM:[r.park.x+q.offsetXZ[0],r.park.y+q.liftM,r.park.z+q.offsetXZ[1]],elapsedSeconds:this.m.elapsedSimulationSeconds}):r.presentation;
  if(environment){const {clock,weather}=environment,hh=Math.floor(clock.hour),mm=Math.floor((clock.hour-hh)*60);set('weather-reading',(crew?'GALE OUTSIDE MODEL ':'GALE ')+String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')+' · '+Math.round(weather.temperatureK)+' K · '+Math.round(weather.pressurePa)+' Pa');attr('weather-reading','title','Representative modeled external Gale conditions at carrier origin; not cabin measurements or live observed weather');}
  else if(crew){set('weather-reading','GALE OUTSIDE MODEL · unavailable');attr('weather-reading','title','External environment model unavailable; no cabin measurement');}
  if(active){
   set('coordinates','X '+signed(r.park.x+q.offsetXZ[0])+' m · Z '+signed(r.park.z+q.offsetXZ[1])+' m · HDG '+signed(deg,1)+'°');
   attr('coordinates','title','Absolute Gale game X/Z metres; heading 0° points along +X');
   set('flight-tag','ASTRA · GALE');set('flight-alt',q.liftM.toFixed(2)+' m');attr('flight-alt','title','Live game lift above the parked reference, not altitude above varying terrain');
   set('flight-speed',Math.abs(this._astraGroundSpeed||0).toFixed(2)+' m/s');attr('flight-speed','title','Actual local game speed magnitude');
   set('flight-mode',(landed?'LANDED':q.aligning?'ALIGNING':aligned?'PAD ALIGNED':'LOCAL LIFT')+' · PADS '+Math.round(q.pads*100)+'%');
   const cue=groundPadReturnCue(q),limits=groundFlightLimits(q),rebased=limits?.rebased,padName=rebased?'current landing site':'marked pad';
   const padCue=rebased?(cue?.label||'Pad').replace(/^Pad\b/,'Current pad'):(cue?.label||'Pad');
   const range=dist.toFixed(2)+' m · '+padCue+' · '+(rebased?'Original '+limits.originalM.toFixed(2)+'/'+GROUND_CHAPTER.maxOffsetM+' m':GROUND_CHAPTER.maxOffsetM+' m radius');
   const nearEdge=limits&&limits.remainingM<=1.05; // one 10× fixed game step at the edge
   const boundary=nearEdge?' · Boundary: '+(rebased&&limits.limiting!=='both'?(limits.limiting==='original'?'original pad limit; ':'current pad limit; '):'')+'turn inward':'';
   const landingStatus=this._groundLandingStatus;const detail=landed?'W lift · '+(rebased?'Current pad · Original '+limits.originalM.toFixed(2)+' m · ':'')+GROUND_CHAPTER.maxOffsetM+' m inspection radius · Leave seat with E':q.aligning?'Alignment in progress · Input cancels':aligned?'Hold S to land · Pads deploy automatically':canAlign?'E aligns to '+padName+' · Then hold S':landingStatus==='align-heading'?'Hold S · Aligning to native docking heading':range+(landingStatus==='blocked'?' · Landing unsafe here':' · Hold S to assess a landing')+boundary;
   set('objective',landed?(rebased?'Parked at measured landing site':'Parked at Gale pad'):q.aligning?'Aligning to '+padName:aligned?(rebased?'Ready for current site descent':'Ready for pad descent'):canAlign?'Alignment available':landingStatus==='blocked'?'Landing site not verified':landingStatus==='align-heading'?'Aligning for terrain landing':'Hold S to assess local landing');
   set('objective-distance',detail);set('world-controls','W/S lift · Space forward · A/D turn · Q/F strafe · M map · X view');
   const b=$('world-interact');if(b){b.hidden=false;b.disabled=(!landed&&!canAlign)||!!this.overlay;b.setAttribute('aria-label',landed?'Leave pilot station':q.aligning?'Alignment in progress':canAlign?'Align to '+padName:aligned?'Hold S to land at '+padName:'Hold S to assess local landing');b.setAttribute('title',landed?'Exit at the landed station.':aligned?'Hold S to descend; the native pads deploy.':'Hold S to assess terrain, or manually approach within 1.00 m and 10.3° of the '+padName+' and E aligns.');}
   set('interaction-text',landed?'E · Leave pilot station':q.aligning?'Aligning · Input cancels':canAlign?'E · Align to '+padName:aligned?(rebased?'Hold S · Land at current site':'Hold S · Land at pad'):landingStatus==='blocked'?padCue+' · Unsafe local landing':landingStatus==='align-heading'?'Hold S · Aligning heading':nearEdge?'Boundary: turn inward · '+padCue:padCue+' · Hold S to assess terrain');
   attr('world-host','aria-label','Astra Mars local inspection. W/S lift, Space forward, A/D turn, Q/F strafe, E align or exit, M map, X view.');attr('world-host','aria-description','Measured Gale local game scene. Hold S to assess measured support and orient for landing. The current verified pad permits E alignment; the original Gale pad remains marked on the chart. No orbital route.'+(r.horizon?' Distant horizon is visual only and not walkable.':''));
  }else if(q.crewXZ){
   const pose=this.groundCrewPose();set('coordinates','X '+signed(q.crewXZ[0])+' m · Z '+signed(q.crewXZ[1])+' m');attr('coordinates','title','Actual walking position on measured Gale local game chart'+(pose?' · floor '+(pose.y+r.park.y).toFixed(2)+' m above source datum':''));
   const b=$('world-interact');if(b)b.hidden=true;set('interaction-text','Walk the physical ramp to return aboard');set('objective','Measured Gale · exterior walk');const ramp=this._astraGroundRamp;set('objective-distance','Return aboard via the open rear ramp'+(ramp&&[ramp.lowerX,ramp.centerZ].every(Number.isFinite)?' · '+Math.hypot(q.crewXZ[0]-ramp.lowerX,q.crewXZ[1]-ramp.centerZ).toFixed(0)+' m straight-line to ramp foot':''));set('world-controls','WASD walk · M map · X view');attr('world-host','aria-label','Measured Gale exterior walk. WASD or joystick moves, drag to look, M local map, X view. Return aboard through the physical rear ramp.');attr('world-host','aria-description','Local Mars game survey. The actual native Astra rear access ramp connects the terrain and dock.'+(r.horizon?' Distant horizon is visual only and not walkable.':''));
  }else{
   const c=this.m.carrierVisit;set('coordinates',this.crewDeck?.active?'CREW DECK · ASTRA PARKED':'DECK X '+signed(c?.x||0)+' m · Z '+signed(c?.z||0)+' m');attr('coordinates','title','Current native ship-local deck position; exit ramp at X−34.70 Z−4.50');
   if(groundPortalAt(this.m)){const b=$('world-interact');if(b){b.hidden=false;b.disabled=!!this.overlay;b.setAttribute('aria-label',q.hatchOpen?'Retract access ramp':'Open rear access ramp');b.setAttribute('title',q.hatchOpen?'Retract the native ramp once back aboard':'Deploy the real ramp through the rear dock');}set('objective','Rear port dock aisle');set('objective-distance',q.hatchOpen?(groundHatchReady(this.m)?'Ramp deployed · Walk down to terrain':'Opening hatch and ramp'):'E opens the rear ramp');set('interaction-text',q.hatchOpen?(groundHatchReady(this.m)?'E · Retract ramp / walk down':'E · Retract ramp (opening)'):'E · Open rear access ramp');}
   else if(!this.crewDeck?.active){set('objective-distance','Open 3 corridor hatches · Rear port ramp X−34.7 Z−4.5');}
   set('world-controls','WASD walk · E interact · M map · X view');
  }
 }

 // Ground inspection has no boost, and its external walking has neither
 // jump nor sprint motion. Release only the hidden touch pointer owners;
 // real keyboard keys and all other active input owners stay independent.
 syncGroundTouchPresentation(mode){
  this._groundTouchOverrides??=new Map();
  for(const [code,wanted] of [['ShiftLeft',mode==='pilot'||mode==='outside'?'hidden':''],['Space',mode==='outside'?'hidden':mode==='pilot'?'Hold forward local flight':'']]){
   const b=this.root.querySelector?.(`[data-hold="${code}"]`);if(!b)continue;let old=this._groundTouchOverrides.get(code);
   if(old&&old.wanted!==wanted){if(old.wanted==='hidden')b.disabled=old.disabled;else if(b.getAttribute('aria-label')===old.wanted)b.setAttribute('aria-label',old.label);this._groundTouchOverrides.delete(code);old=null;}
   if(!wanted)continue;
   if(!old){old={wanted,disabled:b.disabled,label:b.getAttribute('aria-label')};this._groundTouchOverrides.set(code,old);}
   if(wanted==='hidden'){
    // Parent may re-expose its orbital controls on each inherited HUD pass.
    // Clear held touch handles before hiding, never orphan a pointer ID.
    for(const [id,held]of this.holdPointers||[])if(held.b===b){this.holdPointers.delete(id);try{b.releasePointerCapture(id);}catch{}}
    if(!this.keyboardKeys?.has(code))this.keys.delete(code);b.classList.remove('held');b.hidden=true;b.disabled=true;
   }else if(b.getAttribute('aria-label')!==wanted)b.setAttribute('aria-label',wanted);
  }
 }

 syncAstraDriveGear(){const q=!!astraGroundChapter(this.m),active=!!this.activeAstra?.()&&!!this._carrierView?.deck&&!this.overlay&&!this.disposed&&!this.planetSurface?.active,gear=astraDriveGear(this.m)||1,max=q?10:ASTRA_DRIVE_MAX,group=$('astra-drive-gear'),minus=$('astra-drive-minus'),plus=$('astra-drive-plus'),readout=$('astra-drive-factor'),blocked=!active||!q&&!!this.m.astraNavigation?.route;if(group)group.hidden=!active;if(minus)minus.disabled=blocked||gear<=1;if(plus)plus.disabled=blocked||gear>=max;if(readout&&readout.textContent!==gear.toLocaleString('en-US')+'×')readout.textContent=gear.toLocaleString('en-US')+'×';}
 syncAstraGameControls(){this.syncAstraDriveGear();const pilot=!!this.activeAstra?.()&&!!this._carrierView?.deck,active=pilot&&!this.overlay,select=$('astra-speed-select'),label=$('astra-speed-control'),hold=$('astra-cruise-hold'),weather=$('weather-reading'),mode=$('flight-mode'),q=this.m.astraFlight;if(label)label.hidden=!active;if(select){const pace=astraManualPace(this.m);if(active&&select.value!==pace)select.value=pace;select.disabled=!active||!!this.m.astraNavigation?.route;}if(hold){hold.hidden=!active;hold.disabled=!active||!(q?.energyPercent>0);hold.textContent=q?.cruiseHold?'CRUISE HOLD · ON · V':'CRUISE HOLD · OFF · V';hold.setAttribute('title','V toggles forward game cruise hold. Any manual movement input cancels.');hold.setAttribute('aria-pressed',String(!!q?.cruiseHold));hold.setAttribute('aria-label',q?.cruiseHold?'Release Astra game cruise hold':'Maintain Astra forward game cruise; manual input cancels');}if(active&&q?.cruiseHold&&mode)mode.textContent='ASTRA · CRUISE HOLD';const localGround=!!astraGroundChapter(this.m),actualWarning=!localGround&&pilot&&gameAtmosphereWarning(this.m),warning=active&&actualWarning,live=$('astra-warning-live');if(live){const state=localGround?'':actualWarning?'edge':pilot&&this._astraWarningAnnounced==='edge'?'cleared':pilot?this._astraWarningAnnounced||'':'';if(state!==this._astraWarningAnnounced){this._astraWarningAnnounced=state;live.textContent=state==='edge'?actualWarning.message:state==='cleared'?'Astra game atmosphere edge warning cleared.':'';}}if(weather){if(warning){weather.textContent=warning.label+' · fictional scene guard';weather.setAttribute('title',warning.message);weather.dataset.astraGameWarning='true';}else if(weather.dataset.astraGameWarning){delete weather.dataset.astraGameWarning;weather.removeAttribute('title');}}}

 syncMobileCommands(){
  if(this._stationOptics&&(!astraViewAvailable(this)||this.settings.camera!=='third-person'||astraGroundChapter(this.m)))clearStationOpticalView(this);syncGaleHullAngle(this);const rail=$('mobile-command-rail'),actions=$('mobile-command-actions');if(!rail||!actions)return;const enabled=mobile()&&!this.disposed&&!this.overlay;this._mobileOrigins??=new Map();const sky=$('astra-frame-sky');if(sky){sky.hidden=!canReframeStationExteriorContact(this);sky.disabled=sky.hidden;const name=sky.hidden?null:stationReframeContactName(this);const label=name?'SHOW '+name.toUpperCase():'SHOW BODY';if(sky.textContent!==label)sky.textContent=label;const aria=name?'Show '+name+' at its real angular size, camera only':'Frame the chosen exterior sky contact, camera only';if(sky.getAttribute('aria-label')!==aria)sky.setAttribute('aria-label',aria);}const selector=$('astra-sky-select');if(selector){const choices=stationSkyContactOptions(this),key=choices.map(x=>x.id).join('|');selector.hidden=!choices.length;selector.disabled=selector.hidden;if(choices.length&&selector.dataset.contacts!==key){const auto=document.createElement('option');auto.value='';auto.textContent='SKY · AUTO';const options=choices.map(c=>{const option=document.createElement('option');option.value=c.id;option.textContent=c.label;return option;});selector.replaceChildren(auto,...options);selector.dataset.contacts=key;}const id=this._stationViewTarget;const chosen=choices.some(c=>c.id===id)?id:'';if(selector.value!==chosen)selector.value=chosen;}syncAstraSkySourceCaption(this,$('astra-optical-caption'));const optic=$('astra-optical-view');if(optic){const o=this._stationOptics;optic.hidden=!o&&!canStationOpticalView(this);optic.disabled=optic.hidden;optic.textContent=o?'EXIT OPTICS · '+o.zoom+'×':'OPTICAL INSPECT';optic.setAttribute('aria-label',o?'Exit '+o.zoom+' times magnified optical observation':'Inspect current sky contact with explicit optical magnification');}const deep=$('astra-optical-deep');if(deep){const action=stationDeepOpticalZoom(this);deep.hidden=deep.disabled=!action;if(action){const label=(action.closed?'STANDARD OPTICS · ':'DEEP OPTICS · ')+action.zoom.toLocaleString('en-US')+'×';if(deep.textContent!==label)deep.textContent=label;deep.setAttribute('aria-label',(action.closed?'Return to standard optical magnification ':'Use explicit deep camera-only magnification ')+action.zoom+' times');}}const inspect=$('astra-inspection-open');if(inspect)inspect.hidden=!(this.settings.camera==='third-person'&&astraViewAvailable(this)&&canStationInspection(this));
  for(const id of MOVABLE){const b=$(id);if(!b)continue;let record=this._mobileOrigins.get(id);if(!record||record.node!==b){record={node:b,parent:b.parentElement,next:b.nextSibling};this._mobileOrigins.set(id,record);}
   const {parent,next}=record,show=enabled&&!b.hidden&&allowed(parent);if(show&&b.parentElement!==actions)actions.appendChild(b);if(!show&&b.parentElement===actions){parent.insertBefore(b,next?.parentElement===parent?next:null);}
  }
  if(enabled){const desired=MOVABLE.map($).filter(b=>b?.parentElement===actions);for(let i=0;i<desired.length;i++){const at=actions.children[i]||null;if(at!==desired[i])actions.insertBefore(desired[i],at);}}
  const view=$('mobile-view-control'),light=$('mobile-cabin-light');if(view){const first=this.settings.camera==='first-person',reason=localCameraBlock(this);view.disabled=!!reason;view.textContent=reason?'VIEW LOCKED':first?'VIEW · FPP':'VIEW · TPP';view.setAttribute('aria-label',reason||(first?'Switch to third-person view':'Switch to first-person view'));}
  // One existing view control is shared between phone and desktop, without a
  // second listener or id. Return it to the native rail when leaving the seat.
  if(view){const astra=astraViewAvailable(this),tele=$('flight-telemetry'),ground=!!astraGroundChapter(this.m),mapBox=$('world-map')?.parentElement;
   if(astra&&!mobile()&&tele){if(view.parentElement!==tele)tele.insertBefore(view,$('astra-cruise-hold')?.parentElement===tele?$('astra-cruise-hold'):null);}
   else if(ground&&!mobile()&&mapBox&&gameViewAvailable(this)){if(view.parentElement!==mapBox)mapBox.appendChild(view);}
   else if(view.parentElement!==rail)rail.insertBefore(view,light?.parentElement===rail?light:null);
   if(astra){const first=this.settings.camera==='first-person';view.disabled=false;const pending=!!this._astraExteriorIntent;view.textContent=(pending?'LOADING · CANCEL':first?'OUTER VIEW':'COCKPIT VIEW')+(mobile()?'':' · X');view.setAttribute('aria-label',pending?'Cancel loading Astra exterior view':first?'Switch to Astra exterior view without interrupting flight':'Switch to Astra cockpit view without interrupting flight');view.setAttribute('aria-keyshortcuts','X');const c=$('world-controls');if(c&&!c.textContent.includes('X view'))c.textContent+=' · X view';}
   else if(gameViewAvailable(this)){view.setAttribute('aria-keyshortcuts','X');if(ground&&!mobile())view.textContent+=' · X';}else view.removeAttribute('aria-keyshortcuts');
  }
  if(light){const cabin=enabled&&!isRegionalObservation(this.planetSurface)&&cockpitFor(this);light.hidden=!cabin?.userData?.nativeAstraCockpit;const lit=this.m.surface.pilotPanel?.lights!==false;light.textContent=lit?'LIGHT · ON':'LIGHT · DIM';light.setAttribute('aria-label',lit?'Dim source cockpit lighting':'Restore source cockpit lighting');}
  rail.hidden=!enabled;
  const f=this.m.surface.flight,strafe=enabled&&((!!astraGroundChapter(this.m)&&!!this.activeAstra?.())||!!f?.piloting&&!f.preparing&&!f.landing&&!isLocalSpace(this.m)&&!isCarrierVisit(this.m)&&!isPlanetExpedition(this.m)&&!moonSortieActive(this.m)&&this.m.surface.travel?.mode!=='travel');
  for(const key of ['KeyQ','KeyF']){const b=this.root.querySelector?.(`[data-hold="${key}"]`);if(!b)continue;if(!strafe&&!b.hidden){for(const [pointer,hold]of this.holdPointers||[]){if(hold.b===b){this.holdPointers.delete(pointer);try{b.releasePointerCapture(pointer);}catch{}}}if(!this.keyboardKeys?.has(key))this.keys.delete(key);b.classList.remove('held');}b.hidden=!strafe;b.disabled=!strafe;}
  const controls=$('touch-controls');if(controls)controls.dataset.strafe=String(strafe);
  const boost=this.root.querySelector?.('[data-hold="KeyB"]'),hover=enabled&&this.m.carrierVisit?.mode==='hover-flight'&&!!this._carrierView?.hover;if(boost){if(!hover){for(const [pointer,hold]of this.holdPointers||[]){if(hold.b===boost){this.holdPointers.delete(pointer);try{boost.releasePointerCapture(pointer);}catch{}}}if(!this.keyboardKeys?.has('KeyB'))this.keys.delete('KeyB');boost.classList.remove('held');}boost.hidden=!hover;boost.disabled=!hover;}if(controls)controls.dataset.hoverBoost=String(hover);
 }
 release(){this._astraGroundTurn=null;clearStationOpticalView(this);cancelAstraExteriorIntent(this);this._groundMapPointer=null;this._astraDisplayFocus=null;setAstraCruiseHold(this.m,false);if(this.m?.carrierVisit?.hover)this.m.carrierVisit.hover.boost=false;return super.release();}
 look(dx,dy){if(Math.abs(dx)+Math.abs(dy)>0)clearStationOpticalView(this);if((Math.abs(dx)+Math.abs(dy)>0)&&this._astraExteriorIntent){cancelAstraExteriorIntent(this);this.syncMobileCommands();}if(this.planetSurface?.active)return lookPlanetSurface(this,dx,dy);if(this._astraDisplayFocus&&(Math.abs(dx)+Math.abs(dy)>0))this._astraDisplayFocus=null;if(this.crewDeck?.active)return this.crewDeck.look(dx,dy);const result=super.look(dx,dy);if(astraGroundChapter(this.m))syncGaleHullAngle(this);return result;}
 // Overlay changes suspend flight and hide the command bar immediately; the
 // original DOM positions are restored for desktop and pause-world teardown.
 toggle(wanted){clearStationOpticalView(this);clearAstraLightDrive(this.m);resetAstraLightStreaks(this);cancelAstraExteriorIntent(this);clearAstraExteriorReadout(this);resetAstraMotionBlur(this);this._astraDisplayFocus=null;const before=this.overlay,result=super.toggle(wanted);if((before&&before!=='navigation')||(this.overlay&&this.overlay!=='navigation')){this._astraCourseClock=null;this.last=0;this.acc=0;}this.syncBridgePresentation();this.syncMobileCommands();syncSurveyFieldReference(this);syncAstraDisplaySelector(this);return result;}
 destroy(){this._astraGroundTurn=null;clearStationOpticalView(this);const select=$('astra-sky-select');if(select){select.hidden=true;select.disabled=true;select.value='';}const optic=$('astra-optical-view');if(optic)optic.hidden=true;const deep=$('astra-optical-deep');if(deep)deep.hidden=deep.disabled=true;syncAstraSkySourceCaption(null,$('astra-optical-caption'));clearAstraLightDrive(this.m);resetAstraLightStreaks(this,{dispose:true});const gear=$('astra-drive-gear');if(gear)gear.hidden=true;const sky=$('astra-frame-sky');if(sky)sky.hidden=true;cancelAstraExteriorIntent(this);const hull=$('gale-hull-angle');if(hull){hull.hidden=true;hull.disabled=true;hull.value='';}const picker=$('astra-display-picker'),display=$('astra-display-select');if(picker)picker.hidden=true;if(display){display.disabled=true;display.value='';}hideGroundMarkerUI(this);this.syncGroundTouchPresentation('');releaseGroundHorizon(this);this._astraGroundModule?.releaseAstraGaleGround(this._astraGround);this._astraGroundModule=null;this._astraGround=null;this._astraGroundRamp=null;clearAstraExteriorReadout(this);resetAstraMotionBlur(this,{dispose:true});this._surfaceLoadToken=null;closePlanetSurface(this,true);releaseStationWorld(this);this.crewDeck?.close(null,true);if(this.root?.dataset){delete this.root.dataset.bridgeView;delete this.root.dataset.bridgeDisplay;delete this.root.dataset.groundInspection;}for(const {node,parent,next}of Array.from(this._mobileOrigins?.values()||[]).reverse()){if(node.parentElement===$('mobile-command-actions'))parent.insertBefore(node,next?.parentElement===parent?next:null);}this._mobileOrigins?.clear();const rail=$('mobile-command-rail'),view=$('mobile-view-control'),light=$('mobile-cabin-light');if(rail){if(view&&view.parentElement!==rail)rail.insertBefore(view,light?.parentElement===rail?light:null);view?.removeAttribute('aria-keyshortcuts');rail.hidden=true;}for(const key of ['KeyQ','KeyF']){const b=this.root.querySelector?.(`[data-hold="${key}"]`);if(b)b.hidden=true;}const boost=this.root.querySelector?.('[data-hold="KeyB"]');if(boost)boost.hidden=true;const controls=$('touch-controls');if(controls){delete controls.dataset.strafe;delete controls.dataset.hoverBoost;}return super.destroy();}
}
