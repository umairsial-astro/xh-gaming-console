import {planetDayReference,planetLightPhase} from './planet-day-reference-v148.mjs';
// Expedition feature layer. Root may change this ONE import to its newer
// carrier-compatible SurfaceWorld (v114/v115), preserving this feature.
import {SurfaceWorld as Base} from './surface-world-pickup-rover-v126.mjs';
import {giantObservationProfile,isFixedObservation} from './giant-observation-profile-v140.mjs';
import {carrierTarget} from './carrier-state-v124-dock.mjs';
import {isPlanetExpedition,expeditionAtBridge,beginPlanetExpedition,restorePlanetExpedition,requestExpeditionReturn,lookPlanetExpedition,stepPlanetExpedition,expeditionTelemetry,environmentProfile,toggleRegionalSurvey,toggleSiteDetail,SURVEY_REGIONS} from './planet-expedition-state-v125.mjs';
import {makePlanetExpeditionView,framePlanetExpeditionView,releasePlanetExpeditionView} from './planet-expedition-art-v125.mjs';
const $=id=>document.getElementById(id);
const show=(id,v)=>{const e=$(id);if(e)e.hidden=!v;};
const write=(id,v)=>{const e=$(id);if(e&&e.textContent!==v)e.textContent=v;};
export class SurfaceWorld extends Base{
 initExpedition(){
  if(this._expeditionInitialized)return;this.initCarrier();this._expeditionInitialized=true;this._expeditionView=null;this._expeditionLoad=null;this._expeditionDetailLoad=null;this._expeditionDialog=null;
  restorePlanetExpedition(this.m);
 }
 bind(){
  super.bind();this.initExpedition();
  const bind=(id,fn)=>{const e=$(id);if(e)this.listen(e,'click',fn);};
  bind('expedition-open',()=>this.openExpeditionDialog());
  bind('expedition-close',()=>this.closeExpeditionDialog());
  bind('expedition-start',()=>this.startPlanetExpedition($('expedition-destination')?.value));
  bind('expedition-retry',()=>this.retryExpedition());bind('expedition-survey',()=>{if(this.overlay)return;const result=toggleRegionalSurvey(this.m);this.onNotice(result.message);this.updateHUD();});bind('expedition-site',()=>{if(this.overlay)return;const result=toggleSiteDetail(this.m);this.onNotice(result.message);if(result.ok&&this.m.planetExpedition.detail?.target)this.prepareSiteDetail();this.updateHUD();});
  const dialog=$('expedition-dialog');if(dialog)this.listen(dialog,'keydown',e=>{if(e.key!=='Tab')return;const all=[...dialog.querySelectorAll('button:not([disabled]),select,a[href],summary')].filter(x=>!x.hidden&&!x.closest?.('[hidden]'));if(!all.length)return;const first=all[0],last=all.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}});
  const select=$('expedition-destination');if(select)this.listen(select,'change',()=>{const start=$('expedition-start');if(start)start.disabled=!environmentProfile(select.value);write('expedition-selection-note',select.value==='mars'?'Mars · staged globe, regional relief and measured site observation. Existing Mars surface gameplay remains separate.':select.value==='moon'?'Moon · staged globe, regional relief and measured Apollo site observation. Optional 512 m Apollo 11 local sortie with manual flight and EVA. No whole-Moon surface gameplay.':giantObservationProfile(select.value)?giantObservationProfile(select.value).siteNote:'No destination selected. Choose a built observation route above.');});
 }
 openExpeditionDialog(){
  this.initExpedition();if(this.overlay)return;
  const active=isPlanetExpedition(this.m),profile=active&&expeditionTelemetry(this.m).profile;
  if(active?!profile:!expeditionAtBridge(this.m))return;
  this._expeditionDialog=active?'reference':'choose';this.overlay='expedition';this.release();this.audio.update(0,{paused:true});
  if(document.pointerLockElement===$('world-host'))document.exitPointerLock?.();
  show('expedition-dialog',true);show('expedition-choose',!active);show('expedition-reference',active);const dayRef=active?planetDayReference(profile.id):null;show('expedition-reference-day',!!dayRef);show('expedition-day-source',!!dayRef);if(dayRef){write('expedition-reference-day','Mean solar day '+dayRef.solarText+' · sidereal rotation '+dayRef.rotationText+' ('+dayRef.direction+') · axial tilt '+dayRef.tiltDeg+'°. '+dayRef.note+(dayRef.mode==='mapped'?' Light cycle follows the existing 30× staged simulation clock; not a local real-time ephemeris.':''));const daySource=$('expedition-day-source');if(daySource)daySource.href=dayRef.source;}
  write('expedition-dialog-title',active?profile.name+(profile.observationOnly?' • scientific observation reference':' • scientific surface reference'):'Astra • Mars origin / choose an observation route');
  if(active&&profile.observationOnly){
   write('expedition-reference-body',profile.name+' | '+Math.round(profile.radiusM/1000).toLocaleString('en-US')+' km mean radius | '+profile.gravityMps2.toFixed(2)+' m/s² reference equatorial gravity; '+(profile.giant?'not solid ground':'no local landing simulation'));
   write('expedition-reference-atmosphere',profile.atmosphere);
   write('expedition-reference-temperature',profile.rangeContext);
   write('expedition-reference-terrain',profile.terrainSource);
   write('expedition-reference-note',profile.environmentNote);
   write('expedition-reference-region',profile.siteNote);
   write('expedition-reference-credit',profile.terrainCredit+' · '+profile.license+' · resized WebP; '+profile.observed+'.');
   const source=$('expedition-reference-source');if(source)source.href=profile.referenceSource;
   const geology=$('expedition-terrain-source');if(geology){geology.href=profile.imageSource;geology.textContent='Observation image & credits ↗';}
   const site=$('expedition-region-source');if(site){site.href=profile.gravitySource;site.textContent='JPL physical parameters ↗';}
   const extra=$('expedition-weather-source');if(extra)extra.hidden=true;
   $('expedition-close')?.focus();
  }else if(active){
   const geologyLabel=$('expedition-terrain-source');if(geologyLabel)geologyLabel.textContent='Dataset & credits ↗';const siteLabel=$('expedition-region-source');if(siteLabel)siteLabel.textContent='Regional coordinates ↗';
   write('expedition-reference-body',profile.name+' | '+Math.round(profile.radiusM/1000).toLocaleString('en-US')+' km radius | '+profile.gravityMps2.toFixed(2)+' m/s² mean surface gravity');
   write('expedition-reference-atmosphere',profile.id==='mars'?'~636 Pa at mean radius (seasonal reference 400–870 Pa), 95.1% CO₂. Mean air temperature ~214 K.': 'Extremely tenuous exosphere, approximated as vacuum. No significant atmospheric wind or air temperature.');
   write('expedition-reference-temperature',profile.id==='mars'?'Viking 1 diurnal air range 184–242 K; seasonal wind examples 2–7 / 5–10 m/s; storm 17–30 m/s.':'Surface temperature examples in sunlight/darkness ~400 / 100 K. Not air temperatures.');
   write('expedition-reference-terrain',profile.terrainSource+' Nominal equatorial spacing '+(profile.terrainScaleM/1000).toFixed(1)+' km.');
   write('expedition-reference-note',profile.environmentNote+(profile.id==='moon'?' Globe display is illustrative; optional separate local source-covered sortie available.':' Globe display is illustrative; this observation is not a landing.'));
   write('expedition-reference-credit',profile.terrainCredit);
   const source=$('expedition-reference-source');if(source)source.href=profile.referenceSource;
   const geology=$('expedition-terrain-source');if(geology)geology.href=profile.id==='mars'?'https://pds-geosciences.wustl.edu/missions/mgs/megdr.html':'https://science.nasa.gov/svs/cgi-moon-kit/';const detail=isPlanetExpedition(this.m)&&this.m.planetExpedition.detail?.progress>=.5?this._expeditionView?.detail.tile?.meta:null;
   if(detail){write('expedition-reference-terrain',detail.name+' · '+detail.extentM+' m square, '+detail.sampleM+' m source-derived samples. Real source grayscale optical imagery and relative elevation; no fine-scale object or current condition claim.');write('expedition-reference-credit',detail.credit);if(geology)geology.href=detail.sourcePages?.[0]||profile.referenceSource;}

   const site=SURVEY_REGIONS[profile.id],siteSource=$('expedition-region-source');if(siteSource)siteSource.href=detail?.sourcePages?.[1]||site.source;write('expedition-reference-region',site.name+' • '+site.lat.toFixed(3)+'°, '+site.lon.toFixed(3)+'°E. '+(detail?detail.limitations:site.coordinateNote+' Relative metre scale preserved, regional contour interval 500m Mars / 250m Moon; no landing.'));
   const extra=$('expedition-weather-source');if(extra){extra.hidden=profile.id==='mars';if(profile.weatherSource)extra.href=profile.weatherSource;}
   $('expedition-close')?.focus();
  }else{
   const sel=$('expedition-destination');if(sel){sel.value='';sel.focus();}write('expedition-selection-note','No destination selected. Choose a built observation route above.');const btn=$('expedition-start');if(btn)btn.disabled=true;
  }
 }
 closeExpeditionDialog(){
  if(this.overlay!=='expedition')return;this._expeditionDialog=null;this.overlay=null;show('expedition-dialog',false);this.release();this.acc=0;$('world-host')?.focus({preventScroll:true});
 }
 startPlanetExpedition(id){
  this.initExpedition();if(this.overlay!=='expedition'||this._expeditionDialog!=='choose')return false;
  const result=beginPlanetExpedition(this.m,id);this.onNotice(result.message);if(!result.ok)return false;
  this.closeExpeditionDialog();this.release();this.cameraFrame();this.updateHUD();return true;
 }
 createExpeditionView(){return makePlanetExpeditionView({quality:this.settings.quality,software:this.software});}
 prepareExpedition(){
  if(!isPlanetExpedition(this.m)||!this._expeditionView)return;
  if(this._expeditionLoad)return this._expeditionLoad;
  const view=this._expeditionView;this._expeditionLoad=view.prepare(this.m.planetExpedition.bodyId).then(()=>{if(!this.disposed&&this._expeditionView===view)this.updateHUD();}).finally(()=>{if(this._expeditionView===view)this._expeditionLoad=null;});
  return this._expeditionLoad;
 }
 prepareSiteDetail(){
  if(!isPlanetExpedition(this.m)||!this._expeditionView||this._expeditionDetailLoad)return this._expeditionDetailLoad;
  const view=this._expeditionView;this._expeditionDetailLoad=view.detail.prepare(this.m.planetExpedition.bodyId).then(()=>{if(!this.disposed&&this._expeditionView===view)this.updateHUD();}).finally(()=>{if(this._expeditionView===view)this._expeditionDetailLoad=null;});return this._expeditionDetailLoad;
 }
 retryExpedition(){if(!isPlanetExpedition(this.m))return;if(this._expeditionView?.error){this.onNotice('Retrying selected planetary assets…');this.prepareExpedition();}else if(this._expeditionView?.detail.error){this.onNotice('Retrying measured site crop…');this.prepareSiteDetail();}this.updateHUD();}

 releaseExpedition(){
  if(!this._expeditionView)return;
  (this._carrierView?.scene||this.scene).add(this.camera);
  releasePlanetExpeditionView(this._expeditionView,this.camera);this._expeditionView=null;this._expeditionLoad=null;this._expeditionDetailLoad=null;this.stage.host.dataset.expedition='';const fade=$('expedition-transition');if(fade)fade.style.opacity='0';
 }
 spaceCommand(){
  this.initExpedition();if(!isPlanetExpedition(this.m))return super.spaceCommand();
  if(this.overlay)return;const result=requestExpeditionReturn(this.m);this.onNotice(result.message);if(result.ok){this.release();this.cameraFrame();this.updateHUD();}
 }
 use(){
  this.initExpedition();if(isPlanetExpedition(this.m))return this.spaceCommand();
  if(!this.overlay&&expeditionAtBridge(this.m)&&!carrierTarget(this.m)&&this._carrierView){this.openExpeditionDialog();return;}
  return super.use();
 }
 look(dx,dy){
  if(isPlanetExpedition(this.m)){lookPlanetExpedition(this.m,-dx*.0024*this.settings.sensitivity,-dy*.0024*this.settings.sensitivity*(this.settings.invertY?-1:1));return;}
  return super.look(dx,dy);
 }
 setStance(wanted){if(!isPlanetExpedition(this.m))return super.setStance(wanted);}
 nextGesture(){if(!isPlanetExpedition(this.m))return super.nextGesture();}
 travelCommand(){if(!isPlanetExpedition(this.m))return super.travelCommand();}
 stepSimulation(input,dt){
  this.initExpedition();
  if(!isPlanetExpedition(this.m))return super.stepSimulation(input,dt);
  if(!this._expeditionView||this.overlay)return null;
  if(input.right||input.forward)lookPlanetExpedition(this.m,input.right*dt,-input.forward*dt*.7);
  const result=stepPlanetExpedition(this.m,dt,{destinationReady:this._expeditionView.ready,detailReady:this._expeditionView.detail.ready});
  if(result.event==='destination-reached'){this.onNotice('Destination globe ready · verified reference terrain, fictional route.');this.release();}
  if(result.event==='carrier-returned'){this.release();this.releaseExpedition();this.onNotice('Returned to Astra’s unchanged bridge location.');this.updateWaypoint();return 'surface-returned';}
  return null;
 }
 activeScene(){if(isPlanetExpedition(this.m)&&this._expeditionView)return this._expeditionView.activeScene||this._expeditionView.scene;return super.activeScene();}
 cameraFrame(t=0,input=this.input()){
  this.initExpedition();
  if(isPlanetExpedition(this.m)){
   if(!this._expeditionView){this._expeditionView=this.createExpeditionView();this.prepareExpedition();}
   if(this.m.planetExpedition.detail?.target&&!this._expeditionView.detail.ready&&!this._expeditionView.detail.error)this.prepareSiteDetail();this.hand.visible=false;this.dash.visible=false;this.flightDash.visible=false;
   const r=this.stage.host.getBoundingClientRect();this.camera.aspect=Math.max(.25,r.width/Math.max(1,r.height));framePlanetExpeditionView(this._expeditionView,this.m,this.camera);const fade=$('expedition-transition');if(fade)fade.style.opacity=String(this._expeditionView.fade||0);
   this.stage.host.dataset.expedition=this.m.planetExpedition.phase;this.stage.host.dataset.expeditionBody=this.m.planetExpedition.bodyId;this.stage.host.dataset.interior='planet-expedition';return;
  }
  if(this._expeditionView)this.releaseExpedition();
  return super.cameraFrame(t,input);
 }
 updateHUD(){
  this.initExpedition();super.updateHUD();
  const tel=expeditionTelemetry(this.m),atBridge=!!this._carrierView&&expeditionAtBridge(this.m),observing=tel?.phase==='observing',giant=giantObservationProfile(tel?.destinationId),open=$('expedition-open');
  if(open){open.hidden=tel?!observing:!atBridge;open.textContent=observing?(giant?'Observation reference':'Surface reference'):'Destinations';open.setAttribute('aria-label',observing?(giant?'Open scientific observation reference':'Open scientific surface reference'):'Choose a fictional carrier expedition');}
  show('expedition-retry',!!(tel&&((this._expeditionView?.error&&tel.phase!=='returning')||(tel.detail?.target&&this._expeditionView?.detail.error))));const detailButton=$('expedition-site');if(detailButton){detailButton.hidden=!observing||!!giant||(!tel.survey?.target&&!(tel.detail?.progress>0))||(tel.survey.progress<.999&&!(tel.detail?.progress>0));detailButton.textContent=tel?.detail?.target?'Regional view':'Measured site detail';detailButton.setAttribute('aria-label',detailButton.textContent);}const surveyButton=$('expedition-survey');if(surveyButton){surveyButton.hidden=!observing||!!giant||!!tel.detail?.target||tel.detail?.progress>0;surveyButton.textContent=tel?.survey?.target?'Globe view':'Regional survey';surveyButton.setAttribute('aria-label',surveyButton.textContent);}
  if(!tel){
   write('flight-tag','SURVEYOR');
   if(atBridge&&!carrierTarget(this.m)){show('world-interact',true);write('interaction-text','E  ·  Expedition destinations');}
   return;
  }
  write('coordinates','ASTRA / MARS ORIGIN · '+tel.destination.toUpperCase());write('sol-clock',Math.floor(tel.elapsedGameSeconds)+' s EXPEDITION');write('weather-reading',observing?(giant?'REFERENCE · '+giant.observed+' · no live weather':tel.destinationId==='mars'?'REFERENCE · Mars thin CO₂ atmosphere':'REFERENCE · Moon vacuum approximation'):'Fictional visual carrier transit');
  write('objective',tel.title);write('objective-distance',this._expeditionView?.error?'Destination asset unavailable · Retry or Return.':tel.phase==='outbound'&&!this._expeditionView?.ready?'Loading selected verified assets…':observing?(giant?(giant.visualKind==='mapped-atmosphere'?'Source-derived 3D cloud deck · atmospheric observation':giant.visualKind==='radar-disk'?'Magellan radar-based plate · not optical · no landing':giant.visualKind==='mapped-surface'?'Source-derived 3D world · surface survey from flight computer':'Source-derived 3D world · reference imagery'):'Globe only · no landing'):tel.routeLabel);
  if(observing&&!giant&&tel.detail?.target&&!this._expeditionView?.detail.ready){write('objective-distance',this._expeditionView?.detail.error?'Site data unavailable · Retry or return to regional view.':'Loading only measured local crop…');}else if(observing&&!giant&&tel.detail?.progress>=.5){const tile=this._expeditionView?.detail.tile?.meta;write('objective',tile?.name||'Measured local source');write('objective-distance',tile?tile.extentM+' m crop · '+tile.sampleM+' m samples · no landing':'Measured site preview · no landing');write('weather-reading',tel.destinationId==='moon'?'Moon vacuum reference · no air or wind':'Mars atmosphere reference · source grayscale optical');}else if(observing&&!giant&&tel.survey?.progress>.001){const site=SURVEY_REGIONS[tel.destinationId];write('objective',site.name);write('objective-distance','Coarse DEM elevation + contours · no landing');write('weather-reading',tel.destinationId==='mars'?'Mars · artistic dusty sky / source DEM':'Moon · vacuum / source DEM');}
  write('flight-tag','ASTRA');write('flight-alt',tel.destination.toUpperCase());const light=observing&&planetLightPhase(tel.destinationId,tel.elapsedGameSeconds);write('flight-mode',observing?(light?'SOLAR LIGHT PREVIEW':'REFERENCE VIEW'):'30× staged clock');if(light)write('weather-reading','SOLAR LIGHT PREVIEW · '+Math.floor(light.phase*100)+'% reference cycle · 30× staged clock · not live');write('flight-speed','—');write('flight-energy','Reserved');write('local-space-phase',tel.title);const p=$('local-space-progress');if(p){p.hidden=false;p.value=tel.progress;}
  const btn=$('local-space-button');if(btn){btn.hidden=false;btn.disabled=tel.phase==='returning';btn.textContent=tel.returnLabel+' · R';btn.setAttribute('aria-label',tel.returnLabel);}
  show('world-interact',false);write('interaction-text','');show('posture-control',false);show('gesture-control',false);show('travel-mode-button',false);
  for(const q of ['[data-hold="ShiftLeft"]','[data-hold="Space"]']){const e=this.root.querySelector?.(q);if(e)e.hidden=true;}
  write('radar-caption','ASTRA ANCHOR');$('world-map')?.setAttribute('aria-label','Expand preserved carrier anchor chart and reference atlas');
  write('world-controls',isFixedObservation(giant)?'Mouse / drag: pan horizontally, zoom vertically · R / E return · M atlas · Esc pause':'Mouse / drag or direction pad · R / E return · M reference atlas · Esc pause');
  $('world-host')?.setAttribute('aria-label',isFixedObservation(giant)?'Fixed source observation image; drag to pan or zoom, R or E return to Astra':'Illustrative destination globe view; drag to look; R or E return to Astra');
  this.stage.host.dataset.expedition=tel.phase;this.stage.host.dataset.expeditionBody=tel.destinationId;
 }
 updateWaypoint(){
  super.updateWaypoint();if(!isPlanetExpedition(this.m))return;
  const a=this.m.planetExpedition.anchor;write('map-title','Preserved Astra bridge / Mars anchor');write('map-subtitle','CARRIER PLAN / METRES / REFERENCE ATLAS');write('waypoint-label','Carrier location retained: '+a.x.toFixed(1)+' m / '+a.z.toFixed(1)+' m. Mars surface anchor and manual-flight coordinates retained. Celestial atlas selection is reference only.');
 }
 toggle(wanted){if(this.overlay==='expedition'){this.closeExpeditionDialog();return;}return super.toggle(wanted);}
 escape(){if(this.overlay==='expedition'){this.closeExpeditionDialog();return true;}return super.escape();}
 destroy(){if(this.overlay==='expedition')this.closeExpeditionDialog();if(this._expeditionView)this.releaseExpedition();super.destroy();}
}
