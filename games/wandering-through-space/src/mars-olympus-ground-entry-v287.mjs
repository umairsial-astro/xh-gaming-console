// Explicit historical CTX chapter linked to actual grounded Surveyor coordinates.
// No automatic source swap, no change to parked ship, active MOLA datum or save.
import {groundCoordinates} from './mars-ground-frame-v134.mjs';
import {activeRegional128ID} from './mars-regional-128-v286.mjs';
import {currentTarget} from './surface-physics-machinery-mars-v124.mjs';
const R=3396190,STEP=20.152587246652377,lat=18.550039417069826,lon=226.60002033392752,rad=Math.PI/180,cos=Math.cos(lat*rad),signed=x=>((x+180)%360+360)%360-180;
export const OLYMPUS_GROUND_SITE='mars-olympus-ctx';
export function olympusProjectedOffset(g){
 if(!g||!Number.isFinite(g.latitudeDeg+g.longitudeDeg))return null;
 const x=signed(g.longitudeDeg-lon)*rad*R*cos,z=(lat-g.latitudeDeg)*rad*R;
 // Stay within native cell-center data and keep room for the 2.3m survey
 // spawn convention, return beacon, and local slope check.
 return Math.abs(x)<=128*STEP*cos-12&&Math.abs(z)<=128*STEP-12?{x,z}:null;
}
export function olympusGroundOffer(w,{loading=false,active=false}={}){
 const m=w?.m,s=m?.surface,p=m?.player,f=s?.flight;
 if(!m||w.disposed||(!loading&&w.overlay)||(!active&&w.planetSurface?.active)||w.crewDeck?.active||m.phase!=='surface'||m.carrierVisit||m.spaceTravel||m.manualSpace||m.planetExpedition||m.moonSortie||m.pendingGroundReady||!m.groundFrame||m.mola16Source?.version!==2||m.mola16Source?.regional128!=='olympus-summit'||activeRegional128ID()!=='olympus-summit'||m.vehicleControl?.owner!=='crew'||!s?.grounded||s.interior||!f||f.piloting||f.preparing||f.landing||f.altitudeM>.01||s.rover?.driving||!(p?.healthPercent>0)||p?.stance!=='stand'||!p.positionM?.every(Number.isFinite)||currentTarget(m))return null;
 const geo=groundCoordinates(m.groundFrame,p.positionM[0],p.positionM[2]),offset=olympusProjectedOffset(geo);
 return offset?{...offset,geo,anchor:p.positionM.slice(),frame:JSON.stringify(m.groundFrame)}:null;
}
export function sameOlympusGroundEntry(w,prior,{loading=false,active=false}={}){
 const next=olympusGroundOffer(w,{loading,active});
 return !!next&&next.frame===prior.frame&&next.anchor.every((p,i)=>p===prior.anchor[i])&&next.x===prior.x&&next.z===prior.z;
}
export function syncOlympusGroundPrompt(w,doc=globalThis.document){
 if(!olympusGroundOffer(w))return false;
 const action=doc?.getElementById('world-interact'),text=doc?.getElementById('interaction-text');
 if(action){action.hidden=false;action.disabled=false;action.setAttribute('aria-label','Explore registered historical Olympus Mons CTX terrain');}
 if(text)text.textContent='E · Explore Olympus CTX source terrain (separate local survey)';
 return true;
}
export function olympusWeather(module,field,position,args){
 const base=module.sampleWeather(args);const elevation=field.geoAt(position.x,position.z)?.elevationM;
 // Representative idealized reference only; no observed local weather.
 // No invented wind field, dust storm or local temperature observation.
 const pressure=module.profile.surfacePressurePa*Math.exp(-elevation/(module.profile.atmosphereScaleHeightKm*1000));
 return {...base,pressurePa:pressure,windMps:0,dustOpacity:0,cloudCover:0,precipitation:'none',temperatureKind:'illustrative thermal cycle',observationReference:'Idealized mean pressure reference vs source areoid elevation; not local measured pressure. Wind/dust unmodeled.'};
}
