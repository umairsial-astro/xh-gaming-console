import {activeMola16Coverage} from './mars-mola16-v144.mjs';
// Explicit historical CTX chapter linked to actual grounded Surveyor coordinates.
// No automatic source swap, no change to parked ship, active MOLA datum or save.
import {galeSourceAt} from './gale-measured-terrain-v118.mjs';
import {terrainHeight} from './surface-physics-core-mars-v118.mjs';
import {groundCoordinates} from './mars-ground-frame-v134.mjs';
import {activeRegional128ID,regional128Coverage} from './mars-regional-128-v286.mjs';
import {currentTarget} from './surface-physics-machinery-mars-v124.mjs';
import {OLYMPUS_GROUND_SITE,MARS_CTX_GROUND_SITES,ctxGroundSite,ctxProjectedOffset,marsGroundSurveySite,JEZERO_HIRISE_GROUND_SITE,GALE_HIRISE_GROUND_SITE,NOCTIS_HIRISE_GROUND_SITE} from './mars-ctx-ground-sites-v289.mjs';
export {OLYMPUS_GROUND_SITE};
export const olympusProjectedOffset=g=>ctxProjectedOffset(g,ctxGroundSite(OLYMPUS_GROUND_SITE));
export function ctxGroundOffer(w,{site=null,loading=false,active=false}={}){
 const m=w?.m,s=m?.surface,p=m?.player,f=s?.flight;
 if(!m||w.disposed||(!loading&&w.overlay)||(!active&&w.planetSurface?.active)||w.crewDeck?.active||m.phase!=='surface'||m.carrierVisit||m.spaceTravel||m.manualSpace||m.planetExpedition||m.moonSortie||m.pendingGroundReady||m.vehicleControl?.owner!=='crew'||!s?.grounded||s.interior||!f||f.piloting||f.preparing||f.landing||f.altitudeM>.01||s.rover?.driving||!(p?.healthPercent>0)||p?.stance!=='stand'||!p.positionM?.every(Number.isFinite)||currentTarget(m))return null;
 // Both existing native coordinate charts are legitimate: large legacy Gale-centred chart or explicit local remote tangent frame. Source/region and crop registration, not a non-null frame object, authorize entry.
 const geo=groundCoordinates(m.groundFrame||null,p.positionM[0],p.positionM[2]);
 // Only the original native Gale story terrain, never a remote tangent frame
 // or airborne/vehicle/room/interaction owner, can authorize this close-up.
 if(site===GALE_HIRISE_GROUND_SITE){
  if(m.groundFrame)return null;
  const [x,y,z]=p.positionM,ground=galeSourceAt(x,z);
  if(!ground||ground.innerWeight<.999||Math.abs(y-terrainHeight(x,z))>.06)return null;
  const rec=marsGroundSurveySite(site),offset=ctxProjectedOffset(geo,rec);
  return offset?{...offset,siteId:site,geo,anchor:p.positionM.slice(),frame:JSON.stringify(null)}:null;
 }

 for(const rec of (site?[marsGroundSurveySite(site)].filter(r=>r&&r.siteId!==NOCTIS_HIRISE_GROUND_SITE):MARS_CTX_GROUND_SITES)){if(m.mola16Source?.version!==2||m.mola16Source?.regional128!==activeRegional128ID())continue;if(site&&site!==rec.siteId||m.mola16Source.regional128!==rec.regional128)continue;const coverage=regional128Coverage(geo.latitudeDeg,geo.longitudeDeg);if(coverage.id!==rec.regional128||coverage.weight<.999)continue;const offset=ctxProjectedOffset(geo,rec);if(offset)return {...offset,siteId:rec.siteId,geo,anchor:p.positionM.slice(),frame:JSON.stringify(m.groundFrame||null)};}
 // The actual registered Noctis source is not physically seamless with MOLA16.
 // Only offer its explicit independent survey while the parked coarse floor
 // is genuinely live, fully sourced, and unowned by any higher-priority site.
 if((!site||site===NOCTIS_HIRISE_GROUND_SITE)&&[1,2].includes(m.mola16Source?.version)){
  const rec=marsGroundSurveySite(NOCTIS_HIRISE_GROUND_SITE),offset=ctxProjectedOffset(geo,rec);
  if(offset){const coverage=activeMola16Coverage(geo.latitudeDeg,geo.longitudeDeg),[x,y,z]=p.positionM;
   if(coverage.weight>=.999&&m.mola16Source.keys?.includes(coverage.key)&&regional128Coverage(geo.latitudeDeg,geo.longitudeDeg).weight===0&&Math.abs(y-terrainHeight(x,z))<=.06)return {...offset,siteId:rec.siteId,geo,anchor:p.positionM.slice(),frame:JSON.stringify(m.groundFrame||null)};
  }
 }
 return null;
}
export const olympusGroundOffer=(w,opts={})=>ctxGroundOffer(w,{...opts,site:OLYMPUS_GROUND_SITE});
export function sameCtxGroundEntry(w,prior,{loading=false,active=false}={}){
 if(!prior||!marsGroundSurveySite(prior.siteId))return false;
 const next=ctxGroundOffer(w,{site:prior.siteId,loading,active});
 return !!next&&next.frame===prior.frame&&next.anchor.every((p,i)=>p===prior.anchor[i])&&next.x===prior.x&&next.z===prior.z;
}
export const sameOlympusGroundEntry=(w,prior,opts={})=>sameCtxGroundEntry(w,prior,opts);
export function syncCtxGroundPrompt(w,doc=globalThis.document,site=null){
 const next=ctxGroundOffer(w,{site}),rec=next?.siteId===NOCTIS_HIRISE_GROUND_SITE?marsGroundSurveySite(next.siteId):ctxGroundSite(next?.siteId);if(!rec)return false;
 const action=doc?.getElementById('world-interact'),text=doc?.getElementById('interaction-text');
 if(action){action.hidden=false;action.disabled=false;action.setAttribute('aria-label','Explore registered historical '+rec.name+' terrain');}
 if(text)text.textContent='E · Explore '+rec.short+(rec.siteId===NOCTIS_HIRISE_GROUND_SITE?' source terrain':' CTX source terrain')+' (separate local survey)';
 return true;
}
// An independent explicit action, never alters normal E / CTX selection.
export function syncHiriseGroundPrompt(w,doc=globalThis.document){
 const node=doc?.getElementById('jezero-hirise-closeup');if(!node)return false;
 const open=w?.m?.mola16Source?.regional128==='jezero-delta'&&!!ctxGroundOffer(w,{site:JEZERO_HIRISE_GROUND_SITE});
 if(node.hidden!==!open)node.hidden=!open;if(node.disabled!==!open)node.disabled=!open;return open;
}
export function syncGaleHiriseGroundPrompt(w,doc=globalThis.document){
 const node=doc?.getElementById('gale-hirise-closeup');if(!node)return false;
 const m=w?.m,p=m?.player?.positionM;
 const open=!!(m&&!m.groundFrame&&m.phase==='surface'&&p&&Math.abs(p[0])<128&&Math.abs(p[2])<128&&ctxGroundOffer(w,{site:GALE_HIRISE_GROUND_SITE}));
 if(node.hidden!==!open)node.hidden=!open;if(node.disabled!==!open)node.disabled=!open;return open;
}
export const syncOlympusGroundPrompt=(w,doc=globalThis.document)=>syncCtxGroundPrompt(w,doc,OLYMPUS_GROUND_SITE);
export function olympusWeather(module,field,position,args){
 const base=module.sampleWeather(args);const elevation=field.geoAt(position.x,position.z)?.elevationM;
 // Representative idealized reference only; no observed local weather.
 // No invented wind field, dust storm or local temperature observation.
 const pressure=module.profile.surfacePressurePa*Math.exp(-elevation/(module.profile.atmosphereScaleHeightKm*1000));
 return {...base,pressurePa:pressure,windMps:0,dustOpacity:0,cloudCover:0,precipitation:'none',temperatureKind:'illustrative thermal cycle',observationReference:'Idealized mean pressure reference vs source areoid elevation; not local measured pressure. Wind/dust unmodeled.'};
}
