// Optional schematic game map marker only; no new destination, station mesh,
// navigation route, motion, game ownership, parking grant, or storage write.
import * as T from '../vendor/three/three.module.min.js';
import {ASTRA} from './astra-pilot-state-v127.mjs';
import {MANUAL} from './manual-space-state-v124.mjs';
import {constructParkedReference,deriveParkedReference} from './mars-park-pose-prototype-v205.mjs';
import {terrainHeight} from './surface-physics-core-mars-v118.mjs';
import {activeGroundFrame} from './mars-ground-frame-v134.mjs';
import {gameCelestialSource} from './game-celestial-reference-v177.mjs';
import {validMarsGameDatum} from './mars-game-datum-v199.mjs';
const state=new WeakMap(),RAD=Math.PI/180,valid=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
const delta=(a,b)=>a.map((v,i)=>v-b[i]),norm=a=>Math.hypot(...a),fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:2});
function anchor(m){const a=m?.spaceTravel?.anchor;if(!a||m.groundFrame||a.groundFrame||m.manualSpace?.geodesic||activeGroundFrame()||![a.x,a.z,a.heading,a.altitudeM].every(Number.isFinite))return null;const h=Number.isFinite(a.sourceGroundM)?a.sourceGroundM:terrainHeight(a.x,a.z);return Number.isFinite(h)?{a,h}:null;}
function scope(m){const f=m?.astraNavigation,s=gameCelestialSource(f,'mars');return !!(anchor(m)&&validMarsGameDatum(m?.marsGameDatum)&&valid(f?.position)&&!f.route&&f.target==='mars'&&(!f.lock||f.lock==='mars')&&s.bodySource==='dated-horizons'&&s.epochUTC&&ASTRA.initial.every((n,i)=>n===MANUAL.carrier[i]));}
// Existing default original fresh-game local carrier datum [0,120300,2000]
// at original chart origin (0,0), not the current saved carrier or Surveyor.
// Its fixed absolute elevation is sampled from the exact original source.
export function originalGaleMapReference(m,now=Date.now()){
 const a=anchor(m);if(!a||!scope(m))return null;
 const [x,y,z]=ASTRA.initial,ground=terrainHeight(0,0);if(!Number.isFinite(ground))return null;
 return constructParkedReference(m,[x-a.a.x,y+ground-a.h,z-a.a.z],new T.Quaternion(),{now});
}
function snapshot(w){let s=state.get(w);const ref=w.m?.astraNavigation?.celestialReference,datum=w.m?.marsGameDatum;const key=JSON.stringify([w.m?.id,ref?.mode,ref?.epochMs,datum?.model,datum?.referenceEpochMs,datum?.simulationOriginSeconds]);if(!s||s.m!==w.m||s.key!==key){s={m:w.m,key,enabled:false,reference:null};state.set(w,s);}return s;}
export function setGaleMapReference(w,enabled,now=Date.now()){
 const s=snapshot(w);if(!enabled){s.enabled=false;s.reference=null;return false;}
 if(!scope(w.m)){s.enabled=false;s.reference=null;return false;}
 const record=originalGaleMapReference(w.m,now);if(!record){s.enabled=false;s.reference=null;return false;}
 s.enabled=true;s.reference=record;return true;
}
export function galeMapReferenceAvailable(w,m){return m?.id==='mars'&&scope(w.m);}
export function galeMapReferenceEnabled(w){return snapshot(w).enabled;}
export function galeMapReferenceLayer(w,m,observerKm,centreKm,now=Date.now()){
 const s=snapshot(w);
 if(!s.enabled||!s.reference||!galeMapReferenceAvailable(w,m)||!valid(observerKm)||!valid(centreKm))return null;
 const p=deriveParkedReference(w.m,s.reference,{now});if(!p?.localProxyCompatible)return null;
 const xyz=delta(p.positionKm,centreKm),relative=delta(p.positionKm,observerKm),groundProjection=Math.hypot(relative[0],relative[2]),range=norm(relative),azimuthDeg=groundProjection>1e-9?(Math.atan2(relative[2],relative[0])/RAD+360)%360:null;
 return Object.freeze({id:'original-gale-game-reference',name:'Gale game ref',xyz:Object.freeze(xyz),positionKm:Object.freeze(p.positionKm),observerRelativeKm:Object.freeze(relative),rangeKm:range,azimuthDeg,outOfPlaneKm:relative[1],latitudeDeg:p.latitudeDeg,longitudeDeg:p.longitudeDeg,rangeFromMarsKm:p.rangeM*.001,source:s.reference.chartSource,nominalSpacingM:s.reference.chartSpacingM,absoluteChartM:s.reference.absoluteChartM,referenceOnly:true,dispatchLinked:false});
}
export function galeMapReferenceText(p){if(!p)return '';const ll=(n,pos,neg)=>Math.abs(n).toFixed(4)+'°'+(n<0?neg:pos);
 return 'Hollow gold square: original fresh-game Gale reference, not Astra, a saved return anchor, a destination or a real orbit. Fixed illustrative map location '+ll(p.latitudeDeg,'N','S')+', '+ll(p.longitudeDeg,'E','W')+'; Mars centre '+fmt(p.rangeFromMarsKm)+' km; '+p.source+' (nominal source posting '+fmt(p.nominalSpacingM)+' m). Actual game range from Astra '+fmt(p.rangeKm)+' km; map X/Z azimuth from +X toward +Z '+(p.azimuthDeg===null?'undefined in this projection':fmt(p.azimuthDeg)+'°')+'; relative Y '+fmt(p.outOfPlaneKm)+' km out of plane. Reference only; no course, parking or dispatch action available.';
}
