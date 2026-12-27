// Registered historical NASA/USGS Mars optical renderer only. No terrain or mission state.
import * as T from '../vendor/three/three.module.min.js';
export const MARS_MDIM=Object.freeze({source:'NASA Viking imagery · NASA Ames colourized mosaic · USGS Astrogeology MDIM2.1',url:'https://astrogeology.usgs.gov/search/map/mars_viking_colorized_global_mosaic_232m',manifest:'assets/mars-globe/mdim21-manifest.json',high:[2048,1024],low:[512,256],radialAxesKm:[3396.19,3376.2],meanKm:3389.5});
const RAD=Math.PI/180,TAU=2*Math.PI,wrap=(n,p)=>((n%p)+p)%p;
const Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1);
export function marsMdimAsset(quality='balanced'){
 const low=quality==='low';return {map:new URL('../assets/mars-globe/Mars-MDIM21-'+(low?'low':'high')+'.webp',import.meta.url).href,marsMdimSource:true,marsMdimSize:low?MARS_MDIM.low:MARS_MDIM.high,source:MARS_MDIM.source+' · processed historical optical, not current weather'};
}
// Exact same artistic spin and pole tilt used by the existing station scene.
// No actual epoch-specific prime meridian or astronomical orientation claim.
export function marsVisualRotation(body,unixMs,out=new T.Quaternion(),spin=new T.Quaternion()){
 const period=Math.abs(body.siderealHours||24)*3600000;
 return out.setFromAxisAngle(Z,(body.tiltDeg||0)*RAD).multiply(spin.setFromAxisAngle(Y,((unixMs%period)/period)*TAU*Math.sign(body.siderealHours||1)));
}
export function marsMdimBodyUV(v){
 const x=v.x,y=v.y,z=v.z,lat=Math.atan2(y,Math.hypot(x,z)),lon=Math.atan2(x,z);
 return {u:wrap(lon/TAU+.5,1),v:lat/Math.PI+.5,latitudeDeg:lat/RAD,longitudeDeg:Math.hypot(x,z)<1e-12?null:lon/RAD};
}
export function applyMdimFallbackUV(globe,active){
 const g=globe?.geometry,uv=g?.attributes?.uv,p=g?.attributes?.position;if(!p||!uv)return;
 const base=globe.userData.mdimBaseUV??=Float32Array.from(uv.array);
 if(globe.userData.mdimUVActive===active)return;globe.userData.mdimUVActive=active;
 const flatten=MARS_MDIM.radialAxesKm[1]/MARS_MDIM.radialAxesKm[0];
 for(let i=0;i<uv.count;i++)uv.setXY(i,active?base[i*2]+.25:base[i*2],active?.5+Math.atan2(p.getY(i)*flatten,Math.hypot(p.getX(i),p.getZ(i)))/Math.PI:base[i*2+1]);
 uv.needsUpdate=true;
}
