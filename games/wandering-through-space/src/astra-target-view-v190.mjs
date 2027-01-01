// Presentation-only directional camera aid for this fictional browser game.
// The existing game observer, source positions and heading are NOT edited.
import * as T from '../vendor/three/three.module.min.js';
import {BODIES} from './cosmos-data-v160.mjs';
import {heading} from './navigation-flight-v160.mjs';
import {gameBodyCenter} from './game-celestial-reference-v177.mjs';
import {ROSS128_VISUAL,spaceDiskBounds} from './space-view-v168.mjs';
const X=new T.Vector3(1,0,0), MIN_AUTO_RADIUS=.006, KEEP_AUTO_RADIUS=.005, SWITCH_RATIO=1.2, EXTERIOR_FOV_HALF=62*Math.PI/360;
const bodyRadius=id=>id==='ross128'?ROSS128_VISUAL.radiusKm:BODIES.find(b=>b.id===id&&!b.region)?.radiusKm;
const skyNames=new Map(BODIES.filter(b=>!b.region).map(b=>[b.id,b.name]));
export function selectedStationDirection(f,root,epoch=Date.now(),targetId=f?.target){
 if(!targetId||!Array.isArray(f.position)||!root?.quaternion)return null;
 const c=gameBodyCenter(f,targetId,epoch);
 if(!Array.isArray(c)||c.length!==3||!c.every(Number.isFinite))return null;
 const delta=new T.Vector3(...c).sub(new T.Vector3(...f.position)),rangeKm=delta.length();
 if(rangeKm<=0||!Number.isFinite(rangeKm))return null;
 const basis=new T.Quaternion().setFromUnitVectors(X,new T.Vector3(...heading(f)).normalize()).invert().premultiply(root.quaternion);
 return {direction:delta.multiplyScalar(1/rangeKm).applyQuaternion(basis),rangeKm};
}
export function faceStationTarget(world,epoch=Date.now(),targetId=world?.m?.astraNavigation?.target){
 if(world?.overlay||!world?.activeAstra?.()||!world._carrierView?.deck||!world._astraPilotVisual?.root)return null;
 const f=world.m.astraNavigation,q=world.m.astraFlight,look=selectedStationDirection(f,world._astraPilotVisual.root,epoch,targetId);
 if(!look)return null;
 if(world.requireDeferredHoverSource&&!world.requireDeferredHoverSource('navigation camera view'))return null;
 aimExterior(q,look,targetId);
 world.settings.camera='third-person';world._stationViewTarget=targetId;world._stationLocalViewId=null;world._stationExteriorTracking=true;world._stationExteriorMode='target';world._stationCameraRelative=false;
 // Neither seated look angle nor any navigation/course data is changed.
 return {rangeKm:look.rangeKm,target:targetId,yaw:q.cameraYaw,elevation:q.cameraElevation};
}
// No target preview is offered for an illustrative region, or a body that
// is not present in this mission's current dated/legacy rendered sky.
export function canFrameStationTarget(world,id){
 const controller=world?._stationSkyViews?.get(world.activeScene?.());
 return !!(!world?.disposed&&world?.activeAstra?.()&&world._carrierView?.deck&&world._astraPilotVisual?.root&&controller?.samples?.some(s=>s.id===id&&!s.visualInside));
}

// Keep the target at its genuine angular radius. Small lateral elevation
// reveals it above the hull; move the chase nearer its line of sight as its
// true diameter approaches the 62° field of view, never resize the disk.
function aimExterior(q,look,id){
 const behind=look.direction.clone().negate(),yaw=Math.atan2(behind.x,behind.z),pitch=Math.asin(T.MathUtils.clamp(behind.y,-1,1));
 const angular=Math.asin(Math.min(1,(bodyRadius(id)||0)/look.rangeKm));
 const offset=Math.max(0,Math.min(.22,EXTERIOR_FOV_HALF-angular-.035));
 q.cameraYaw=yaw;q.cameraElevation=T.MathUtils.clamp(pitch+offset,-1.45,1.45);
}
// Native chase orbit angles are relative to the ship, while the target
// camera uses scene-space angles. Convert only on an explicit user orbit.
const orbitVector=(a,e)=>new T.Vector3(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e));
const orbitAngles=v=>({yaw:Math.atan2(v.x,v.z),elevation:Math.asin(T.MathUtils.clamp(v.y,-1,1))});
const clampElevation=e=>T.MathUtils.clamp(e,-1.45,1.45);
// Source-local angles only: +X is the actual authored forward shroud, -X
// rear docking/stern, -Z port and +Z starboard. Avoid pole singularities.
export const ASTRA_INSPECTION_VIEWS=Object.freeze([
 Object.freeze({id:'forward-quarter',label:'Forward quarter · nose & wings',yaw:Math.PI*.34,elevation:.42}),
 Object.freeze({id:'aft-quarter',label:'Aft quarter · dock & lights',yaw:-Math.PI*.34,elevation:.36}),
 Object.freeze({id:'port',label:'Port side',yaw:Math.PI,elevation:.16}),
 Object.freeze({id:'starboard',label:'Starboard side',yaw:0,elevation:.16}),
 Object.freeze({id:'overhead',label:'Overhead · upper hull',yaw:Math.PI*.25,elevation:1.25}),
 Object.freeze({id:'underside',label:'Underside · lower hull',yaw:Math.PI*.25,elevation:-1.16})
]);
export function canStationInspection(world){
 return !!(!world?.disposed&&!world?.root?.hidden&&!globalThis.document?.hidden&&(!world?.overlay||world.overlay==='navigation')&&!world?.m?.astraGroundChapter&&!world?.planetSurface?.active&&!world?.crewDeck?.active&&
  world?.m?.astraFlight?.active&&world?.activeAstra?.()&&world._carrierView?.deck&&world._astraPilotVisual?.root);
}
export function frameStationInspection(world,id){
 const view=ASTRA_INSPECTION_VIEWS.find(v=>v.id===id);
 if(!view||!canStationInspection(world)||world.overlay||!world.settings)return null;
 // Existing legitimate visible-source demand gate; do not mutate the view
 // or route while the original docked craft source is still loading.
 if(world.requireDeferredHoverSource&&!world.requireDeferredHoverSource('exterior inspection'))return null;
 const q=world.m.astraFlight;
 q.cameraYaw=view.yaw;q.cameraElevation=view.elevation;
 world.settings.camera='third-person';world._stationViewTarget=null;world._stationLocalViewId=null;
 world._stationExteriorTracking=false;world._stationExteriorMode='orbit';world._stationCameraRelative=true;
 // A selected angle is a new explicit inspection. Fit that true native
 // envelope at its current orientation instead of retaining a prior radius.
 world._stationInspectionFrame={distance:null,snap:true};
 return {id:view.id,label:view.label,yaw:view.yaw,elevation:view.elevation};
}
export function releaseStationExteriorTracking(world){
 if(world?.settings?.camera!=='third-person')return false;
 const q=world.m?.astraFlight,root=world._astraPilotVisual?.root;
 if(!q)return false;
 // Preserve the current orbit on drag. For target mode this is a scene
 // vector; convert to ship-local before applying the existing drag deltas.
 if(!world._stationCameraRelative&&root){
  const local=orbitAngles(orbitVector(q.cameraYaw,q.cameraElevation).applyQuaternion(root.quaternion.clone().invert()));
  q.cameraYaw=local.yaw;q.cameraElevation=clampElevation(local.elevation);
 }
 world._stationExteriorTracking=false;world._stationExteriorMode='orbit';world._stationCameraRelative=!!root;world._stationViewTarget=null;world._stationLocalViewId=null;return true;
}
export function beginStationManualChase(world,input={}){
 const f=world?.m?.astraNavigation,q=world?.m?.astraFlight;
 if(!world?.activeAstra?.()||!f||!q||world.overlay||f.route)return false;
 const manual=!!(input.forward||input.right||input.jump||input.down||input.sprint||q.cruiseHold);
 // Resume an old free-pilot position predictably, but leave station keeping
 // and explicit chosen tracking alone when the player has not moved.
 const manualResume=world._stationExteriorTracking===undefined&&!f.lock;
 if(!manual&&!manualResume)return false;
 // Explicit user orbital offsets remain independent and ship-relative.
 if(world._stationExteriorMode==='orbit')return false;
 if(world._stationExteriorMode==='chase')return false;
 const root=world._astraPilotVisual?.root;
 // When leaving a visible target view, preserve the exact scene-space
 // orbit at the switch. Subsequent local rotation makes it ship-relative.
 // A first seated/restored manual view has no prior exterior frame, so a
 // normal rear quarter is the predictable default.
 if(world.settings?.camera==='third-person'&&root&&!world._stationCameraRelative&&!manualResume){
  const local=orbitAngles(orbitVector(q.cameraYaw,q.cameraElevation).applyQuaternion(root.quaternion.clone().invert()));
  q.cameraYaw=local.yaw;q.cameraElevation=clampElevation(local.elevation);
 }else if(!world._stationCameraRelative){q.cameraYaw=-Math.PI/2;q.cameraElevation=.24;}
 world._stationExteriorTracking=false;world._stationExteriorMode='chase';world._stationCameraRelative=true;world._stationViewTarget=null;world._stationLocalViewId=null;return true;
}
export function startStationCourseTracking(world){
 world._stationViewTarget=null;world._stationLocalViewId=null;
 if(world._stationExteriorMode==='orbit')return false;
 world._stationExteriorTracking=true;world._stationExteriorMode='target';world._stationCameraRelative=false;
 return true;
}
export function stationExteriorOrbitAngles(world,root){
 const q=world.m.astraFlight;
 if(!world._stationCameraRelative||!root)return {yaw:q.cameraYaw,elevation:q.cameraElevation};
 // The native scene rotates ship art by R and sky by R·A(actual heading)^-1.
 // Rotate the chase orbit by R too; camera-relative sky then responds to the
 // true heading A while the ship remains properly framed.
 const angles=orbitAngles(orbitVector(q.cameraYaw,q.cameraElevation).applyQuaternion(root.quaternion));
 return {yaw:angles.yaw,elevation:clampElevation(angles.elevation)};
}
function availableSamples(world){return world?._stationSkyViews?.get(world.activeScene?.())?.samples||[];}
// On leaving a free-pilot cockpit, retain a resolvable celestial disk the
// player is actually looking toward instead of restoring an unrelated old
// chase bearing. This is a one-time camera offset; subsequent turns remain
// ship-relative. Explicit orbit/target/course presets stay independent.
export function preserveVisibleCockpitContact(world,epoch=Date.now()){
 const f=world?.m?.astraNavigation,q=world?.m?.astraFlight,root=world?._astraPilotVisual?.root,cam=world?.camera;
 if(world?.settings?.camera!=='first-person'||world._stationExteriorMode!=='chase'||world._stationExteriorTracking!==false||!q?.active||!f||f.route||!root||!cam||world.overlay||world.disposed||world.m.astraGroundChapter||world.planetSurface?.active||world.crewDeck?.active||world._astraDisplayFocus||!world.activeAstra?.()||!world._carrierView?.deck)return false;
 const inverse=cam.getWorldQuaternion(new T.Quaternion()).invert();
 // Keep the actual visible part of the angular disk, even if its center
 // lies outside the cockpit: a large Mars limb by a side window is not
 // a tiny distant point. Rectangles use the same physical bounds as the
 // orbital renderer. Apply no extra size or surface data.
 const candidates=availableSamples(world).filter(s=>!s.visualInside).map(s=>{
  const radius=s.visualEquatorialRadiusKm||bodyRadius(s.id),look=selectedStationDirection(f,root,epoch,s.id);
  if(!look||!radius||look.rangeKm<=radius)return null;
  const ratio=radius/look.rangeKm;if(ratio<.0015)return null;
  const d=look.direction.clone().applyQuaternion(inverse),depth=-d.z;
  if(depth<=0)return null;
  const rect=spaceDiskBounds(d,ratio,cam.projectionMatrix);if(!rect)return null;
  const area=(rect[2]-rect[0])*(rect[3]-rect[1]);
  const offset=Math.hypot((rect[0]+rect[2])*.5,(rect[1]+rect[3])*.5);
  // A clipped corner of a conservative rectangle is not a visible disk.
  const nearest=new T.Vector3(T.MathUtils.clamp(d.x/depth,-1/cam.projectionMatrix.elements[0],1/cam.projectionMatrix.elements[0]),T.MathUtils.clamp(d.y/depth,-1/cam.projectionMatrix.elements[5],1/cam.projectionMatrix.elements[5]),-1).normalize();
  if(nearest.dot(d)<Math.sqrt(1-ratio*ratio)-1e-8)return null;
  return {...look,id:s.id,ratio,score:area/(1+offset*offset)};
 }).filter(Boolean).sort((a,b)=>b.score-a.score||b.ratio-a.ratio||a.id.localeCompare(b.id));
 const contact=candidates[0];if(!contact)return false;
 // Match the real relative bearing in the native chase orientation, with
 // the established hull clearance; no body-size, position or route edits.
 const aim={};aimExterior(aim,contact,contact.id);
 const local=orbitAngles(orbitVector(aim.cameraYaw,aim.cameraElevation).applyQuaternion(root.quaternion.clone().invert()));
 q.cameraYaw=local.yaw;q.cameraElevation=clampElevation(local.elevation);world._stationCameraRelative=true;
 return contact.id;
}
// Candidate set is the actual rendered sky contact list of this save, not
// an invented fallback catalogue, proxy location or nearest-body route.
function localContact(world,root,epoch,id,minRadius=MIN_AUTO_RADIUS){
 const f=world.m.astraNavigation,sample=availableSamples(world).find(s=>s.id===id&&!s.visualInside),radius=bodyRadius(id);
 if(!sample||!radius||!f)return null;
 const look=selectedStationDirection(f,root,epoch,id);
 if(!look||look.rangeKm<=radius||radius/look.rangeKm<minRadius)return null;
 return {...look,id,ratio:radius/look.rangeKm};
}
function automaticContact(world,root,epoch){
 const f=world.m.astraNavigation;if(!f)return null;
 const selected=localContact(world,root,epoch,f.target,world._stationLocalViewId===f.target?KEEP_AUTO_RADIUS:MIN_AUTO_RADIUS);
 if(selected)return {...selected,nearby:false};
 // Source samples are last frame's genuine centres/angles. Filter small old
 // candidates first; recompute current direction/range, so accelerated game
 // motion cannot keep a departed planet at a false size.
 const prior=world._stationLocalViewId&&localContact(world,root,epoch,world._stationLocalViewId,KEEP_AUTO_RADIUS);
 const candidates=availableSamples(world).filter(s=>!s.visualInside&&s.id!==f.target&&s.angularRadiusRad>=Math.asin(MIN_AUTO_RADIUS))
  .map(s=>localContact(world,root,epoch,s.id)).filter(Boolean).sort((a,b)=>b.ratio-a.ratio||a.id.localeCompare(b.id));
 let best=candidates[0]||prior;
 if(prior&&(!best||best.id===prior.id||best.ratio<prior.ratio*SWITCH_RATIO))best=prior;
 return best?{...best,nearby:true}:null;
}
export function nearbyStationCameraTarget(world,epoch=Date.now()){
 if(world?.disposed||!world?.activeAstra?.()||!world._carrierView?.deck||!world._astraPilotVisual?.root)return null;
 const look=automaticContact(world,world._astraPilotVisual.root,epoch);
 return look?{id:look.id,rangeKm:look.rangeKm,radiusKm:bodyRadius(look.id),selected:!look.nearby}:null;
}
export function frameNearbyStationBody(world,epoch=Date.now()){
 if(world?.overlay||!world?.activeAstra?.()||!world._carrierView?.deck||!world._astraPilotVisual?.root)return null;
 const look=automaticContact(world,world._astraPilotVisual.root,epoch);
 if(!look)return null;
 if(world.requireDeferredHoverSource&&!world.requireDeferredHoverSource('navigation camera view'))return null;
 world._stationViewTarget=null;world._stationExteriorTracking=true;world._stationExteriorMode='target';world._stationCameraRelative=false;world._stationLocalViewId=look.id;world.settings.camera='third-person';
 aimExterior(world.m.astraFlight,look,look.id);
 return {id:look.id,rangeKm:look.rangeKm,selected:!look.nearby};
}
// Deliberate camera-only reframe for free flight, directly on the exterior
// HUD. Prefer the useful selected/nearby contact; if none is resolved,
// show the largest actual angular contact (often the Sun). No artificial
// enlargement, route mutation, terrain demand or forced steering behavior.
function exteriorReframeContact(world,epoch,{preferExplicit=true}={}){
 const root=world?._astraPilotVisual?.root,f=world?.m?.astraNavigation;
 if(world?.settings?.camera!=='third-person'||!root||!f||!canStationInspection(world)||world.overlay)return null;
 const explicit=preferExplicit&&world._stationViewTarget&&localContact(world,root,epoch,world._stationViewTarget,0);if(explicit)return explicit;
 const nearby=automaticContact(world,root,epoch);if(nearby)return nearby;
 return availableSamples(world).map(s=>localContact(world,root,epoch,s.id,0)).filter(Boolean).sort((a,b)=>b.ratio-a.ratio||a.id.localeCompare(b.id))[0]||null;
}
export function canReframeStationExteriorContact(world){return !!(world?.settings?.camera==='third-person'&&!world.overlay&&canStationInspection(world)&&availableSamples(world).some(s=>!s.visualInside&&bodyRadius(s.id)));}
// Name the exact contact the existing camera action will frame, not a
// guessed route target or an arbitrary sky object. No view or flight mutation.
export function stationReframeContactName(world,epoch=Date.now()){
 const contact=exteriorReframeContact(world,epoch);return contact?(skyNames.get(contact.id)||contact.id):null;
}
export function reframeStationExteriorContact(world,epoch=Date.now()){
 const contact=exteriorReframeContact(world,epoch);if(!contact)return null;
 return faceStationTarget(world,epoch,contact.id);
}
// Direct camera-only selection from this mission's actually rendered sky.
// Keep the option set stable: navigation position and apparent size remain
// authoritative and no asset/surface or course is requested by this list.
export function stationSkyContactOptions(world){
 if(!canReframeStationExteriorContact(world))return [];
 const samples=availableSamples(world);
 return [...new Set(samples.filter(s=>!s.visualInside&&!s.inside&&bodyRadius(s.id)).map(s=>s.id))]
  .map(id=>({id,label:skyNames.get(id)||id})).sort((a,b)=>a.label.localeCompare(b.label));
}
export function frameStationSkyContact(world,id,epoch=Date.now()){
 if(!canReframeStationExteriorContact(world))return null;
 const root=world._astraPilotVisual.root;
 const contact=id?localContact(world,root,epoch,id,0):exteriorReframeContact(world,epoch,{preferExplicit:false});
 if(!contact||id&&!stationSkyContactOptions(world).some(s=>s.id===id))return null;
 const result=faceStationTarget(world,epoch,contact.id);
 if(result)clearStationOpticalView(world);
 return result;
}
// Deliberate camera-only optical observation: magnify by reducing actual
// field of view, never by changing source sizes, positions or game motion.
// Only a stationary exterior pilot can open this instrument. Movement,
// other view actions or leaving the pilot session restore the normal ship.
const OPTICAL_DEEP_LIMIT=32768;
const opticsStopped=(a,max)=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)&&Math.hypot(...a)<=max;
function opticalAllowed(w,input={}) {
 const q=w?.m?.astraFlight,f=w?.m?.astraNavigation;
 return !!(w?.settings?.camera==='third-person'&&canStationInspection(w)&&!w.overlay&&q?.active&&f&&!f.route&&!q.cruiseHold&&!q.boost&&
  opticsStopped(f.velocity,1e-5)&&opticsStopped(q.velocityGameMps,.02)&&Math.abs(q.yawRate||0)<=.002&&Math.abs(q.bank||0)<=.003&&
  !input.forward&&!input.right&&!input.strafe&&!input.jump&&!input.down&&!input.sprint);
}
function opticalTarget(w,epoch) {
 const f=w.m.astraNavigation,root=w._astraPilotVisual.root,id=w._stationViewTarget||w._stationLocalViewId||f.target;
 const target=availableSamples(w).find(s=>s.id===id&&!s.visualInside&&!s.inside);
 const look=target&&selectedStationDirection(f,root,epoch,id),radius=target?.visualEquatorialRadiusKm||bodyRadius(id);
 if(!look||!radius||look.rangeKm<=radius)return null;
 return {id,rangeKm:look.rangeKm,radius};
}
export function canStationOpticalView(w){return opticalAllowed(w)&&!!opticalTarget(w,Date.now());}
export function clearStationOpticalView(w){
 if(!w?._stationOptics)return false;
 delete w._stationOptics;
 if(w.stage?.host?.dataset)delete w.stage.host.dataset.stationOpticalZoom;
 return true;
}
function fitOpticalZoom(w,angleDeg,cap){
 const aspect=Math.max(.1,Math.min(1,w.camera?.aspect||1)),ang=angleDeg*Math.PI/360;
 return Number.isFinite(ang)&&ang>0?Math.max(1,Math.min(cap,Math.floor(.42*aspect*Math.tan(EXTERIOR_FOV_HALF)/Math.tan(ang)))):1;
}
// Keep the selected standard lens fixed for the initial angle, but refit
// when the viewport aspect changes (including device orientation / resize).
function standardOpticalZoom(w,o){return fitOpticalZoom(w,o.initialAngleDeg,512);}
// Normal optical inspection retains its original 512× cap. Deliberate
// deeper observation is optional for distant contacts that do not resolve
// at that cap, limited both by camera crop and an explicit upper bound.
export function stationDeepOpticalZoom(w){
 const o=w?._stationOptics;if(!o||!Number.isFinite(o.initialZoom)||!opticalAllowed(w))return null;
 const standard=standardOpticalZoom(w,o),limit=fitOpticalZoom(w,o.angleDeg,OPTICAL_DEEP_LIMIT);
 return o.deep?{zoom:standard,closed:true}:limit>standard?{zoom:limit,closed:false}:null;
}
export function toggleStationDeepOpticalView(w,epoch=Date.now()){
 const o=w?._stationOptics,action=stationDeepOpticalZoom(w),target=action&&opticalTarget(w,epoch);
 if(!action||!target||target.id!==o.id)return null;
 o.deep=!action.closed;o.zoom=action.zoom;
 return {id:o.id,zoom:o.zoom,deep:o.deep};
}
export function toggleStationOpticalView(w,epoch=Date.now()){
 if(w?._stationOptics){clearStationOpticalView(w);return {closed:true};}
 if(!opticalAllowed(w))return null;
 const target=opticalTarget(w,epoch);if(!target)return null;
 // Choose an explicit optical focal-length ratio that fits a body in
 // approximately 40% of the shorter viewport dimension, without shrinking
 // a close disk or pretending subpixel objects always become resolved.
 // Freeze the angle at entry; ordinary frames retain their lens unless
 // viewport aspect changes.
 const ang=Math.asin(target.radius/target.rangeKm),angleDeg=2*ang*180/Math.PI;
 const zoom=fitOpticalZoom(w,angleDeg,512);
 w._stationOptics={id:target.id,zoom,initialZoom:zoom,initialAngleDeg:angleDeg,deep:false,name:BODIES.find(b=>b.id===target.id)?.name||target.id,rangeKm:target.rangeKm,angleDeg};
 return {id:target.id,zoom,rangeKm:target.rangeKm};
}
export function frameStationOpticalView(w,root,camera,input={},epoch=Date.now()){
 const optics=w?._stationOptics;
 if(!optics)return false;
 const sample=availableSamples(w).find(s=>s.id===optics.id&&!s.visualInside&&!s.inside);
 if(!opticalAllowed(w,input)||!sample){clearStationOpticalView(w);return false;}
 const look=selectedStationDirection(w.m.astraNavigation,root,epoch,optics.id);
 if(!look||look.rangeKm<=bodyRadius(optics.id)){clearStationOpticalView(w);return false;}
 optics.rangeKm=look.rangeKm;optics.angleDeg=2*Math.asin(Math.min(1,(sample.visualEquatorialRadiusKm||bodyRadius(optics.id))/look.rangeKm))*180/Math.PI;
 optics.zoom=optics.deep?fitOpticalZoom(w,optics.angleDeg,OPTICAL_DEEP_LIMIT):standardOpticalZoom(w,optics);
 camera.fov=2*Math.atan(Math.tan(EXTERIOR_FOV_HALF)/optics.zoom)*180/Math.PI;
 camera.lookAt(camera.position.clone().add(look.direction));
 root.visible=false; // optical instrument sees the sky, not the local hull.
 if(w.stage?.host?.dataset)w.stage.host.dataset.stationOpticalZoom=String(optics.zoom);
 return true;
}
export function stationTrackingSummary(world){
 const f=world?.m?.astraNavigation,host=world?.stage?.host?.dataset,id=host?.stationViewContact;
 const name=x=>BODIES.find(b=>b.id===x)?.name||x||'none';
 if(world?.settings?.camera==='first-person'){
  const preset=world._stationExteriorTracking===false?(world._stationExteriorMode==='chase'?'manual ship-following view':'manual free orbit'):world._stationViewTarget?'camera-only target '+name(world._stationViewTarget):'automatic exterior contact tracking';
  return 'Cockpit view · independent seated gaze. Exterior preset: '+preset+' (active only after switching to exterior). Game target '+name(f?.target)+' unchanged.';
 }
 if(world?._stationExteriorTracking===false){const local=nearbyStationCameraTarget(world),near=local?' Nearby '+name(local.id)+' · '+Math.round(local.rangeKm).toLocaleString('en')+' km (game range).':'';return (world._stationExteriorMode==='chase'?'Manual ship-following view · steering turns the sky.':'Manual exterior orbit · route '+name(f?.target)+' unchanged.')+near+' Frame nearby body to restore auto tracking.';}
 if(host?.stationTargetTracking?.startsWith('automatic nearby'))return 'Camera follows nearby '+name(id)+' · route target '+name(f?.target)+' unchanged.';
 if(host?.stationTargetTracking?.startsWith('automatic distant'))return 'Camera follows actual '+name(id||f?.target)+' target bearing; its true angular disk may be too small to resolve. Drag to orbit freely; no size inflation.';
 if(host?.stationTargetTracking?.startsWith('automatic'))return 'Camera tracks '+name(id||f?.target)+' · drag to orbit freely.';
 const nearest=availableSamples(world).filter(s=>!s.visualInside&&bodyRadius(s.id)&&Number.isFinite(s.rangeKm)).reduce((a,b)=>!a||b.rangeKm<a.rangeKm?b:a,null);const nearestText=nearest?' Nearest contact: '+name(nearest.id)+' · '+Math.round(nearest.rangeKm).toLocaleString('en')+' km (game range).':'';
 return 'Deep-space exterior · no nearby useful disk.'+nearestText+' Distant contacts keep true angular size; game radar shows their bearings.';
}
export function trackStationExterior(world,root,epoch=Date.now()){
 if(world?.settings?.camera!=='third-person'||!world?.activeAstra?.()||!root)return false;
 const host=world.stage?.host?.dataset;
 if(world._stationExteriorTracking===false){if(host){host.stationTargetTracking=world._stationExteriorMode==='chase'?'manual chase':'manual orbit';delete host.stationViewContact;}return false;}
 const f=world.m.astraNavigation,q=world.m.astraFlight;if(!f||!q)return false;
 let look=null;
 // Explicit camera-only selected preview can point toward a real tiny
 // contact; never increase apparent size to make it a nearby globe.
 const explicit=world._stationViewTarget;
 if(explicit&&availableSamples(world).some(s=>s.id===explicit&&!s.visualInside)){
  const target=selectedStationDirection(f,root,epoch,explicit),radius=bodyRadius(explicit);
  if(target&&radius&&target.rangeKm>radius)look={...target,id:explicit,nearby:false};
 }
 if(!explicit){
  look=automaticContact(world,root,epoch);
  // Between useful nearby disks, keep the existing automatic course camera
  // pointed along the current actual target bearing, not a stale past orbit.
  // The target may still be subpixel at its real size; never enlarge it.
  if(!look&&f.route){const distant=localContact(world,root,epoch,f.target,0);if(distant)look={...distant,distant:true};}
 }
 if(!look){world._stationLocalViewId=null;if(host){host.stationTargetTracking=availableSamples(world).length?'distant contact':'waiting for contact';delete host.stationViewContact;}return false;}
 world._stationLocalViewId=look.id;
 aimExterior(q,look,look.id);
 if(host){host.stationViewContact=look.id;host.stationTargetTracking=look.distant?'automatic distant · '+look.id:look.nearby?'automatic nearby · '+look.id:'automatic · '+look.id;}
 return true;
}
