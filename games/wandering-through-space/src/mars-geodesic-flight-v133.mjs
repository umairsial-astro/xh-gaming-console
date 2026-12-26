import {activeMola16Elevation} from './mars-mola16-v144.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {GALE_SITE,galeCoordinates,galeLocalOffset} from './gale-measured-terrain-v118.mjs';
import {globalMolaElevation,BROAD_MARS} from './mars-global-mola4-v132.mjs';
// Browser-game sphere/tangent rendering only. AGL/source data are coarse;
// no real orbital/flight dynamics. Ground outside broad chart is not installed.
export const GLOBAL_FLIGHT=Object.freeze({minimumClearanceM:12000,referenceRadiusM:3396190,visualRadiusM:3389500,chartExtentM:BROAD_MARS.extentM});
const RAD=Math.PI/180,a=GALE_SITE.latitudeDeg*RAD,b=GALE_SITE.longitudeDeg*RAD,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),rotation=new T.Matrix4().set(cb,0,-sb,0,ca*sb,sa,ca*cb,0,sa*sb,-ca,sa*cb,0,0,0,0,1),inverse=rotation.clone().transpose();
const V=a=>new T.Vector3(...a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function radialFromGeo(lat,lon){const p=lat*RAD,q=lon*RAD;return new T.Vector3(Math.cos(p)*Math.sin(q),Math.sin(p),Math.cos(p)*Math.cos(q)).applyMatrix4(rotation).normalize();}
export function geoFromRadial(radial){const v=radial.clone().normalize().applyMatrix4(inverse);return {latitudeDeg:Math.asin(clamp(v.y,-1,1))/RAD,longitudeDeg:Math.atan2(v.x,v.z)/RAD};}
export function chartRadial(x,z){const g=galeCoordinates(x,z);return radialFromGeo(g.latitudeDeg,g.longitudeDeg);}
export function chartBasis(x,z){const radial=chartRadial(x,z),east=chartRadial(x+1,z).sub(chartRadial(x-1,z));east.addScaledVector(radial,-east.dot(radial)).normalize();const south=new T.Vector3().crossVectors(east,radial).normalize();return {radial,east,south};}
export function validGeodesic(s){return !!s&&s.version===1&&[s.radial,s.east].every(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)&&Math.hypot(...a)>.5)&&Math.abs(V(s.radial).normalize().dot(V(s.east).normalize()))<.05;}
export function basisFor(s){const radial=V(s.radial).normalize(),east=V(s.east);east.addScaledVector(radial,-east.dot(radial)).normalize();return {radial,east,south:new T.Vector3().crossVectors(east,radial).normalize()};}
function state(radial,east){return {version:1,radial:radial.toArray(),east:east.toArray()};}
export function beginGeodesic(x,z){const t=chartBasis(x,z);return state(t.radial,t.east);}
export function normalizeGeodesic(s){if(!validGeodesic(s))return null;const t=basisFor(s);return state(t.radial,t.east);}
export function geodesicCoordinates(s){return geoFromRadial(basisFor(s).radial);}
export function geodesicChartXY(s){const g=geodesicCoordinates(s);return galeLocalOffset(g.latitudeDeg,g.longitudeDeg);}
export function insideMappedChart(x,z,margin=12){return Number.isFinite(x+z)&&Math.max(Math.abs(x),Math.abs(z))<=GLOBAL_FLIGHT.chartExtentM-margin;}
export function geodesicClearance(s,anchorGround,altitude){const g=geodesicCoordinates(s);const sourceM=activeMola16Elevation(g.latitudeDeg,g.longitudeDeg,globalMolaElevation(g.latitudeDeg,g.longitudeDeg))-GALE_SITE.datumElevationM;return {terrainM:sourceM,clearanceM:anchorGround+altitude-sourceM,coordinates:g};}
// Parallel transport the local axes with the manually commanded great-circle
// displacement. No longitude wrapping, pole axis reset, or position teleport.
export function stepGeodesic(s,dx,dz){const t=basisFor(s),distance=Math.hypot(dx,dz);if(!Number.isFinite(distance)||distance===0)return state(t.radial,t.east);const tangent=t.east.clone().multiplyScalar(dx/distance).addScaledVector(t.south,dz/distance),axis=new T.Vector3().crossVectors(t.radial,tangent).normalize(),q=new T.Quaternion().setFromAxisAngle(axis,distance/GLOBAL_FLIGHT.referenceRadiusM);return state(t.radial.applyQuaternion(q).normalize(),t.east.applyQuaternion(q).normalize());}
export function transportToChartPoint(s,x,z){const t=basisFor(s),n=chartRadial(x,z),q=new T.Quaternion().setFromUnitVectors(t.radial,n);return state(n,t.east.applyQuaternion(q).normalize());}
export function localHeadingToChart(s,heading,x,z){const from=basisFor(s),to=chartBasis(x,z),dir=from.east.clone().multiplyScalar(Math.sin(heading)).addScaledVector(from.south,Math.cos(heading));return Math.atan2(dir.dot(to.east),dir.dot(to.south));}
// Inverse differential, so the chart transition does not change the actual
// source-ground displacement per tick. Near broad mapped boundary it is finite.
export function tangentVelocityToChart(s,vx,vz,x,z){const f=basisFor(s),v=f.east.clone().multiplyScalar(vx).addScaledVector(f.south,vz),A=chartRadial(x+1,z).sub(chartRadial(x-1,z)).multiplyScalar(GLOBAL_FLIGHT.referenceRadiusM/2),B=chartRadial(x,z+1).sub(chartRadial(x,z-1)).multiplyScalar(GLOBAL_FLIGHT.referenceRadiusM/2),aa=A.dot(A),ab=A.dot(B),bb=B.dot(B),det=aa*bb-ab*ab;if(det<1e-8)return [vx,vz];const av=A.dot(v),bv=B.dot(v);return [(av*bb-bv*ab)/det,(bv*aa-av*ab)/det];}
export function chartVelocityToTangent(s,vx,vz,x,z){const t=basisFor(s),A=chartRadial(x+1,z).sub(chartRadial(x-1,z)).multiplyScalar(GLOBAL_FLIGHT.referenceRadiusM/2),B=chartRadial(x,z+1).sub(chartRadial(x,z-1)).multiplyScalar(GLOBAL_FLIGHT.referenceRadiusM/2),v=A.multiplyScalar(vx).addScaledVector(B,vz);return [v.dot(t.east),v.dot(t.south)];}
export function globalFlightFrame(s,absoluteY){const t=basisFor(s),point=t.radial.clone().multiplyScalar(GLOBAL_FLIGHT.visualRadiusM+GALE_SITE.datumElevationM+absoluteY),basis=new T.Matrix4().set(t.east.x,t.east.y,t.east.z,0,t.radial.x,t.radial.y,t.radial.z,0,t.south.x,t.south.y,t.south.z,0,0,0,0,1),quaternion=new T.Quaternion().setFromRotationMatrix(basis);return {point,center:point.clone().applyQuaternion(quaternion).multiplyScalar(-.001),quaternion,coordinates:geoFromRadial(t.radial)};}
