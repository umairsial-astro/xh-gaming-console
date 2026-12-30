import {frameCeresReference,clearCeresReference} from './ceres-contact-v199.mjs';
import {faceStationTarget,canFrameStationTarget,nearbyStationCameraTarget,frameNearbyStationBody,stationTrackingSummary,startStationCourseTracking,ASTRA_INSPECTION_VIEWS,canStationInspection,frameStationInspection} from './astra-target-view-v190.mjs';
import {gameBodyCenter,gameCelestialSource} from './game-celestial-reference-v177.mjs';
import {isCarrierVisit} from './carrier-state-v124-dock.mjs';
import {bodyLocatorAvailable,bodyLocatorId,toggleBodyLocator,enableBodyLocator,clearBodyLocator} from './body-reference-marker-v221.mjs';
import {galeMarkerAvailable,galeMarkerEnabled,setGaleMarker} from './gale-survey-globe-reference-v218.mjs';
import {deployPlanetSurface,deployOvdaObservation,deployEnceladusObservation} from './planet-surface-v168.mjs';
import {selectAstraManualPace,clearAstraManualTravel,setAstraCruiseHold,toggleAstraPrecision} from './astra-pilot-state-v127.mjs';
import {pickAstraDisplay} from './astra-display-inspect-v155.mjs';

// The native bench sits opposite the pilot seat at (12, 2.3).
export function atNavDesk(w){
 const m=w.m,c=m.carrierVisit;
 return !!(!m.astraGroundChapter&&!w.planetSurface?.active&&!w.crewDeck?.active&&c?.mode==='carrier'&&isCarrierVisit(m)&&!m.astraFlight?.active&&
  w._carrierView?.deck&&c.z>=.55&&c.z<=1.65&&Math.abs(c.x-12)<=1.32);
}
export function bindTerminal(w){
 const available=()=>!w.m.astraGroundChapter&&!w.disposed&&!w.overlay&&!w.planetSurface?.active&&!w.root?.hidden&&!document.hidden&&
  !!w._carrierView?.deck&&(w.activeAstra?.()||atNavDesk(w));
 async function open({inspection=false}={}){
  if(!available())return;
  const pilot=w.activeAstra?.()?{
   scale:value=>selectAstraManualPace(w.m,value),
   precision:()=>toggleAstraPrecision(w.m),
   cruise:()=>{setAstraCruiseHold(w.m,true);w.updateHUD();},
   expedition:()=>document.getElementById('expedition-open')?.click()
  }:null;
  w.release();w.overlay='navigation';w.audio?.update(0,{paused:true});
  if(document.pointerLockElement)document.exitPointerLock?.();
  w.updateHUD();
  let close;
  const resume=()=>{
   if(close)w.handlers.signal.removeEventListener('abort',close);
   if(w.disposed||w.overlay!=='navigation')return;
   w.overlay=null;w.last=0;w.acc=0;w.release();w.updateHUD();
   w.stage.host.focus?.({preventScroll:true});
  };
  try{
   const {openNavigation}=await import('./navigation-v160.mjs');
   if(!w.disposed&&w.overlay==='navigation'){
    close=await openNavigation({mission:w.m,onClose:resume,pilot,onSurface:(id,site)=>deployPlanetSurface(w,id,site),onOvdaObservation:()=>deployOvdaObservation(w),onEnceladusObservation:()=>deployEnceladusObservation(w),worldOwned:true,bodyLocatorAvailable:id=>bodyLocatorAvailable(w,id),bodyLocatorId:()=>bodyLocatorId(w),onBodyLocatorToggle:id=>{if(id)clearCeresReference(w);toggleBodyLocator(w,id);w.cameraFrame();w.updateHUD();w.onNotice(bodyLocatorId(w)?'Dated body locator enabled · X exterior; camera and flight unchanged.':'Dated body locator hidden.');},galeMarkerAvailable:()=>galeMarkerAvailable(w),galeMarkerEnabled:()=>galeMarkerEnabled(w),onGaleMarkerToggle:()=>{setGaleMarker(w,!galeMarkerEnabled(w));w.cameraFrame();w.updateHUD();w.onNotice(galeMarkerEnabled(w)?'Gale source marker enabled; use X for exterior. Only when source region is visible.':'Gale source marker hidden.');},onCeresFrame:ref=>{if(frameCeresReference(w,ref)){clearBodyLocator(w);w.cameraFrame();w.updateHUD();w.onNotice('CERES REFERENCE · camera-only dated catalogue marker; no route changed.');}},onCeresClear:()=>clearCeresReference(w),nearbyCameraTarget:()=>nearbyStationCameraTarget(w),cameraTrackingStatus:()=>stationTrackingSummary(w),inspectionViews:ASTRA_INSPECTION_VIEWS,openInspectionPanel:inspection,canInspectionView:()=>canStationInspection(w),onInspectionView:id=>{const view=frameStationInspection(w,id);if(!view)return;w.cameraFrame();w.updateHUD();w.onNotice('ASTRA INSPECTION · '+view.label+' · camera only; current flight unchanged. Drag to orbit; N opens camera controls.');},onNearbyView:()=>{clearCeresReference(w);const view=frameNearbyStationBody(w);if(!view)return;enableBodyLocator(w,view.id);w.cameraFrame();w.updateHUD();w.onNotice('LOCAL CAMERA · '+(lookup(view.id)?.name||view.id)+' · '+Math.round(view.rangeKm).toLocaleString('en')+' km rounded game range; flight unchanged. Drag for free orbit.');},canTargetView:id=>canFrameStationTarget(w,id),onTargetView:id=>{if(!canFrameStationTarget(w,id))return;clearCeresReference(w);const view=faceStationTarget(w,Date.now(),id);if(!view)return;enableBodyLocator(w,id);w.cameraFrame();w.updateHUD();w.onNotice('TARGET VIEW · '+(lookup(id)?.name||id)+' · '+Math.round(view.rangeKm).toLocaleString('en')+' km rounded game range. Camera only; flight unchanged. X toggles view.');},getSurfaceVisualSource:id=>w._stationSkyViews?.get(w.activeScene())?.visualSource(id),onCourse:f=>{
      if(w.disposed)return;clearAstraManualTravel(w.m);w._astraCourseClock=null;const q=w.m.astraFlight;
      // Course engagement must not turn the pilot's independent seated gaze
      // across the source shoulder. Keep the exterior chase framing only.
      startStationCourseTracking(w);if(q?.active&&w._stationExteriorTracking!==false){q.cameraYaw=-Math.PI/2;q.cameraElevation=.24;}
      publishStationPose(w.m,f);w.cameraFrame();w.updateHUD();w.onNotice('AUTOPILOT ENGAGED · '+(lookup(f.target)?.name||f.target)+' · Astra is now flying in the actual game world.');
     }});
    if(typeof close==='function')w.handlers.signal.addEventListener('abort',close,{once:true});
   }
  }catch(err){console.error(err);resume();w.onNotice('Flight computer unavailable. Retry from the pilot seat.');}
 }
 w.openFlightDesk=open;
 if(w.stage?.host)w.listen(w.stage.host,'pointerdown',e=>{
  if(w._astraDisplayFocus==='MAIN'&&pickAstraDisplay(w,e,true)==='MAIN'){
   e.preventDefault();e.stopImmediatePropagation();open();
  }
 },{capture:true});
 w.listen(window,'keydown',e=>{
  if(e.code!=='KeyN'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target?.isContentEditable||e.target?.matches?.('select,input,textarea')||!available())return;
  e.preventDefault();e.stopImmediatePropagation();return open();
 });

}

// The local Mars save frame remains intact when the stellar map is closed.
// The shared simulation loop advances a committed course during bridge and
// crew walking. Actual menus suspend the same clock in both locations.
import {BODIES} from './cosmos-data-v160.mjs';
import {validFlight,step,release} from './navigation-flight-v160.mjs';
const none=new Set(),lookup=id=>BODIES.find(b=>b.id===id);
export function advanceCourse(w,input,dt){
 const f=w.m.astraNavigation;
 if(!f||w.disposed||w.root?.hidden||globalThis.document?.hidden)return;
 if((w.overlay&&w.overlay!=='navigation')||!Number.isFinite(dt)||dt<=0||!validFlight(f,lookup))return;
 const inTransit=!!f.route;
 if(inTransit&&!w.overlay&&w.activeAstra?.()&&(Math.abs(input.forward||0)>.08||Math.abs(input.right||0)>.08||input.jump||input.down||input.sprint)){
  release(f);f.velocity=[0,0,0];publishStationPose(w.m,f);w.onNotice('Stellar course cancelled by manual controls.');return;
 }
 if(!f.route&&!f.lock&&w.activeAstra?.())return;
 if((f.route||f.lock)&&w.m.astraFlight){w.m.astraFlight.velocityGameMps=[0,0,0];w.m.astraFlight.cruiseHold=false;}
 const now=Date.now();
 step(f,dt,id=>gameBodyCenter(f,id,now),none);
 publishStationPose(w.m,f,now);
 if(inTransit&&f.lock)w.onNotice('Flight computer · '+lookup(f.target).name+' · '+f.phase);
}

// One live navigation clock, independent of the console and local walking ticks.
export function publishStationPose(m,f,epoch=Date.now()){
 if(!f?.position)return;
 m.astraWorldPose={frame:'heliocentric-ecliptic-km',positionKm:f.position.slice(),velocityKmS:f.velocity.slice(),target:f.target,phase:f.phase,coveredKm:f.coveredKm||0,epochMs:epoch,autopilot:!!f.route,...(f.celestialReference?{celestialReference:gameCelestialSource(f)}:{})};
}
export function tickStationCourse(w,t){
 if(!Number.isFinite(t))return;
 // The Surveyor Mars local chapter is not registered to the native
 // heliocentric carrier scene. Keep its saved outer observer unchanged while
 // physically detached or approaching the dock; completed docking restarts the clock,
 // never banks the detached interval. Onboard crew/route/survey remain live.
 const blocked=w.disposed||w.root?.hidden||globalThis.document?.hidden||(w.overlay&&w.overlay!=='navigation')||w.m.carrierVisit?.mode==='approach'||(!isCarrierVisit(w.m)&&!w.activeAstra?.());
 if(blocked){w._astraCourseClock=null;return;}
 const prior=w._astraCourseClock;w._astraCourseClock=t;
 if(!Number.isFinite(prior)||t<=prior||!w.m.astraNavigation)return;
 let remaining=Math.min(5,(t-prior)/1000);
 const input=w.overlay?{}:w.input();
 while(remaining>1e-8){const dt=Math.min(.1,remaining);advanceCourse(w,input,dt);remaining-=dt;if(!w.m.astraNavigation?.route&&!w.m.astraNavigation?.lock&&w.activeAstra?.())break;}
}
