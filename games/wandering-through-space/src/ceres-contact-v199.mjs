// Opt-in astronomy locator in the fictional game camera, not a physical model,
// navigation waypoint, route target or collision body. Source pack lazy loads.
import * as T from '../vendor/three/three.module.min.js';
import {heading} from './navigation-flight-v160.mjs';
import {gameCelestialSource} from './game-celestial-reference-v177.mjs';
const X=new T.Vector3(1,0,0),finite=Number.isFinite,vector=v=>Array.isArray(v)&&v.length===3&&v.every(finite);
const fmt=n=>finite(n)?n.toLocaleString('en-US',{maximumFractionDigits:6}):'—';
export function ceresReferenceEpoch(f){const s=gameCelestialSource(f,'mars');return s.bodySource==='dated-horizons'&&s.epochUTC?Date.parse(s.epochUTC):null;}
export async function readCeresReference(f){
 const epoch=ceresReferenceEpoch(f);if(!finite(epoch))return null;
 const {smallBodySourceSelection,SMALL_BODY_SOURCE,prepareSmallBodySource}=await import('./small-body-atlas-v183.mjs');
 await prepareSmallBodySource(epoch);if(ceresReferenceEpoch(f)!==epoch)return null;
 const r=smallBodySourceSelection('ceres',epoch);if(!r?.xyz||r.ephemerisSource!=='horizons-dated'||!finite(r.object.diameterKm))return null;
 return Object.freeze({id:'ceres',name:r.object.name,epochMs:epoch,centreKm:Object.freeze(r.xyz.map(n=>n/1000)),diameterKm:r.object.diameterKm,diameterSigmaKm:r.object.diameterSigmaKm,sizeRef:r.object.sizeRef,source:SMALL_BODY_SOURCE.source,sourceURL:SMALL_BODY_SOURCE.sourceURL,sourceInfo:r.sourceInfo,frame:SMALL_BODY_SOURCE.frame,sourceLicense:SMALL_BODY_SOURCE.license});
}
export function ceresContactMeasurement(f,ref){
 if(ref?.id!=='ceres'||ref.epochMs!==ceresReferenceEpoch(f)||!vector(f?.position)||!vector(ref.centreKm)||!(ref.diameterKm>0))return null;
 const delta=ref.centreKm.map((n,i)=>n-f.position[i]),rangeKm=Math.hypot(...delta),radius=ref.diameterKm/2;
 if(!(rangeKm>radius))return {rangeKm,insideReference:true,diameterArcsec:null,unit:null};
 const radians=2*Math.asin(radius/rangeKm);return {rangeKm,diameterArcsec:radians*180/Math.PI*3600,unit:delta.map(n=>n/rangeKm),insideReference:false};
}
export function describeCeresReference(f,ref){const m=ceresContactMeasurement(f,ref);if(!m)return 'Dated Ceres centre unavailable for this mission.';return ['JPL Horizons · '+new Date(ref.epochMs).toISOString(),'Centre range: '+fmt(m.rangeKm)+' km · game observer to dated source centre','Effective diameter: '+fmt(ref.diameterKm)+' km'+(finite(ref.diameterSigmaKm)?' ± '+fmt(ref.diameterSigmaKm)+' km':''),m.insideReference?'Game pose lies inside reference mean radius; locator unavailable. No collision or physical surface modeled.':'Mean angular diameter: '+fmt(m.diameterArcsec)+' arcsec (effective diameter, shape/illumination not modeled)','Exterior reticle identifies the catalogue bearing only; its symbol is not the apparent disk. Camera-only; not a route, surface, or collision object.'].join('\n');}
export function frameCeresReference(world,ref){
 if(world?.overlay||world?.disposed||!world?.activeAstra?.()||!world._carrierView?.deck||!world._astraPilotVisual?.root)return false;
 const f=world.m.astraNavigation,q=world.m.astraFlight,m=ceresContactMeasurement(f,ref);if(!q||!m?.unit)return false;
 if(world.requireDeferredHoverSource&&!world.requireDeferredHoverSource('navigation camera view'))return false;
 // Camera orbit is in ship-local axes; actual celestial frame depends on
 // current heading, as in the source station sky. Only camera fields change.
 const behind=new T.Vector3(...m.unit).applyQuaternion(new T.Quaternion().setFromUnitVectors(X,new T.Vector3(...heading(f)).normalize()).invert()).negate();
 q.cameraYaw=Math.atan2(behind.x,behind.z);q.cameraElevation=T.MathUtils.clamp(Math.asin(T.MathUtils.clamp(behind.y,-1,1))+.22,-1.45,1.45);
 world._stationViewTarget=null;world._stationLocalViewId=null;world._stationExteriorTracking=false;world._stationExteriorMode='orbit';world._stationCameraRelative=true;world.settings.camera='third-person';world._ceresReference=ref;return true;
}
export function ceresMarkerProjection(camera,rotation,unit){
 if(!camera||!rotation||!vector(unit))return null;
 camera.updateMatrixWorld(true);const dir=new T.Vector3(...unit).applyQuaternion(rotation).normalize(),p=dir.clone().applyQuaternion(camera.getWorldQuaternion(new T.Quaternion()).invert());if(p.z>=-1e-8)return null;
 // Project the actual source unit bearing at arbitrary camera-relative depth;
 // no visual disk, size exaggeration, mesh or collision geometry is created.
 const depth=Math.min(100,Math.max(camera.near*2,camera.far*.5)),point=camera.getWorldPosition(new T.Vector3()).addScaledVector(dir,depth).project(camera);
 if(!finite(point.x)||!finite(point.y)||Math.abs(point.x)>.96||Math.abs(point.y)>.92)return null;return {x:(point.x+1)*50,y:(1-point.y)*50};
}
export function clearCeresReference(w){delete w._ceresReference;w._ceresMarker?.remove?.();delete w._ceresMarker;}
export function updateCeresReference(w,rotation){
 const ref=w._ceresReference,host=w.stage?.host;
 if(!ref)return;
 if(!w.activeAstra?.()||!host||w.disposed||ceresReferenceEpoch(w.m?.astraNavigation)!==ref.epochMs){clearCeresReference(w);return;}
 const m=ceresContactMeasurement(w.m.astraNavigation,ref),p=!w.overlay&&w.settings?.camera==='third-person'&&m?.unit?ceresMarkerProjection(w.camera,rotation,m.unit):null;
 if(!p){if(w._ceresMarker)w._ceresMarker.hidden=true;return;}
 let mark=w._ceresMarker;
 if(!mark&&typeof document!=='undefined'){mark=document.createElement('div');mark.id='ceres-reference-marker';mark.setAttribute('role','img');mark.appendChild(document.createElement('span'));host.appendChild(mark);w._ceresMarker=mark;}
 if(!mark)return;
 mark.hidden=false;mark.style.left=p.x+'%';mark.style.top=p.y+'%';mark.setAttribute('data-label-side',p.x>70?'left':'right');const label='Ceres · reference only · '+fmt(m.diameterArcsec)+'″';if(mark.firstChild.textContent!==label)mark.firstChild.textContent=label;mark.setAttribute('aria-label',label+'; reticle marks the dated catalogue direction, not actual disk.');
}
