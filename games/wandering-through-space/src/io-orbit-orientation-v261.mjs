// Render-only historical IAU body-axis model. No physical flight/route state.
// NASA/JPL NAIF pck00011.tpc (2022), nominal IAU Io orientation; UTC/TDB
// conversion from naif0012.tls. The game centre snapshot is fixed.
import * as T from '../vendor/three/three.module.min.js';
export const IO_ORIENTATION_SOURCE=Object.freeze({
 pck:'https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc',
 pckSha256:'3dff7b1dbeceaa01f25467767d3fa25816051c85d162d1edf04acb310ee28bb1',
 lsk:'https://naif.jpl.nasa.gov/pub/naif/generic_kernels/lsk/naif0012.tls',
 lskSha256:'678e32bdb5a744117a467cd9601cd6b373f0e9bc9bbde1371d5eee39600a039b',
 frame:'IAU_IO',startMs:1798243200000,endMs:1800057600000,
 note:'Historical IAU rotational model evaluated at same frozen centre epoch; historical USGS map uses IAU2000 body-fixed frame. No apparent light-time or observed current orientation.'
});
const DEG=Math.PI/180,J2000=946728000000,DAY=86400,EPS=84381.448/3600*DEG;
const phases=[[283.90,4850.7,0],[355.80,1191.3,0]];
const raTerms=[.094,.024],decTerms=[.040,.011],pmTerms=[-.085,-.022];
export const ioOrientationEpochValid=epoch=>Number.isFinite(epoch)&&epoch>=IO_ORIENTATION_SOURCE.startMs&&epoch<=IO_ORIENTATION_SOURCE.endMs;
const rad=n=>((n%360)+360)%360*DEG;
// Input from original game UTC snapshot; the published fixed leap kernel
// has TAI-UTC=37 sec within this bounded historical game date window.
export function ioModelET(epoch){
 if(!ioOrientationEpochValid(epoch))return null;
 const tt=(epoch-J2000)/1000+69.184;let et=tt;
 for(let i=0;i<3;i++){const m=6.239996+1.99096871e-7*et;et=tt+.001657*Math.sin(m+.01671*Math.sin(m));}
 return et;
}
export function ioSourceToGame(epoch,out=new T.Quaternion()){
 const et=ioModelET(epoch);if(et===null)return null;
 const d=et/DAY,t=d/36525,angles=phases.map(([a,b,c])=>rad(a+b*t+c*t*t));
 const sum=(coeff,fn)=>coeff.reduce((n,c,i)=>n+c*fn(angles[i]),0);
 const a=rad(268.05-.009*t+sum(raTerms,Math.sin)),dec=rad(64.50+.003*t+sum(decTerms,Math.cos));
 const w=rad(200.39+203.4889538*d+sum(pmTerms,Math.sin));
 const north=new T.Vector3(Math.cos(dec)*Math.cos(a),Math.cos(dec)*Math.sin(a),Math.sin(dec)),node=new T.Vector3(-Math.sin(a),Math.cos(a),0),side=new T.Vector3().crossVectors(north,node);
 const x=node.clone().multiplyScalar(Math.cos(w)).addScaledVector(side,Math.sin(w)),y=node.multiplyScalar(-Math.sin(w)).addScaledVector(side,Math.cos(w));
 // J2000 equatorial -> SPICE ECLIPJ2000 -> game's (X,Z,-Y).
 const convert=v=>new T.Vector3(v.x,-Math.sin(EPS)*v.y+Math.cos(EPS)*v.z,-Math.cos(EPS)*v.y-Math.sin(EPS)*v.z);
 // Ordinary source equirectangular sphere axes X=IAU X, Y=IAU Z, Z=-IAU Y.
 return out.setFromRotationMatrix(new T.Matrix4().makeBasis(convert(x),convert(north),convert(y.negate()))).normalize();
}
