// Fixed, read-only archive astrometry; no game body, route or ephemeris added.
import {NEARBY_STARS,equatorialDirection,PC_M,D2R} from './astro-catalog-v105.mjs';
import {BODIES} from './cosmos-data-v160.mjs';
const enabled=new WeakSet(),lists=new WeakMap(),LY=9460730472580.8,gameIds=new Set(BODIES.map(b=>b.id)),a=23.43928*D2R;
export function archiveStarGamePosition(s){
 const [x,y,z]=equatorialDirection(s.id);return [x,z*Math.cos(a)-y*Math.sin(a),-(y*Math.cos(a)+z*Math.sin(a))].map(n=>n*s.distancePc*PC_M/1000);
}
const sourceURLs={'alpha-cen':'https://exoplanetarchive.ipac.caltech.edu/overview/alpha%20centauri',barnard:'https://exoplanetarchive.ipac.caltech.edu/overview/GJ-699',gj887:'https://exoplanetarchive.ipac.caltech.edu/overview/GJ-887'};
export const NEARBY_REFERENCE_POINTS=Object.freeze(NEARBY_STARS.filter(s=>!gameIds.has(s.id)).map(s=>Object.freeze({id:s.id,label:s.name,position:Object.freeze(archiveStarGamePosition(s)),source:'archive-astrometry',referenceOnly:true,record:s,url:sourceURLs[s.id]||s.source})));
export function setNearbyStarMapLayer(w,value){if(value===true)enabled.add(w);else enabled.delete(w);return enabled.has(w);}
export function nearbyStarMapLayer(w,kind){if(kind!=='galaxy'){enabled.delete(w);return null;}return enabled.has(w)?{points:NEARBY_REFERENCE_POINTS}:null;}
export function nearbyStarMapDetail(layer){return layer?' Hollow squares are six additional NASA Exoplanet Archive catalogue reference centres, not body sizes or flight destinations. Aggregate RA/Dec coordinate epoch unspecified; no proper-motion propagation. Alpha Centauri A/B uses A’s reported direction and adopted pair distance, not resolved binary positions.':'';}
export function nearbyStarReferenceText(p,observer){
 const s=p.record,range=Math.hypot(...p.position.map((n,i)=>n-observer[i]))/LY;
 const uncertainty=s.distancePlusPc===s.distanceMinusPc?' ± '+s.distancePlusPc:' +'+s.distancePlusPc+' / −'+s.distanceMinusPc;
 return ' · adopted distance '+s.distancePc+uncertainty+' pc; archive RA '+s.raDeg.toFixed(6)+'°, Dec '+s.decDeg.toFixed(6)+'° (converted); game-frame XYZ '+p.position.map(n=>(n/LY).toFixed(6)).join(' / ')+' ly; Astra 3D reference range '+range.toFixed(4)+' ly. '+(s.id==='alpha-cen'?'Unresolved A/B marker using A direction; ':s.id==='gj15a'?'Primary only; companion omitted. ':'')+'Not a flight destination.';
}
export function hideNearbyStarMapUI(doc=document){const p=doc.getElementById('station-nearby-star-layer'),t=doc.getElementById('station-nearby-star-toggle');if(p)p.hidden=true;if(t)t.onchange=null;}
export function syncNearbyStarMapUI(w,model,doc=document){
 const panel=doc.getElementById('station-nearby-star-layer');if(!panel)return false;if(model?.kind!=='galaxy'||w.atlasBridge?.active){hideNearbyStarMapUI(doc);return false;}
 const toggle=doc.getElementById('station-nearby-star-toggle'),status=doc.getElementById('station-nearby-star-status'),list=doc.getElementById('station-nearby-star-list');if(!toggle||!status||!list)return false;
 const layer=nearbyStarMapLayer(w,'galaxy');panel.hidden=false;toggle.checked=!!layer;list.hidden=!layer;const msg=layer?'NASA Exoplanet Archive · fixed source centres, aggregate coordinate epoch unspecified; no proper-motion update. Game frame ecliptic X, Z, −Y; projected overlap is not contact.':'Optional six measured catalogue references; no additional flight destinations.';
 if(status.textContent!==msg)status.textContent=msg;
 if(layer){const key=JSON.stringify(model.position);if(lists.get(list)!==key){const rows=layer.points.map(p=>{const li=doc.createElement('li'),link=doc.createElement('a'),detail=doc.createElement('span');link.href=p.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=p.label;detail.textContent=nearbyStarReferenceText(p,model.position);li.append(link,detail);return li;});list.replaceChildren(...rows);lists.set(list,key);}}else if(lists.has(list)){list.replaceChildren();lists.delete(list);}
 toggle.onchange=()=>{if(w.disposed||w.overlay!=='map'||w.atlasBridge?.active||!w.activeAstra?.())return;setNearbyStarMapLayer(w,toggle.checked);w.map?.(doc.getElementById('large-map'),true);};return true;
}
