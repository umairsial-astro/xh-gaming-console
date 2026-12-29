import {deferFreshBridgeHovercar} from './carrier-hover-source-demand-v199.mjs';
import {prepareInitialCarrierSource} from './source-model-readiness-v134.mjs';
import {isPlanetExpedition} from './planet-expedition-state-v125.mjs';
import {cancelCarrierRest,carrierRestStatus} from './carrier-rest-v155.mjs';
import {drawAstraPlan,hovercarPlanLegend} from './carrier-plan-v152.mjs';
import {SurfaceWorld as Base} from './surface-world-machinery-mars-v125.mjs';
import {isLocalSpace} from './local-space-state-v105.mjs';
import {ASTRA_LAYOUT,requestAstraCrewServices,requestAstraCrewRooms} from './astra-original-carrier-v116.mjs';
import {carrierWalkGuidance} from './carrier-walk-guidance-v143.mjs';
import {SHIP_DECK} from './ship-deck-v124.mjs';
import {poseUserAstronaut} from './antropik-motion-v113.mjs';
import {enrichAstraMotionInput} from './astra-motion-input-v113.mjs';
import {poseCrew} from './crew-art-v051.mjs';
import {normalizeStance,nextStance} from './stance-v096.mjs';
import {isCarrierVisit,restoreCarrierVisit,beginCarrierDock,carrierAction,carrierTarget,carrierTargetLabel,carrierStatus,carrierLook,carrierPosition,stepCarrierVisit,returnHovercarToGarage,surveyorDispatchScope} from './carrier-state-v124-dock.mjs';
import {crewServicesRequiredForVisit,crewEntryDoor} from './astra-crew-services-v196.mjs';
import {makeCarrierView,frameCarrierView,releaseCarrierView,requestCarrierHovercar} from './carrier-art-dock-clearance-v141.mjs';
const $=id=>document.getElementById(id);
const notices={'astra-remote-dispatch-held':'Remote Surveyor dispatch held at Astra. Local Mars flight is not linked to this station position; existing dock transit returns to berth.','rest-complete':'Rest complete · 30 simulation minutes · up to 6 game health points recovered.','rest-cancelled':'Rest cancelled · elapsed time retained; no recovery awarded.','rest-prompt-cancelled':'Rest selection cancelled.','astra-docked':'Docked at Astra · E leaves the pilot seat, then walk through Surveyor airlock.','pilot-seat-cleared':'Pilot seat cleared · passage opening. Walk through Mission Control to the airlock.','astra-departing':'Undocking Surveyor · fictional visual transit.','astra-undocked':'Surveyor clear of Astra · R returns to the preserved terrain anchor.','hover-departed':'Civilian hovercar · bounded nearby travel; E returns.','hover-returned':'Hovercar safely back in its own garage.'};
function drawCarrierMap(canvas,m,large=false,hoverReady=true){
 const ctx=canvas?.getContext('2d');if(!ctx)return;const W=canvas.width,H=canvas.height,s=m.carrierVisit,inside=s.mode==='ship-cabin';if(!inside){drawAstraPlan(canvas,s,{large,hoverReady});return;}ctx.clearRect(0,0,W,H);ctx.fillStyle='#10191e';ctx.fillRect(0,0,W,H);
 const span=inside?10:55,scale=Math.min(W-12,H-12)/span,ox=inside?W/2:W/2+9.5*scale,oz=inside?H/2:H/2-2.6*scale;const rect=(x,z,w,d,color)=>{ctx.fillStyle=color;ctx.fillRect(ox+(x-w/2)*scale,oz+(z-d/2)*scale,w*scale,d*scale);};const dot=(x,z,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(ox+x*scale,oz+z*scale,Math.max(2,W*.012),0,Math.PI*2);ctx.fill();};
 if(inside){for(const q of SHIP_DECK.sections)rect(0,(q.z0+q.z1)/2,q.width,q.z1-q.z0,'#385564');for(const q of SHIP_DECK.racks)rect(q.x,q.z,q.w,q.d,'#202f36');for(const d of SHIP_DECK.doors)rect(0,d.z,d.width,.11,s.shipDoors[d.id]?'#8ec8a1':'#cda56c');dot(s.cabinX,s.cabinZ,'#f3f6f5');}

 if(W>=320){ctx.font='12px system-ui';ctx.fillStyle='#d3d9d9';ctx.fillText(inside?'Surveyor / local cabin metres':'Astra / local carrier metres',8,15);}
}
export class SurfaceWorld extends Base{
 // Base constructor calls virtual methods before it returns. Initialise lazily.
 // Only a physical carrier start requires this source view. A saved independent
 // planet observation retains its existing lazy carrier-return loading path.
 prepareInitialScene(gate){if(!isCarrierVisit(this.m)||isPlanetExpedition(this.m))return true;return prepareInitialCarrierSource(this,gate);}
 initCarrier(){if(this._carrierReady)return;this._carrierReady=true;this._carrierView=null;this._carrierLoad=null;this._carrierError='';restoreCarrierVisit(this.m);}
 async loadCarrier(){this.initCarrier();if(this._carrierView)return this._carrierView;if(this._carrierLoad)return this._carrierLoad;
  this._carrierError='';this._carrierLoad=makeCarrierView({source:this.ship,software:this.software,quality:this.settings.quality,deferHovercar:deferFreshBridgeHovercar(this.m,this.settings,{resumeInMemory:this._resumeInMemory}),crewServicesRequired:crewServicesRequiredForVisit(this.m.carrierVisit)}).then(view=>{if(this.disposed){releaseCarrierView(view,null,null);return null;}this._carrierView=view;const notice=this.m.carrierVisit?.hoverClearanceRecovery;if(notice){delete this.m.carrierVisit.hoverClearanceRecovery;this.onNotice(notice);}return view;}).catch(e=>{this._carrierError=e.message||'Carrier assets unavailable';return null;}).finally(()=>{this._carrierLoad=null;});
  return this._carrierLoad;
 }
 async startCarrier(){this.initCarrier();if(this._carrierLoad){this.onNotice('Loading Astra assets…');return;}
  if(isCarrierVisit(this.m)||!isLocalSpace(this.m)||this.m.spaceTravel.phase!=='orbit')return;
  this.onNotice('Loading Astra’s actual carrier assets…');
  const view=await this.loadCarrier();if(this.disposed)return;
  if(!view){this.onNotice('Astra assets unavailable. Surveyor remains in orbit; R returns to terrain.');return;}
  const result=beginCarrierDock(this.m);this.onNotice(result.message);if(result.ok){this.release();this.cameraFrame();this.updateHUD();}else{releaseCarrierView(this._carrierView,null,null);this._carrierView=null;}
 }
 releaseCarrier(){if(!this._carrierView)return;releaseCarrierView(this._carrierView,this.camera,this.player);this._carrierView=null;this.scene.add(this.camera,this.player);this.camera.up.set(0,1,0);this.stage.host.dataset.carrierMode='';this.stage.host.dataset.carrierVerticalSpeed='';this.stage.host.dataset.carrierDistance='';}
 // The deferred craft must be real and ready before its garage is exposed
 // or a pilot clone is built. A completed load never performs a pending
 // action or changes owner: the player explicitly interacts again.

 loadDeferredMarsLocalSources(){
  if(!this._deferredMarsScanner)return this.loadCurrentMarsRover();
  if(this._marsLocalSourcePending)return this._marsLocalSourcePending;
  const pending=Promise.allSettled([this.loadCurrentMarsRover(),this.loadScanner(),this.loadDeferredGroundCockpit?.()??true]).then(results=>{if(this.disposed)return false;const failed=results.find(q=>q.status==='rejected');if(failed)throw failed.reason;return results.every(q=>q.value===true);}).finally(()=>{if(this._marsLocalSourcePending===pending)this._marsLocalSourcePending=null;});
  this._marsLocalSourcePending=pending;return pending;
 }
 requireDeferredMarsRoverSource(action){
  if((!this._deferredMarsRover||this._marsRoverReady)&&(!this._deferredMarsScanner||this._marsScannerReady)&&this.deferredGroundCockpitReady?.()!==false)return true;
  const pending=this.loadDeferredMarsLocalSources(),visit=this.m.carrierVisit,label=this.deferredGroundCockpitReady?.()===false?'Original Mars rover, scanner and Surveyor cockpit':this._deferredMarsScanner?'Original Mars rover and scanner':'Original Mars rover';this.onNotice('Loading '+label[0].toLowerCase()+label.slice(1)+' · '+action+' remains unchanged.');
  if(this._marsRoverDemand!==pending){this._marsRoverDemand=pending;const report=ok=>{if(!this.disposed&&this.m.carrierVisit===visit){const target=carrierTarget(this.m);if(target==='undock'||(!this._carrierView&&this._carrierError))this.onNotice(ok?label+' ready · interact again.':label+' unavailable · interact to retry.');this.updateHUD();}};pending.then(report,()=>report(false));}
  return false;
 }

 requireDeferredHoverSource(action){
  const v=this._carrierView;if(!v?.hoverDeferred||v.hover)return true;
  const p=requestCarrierHovercar(v,{force:true});this.onNotice('Loading original hovercar source · '+action+' remains unchanged.');
  const camera=action==='camera view'||action==='exterior view',navigation=action==='navigation camera view';
  if(v.hoverActionPending!==p){v.hoverActionPending=p;p.then(ok=>{if(!this.disposed&&this._carrierView===v){this.onNotice(navigation?(ok?'Original hovercar source ready · reopen the computer and select the camera view again.':'Original hovercar source unavailable · reopen the computer and select the view to retry.'):camera?(ok?'Original hovercar source ready · press X / VIEW again.':'Original hovercar source unavailable · press X / VIEW to retry.'):ok?'Original hovercar ready · interact again.':'Original hovercar unavailable · interact to retry.');this.cameraFrame();this.updateHUD();}});}
  return false;
 }
 requireDeferredCrewRoomsSource(action){
  const v=this._carrierView,s=v?.deck?.userData?.astra;
  if(!s?.deferCrewRooms||s.sleepChamber&&s.dressingRoom)return true;
  const p=requestAstraCrewRooms(v.deck,{force:true}),camera=action==='camera view';
  this.onNotice('Loading original crew room sources · '+action+' remains unchanged.');
  if(v.crewRoomsActionPending!==p){v.crewRoomsActionPending=p;p.then(ok=>{if(!this.disposed&&this._carrierView===v){
   this.onNotice(camera?(ok?'Original crew room sources ready · press X / VIEW again.':'Original crew room sources unavailable · press X / VIEW to retry.'):(ok?'Original crew room sources ready · interact again.':'Original crew room sources unavailable · interact to retry.'));
   this.cameraFrame();this.updateHUD();
  }});}
  return false;
 }
 requireCrewServicesSource(){
  const v=this._carrierView;if(v?.deck.userData.astra?.crewServices)return true;
  const p=requestAstraCrewServices(v?.deck,{force:true});this.onNotice('Loading original crew rooms · crew hatch stays closed.');
  if(v&&v.crewActionPending!==p){v.crewActionPending=p;p.then(ok=>{if(!this.disposed&&this._carrierView===v){this.onNotice(ok?'Original crew rooms ready · interact again to open hatch.':'Original crew rooms unavailable · interact to retry.');this.cameraFrame();this.updateHUD();}});}
  return false;
 }
 requestDeferredHoverMap(){
  const v=this._carrierView;if(!v?.hoverDeferred||v.hover)return;
  const p=requestCarrierHovercar(v);if(v.hoverMapPending===p)return;v.hoverMapPending=p;
  p.then(()=>{if(!this.disposed&&this._carrierView===v&&this.overlay==='map')this.map($('large-map'),true);});
 }
 use(){this.initCarrier();if(this.overlay||!this.m.player.healthPercent)return;
  if(isCarrierVisit(this.m)){if(!this._carrierView){if(this._carrierError){if(!this.requireDeferredMarsRoverSource('orbital recovery'))return;delete this.m.carrierVisit;this.onNotice('Carrier view unavailable; returning to the saved orbital view.');this.cameraFrame();this.updateHUD();}else this.onNotice('Astra assets loading…');return;}const id=carrierTarget(this.m);if(id==='Hatch_3'&&!this.m.carrierVisit.doors[id]&&!this.requireDeferredCrewRoomsSource('bridge hatch'))return;if(id==='undock'&&!surveyorDispatchScope(this.m).blocked&&!this.requireDeferredMarsRoverSource('Surveyor docking'))return;if(crewEntryDoor(id)&&!this.m.carrierVisit.doors[id]&&!this.requireCrewServicesSource())return;if(id==='Garage_Hatch'&&!this.m.carrierVisit.doors[id]&&!this.requireDeferredHoverSource('garage hatch'))return;if((id==='board-hovercar'||this.m.carrierVisit.mode.startsWith('hover'))&&!this._carrierView.hover){const v=this._carrierView;this.onNotice('Loading original Hovercar model; no vehicle movement until ready.');requestCarrierHovercar(v,{force:true}).then(ok=>{if(!this.disposed&&this._carrierView===v){this.onNotice(ok?'Original hovercar model restored. Interact when ready.':'Original hovercar unavailable; use E to retry.');this.cameraFrame();this.updateHUD();}});this.updateHUD();return;}const result=carrierAction(this.m,id);this.onNotice(result.message);if(result.ok){if((this._deferredMarsRover&&!this._marsRoverReady||this._deferredMarsScanner&&!this._marsScannerReady||this.deferredGroundCockpitReady?.()===false)&&['open-surveyor','enter-surveyor'].includes(id)&&!surveyorDispatchScope(this.m).blocked)this.loadDeferredMarsLocalSources().catch(()=>{});this.release();this.cameraFrame();this.updateHUD();}return;}
  if(isLocalSpace(this.m)&&this.m.spaceTravel.phase==='orbit'){this.startCarrier();return;}super.use();
 }
 spaceCommand(){if(cancelCarrierRest(this.m)){this.onNotice('Rest cancelled.');this.updateHUD();return;}this.initCarrier();if(isCarrierVisit(this.m)){if(this.m.carrierVisit.seated){this.use();return;}if(this.m.carrierVisit.mode.startsWith('hover')&&!this._carrierView?.hover){if(returnHovercarToGarage(this.m)){this._carrierSpeed=this._carrierVertSpeed=0;this.onNotice('Returned to reserved garage because source hovercar was unavailable.');this.release();this.cameraFrame();this.updateHUD();}return;}if(this.m.carrierVisit.mode==='hover-flight'){const r=carrierAction(this.m,'return-hovercar');this._carrierSpeed=this._carrierVertSpeed=0;this.onNotice(r.message);this.updateHUD();return;}if(this.m.carrierVisit.mode.startsWith('hover')){this.onNotice('Wait for the garage transit to complete.');return;}if(carrierTarget(this.m)==='undock'){this.use();return;}this.onNotice('Return to Surveyor’s pilot station and undock before returning to terrain.');return;}super.spaceCommand();}
 look(dx,dy){this.initCarrier();if(isCarrierVisit(this.m)){carrierLook(this.m,dx,dy,this.settings);return;}super.look(dx,dy);}
 setStance(wanted){if(cancelCarrierRest(this.m))this.onNotice('Rest cancelled.');this.initCarrier();if(isCarrierVisit(this.m)){if(!this.m.carrierVisit.seated&&['carrier','ship-cabin'].includes(this.m.carrierVisit.mode)){this.m.player.stance=normalizeStance(wanted);this.updateHUD();}return;}super.setStance(wanted);}
 nextGesture(){if(isCarrierVisit(this.m)&&!this.m.carrierVisit.seated&&['carrier','ship-cabin'].includes(this.m.carrierVisit.mode)&&this.m.player.stance!=='prone'&&this.settings.camera!=='first-person'){const q=['none','raise','side','reach'];this.gesture=q[(q.indexOf(this.gesture)+1)%q.length];this.gestureUntil=performance.now()+2600;return;}super.nextGesture();}
 stepSimulation(input,dt){
  this.initCarrier();this._carrierStairDeltaZ=0;if(!isCarrierVisit(this.m))return super.stepSimulation(input,dt);
  if(!this._carrierView)return null;
  if((this._deferredMarsRover&&!this._marsRoverReady||this._deferredMarsScanner&&!this._marsScannerReady)&&['securing','departing'].includes(this.m.carrierVisit.mode))return null;
  if(this.m.carrierVisit.mode.startsWith('hover')&&!this._carrierView.hover){this.m.carrierVisit.hover.boost=false;requestCarrierHovercar(this._carrierView);return null;}
  const a=carrierPosition(this.m.carrierVisit),mode=this.m.carrierVisit.mode;const event=stepCarrierVisit(this.m,input,dt);
  if(isCarrierVisit(this.m)&&this.m.carrierVisit.mode===mode){const b=carrierPosition(this.m.carrierVisit);if(mode==='carrier')this._carrierStairDeltaZ=b[2]-a[2];this._carrierDistance=(this._carrierDistance||0)+Math.hypot(a[0]-b[0],a[2]-b[2]);this._carrierSpeed=dt>0?Math.hypot(a[0]-b[0],a[2]-b[2])/dt:0;this._carrierVertSpeed=dt>0?(b[1]-a[1])/dt:0;}
  else{this._carrierDistance=0;this._carrierSpeed=0;this._carrierVertSpeed=0;}
  if(event&&notices[event]){this.onNotice(event==='astra-undocked'&&this.m.astraNavigation?'Surveyor clear of Astra · independent Mars local chapter; native station observer held. R returns to the preserved terrain anchor.':notices[event]);if(!event.startsWith('rest-'))this.release();if(event==='astra-undocked')this.releaseCarrier();}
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
 updateHUD(){this.initCarrier();super.updateHUD();this.updateCarrierRestVeil();if(!isLocalSpace(this.m))return;
  const button=$('local-space-button'),inter=$('world-interact'),txt=$('interaction-text'),tag=$('flight-telemetry')?.querySelector?.('.rover-tag');if(tag)tag.textContent='SURVEYOR';
  if(!isCarrierVisit(this.m)){
   if(this.m.spaceTravel.phase==='orbit'){inter.hidden=false;txt.textContent=this._carrierLoad?'Loading Astra…':'E  ·  Dock Astra carrier';$('world-controls').textContent='E / interact dock Astra · R return to terrain · mouse/drag look · Esc pause';$('objective-distance').textContent='Optional carrier rendezvous · original local return anchor retained';}
   return;
  }
  const status=carrierStatus(this.m),s=this.m.carrierVisit,target=status.target,seated=!!s.seated,walking=['carrier','ship-cabin'].includes(s.mode),hover=s.mode.startsWith('hover'),hoverTransit=hover&&s.mode!=='hover-flight',vertical=this._carrierVertSpeed||0,dist=hover?Math.hypot(s.hover.x+30.2,s.hover.y,s.hover.z-9.2):0;
  if(tag)tag.textContent=hover?'HOVERCAR':s.mode==='ship-cabin'?'SURVEYOR':'ASTRA';const guide=carrierWalkGuidance(this.m,target),visibleRoom=guide?.room||status.room;
  $('objective').textContent=visibleRoom+' · '+(walking?'Explore Astra':hover?'Civilian transit':'Docking');$('objective-distance').textContent=this._carrierError?'Asset unavailable; interact to restore orbit.':!this._carrierView?'Loading actual carrier assets…':seated?'E leaves pilot seat / opens passage · then walk to airlock':walking?(s.mode==='ship-cabin'?'Walk toward AIRLOCK / EXIT · open bulkheads with E':guide?.detail||'Explore connected rooms; E opens nearby doors'):hover?(dist.toFixed(1)+' m from garage bay · '+(vertical>=0?'+':'')+vertical.toFixed(1)+' m/s vertical · illustrative local scene scale'):'Assisted visual transition only';
  $('weather-reading').textContent=walking?'Carrier staging interior · fictional environment':'Exterior vacuum approximation';$('coordinates').textContent=walking?(s.mode==='ship-cabin'?'SURVEYOR / ':'ASTRA / ')+visibleRoom:hover?'HOVERCAR / LOCAL ORBIT · '+s.hover.x.toFixed(1)+', '+s.hover.y.toFixed(1)+', '+s.hover.z.toFixed(1)+' m':'ASTRA / '+s.mode.toUpperCase();
  $('flight-alt').textContent=hover?s.hover.y.toFixed(1)+' m':'ASTRA';$('flight-alt').setAttribute?.('title',hover?'Game position above garage deck datum, not planetary altitude':'Docked on carrier');
  $('flight-mode').textContent=walking?'Docked':hover?(s.mode==='hover-launch'?'Leaving garage':s.mode==='hover-return'?'Returning to garage':(s.hover.boost?'BOOST · ':'Exterior chase · ')+(vertical>=0?'+':'')+vertical.toFixed(1)+' m/s vertical'):s.mode;
  $('flight-speed').textContent=hover?Math.round((this._carrierSpeed||0)*3.6)+' km/h':'—';$('flight-speed').setAttribute?.('title',hover?'Measured horizontal position change / gameplay second; illustrative nearby scene speed':'No active local craft speed');
  if(hover)$('flight-energy').textContent=Math.round(s.hover.charge)+'%';$('local-space-phase').textContent=status.rest?.phase==='active'?'RESTING AT BERTH 01':hover?'CIVILIAN HOVERCAR':'ASTRA CARRIER';$('local-space-progress').value=status.rest?.phase==='active'?status.rest.progress:status.progress;
  button.hidden=false;button.disabled=hoverTransit;button.textContent=seated?'Leave pilot seat · E / R':s.mode==='hover-flight'?'Return hovercar · R':s.mode==='hover-launch'?'Leaving garage…':s.mode==='hover-return'?'Returning to garage…':'Return via Surveyor · R';button.setAttribute('aria-label',button.textContent);
  inter.hidden=!(target||this._carrierError);inter.disabled=!this._carrierError&&(target==='wait-hatch'||hoverTransit);txt.textContent=this._carrierError?'E  ·  Restore local orbit':target?'E  ·  '+(guide?.actionLabel||carrierTargetLabel(this.m,target)):'';
  $('world-controls').textContent=seated?'E leave pilot seat / open passage · WASD also stands · mouse look · Esc pause':walking?'WASD walk · Mouse look · E doors / board · M map · Esc pause':s.mode==='hover-flight'?'W/S move · A/D turn · Hold B boost · Space/Shift up/down · E/R return · Esc pause':hover?'Assisted garage transit · exterior camera · Esc pause':'Fictional docking sequence · Esc pause';
  $('posture-control').hidden=!walking||seated;$('posture-label').textContent=this.m.player.stance.toUpperCase();$('gesture-control').hidden=!walking||this.settings.camera==='first-person';
  const sprint=this.root.querySelector?.('[data-hold="ShiftLeft"]'),brake=this.root.querySelector?.('[data-hold="Space"]');if(sprint){sprint.hidden=s.mode!=='hover-flight';if(hover){sprint.setAttribute('aria-label','Hold to descend hovercar');sprint.classList?.toggle('descend',true);sprint.querySelector?.('use')?.setAttribute('href','#ic-chevron');}}if(brake){brake.hidden=s.mode!=='hover-flight';if(hover){brake.setAttribute('aria-label','Hold to ascend hovercar');brake.querySelector?.('use')?.setAttribute('href','#ic-chevron');}}
  if(walking){for(const [key,label]of [['KeyW','Walk forward'],['KeyS','Walk backward'],['KeyA','Walk left'],['KeyD','Walk right']])this.root.querySelector?.('[data-hold="'+key+'"]')?.setAttribute('aria-label',label);this.root.querySelector?.('#joystick')?.setAttribute('aria-label','Movement joystick');}if(hover){for(const [key,label]of [['KeyW','Move hovercar forward'],['KeyS','Move hovercar backward'],['KeyA','Turn hovercar left'],['KeyD','Turn hovercar right']])this.root.querySelector?.('[data-hold="'+key+'"]')?.setAttribute('aria-label',label);this.root.querySelector?.('#joystick')?.setAttribute('aria-label','Hovercar movement and turn joystick');}
  if(this._carrierView&&!this._carrierView.hover&&(target==='board-hovercar'||hover)){const v=this._carrierView,loading=!!v.hoverPending;inter.hidden=false;inter.disabled=false;txt.textContent=loading?'Loading original hovercar…':'E · Retry original hovercar';$('objective-distance').textContent=loading?'Loading native source · garage slot retained':'Original hovercar unavailable · retry E; no substitute model';if(hover){button.hidden=false;button.disabled=false;button.textContent='Return to garage · R';$('world-controls').textContent='Source model unavailable · E retry · R return to reserved garage';}}
  $('radar-caption').textContent=hover?'HOVERCAR / LOCAL':s.mode==='ship-cabin'?'SURVEYOR PLAN':'CARRIER PLAN';$('world-map').setAttribute('aria-label',hover?'Expand hovercar exterior chart':s.mode==='ship-cabin'?'Expand Surveyor cabin floor plan':'Expand Astra carrier floor plan');
  if(hover){$('equipped-label').textContent='HOVERCAR';$('equipped-number').textContent='04';$('equipped-card').setAttribute('aria-label','Civilian hovercar exterior controls');$('world-host').setAttribute('aria-label',hoverTransit?'Fictional civilian hovercar garage transit':'Civilian hovercar exterior chase, W/S forward/back, A/D turn, Space ascend, Shift descend, R return');}
  if(!hover&&walking){$('equipped-label').textContent='STOWED';$('equipped-number').textContent='—';$('equipped-card').setAttribute('aria-label','Walking inside carrier; equipment stowed');}
  if(s.mode==='carrier'){// Describe the real on-foot sector, never the inherited generic orbit return.
   $('world-host').setAttribute('aria-label','Walkable Astra · '+visibleRoom+'; WASD or joystick moves, drag to look, E for nearby interactions, M opens carrier plan.');
   if(!inter.hidden&&txt.textContent)inter.setAttribute('aria-label',txt.textContent.replace(/^E\s*·\s*/,''));
  }else if(s.mode==='ship-cabin'){// Docked crew are inside Surveyor, not in the inherited orbit-return view.
   $('world-host').setAttribute('aria-label',seated?'Docked Surveyor · Pilot seat; E or movement leaves the seat, drag to look, Escape pauses.':'Walkable docked Surveyor · '+visibleRoom+'; WASD or joystick moves, drag to look, E for nearby doors and hatch, M opens Surveyor cabin plan.');
   if(!inter.hidden&&txt.textContent)inter.setAttribute('aria-label',txt.textContent.replace(/^E\s*·\s*/,''));
  }
  this.stage.host.dataset.carrierVerticalSpeed=String(hover?vertical.toFixed(2):'');this.stage.host.dataset.carrierDistance=String(hover?dist.toFixed(2):'');
  this.stage.host.dataset.carrierMode=s.mode;this.stage.host.dataset.carrierDoor=target||'';this.map($('mini-map'),false);
 }
 updateWaypoint(){if(isCarrierVisit(this.m)){const cabin=this.m.carrierVisit.mode==='ship-cabin',hover=this.m.carrierVisit.mode.startsWith('hover');const tab=$('surface-map')?.querySelector?.('[data-astro-tabs] button');if(tab)tab.textContent=cabin?'Surveyor plan':hover?'Hovercar chart':'Carrier plan';$('map-title').textContent=cabin?'Surveyor cabin':hover?'Hovercar exterior':'Astra carrier';$('map-subtitle').textContent=cabin?'LOCAL SURVEYOR CABIN PLAN / METRES':hover?'ASTRA-LOCAL X/Z PROJECTION / METRES':'LOCAL CARRIER PLAN / METRES';for(const id of ['planet-survey','waypoint-form','clear-waypoint','map-legend','map-scale'])$(id).hidden=true;$('waypoint-label').textContent=cabin?'White dot: your cabin position. Green bulkheads open; amber bulkheads closed. The plan shows Surveyor’s pilot deck, mission control, service passage and crew quarters. The Astra garage and orbital anchors are separate.':hover?hovercarPlanLegend(this.m.carrierVisit):'White arrow: you and facing direction. Garage route: Bridge → Transit → Crew → Dock → Garage hatch. Green doors open; amber doors closed or moving.';return;}super.updateWaypoint();}
 map(c,large){if(isCarrierVisit(this.m)){drawCarrierMap(c,this.m,large,!!this._carrierView?.hover);return;}super.map(c,large);}
 updateCarrierRestVeil(){const r=carrierRestStatus(this.m),host=$('world-host');if(r?.phase!=='active'||!host){this._carrierRestVeil?.remove();this._carrierRestVeil=null;return;}if(!this._carrierRestVeil){const veil=document.createElement('div');veil.setAttribute('aria-label','Rest progress');veil.style.cssText='position:absolute;inset:0;z-index:5;display:grid;place-content:center;text-align:center;pointer-events:none;background:rgba(3,6,9,.94);color:#eee;letter-spacing:.07em;font:600 17px system-ui;';host.append(veil);this._carrierRestVeil=veil;}this._carrierRestVeil.textContent='BERTH 01 · RESTING  '+Math.round(r.progress*100)+'%  ·  E OR MOVE TO WAKE';}
 toggle(id){if(id==='map'&&this.overlay!=='map')this.requestDeferredHoverMap();if(cancelCarrierRest(this.m)){this.onNotice('Rest cancelled.');this.updateCarrierRestVeil();}return super.toggle(id);}
 destroy(){cancelCarrierRest(this.m);this._carrierRestVeil?.remove();this._carrierRestVeil=null;if(this._carrierView)this.releaseCarrier();super.destroy();}
}
