// Display-only bridge between the existing fictional Astra body view and
// NASA/USGS Mars optical chart. This is NOT a spacecraft position solution.
import * as T from '../vendor/three/three.module.min.js';
import {galeLocalOffset} from './gale-measured-terrain-v118.mjs';
import {playableCoverageAt} from './gale-wide-height-v126.mjs';
import {MARS_MDIM,marsVisualRotation,marsMdimBodyUV} from './mars-mdim-render-v198.mjs';
export function marsStationMapPoint(body,observerKm,centreKm,unixMs){
 if(body?.id!=='mars'||!Number.isFinite(unixMs)||![observerKm,centreKm].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)))return null;
 const radial=new T.Vector3(...observerKm).sub(new T.Vector3(...centreKm)),range=radial.length();
 // Only describe the nearby reference body, not an arbitrary faraway bearing.
 if(range<=0||range>20000)return null;
 radial.divideScalar(range).applyQuaternion(marsVisualRotation(body,unixMs).invert());
 const geo=marsMdimBodyUV(radial);
 const coverage=geo.longitudeDeg===null?null:playableCoverageAt(...galeLocalOffset(geo.latitudeDeg,geo.longitudeDeg));
 return {latitudeDeg:geo.latitudeDeg,longitudeDeg:geo.longitudeDeg,rangeKm:range,meanOffsetKm:range-MARS_MDIM.meanKm,sourceCoverage:coverage?.playable?coverage.source:'Global MOLA coarse source; outside the current Gale chart',sourceLabel:MARS_MDIM.source,illustrative:true,dispatchLinked:false};
}
export function marsStationMapText(point){
 if(!point)return '';
 const lat=Math.abs(point.latitudeDeg).toFixed(1)+'°'+(point.latitudeDeg<0?'S':'N'),lon=point.longitudeDeg===null?'longitude undefined at pole':Math.abs(point.longitudeDeg).toFixed(1)+'°'+(point.longitudeDeg<0?'W':'E');
 return 'Mars game-map centre-line point '+lat+', '+lon+' (illustrative spin, not measured current position). '+point.sourceCoverage+'. Carrier and local Surveyor chapters are still separate; no continuous dispatch inferred.';
}
