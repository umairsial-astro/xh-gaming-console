import {extensionDate,extendedMajorEcliptic,extendedMajorInfo} from './horizons-extension-cache-v207.mjs';
// Educational atlas only. Current flight positionKm is intentionally unchanged.
import {hasSmallBodyReference,smallBodyCenterAU,smallBodySourceSelection} from './small-body-atlas-v183.mjs';
import {AU_M,ID_MAP,physicalSelection} from './astro-catalog-v105.mjs';
import {positionKm} from './cosmos-data-v160.mjs';
import {horizonsEclipticCenterKm,horizonsReferenceInfo,isHorizonsDate,HORIZONS_REFERENCE} from './solar-ephemeris-v176.mjs';
export const PLUTO_REFERENCE=Object.freeze({id:'pluto',name:'Pluto',kind:'dwarf planet',radiusM:1188300,massKg:1.303e22,equatorialGravityMps2:.62,color:'#c29a82',source:'https://nssdc.gsfc.nasa.gov/planetary/factsheet/plutofact.html',provenance:'Measured mean radius and mass; spherical reference, not full source-mapped terrain.'});
const extras={sol:{massKg:1.9884e30},moon:{massKg:7.346e22,equatorialGravityMps2:1.62}};
export const atlasSolarEpochMs=jd=>(jd-2440587.5)*86400000;
export function atlasSolarPositionAU(id,jd){
 const ms=atlasSolarEpochMs(jd);if(hasSmallBodyReference(id))return smallBodyCenterAU(id,ms);const p=horizonsEclipticCenterKm(id,ms)||(ms>HORIZONS_REFERENCE.endMs?extendedMajorEcliptic(id,ms):null);
 if(p)return p.map(v=>v*1000/AU_M);
 // Match existing game's labelled approximate catalogue when dated source not available.
 const [x,y,z]=positionKm(id,ms);return [x,-z,y].map(v=>v*1000/AU_M);
}
export function atlasSolarSourceLabel(jd){const ms=atlasSolarEpochMs(jd);return isHorizonsDate(ms)||extensionDate(ms)?'NASA/JPL Horizons · dated geometric centres':'Approximate planetary catalogue · dated small bodies unavailable';}
export function sourceAtlasSelection(id,layer,jd){
 if(layer!=='solar')return physicalSelection(id,layer,jd);
 if(hasSmallBodyReference(id))return smallBodySourceSelection(id,atlasSolarEpochMs(jd));
 let object=id==='pluto'?PLUTO_REFERENCE:ID_MAP[id];
 if(!object||!HORIZONS_REFERENCE.ids.includes(id))return null;
 if(extras[id])object=Object.freeze({...object,...extras[id]});
 const ms=atlasSolarEpochMs(jd),info=horizonsReferenceInfo(id,ms)||(ms>HORIZONS_REFERENCE.endMs?extendedMajorInfo(id,ms):null),xyz=atlasSolarPositionAU(id,jd).map(x=>x*AU_M);
 if(info)object=Object.freeze({...object,name:id==='earth'?'Earth':object.name,provenance:'NASA/JPL Horizons computed geometric body-center state at selected epoch, interpolated within declared source coverage. Physical attributes retained from numerical NASA/JPL sources.',source:'https://ssd.jpl.nasa.gov/horizons/'});
 // Fallback geometry now includes separately estimated Earth and Moon
 // centres. Keep the legacy physical catalogue object immutable, but do
 // not display its obsolete barycentre/no-lunar-position descriptions.
 else if(id==='earth')object=Object.freeze({...object,provenance:'Approximate catalogue Earth-centre estimate: the modeled Earth–Moon barycenter is corrected using a fixed mean lunar orbit. Outside dated Horizons coverage; not an observed or accuracy-certified position. Physical attributes are Earth.'});
 else if(id==='moon')object=Object.freeze({...object,provenance:'Approximate lunar-centre estimate from the fixed mean lunar orbit relative to the modeled Earth centre. Outside dated Horizons coverage; no date-accurate lunar ephemeris is available here. Physical size remains source referenced.'});
 return {id,object,layer,xyz,distanceM:Math.hypot(...xyz),unit:'AU',frame:'Geometric Sun center, J2000 ecliptic',epoch:new Date(ms).toISOString(),referenceOnly:true,ephemerisSource:info?'horizons-dated':'approximate-catalogue',sourceInfo:info};
}
