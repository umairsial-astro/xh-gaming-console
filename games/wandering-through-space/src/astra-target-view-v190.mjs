// Presentation-only directional camera aid for this fictional browser game.
// The existing game observer, source positions and heading are NOT edited.
import * as T from '../vendor/three/three.module.min.js';
import {BODIES} from './cosmos-data-v160.mjs';
import {heading} from './navigation-flight-v160.mjs';
import {gameBodyCenter} from './game-celestial-reference-v177.mjs';
const X=new T.Vector3(1,0,0), MIN_AUTO_RADIUS=.006, KEEP_AUTO_RADIUS=.005, SWITCH_RATIO=1.2, EXTERIOR_FOV_HALF=62*Math.PI/360;
const bodyRadius=id=>BODIES.find(b=>b.id===id&&!b.region)?.radiusKm;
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
 aimExterior(q,look,targetId);
 world.settings.camera='third-person';world._stationViewTarget=targetId;world._stationLocalViewId=null;world._stationExteriorTracking=true;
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
export function releaseStationExteriorTracking(world){
 if(world?.settings?.camera==='third-person')world._stationExteriorTracking=false;
}

function availableSamples(world){return world?._stationSkyViews?.get(world.activeScene?.())?.samples||[];}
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
 world._stationViewTarget=null;world._stationExteriorTracking=true;world._stationLocalViewId=look.id;world.settings.camera='third-person';
 aimExterior(world.m.astraFlight,look,look.id);
 return {id:look.id,rangeKm:look.rangeKm,selected:!look.nearby};
}
export function stationTrackingSummary(world){
 const f=world?.m?.astraNavigation,host=world?.stage?.host?.dataset,id=host?.stationViewContact;
 const name=x=>BODIES.find(b=>b.id===x)?.name||x||'none';
 if(world?._stationExteriorTracking===false)return 'Manual exterior orbit · route '+name(f?.target)+' unchanged. Frame nearby body to restore auto tracking.';
 if(host?.stationTargetTracking?.startsWith('automatic nearby'))return 'Camera follows nearby '+name(id)+' · route target '+name(f?.target)+' unchanged.';
 if(host?.stationTargetTracking?.startsWith('automatic'))return 'Camera tracks '+name(id||f?.target)+' · drag to orbit freely.';
 const nearest=availableSamples(world).filter(s=>!s.visualInside&&bodyRadius(s.id)&&Number.isFinite(s.rangeKm)).reduce((a,b)=>!a||b.rangeKm<a.rangeKm?b:a,null);const nearestText=nearest?' Nearest contact: '+name(nearest.id)+' · '+Math.round(nearest.rangeKm).toLocaleString('en')+' km (game range).':'';
 return 'Deep-space exterior · no nearby useful disk.'+nearestText+' Distant contacts keep true angular size; game radar shows their bearings.';
}
export function trackStationExterior(world,root,epoch=Date.now()){
 if(world?.settings?.camera!=='third-person'||!world?.activeAstra?.()||!root)return false;
 const host=world.stage?.host?.dataset;
 if(world._stationExteriorTracking===false){if(host){host.stationTargetTracking='manual orbit';delete host.stationViewContact;}return false;}
 const f=world.m.astraNavigation,q=world.m.astraFlight;if(!f||!q)return false;
 let look=null;
 // Explicit camera-only selected preview can point toward a real tiny
 // contact; never increase apparent size to make it a nearby globe.
 const explicit=world._stationViewTarget;
 if(explicit&&availableSamples(world).some(s=>s.id===explicit&&!s.visualInside)){
  const target=selectedStationDirection(f,root,epoch,explicit),radius=bodyRadius(explicit);
  if(target&&radius&&target.rangeKm>radius)look={...target,id:explicit,nearby:false};
 }
 if(!explicit)look=automaticContact(world,root,epoch);
 if(!look){world._stationLocalViewId=null;if(host){host.stationTargetTracking=availableSamples(world).length?'distant contact':'waiting for contact';delete host.stationViewContact;}return false;}
 world._stationLocalViewId=look.id;
 aimExterior(q,look,look.id);
 if(host){host.stationViewContact=look.id;host.stationTargetTracking=look.nearby?'automatic nearby · '+look.id:'automatic · '+look.id;}
 return true;
}
