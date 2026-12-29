// Registered source-crop centres, not IAU feature centres or landing locations.
// This metadata alone neither loads terrain nor changes the mission/waypoint.
const R=3396190,rad=Math.PI/180,wrap=x=>((x+180)%360+360)%360-180;
const make=(siteId,name,short,regional128,lat,lonEast,postingM,datumElevationM)=>Object.freeze({
 siteId,name,short,regional128,lat,lonEast,lon:wrap(lonEast),postingM,datumElevationM,
 kind:'Historical MRO CTX ground survey source crop',
 source:'https://doi.org/10.5066/P9JKVWR3',
 note:'Source crop centre, separate registered terrain survey after ordinary landed Surveyor EVA. This is not a waypoint, a real landing location or the entire IAU-named feature.'
});
export const OLYMPUS_GROUND_SITE='mars-olympus-ctx', MELAS_GROUND_SITE='mars-melas-ctx';
export const MARS_CTX_GROUND_SITES=Object.freeze([
 make(OLYMPUS_GROUND_SITE,'Olympus Mons CTX caldera vicinity','Olympus', 'olympus-summit',18.550039417069826,226.60002033392752,20.152587246652377,17944.841796875),
 make(MELAS_GROUND_SITE,'Melas Chasma CTX southern interior','Melas', 'valles-melas',-11.99992264596742,289.02016348311855,20.062106281182512,-3630.393310546875)
]);
export const ctxGroundSite=id=>MARS_CTX_GROUND_SITES.find(s=>s.siteId===id)||null;
export function ctxProjectedOffset(g,s){
 if(!s||!g||!Number.isFinite(g.latitudeDeg+g.longitudeDeg))return null;
 const cos=Math.cos(s.lat*rad),x=wrap(g.longitudeDeg-s.lonEast)*rad*R*cos,z=(s.lat-g.latitudeDeg)*rad*R;
 // Native cell-centre boundary, leaving room for standard 2.3m spawn
 // offset, source slope checks and return beacon.
 return Math.abs(x)<=128*s.postingM*cos-12&&Math.abs(z)<=128*s.postingM-12?{x,z}:null;
}
