// Isolated mathematical game-reference prototype only. No runtime wiring,
// ownership grant, flight commands, movement, storage writes or real orbital model.
import * as T from '../vendor/three/three.module.min.js';
import {BODIES} from './cosmos-data-v160.mjs';
import {gameBodyCenter,gameCelestialSource} from './game-celestial-reference-v177.mjs';
import {heading} from './navigation-flight-v160.mjs';
import {validMarsGameDatum,marsGameMapEpoch} from './mars-game-datum-v199.mjs';
import {marsVisualRotation} from './mars-mdim-render-v198.mjs';
import {geoFromRadial} from './mars-geodesic-flight-v133.mjs';
import {manualPlanetFrame,eastUpSouth} from './mars-geo-continuity-v124.mjs';
import {playableCoverageAt} from './gale-wide-height-v126.mjs';
import {activeGroundFrame} from './mars-ground-frame-v134.mjs';
import {terrainHeight} from './surface-physics-core-mars-v118.mjs';
import {MANUAL,surveyorChapterBounds} from './manual-space-state-v124.mjs';
import {surveyorDispatchScope,isCarrierVisit} from './carrier-state-v124-dock.mjs';
import {astraPosition,astraApproach} from './astra-pilot-state-v127.mjs';
import {validateAstraPointToLocal,validateLocalPointToAstra} from './mars-local-link-validation-v199.mjs';
const BODY=BODIES.find(b=>b.id==='mars'),RAD=Math.PI/180,MODEL='fixed-gale-game-source-v1';
// Restrict prototype to the actual fixed Gale source (local USGS/context or
// the registered NASA MOLA128ppd regional source), not broad global fallback.
const fixedCoverage=(x,z)=>{const c=playableCoverageAt(x,z);return c.playable&&Math.max(Math.abs(x),Math.abs(z))<=11400?c:null;};
const v=a=>new T.Vector3(...a),finite=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite);
const distance=(a,b)=>v(a).distanceTo(v(b)),angle=(a,b)=>a.angleTo(b),normQ=q=>q?.isQuaternion&&Number.isFinite(q.lengthSq())&&Math.abs(q.lengthSq()-1)<1e-8;
const sameClock=(a,b)=>validMarsGameDatum(a)&&validMarsGameDatum(b)&&a.bodyId===b.bodyId&&a.model===b.model&&a.referenceEpochMs===b.referenceEpochMs&&a.simulationOriginSeconds===b.simulationOriginSeconds;
function context(m,now){const f=m?.astraNavigation,ref=f?.celestialReference,source=gameCelestialSource(f,'mars');if(!m||typeof m.id!=='string'||!finite(f?.position,3)||!validMarsGameDatum(m.marsGameDatum)||!source.epochUTC||source.bodySource!=='dated-horizons'||ref?.mode==null||!Number.isFinite(ref.epochMs))return null;const center=gameBodyCenter(f,'mars',now);return finite(center,3)?{f,ref,center,rotation:marsVisualRotation(BODY,marsGameMapEpoch(m,now))}:null;}
function fixedAnchor(m){const a=m?.spaceTravel?.anchor;if(!a||m.groundFrame||a.groundFrame||m.manualSpace?.geodesic||activeGroundFrame()||![a.x,a.z,a.heading,a.altitudeM].every(Number.isFinite))return null;const h=Number.isFinite(a.sourceGroundM)?a.sourceGroundM:terrainHeight(a.x,a.z);return Number.isFinite(h)?{a,h}:null;}
function absFrame(x,z,y){return manualPlanetFrame({spaceTravel:{anchor:{x,z,sourceGroundM:0}},manualSpace:{geodesic:null}},{positionM:[0,y,0]});}
function bodyVector(lat,lon){return new T.Vector3(Math.cos(lat*RAD)*Math.sin(lon*RAD),Math.sin(lat*RAD),Math.cos(lat*RAD)*Math.cos(lon*RAD));}
function worldToLocal(frame,rotation){const inv=rotation.clone().invert(),axes=[[1,0,0],[0,1,0],[0,0,1]].map(a=>eastUpSouth(v(a).applyQuaternion(inv)).applyQuaternion(frame.quaternion).normalize());return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(...axes)).normalize();}
// A construction API for mathematical fixtures, NOT a production parking grant.
// The original current reference and existing fixed source coordinates are used.
// Local quaternion represents exact game source hull +X/+Y/+Z.
export function constructParkedReference(m,localPositionM,localQuaternion,{now=Date.now()}={}){
 const c=context(m,now),a=fixedAnchor(m);if(!c||!a||!finite(localPositionM,3)||!normQ(localQuaternion)||c.f.route||c.f.target!=='mars'||c.f.lock&&c.f.lock!=='mars'||surveyorDispatchScope(m).blocked)return null;
 const existing=validateLocalPointToAstra(m,localPositionM,now);if(!existing||localPositionM[1]<MANUAL.boundaryM||localPositionM[1]>MANUAL.maxAltitudeM)return null;
 const x=a.a.x+localPositionM[0],z=a.a.z+localPositionM[2],y=a.h+localPositionM[1],coverage=fixedCoverage(x,z);if(!coverage)return null;
 return Object.freeze({version:1,model:MODEL,chartSource:coverage.source,chartSpacingM:coverage.nominalSpacingM,missionId:m.id,celestialMode:c.ref.mode,celestialEpochMs:c.ref.epochMs,marsGameDatum:Object.freeze({...m.marsGameDatum}),absoluteChartM:Object.freeze([x,y,z]),localBasis:Object.freeze(localQuaternion.toArray()),dispatchLinked:false});
}
function checkRecord(m,r,c){
 if(!r||r.version!==1||r.model!==MODEL||r.missionId!==m.id||r.celestialMode!==c.ref.mode||r.celestialEpochMs!==c.ref.epochMs||!sameClock(r.marsGameDatum,m.marsGameDatum)||r.dispatchLinked!==false||!finite(r.absoluteChartM,3)||!finite(r.localBasis,4)||!normQ(new T.Quaternion(...r.localBasis)))return false;
 const [x,y,z]=r.absoluteChartM,cov=fixedCoverage(x,z);return !!cov&&cov.source===r.chartSource&&cov.nominalSpacingM===r.chartSpacingM&&y>=MANUAL.boundaryM-1e4&&y<=MANUAL.maxAltitudeM+1e4;
}
// Derived parked PRESENTATION only; station navigation state remains untouched.
// During surface sorties the live local departure anchor may not exist. The
// absolute source datum still defines the position; local proxy remains absent.
export function deriveParkedReference(m,r,{now=Date.now()}={}){
 const c=context(m,now);if(!c||!checkRecord(m,r,c)||c.f.route||c.f.target!=='mars'||c.f.lock&&c.f.lock!=='mars')return null;
 const [x,y,z]=r.absoluteChartM,frame=absFrame(x,z,y),rangeM=frame.point.length(),geo=geoFromRadial(frame.point.clone().normalize()),positionKm=bodyVector(geo.latitudeDeg,geo.longitudeDeg).applyQuaternion(c.rotation).multiplyScalar(rangeM*.001).add(v(c.center)).toArray();
 const nativeToLocal=worldToLocal(frame,c.rotation),localBasis=new T.Quaternion(...r.localBasis),worldBasis=nativeToLocal.clone().invert().multiply(localBasis).normalize();
 const sun=gameBodyCenter(c.f,'sol',now),worldSun=v(sun).sub(v(positionKm)).normalize(),localSun=worldSun.clone().applyQuaternion(nativeToLocal).normalize(),hullSun=worldSun.clone().applyQuaternion(worldBasis.clone().invert()).normalize();
 const anchor=fixedAnchor(m);let localProxyM=null,localProxyCompatible=false;
 if(anchor){const p=[x-anchor.a.x,y-anchor.h,z-anchor.a.z],bounds=surveyorChapterBounds(m);if(p[0]>=bounds.minX&&p[0]<=bounds.maxX&&p[2]>=bounds.minZ&&p[2]<=bounds.maxZ&&p[1]>=MANUAL.boundaryM&&p[1]<=MANUAL.maxAltitudeM){const projected=validateLocalPointToAstra(m,p,now);if(projected&&distance(projected.positionKm,positionKm)*1000<=.5){localProxyM=p;localProxyCompatible=true;}}}
 return {body:'mars',frame:'illustrative fixed Gale game reference',positionKm,rangeM,latitudeDeg:geo.latitudeDeg,longitudeDeg:geo.longitudeDeg,worldBasis:worldBasis.toArray(),localBasis:localBasis.toArray(),nativeToLocal:nativeToLocal.toArray(),worldSun:worldSun.toArray(),localSun:localSun.toArray(),hullSun:hullSun.toArray(),localProxyM,localProxyCompatible,dispatchLinked:false};
}
// Read-only preflight diagnosis. Actual current runtime native quaternion is
// built exactly like station-world-v168, not replaceable by a fixture argument.
// A true result is still not a dispatch grant.
export function compareCurrentNative(m,r,{now=Date.now()}={}){
 const pose=deriveParkedReference(m,r,{now}),actual=validateAstraPointToLocal(m,now),c=context(m,now);
 if(!pose||!actual?.geometryCompatible||!c)return Object.freeze({compatible:false,dispatchLinked:false,reason:'No common fixed source observer'});
 const current=new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),v(heading(c.f)).normalize()),want=new T.Quaternion(...pose.worldBasis),errorM=distance(c.f.position,pose.positionKm)*1000,attitudeErrorDeg=angle(current,want)/RAD;
 const currentUp=new T.Vector3(0,1,0).applyQuaternion(current),desiredUp=new T.Vector3(0,1,0).applyQuaternion(want),upErrorDeg=currentUp.angleTo(desiredUp)/RAD;
 const localCarrier=astraPosition(m),localApproach=astraApproach(m),manual=m.manualSpace?.positionM,recordOK=actual.existingDockRecord&&actual.stationary&&isCarrierVisit(m)&&!c.f.route&&finite(manual,3)&&distance(manual,localApproach)<.5;
 const localCarrierErrorM=pose.localProxyM?distance(localCarrier,pose.localProxyM):Infinity;
 const compatible=recordOK&&pose.localProxyCompatible&&errorM<.5&&localCarrierErrorM<.5&&attitudeErrorDeg<.05;
 return Object.freeze({compatible,dispatchLinked:false,errorM,attitudeErrorDeg,upErrorDeg,localCarrierErrorM,recordOK,reason:compatible?'Read-only source pose overlap; physical dock/renderer gate not implemented':'Existing native and fixed game source poses do not share full dock alignment'});
}
