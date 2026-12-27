// UI follows the actual active survey scene, not the preserved carrier mission.
export function planetSurfaceMapContext(world){
 const v=world.planetSurface;if(!v?.active)return null;
 const name=v.field.siteName||v.profile.name;
 return {localLabel:name+' terrain',description:name+' local survey terrain is read-only. Silver marker: return beacon. White marker: your position. The independent celestial atlas cannot change the survey or carrier return anchor.'};
}
export function applyPlanetSurfaceMapUI(world,{local=false,doc=globalThis.document}={}){
 const v=world.planetSurface;if(!v?.active)return false;
 const name=v.field.siteName||v.profile.name,$=id=>doc?.getElementById(id);
 const set=(id,value)=>{const el=$(id);if(el&&el.textContent!==value)el.textContent=value;};
 set('radar-caption',name.toUpperCase()+' TERRAIN');
 const radar=$('world-map'),aria='Expand '+name+' local terrain map';
 if(radar&&radar.getAttribute('aria-label')!==aria)radar.setAttribute('aria-label',aria);
 if(!local||world.atlasBridge?.active)return true;
 const f=v.field,range=Math.hypot(v.position.x-v.anchor.x,v.position.z-v.anchor.z);
 set('map-title',name+' / local terrain');
 set('map-subtitle',Math.round(f.size.x)+' × '+Math.round(f.size.z)+' m · '+(v.measured?'measured crop':'source reconstruction')+(v.measured&&v.field.sourceEpoch?' · '+v.field.sourceEpoch:''));
 set('waypoint-label','White: your position. Silver: return beacon · '+range.toFixed(1)+' m away. '+(range<5?'Close map and use E / Interact to return to Astra.':'Walk within 5 m of the beacon to return to Astra.')+' Local terrain map is read-only.');
 for(const id of ['planet-survey','waypoint-form','clear-waypoint','map-legend','map-scale','mars-context-reference']){const el=$(id);if(el)el.hidden=true;}
 return true;
}
