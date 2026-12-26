import * as T from '../vendor/three/three.module.min.js';
import {marsLocalSolar} from './planet-solar-time-v147.mjs';
import {groundCoordinates,groundTangent,activeGroundFrame} from './mars-ground-frame-v134.mjs';
import {basisFor,geoFromRadial,radialFromGeo} from './mars-geodesic-flight-v133.mjs';
const defaultGeo={latitudeDeg:-4.6000066,longitudeDeg:137.40000945};
export function marsSolarContext(m){const q=m?.manualSpace,a=m?.spaceTravel?.anchor;if(q?.geodesic){const basis=basisFor(q.geodesic);return {...geoFromRadial(basis.radial),basis};}
 let x,z,frame=m?.groundFrame||activeGroundFrame();if(q&&a){x=a.x+q.positionM[0];z=a.z+q.positionM[2];frame=a.groundFrame||frame;}else if(m?.surface?.flight?.piloting||m?.surface?.interior?.kind==='ship'){x=m.surface.flight.x;z=m.surface.flight.z;}else {[x,,z]=m?.player?.positionM||[0,0,0];}
 if(!Number.isFinite(x+z))return defaultGeo;return {...groundCoordinates(frame,x,z),basis:groundTangent(frame,x,z)};}
export function marsSolarAt(elapsed,context=defaultGeo){const geo=context||defaultGeo,s=marsLocalSolar(elapsed,geo.latitudeDeg,geo.longitudeDeg);let direction=new T.Vector3(...s.direction);
 // Geographic north/east vs transported source chart axes: project true
 // authored Sun direction into current scene tangent (also valid at poles).
 if(geo.basis){const t=geo.basis,rad=t.radial,east=radialFromGeo(0,geo.longitudeDeg+.001).sub(radialFromGeo(0,geo.longitudeDeg-.001));east.addScaledVector(rad,-east.dot(rad)).normalize();const south=new T.Vector3().crossVectors(east,rad).normalize(),v=east.multiplyScalar(direction.x).addScaledVector(rad,direction.y).addScaledVector(south,direction.z);direction.set(v.dot(t.east),v.dot(t.radial),v.dot(t.south)).normalize();}
 return {...s,direction};}
