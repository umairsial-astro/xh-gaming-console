// Representative *visible* atmosphere colour, sampled from official historical
// Cassini natural-color disk images. No surface texture, live meteorology,
// physical radiative transfer, phase inversion, or changed angular radius.
export const TITAN_HAZE_VISUAL=Object.freeze({
 source:'https://science.nasa.gov/photojournal/hazy-orange-orb/',
 sourceId:'PIA14602',observation:'2012-01-30',referenceOnly:true,live:false,measuredTerrain:false,
 interiorRgb:Object.freeze([235,200,99]),nearLimbRgb:Object.freeze([177,144,84]),
 start:.55,end:.90,
 label:'Titan · representative visible atmospheric haze from historical Cassini PIA14602 (2012 RGB-filter composite); source-sampled lit-disk colour, illustrative game phase. No visible surface map, physical haze thickness or live weather.'
});
const lin=c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;};
export const TITAN_DISK_LINEAR=Object.freeze(TITAN_HAZE_VISUAL.interiorRgb.map(lin));
const limb=TITAN_HAZE_VISUAL.nearLimbRgb.map(lin),scale=TITAN_DISK_LINEAR[0]/limb[0];
// Keep existing representative illumination intensity: use measured relative
// colour ratios only, not observed exposure/brightness as albedo.
export const TITAN_LIMB_LINEAR=Object.freeze(limb.map(c=>c*scale));
export function titanHazeMix(projectedRadius){
 const t=Math.max(0,Math.min(1,(projectedRadius-TITAN_HAZE_VISUAL.start)/(TITAN_HAZE_VISUAL.end-TITAN_HAZE_VISUAL.start)));
 return t*t*(3-2*t);
}
export function titanHazeSourceStatus(visible=false){return Object.freeze({...TITAN_HAZE_VISUAL,ready:!!visible,visible:!!visible,sourceURL:TITAN_HAZE_VISUAL.source});}
