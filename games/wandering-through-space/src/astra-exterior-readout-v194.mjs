import {astraManualPace,astraManualTravelFactor,astraDriveGear} from './astra-pilot-state-v127.mjs';
import {astraLightDriveStatus} from './astra-light-drive-v327.mjs';
// Existing Astra exterior telemetry only. Reads accepted in-game motion and
// the same selected body centre as the scene. No route, camera or input writes.
import {BODIES} from './cosmos-data-v160.mjs';
import {gameBodyCenter,gameCelestialSource} from './game-celestial-reference-v177.mjs';
import {gameFlightMeasurements} from './game-flight-measurements-v193.mjs';
const num=(n,d=3)=>Number.isFinite(n)?(Math.abs(n)>=1e10?n.toExponential(3):n.toLocaleString('en-US',{maximumFractionDigits:d})):'—';
const write=(e,s)=>{if(e&&e.textContent!==s)e.textContent=s;};
const title=(e,s)=>{if(e&&e.title!==s)e.title=s;};
// Restore only titles overridden by this presenter before inherited HUD writes.
export function clearAstraExteriorReadout(w){
 for(const [e,t] of w._astraExteriorTitles||[])if(e){if(t===null)e.removeAttribute('title');else e.setAttribute('title',t);}
 w._astraExteriorTitles=null;
 for(const [e,t] of w._astraExteriorAria||[])if(e){if(t===null)e.removeAttribute('aria-label');else e.setAttribute('aria-label',t);}
 w._astraExteriorAria=null;
 if(w.root?.dataset){delete w.root.dataset.astraExteriorTelemetry;delete w.root.dataset.astraInspectionCompact;}
}
export function applyAstraExteriorReadout(w,aboard,get=id=>document.getElementById(id),now=Date.now()){
 const f=w.m?.astraNavigation;
 if(!aboard||w.overlay||w.disposed||w.root?.hidden||globalThis.document?.hidden||!w.activeAstra?.()||!w._carrierView?.deck||w.planetSurface?.active||w.crewDeck?.active||!Array.isArray(f?.position)||!Array.isArray(f?.velocity))return false;
 const host=w.stage?.host?.dataset,exterior=w.settings?.camera==='third-person',automatic=exterior&&w._stationExteriorTracking!==false&&host?.stationTargetTracking?.startsWith('automatic');
 const contact=automatic&&host?.stationViewContact?BODIES.find(b=>b.id===host.stationViewContact&&!b.region):null;
 const id=!exterior||w._stationExteriorTracking===false?f.target:contact?.id||w._stationViewTarget||f.target,body=BODIES.find(b=>b.id===id)||BODIES.find(b=>b.id===f.target);if(!body)return false;
 const routeName=BODIES.find(b=>b.id===f.target)?.name||f.target;
 const centre=gameBodyCenter(f,body.id,now),m=gameFlightMeasurements(f,body,centre),source=gameCelestialSource(f,body.id);
 if(!m.xyz||m.range===null||m.speed===null)return false;
 const saveTitle=(e,s)=>{if(e){(w._astraExteriorTitles??=new Map()).set(e,e.getAttribute('title'));title(e,s);}};
 const sourceShort=source.bodySource==='dated-horizons'?'JPL SNAPSHOT':'CATALOGUE EST.';
 const light=astraLightDriveStatus(w.m),gear=astraDriveGear(w.m),pace=astraManualPace(w.m),travel=light?.accepted>0?(light.requested?(light.limited?'SHIFT · CLEARANCE LIMITED':'SHIFT · NEAR-LIGHT BOOST'):'BOOST COAST'):gear>1?'DRIVE ×'+gear.toLocaleString('en-US'):pace.startsWith('travel')?(astraManualTravelFactor(w.m)>1?'TRAVEL ×'+astraManualTravelFactor(w.m).toLocaleString('en-US'):'PRECISION · TRAVEL SUSPENDED'):null;
 const phase=f.route?'AUTOPILOT':f.lock?'STATION KEEPING':w.m.astraFlight?.boost?'MANUAL BOOST':w.m.astraFlight?.cruiseHold?'MANUAL HOLD':'MANUAL';
 const tag=get('flight-tag'),range=get('flight-alt'),speed=get('flight-speed'),mode=get('flight-mode'),coords=get('coordinates'),distance=get('objective-distance');
 const viewName=exterior?(host?.stationTargetTracking==='manual chase'?'CHASE':host?.stationTargetTracking==='manual orbit'?'FREE ORBIT':automatic?'TRACKING':null):null;
 write(tag,'ASTRA · '+(viewName?viewName+' · ':'')+sourceShort);write(range,body.name+' centre '+num(m.range)+' km');saveTitle(range,(contact?'Camera contact game range':!exterior?'Current game target range':'Selected game range')+' to '+body.name+' centre (not terrain altitude). '+source.label);
 write(speed,num(m.speed,4)+(m.compressedCourse?' game km/s · fictional demo':light?.accepted>0?' game km/s · boost':gear>1?' game km/s · drive':' km/s'));saveTitle(speed,light?.accepted>0?'Accepted fictional near-light game movement, not a physical spacecraft speed.':gear>1?'Actual accepted fictional game velocity; 10× drive gear scales all translation, not real spacecraft speed.':m.compressedCourse?'Fictional compressed demo rate in game distance per simulation second. Not physical craft speed. Last accepted game step: '+num(m.accepted,6)+' game km/s average.':'Actual game velocity magnitude: '+num(m.speed*1000,3)+' m/s. Last accepted movement step: '+num(m.accepted,6)+(m.acceptedCompressed?' game km/s average · fictional compressed demo.':' km/s average.')+' Simulated craft speed.');
 write(mode,(travel&&!f.route?travel+' · ':'')+phase+(f.route?' → '+routeName:'')+' · '+num(m.covered)+' km flown');saveTitle(mode,(f.route?'Course to '+f.target+' · ': '')+(f.phase||phase)+' · Recorded distance since last course engagement. Current-session manual '+num(m.manual.km)+' km; autopilot '+num(m.autopilot.km)+' km. N opens NAV measurements.');
 write(coords,'Game XYZ '+m.xyz.map(n=>num(n)).join(' / ')+' km');
 write(distance,phase+' · '+num(m.covered)+' km travelled · '+body.name+' centre '+num(m.range)+' km'+(f.route?' · ETA '+Math.ceil(Math.max(0,f.route.duration-f.route.t))+' s':''));
 if(exterior&&w.root?.dataset){w.root.dataset.astraExteriorTelemetry='true';
  // Keep the actual flight instruments available during an explicit free
  // orbit, but compact their desktop panel so it does not obscure the hull.
  // CSS alone selects fine-pointer desktop; mobile rail ownership is unchanged.
  if(w._stationExteriorMode==='orbit'&&w._stationExteriorTracking===false&&w._stationCameraRelative===true)w.root.dataset.astraInspectionCompact='true';
  else delete w.root.dataset.astraInspectionCompact;
  const panel=get('flight-telemetry');if(panel)panel.hidden=false;}
 if(w.root?.dataset&&(exterior||globalThis.document?.documentElement?.dataset?.mobileLandscape==='true')){const map=get('world-map');if(map){(w._astraExteriorAria??=new Map()).set(map,map.getAttribute('aria-label'));map.setAttribute('aria-label','Open current astronomical game chart');}write(get('radar-caption'),'SPACE CHART');}
 return true;
}
