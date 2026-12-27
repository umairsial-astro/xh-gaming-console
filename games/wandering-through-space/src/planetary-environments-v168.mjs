import {profile as mercury} from './planetary/mercury.mjs';
import {profile as venus} from './planetary/venus.mjs';
import {profile as earth} from './planetary/earth.mjs';
import {profile as jupiter} from './planetary/jupiter.mjs';
import {profile as saturn} from './planetary/saturn.mjs';
import {profile as uranus} from './planetary/uranus.mjs';
import {profile as neptune} from './planetary/neptune.mjs';
import {profile as pluto} from './planetary/pluto.mjs';
const url=s=>typeof s==='string'?s:s?.url;
export const PLANET_ENVIRONMENTS=Object.freeze(Object.fromEntries([mercury,venus,earth,jupiter,saturn,uranus,neptune,pluto].map(p=>{
 const solid=p.hasSolidSurface!==false&&p.landable!==false,description=p.atmosphere?.kind||p.atmosphere?.type||'See atmosphere reference';
 return [p.id,Object.freeze({id:p.id,name:p.name,radiusM:p.radiusKm*1000,gravityMps2:p.gravityMps2,observationOnly:true,giant:!solid,visualKind:solid?'mapped-surface':'mapped-atmosphere',observed:'supplied reference composite; epoch unverified',atmosphere:description,referenceSource:url(p.sources?.[0]),imageSource:url(p.sources?.[0]),terrainSource:p.surface?.geography||p.surface?.kind||p.surface?.type||'Source-derived Blender globe',terrainCredit:p.provenance?.license||'User supplied asset; individual source credits in planetary asset directory',environmentNote:'Representative atmospheric/thermal simulation. Use the navigation computer after arrival for an available surface survey.',rangeContext:'No live weather observations are used.',siteNote:'Rotate the three-dimensional source model. Surface surveys are local, with measured/reconstructed status identified.',referenceTemperatureK:p.weather?.referenceTemperatureK??null,referencePressurePa:p.surfacePressurePa??p.atmosphere?.pressurePa??null})];
})));
