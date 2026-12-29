// Lightweight Noctis source registration only. No terrain/texture loader at startup.
const R=3396190,RAD=Math.PI/180,wrap=x=>((x+180)%360+360)%360-180;
export const NOCTIS_GROUND_SITE='mars-noctis-mola64';
export const NOCTIS_GROUND_REFERENCE=Object.freeze({siteId:NOCTIS_GROUND_SITE,name:'Noctis Labyrinthus historical MOLA64 source survey',short:'Noctis',title:'NOCTIS LABYRINTHUS',lat:-6.5859375,lonEast:260.0078125,lon:-99.9921875,postingM:2*Math.PI*3396000/360/64,source:'https://pds-geosciences.wustl.edu/missions/mgs/megdr.html',sourceScannerSupported:false,kind:'Historical NASA MOLA64 terrain source',note:'Separate finite source chapter, not a new flight target or actual landing; 2° source crop centered near actual grounded location. Archive includes interpolated unobserved bins.'});
// Require a complete 2° native source window, including native pixel centres.
// Never stretch or extrapolate source at the verified boundary.
export function noctisGroundOffset(g){
 if(!g||!Number.isFinite(g.latitudeDeg+g.longitudeDeg))return null;
 const lat=g.latitudeDeg,lon=wrap(g.longitudeDeg),cy=Math.round((lat+90)*64-.5)/64-90+.5/64,cx=Math.round((lon+180)*64-.5)/64-180+.5/64;
 if(cy-1< -10+1/128||cy+1> -5-1/128||cx-1< -105+1/128||cx+1> -95-1/128)return null;
 return {x:(lon-cx)*R*RAD*Math.cos(cy*RAD),z:(cy-lat)*R*RAD,centerDeg:[cy,cx]};
}
