import {SurfaceWorld as Base} from './surface-world-ground-continuity-v137.mjs';
import {installGeologyReferencePanel,drawGeologyChart} from './mars-geology-landmarks-v150.mjs';
import {drawMarsContextMap,releaseMarsReliefMap} from './mars-context-map-v138.mjs';
import {mapGeoForMission,coordinateLabel,sourceCoverageForGeo,savedWaypoint,waypointObservables,fmtDistance,surveyReferenceWaypointStatus,setSurveyReferenceWaypoint,clearSurveyReferenceWaypoint,surveyReferenceHeadingCue} from './mars-map-observables-v138.mjs';
import {elevationTierAtGeo,opticalAtCurrentTile,globalMapPixelM,ctxCoverageStatus} from './mars-coverage-v143.mjs';
import {activeGroundFrame,groundFrameRevision} from './mars-ground-frame-v134.mjs';
import {HERITAGE_SITES,projectHeritage} from './mars-heritage-state-v136.mjs';
import {radialFromGeo} from './mars-geodesic-flight-v133.mjs';
import {releaseHeritage} from './mars-heritage-art-v136.mjs';
import {ENV} from './surface-physics-core-mars-v118.mjs';
import {mapSpec,setWaypoint,currentWaypoint} from './radar-mars-v119.mjs';
import {isLocalSpace} from './local-space-state-v105.mjs';
const $=id=>document.getElementById(id),globalAllowed=m=>!m.surface?.interior&&!m.carrierVisit&&!m.planetExpedition,chartAllowed=m=>globalAllowed(m)&&!isLocalSpace(m);
function hide(id,value){const el=$(id);if(el)el.hidden=value;}
function text(id,value){const el=$(id);if(el)el.textContent=value;}
export function smallestScopeForPoint(m,p){for(const mode of ['local','region','continent','broad']){const s=mapSpec(m,true,mode),margin=s.half*.035;if(Math.abs(p.x-s.cx)<=s.half-margin&&Math.abs(p.z-s.cz)<=s.half-margin)return mode;}return 'broad';}
export class SurfaceWorld extends Base{
 cameraFrame(t=0,input=this.input()){
  const rev=groundFrameRevision();if(this._heritageFrameRevision!==undefined&&this._heritageFrameRevision!==rev)releaseHeritage(this);this._heritageFrameRevision=rev;super.cameraFrame(t,input);
 }
 markHeritage(site){if(!chartAllowed(this.m))return false;const p=projectHeritage(site);if(!Number.isFinite(p.x+p.z))return false;const local=Math.max(Math.abs(p.x),Math.abs(p.z))<=ENV.extentM-2;if(local){setWaypoint(this.m,p.x,p.z);this.mapMode=smallestScopeForPoint(this.m,p);}else{const mark={id:'local-waypoint',worldId:this.m.worldId||this.m.surface?.id||ENV.id,x:p.x,z:p.z,canonical:radialFromGeo(site.lat,site.lon).toArray()};this.m.markers=(this.m.markers||[]).filter(q=>q?.id!==mark.id||q.worldId!==mark.worldId);this.m.markers.push(mark);this.mapMode='global';}this.updateWaypoint();this.atlasBridge?.refreshContext?.();this.map($('large-map'),true);this.onNotice(site.name+' historical waypoint set. Travel remains manual.');return true;}
 surveyReferenceState(id){return !this.disposed&&this.overlay==='map'&&!this.atlasBridge?.active&&globalAllowed(this.m)&&(this.mapMode==='global'||chartAllowed(this.m))?surveyReferenceWaypointStatus(this.m,id):null;}
 changeSurveyReferenceWaypoint(id,clear=false){const state=this.surveyReferenceState(id);if(!state)return false;const ok=clear?clearSurveyReferenceWaypoint(this.m,id):setSurveyReferenceWaypoint(this.m,id);if(!ok)return false;this.updateWaypoint();this.atlasBridge?.refreshContext?.();this.map($('large-map'),true);this.updateWaypointHud();this.onNotice(clear?'Survey reference waypoint cleared.':state.site.name+' game reference waypoint saved. Travel remains manual.');return true;}
 map(c,large){const geology=large&&!this.atlasBridge?.active?this._geologyPanel?.state:null;if(large&&this.mapMode==='global'&&globalAllowed(this.m)&&!this.atlasBridge?.active){drawMarsContextMap(c,this.m,{geology,layer:this._marsGlobalRefLayer||'optical',onReady:()=>{if(!this.disposed&&this.overlay==='map'&&this.mapMode==='global'&&!this.atlasBridge?.active)this.map(c,true);}});return;}super.map(c,large);if(geology?.enabled&&chartAllowed(this.m))drawGeologyChart(c,this.m,this.mapMode,geology.selectedId);}
 updateWaypoint(){
  super.updateWaypoint();if(this.atlasBridge?.active)return;const m=this.m,global=this.mapMode==='global'&&globalAllowed(m),local=chartAllowed(m);
  // When a global view is no longer valid (inside a cabin/carrier), reset only
  // the display scope; saved map pins and mission state stay unchanged.
  if(this.mapMode==='global'&&!global){this.mapMode='local';this.atlasBridge?.refreshContext?.();}
  const canvas=$('large-map');if(canvas?.width&&canvas?.height){if(global){if(canvas.height!==270)canvas.height=270;}else if(canvas.height!==360)canvas.height=360;}
  const reference=$('mars-context-reference'),contextCanvas=$('mars-context-map');if(reference)reference.hidden=!global;if(contextCanvas)contextCanvas.hidden=true;
  const layer=$('mars-reference-layer'),legend=$('mars-relief-legend');
  if(layer&&!this._marsGlobalLayerBound&&typeof this.listen==='function'){this._marsGlobalLayerBound=true;this.listen(layer,'change',()=>{if(this.overlay!=='map'||this.atlasBridge?.active||this.mapMode!=='global'||!globalAllowed(this.m))return;this._marsGlobalRefLayer=layer.value==='relief'?'relief':'optical';if(this._marsGlobalRefLayer!=='relief')releaseMarsReliefMap();this.updateWaypoint();const c=$('large-map');if(c)this.map(c,true);});}
  const relief=global&&this._marsGlobalRefLayer==='relief';if(layer)layer.value=relief?'relief':'optical';if(legend)legend.hidden=!relief;if(!global){this._marsGlobalRefLayer='optical';releaseMarsReliefMap();}

  if(global){
   text('map-title','Global Mars reference');text('map-subtitle',relief?'MOLA ELEVATION / MEASURED GLOBAL TOPOGRAPHY':'VIKING OPTICAL MOSAIC / HISTORICAL TOUCHDOWN RECORDS');for(const id of ['planet-survey','waypoint-form','clear-waypoint','map-legend','map-scale'])hide(id,true);
   text('waypoint-label','Read-only global map. Historical orange points, teal game position, amber saved waypoint. Open geology overlay for cyan landmarks and violet registered source crops. Set a survey reference waypoint explicitly on a source crop, or a chart pin in a local scope. No movement is automatic.');
   const g=mapGeoForMission(m);text('mars-context-coordinates',coordinateLabel(g));
  }else if(local){
   const spec=mapSpec(m,true,this.mapMode),g=mapGeoForMission(m),cov=sourceCoverageForGeo(g),wp=waypointObservables(m),grid=activeGroundFrame()?'active tangent grid':'Gale-centred chart';
   text('map-title',this.mapMode==='broad'?'Broad Mars game chart':this.mapMode==='continent'?'Continental source chart':this.mapMode==='region'?'Regional source chart':'Local exploration chart');
   text('map-subtitle','PROJECTED GAME GRID · '+grid.toUpperCase());
   text('map-scale','Current chart: '+fmtDistance(spec.half*2)+' across · change scale');
   const label=wp?'Waypoint: '+coordinateLabel(wp.target)+' · '+fmtDistance(wp.arcM)+' source-sphere arc. '+(wp.gridDelta?'Chart ΔX '+Math.round(wp.gridDelta[0])+' m / Δ(−Z) '+Math.round(wp.gridDelta[1])+' m ('+fmtDistance(wp.gridM)+' in chart).':''):'Tap the projected chart or enter chart X / −Z to place a pin. Global Mars plot is read-only; registered source crops have an explicit survey-reference waypoint button.';
   text('waypoint-label',label);
   if(wp&&!currentWaypoint(m)){text('waypoint-label',label+' · Outside current projected frame; retained on global reference.');}
   const b=$('clear-waypoint');if(b)b.disabled=!savedWaypoint(m);
   const east=$('waypoint-east'),north=$('waypoint-north');if(east?.parentElement?.firstChild?.nodeType===3)east.parentElement.firstChild.nodeValue='Chart X (m) ';if(north?.parentElement?.firstChild?.nodeType===3)north.parentElement.firstChild.nodeValue='Chart −Z (m) ';
  }
  this.updateMapSourceCue(global||!!(m.manualSpace?.geodesic&&!m.carrierVisit),local);this.updateGeologyPanel(global||local);if(typeof this.updateHeritageList==='function')this.updateHeritageList();
  // Historical sites outside the local grid are canonical global references, never clamped local pins.
  if(this._heritageList){const buttons=this._heritageList.querySelectorAll?.('button')||[];for(let i=0;i<buttons.length;i++){const site=HERITAGE_SITES[i];if(!site)continue;const p=projectHeritage(site),available=Number.isFinite(p.x+p.z)&&Math.max(Math.abs(p.x),Math.abs(p.z))<=ENV.extentM-2;buttons[i].disabled=!Number.isFinite(p.x+p.z);buttons[i].textContent=available?'Set waypoint':'Mark global reference';buttons[i].title=available?'Historical game waypoint; no auto flight':'Save exact source-reference coordinate on Global Mars; travel remains manual';}}
  this.atlasBridge?.refreshContext?.();
 }
 updateMapSourceCue(global,local){const label=$('waypoint-label');if(!label?.parentElement)return;let cue=this._mapSourceCue;if(!cue){cue=document.createElement('p');cue.id='mars-map-source-observables';cue.style.cssText='font-size:12px;line-height:1.5;color:#bbc8cb;margin:8px 0;padding:8px;background:#13191c;border-left:2px solid #8c9b9d;border-radius:4px';label.parentElement.insertBefore(cue,label.nextSibling);this._mapSourceCue=cue;}cue.hidden=!global&&!local;if(cue.hidden)return;
  const g=mapGeoForMission(this.m),wp=waypointObservables(this.m),elev=elevationTierAtGeo(g),elevation=elev?'Elevation source at game location: '+elev.label+' · nominal sample '+fmtDistance(elev.spacingM)+'. '+elev.detail:'Elevation source not identified.';
  const put=value=>{if(cue.textContent!==value)cue.textContent=value;};
  if(global&&this._marsGlobalRefLayer==='relief'){put('Global topographic chart: NASA MOLA16 exact source cells, native 3.705 km nominal equatorial posting, mean 2×2 display pixels ~7.41 km. Colors and shaded relief depict areoid-relative elevation, not observed optical color. '+elevation+' No changes to terrain, waypoints or movement.');return;}if(global){put('Global reference image: NASA/USGS Viking MDIM2.1 · game copy 2048×1024 (~'+fmtDistance(globalMapPixelM())+' equatorial pixels), not its 232m source posting. '+elevation+' Historical coordinates are fixed reference records, not live rovers or terrain resolution; four GISS markers are rounded; InSight and Viking records use the supplied scientific/PDS sources without asserting absolute accuracy.'+(wp?' Saved waypoint '+coordinateLabel(wp.target)+' · '+fmtDistance(wp.arcM)+' reference-sphere arc.':'')+' '+ctxCoverageStatus(g,this.settings?.onlineCTX===true));return;}
  const s=mapSpec(this.m,true,this.mapMode),f=this.m.surface?.flight,p=this.m.player?.positionM,optical=opticalAtCurrentTile(this.landscape,f?.piloting?f.x:p?.[0],f?.piloting?f.z:p?.[2],g);
  put('Game location '+coordinateLabel(g)+' · '+elevation+' Optical layer on current ground tile: '+(optical?optical.label+(Number.isFinite(optical.spacingM)?' · ~'+fmtDistance(optical.spacingM)+' equatorial output pixel':'')+'. '+optical.detail:'Not confirmed loaded.')+' '+ctxCoverageStatus(g,this.settings?.onlineCTX===true)+' Chart span '+fmtDistance(s.half*2)+'. Mesh interpolation and representative materials are not new measurements; geographic reference arc uses the 3,396.19 km game source sphere.');
 }
 updateGeologyPanel(visible){const label=$('waypoint-label');if(!label?.parentElement)return;if(!this._geologyPanel)this._geologyPanel=installGeologyReferencePanel({host:label.parentElement,before:label.nextSibling,onChange:()=>{if(!this.atlasBridge?.active)this.map($('large-map'),true);},waypointStatus:id=>this.surveyReferenceState?.(id),onSetWaypoint:id=>this.changeSurveyReferenceWaypoint(id),onClearWaypoint:id=>this.changeSurveyReferenceWaypoint(id,true)});this._geologyPanel?.show(visible&&!this.atlasBridge?.active);this._geologyPanel?.refresh();}
 updateWaypointHud(){
  const m=this.m,el=$('objective-distance');if(!el?.parentElement)return;
  const active=globalAllowed(m)&&m.player.healthPercent>0,wp=active?waypointObservables(m):null;
  let row=this._waypointHud;if(!row){row=document.createElement('small');row.id='mars-waypoint-observable';row.style.cssText='display:block;font-size:10px;line-height:1.25;color:#e0bb77;white-space:normal;overflow-wrap:anywhere';el.parentElement.append(row);this._waypointHud=row;}
  row.hidden=!wp;row.style.display=wp?'block':'none';if(wp){const cue=surveyReferenceHeadingCue(m),label='PIN · '+fmtDistance(wp.arcM)+' source arc'+(wp.gridDelta?' · grid Δ '+Math.round(wp.gridDelta[0])+' / '+Math.round(wp.gridDelta[1])+' m':'')+(cue?' · Survey reference '+cue.label+' (game ship heading)':'');if(row.textContent!==label)row.textContent=label;}
  if(chartAllowed(m)){const co=$('coordinates'),p=m.player.positionM,g=mapGeoForMission(m);if(co){const temperature=co.textContent.match(/ · [−-]?\d+°C$/)?.[0]||'';co.textContent='GAME '+coordinateLabel(g,4)+temperature;co.setAttribute('title','Projected game grid X '+Math.round(p[0])+' / −Z '+Math.round(-p[2])+' m; chart axes are not compass directions. Geographic display is not terrain measurement precision.');}
   if(activeGroundFrame()&&!m.surface.flight?.piloting&&!m.surface.flight?.preparing&&!m.surface.rover?.driving&&m.player.healthPercent>0){text('objective','Explore remote source chart');text('objective-distance','Home supplies and HAB remain at Gale');}
  }
 }
 updateHUD(){super.updateHUD();this.updateWaypointHud();if(!this._mapSourceCue||this.overlay!=='map'||this.atlasBridge?.active)return;const global=this.mapMode==='global'&&globalAllowed(this.m),local=chartAllowed(this.m);this.updateMapSourceCue(global||!!(this.m.manualSpace?.geodesic&&!this.m.carrierVisit),local);this._geologyPanel?.refresh();}
 destroy(){releaseMarsReliefMap();this._geologyPanel?.destroy();this._mapSourceCue?.remove();this._waypointHud?.remove();return super.destroy();}
}
