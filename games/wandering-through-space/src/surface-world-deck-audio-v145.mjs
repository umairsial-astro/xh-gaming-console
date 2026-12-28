import {astraGroundChapter} from './astra-ground-chapter-v226.mjs';
import {acceptedSourceCadence} from './source-gait-cadence-v209.mjs';
import {carrierFootY} from './carrier-state-v124-dock.mjs';
import {onStairs} from './surface-physics-core-mars-v118.mjs';
import {frameVehicleNightLights} from './vehicle-night-lights-v159.mjs';
import {habRestAtBunk,buildHabRestRow} from './hab-bunk-rest-v150.mjs';
import {applyMissionClockHUD} from './mission-clock-hud-v149.mjs';
import {recenterCatalogueSky} from './catalogue-night-sky-v148.mjs';
import {SurfaceWorld as Base} from './surface-world-moon-cabin-v142.mjs';
import {moonSortieActive} from './moon-sortie-state-v139.mjs';
import {carrierDeckPosition,primaryDeckPosition,hoverAudioPosition,hoverAudioMotion} from './surface-audio-astra-v159.mjs';
const deckPosition=m=>m.carrierVisit?carrierDeckPosition(m.carrierVisit):primaryDeckPosition(m);
// One audio context. Count actual collision-resolved deck moves only, not
// camera movement, seat transitions, crossing a hatch or a render-only pose.
export class SurfaceWorld extends Base{
 use(){if(!this.overlay&&habRestAtBunk(this.m)){this.toggle('inventory');return;}return super.use();}
 machineRows(){const rows=super.machineRows();const rest=buildHabRestRow(this);if(rest)rows.unshift(rest);return rows;}
 // Many inherited HUD implementations redraw the same canvas for their own
 // vehicle/expedition mode. Dynamic dispatch already chooses the final map
 // renderer. Coalesce only duplicate writes inside a synchronous HUD update;
 // direct pan/tap/waypoint/resize draws remain immediate.
 map(canvas,large){if(this._hudMapBatch&&canvas){this._hudMapBatch.set(canvas,large);return;}return super.map(canvas,large);}
 updateHUD(){const outer=this._hudMapBatch;if(outer){const result=super.updateHUD();applyMissionClockHUD(this.m);return result;}const pending=new Map();this._hudMapBatch=pending;try{const result=super.updateHUD();applyMissionClockHUD(this.m);return result;}finally{this._hudMapBatch=null;for(const [canvas,large]of pending)super.map(canvas,large);}}
 cameraFrame(t=0,input=this.input()){const result=super.cameraFrame(t,input);const scene=this.activeScene();if(scene?.userData?.catalogueSky)recenterCatalogueSky(scene,this.camera);frameVehicleNightLights(this);return result;}
 frame(t){
  if(moonSortieActive(this.m))return super.frame(t);
  const update=this.audio.update;this._deckAudioFrame={distanceM:0};
  this.audio.update=(dt,opts={})=>{const d=this._deckAudioFrame.distanceM;
   if(opts.paused||!this._carrierView?.hover)this._hoverAudioMotion=null;
   if(this.m.carrierVisit&&!this._carrierView?.deck)return update.call(this.audio,dt,{paused:true});
   if(this.m.carrierVisit?.mode?.startsWith('hover'))return update.call(this.audio,dt,{...opts,hoverSourceReady:!!this._carrierView?.hover,hoverMotion:this._hoverAudioMotion});
   if(opts.paused)return update.call(this.audio,dt,opts);
   const ground=astraGroundChapter(this.m);
   if(ground?.crewXZ){
    const sample=this._astraGround?.presentation,pose=this.groundCrewPose?.(),a=this._deckAudioFrame;
    if(!pose||!['ramp','terrain'].includes(pose.kind)||!sample?.representative||sample.live!==false)return update.call(this.audio,dt,{paused:true});
    const distance=a.galeKind===pose.kind?a.distanceM:0,speed=distance/Math.max(.001,Number(dt)||0),climbing=pose.kind==='ramp'&&a.galeRampTravelM>1e-6,sourceReady=!!this.player?.userData?.userRig?.astraMotion;
    // Same accepted displacement and representative climate used by the physical
    // local chapter; no inherited stale orbital deck coordinates or camera speed.
    const groundOpts={...opts,inside:false,grounded:true,sprint:false,galeCrewSurface:pose.kind,weather:sample.weather,speed,deckTravelM:pose.kind==='ramp'?distance:0,terrain:pose.kind==='ramp'?'metal':'fine'};
    const cadence=acceptedSourceCadence(this.m,{...groundOpts,deckTravelM:distance,flightControl:{...groundOpts.flightControl,sprint:false}},sourceReady,climbing);
    return update.call(this.audio,dt,{...groundOpts,...cadence});
   }
   if(deckPosition(this.m))opts={...opts,deckTravelM:d,speed:d/Math.max(.001,Number(dt)||0),terrain:'metal'};
   const m=this.m,c=m.carrierVisit,s=m.surface,p=m.player,sourceReady=!!this.player?.userData?.userRig?.astraMotion;
   const climbing=sourceReady&&(c?.mode==='carrier'?carrierFootY(c,c.x,c.z)>.15:!c&&!m.spaceTravel&&!s?.interior&&!s?.flight?.piloting&&!s?.rover?.driving&&!!p?.positionM&&onStairs(m,p.positionM[0],p.positionM[2]));
   return update.call(this.audio,dt,{...opts,...acceptedSourceCadence(m,opts,sourceReady,climbing)});
  };
  try{return super.frame(t);}finally{this.audio.update=update;this._deckAudioFrame=null;}
 }
 stepSimulation(input,dt){
  const rec=this._deckAudioFrame,before=rec&&!moonSortieActive(this.m)?deckPosition(this.m):null;
  const hoverBefore=rec&&this._carrierView?.hover?hoverAudioPosition(this.m):null;
  const result=super.stepSimulation(input,dt);
  this._hoverAudioMotion=hoverBefore&&this._carrierView?.hover?hoverAudioMotion(hoverBefore,hoverAudioPosition(this.m),dt):null;
  const after=before?deckPosition(this.m):null;
  if(rec&&before&&after&&before.mode===after.mode&&before.anchor===after.anchor){const d=Math.hypot(after.x-before.x,after.z-before.z);
   if(d<=Math.max(.025,15*dt))rec.distanceM+=d;}
  return result;
 }
}
