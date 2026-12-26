import * as T from '../vendor/three/three.module.min.js';
import {GLOBAL_FLIGHT,geoFromRadial,radialFromGeo,geodesicCoordinates,validGeodesic} from './mars-geodesic-flight-v133.mjs';
import {activeGroundFrame,activeGroundCoordinates,activeGroundOffset,groundCoordinates,groundOffset} from './mars-ground-frame-v134.mjs';
import {galeCoordinates,galeLocalOffset} from './gale-measured-terrain-v118.mjs';
import {playableCoverageAt} from './gale-wide-height-v126.mjs';
import {HERITAGE_SITES} from './mars-heritage-state-v136.mjs';
import {isLocalSpace} from './local-space-state-v105.mjs';
export const NASA_LANDING_SITE_SOURCE='https://www.giss.nasa.gov/tools/mars24/help/landers.html';
const historic=(name,lat,lon,year,id)=>Object.freeze({name,lat,lon,year,id,approximate:true});
export const MARS_HISTORICAL_SITES=Object.freeze([
 ...HERITAGE_SITES.map(s=>Object.freeze({name:s.id==='bradbury-landing'?'Curiosity / Bradbury':'Perseverance / Jezero',lat:s.lat,lon:s.lon,year:Number(s.date.slice(-4)),id:s.id,short:s.short,approximate:false})),
 historic('Viking 1',22.27,-47.95,1976,'viking-1'),historic('Viking 2',48.27,134.28,1976,'viking-2'),historic('Pathfinder',19.47,-33.25,1997,'pathfinder'),historic('Spirit',-14.57,175.48,2004,'spirit'),historic('Opportunity',-1.95,-5.53,2004,'opportunity'),historic('Phoenix',68.22,-125.75,2008,'phoenix'),historic('InSight',4.50,135.62,2018,'insight')
]);
// Real historical records are fixed by source latitude/longitude; no stored tile offsets.
// Rounded GISS records are chart-reference markers, not exact local objects.
export function projectHistoricalRecord(site,frame=activeGroundFrame()){if(!site||!Number.isFinite(site.lat+site.lon)||Math.abs(site.lat)>90)return null;const xy=groundOffset(frame,site.lat,site.lon);return xy&&xy.every(Number.isFinite)?{...site,x:xy[0],z:xy[1]}:null;}
export function chartHistoricalRecords({frame=activeGroundFrame(),includeRounded=true}={}){return MARS_HISTORICAL_SITES.filter(s=>includeRounded||!s.approximate).map(s=>projectHistoricalRecord(s,frame)).filter(Boolean);}
const wrap=lon=>((lon+180)%360+360)%360-180;
export function mapProject(lat,lon,W,H){return [(wrap(lon)+180)/360*W,(90-Math.max(-90,Math.min(90,lat)))/180*H];}
export function fitGlobalViewport(W,H){const width=Math.min(W,H*2),height=width/2;return{x:(W-width)/2,y:(H-height)/2,width,height};}
export function mapGeoForMission(m){
 if(validGeodesic(m.manualSpace?.geodesic))return geodesicCoordinates(m.manualSpace.geodesic);
 const p=m.manualSpace?.positionM,a=m.spaceTravel?.anchor;if(p&&a)return groundCoordinates(a.groundFrame||null,a.x+p[0],a.z+p[2]);
 const f=m.surface?.flight;if(f?.piloting)return activeGroundCoordinates(f.x,f.z);
 return activeGroundCoordinates(m.player?.positionM?.[0]||0,m.player?.positionM?.[2]||0);
}
export function markerGeo(marker){if(!marker)return null;if(Array.isArray(marker.canonical)&&marker.canonical.length===3&&marker.canonical.every(Number.isFinite)&&Math.hypot(...marker.canonical)>.5)return geoFromRadial(new T.Vector3(...marker.canonical));if(Number.isFinite(marker.x+marker.z))return galeCoordinates(marker.x,marker.z);return null;}
export function savedWaypoint(m){return (m.markers||[]).find(v=>v?.id==='local-waypoint'&&v.worldId===(m.worldId||m.surface?.id||'mars'))||null;}
export function referenceArcM(a,b){if(!a||!b||!Number.isFinite(a.latitudeDeg+a.longitudeDeg+b.latitudeDeg+b.longitudeDeg))return null;const x=radialFromGeo(a.latitudeDeg,a.longitudeDeg),y=radialFromGeo(b.latitudeDeg,b.longitudeDeg);return Math.atan2(new T.Vector3().crossVectors(x,y).length(),Math.max(-1,Math.min(1,x.dot(y))))*GLOBAL_FLIGHT.referenceRadiusM;}
export const coordinateLabel=({latitudeDeg,longitudeDeg},digits=5)=>Math.abs(latitudeDeg).toFixed(digits)+'° '+(latitudeDeg<0?'S':'N')+', '+Math.abs(wrap(longitudeDeg)).toFixed(digits)+'° '+(wrap(longitudeDeg)<0?'W':'E');
export function sourceCoverageForGeo(geo){const xy=galeLocalOffset(geo.latitudeDeg,geo.longitudeDeg),c=playableCoverageAt(...xy);return c.playable?c:{playable:true,source:'NASA MOLA global 4ppd (coarse interpolated game ground)',nominalSpacingM:14818.67};}
export const fmtDistance=d=>Number.isFinite(d)?Math.abs(d)>=1000?(d/1000).toFixed(d>=100000?0:2)+' km':Math.round(d)+' m':'—';
export function waypointObservables(m){
 const marker=savedWaypoint(m),target=markerGeo(marker),current=mapGeoForMission(m);if(!target)return null;const p=m.player?.positionM,xy=activeGroundOffset(target.latitudeDeg,target.longitudeDeg),grid=!isLocalSpace(m)&&xy&&p?[xy[0]-p[0],p[2]-xy[1]]:null;
 return {target,current,arcM:referenceArcM(current,target),gridDelta:grid,gridM:grid?Math.hypot(...grid):null,projected:xy,frame:activeGroundFrame()?'active tangent frame':'Gale source chart'};
}
