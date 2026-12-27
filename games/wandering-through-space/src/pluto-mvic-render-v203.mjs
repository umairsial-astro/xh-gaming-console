// Historical NASA New Horizons source optical only; no flight, shape or
// real epoch orientation change. The finite observed source mask is retained.
const source='https://science.nasa.gov/photojournal/pluto-color-map/';
export const PLUTO_MVIC=Object.freeze({source,credit:'NASA/JHUAPL/SwRI',id:'PIA11707',epoch:'July 2015',sizeHigh:Object.freeze([2048,1024]),sizeLow:Object.freeze([1024,512]),highCoverage:78.6,lowCoverage:78.5});
export function plutoMvicAsset(software=false,quality='balanced'){
 const low=software||quality==='low';return {map:new URL('../assets/planetary/pluto/pia11707/pluto-mvic-'+(low?'low':'high')+'.webp',import.meta.url).href,plutoMvicSource:true,plutoMvicSize:low?PLUTO_MVIC.sizeLow:PLUTO_MVIC.sizeHigh,plutoMvicCoverage:low?PLUTO_MVIC.lowCoverage:PLUTO_MVIC.highCoverage,source:'NASA/JHUAPL/SwRI New Horizons MVIC PIA11707 historical processed colour, source coverage incomplete'};
}
export function plutoMvicVisualStatus(spec,ready){
 if(!spec?.plutoMvicSource)return null;const size=spec.plutoMvicSize?.join('×')||'';
 return {ready:!!ready,source,label:ready?'NASA/JHUAPL/SwRI PIA11707 '+size+' · 2015 MVIC processed colour · ~'+Math.round(spec.plutoMvicCoverage)+'% observed sphere estimate; charcoal source gaps are no-data, not surface; illustrative spin':'NASA/JHUAPL/SwRI PIA11707 source map not resident yet · no observed source texture currently shown'};
}
// Generic existing Pluto sphere convention: east longitude increases from
// -X toward +Z, North +Y, matching the 0–360° north-up source. No change to
// existing spin/body attitude. This helper is solely a source verification.
export function plutoSourceUV(direction){
 const [x,y,z]=direction,n=Math.hypot(x,y,z);if(!(n>0))return null;const lon=((Math.atan2(z,-x)/(2*Math.PI)%1)+1)%1,lat=Math.asin(Math.min(1,Math.max(-1,y/n)));
 return {u:lon,v:.5+lat/Math.PI,longitudeDeg:Math.hypot(x,z)<1e-12?null:lon*360,latitudeDeg:lat*180/Math.PI};
}
