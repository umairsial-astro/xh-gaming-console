// Read-only geometry bridge for two existing fictional game scenes. No flight
// controls, launch/reentry procedures, real vehicle operation, save writes or
// ownership changes. Dispatch remains intentionally unavailable here.
import * as T from '../vendor/three/three.module.min.js';
import {BODIES} from './cosmos-data-v160.mjs';
import {gameBodyCenter,gameCelestialSource} from './game-celestial-reference-v177.mjs';
import {heading} from './navigation-flight-v160.mjs';
import {marsGameMapEpoch,validMarsGameDatum} from './mars-game-datum-v199.mjs';
import {MARS_MDIM,marsVisualRotation,marsMdimBodyUV} from './mars-mdim-render-v198.mjs';
import {galeLocalOffset} from './gale-measured-terrain-v118.mjs';
import {playableCoverageAt} from './gale-wide-height-v126.mjs';
import {activeGroundFrame} from './mars-ground-frame-v134.mjs';
import {geoFromRadial} from './mars-geodesic-flight-v133.mjs';
import {SITE,manualPlanetFrame,eastUpSouth} from './mars-geo-continuity-v124.mjs';
import {terrainHeight} from './surface-physics-core-mars-v118.mjs';
import {MANUAL,surveyorChapterBounds} from './manual-space-state-v124.mjs';
import {astraPosition,astraApproach} from './astra-pilot-state-v127.mjs';
import {surveyorDispatchScope,isCarrierVisit} from './carrier-state-v124-dock.mjs';
const MARS=BODIES.find(b=>b.id==='mars'),RAD=Math.PI/180,V=a=>new T.Vector3(...a),vec=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const bodyVector=(lat,lon)=>new T.Vector3(Math.cos(lat*RAD)*Math.sin(lon*RAD),Math.sin(lat*RAD),Math.cos(lat*RAD)*Math.cos(lon*RAD));
const fail=(reason,extra={})=>({geometryCompatible:false,dispatchLinked:false,reason,...extra});
function anchorGround(m){
 const a=m?.spaceTravel?.anchor;
 // Only the existing fixed Gale chart with an actual return anchor. Never
 // silently activate or swap a remote rebased chart for this validator.
 if(!a||m.groundFrame||a.groundFrame||m.manualSpace?.geodesic||activeGroundFrame()||![a.x,a.z,a.altitudeM,a.heading].every(Number.isFinite))return null;
 const h=Number.isFinite(a.sourceGroundM)?a.sourceGroundM:terrainHeight(a.x,a.z);
 return Number.isFinite(h)?h:null;
}
function context(m,now){
 const f=m?.astraNavigation;if(!vec(f?.position)||!validMarsGameDatum(m?.marsGameDatum)||!gameCelestialSource(f,'mars').epochUTC)return null;
 const centre=gameBodyCenter(f,'mars',now),rotation=marsVisualRotation(MARS,marsGameMapEpoch(m,now));
 return vec(centre)?{f,centre,rotation}:null;
}
export function validateLocalPointToAstra(m,localPositionM,now=Date.now()){
 const c=context(m,now),h=anchorGround(m),a=m?.spaceTravel?.anchor;
 if(!c||h===null||!vec(localPositionM)||surveyorDispatchScope(m).blocked||c.f.target!=='mars')return null;
 const x=a.x+localPositionM[0],z=a.z+localPositionM[2],coverage=playableCoverageAt(x,z),bounds=surveyorChapterBounds(m);
 if(!coverage.playable||localPositionM[0]<bounds.minX||localPositionM[0]>bounds.maxX||localPositionM[2]<bounds.minZ||localPositionM[2]>bounds.maxZ)return null;
 // Use actual source local scene radius and exact current game chart, not
 // the native ellipsoid radius or a mean-radius subtraction as altitude.
 const view={...m,manualSpace:{...m.manualSpace,geodesic:null}},frame=manualPlanetFrame(view,{positionM:localPositionM}),rangeM=frame.point.length(),geo=geoFromRadial(frame.point.clone().normalize()),body=bodyVector(geo.latitudeDeg,geo.longitudeDeg);
 const positionKm=body.applyQuaternion(c.rotation).multiplyScalar(rangeM*.001).add(V(c.centre)).toArray();
 return {positionKm,rangeM,latitudeDeg:geo.latitudeDeg,longitudeDeg:geo.longitudeDeg,frame,coverage};
}
export function validateAstraPointToLocal(m,now=Date.now()){
 const c=context(m,now);if(!c)return fail('No valid shared illustrative datum and fixed native centre reference.');
 const scope=surveyorDispatchScope(m);if(scope.blocked||c.f.route||c.f.lock&&c.f.lock!=='mars'||c.f.target!=='mars')return fail('Current native station is not in the supported Mars reference context.');
 const h=anchorGround(m);if(h===null)return fail('Original fixed Gale source return anchor unavailable; no remote chart substitution.');
 const a=m.spaceTravel.anchor,radial=V(c.f.position).sub(V(c.centre)),rangeM=radial.length()*1000;if(!(rangeM>0))return fail('Invalid centre-line direction.');
 const body=radial.normalize().applyQuaternion(c.rotation.clone().invert()),geo=marsMdimBodyUV(body);
 if(geo.longitudeDeg===null)return fail('Pole has no unique fixed Gale longitude.');
 const relativeSourceM=rangeM-SITE.planetRadius-SITE.datum;
 const localAltitudeM=relativeSourceM-h;
 const [eq,polar]=MARS_MDIM.radialAxesKm.map(k=>k*1000);
 const ellipsoidRadiusM=1/Math.sqrt((body.x*body.x+body.z*body.z)/(eq*eq)+body.y*body.y/(polar*polar));
 const references={rangeM,latitudeDeg:geo.latitudeDeg,longitudeDeg:geo.longitudeDeg,localAltitudeM,localSphereRadiusM:SITE.planetRadius,visualEllipsoidRadiusM:ellipsoidRadiusM,ellipsoidReferenceOffsetM:rangeM-ellipsoidRadiusM,sourceDatumElevationM:SITE.datum,anchorGroundRelativeM:h};
 if(localAltitudeM<MANUAL.boundaryM||localAltitudeM>MANUAL.maxAltitudeM)return fail('Actual game source radial distance is outside the existing local orbital scene envelope.',references);
 const [x,z]=galeLocalOffset(geo.latitudeDeg,geo.longitudeDeg),coverage=playableCoverageAt(x,z),bounds=surveyorChapterBounds(m),local=[x-a.x,localAltitudeM,z-a.z];
 if(!coverage.playable||local[0]<bounds.minX||local[0]>bounds.maxX||local[2]<bounds.minZ||local[2]>bounds.maxZ)return fail('Current body-fixed game point is outside this existing source chart.',{...references,coverage});
 const ground=terrainHeight(x,z);if(!Number.isFinite(ground))return fail('Source ground sample unavailable.',{...references,coverage});
 const back=validateLocalPointToAstra(m,local,now);if(!back)return fail('Existing local source frame cannot be formed.',{...references,coverage});
 const errorM=dist(back.positionKm,c.f.position)*1000;
 // 0.5m is an internal game geometry tolerance only, not source location accuracy.
 if(errorM>.5)return fail('Current chart projection does not reversibly preserve the same game observer.',{...references,coverage,errorM});
 const dir=eastUpSouth(V(heading(c.f)).applyQuaternion(c.rotation.clone().invert())).applyQuaternion(back.frame.quaternion).normalize();
 const yaw=m.astraFlight?.yaw||0,localCarrier=astraPosition(m),carrierDirection=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw)),headingAlignment=dir.dot(carrierDirection);
 const carrierErrorM=dist(local,localCarrier),approach=astraApproach(m),dockedOffset=vec(m.manualSpace?.positionM)?dist(m.manualSpace.positionM,approach):null;
 const visit=isCarrierVisit(m),owner=m.vehicleControl?.owner,docked=m.vehicleControl?.docked===true&&visit&&['carrier','ship-cabin'].includes(m.carrierVisit.mode),halted=Math.hypot(...(c.f.velocity||[Infinity,0,0]))<1e-8;
 return {geometryCompatible:true,dispatchLinked:false,reason:'Same game observer can be represented in the fixed source chart; docking/return ownership and renderer handoff are not linked.',...references,localPositionM:local,terrainRelativeM:ground,terrainClearanceM:relativeSourceM-ground,coverage,errorM,localDirection:dir.toArray(),localCarrierPositionM:localCarrier,carrierErrorM,headingAlignment,dockedOffsetM:dockedOffset,existingDockRecord:docked,owner,stationary:halted,localDockGeometryAligned:docked&&halted&&carrierErrorM<.5&&headingAlignment>.999&&dockedOffset!==null&&dockedOffset<.5};
}
export function marsLocalValidationText(result){
 return result?.geometryCompatible?'Shared illustrative game datum: local source geometry overlaps; original carrier dock frame still not linked.':result?.reason?'Shared game datum check: '+result.reason:'';
}
