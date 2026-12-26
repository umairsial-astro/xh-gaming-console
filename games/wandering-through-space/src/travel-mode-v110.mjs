// Fictional visual articulation and gameplay controls only. No real flight
// performance, propulsion engineering or trajectory calculations.
import {isLocalSpace,canBeginAscent,beginLocalAscent,LOCAL_SPACE} from './local-space-state-v105.mjs';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),finite=(x,d)=>Number.isFinite(x)?x:d;
const DURATION=1.55;
export function normalizeTravel(m){
 if(!m?.surface)return null;
 const prev=m.surface.travel||{},f=m.surface.flight,space=isLocalSpace(m);
 const armed=space||!!f?.piloting&&!f.landing&&f.altitudeM>=LOCAL_SPACE.minLaunchAltitudeM;
 const mode=space?'travel':armed&&prev.mode==='travel'?'travel':'drive';
 return m.surface.travel={mode,blend:space?1:armed?clamp(finite(prev.blend,0),0,1):0,departureQueued:!space&&mode==='travel'&&prev.departureQueued===true};
}
function ready(m,accessStowed){
 const f=m.surface?.flight;return f?.piloting&&f.altitudeM>=LOCAL_SPACE.minLaunchAltitudeM&&!f.landing&&accessStowed&&f.energyPercent>0;
}
export function toggleTravel(m,{accessStowed=true}={}){
 if(isLocalSpace(m))return {ok:false,message:'Return to the local surface to change Drive / Travel.'};
 const state=m.surface?.travel||normalizeTravel(m);
 if(!state||!ready(m,accessStowed))return {ok:false,message:'Pilot Surveyor, climb clear of terrain and stow the access stairs.'};
 state.departureQueued=false;state.mode=state.mode==='drive'?'travel':'drive';return {ok:true,message:state.mode==='travel'?'Travel selected · visual exhaust reorientation':'Drive selected · local hover controls'};
}
export function cancelDeparture(m){const s=m.surface?.travel||normalizeTravel(m);if(!s?.departureQueued)return false;s.departureQueued=false;s.mode='drive';return true;}
export function queueDeparture(m,options={}){
 const s=m.surface?.travel||normalizeTravel(m);if(!s)return {ok:false,message:'Surveyor unavailable.'};
 if(cancelDeparture(m))return {ok:true,message:'Departure cancelled · returning to Drive'};
 const permit=canBeginAscent(m,options);if(!permit.ok)return permit;
 s.mode='travel';
 if(s.blend>=.999){const result=beginLocalAscent(m,options);if(result.ok)s.departureQueued=false;return result;}
 s.departureQueued=true;return {ok:true,message:'Departure queued · fictional Travel articulation'};
}
export function resetDrive(m){if(m.surface)m.surface.travel={mode:'drive',blend:0,departureQueued:false};}
export function stepTravel(m,dt,options={}){
 if(isLocalSpace(m)||!Number.isFinite(dt)||dt<=0||dt>.1)return null;
 const s=m.surface?.travel||normalizeTravel(m);if(!s)return null;
 if(!ready(m,options.accessStowed!==false)){s.mode='drive';s.departureQueued=false;}
 const dir=s.mode==='travel'?1:-1;s.blend=clamp(s.blend+dt*dir/DURATION,0,1);
 if(s.departureQueued&&s.blend>=.999){
  const permit=canBeginAscent(m,options);s.departureQueued=false;
  if(!permit.ok){s.mode='drive';return {event:'departure-blocked',message:permit.message};}
  const result=beginLocalAscent(m,options);
  if(!result.ok){s.mode='drive';return {event:'departure-blocked',message:result.message};}
  s.blend=1;return {event:'departure-started',message:'Travel departure · compressed fictional route'};
 }
 return null;
}
export function travelVisual(m,f){const s=m.surface?.travel;return f?{...f,travelBlend:s?.blend||0,travelMode:s?.mode||'drive',travelQueued:!!s?.departureQueued}:f;}
