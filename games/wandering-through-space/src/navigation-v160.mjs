import {astraManualPace} from './astra-pilot-state-v127.mjs';
import {gameFlightMeasurements,gameMeasurementLines,isCompressedGameCourse} from './game-flight-measurements-v193.mjs';
import {OPAL_NEPTUNE_MAP_URL,OPAL_NEPTUNE_PROVENANCE_URL} from './field-guide-neptune-opal-v181.mjs';
import {webbIceGiantReference,webbImageUrl} from './ice-giant-webb-v179.mjs';
import {createGameNavigation,gameBodyCenter,gameCelestialSource} from './game-celestial-reference-v177.mjs';
import {arrivedSurveyBody,surveyPanelState,registeredSurveyInfo,selectedCoursePresentation,surveyCurrentStandOffKm} from './planet-survey-authorization-v171.mjs';
import {loadPlanetModule,PLANET_ASSET_IDS} from './planetary-assets-v168.mjs';
import {flightPlan,etaLabel,drawTrajectory,settings,DEFAULT_GAME_SPEED_KMS,courseDisplayPaceLabel} from './flight-plan-v166.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {BODIES,makeGlobe} from './cosmos-v160.mjs';
import {validFlight,startFlight,step,engage,release,contacts,point,heading} from './navigation-flight-v160.mjs';
import {loadAstraOriginalCarrier,disposeAstraCarrierDeck} from './astra-original-carrier-v116.mjs';
import {installAstraSternVisual,frameAstraSternVisual,releaseAstraSternVisual} from './astra-stern-visual-v154.mjs';
import {updateCatalogueSky,inertialCatalogueOrientation,releaseCatalogueSky} from './catalogue-night-sky-v148.mjs';
const body=id=>BODIES.find(x=>x.id===id),vec=a=>new T.Vector3(...a);
import {rangeLabel as dist,drawRadar,bearing} from './course-watch-v161.mjs';
// Presentation only. The selected game reference already owns its centre;
// never reinterpret a historic save or its route based on the label.
function selectedDescription(b,source){
 if(!b.parent||source.bodySource!=='dated-horizons')return b.description;
 const parent=body(b.parent)?.name||b.parent;
 const detail=/approximate orbit/i.test(b.description||'')?'Satellite of '+parent:b.description;
 return [detail,'Dated geometric centre · fixed snapshot, not live orbital motion.','Apparent rotation is illustrative; rounded game range does not establish physical source accuracy.'].filter(Boolean).join('\n');
}
function selectedRangeLabel(b,range){
 const short=dist(range);
 // Long-distance rounding in AU hides distinct satellite centre ranges.
 // This is the actual modeled game range, rounded to kilometres, not a
 // measurement accuracy or an operational spacecraft ephemeris.
 return b.parent&&short.endsWith(' AU')?short+' ('+Math.round(range).toLocaleString('en-US')+' km · rounded game range)':short;
}

const ui=`<style>
*{box-sizing:border-box}section{position:absolute;inset:0;background:#08090a;color:#f2f6fa;font:13px/1.45 system-ui;overflow:hidden;user-select:none}
#view{width:100%;height:100%}header,footer,aside,article{position:absolute;background:#17191bec;border:1px solid #ffffff32;border-radius:10px;padding:12px}
header,footer{display:flex;align-items:center;gap:6px;left:12px;right:12px;padding:6px 10px}header{top:10px}footer{bottom:10px;justify-content:center}
aside,article{top:76px;max-height:calc(100% - 152px);overflow:auto}aside{left:12px;width:min(26%,280px)}article{right:12px;width:min(21%,230px)}#scope{width:100%;max-height:26vh;object-fit:contain;display:block}
b,label{color:#f1f1f1;letter-spacing:.1em;text-transform:uppercase;font:600 11px monospace}strong{font-size:14px;letter-spacing:.08em}#state{flex:1;text-align:center}
button,select{background:#282a2c;border:1px solid #ffffff35;border-radius:6px;color:white;padding:10px;cursor:pointer;font:600 13px system-ui;touch-action:none}
select,#go{display:block;width:100%;margin:5px 0 12px}#go,button:active{background:#eeeeef;color:#151617}button:hover{border-color:#ffffff}
#targets{white-space:pre-line;font:12px/1.55 monospace}p{color:#ccced0}progress{width:100%;accent-color:#eeeeef}#ceres-reference-info{white-space:pre-line;overflow-wrap:anywhere}#info{white-space:pre-line;margin:7px 0}#layer{margin:6px 0}aside a{color:#f1f1f1}
@media(max-height:530px),(max-width:850px){header,footer{left:4px;right:4px;gap:3px;padding:3px;justify-content:space-between}header{top:3px}footer{bottom:3px}section,#targets{font-size:10px}aside,article{top:51px;max-height:calc(100% - 102px);padding:7px}article{right:4px}aside{left:4px;width:28%}button,select{font-size:11px;padding:8px 6px}strong,b,label{font-size:10px}select,#go{margin:3px 0 5px}#scope{max-height:22vh}#help{display:none}}
@media(max-width:520px){aside{width:42%}article{width:32%;top:auto;bottom:100px}footer{flex-wrap:wrap}strong{display:none}aside{max-height:calc(100% - 158px)}}
section{border:clamp(4px,1.2vh,13px) solid #777a7d;border-radius:12px;box-shadow:inset 0 0 0 2px #b8bbbd}
header,aside,article,footer{background:#151719f5;border-color:#626568;border-radius:4px}
#course{display:block;width:100%;height:clamp(55px,12vh,145px);margin:6px 0;background:#0b0c0d}
#measurements{display:block;white-space:pre-line;overflow-wrap:anywhere;font:11px/1.45 monospace;color:#d5d8da;margin:6px 0}
#calculator{margin:8px 0;border-top:1px solid #777a7d;padding-top:6px}#calculator summary{cursor:pointer;color:#eee}
#summary,#error{display:block;white-space:pre-line;font:12px/1.55 monospace;color:#d5d8da}
#error{color:#ffb28b}#error:empty{display:none}
#inputs{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#inputs label{min-width:0}input{width:100%;padding:8px 4px;color:#fff;background:#26282a;border:1px solid #777a7d;font:14px monospace;border-radius:4px}
input:focus{outline:2px solid #eeeeef}
#scope{max-height:17vh}
@media(max-height:530px),(max-width:850px){#summary,#error,#targets{font-size:10px}#inputs label{font-size:9px;letter-spacing:0}#scope{max-height:16vh}article{width:26%}#course{height:50px}input{font-size:12px}}
@media(max-width:520px){article{width:35%}#inputs{display:block}}
@media(pointer:coarse){button,select{min-height:40px}input{min-height:36px}footer{gap:4px}footer button{min-width:40px}}
</style><section><canvas id="view"></canvas>
<header><strong id="station">ASTRA · NAV 01</strong><span id="state" role="status"></span><button id="panels" aria-pressed="false">Hide panels</button><button id="back">Leave console</button></header>
<aside><label for="system">Star system</label><select id="system"></select><label for="target">Destination</label><select id="target"></select><label for="pace">Flight pace</label><select id="pace"><option value="scale">Game-scale speed · 1×</option><option value="demo">Accelerated demo</option></select><div id="inputs"><label>Game speed km/s<input type="number" id="speed" min="0" max="299792" step="any" placeholder="Auto" inputmode="decimal"></label><label>Warp ×<input type="number" id="warp" min="1" max="1000000000" step="any" value="1" inputmode="decimal"></label></div><span id="error" role="alert"></span><button id="go">Engage autopilot</button><button id="target-view" hidden style="width:100%;margin:5px 0" title="Preview selected body from actual ship position. Does not change flight heading, destination or speed.">Frame selected body · camera only</button><button id="nearby-view" hidden style="width:100%;margin:5px 0" title="Restore automatic exterior tracking of a useful local body. Does not change the current route.">Frame nearby body · camera only</button><small id="camera-tracking" hidden role="status"></small><details id="astra-inspection-views" hidden><summary>Astra exterior inspection</summary><label for="inspection-preset">Source camera angle</label><select id="inspection-preset"></select><button id="inspection-view" type="button" style="width:100%;margin:5px 0" disabled>Inspect actual hull · camera only</button><small>Uses the existing ship-relative orbit. No change to position, course, speed or controls. Frame nearby body to restore tracking.</small></details><details id="ceres-reference" hidden><summary>Ceres · dated small-body contact</summary><p id="ceres-reference-info">Open to load the existing dated catalogue.</p><button id="ceres-reference-frame" type="button" disabled style="width:100%">Frame reference · camera only</button><button id="ceres-reference-clear" type="button" style="width:100%">Clear reference marker</button><a href="https://ssd.jpl.nasa.gov/horizons/" target="_blank" rel="noopener">JPL Horizons ↗</a></details><progress value="0" max="1"></progress><div id="range"></div><small id="source-reference"></small><br><a id="centre-credits" target="_blank" rel="noopener" hidden>Centre source provenance ↗</a><small id="pace-hint">Game-scale speed is used directly; no compressed trip. Re-engage to apply edits.</small><div id="pilot" hidden><label>Manual game pace<select id="scale"></select></label><small>Travel compression multiplies local horizontal game distance only; no real spacecraft speed. Travel multiplies the last selected local 1–10× throttle. Space/Shift or V to move; C exits travel for local precision.</small><button id="precision" aria-pressed="false">Local precision: off</button><button id="hold">Resume with cruise</button><button id="expedition">Expeditions</button></div><button id="layer" hidden>Hide weather</button><p id="info"></p><details id="saturn-reference" hidden><summary>Historical Cassini portrait</summary><img id="saturn-portrait" loading="lazy" alt="Actual Cassini natural-color Saturn and ring mosaic from 6 October 2004" style="width:100%;height:auto;display:block;margin:8px 0"><small>PIA06193 · 6 Oct 2004 · NASA/JPL/Space Science Institute · fixed past observation, not a live globe.</small><br><a href="https://science.nasa.gov/photojournal/the-greatest-saturn-portrait-yet/" target="_blank" rel="noopener">Original full portrait ↗</a> · <a href="https://science.nasa.gov/photojournal/a-full-sweep-of-saturns-rings/" target="_blank" rel="noopener">Ring source PIA11142 ↗</a></details><details id="webb-reference" hidden><summary id="webb-reference-title">Historical Webb observation</summary><img id="webb-portrait" loading="lazy" alt="" style="width:100%;height:auto;display:block;margin:8px 0"><small id="webb-credit"></small><br><a id="webb-source" target="_blank" rel="noopener">Original Webb observation ↗</a> · <a href="https://esawebb.org/copyright/" target="_blank" rel="noopener">CC BY 4.0 ↗</a></details><details id="opal-neptune-reference" hidden><summary>Historical OPAL visible map</summary><img id="opal-neptune-map" loading="lazy" alt="Neptune observed 2018 Hubble visible-filter map; dark slate north is excluded data" style="width:100%;height:auto;display:block;margin:8px 0"><small>NASA/ESA HST OPAL (PI: Simon, GO13937) · STScI / AURA · 5–6 Nov 2018 · observed −90° to +30° latitude · dark slate = excluded/no data. Approximate three-band visible display; no live weather. Rotate the source globe in Object Library → Neptune · OPAL atmospheric map.</small><br><a href="https://archive.stsci.edu/hlsp/opal/opal-neptune-cycle-25" target="_blank" rel="noopener">Original OPAL data ↗</a> · <a id="opal-neptune-credits" target="_blank" rel="noopener">Source provenance ↗</a></details><a id="credits" target="_blank" rel="noopener">Map credits ↗</a><br><small>Simulated slipstream · Autopilot continues on the bridge and crew decks. Manual thrust cancels it.</small></aside>
<article><b id="plotTitle">Trajectory</b><canvas id="course" width="400" height="140" aria-label="Recorded path in cyan and projected path in gold"></canvas><output id="summary"></output><details id="calculator"><summary>Distance &amp; speed measurements</summary><output id="measurements" aria-label="Game motion measurements"></output></details><b>● Live radar</b><canvas id="scope" width="300" height="300"></canvas><div id="targets"></div><p id="help">W/S thrust · A/D steer · ↑/↓ pitch · Space brake. Steering overrides autopilot.</p></article>
<footer><button id="manual">Manual</button><button id="aim">Face target</button><button data-code="KeyA">A ←</button><button data-code="KeyD">D →</button><button data-code="ArrowUp">↑</button><button data-code="ArrowDown">↓</button><button data-code="KeyW">W Thrust</button><button data-code="KeyS">S Rev</button><button data-code="ShiftLeft">Boost</button><button data-code="Space">Brake</button></footer></section>`;
import {arrivedEnceladusObservation} from './enceladus-regional-v217.mjs';
const outerVisualBodies=['enceladus','ganymede','europa','io','callisto','titan','triton','mars','ross128','jupiter','saturn','uranus','neptune'];
export function outerViewSourceLabel(id,getSource){if(!outerVisualBodies.includes(id))return '';return ' · Outer view: '+(getSource?.(id)?.label||(['jupiter','saturn','uranus','neptune'].includes(id)?'Source not registered in this view yet':'No loaded historical surface map'));}
export function openNavigation({mission,onClose,pilot,onSurface,onOvdaObservation,onEnceladusObservation,bodyLocatorAvailable,bodyLocatorId,onBodyLocatorToggle,galeMarkerAvailable,galeMarkerEnabled,onGaleMarkerToggle,worldOwned=false,onCourse,getSurfaceVisualSource,canTargetView,onTargetView,nearbyCameraTarget,onNearbyView,cameraTrackingStatus,onCeresFrame,onCeresClear,inspectionViews,openInspectionPanel=false,canInspectionView,onInspectionView}){
 const d=document.createElement('dialog');
 d.id='astra-navigation';
 d.setAttribute('aria-label',pilot?'Astra pilot station computer':'Astra navigation desk computer');
 d.style.cssText='width:94%;height:92%;max-width:none;max-height:none;border:0;padding:0;margin:auto;background:#151719;border-radius:12px';
 const host=d.appendChild(document.createElement('div')),root=host.attachShadow({mode:'open'});
 root.innerHTML=ui;
 if(worldOwned){root.querySelectorAll('[data-code]').forEach(b=>b.remove());root.getElementById('go').textContent='Engage autopilot & return to ship';root.getElementById('manual').textContent='Cancel autopilot / return';root.getElementById('help').textContent='The actual ship simulation owns flight. This console is a navigation instrument, not a second spacecraft.';root.getElementById('panels').hidden=true;}
 const $=id=>root.getElementById(id),canvas=$('view'),ctx=$('scope').getContext('2d');
 const gl=worldOwned?null:canvas.getContext("webgl2",{antialias:true});
 const renderer=gl?new T.WebGLRenderer({canvas,context:gl}):null,scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.01,500);
 document.body.append(d);d.showModal();
 const sun=new T.DirectionalLight(0xfff3de,2.6);scene.add(camera,sun,new T.HemisphereLight(0xf6faff,0x8095be,1.15));
 const keys=new Set(),abort=new AbortController();
 if(!validFlight(mission.astraNavigation,body))mission.astraNavigation=createGameNavigation(mission,body('mars'),startFlight);
 const f=mission.astraNavigation;
 const datedEuropa=()=>{try{return gameCelestialSource(f,'europa').bodySource==='dated-horizons';}catch{return false;}};
 const plot=$('course').getContext('2d');
 const altitude=document.createElement('label');altitude.innerHTML='Arrival altitude km<input type="number" id="altitude" min="1.5" max="1000000000" step="any" placeholder="Automatic stand-off" inputmode="decimal">';$('inputs').after(altitude);
 // Complete the normal arrival course from the altitude the player reached
 // manually, instead of inadvertently flying back to automatic stand-off.
 // Deliberately populate only the draft; the existing Engage action remains
 // the sole route/arrival confirmation and controls survey authorization.
 const holdAltitude=document.createElement('button');holdAltitude.id='current-stand-off';holdAltitude.type='button';holdAltitude.hidden=true;altitude.after(holdAltitude);
 const currentStandOff=()=>{if(!worldOwned||!pilot||!onSurface||f.route||f.lock||f.phase!=='Manual station flight')return null;const selected=body($('target').value);return selected?surveyCurrentStandOffKm(f,selected,gameBodyCenter(f,selected.id),datedEuropa()):null;};
 holdAltitude.onclick=()=>{const km=currentStandOff();if(km===null)return;$('altitude').value=String(km);$('error').textContent='';};
 const surface=document.createElement('button');surface.id='surface';surface.textContent='Deploy surface survey';surface.hidden=true;const surveyHint=document.createElement('p');surveyHint.id='surface-hint';surveyHint.hidden=!onSurface;$('go').after(surface,surveyHint);
 const ovda=document.createElement('button');ovda.id='ovda-observation';ovda.textContent='Open Ovda Regio measured relief';ovda.hidden=true;surface.after(ovda);
 const tycho=document.createElement('button');tycho.id='tycho-survey';tycho.textContent='Deploy Tycho western flank · measured survey';tycho.hidden=true;ovda.after(tycho);
 const wright=document.createElement('button');wright.id='pluto-wright-west';wright.textContent='Deploy Wright Mons western flank vicinity · historical source survey';wright.hidden=true;tycho.after(wright);
 const enceladus=document.createElement('button');enceladus.id='enceladus-observation';enceladus.textContent='Open Aziz vicinity historical regional relief';enceladus.hidden=true;wright.after(enceladus);
 const galeMarker=document.createElement('button');galeMarker.id='gale-source-marker-toggle';galeMarker.textContent='Show Gale source marker · view only';galeMarker.hidden=true;enceladus.after(galeMarker);
 const locator=document.createElement('button');locator.id='dated-body-locator-toggle';locator.hidden=true;locator.type='button';locator.style.cssText='width:100%;margin:5px 0';$('target-view').after(locator);
 const syncSurvey=()=>{const chosen=$('target').value,active=bodyLocatorId?.(),available=!!bodyLocatorAvailable?.(chosen);locator.hidden=!worldOwned||!pilot||!onBodyLocatorToggle||(!active&&!available);locator.textContent=available&&active!==chosen?'Show '+(body(chosen)?.name||chosen)+' locator · view only':'Hide '+(body(active)?.name||'body')+' locator';const markerOn=!!galeMarkerEnabled?.(),markerAvailable=!!galeMarkerAvailable?.();galeMarker.hidden=!worldOwned||!pilot||!onGaleMarkerToggle||$('target').value!=='mars'||(!markerOn&&!markerAvailable);galeMarker.disabled=!markerOn&&!markerAvailable;galeMarker.textContent=markerOn?'Hide Gale source marker':'Show Gale source marker · view only';const view=$('target-view');view.hidden=!worldOwned||!pilot||!onTargetView;view.disabled=!canTargetView?.($('target').value);const local=$('nearby-view'),tracking=$('camera-tracking');local.hidden=tracking.hidden=!worldOwned||!pilot||!onNearbyView;const near=nearbyCameraTarget?.();local.disabled=!near;const label=near?'Frame nearby '+(body(near.id)?.name||near.id)+' · camera only':'Frame nearby body · no useful local disk';if(local.textContent!==label)local.textContent=label;const status=cameraTrackingStatus?.()||'';if(tracking.textContent!==status)tracking.textContent=status;const p=surveyPanelState(f,$('target').value,id=>body(id)?.name||id,datedEuropa()),standOff=currentStandOff();holdAltitude.hidden=holdAltitude.disabled=standOff===null;if(standOff!==null){const text='Use current altitude · '+standOff.toLocaleString('en-US',{maximumFractionDigits:3})+' km';if(holdAltitude.textContent!==text)holdAltitude.textContent=text;}surface.hidden=!onSurface||!p.eligible;surface.disabled=!p.eligible;const atVenus=p.eligible&&$('target').value==='venus';const atMoon=p.eligible&&$('target').value==='moon';const atEuropa=p.eligible&&$('target').value==='europa';const atPluto=p.eligible&&$('target').value==='pluto';wright.hidden=!onSurface||!atPluto;wright.disabled=!atPluto;surface.textContent=atEuropa?'Deploy Europa Yelland · local historical survey':atVenus?'Deploy Venus illustrative surface survey':atMoon?'Deploy Apollo 11 · measured survey':atPluto?'Deploy Pluto illustrative reconstruction':p.label;tycho.hidden=!onSurface||!atMoon;tycho.disabled=!atMoon;ovda.hidden=!onOvdaObservation||!atVenus;ovda.disabled=!atVenus;const atEnceladus=$('target').value==='enceladus'&&arrivedEnceladusObservation(f);enceladus.hidden=!onEnceladusObservation||!atEnceladus;enceladus.disabled=!atEnceladus;const hint=atEnceladus?'Dated Enceladus station keeping confirmed. Historical source relief observation only; no walking or landing.':atEuropa?'Europa station keeping confirmed. Explore a bounded historical Galileo/USGS ridged-plains crop. Separate local game scene; no actual landing, current weather or radiation forecast.':atVenus?'Venus station keeping confirmed. Choose illustrative shielded ground survey, or measured Ovda Regio regional relief and radar observation (no walking).':atMoon?'Moon station keeping confirmed. Choose Apollo 11 mare or Tycho central peak western flank. Separate measured local crops, no seamless lunar landing.':atPluto?'Pluto station keeping confirmed. Choose original illustrative reconstruction or separate Wright Mons historical registered source crop. Not seamless Pluto or actual landing.':standOff!==null?'Use current altitude, then Engage autopilot to confirm station keeping without returning to the automatic stand-off. Local survey opens a separate game scene.':p.hint;if(surveyHint.textContent!==hint)surveyHint.textContent=hint;const progress=root.querySelector('progress');progress.value=p.progress;progress.setAttribute('aria-label',p.preview?'Selected destination preview; no course engaged':'Selected destination course progress');};
 tycho.onclick=()=>{if(!onSurface||$('target').value!=='moon'||!arrivedSurveyBody(f,'moon')){syncSurvey();return;}close();onSurface('moon',{site:'tycho-west-flank'});};
 wright.onclick=()=>{if(!onSurface||$('target').value!=='pluto'||!arrivedSurveyBody(f,'pluto')){syncSurvey();return;}close();onSurface('pluto',{site:'pluto-wright-west'});};
 ovda.onclick=()=>{if(!onOvdaObservation||$('target').value!=='venus'||!arrivedSurveyBody(f,'venus')){syncSurvey();return;}close();onOvdaObservation();};
 enceladus.onclick=()=>{if(!onEnceladusObservation||$('target').value!=='enceladus'||!arrivedEnceladusObservation(f)){syncSurvey();return;}close();onEnceladusObservation();};
 galeMarker.onclick=()=>{if(!worldOwned||!pilot||!onGaleMarkerToggle||$('target').value!=='mars'||(!galeMarkerEnabled?.()&&!galeMarkerAvailable?.())){syncSurvey();return;}close();onGaleMarkerToggle();};
 locator.onclick=()=>{if(!worldOwned||!pilot||!onBodyLocatorToggle)return;const chosen=$('target').value,active=bodyLocatorId?.(),available=!!bodyLocatorAvailable?.(chosen);if(!active&&!available)return;close();onBodyLocatorToggle(available&&active!==chosen?chosen:null);};
 surface.onclick=()=>{const id=$('target').value;if(!onSurface||!arrivedSurveyBody(f,id,id==='europa'&&datedEuropa())){syncSurvey();return;}close();onSurface(id);};
 // Reopening an engaged course shows its recorded settings. Fresh and
 // completed legacy courses still default to direct 1×, never silently
 // select compressed Auto for the next journey.
 const activeDemo=!!f.route&&(f.speed===0||f.warp>1);
 $('pace').value=activeDemo?'demo':'scale';
 $('speed').value=activeDemo&&f.speed===0?'':f.speed||DEFAULT_GAME_SPEED_KMS;
 $('warp').value=activeDemo?f.warp:1;
 $('altitude').value=f.arrivalAltitudeKm??'';
 const syncPace=()=>{const direct=$('pace').value!=='demo';$('warp').disabled=direct;if(direct){$('warp').value=1;if(!$('speed').value||Number($('speed').value)===0)$('speed').value=DEFAULT_GAME_SPEED_KMS;} $('speed').placeholder=direct?'Game speed':'Auto demo';$('pace-hint').textContent=direct?'Game-scale transit at the stated fictional game speed (1×). Long distances take longer; no automatic compression. Re-engage to apply edits.':'Accelerated demo is deliberately fictional; blank speed selects compressed Auto, or choose a speed and multiplier. Re-engage to apply edits.';};
 $('pace').onchange=syncPace;syncPace();
 const draft=()=>({pace:$('pace').value==='demo'?'demo':'scale',speed:$('speed').validity.badInput?NaN:$('speed').value,warp:$('pace').value==='demo'?$('warp').value:1,arrivalAltitudeKm:$('altitude').validity.badInput?NaN:$('altitude').value});
 if(pilot){
  $('station').textContent='ASTRA · PILOT 02';
  $('pilot').hidden=false;
  for(let i=1;i<=10;i++)$('scale').add(new Option(i+'×',i));
  const travel=document.createElement('optgroup');travel.label='Fictional travel compression';travel.append(new Option('Travel ×1,000','travel1000'),new Option('Travel ×100,000','travel100000'));$('scale').append(travel);
  $('scale').value=astraManualPace(mission);$('scale').disabled=!!f.route;
  $('scale').onchange=()=>{pilot.scale($('scale').value);precision();};
  const precision=()=>{const active=!!mission.astraFlight.precision;$('precision').textContent='Local precision: '+(active?'on':'off');$('precision').setAttribute('aria-pressed',String(active));};
  precision();$('precision').onclick=()=>{pilot.precision?.();precision();};
  $('hold').onclick=()=>{release(f);close();pilot.cruise();};
  $('expedition').onclick=()=>{close();pilot.expedition();};
 }
 let hull,stern,raf,last=performance.now(),closed=false;
 const ceres=$('ceres-reference'),ceresInfo=$('ceres-reference-info'),ceresFrame=$('ceres-reference-frame');let ceresAPI=null,ceresRef=null,ceresLoading=false;
 if(ceres){ceres.hidden=!worldOwned||!pilot||!onCeresFrame;ceres.ontoggle=async()=>{if(!ceres.open||ceresLoading||ceresAPI)return;ceresLoading=true;ceresInfo.textContent='Loading dated Ceres catalogue…';try{const api=await import('./ceres-contact-v199.mjs'),ref=await api.readCeresReference(f);if(closed)return;ceresAPI=api;ceresRef=ref;refreshCeres();}catch{if(!closed)ceresInfo.textContent='Source unavailable; close and reopen to retry.';}finally{ceresLoading=false;}};
  ceresFrame.onclick=()=>{if(!pilot||!ceresRef||!ceresAPI?.ceresContactMeasurement(f,ceresRef)?.unit)return;close();onCeresFrame(ceresRef);};$('ceres-reference-clear').onclick=()=>onCeresClear?.();}
 function refreshCeres(){if(!ceresAPI||!ceres?.open)return;const text=ceresAPI.describeCeresReference(f,ceresRef);if(ceresInfo.textContent!==text)ceresInfo.textContent=text;ceresFrame.disabled=!ceresAPI.ceresContactMeasurement(f,ceresRef)?.unit;}

 const globes=new Map();
 function close(){
  if(closed)return;
  closed=true;cancelAnimationFrame(raf);abort.abort();d.close();d.remove();
  releaseAstraSternVisual(stern);disposeAstraCarrierDeck(hull);releaseCatalogueSky(scene);
  for(const g of globes.values())g.dispose();
  renderer?.dispose();renderer?.forceContextLoss();onClose?.();
 }
 d.oncancel=e=>{e.preventDefault();close()};$('back').onclick=close;
 $('panels').onclick=e=>{for(const p of root.querySelectorAll('aside,article'))p.hidden=!p.hidden;const hidden=root.querySelector('aside').hidden;e.target.textContent=hidden?'Show panels':'Hide panels';e.target.setAttribute('aria-pressed',String(hidden))};
 if(renderer)loadAstraOriginalCarrier({software:true,sections:['shell','garage']}).then(o=>{
  if(closed)return disposeAstraCarrierDeck(o);
  hull=o;camera.add(o);o.position.set(0,-1.44,-4.45);o.rotation.set(.26,Math.PI/2,0);o.scale.setScalar(.019);
  stern=installAstraSternVisual(o.userData.astra.loaded.get('shell'),{software:true});
 }).catch(console.warn);
 for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
  e.stopImmediatePropagation();
  if(e.code==='Escape'){e.preventDefault();close();return}
  if(root.activeElement?.tagName==='INPUT'&&type==='keydown'){
   if(e.key==='Enter')$('go').click();
   return;
  }
  if(root.activeElement?.tagName==='SELECT'&&['Space','ArrowUp','ArrowDown'].includes(e.code)&&type==='keydown')return;
  if(root.querySelector('[data-code="'+e.code+'"]')){
   e.preventDefault();if(type==='keydown')keys.add(e.code);else keys.delete(e.code);
  }
 },{capture:true,signal:abort.signal});
 window.addEventListener('blur',()=>keys.clear(),{signal:abort.signal});
 for(const b of root.querySelectorAll('[data-code]')){
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.code)};
  b.onlostpointercapture=()=>keys.delete(b.dataset.code);
 }
 const sys=$('system'),target=$('target');
 for(const s of new Set(BODIES.map(x=>x.system)))sys.add(new Option(s,s));
 sys.value=body(f.target).system;
 sys.onchange=()=>{target.replaceChildren();for(const b of BODIES.filter(x=>x.system===sys.value))target.add(new Option(b.name,b.id));target.onchange()};
 let showWeather=true;
 $('credits').href=new URL('../assets/astronomy/ORBITAL-MAPS.md',import.meta.url).href;
 $('layer').onclick=()=>{
  showWeather=!showWeather;
  $('layer').textContent=showWeather?'Hide weather':'Show weather';
 };
 target.onchange=()=>{
  $('layer').hidden=!renderer||!((body(target.value).planet&&target.value!=='mercury')||target.value==='titan');
  showWeather=true;$('layer').textContent='Hide weather';
  const b=body(target.value),source=gameCelestialSource(f,b.id);const saturnReference=$('saturn-reference'),portrait=$('saturn-portrait');if(saturnReference){saturnReference.hidden=b.id!=='saturn';if(b.id!=='saturn')saturnReference.open=false;const load=()=>{if(!closed&&target.value==='saturn'&&saturnReference.open&&portrait&&!portrait.getAttribute?.('src'))portrait.src=new URL('../assets/planetary/saturn/cassini-pia06193-portrait.webp',import.meta.url).href;};saturnReference.ontoggle=load;load();}
  const web=webbIceGiantReference(b.id),wd=$('webb-reference'),wi=$('webb-portrait');
  if(wd){wd.hidden=!web;const old=wd.dataset.body;if(old!==web?.bodyId){wd.open=false;wd.dataset.body=web?.bodyId||'';wi?.removeAttribute?.('src');if(wi?.dataset)delete wi.dataset.loaded;}
   if(web){$('webb-reference-title').textContent=web.name+' · historical IR';$('webb-credit').textContent=web.credit+' · '+web.observed+' · assigned near-infrared colors, fixed past observation. Image processing: '+web.processed+'.';$('webb-source').href=web.nasa;if(wi)wi.alt=web.name+' · historical near-infrared image (representative colors)';}
   const load=()=>{if(!closed&&web&&target.value===web.bodyId&&wd.open&&wi&&wi.dataset.loaded!==web.bodyId){wi.src=webbImageUrl(web);wi.dataset.loaded=web.bodyId;}};wd.ontoggle=load;load();
  }
  const od=$('opal-neptune-reference'),oi=$('opal-neptune-map'),oc=$('opal-neptune-credits');if(od){od.hidden=b.id!=='neptune';if(b.id!=='neptune')od.open=false;if(oc)oc.href=OPAL_NEPTUNE_PROVENANCE_URL;const load=()=>{if(!closed&&target.value==='neptune'&&od.open&&oi&&!oi.dataset.loaded){oi.src=OPAL_NEPTUNE_MAP_URL;oi.dataset.loaded='true';}};od.ontoggle=load;load();}
  $('source-reference').textContent=source.label+outerViewSourceLabel(b.id,getSurfaceVisualSource);const cc=$('centre-credits');cc.hidden=source.bodySource!=='dated-horizons';cc.href=new URL('../assets/astronomy/'+(source.provenanceAsset||'horizons-centers-20261226-provenance.json'),import.meta.url).href;
  $('info').textContent=b.planet ? [
   b.description,
   'Mean radius '+Math.round(b.radiusKm).toLocaleString('en-US')+' km',
   'Mass '+(b.massKg/1e24).toFixed(3)+' × 10²⁴ kg',
   'Equatorial gravity '+b.gravity+' m/s²',
   'Spin '+Math.abs(b.siderealHours)+' h'+(b.siderealHours<0?' retrograde':''),
   'Tilt '+b.tiltDeg+'°',
   'Orbit '+b.year+' Earth years',
   b.id==='mercury'?'No atmospheric weather':'Simulated weather',
   ['earth','mars','jupiter'].includes(b.id)?'Reference imagery':web?'Reconstructed globe; independent historical Webb observation':'Solar System Scope · CC BY 4.0 · reconstructed map'
  ].join('\n') : selectedDescription(b,source);
  if(PLANET_ASSET_IDS.includes(b.id))loadPlanetModule(b.id).then(({profile:p,sampleWeather})=>{
   if(closed||target.value!==b.id)return;const w=sampleWeather({timeSeconds:0,latitudeDeg:0,longitudeDeg:0});
   const surface=p.hasSolidSurface===false||p.landable===false?'Atmospheric observation · no solid landing surface':'Rock, ice or ocean surface';
   const local=registeredSurveyInfo(p),global=p.surface?.geography||p.surface?.kind||p.surface?.type||'';
   $('info').textContent=[b.description,surface,'Reference radius '+p.radiusKm.toLocaleString('en')+' km',local&&global?'Global reference: '+global:global,local,p.id==='jupiter'?'Historical Cassini optical mosaic · NASA/JPL/Space Science Institute · 11–12 December 2000. Five ring bands use illustrative visibility; no current storm coordinates.':p.id==='saturn'?'Reconstructed cloud globe; optional historic Cassini ring RGB reference PIA11142 · NASA/JPL/Space Science Institute · 26 November 2008, approximate radial alignment and representative opacity. No landing or current atmosphere observation.':web?'Reconstructed global cloud/rings; separate authentic fixed Webb NIRCam plate. Assigned infrared colors, no unseen mapped hemisphere or live weather.':'',(w.temperatureKind||(p.id==='saturn'||web?'Temperature at atmospheric pressure level':'Reference temperature'))+' '+Number(w.temperatureK).toFixed(1)+' K','Pressure '+Number(w.pressurePa).toLocaleString('en')+' Pa','Wind '+Number(w.windMps).toFixed(1)+' m/s','Representative simulation · no live weather'].filter(Boolean).join('\n');
   $('credits').href=new URL('../assets/planetary/SOURCES.md',import.meta.url).href;
  }).catch(()=>{});
  const ms=Date.now(),get=id=>gameBodyCenter(f,id,ms),rows=contacts(f,BODIES,get),selected=rows.find(x=>x.body.id===target.value);refreshSelectedPresentation(rows,selected,get,performance.now());target.blur();
 };
 sys.onchange();target.value=f.target;target.onchange();
 $('go').onclick=()=>{
  if(!settings(draft()).valid){
   $('error').textContent=$('pace').value==='demo'?'Demo: speed 1–299792 km/s or blank Auto; warp 1–10⁹; altitude ≥1.5 km or blank.':'Game-scale: enter speed 1–299792 km/s (1×); altitude ≥1.5 km or blank.';
   return;
  }
  $('error').textContent='';
  root.activeElement?.blur();
  if(mission.astraFlight){mission.astraFlight.velocityGameMps=[0,0,0];mission.astraFlight.yawRate=0;mission.astraFlight.cruiseHold=false;}
  if(engage(f,body(target.value),gameBodyCenter(f,target.value),draft())&&worldOwned){close();onCourse?.(f);}
 };
 $('target-view').onclick=()=>{const id=target.value;if(!pilot||!onTargetView||!canTargetView?.(id))return;close();onTargetView(id);};
 $('nearby-view').onclick=()=>{if(!pilot||!onNearbyView||!nearbyCameraTarget?.())return;close();onNearbyView();};
 if(worldOwned&&pilot&&onInspectionView&&Array.isArray(inspectionViews)&&inspectionViews.length&&canInspectionView?.()){
  const panel=$('astra-inspection-views'),select=$('inspection-preset'),inspect=$('inspection-view');
  panel.hidden=false;select.replaceChildren();
  for(const view of inspectionViews)select.add(new Option(view.label,view.id));
  const valid=()=>inspectionViews.some(v=>v.id===select.value)&&!!canInspectionView?.();
  select.onchange=()=>{inspect.disabled=!valid();};
  select.onchange();
  if(openInspectionPanel){panel.open=true;panel.scrollIntoView?.({block:"nearest"});select.focus?.({preventScroll:true});}
  inspect.onclick=()=>{if(closed||!valid())return;const id=select.value;close();onInspectionView(id);};
 }
 $('manual').onclick=()=>{release(f);f.velocity=[0,0,0];if(worldOwned)close();};
 $('aim').onclick=()=>{if(f.route&&worldOwned){$('error').textContent='Cancel the active course before changing heading.';return;}release(f);f.velocity=[0,0,0];f.target=target.value;point(f,gameBodyCenter(f,f.target).map((x,i)=>x-f.position[i]));if(worldOwned)close();};
 document.addEventListener('visibilitychange',()=>{
  last=performance.now();keys.clear();
 },{signal:abort.signal});
 function refreshSelectedPresentation(rows,selected,get,now){
  const b=body(f.target);
  const preview=selected.body.id!==f.target,plan=selectedCoursePresentation(flightPlan(f,selected.body,get(selected.body.id),draft()),f.target,selected.body.id);
  const directEstimate=preview||(!f.route&&f.lock!==selected.body.id);
  drawTrajectory(plot,plan);
  $('course').setAttribute('aria-label',preview?'Direct proposed leg in gold from current ship position; game obstacle detours not included; previous course history excluded':directEstimate?'Recorded path in cyan and direct proposed leg in gold; game obstacle detours not included':'Recorded path in cyan and projected path in gold');
  $('plotTitle').textContent=(target.value===f.target?(f.route?'Course · ':f.lock?'Station · ':'Preview · '):'Preview · ')+selected.body.name;
  $('summary').textContent=(directEstimate?'Direct ETA estimate ':'ETA ')+etaLabel(plan.etaSeconds)+'\n'+courseDisplayPaceLabel(f,selected.body.id,plan)+'\n'+(directEstimate?'Direct to go  ':'To go  ')+dist(plan.remainingKm)+'\n'+(directEstimate?'Game obstacle detours not included.\n':'')+(preview?'Preview not engaged':'Flown  '+dist(plan.coveredKm));
  if($('calculator').open){const lines=gameMeasurementLines(gameFlightMeasurements(f,selected.body,get(selected.body.id),plan),{etaLabel,directEstimate}).join('\n');if($('measurements').textContent!==lines)$('measurements').textContent=lines;}
  syncSurvey();refreshCeres();
  $('state').textContent=f.phase==='Clearance hold'
   ?b.name+' · Clearance hold · S to reverse'
   :b.name+' · '+f.phase+' · '+Math.hypot(...f.velocity).toLocaleString('en-US',{maximumFractionDigits:6})+' game km/s'+(isCompressedGameCourse(f)?' · fictional compressed demo':'')+(f.route?' · '+etaLabel(f.route.duration-f.route.t):'');
  $('range').textContent='Range '+selectedRangeLabel(selected.body,selected.range)+(selected.body.region?' · Survey region':(selected.body.id==='ross128'?' · Legacy game guard radius ':' · Radius ')+dist(selected.body.radiusKm));$('source-reference').textContent=gameCelestialSource(f,selected.body.id).label+outerViewSourceLabel(selected.body.id,getSurfaceVisualSource);
  $('targets').textContent=rows.slice(0,4).map(x=>x.body.name+'  '+dist(x.range)).join('\n');
  drawRadar(ctx,rows,selected,f,now);
 }
 function frame(now){
  if(pilot){const scale=$('scale'),pace=astraManualPace(mission);scale.disabled=!!f.route;if(scale.value!==pace)scale.value=pace;}
  if(document.hidden){last=now;raf=requestAnimationFrame(frame);return;}
  const dt=Math.min(.15,Math.max(.001,(now-last)/1000));last=now;
  const ms=Date.now(),get=id=>gameBodyCenter(f,id,ms);
  if(!worldOwned)step(f,dt,get,keys);
  const rows=contacts(f,BODIES,get),selected=rows.find(x=>x.body.id===target.value);
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(w&&h&&(w!==canvas.width||h!==canvas.height)){if(renderer)renderer.setSize(w,h,false);else{canvas.width=w;canvas.height=h}camera.aspect=w/h;camera.updateProjectionMatrix()}
  camera.lookAt(vec(heading(f)));camera.rotateX(-.09);
  if(renderer){
  updateCatalogueSky(scene,camera,{visibility:1,upperOnly:false,sceneRadius:300,orientation:inertialCatalogueOrientation()});
  frameAstraSternVisual(stern,{active:true,boost:f.boost,energyPercent:100},{},dt,now);
  const visible=rows.filter(x=>x.body.id===f.target||x.body.radiusKm/x.range>.002).slice(0,6);
  for(const [id,g] of globes)if(!visible.some(x=>x.body.id===id)){scene.remove(g);g.dispose();globes.delete(id)}
  for(const [i,x] of visible.entries()){
   const b=x.body;
   if(!globes.has(b.id)){const g=makeGlobe(b.id);scene.add(g);globes.set(b.id,g)}
   const g=globes.get(b.id),z=60+i*30;
   g.position.copy(vec(x.delta).normalize().multiplyScalar(z));
   g.scale.setScalar(z*Math.min(.85,Math.max(b.id===f.target?.006:0,b.radiusKm/Math.max(.001,x.range))));
   g.setWeather?.(x.body.id!==target.value||showWeather);
   g.update(ms);
  }
  const host=body(f.target);
  sun.position.copy(host.star?new T.Vector3(1,1,1):vec(get(host.hostId)).sub(vec(get(host.id))).normalize());
  renderer.render(scene,camera);
  }else chart(canvas,rows,f);
  refreshSelectedPresentation(rows,selected,get,now);
  raf=requestAnimationFrame(frame);
 }
 raf=requestAnimationFrame(frame);
 return close;
}
// Bearing chart for devices without WebGL2. The flight/radar loop is shared.
function chart(canvas,rows,f){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,m=Math.min(w,h);

 c.clearRect(0,0,w,h);c.save();c.translate(w/2,h/2);
 c.strokeStyle='#294055';c.fillStyle='#99b4cf';c.textAlign='center';c.font='12px monospace';
 for(let i=1;i<=4;i++){
  c.beginPath();c.arc(0,0,m*i*.08,0,7);c.stroke();
 }
 c.fillText('BEARING CHART',0,-m*.21);
 c.beginPath();c.moveTo(-m*.33,0);c.lineTo(m*.33,0);c.moveTo(0,-m*.33);c.lineTo(0,m*.33);c.stroke();
 for(const x of [...rows,rows.find(y=>y.body.id===f.target)]){
  const [px,py]=bearing(x.delta,f.yaw,f.pitch);
  const target=x.body.id===f.target,X=m*.32*px,Y=m*.32*py;
  c.fillStyle=target?'#ffdc76':'#c0ccda';
  c.beginPath();c.arc(X,Y,target?6:2,0,7);c.fill();
  if(target)c.fillText(x.body.name+' · '+dist(x.range),X,Y-14);
 }
 c.fillStyle='#e2ebf4';c.beginPath();c.moveTo(0,0);c.lineTo(12,24);c.lineTo(0,20);c.lineTo(-12,24);c.fill();
 if(f.boost){c.fillStyle='#ffce67';c.beginPath();c.moveTo(-5,24);c.lineTo(5,24);c.lineTo(0,42);c.fill()}
 c.restore();
}
