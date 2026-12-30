// Registered source-crop centres, not IAU feature centres or landing locations.
// This metadata alone neither loads terrain nor changes the mission/waypoint.
const R=3396190,rad=Math.PI/180,wrap=x=>((x+180)%360+360)%360-180;
const make=(siteId,name,short,title,regional128,lat,lonEast,postingM,datumElevationM)=>Object.freeze({
 siteId,name,short,title,regional128,lat,lonEast,lon:wrap(lonEast),postingM,datumElevationM,
 kind:'Historical MRO CTX ground survey source crop',
 source:'https://doi.org/10.5066/P9JKVWR3',
 note:'Source crop centre, separate registered terrain survey after ordinary landed Surveyor EVA. This is not a waypoint, a real landing location or the entire IAU-named feature.'
});
export const OLYMPUS_GROUND_SITE='mars-olympus-ctx', MELAS_GROUND_SITE='mars-melas-ctx', HELLAS_GROUND_SITE='mars-hellas-ctx', AEOLIS_GROUND_SITE='mars-aeolis-ctx', GUSEV_GROUND_SITE='mars-gusev-ctx', ELYSIUM_MONS_GROUND_SITE='mars-elysium-mons-ctx', JEZERO_GROUND_SITE='mars-jezero-ctx', ARGYRE_GROUND_SITE='mars-argyre-ctx', UTOPIA_GROUND_SITE='mars-utopia-ctx', EBERSWALDE_GROUND_SITE='mars-eberswalde-ctx';
export const MARS_CTX_GROUND_SITES=Object.freeze([
 make(OLYMPUS_GROUND_SITE,'Olympus Mons CTX caldera vicinity','Olympus','OLYMPUS MONS', 'olympus-summit',18.550039417069826,226.60002033392752,20.152587246652377,17944.841796875),
 make(MELAS_GROUND_SITE,'Melas Chasma CTX southern interior','Melas','MELAS CHASMA', 'valles-melas',-11.99992264596742,289.02016348311855,20.062106281182512,-3630.393310546875),
 make(HELLAS_GROUND_SITE,'Northern Hellas CTX basin slope','Hellas','NORTHERN HELLAS PLANITIA','hellas-north',-29.199991754261966,69.88007949770939,20.449488552644663,-6214.77392578125),
 make(AEOLIS_GROUND_SITE,'Aeolis Mons CTX interior upper slope','Aeolis','AEOLIS MONS','aeolis-upper',-5.200140323933415,137.79992084368465,20.027670578877455,17.919273376464844),
 make(GUSEV_GROUND_SITE,'Gusev crater / Columbia Hills CTX source crop','Gusev','GUSEV / COLUMBIA HILLS','gusev-columbia',-14.599997674569646,175.49991409008106,20.214075029436835,-1958.68896484375),
 make(ELYSIUM_MONS_GROUND_SITE,'Elysium Mons western upper-slope CTX source crop','Elysium Mons','ELYSIUM MONS','elysium-mons-west',24.99996063052664,146.84995785761797,20.184095496130162,11884.25390625),
 make(JEZERO_GROUND_SITE,'Jezero crater western delta CTX source crop','Jezero delta','JEZERO DELTA','jezero-delta',18.440139238634654,77.4001167374767,20.379785481915548,-2481.72802734375),
 make(ARGYRE_GROUND_SITE,'Argyre Planitia NW inner basin margin CTX source crop','Argyre margin','ARGYRE PLANITIA','argyre-nw-margin',-44.90006491651195,312.30005046402783,20.461945114466054,-2152.091796875),
 make(UTOPIA_GROUND_SITE,'Utopia Planitia western lowland plains CTX source crop','Utopia plains','UTOPIA PLANITIA','utopia-west-plains',46.64009509796535,89.09981297866783,23.996581408112203,-4573.4287109375),
 make(EBERSWALDE_GROUND_SITE,'Eberswalde crater western delta CTX source crop','Eberswalde delta','EBERSWALDE DELTA','eberswalde-west-delta',-23.83515350250146,326.3809638853722,20.311841566472214,-1346.5904541015625)
]);
export const ctxGroundSite=id=>MARS_CTX_GROUND_SITES.find(s=>s.siteId===id)||null;
// Separate source choice at almost the same registered Jezero crop centre.
// Not an additional CTX map waypoint: it is a bounded optional ground survey.
export const JEZERO_HIRISE_GROUND_SITE='mars-jezero-hirise';
export const JEZERO_HIRISE_CLOSEUP=Object.freeze({...make(JEZERO_HIRISE_GROUND_SITE,'Jezero western delta HiRISE close-up','Jezero HiRISE','JEZERO DELTA CLOSE-UP','jezero-delta',18.44013763329613,77.40011705697113,1.0165533020257713,-2512.636962890625),kind:'Historical MRO HiRISE registered ground close-up',source:'https://stac.astrogeology.usgs.gov/docs/data/mars/hirise_dtms/',note:'Separate local source crop, not continuous CTX refinement or a waypoint.'});
export const GALE_HIRISE_GROUND_SITE='mars-gale-hirise';
export const GALE_HIRISE_CLOSEUP=Object.freeze({...make(GALE_HIRISE_GROUND_SITE,'Gale Aeolis Palus HiRISE close-up','Gale HiRISE','GALE REFERENCE CLOSE-UP',null,-4.599999120892271,137.39999146547297,1.0117630165416043,-4485.9521484375),kind:'Historical MRO HiRISE registered ground close-up',source:'https://stac.astrogeology.usgs.gov/docs/data/mars/hirise_dtms/',note:'Separate historical source crop at the original game reference area. Not an exact landing site or the built story scene.'});
// Separate actual fine source, not a CTX or MOLA global terrain replacement.
export const NOCTIS_HIRISE_GROUND_SITE='mars-noctis-hirise';
export const NOCTIS_HIRISE_CLOSEUP=Object.freeze({...make(NOCTIS_HIRISE_GROUND_SITE,'Noctis Labyrinthus southern valley HiRISE close-up','Noctis HiRISE','NOCTIS VALLEY CLOSE-UP',null,-9.439993595051755,263.26500223743903,1.0128547374902588,3442.849609375),kind:'Historical MRO HiRISE registered ground close-up',source:'https://stac.astrogeology.usgs.gov/docs/data/mars/hirise_dtms/',note:'Exact bounded historical source crop centre, separate ground survey after reaching the real registered coordinates on the game MOLA16 map. Not an actual landing site, not seamless with coarse global floor, nor the earlier Noctis MOLA64 location. Source stereo quality variable.'});
export const surveyReferenceSite=id=>id===NOCTIS_HIRISE_GROUND_SITE?NOCTIS_HIRISE_CLOSEUP:ctxGroundSite(id);
export const marsGroundSurveySite=id=>id===NOCTIS_HIRISE_GROUND_SITE?NOCTIS_HIRISE_CLOSEUP:id===JEZERO_HIRISE_GROUND_SITE?JEZERO_HIRISE_CLOSEUP:id===GALE_HIRISE_GROUND_SITE?GALE_HIRISE_CLOSEUP:ctxGroundSite(id);

export function ctxProjectedOffset(g,s){
 if(!s||!g||!Number.isFinite(g.latitudeDeg+g.longitudeDeg))return null;
 const cos=Math.cos(s.lat*rad),x=wrap(g.longitudeDeg-s.lonEast)*rad*R*cos,z=(s.lat-g.latitudeDeg)*rad*R;
 // Native cell-centre boundary, leaving room for standard 2.3m spawn
 // offset, source slope checks and return beacon.
 return Math.abs(x)<=128*s.postingM*cos-12&&Math.abs(z)<=128*s.postingM-12?{x,z}:null;
}
