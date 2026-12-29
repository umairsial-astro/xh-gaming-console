// Render-only historical IAU body-axis model. No physical flight/route state.
// NASA/JPL NAIF pck00011.tpc (2022), corrected IAU Phobos orientation; UTC/TDB
// conversion from naif0012.tls. The game centre snapshot is fixed.
import * as T from '../vendor/three/three.module.min.js';
export const PHOBOS_ORIENTATION_SOURCE=Object.freeze({
 pck:'https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc',
 pckSha256:'3dff7b1dbeceaa01f25467767d3fa25816051c85d162d1edf04acb310ee28bb1',
 lsk:'https://naif.jpl.nasa.gov/pub/naif/generic_kernels/lsk/naif0012.tls',
 lskSha256:'678e32bdb5a744117a467cd9601cd6b373f0e9bc9bbde1371d5eee39600a039b',
 frame:'IAU_PHOBOS',startMs:1798243200000,endMs:1800057600000,
 note:'Historical IAU rotational model evaluated at same frozen centre epoch; 2014 source shape carries nominal IAU frame. No apparent light-time or observed current orientation.'
});
const DEG=Math.PI/180,J2000=946728000000,DAY=86400,EPS=84381.448/3600*DEG;
const phases=[[190.72646643,15917.10818695,0],[21.46892470,31834.27934054,0],[332.86082793,19139.89694742,0],[394.93256437,38280.79631835,0],[189.63271560,41215158.18420050,12.711923222]];
const raTerms=[-1.78428399,.02212824,-.01028251,-.00475595],decTerms=[-1.07516537,.00668626,-.00648740,.00281576],pmTerms=[1.42421769,-.02273783,.00410711,.00631964,-1.143];
export const phobosOrientationEpochValid=epoch=>Number.isFinite(epoch)&&epoch>=PHOBOS_ORIENTATION_SOURCE.startMs&&epoch<=PHOBOS_ORIENTATION_SOURCE.endMs;
const rad=n=>((n%360)+360)%360*DEG;
// Input from original game UTC snapshot; the published fixed leap kernel
// has TAI-UTC=37 sec within this bounded historical game date window.
export function phobosModelET(epoch){
 if(!phobosOrientationEpochValid(epoch))return null;
 const tt=(epoch-J2000)/1000+69.184;let et=tt;
 for(let i=0;i<3;i++){const m=6.239996+1.99096871e-7*et;et=tt+.001657*Math.sin(m+.01671*Math.sin(m));}
 return et;
}
export function phobosSourceToGame(epoch,out=new T.Quaternion()){
 const et=phobosModelET(epoch);if(et===null)return null;
 const d=et/DAY,t=d/36525,angles=phases.map(([a,b,c])=>rad(a+b*t+c*t*t));
 const sum=(coeff,fn)=>coeff.reduce((n,c,i)=>n+c*fn(angles[i]),0);
 const a=rad(317.67071657-.10844326*t+sum(raTerms,Math.sin)),dec=rad(52.88627266-.06134706*t+sum(decTerms,Math.cos));
 const w=rad(35.18774440+1128.84475928*d+9.536137031212154e-9*d*d+sum(pmTerms,Math.sin));
 const north=new T.Vector3(Math.cos(dec)*Math.cos(a),Math.cos(dec)*Math.sin(a),Math.sin(dec)),node=new T.Vector3(-Math.sin(a),Math.cos(a),0),side=new T.Vector3().crossVectors(north,node);
 const x=node.clone().multiplyScalar(Math.cos(w)).addScaledVector(side,Math.sin(w)),y=node.multiplyScalar(-Math.sin(w)).addScaledVector(side,Math.cos(w));
 // J2000 equatorial -> SPICE ECLIPJ2000 -> game's (X,Z,-Y).
 const convert=v=>new T.Vector3(v.x,-Math.sin(EPS)*v.y+Math.cos(EPS)*v.z,-Math.cos(EPS)*v.y-Math.sin(EPS)*v.z);
 // Source GLB axes X=IAU X, Y=IAU Z, Z=-IAU Y.
 return out.setFromRotationMatrix(new T.Matrix4().makeBasis(convert(x),convert(north),convert(y.negate()))).normalize();
}
