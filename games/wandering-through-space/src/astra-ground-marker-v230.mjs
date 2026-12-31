import {hideGaleReferenceProfile,updateGaleReferenceProfile} from './gale-reference-profile-v322.mjs';
// Separate local game chart references; never write Surveyor/astronomy/flight state.
import {astraGroundChapter,normalizeGroundMapMark,normalizeGroundMapMarks,GROUND_CREW_EXTENT_M,GROUND_CHAPTER} from './astra-ground-chapter-v226.mjs';
import {groundCrewSurface} from './astra-ground-crew-v226.mjs';import {groundMapProjection} from './astra-ground-map-v226.mjs';
const $=id=>globalThis.document?.getElementById(id),stale=['planet-survey','waypoint-form','clear-waypoint','map-legend','map-scale','mars-context-reference','mars-context-map','mars-map-source-observables'];
export function groundMarkerKind(w){const q=astraGroundChapter(w?.m);if(!q||!w?._astraGround?.field?.measuredSourceValidated||w.disposed)return null;if(q.outside&&q.crewXZ&&w.m.vehicleControl?.owner==='astra-walk')return 'crew';if(!q.crewXZ&&w.activeAstra?.())return 'pilot';return null;}
function allowed(w){return !!groundMarkerKind(w)&&w.overlay==='map'&&!w.atlasBridge?.active&&!globalThis.document?.hidden;}
function candidate(w,p){const k=groundMarkerKind(w),r=w._astraGround,v=normalizeGroundMapMark(p,k);if(!v||!r)return null;if(k==='crew'){const g=groundCrewSurface(w.m,r,w._astraGroundRamp,...v);if(!g||!['terrain','ramp'].includes(g.kind)||!Number.isFinite(g.y))return null;}else if(Math.hypot(r.park.x+v[0],r.park.z+v[1])>GROUND_CHAPTER.maxOffsetM+1e-8||!Number.isFinite(r.field.heightAt(r.park.x+v[0],r.park.z+v[1])))return null;return v;}
export function setGroundMarker(w,p){if(!allowed(w))return false;const k=groundMarkerKind(w),v=candidate(w,p);if(!v)return false;const q=astraGroundChapter(w.m);q.mapMarks=normalizeGroundMapMarks(q.mapMarks);q.mapMarks[k]=v;return true;}
export function clearGroundMarker(w){if(!allowed(w))return false;const k=groundMarkerKind(w),q=astraGroundChapter(w.m);if(!q.mapMarks?.[k])return false;q.mapMarks=normalizeGroundMapMarks(q.mapMarks);q.mapMarks[k]=null;return true;}
export function groundMarkerPointFromClient(canvas,q,cx,cy){const r=canvas?.getBoundingClientRect?.(),p=groundMapProjection(canvas,q);if(!r||!p||!Number.isFinite(cx+cy)||!(r.width>0&&r.height>0))return null;let left=r.left,top=r.top,width=r.width,height=r.height;
 if(canvas.offsetWidth>0&&canvas.clientWidth>0){const sx=r.width/canvas.offsetWidth;left+=(canvas.clientLeft||0)*sx;width=canvas.clientWidth*sx;}
 if(canvas.offsetHeight>0&&canvas.clientHeight>0){const sy=r.height/canvas.offsetHeight;top+=(canvas.clientTop||0)*sy;height=canvas.clientHeight*sy;}
 if(!(width>0&&height>0))return null;return p.inverse((cx-left)*canvas.width/width,(cy-top)*canvas.height/height);
}
const hideNew=()=>{for(const id of ['ground-marker-form','ground-marker-status']){const e=$(id);if(e)e.hidden=true;}};
export function hideGroundMarkerUI(w){hideNew();hideGaleReferenceProfile(w);w._groundMapPointer=null;w._groundMarkerUIKey=null;if(w._groundMarkerOldUI){for(const [el,hidden]of w._groundMarkerOldUI.hidden)el.hidden=hidden;const {canvas,aria}=w._groundMarkerOldUI;if(canvas){if(aria===null)canvas.removeAttribute('aria-label');else canvas.setAttribute('aria-label',aria);}w._groundMarkerOldUI=null;}}
export function updateGroundMarkerUI(w){const k=groundMarkerKind(w);if(!k||w.atlasBridge?.active){hideGroundMarkerUI(w);return false;}const q=astraGroundChapter(w.m),form=$('ground-marker-form'),status=$('ground-marker-status'),x=$('ground-marker-x'),z=$('ground-marker-z'),clear=$('ground-marker-clear'),canvas=$('large-map');if(!form||!status||!x||!z||!clear)return false;
 if(!w._groundMarkerOldUI)w._groundMarkerOldUI={hidden:stale.map($).filter(Boolean).map(el=>[el,el.hidden]),canvas,aria:canvas?.getAttribute?.('aria-label')??null};for(const id of stale){const el=$(id);if(el)el.hidden=true;}
 form.hidden=false;status.hidden=false;canvas?.setAttribute('aria-label',k==='crew'?'Measured Gale local game map. Tap a walking location to place a reference marker.':'Measured Gale pilot local game map. Tap within the inspection ring to place a reference marker.');
 const mark=candidate(w,q.mapMarks?.[k]),key=k+'|'+JSON.stringify(mark);if(w._groundMarkerUIKey!==key){x.value=mark?mark[0].toFixed(2):'';z.value=mark?mark[1].toFixed(2):'';w._groundMarkerUIKey=key;}
 const limit=k==='crew'?GROUND_CREW_EXTENT_M:GROUND_CHAPTER.maxOffsetM;for(const el of [x,z]){el.setAttribute('min',String(-limit));el.setAttribute('max',String(limit));}clear.disabled=!mark;
 const p=k==='crew'?q.crewXZ:q.offsetXZ,d=mark?Math.hypot(mark[0]-p[0],mark[1]-p[1]):0;
 const text=mark?'Local reference X '+mark[0].toFixed(2)+' m · Z '+mark[1].toFixed(2)+' m · '+d.toFixed(1)+' m straight-line range. No route or movement.':k==='crew'?'Tap measured walkable terrain or enter local X/Z; hull and chapter boundaries apply. Reference only.':'Tap inside the ' + GROUND_CHAPTER.maxOffsetM + ' m inspection ring or enter local X/Z. Reference only, not a landing point.';if(status.textContent!==text)status.textContent=text;
 updateGaleReferenceProfile(w,mark,k);
 return true;
}
export function bindGroundMarkerUI(w){
 const c=$('large-map'),form=$('ground-marker-form'),clear=$('ground-marker-clear');
 const refresh=()=>{w.updateWaypoint();w.map(c,true);};const reject=()=>w.onNotice?.('Local marker outside the current measured walking or inspection area; previous mark unchanged.');
 if(c){w.listen(c,'pointerdown',e=>{if(!allowed(w)||e.isPrimary===false||e.button!==undefined&&e.button!==0||w._groundMapPointer||!Number.isFinite(e.clientX+e.clientY)||!Number.isFinite(e.pointerId))return;w._groundMapPointer={id:e.pointerId,x:e.clientX,y:e.clientY};});w.listen(c,'pointerup',e=>{const p=w._groundMapPointer;if(!p||e.pointerId!==p.id)return;w._groundMapPointer=null;if(!allowed(w)||e.isPrimary===false||!Number.isFinite(e.clientX+e.clientY)||Math.hypot(e.clientX-p.x,e.clientY-p.y)>8)return;const v=groundMarkerPointFromClient(c,astraGroundChapter(w.m),e.clientX,e.clientY);if(setGroundMarker(w,v)){e.preventDefault?.();refresh();}else reject();});for(const id of ['pointercancel','lostpointercapture','pointerleave'])w.listen(c,id,e=>{if(w._groundMapPointer?.id===e.pointerId)w._groundMapPointer=null;});}
 if(form)w.listen(form,'submit',e=>{e.preventDefault?.();if(!allowed(w))return;const x=$('ground-marker-x')?.value,z=$('ground-marker-z')?.value;if(x==null||z==null||String(x).trim()===''||String(z).trim()===''||!setGroundMarker(w,[Number(x),Number(z)])){reject();return;}refresh();});
 if(clear)w.listen(clear,'click',()=>{if(clearGroundMarker(w))refresh();});
}
