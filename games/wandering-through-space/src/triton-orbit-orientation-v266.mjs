// Render-only nominal IAU Triton orientation, same frozen epoch as source centres.
// PCK00011 (2022) and NAIF0012 LSK; no real-time observed attitude or light-time.
import * as T from '../vendor/three/three.module.min.js';
export const TRITON_ORIENTATION_SOURCE=Object.freeze({
 pck:'https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc',
 pckSha256:'3dff7b1dbeceaa01f25467767d3fa25816051c85d162d1edf04acb310ee28bb1',
 lsk:'https://naif.jpl.nasa.gov/pub/naif/generic_kernels/lsk/naif0012.tls',
 lskSha256:'678e32bdb5a744117a467cd9601cd6b373f0e9bc9bbde1371d5eee39600a039b',
 frame:'IAU_TRITON',startMs:1798243200000,endMs:1800057600000,
 mapRegistration:'https://www.lpi.usra.edu/icy_moons/neptune/triton/',
 note:'Nominal IAU orientation evaluated at frozen game centre epoch. Historical 1989 map; no observed current attitude or apparent light-time.'
});
const DEG=Math.PI/180,J2000=946728000000,DAY=86400,EPS=84381.448/3600*DEG;
const phases=[[177.85,52.316],[355.700,104.632],[533.550,156.948],[711.400,209.264],[889.250,261.580],[1067.100,313.896],[1244.950,366.212],[1422.800,418.528],[1600.650,470.844]];
const raTerms=[-32.35,-6.28,-2.08,-.74,-.28,-.11,-.07,-.02,-.01],decTerms=[22.55,2.10,.55,.16,.05,.02,.01,0,0],pmTerms=[22.25,6.73,2.05,.74,.28,.11,.05,.02,.01];
export const tritonOrientationEpochValid=epoch=>Number.isFinite(epoch)&&epoch>=TRITON_ORIENTATION_SOURCE.startMs&&epoch<=TRITON_ORIENTATION_SOURCE.endMs;
const rad=n=>((n%360)+360)%360*DEG;
export function tritonModelET(epoch){
 if(!tritonOrientationEpochValid(epoch))return null;
 const tt=(epoch-J2000)/1000+69.184;let et=tt;
 for(let i=0;i<3;i++){const m=6.239996+1.99096871e-7*et;et=tt+.001657*Math.sin(m+.01671*Math.sin(m));}
 return et;
}
export function tritonSourceToGame(epoch,out=new T.Quaternion()){
 const et=tritonModelET(epoch);if(et===null)return null;
 const d=et/DAY,t=d/36525,angles=phases.map(([a,b])=>rad(a+b*t));
 const sum=(coeff,fn)=>coeff.reduce((n,c,i)=>n+c*fn(angles[i]),0);
 const a=rad(299.36+sum(raTerms,Math.sin)),dec=rad(41.17+sum(decTerms,Math.cos));
 const w=rad(296.53-61.2572637*d+sum(pmTerms,Math.sin));
 const north=new T.Vector3(Math.cos(dec)*Math.cos(a),Math.cos(dec)*Math.sin(a),Math.sin(dec)),node=new T.Vector3(-Math.sin(a),Math.cos(a),0),side=new T.Vector3().crossVectors(north,node);
 const x=node.clone().multiplyScalar(Math.cos(w)).addScaledVector(side,Math.sin(w)),y=node.multiplyScalar(-Math.sin(w)).addScaledVector(side,Math.cos(w));
 // J2000 equatorial -> ECLIPJ2000 -> game (X,Z,-Y).
 const convert=v=>new T.Vector3(v.x,-Math.sin(EPS)*v.y+Math.cos(EPS)*v.z,-Math.cos(EPS)*v.y-Math.sin(EPS)*v.z);
 // PIA18668 map is shifted to 0–360 east, and ordinary sphere u=0 is -X.
 // Local sphere axes (-IAU X, IAU Z, +IAU Y).
 return out.setFromRotationMatrix(new T.Matrix4().makeBasis(convert(x.negate()),convert(north),convert(y))).normalize();
}
