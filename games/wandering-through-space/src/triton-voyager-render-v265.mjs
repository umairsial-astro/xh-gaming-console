import {TRITON_ORIENTATION_SOURCE,tritonOrientationEpochValid} from './triton-orbit-orientation-v266.mjs';
// PIA18668 historical map. Source registration, not a current body attitude.
export const TRITON_VOYAGER=Object.freeze({source:'https://science.nasa.gov/photojournal/map-of-triton/',metadata:'https://astrogeology.usgs.gov/search/map/triton_voyager_2_global_color_mosaic_600m',credit:'NASA/JPL-Caltech/Lunar & Planetary Institute / Paul Schenk',id:'PIA18668',low:[1024,512],high:[2048,1024],lowCoverage:66.755451,highCoverage:66.843128});
export function tritonVoyagerAsset(software=false,quality='balanced'){
 const low=software||quality==='low';return {map:new URL('../assets/planetary/triton/pia18668/triton-voyager-'+(low?'low':'high')+'.webp',import.meta.url).href,tritonVoyagerSource:true,tritonVoyagerSize:low?TRITON_VOYAGER.low:TRITON_VOYAGER.high,tritonVoyagerCoverage:low?TRITON_VOYAGER.lowCoverage:TRITON_VOYAGER.highCoverage,source:TRITON_VOYAGER.credit+' · Voyager 2 1989 historical processed colour, map released 2014'};
}
export function tritonVoyagerVisualStatus(spec,ready,epoch=null){
 const nominal=tritonOrientationEpochValid(epoch);
 return {ready:!!ready,source:TRITON_VOYAGER.source,orientationEpochMs:nominal?epoch:null,orientationSource:nominal?TRITON_ORIENTATION_SOURCE.pck:null,label:ready?'NASA/JPL-Caltech/LPI PIA18668 '+spec.tritonVoyagerSize.join('×')+' · Voyager 2 1989 processed colour · ~'+Math.round(spec.tritonVoyagerCoverage)+'% sphere-area source-mask estimate; charcoal north gap is no-data, faint gridlines retained; '+(nominal?'nominal IAU_TRITON PCK00011 at '+new Date(epoch).toISOString()+' (not measured current attitude)':'illustrative spin, no valid dated attitude'):'Triton Voyager PIA18668 source map not resident yet · no observed source texture currently shown'};
}
export function tritonSourceUV(direction){
 const [x,y,z]=direction,n=Math.hypot(x,y,z);if(!(n>0))return null;const u=((Math.atan2(z,-x)/(2*Math.PI)%1)+1)%1,lat=Math.asin(Math.max(-1,Math.min(1,y/n)));return {u,v:.5+lat/Math.PI,longitudeDeg:Math.hypot(x,z)<1e-12?null:u*360,latitudeDeg:lat*180/Math.PI};
}
