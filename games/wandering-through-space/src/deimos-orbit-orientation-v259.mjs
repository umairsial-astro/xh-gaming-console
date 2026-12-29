// Render-only historical IAU body-axis model. No physical flight/route state.
// NASA/JPL NAIF pck00011.tpc (2022), nominal IAU Deimos orientation; UTC/TDB
// conversion from naif0012.tls. The game centre snapshot is fixed.
import * as T from '../vendor/three/three.module.min.js';
export const DEIMOS_ORIENTATION_SOURCE=Object.freeze({
 pck:'https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc',
 pckSha256:'3dff7b1dbeceaa01f25467767d3fa25816051c85d162d1edf04acb310ee28bb1',
 lsk:'https://naif.jpl.nasa.gov/pub/naif/generic_kernels/lsk/naif0012.tls',
 lskSha256:'678e32bdb5a744117a467cd9601cd6b373f0e9bc9bbde1371d5eee39600a039b',
 frame:'IAU_DEIMOS',startMs:1798243200000,endMs:1800057600000,
 note:'Historical IAU rotational model evaluated at same frozen centre epoch; 2023 corrected source shape carries nominal IAU frame. No apparent light-time or observed current orientation.'
});
const DEG=Math.PI/180,J2000=946728000000,DAY=86400,EPS=84381.448/3600*DEG;
const phases=[[121.46893664,660.22803474,0],[231.05028581,660.99123540,0],[251.37314025,1320.50145245,0],[217.98635955,38279.96125550,0],[196.19729402,19139.83628608,0]];
const raTerms=[3.09217726,.22980637,.06418655,.02533537,.00778695],decTerms=[1.83936004,.14325320,.01911409,-.01482590,.00192430],pmTerms=[-2.73954829,-.39968606,-.06563259,-.02912940,.01699160];
export const deimosOrientationEpochValid=epoch=>Number.isFinite(epoch)&&epoch>=DEIMOS_ORIENTATION_SOURCE.startMs&&epoch<=DEIMOS_ORIENTATION_SOURCE.endMs;
const rad=n=>((n%360)+360)%360*DEG;
// Input from original game UTC snapshot; the published fixed leap kernel
// has TAI-UTC=37 sec within this bounded historical game date window.
export function deimosModelET(epoch){
 if(!deimosOrientationEpochValid(epoch))return null;
 const tt=(epoch-J2000)/1000+69.184;let et=tt;
 for(let i=0;i<3;i++){const m=6.239996+1.99096871e-7*et;et=tt+.001657*Math.sin(m+.01671*Math.sin(m));}
 return et;
}
export function deimosSourceToGame(epoch,out=new T.Quaternion()){
 const et=deimosModelET(epoch);if(et===null)return null;
 const d=et/DAY,t=d/36525,angles=phases.map(([a,b,c])=>rad(a+b*t+c*t*t));
 const sum=(coeff,fn)=>coeff.reduce((n,c,i)=>n+c*fn(angles[i]),0);
 const a=rad(316.65705808-.10518014*t+sum(raTerms,Math.sin)),dec=rad(53.50992033-.05979094*t+sum(decTerms,Math.cos));
 const w=rad(79.39932954+285.16188899*d+sum(pmTerms,Math.sin));
 const north=new T.Vector3(Math.cos(dec)*Math.cos(a),Math.cos(dec)*Math.sin(a),Math.sin(dec)),node=new T.Vector3(-Math.sin(a),Math.cos(a),0),side=new T.Vector3().crossVectors(north,node);
 const x=node.clone().multiplyScalar(Math.cos(w)).addScaledVector(side,Math.sin(w)),y=node.multiplyScalar(-Math.sin(w)).addScaledVector(side,Math.cos(w));
 // J2000 equatorial -> SPICE ECLIPJ2000 -> game's (X,Z,-Y).
 const convert=v=>new T.Vector3(v.x,-Math.sin(EPS)*v.y+Math.cos(EPS)*v.z,-Math.cos(EPS)*v.y-Math.sin(EPS)*v.z);
 // Source GLB axes X=IAU X, Y=IAU Z, Z=-IAU Y.
 return out.setFromRotationMatrix(new T.Matrix4().makeBasis(convert(x),convert(north),convert(y.negate()))).normalize();
}
