import {regional128Coverage} from './mars-regional-128-v286.mjs';
import {activeMola16Elevation,mola16SourceRevision} from './mars-mola16-v144.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {GALE_SITE,galeCoordinates,galeLocalOffset} from './gale-measured-terrain-v118.mjs';
import {GLOBAL_FLIGHT,radialFromGeo,geoFromRadial,basisFor,normalizeGeodesic,chartBasis} from './mars-geodesic-flight-v133.mjs';
import {globalMolaElevation} from './mars-global-mola4-v132.mjs';
const radius=GLOBAL_FLIGHT.referenceRadiusM,V=a=>new T.Vector3(...a),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
// Canonical terrain/render frame for the fictional game. A frame's origin and
// tangent axis are real source directions, local metres are game coordinates.
// Frames are bounded away from their antipode; chart rebases preserve source XYZ.
export const GROUND_FRAME=Object.freeze({version:1,extentM:GLOBAL_FLIGHT.chartExtentM,rebaseRadiusM:100000,nominalGlobalPostingM:14818.67,source:'NASA MGS MOLA MEGDR 4ppd; interpolated game ground'});
export function makeGroundFrame(geodesic){const s=normalizeGeodesic(geodesic);if(!s)throw Error('Invalid canonical ground frame');return {version:1,origin:s.radial,east:s.east};}
export function normalizeGroundFrame(v){if(!v||v.version!==1)return null;const t=normalizeGeodesic({version:1,radial:v.origin,east:v.east});return t?makeGroundFrame(t):null;}
export function frameBasis(frame){return basisFor({version:1,radial:frame.origin,east:frame.east});}
// Remote mapped terrain repeatedly samples the same active source chart.
// Cache only its private normalized basis, never the public frameBasis result.
// Compare the six original components exactly (also catches in-place edits).
let radialCache=null;
function radialBasis(frame){
 if(frame!==active)return frameBasis(frame);
 const a=frame.origin,b=frame.east,c=radialCache;
 if(c?.frame===frame&&Object.is(c.a[0],a[0])&&Object.is(c.a[1],a[1])&&Object.is(c.a[2],a[2])&&Object.is(c.b[0],b[0])&&Object.is(c.b[1],b[1])&&Object.is(c.b[2],b[2]))return c.basis;
 const basis=frameBasis(frame);radialCache={frame,a:a.slice(),b:b.slice(),basis};return basis;
}
export function groundRadial(frame,x,z){if(!frame){let g=galeCoordinates(x,z);return radialFromGeo(g.latitudeDeg,g.longitudeDeg);}const t=radialBasis(frame),d=Math.hypot(x,z);if(d===0)return frame===active?t.radial.clone():t.radial;return t.radial.clone().multiplyScalar(Math.cos(d/radius)).addScaledVector(t.east,x/d*Math.sin(d/radius)).addScaledVector(t.south,z/d*Math.sin(d/radius)).normalize();}
export function groundCoordinates(frame,x,z){return frame?geoFromRadial(groundRadial(frame,x,z)):galeCoordinates(x,z);}
export function radialToGround(frame,p){if(!frame){const g=geoFromRadial(p);return galeLocalOffset(g.latitudeDeg,g.longitudeDeg);}const t=frameBasis(frame),n=p.clone().normalize(),cos=clamp(t.radial.dot(n),-1,1),sin=Math.hypot(n.dot(t.east),n.dot(t.south)),angle=Math.atan2(sin,cos);if(sin<1e-14){if(cos>0)return [0,0];return null;}return [radius*angle*n.dot(t.east)/sin,radius*angle*n.dot(t.south)/sin];}
export function groundOffset(frame,lat,lon){return radialToGround(frame,radialFromGeo(lat,lon));}
export function groundTangent(frame,x,z){if(!frame)return chartBasis(x,z);const radial=groundRadial(frame,x,z),east=groundRadial(frame,x+1,z).sub(groundRadial(frame,x-1,z));east.addScaledVector(radial,-east.dot(radial)).normalize();return {radial,east,south:new T.Vector3().crossVectors(east,radial).normalize()};}
export function canonicalPose(frame,{x,z,y=0,heading=0,cameraYaw=heading,vx=0,vz=0}){const t=groundTangent(frame,x,z),direction=angle=>t.east.clone().multiplyScalar(Math.sin(angle)).addScaledVector(t.south,Math.cos(angle));const A=groundRadial(frame,x+1,z).sub(groundRadial(frame,x-1,z)).multiplyScalar(radius/2),B=groundRadial(frame,x,z+1).sub(groundRadial(frame,x,z-1)).multiplyScalar(radius/2);return {version:1,radial:t.radial.toArray(),east:t.east.toArray(),heading:direction(heading).toArray(),camera:direction(cameraYaw).toArray(),velocity:A.multiplyScalar(vx).addScaledVector(B,vz).toArray(),absoluteElevationM:GALE_SITE.datumElevationM+y};}
export function poseInFrame(frame,p){const radial=V(p.radial).normalize(),xy=radialToGround(frame,radial);if(!xy)return null;const [x,z]=xy,t=groundTangent(frame,x,z),angle=v=>Math.atan2(V(v).dot(t.east),V(v).dot(t.south)),A=groundRadial(frame,x+1,z).sub(groundRadial(frame,x-1,z)).multiplyScalar(radius/2),B=groundRadial(frame,x,z+1).sub(groundRadial(frame,x,z-1)).multiplyScalar(radius/2),v=V(p.velocity),aa=A.dot(A),ab=A.dot(B),bb=B.dot(B),d=aa*bb-ab*ab;if(Math.abs(d)<1e-8)return null;return {x,z,y:p.absoluteElevationM-GALE_SITE.datumElevationM,heading:angle(p.heading),cameraYaw:angle(p.camera),vx:(v.dot(A)*bb-v.dot(B)*ab)/d,vz:(v.dot(B)*aa-v.dot(A)*ab)/d};}
export function rebaseGround(frame,pose,targetFrame=null){const p=canonicalPose(frame,pose),next=targetFrame||makeGroundFrame({version:1,radial:p.radial,east:p.east});return {frame:next,canonical:p,pose:poseInFrame(next,p)};}
// Convert from canonical world direction into old Gale source chart only for
// preserved native windows. Actual MOLA4 fallback is global, no fake relief.
export function remoteSourceHeight(frame,x,z,oldGaleHeight){const g=groundCoordinates(frame,x,z),region=regional128Coverage(g.latitudeDeg,g.longitudeDeg);if(region.id==='aeolis-upper'&&oldGaleHeight){const old=galeLocalOffset(g.latitudeDeg,g.longitudeDeg),h=oldGaleHeight(...old);if(Number.isFinite(h))return h;}if(region.weight>0)return activeMola16Elevation(g.latitudeDeg,g.longitudeDeg,globalMolaElevation(g.latitudeDeg,g.longitudeDeg))-GALE_SITE.datumElevationM;const old=galeLocalOffset(g.latitudeDeg,g.longitudeDeg);if(Math.max(Math.abs(old[0]),Math.abs(old[1]))<=GLOBAL_FLIGHT.chartExtentM&&oldGaleHeight){const v=oldGaleHeight(...old);if(Number.isFinite(v))return v;}return activeMola16Elevation(g.latitudeDeg,g.longitudeDeg,globalMolaElevation(g.latitudeDeg,g.longitudeDeg))-GALE_SITE.datumElevationM;}
let active=null,revision=0,lastSourceRevision=mola16SourceRevision();
export function activateGroundFrame(frame){const next=normalizeGroundFrame(frame),key=next?JSON.stringify(next):'home',old=active?JSON.stringify(active):'home';if(key!==old){active=next;radialCache=null;revision++;}return active;}
export const activeGroundFrame=()=>active;
export function groundFrameRevision(){const source=mola16SourceRevision();if(source!==lastSourceRevision){lastSourceRevision=source;revision++;}return revision;}
export const activeGroundCoordinates=(x,z)=>groundCoordinates(active,x,z);
export const activeGroundOffset=(lat,lon)=>groundOffset(active,lat,lon);
export function homeLocationInActive(x,z){if(!active)return {x,z,visible:true};const radial=groundRadial(null,x,z),xy=radialToGround(active,radial);if(!xy)return {x:1e10,z:1e10,visible:false};return {x:xy[0],z:xy[1],visible:Math.hypot(...xy)<5000};}
