import {cargoState} from './expedition-cargo-state-v303.mjs';
import {ctxGroundSite} from './mars-ctx-ground-sites-v289.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {GLOBAL_FLIGHT,geoFromRadial,radialFromGeo,geodesicCoordinates,validGeodesic,basisFor,insideMappedChart} from './mars-geodesic-flight-v133.mjs';
import {activeGroundFrame,activeGroundCoordinates,activeGroundOffset,groundCoordinates,groundOffset} from './mars-ground-frame-v134.mjs';
import {galeCoordinates,galeLocalOffset} from './gale-measured-terrain-v118.mjs';
import {playableCoverageAt} from './gale-wide-height-v126.mjs';
import {HERITAGE_SITES} from './mars-heritage-state-v136.mjs';
import {isLocalSpace} from './local-space-state-v105.mjs';
export const NASA_LANDING_SITE_SOURCE='https://www.giss.nasa.gov/tools/mars24/help/landers.html';
const historic=(name,lat,lon,year,id)=>Object.freeze({name,lat,lon,year,id,approximate:true});
export const MARS_HISTORICAL_SITES=Object.freeze([
 ...HERITAGE_SITES.map(s=>Object.freeze({name:s.id==='bradbury-landing'?'Curiosity / Bradbury':s.id==='jezero-landing'?'Perseverance / Jezero':s.short,lat:s.lat,lon:s.lon,year:Number(s.date.slice(-4)),id:s.id,short:s.short,approximate:false})),
 historic('Pathfinder',19.47,-33.25,1997,'pathfinder'),historic('Spirit',-14.57,175.48,2004,'spirit'),historic('Opportunity',-1.95,-5.53,2004,'opportunity'),historic('Phoenix',68.22,-125.75,2008,'phoenix')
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

// A registered crop remains a fixed scientific reference. This explicitly
// creates/replaces the existing *game* waypoint only; it never requests a
// terrain source, selects a route, changes camera/vehicle or moves the player.
export function surveyReferenceWaypointStatus(m,id){
 const site=ctxGroundSite(id);if(!m||!site)return null;
 const target={latitudeDeg:site.lat,longitudeDeg:site.lon},marker=savedWaypoint(m),geo=markerGeo(marker);
 const projected=activeGroundOffset(site.lat,site.lon)||groundOffset(null,site.lat,site.lon);
 if(!projected?.every(Number.isFinite))return null;
 const chosen=marker?.surveyReferenceId===id&&geo&&referenceArcM(target,geo)<.01;
 const cab=m.surface?.cabins?.ship,f=m.surface?.flight;const reserve=[cab?.airSeconds,cab?.powerPercent,f?.energyPercent].every(Number.isFinite)?{airSeconds:Math.max(0,cab.airSeconds),powerPercent:Math.max(0,cab.powerPercent),energyPercent:Math.max(0,f.energyPercent)}:null;
 return {site,target,projected,rangeM:referenceArcM(mapGeoForMission(m),target),chosen:!!chosen,replaces:!!marker&&!chosen,reserve,cargo:cargoState(m)};
}
export function setSurveyReferenceWaypoint(m,id){
 const state=surveyReferenceWaypointStatus(m,id);if(!state||state.chosen)return false;
 const [x,z]=state.projected,marker={id:'local-waypoint',worldId:m.worldId||m.surface?.id||'mars',x,z,canonical:radialFromGeo(state.target.latitudeDeg,state.target.longitudeDeg).toArray(),surveyReferenceId:id};
 m.markers=(m.markers||[]).filter(v=>v?.id!==marker.id||v.worldId!==marker.worldId);m.markers.push(marker);return true;
}
export function clearSurveyReferenceWaypoint(m,id){
 if(!surveyReferenceWaypointStatus(m,id)?.chosen)return false;
 const marker=savedWaypoint(m);m.markers=(m.markers||[]).filter(v=>v!==marker);return true;
}

// Passive game HUD hint using the same transported tangent axes as the
// accepted Surveyor scene motion. This is not a compass, real navigation,
// route command, safe landing guidance or camera aiming.
export function surveyReferenceHeadingCue(m){
 const q=m?.manualSpace;
 if(q?.version!==1||q.emergency||m.spaceTravel?.phase==='descent'||!isLocalSpace(m)||m.vehicleControl?.owner!=='surveyor'||m.carrierVisit||m.surface?.interior||m.planetExpedition||!(m.player?.healthPercent>0)||!Number.isFinite(q.heading))return null;
 const marker=savedWaypoint(m),id=marker?.surveyReferenceId;
 if(!id)return null;const site=ctxGroundSite(id);
 if(!site||!Array.isArray(marker.canonical)||marker.canonical.length!==3||!marker.canonical.every(Number.isFinite))return null;
 const target=radialFromGeo(site.lat,site.lon),pin=new T.Vector3(...marker.canonical).normalize();
 // Only the actual saved crop centre is eligible; a legacy/custom pin with
 // copied metadata must never acquire this cue.
 if(pin.distanceTo(target)>1e-9)return null;
 let east,south;
 if(validGeodesic(q.geodesic)){
  const t=basisFor(q.geodesic);east=target.dot(t.east);south=target.dot(t.south);
  // A coincident or antipodal reference has no unique tangent direction.
  if(Math.hypot(east,south)<1/GLOBAL_FLIGHT.referenceRadiusM)return null;
 }else if(q.geodesic==null){
  // During local-chart Surveyor flight the actual accepted game movement
  // is still in the departure anchor's projected X/Z axes. A crop within
  // that same bounded chart can use its existing exact projected waypoint.
  // Never derive a long-range path outside the installed chart.
  const a=m.spaceTravel?.anchor,p=q.positionM;
  if(!a||!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite)||!Number.isFinite(a.x+a.z))return null;
  const frame=a.groundFrame||null;if(frame&&(frame.version!==1||!validGeodesic({version:1,radial:frame.origin,east:frame.east})))return null;
  const xy=groundOffset(frame,site.lat,site.lon),current=[a.x+p[0],a.z+p[2]];
  if(!xy||!insideMappedChart(...xy)||!insideMappedChart(...current))return null;
  east=xy[0]-current[0];south=xy[1]-current[1];if(Math.hypot(east,south)<1)return null;
 }else return null;
 const bearing=Math.atan2(east,south),delta=Math.atan2(Math.sin(bearing-q.heading),Math.cos(bearing-q.heading)),degrees=Math.abs(delta)*180/Math.PI,kind=degrees<3?'ahead':degrees>177?'behind':delta>0?'left':'right';
 // A/left increases native heading; D/right decreases it. Never output
 // control input, velocity, descent path or a location change.
 const label=kind==='ahead'?'Ahead':kind==='behind'?'Behind (either turn)':(kind==='left'?'Left ':'Right ')+Math.round(degrees)+'°';
 return {id,kind,degrees,label};
}
