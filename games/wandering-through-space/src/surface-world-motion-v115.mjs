import {SurfaceWorld as Base} from './surface-world-core-motion-v115.mjs';
import {isLocalSpace} from './local-space-state-v105.mjs';
import {ASTRA_LAYOUT} from './astra-original-carrier-v110.mjs';
import {SHIP_DECK} from './ship-deck-v101.mjs';
import {poseUserAstronaut} from './antropik-motion-v113.mjs';
import {enrichAstraMotionInput} from './astra-motion-input-v113.mjs';
import {poseCrew} from './crew-art-v051.mjs';
import {normalizeStance,nextStance} from './stance-v096.mjs';
import {isCarrierVisit,restoreCarrierVisit,beginCarrierDock,carrierAction,carrierTarget,carrierTargetLabel,carrierStatus,carrierLook,carrierPosition,stepCarrierVisit} from './carrier-state-v110.mjs';
import {makeCarrierView,frameCarrierView,releaseCarrierView} from './carrier-art-v110.mjs';
const $=id=>document.getElementById(id);
const notices={'astra-docked':'Docked at Astra · walk through Surveyor airlock to the carrier.','astra-departing':'Undocking Surveyor · fictional visual transit.','astra-undocked':'Surveyor clear of Astra · R returns to the preserved terrain anchor.','hover-departed':'Civilian hovercar · bounded nearby travel; E returns.','hover-returned':'Hovercar safely back in its own garage.'};
function drawCarrierMap(canvas,m){
 const ctx=canvas?.getContext('2d');if(!ctx)return;const W=canvas.width,H=canvas.height,s=m.carrierVisit,inside=s.mode==='ship-cabin';ctx.clearRect(0,0,W,H);ctx.fillStyle='#10191e';ctx.fillRect(0,0,W,H);
 const span=inside?10:55,scale=Math.min(W-12,H-12)/span,ox=inside?W/2:W/2+9.5*scale,oz=inside?H/2:H/2-2.6*scale;const rect=(x,z,w,d,color)=>{ctx.fillStyle=color;ctx.fillRect(ox+(x-w/2)*scale,oz+(z-d/2)*scale,w*scale,d*scale);};const dot=(x,z,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(ox+x*scale,oz+z*scale,Math.max(2,W*.012),0,Math.PI*2);ctx.fill();};
 if(inside){for(const q of SHIP_DECK.sections)rect(0,(q.z0+q.z1)/2,q.width,q.z1-q.z0,'#385564');for(const q of SHIP_DECK.racks)rect(q.x,q.z,q.w,q.d,'#202f36');for(const d of SHIP_DECK.doors)rect(0,d.z,d.width,.11,s.shipDoors[d.id]?'#8ec8a1':'#cda56c');dot(s.cabinX,s.cabinZ,'#f3f6f5');}
 else{for(const q of ASTRA_LAYOUT.zones)rect((q.minX+q.maxX)/2,q.centerZ||0,q.maxX-q.minX,q.width,'#385564');for(const d of ASTRA_LAYOUT.doors)rect(d.closed[0],d.closed[2],d.size[0],d.size[2],s.doors[d.id]?'#8ec8a1':'#cda56c');rect(-26,0,13.3225,6.3136,'#61797f');if(!s.mode.startsWith('hover'))rect(-30.2,9.2,5.8,2.794,'#8b7960');if(s.mode==='carrier')dot(s.x,s.z,'#f4f6f6');else if(s.mode.startsWith('hover'))dot(s.hover.x,s.hover.z,'#f4f6f6');}
 if(W>=320){ctx.font='12px system-ui';ctx.fillStyle='#d3d9d9';ctx.fillText(inside?'Surveyor / local cabin metres':'Astra / local carrier metres',8,15);}
}
export class SurfaceWorld extends Base{
 // Base constructor calls virtual methods before it returns. Initialise lazily.
 initCarrier(){if(this._carrierReady)return;this._carrierReady=true;this._carrierView=null;this._carrierLoad=null;this._carrierError='';restoreCarrierVisit(this.m);}
 async loadCarrier(){this.initCarrier();if(this._carrierView)return this._carrierView;if(this._carrierLoad)return this._carrierLoad;
  this._carrierError='';this._carrierLoad=makeCarrierView({source:this.ship,software:this.software,quality:this.settings.quality}).then(view=>{if(this.disposed){releaseCarrierView(view,null,null);return null;}this._carrierView=view;return view;}).catch(e=>{this._carrierError=e.message||'Carrier assets unavailable';return null;}).finally(()=>{this._carrierLoad=null;});
  return this._carrierLoad;
 }
 async startCarrier(){this.initCarrier();if(this._carrierLoad){this.onNotice('Loading Astra assets…');return;}
  if(isCarrierVisit(this.m)||!isLocalSpace(this.m)||this.m.spaceTravel.phase!=='orbit')return;
  this.onNotice('Loading Astra’s actual carrier assets…');
  const view=await this.loadCarrier();if(this.disposed)return;
  if(!view){this.onNotice('Astra assets unavailable. Surveyor remains in orbit; R returns to terrain.');return;}
  const result=beginCarrierDock(this.m);this.onNotice(result.message);if(result.ok){this.release();this.cameraFrame();this.updateHUD();}else{releaseCarrierView(this._carrierView,null,null);this._carrierView=null;}
 }
 releaseCarrier(){if(!this._carrierView)return;releaseCarrierView(this._carrierView,this.camera,this.player);this._carrierView=null;this.scene.add(this.camera,this.player);this.camera.up.set(0,1,0);this.stage.host.dataset.carrierMode='';}
 use(){this.initCarrier();if(this.overlay||!this.m.player.healthPercent)return;
  if(isCarrierVisit(this.m)){if(!this._carrierView){if(this._carrierError){delete this.m.carrierVisit;this.onNotice('Carrier view unavailable; returning to the saved orbital view.');this.cameraFrame();this.updateHUD();}else this.onNotice('Astra assets loading…');return;}const id=carrierTarget(this.m);if(id==='board-hovercar'&&!this._carrierView.hover){this.onNotice('Hovercar asset unavailable. You can continue exploring Astra.');return;}const result=carrierAction(this.m,id);this.onNotice(result.message);if(result.ok){this.release();this.cameraFrame();this.updateHUD();}return;}
  if(isLocalSpace(this.m)&&this.m.spaceTravel.phase==='orbit'){this.startCarrier();return;}super.use();
 }
 spaceCommand(){this.initCarrier();if(isCarrierVisit(this.m)){if(this.m.carrierVisit.mode==='hover-flight'){const r=carrierAction(this.m,'return-hovercar');this.onNotice(r.message);return;}if(carrierTarget(this.m)==='undock'){this.use();return;}this.onNotice('Return to Surveyor’s pilot station and undock before returning to terrain.');return;}super.spaceCommand();}
 look(dx,dy){this.initCarrier();if(isCarrierVisit(this.m)){carrierLook(this.m,dx,dy,this.settings);return;}super.look(dx,dy);}
 setStance(wanted){this.initCarrier();if(isCarrierVisit(this.m)){if(['carrier','ship-cabin'].includes(this.m.carrierVisit.mode)){this.m.player.stance=normalizeStance(wanted);this.updateHUD();}return;}super.setStance(wanted);}
 nextGesture(){if(isCarrierVisit(this.m)&&['carrier','ship-cabin'].includes(this.m.carrierVisit.mode)&&this.m.player.stance!=='prone'&&this.settings.camera!=='first-person'){const q=['none','raise','side','reach'];this.gesture=q[(q.indexOf(this.gesture)+1)%q.length];this.gestureUntil=performance.now()+2600;return;}super.nextGesture();}
 stepSimulation(input,dt){
  this.initCarrier();if(!isCarrierVisit(this.m))return super.stepSimulation(input,dt);
  if(!this._carrierView)return null;
  const a=carrierPosition(this.m.carrierVisit),mode=this.m.carrierVisit.mode;const event=stepCarrierVisit(this.m,input,dt);
  if(isCarrierVisit(this.m)&&this.m.carrierVisit.mode===mode){const b=carrierPosition(this.m.carrierVisit);this._carrierDistance=(this._carrierDistance||0)+Math.hypot(a[0]-b[0],a[2]-b[2]);this._carrierSpeed=Math.hypot(a[0]-b[0],a[2]-b[2])/dt;}
  else{this._carrierDistance=0;this._carrierSpeed=0;}
  if(event&&notices[event]){this.onNotice(notices[event]);this.release();if(event==='astra-undocked')this.releaseCarrier();}
  return event;
 }
 activeScene(){if(isCarrierVisit(this.m)&&this._carrierView)return this._carrierView.scene;return super.activeScene();}
 poseCarrierCrew(g){if(this.player.userData.userRig)poseUserAstronaut(this.player,enrichAstraMotionInput(this,g));else poseCrew(this.player,g);}
 cameraFrame(t=0,input=this.input()){
  this.initCarrier();
  if(isCarrierVisit(this.m)){
   if(!this._carrierView){if(!this._carrierLoad&&!this._carrierError)this.loadCarrier().then(v=>{if(v&&!this.disposed){this.cameraFrame();this.updateHUD();}});return super.cameraFrame(t,input);}
   frameCarrierView(this._carrierView,this,t,input);this._carrierDistance=0;return;
  }
  if(this._carrierView&&!this._carrierLoad)this.releaseCarrier();
  return super.cameraFrame(t,input);
 }
 updateHUD(){this.initCarrier();super.updateHUD();if(!isLocalSpace(this.m))return;
  const button=$('local-space-button'),inter=$('world-interact'),txt=$('interaction-text');
  if(!isCarrierVisit(this.m)){
   if(this.m.spaceTravel.phase==='orbit'){inter.hidden=false;txt.textContent=this._carrierLoad?'Loading Astra…':'E  ·  Dock Astra carrier';$('world-controls').textContent='E / interact dock Astra · R return to terrain · mouse/drag look · Esc pause';$('objective-distance').textContent='Optional carrier rendezvous · original local return anchor retained';}
   return;
  }
  const status=carrierStatus(this.m),s=this.m.carrierVisit,target=status.target,walking=['carrier','ship-cabin'].includes(s.mode),hover=s.mode.startsWith('hover');
  $('objective').textContent=status.room+' · '+(walking?'Explore Astra':hover?'Civilian transit':'Docking');$('objective-distance').textContent=this._carrierError?'Asset unavailable; interact to restore orbit.':!this._carrierView?'Loading actual carrier assets…':walking?'Connected rooms and hatches · fictional staging atmosphere':hover?'Bounded nearby game travel':'Assisted visual transition only';
  $('weather-reading').textContent=walking?'Carrier staging interior · fictional environment':'Exterior vacuum approximation';$('coordinates').textContent=walking?'ASTRA / '+status.room:'ASTRA / '+s.mode.toUpperCase();
  $('flight-alt').textContent='ASTRA';$('flight-mode').textContent=walking?'Docked':hover?'Hovercar external view':s.mode;$('flight-speed').textContent=hover?Math.round((s.mode==='hover-flight'?6:0)*3.6)+' km/h':'—';
  if(hover)$('flight-energy').textContent=Math.round(s.hover.charge)+'%';$('local-space-phase').textContent='ASTRA CARRIER';$('local-space-progress').value=status.progress;
  button.hidden=false;button.disabled=false;button.textContent=s.mode==='hover-flight'?'Return hovercar · R':'Return via Surveyor · R';button.setAttribute('aria-label',button.textContent);
  inter.hidden=!(target||this._carrierError);txt.textContent=this._carrierError?'E  ·  Restore local orbit':target?'E  ·  '+carrierTargetLabel(this.m,target):'';
  $('world-controls').textContent=walking?'WASD walk · Mouse look · E doors / board · M map · Esc pause':s.mode==='hover-flight'?'W/S move · A/D turn · Space/Shift up/down · E return · Esc pause':'Fictional docking sequence · Esc pause';
  $('posture-control').hidden=!walking;$('posture-label').textContent=this.m.player.stance.toUpperCase();$('gesture-control').hidden=!walking||this.settings.camera==='first-person';
  const sprint=this.root.querySelector?.('[data-hold="ShiftLeft"]'),brake=this.root.querySelector?.('[data-hold="Space"]');if(sprint)sprint.hidden=s.mode!=='hover-flight';if(brake)brake.hidden=s.mode!=='hover-flight';
  $('radar-caption').textContent='CARRIER PLAN';$('world-map').setAttribute('aria-label','Expand Astra carrier floor plan');
  this.stage.host.dataset.carrierMode=s.mode;this.stage.host.dataset.carrierDoor=target||'';this.map($('mini-map'),false);
 }
 updateWaypoint(){if(isCarrierVisit(this.m)){const tab=$('surface-map')?.querySelector?.('[data-astro-tabs] button');if(tab)tab.textContent='Carrier plan';$('map-title').textContent='Astra carrier';$('map-subtitle').textContent='LOCAL CARRIER PLAN / METRES';for(const id of ['planet-survey','waypoint-form','clear-waypoint','map-legend','map-scale'])$(id).hidden=true;$('waypoint-label').textContent='Open doors green, closed doors gold. Surveyor and hovercar occupy separate bays. The world return anchor is retained.';return;}super.updateWaypoint();}
 map(c,large){if(isCarrierVisit(this.m)){drawCarrierMap(c,this.m);return;}super.map(c,large);}
 destroy(){if(this._carrierView)this.releaseCarrier();super.destroy();}
}
