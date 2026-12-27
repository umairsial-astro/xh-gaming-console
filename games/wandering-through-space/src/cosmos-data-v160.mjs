import {PLANETS,solarPositionAU,NEARBY_STARS,equatorialDirection,PC_M,AU_M,TAU,D2R,J2000} from './astro-catalog-v105.mjs';
import {DAY_REFERENCE} from './planet-day-reference-v148.mjs';
import {moons} from './cosmos-moons-v160.mjs';

const AU=AU_M/1000, SOL='Solar System';
const profiles={
 mercury:'Impact basins • thin exosphere, no cloud deck',
 venus:'CO₂ blanket • sulfuric acid clouds and superrotation',
 earth:'Ocean and continents • water clouds and storms',
 mars:'Basalt and polar ice • thin CO₂, drifting dust',
 jupiter:'Hydrogen jets and long-lived vortices • no solid surface',
 saturn:'Ammonia haze and ice rings • no solid surface',
 uranus:'Methane haze • nearly sideways axis, narrow rings',
 neptune:'Methane clouds • fast winds, dark vortices',
 moon:'Lunar highlands and maria • exosphere only',
 io:'Sulfurous volcanoes • thin SO₂ atmosphere',
 europa:'Fractured ice above an inferred ocean',
 ganymede:'Grooved icy terrain and older dark plains',
 callisto:'Heavily cratered ancient ice and rock',
 titan:'Nitrogen haze • methane rain, lakes and dunes',
 enceladus:'Icy south polar fractures and water jets',
 triton:'Retrograde orbit • nitrogen frost and plumes'
};
const solar=(id,name,radiusKm,description,extras)=>({
 id,name,radiusKm,description,system:SOL,hostId:'sol',...extras
});
const planets=PLANETS.map(p=>solar(p.id,p.id==='earth'?'Earth':p.name,p.radiusM/1000,profiles[p.id],
 {color:p.color,planet:true,massKg:p.massKg,gravity:p.equatorialGravityMps2,year:p.periodYr,...(DAY_REFERENCE[p.id]||{siderealHours:24.623,tiltDeg:25.19})}));
const satellites=moons.map(([parent,name,radiusKm,...orbit])=>{
 const id=name.toLowerCase();
 return solar(id,name,radiusKm,(profiles[id]||'Satellite of '+parent)+' • approximate orbit',
 {parent,orbit,siderealHours:orbit[6]*24});
});
// Synthetic survey volumes and sample densities. No asteroid locations inferred.
const regions=[
 ['main-belt','Main asteroid belt',2.7,'Between Mars and Jupiter · Includes rocky and carbon-rich asteroids. Jupiter’s orbital resonances leave gaps in the belt.'],
 ['trojans-l4','Jupiter Trojans L4',5.2,'About 60° ahead of Jupiter · Eurybates and its moon Queta belong to this leading swarm.'],
 ['trojans-l5','Jupiter Trojans L5',5.2,'About 60° behind Jupiter · The binary pair Patroclus and Menoetius belong to this trailing swarm.'],
 ['kuiper','Kuiper belt',43,'Icy disk beyond Neptune · Classical objects orbit at about 40–50 AU. Some stay near the planetary plane and others follow tilted orbits.'],
 ['oort','Oort cloud',10000,'Hypothetical reservoir of long-period comets · Estimated inner edge 2,000–5,000 AU and outer edge 10,000–100,000 AU.']
].map(([id,name,au,note])=>solar(id,name,50000,note+'\nSurvey anchor ≈ '+au.toLocaleString('en-US')+' AU from the Sun.\nParticles are illustrative, with exaggerated density and size.',{region:true,au}));
// NASA Exoplanet Catalog, detail tables, https://science.nasa.gov/exoplanet-catalog/{slug}/
// Semi-major axis in AU, period in days, estimated radius in Earth radii.
// Host sphere radii are rounded visual estimates. No measured spin, orbital
// phases, surface textures, climate or atmosphere implied by the game art.
const systems=[
 ['proxima','proxima-centauri',.154,[['b',.04848,11.2,1.02],['d',.02881,5.1,.692]]],
 ['ross128','ross-128',.2,[['b',.0496,9.9,1.11]]],
 ['teegarden','teegardens-star',.12,[['b',.0259,4.9,1.05],['c',.0455,11.4,1.02],['d',.0791,26.1,.954]]]
].flatMap(([id,slug,r,worlds])=>{
 const {name,distancePc,color}=NEARBY_STARS.find(s=>s.id===id);
 const anchor=equatorial(equatorialDirection(id)).map(x=>x*distancePc*PC_M/1000);
 return [{id,system:name,name,hostId:id,star:true,anchor,radiusKm:r*695700,color,
 description:'Red dwarf • catalog direction and distance, estimated size'},
 ...worlds.map(([k,au,days,radius],i)=>({id:id+'-'+k,system:name,name:name+' '+k,hostId:id,
 radiusKm:radius*6371,au,days,phase:i*2.4,source:'https://science.nasa.gov/exoplanet-catalog/'+slug+'-'+k+'/',
 description:days+' d orbit • size estimated, surface and orbital phase imagined'}))];
});
export const BODIES=[
 solar('sol','Sun',695700,'Solar photosphere • Solar System Scope illustration · CC BY 4.0',{star:true,siderealHours:609,tiltDeg:7.25}),
 ...planets,solar('pluto','Pluto',1188.3,'Nitrogen ice plains • tenuous atmosphere',{siderealHours:-153.29,tiltDeg:122.5}),
 ...regions,...satellites,...systems
];
const index=new Map(BODIES.map(b=>[b.id,b]));
function ecliptic([x,y,z]){return [x,z,-y];}
function equatorial([x,y,z]){
 const a=23.43928*D2R;
 return ecliptic([x,y*Math.cos(a)+z*Math.sin(a),z*Math.cos(a)-y*Math.sin(a)]);
}
const add=(a,b)=>a.map((n,i)=>n+b[i]);
function rz([x,y,z],angle){
 const c=Math.cos(angle),s=Math.sin(angle);
 return [x*c-y*s,x*s+y*c,z];
}
function rx([x,y,z],angle){return [x,y*Math.cos(angle)-z*Math.sin(angle),y*Math.sin(angle)+z*Math.cos(angle)];}
// Fixed mean elements with no perturbations, precession or light-time correction.
function ellipse([a,e,w,m,incl,node,period,ra,dec],days){
 const M=(m*D2R+days/period*TAU)%TAU;
 let E=M;
 for(let i=0;i<10;i++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));
 const q=rz(rx(rz([a*(Math.cos(E)-e),a*Math.sqrt(1-e*e)*Math.sin(E),0],w*D2R),incl*D2R),node*D2R);
 if(ra==null)return ecliptic(q);
 return equatorial(rz(rx(q,(90-dec)*D2R),(ra+90)*D2R));
}
const pole={uranus:[257.31,-15.18],neptune:[299.36,43.46],pluto:[132.99,-6.16]};
function locate(b,ms){
 const jd=ms/86400000+2440587.5,days=jd-J2000;
 if(b.anchor)return b.anchor;
 if(b.id==='sol')return [0,0,0];
 if(b.planet){
  const bary=ecliptic(solarPositionAU(b.id,jd)).map(x=>x*AU);
  if(b.id==='earth')return add(bary,ellipse(index.get('moon').orbit,days).map(x=>-x*.01215));
  return bary;
 }
 // Standish & Williams, J2000 mean elements (DE405), frozen at epoch.
 if(b.id==='pluto')return ellipse([39.48211675*AU,.2488273,113.76498,14.86012,17.140012,110.303937,90560],days);
 if(b.parent){
  const orbit=pole[b.parent]?b.orbit.slice(0,7).concat(pole[b.parent]):b.orbit;
  return add(positionKm(b.parent,ms),ellipse(orbit,days));
 }
 if(b.id.startsWith('trojans')){
  const [x,y,z]=positionKm('jupiter',ms);
  return ecliptic(rz([x,-z,y],(b.id.endsWith('4')?1:-1)*TAU/6));
 }
 const angle=b.region?({kuiper:2,oort:4,'main-belt':1}[b.id]):b.phase+TAU*days/b.days;
 return add(positionKm(b.hostId,ms),ecliptic(rz([b.au*AU,0,0],angle)));
}
let epoch;
const cache=new Map();
// Game frame X, Y, Z = heliocentric ecliptic X, Z, -Y (kilometres).
export function positionKm(id,unixMs=Date.now()){
 if(epoch!==unixMs){cache.clear();epoch=unixMs;}
 if(!index.has(id)||!Number.isFinite(unixMs))throw new RangeError('Unknown body or invalid epoch');
 if(!cache.has(id))cache.set(id,locate(index.get(id),unixMs));
 return cache.get(id).slice();
}
