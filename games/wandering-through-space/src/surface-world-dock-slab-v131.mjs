import {bridgePilotAt} from './vehicle-control-owner-v127.mjs';
import {isPlanetExpedition} from './planet-expedition-state-v125.mjs';
import {SurfaceWorld as Base} from './surface-world-dock-view-v130.mjs';
import {isCarrierVisit,carrierTarget} from './carrier-state-v124-dock.mjs';
const $=id=>document.getElementById(id);
export class SurfaceWorld extends Base{
 poseBodyYaw(viewYaw){
  const s=this.m.carrierVisit;if(!s||!["carrier","ship-cabin"].includes(s.mode))return super.poseBodyYaw(viewYaw);
  // Cabin coordinates use visit yaw, never the stale Mars surface body yaw.
  // The explicit E seat exit turns the body into the passage immediately;
  // ordinary walking turns remain smooth within physical neck range.
  const d=Math.atan2(Math.sin(s.yaw-this.bodyYaw),Math.cos(s.yaw-this.bodyYaw));this.bodyYaw+=Math.abs(d)>.8?d:d*Math.min(1,(this.frameDt||.033)*9);this.player.rotation.y=this.bodyYaw+Math.PI;
 }
 updateHUD(){
  super.updateHUD();
  if(!isCarrierVisit(this.m)||this.activeAstra())return;
  const s=this.m.carrierVisit,target=carrierTarget(this.m),button=$('world-interact'),local=$('local-space-button');
  // Stale disabled state from pending dock request must not disable a
  // later legitimate crew interaction on mobile or with keyboard focus.
  const hoverRetry=s.mode.startsWith('hover')&&!!this._carrierView&&!this._carrierView.hover,observing=isPlanetExpedition(this.m),bridgeAction=!observing&&!!this._carrierView?.deck&&bridgePilotAt(this.m);if(button){button.disabled=!!this.overlay||observing||!((target&&target!=='wait-hatch')||this._carrierError||bridgeAction||hoverRetry);if(!button.disabled)button.hidden=false;}
  if(s.mode==='ship-cabin'&&s.seated){
   $('world-controls').textContent='E / interact leave pilot seat · WASD enabled after standing · mouse/drag look · Esc pause';
   $('objective-distance').textContent='Use E / interact to stand, then walk through the connected Surveyor passage to the airlock.';
   if(local){local.hidden=true;local.disabled=true;}
  }
 }
}
