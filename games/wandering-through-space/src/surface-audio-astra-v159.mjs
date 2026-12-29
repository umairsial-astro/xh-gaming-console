// Astra's original commissioned non-musical game audio, no exterior vacuum sound.
// Routing uses actual game state, not the render camera. No measured mission audio.
import {AstraAudioPack,SILENT_CONTEXT,canPlay} from './astra-audio-pack-v159.mjs';
export {noiseBuffer} from './surface-audio-v09.mjs';
import {astraGroundChapter,groundLanded} from './astra-ground-chapter-v226.mjs';
import {foregroundSurveyAudio,surveyAudioFlags} from './surface-survey-audio-v184.mjs';
import {gameAtmosphereWarning} from './astra-game-warning-v157.mjs';
import {moonSortieActive,MOON_SORTIE} from './moon-sortie-state-v139.mjs';
import {stairLane} from './ship-access-v100.mjs';
import {METAL_DECK_CENTERS} from '../assets/audio/foley/manifest-v143.mjs';
import carrierLayout from '../assets/carrier/astra-layout-v105.mjs';
const finite=(n,d=0)=>Number.isFinite(n)?n:d,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const SPACE_VISUAL_BOUNDARY_M=120000;
const hatchThreshold=.01;
const pos=(v)=>Number.isFinite(v)&&v>hatchThreshold;
// Access only the independent optional Moon sortie. Do not borrow stale Mars,
 // Astra or rover state for its audio. Vacuum is unconditional, regardless of mic option.
const moonCabin=s=>s?.phase==='parked'&&s.cabin?.version===1;
const deckMotion=s=>moonCabin(s)&&['walk','approaching-seat'].includes(s.cabin.mode);
export function moonSortieAudioOptions(m,dt,{ready=true,paused=false,distanceM=0,sprint=false,flightControl=null}={}){
 if(!moonSortieActive(m)||!ready||paused)return {paused:true};
 const s=m.planetExpedition.moonSortie,p=s.player,a=s.ship,eva=s.phase==='eva',deck=deckMotion(s);
 const d=(deck||eva&&p.grounded)?Math.max(0,finite(distanceM)):0;
 const stairs=eva&&p.grounded&&a.altitudeM<=.001&&a.access>=.99&&stairLane({...a,yaw:a.heading},p.x,p.z,.05);
 return {moon:true,paused:false,flightControl,grounded:eva&&p.grounded,moonDeck:deck,moonHullContact:stairs||moonCabin(s),moonTravelM:d,speed:(eva||deck)?d/Math.max(.001,finite(dt)):Math.hypot(a.vx,a.vz,a.vy),sprint:eva&&sprint,
   oxygen:clamp(finite(p.oxygen)/MOON_SORTIE.oxygenSeconds)*100,terrain:deck||stairs?'metal':'fine',inside:!eva,flying:s.phase==='flight',weather:{pressurePa:0,densityKgM3:0,dust:0,gustMps:0}};
}
export function moonSortieAudioState(m,opts={}){
 const s=m.planetExpedition.moonSortie,p=s.player,a=s.ship,eva=s.phase==='eva',alive=finite(p.health)>0;
 // Actual finite source-cabin game reserve and actual hatch progress. Seated
 // phases retain the remembered reserve. No calibrated cabin model implied.
 const air=moonCabin(s)?s.cabin.airSeconds:s.cabinRemembered?.airSeconds;
 const cabin=!eva&&finite(a.access)<=.01&&!(Number.isFinite(air)&&air<=0);
 const ground=eva&&p.grounded===true&&alive,deck=deckMotion(s)&&alive;
 const suited=!cabin, breathAllowed=suited&&alive&&finite(p.oxygen)>0;
 const contact=!!opts.moonHullContact;
 const context={medium:'vacuum',listener:cabin?'cabin':'suit',cabinPressurized:cabin,externalMic:false,
   groundContact:ground,hullContact:!eva||contact,gasPath:false};
 return {context,inside:!eva,driving:false,flying:s.phase==='flight',suited,dust:false,walking:ground&&finite(opts.speed)>.15&&!contact,deckWalking:(deck||ground&&contact)&&finite(opts.speed)>.15,gust:0,dustAmount:0,pressure:0,density:0,moon:true,breathAllowed,oxygenPercent:clamp(finite(p.oxygen)/MOON_SORTIE.oxygenSeconds)*100};
}
export function carrierDeckPosition(s){
 if(s?.seated)return null;
 if(s?.mode==='carrier'&&Number.isFinite(s.x+s.z))return {mode:s.mode,x:s.x,z:s.z};
 if(s?.mode==='ship-cabin'&&Number.isFinite(s.cabinX+s.cabinZ))return {mode:s.mode,x:s.cabinX,z:s.cabinZ};
 return null;
}
// Actual source deck zones and door flags; conservative acoustic interpretation.
// Dock and garage open to space in game art. Interior crew/control rooms are
// treated as sealed only when bulkheads interrupt the path to the dock.
export function carrierCabinSoundState(m,opts={}){
 const c=m.carrierVisit,s=m.surface||{},alive=finite(m.player?.healthPercent,100)>0,oxygen=finite(m.player?.oxygenPercent,100);
 const open=id=>!!c.doors?.[id]||finite(c.doorProgress?.[id])>.01;
 const shipClosed=finite(c.hatch)<=.01&&!c.hatchTarget&&!(Number.isFinite(s.cabins?.ship?.airSeconds)&&s.cabins.ship.airSeconds<=0)&&!(Number.isFinite(s.cabins?.ship?.powerPercent)&&s.cabins.ship.powerPercent<=0);
 let pressurized=false,zone='';
 if(c.mode==='carrier'){
  const z=carrierLayout.zones.find(q=>c.x>=q.minX&&c.x<=q.maxX&&Math.abs(c.z-(q.centerZ||0))<=q.width/2);
  zone=z?.id||'unclassified';
  const crewVac=open('Hatch_1'),transitVac=crewVac&&open('Hatch_2'),controlVac=transitVac&&open('Hatch_3');
  pressurized=zone==='crew'&&!crewVac||zone==='transit'&&!transitVac||zone==='control'&&!controlVac;
 }else if(['ship-cabin','approach','securing','departing'].includes(c.mode)){zone='ship-cabin';pressurized=shipClosed;}
 const suited=!pressurized,walking=!!carrierDeckPosition(c)&&alive&&finite(opts.deckTravelM)>0&&finite(opts.speed)>.15;
 return {context:{medium:'vacuum',listener:pressurized?'cabin':'suit',cabinPressurized:pressurized,externalMic:false,groundContact:false,hullContact:true,gasPath:false},inside:!c.mode.startsWith('hover'),driving:false,flying:!walking,suited,dust:false,walking:false,deckWalking:walking,carrier:true,zone,breathAllowed:suited&&alive&&oxygen>0,gust:0,dustAmount:0,pressure:0,density:0};
}
// Primary habitat/Surveyor local coordinates are integrated by actual collision-resolved steps.
export function primaryDeckPosition(m){
 const s=m?.surface,c=s?.interior;
 if(!c||!['hab','ship'].includes(c.kind)||s.flight?.piloting||s.flight?.preparing||s.rover?.driving||m.spaceTravel||m.carrierVisit||moonSortieActive(m)||!(m.player?.healthPercent>0)||!Number.isFinite(c.x+c.z))return null;
 return {mode:c.kind,x:c.x,z:c.z,anchor:c};
}
// Ground inspection has an actual suited avatar and measured source contact,
// unlike the read-only survey camera. Reuse original contact cues; the exterior
// microphone is explicit and the sampled local game's weather is representative.
export function galeCrewAudioState(m,opts={},settings={}){
 const base={context:{...SILENT_CONTEXT},inside:false,driving:false,flying:false,suited:false,dust:false,walking:false,deckWalking:false,carrier:true,breathAllowed:false,gust:0,dustAmount:0,pressure:0,density:0};
 const q=astraGroundChapter(m),kind=opts.galeCrewSurface,wx=opts.weather;
 if(!q?.crewXZ||!q.outside||!groundLanded(m)||m.carrierVisit?.mode!=='carrier'||m.vehicleControl?.owner!=='astra-walk'||!['ramp','terrain'].includes(kind)||!wx||![wx.pressurePa,wx.densityKgM3,wx.gustMps].every(Number.isFinite))return base;
 const alive=finite(m.player?.healthPercent)>0,oxygen=finite(m.player?.oxygenPercent),atmosphere=wx.pressurePa>.01,d=finite(opts.speed),walking=alive&&d>.15;
 const ramp=kind==='ramp',context={...SILENT_CONTEXT,medium:atmosphere?'atmosphere':'vacuum',listener:'suit',externalMic:atmosphere&&settings.externalMic===true,groundContact:!ramp&&alive,hullContact:ramp&&alive};
 return {...base,context,suited:true,walking:walking&&!ramp,deckWalking:walking&&ramp,breathAllowed:alive&&oxygen>0,gust:Math.max(0,wx.gustMps),pressure:Math.max(0,wx.pressurePa),density:Math.max(0,wx.densityKgM3)};
}
export function audioState(m={}, opts={},settings={}){
 const s=m.surface||{},carrier=m.carrierVisit,manual=m.manualSpace,space=!!m.spaceTravel,altitude=finite(manual?.positionM?.[1],finite(m.spaceTravel?.altitudeM,finite(s.flight?.altitudeM,0)));
 if(opts.paused)return {context:{...SILENT_CONTEXT},inside:false,driving:false,suited:false,dust:false,walking:false};
 if(moonSortieActive(m))return moonSortieAudioState(m,opts);
 if(astraGroundChapter(m)?.crewXZ)return galeCrewAudioState(m,opts,settings);
 if(carrier)return carrierCabinSoundState(m,opts);
 // Space transition may still be within the illustrative thin atmosphere. No exterior wind above the visual boundary.
 const weather=opts.weather,atmosphere=!carrier&&(!space||altitude<SPACE_VISUAL_BOUNDARY_M)&&(!weather||finite(weather.pressurePa,1)>0.01);
 let room=s.interior?.kind||null,driving=!!(opts.driving||s.rover?.driving),flying=!!(opts.flying||s.flight?.piloting||space),inside=!!(opts.inside||room||driving||flying);
 let pressurized=false,hull=false,gasPath=false;
 const shipAir=s.cabins?.ship?.airSeconds,habAir=s.cabins?.hab?.airSeconds;
 if(driving){
   // Game rover is a driven crew cabin.
   pressurized=true;hull=true;
 }else if(flying){
   pressurized=!(Number.isFinite(shipAir)&&shipAir<=0)&&!(Number.isFinite(s.cabins?.ship?.powerPercent)&&s.cabins.ship.powerPercent<=0)&&!s.access?.targetOpen&&!pos(s.access?.door);
   hull=true;
 }else if(room==='ship'||room==='hab'||inside){
   const outsideHatchOpen=room==='hab'?(!!s.habHatches?.['hab-hatch-1']||pos(s.habHatchProgress?.['hab-hatch-1'])):(!!s.access?.targetOpen||pos(s.access?.door));
   const air=room==='hab'?habAir:shipAir;
   pressurized=!outsideHatchOpen&&!(Number.isFinite(air)&&air<=0)&&!(Number.isFinite(s.cabins?.[room]?.powerPercent)&&s.cabins[room].powerPercent<=0);
   hull=true;
   // When the outer hatch is closed and an inner HAB lock is operating, gas path remains enclosed.
   gasPath=room==='hab'&&pressurized&&!!s.habHatches?.['hab-hatch-2']&&finite(s.habHatchProgress?.['hab-hatch-2'])<.99;
 }
 const suited=!pressurized, grounded=!!opts.grounded&&!flying&&!driving&&!carrier&&!room;
 const alive=finite(m.player?.healthPercent,100)>0,oxygen=finite(m.player?.oxygenPercent,100),deckWalking=!!primaryDeckPosition(m)&&finite(opts.deckTravelM)>0&&finite(opts.speed)>.15;
 const dust=atmosphere&&finite(weather?.dust,0)>.18&&(hull||grounded);
 // Surface dust striking the suited body is explicitly a material-contact route, never unheard exterior air in vacuum.
 const context={medium:atmosphere?'atmosphere':'vacuum',listener:suited?'suit':'cabin',cabinPressurized:pressurized,externalMic:settings.externalMic===true,
  groundContact:grounded&&suited,hullContact:hull||dust,gasPath};
 return {context,inside,driving,flying,suited,dust,walking:grounded&&suited&&alive&&finite(opts.speed)>.15,deckWalking,breathAllowed:suited&&alive&&oxygen>0,gust:finite(weather?.gustMps),dustAmount:finite(weather?.dust),pressure:finite(weather?.pressurePa),density:Math.max(0,finite(weather?.densityKgM3,finite(weather?.pressurePa,0)*.000018))};
}
// Dynamics are illustrative audio-art scaling, not calibrated Martian transmission.
export const atmosphericGain=q=>{
 if(q.context.medium!=='atmosphere')return 0;
 const densityScale=clamp(Math.sqrt(Math.max(0,q.density)/.016));
 const pressureFade=clamp((q.pressure-.01)/.5);
 return densityScale*pressureFade;
};
// Principal amplitude-onset centers measured from the ORIGINAL supplied OGG envelope.
// No new generated audio, samples remain untouched. Each game foot contact selects
// a short authored segment; exact perceptual onset/cadence remains a listening QA item.
export const FOOTFALL_CENTERS=Object.freeze({fine:[.41,1.38,2.33,3.33,4.28,5.23,6.18],coarse:[.18,1.21,2.24,3.14,4.14,5.15,6.14,7.14],compacted:[.83,1.81,2.89,3.9,4.96,5.99,7.03]});
export function stepCue(terrain='fine',index=0,sprint=false){
 if(terrain==='metal'){const i=Math.max(0,index)%METAL_DECK_CENTERS.length;return {offset:METAL_DECK_CENTERS[i]-.06,duration:.40,rate:[.97,1.02,1,.95,1.04,1.01][i],gain:.58};}
 const centers=FOOTFALL_CENTERS[terrain]||FOOTFALL_CENTERS.fine;
 return {offset:Math.max(0,centers[Math.max(0,index)%centers.length]-.13),duration:.48,rate:sprint?1.13:1,gain:sprint?.84:.66};
}
// Exact local game movement of the occupied source hovercar. No engine/
 // pressure simulation or exterior sound. Rotation is a game motion cue.
export function hoverAudioPosition(m){
 const c=m?.carrierVisit,h=c?.hover;if(!c?.mode?.startsWith('hover')||!h||![h.x,h.y,h.z,h.yaw].every(Number.isFinite))return null;
 return {mode:c.mode,x:h.x,y:h.y,z:h.z,yaw:h.yaw};
}
export function hoverAudioMotion(before,after,dt){
 if(!before||!after||before.mode!==after.mode||!Number.isFinite(dt)||dt<=0||dt>.1)return null;
 const linear=Math.hypot(after.x-before.x,after.y-before.y,after.z-before.z)/dt;
 const angular=Math.abs(Math.atan2(Math.sin(after.yaw-before.yaw),Math.cos(after.yaw-before.yaw)))/dt;
 // Reject invalid/restored jumps instead of interpreting them as machinery.
 return linear<=60&&angular<=10?{mode:after.mode,linear,angular}:null;
}
export function hoverMachineryDemand(m,opts={}){
 const c=m?.carrierVisit,h=c?.hover,v=opts.hoverMotion;
 if(opts.paused||opts.hoverSourceReady!==true||!c?.mode?.startsWith('hover')||m.vehicleControl?.owner!=='hovercar'||m.planetExpedition||!(m.player?.healthPercent>0)||!(h?.charge>0)||v?.mode!==c.mode)return 0;
 const linear=finite(v.linear),angular=finite(v.angular);
 if(linear<.05&&angular<.025)return 0;
 return clamp(Math.max(linear/6,angular/.7),.16,1)*.8;
}
// Game-owned commands only. Reuse the original internal equipment-pump loop
// as an onboard machinery-load cue, never as an exterior exhaust recording.
export function flightMachineryDemand(m,opts={}){
 if(opts.paused)return 0;
 const input=opts.flightControl||{},vertical=Math.min(1,Math.abs(finite(input.forward)));
 if(moonSortieActive(m)){
  const s=m.planetExpedition.moonSortie;
  if(s.phase!=='flight'||s.player.health<=0)return 0;
  return input.jump&&input.sprint?1:input.jump||vertical>.02?.62:0;
 }
 if(m?.player?.healthPercent<=0)return 0;
 if(m.carrierVisit){
  if(m.carrierVisit.mode?.startsWith('hover'))return hoverMachineryDemand(m,opts);
  const a=m.astraFlight;
  if(a?.active!==true||a.energyPercent<=0||m.vehicleControl?.owner!=='astra-pilot'||m.vehicleControl.bridgeAuthorized!==true||m.planetExpedition)return 0;
  // Accepted explicit manual cruise hold continues onboard machinery load without
  // a held key. Course/observation/clearance cancellation remains authoritative.
  const held=a.cruiseHold===true&&!m.astraNavigation?.route;
  return a.boost===true?1:(input.jump||vertical>.02||held ? .62 : 0);
 }
 const f=m.surface?.flight,q=m.manualSpace;
 if(!f?.piloting||f.energyPercent<=0||f.preparing||f.landing)return 0;
 if(m.spaceTravel&&q&&!q.emergency){
  if(m.vehicleControl?.owner&&m.vehicleControl.owner!=='surveyor')return 0;
  return q.boost===true&&q.throttle>0?1:clamp(finite(q.throttle),0,1)*.62;
 }
 if(m.spaceTravel)return 0;
 // Regional flight actual owner and game travel mode; no drive/EVA boost implied.
 if(m.surface.travel?.mode!=='travel')return 0;
 return input.sprint&&(input.jump||vertical>.02)?1:input.jump||vertical>.02?.62:0;
}
// Cadence follows actual suited walking motion; craft velocity, held
// controls against a wall and static camera movement cannot accelerate breath.
export function suitBreathDemand(q,opts={}){
 if(!q.suited||q.breathAllowed===false||opts.paused)return 0;
 if(!q.walking&&!q.deckWalking)return 0;
 const speed=Math.max(0,finite(opts.speed));
 return clamp(speed/2.7);
}
// Only already-defined game resource failure/warning states. No inferred
// real-world hazard, atmosphere threshold or operational engineering guidance.
const aboardAstra=m=>{
 const r=m?.vehicleControl,c=m?.carrierVisit;
 return r?.docked===true&&c?.mode==='carrier'&&!astraGroundChapter(m)?.crewXZ&&(
  r.owner==='astra-walk'||r.owner==='astra-bridge'&&r.bridgeAuthorized===true||
  r.owner==='astra-pilot'&&r.bridgeAuthorized===true&&m.astraFlight?.active===true);
};
function audibleAstraBoundary(m){
 // Same existing scene-guard warning as HUD; the grounded Gale chapter has
 // its own game chapter, never an orbital atmosphere warning.
 return aboardAstra(m)&&m.vehicleControl.owner==='astra-pilot'&&!astraGroundChapter(m)&&!!gameAtmosphereWarning(m)?.active;
}
export function gameResourceWarnings(m,opts={}){
 if(opts.paused||moonSortieActive(m)||m?.planetExpedition)return [];
 const owner=m?.vehicleControl?.owner,c=m?.carrierVisit,s=m?.surface,p=m?.player,q=m?.astraFlight,f=m?.astraNavigation;
 if(aboardAstra(m)){
  // Read the existing station practical red/amber states and HUD low-O2
  // criterion. This reports game status only, never a real hazard prediction.
  const warnings=[];
  if((Number.isFinite(q?.energyPercent)&&q.energyPercent<=0)||(Number.isFinite(p?.healthPercent)&&p.healthPercent<=0)||(Number.isFinite(p?.oxygenPercent)&&p.oxygenPercent<=0))warnings.push('astra-existing-emergency');
  if(Number.isFinite(p?.oxygenPercent)&&p.oxygenPercent<20)warnings.push('astra-existing-low-oxygen');
  if(!astraGroundChapter(m)&&f?.phase==='Clearance hold'&&f.clearanceBody)warnings.push('astra-existing-clearance-hold');
  return warnings;
 }
 if(!(p?.healthPercent>0))return [];
 if(owner==='surveyor'&&!c&&s?.flight?.piloting&&m.manualSpace?.lowReserve===true&&!m.manualSpace.emergency)return ['surveyor-existing-low-reserve'];
 if(owner==='hovercar'&&opts.hoverSourceReady===true&&c?.mode==='hover-return'&&c.hover?.charge<2)return ['hovercar-existing-depleted-return'];
 if(owner==='rover'&&!c&&s?.rover?.driving&&s.rover.chargePercent<=0)return ['rover-existing-depleted'];
 return [];
}
export function gameResourceWarning(m,opts={}){return gameResourceWarnings(m,opts)[0]??null;}
export function desiredAudio(m,opts,settings={},survey=null){
 if(survey?.active===true)return foregroundSurveyAudio(survey,settings,opts);
 const q=audioState(m,opts,settings),loops=new Map(),speed=finite(opts.speed),density=atmosphericGain(q),terrain=q.deckWalking?'metal':opts.terrain==='coarse'?'coarse':opts.terrain==='compacted'?'compacted':'fine';
 if(opts.paused)return {q,loops};
 const breathDemand=suitBreathDemand(q,opts);
 if(q.suited&&q.breathAllowed!==false)loops.set('suit-breath-calm',.17+.03*breathDemand);
 if(q.context.cabinPressurized)loops.set('cabin-ventilation',.38);
 if(q.driving&&Math.abs(speed)>.12)loops.set('rover-cabin-drive',.54);
 if(q.dust)loops.set('dust-hull-contact',.43*density*clamp((q.dustAmount-.18)/.55));
 if(q.context.medium==='atmosphere'&&q.context.externalMic)loops.set('mars-wind',.56*density*clamp(q.gust/12)* (q.context.listener==='cabin'?.72:1));
 if(q.context.gasPath)loops.set('airlock-pump',.55);
 const c=m?.surface?.interior,res=c&&m.surface?.cabins?.[c.kind];
 const load=flightMachineryDemand(m,opts);if(load>0&&q.context.hullContact)loops.set('equipment-coolant-pump',.18+.38*load);
 if(!q.moon&&!q.carrier&&q.context.cabinPressurized&&res?.powerPercent>0&&m?.surface?.machinery?.actions?.[c.kind+'/life_support/fan']>.5)loops.set('equipment-coolant-pump',.42);
 return {q,loops,terrain,breathDemand,stepAsset:q.deckWalking?'metal-deck-contact':q.walking?'footsteps-'+terrain+'-regolith':null};
}
const flags=m=>{
 if(moonSortieActive(m)){const v=m.planetExpedition.moonSortie,doors=v.cabin?.doors||v.cabinRemembered?.doors||{};return {scope:'moon-sortie',hatch:!!v.ship.accessTarget,doors:'',doorFlags:{...doors},seat:v.phase!=='eva'&&!v.cabin,mode:v.phase,actions:0,machineLog:-1};}
 if(m?.carrierVisit){const c=m.carrierVisit;return {scope:'carrier',hatch:!!c.hatchTarget,doors:'',doorFlags:{...c.doors,...Object.fromEntries(Object.entries(c.shipDoors||{}).map(([k,v])=>['ship/'+k,v]))},seat:!!c.seated,mode:c.mode,actions:0,machineLog:-1};}
 const s=m?.surface||{},c=m?.carrierVisit;
 const doors=Object.entries(s.habHatches||{}).sort().map(([k,v])=>k+':'+Boolean(v)).join('|');
 const hatch=c?!!c.hatchTarget:!!s.access?.targetOpen;
 return {scope:'primary',hatch,doors:'',doorFlags:{...Object.fromEntries(Object.entries(s.habHatches||{}).map(([k,v])=>['hab/'+k,v])),...Object.fromEntries(Object.entries(s.shipDoors||{}).map(([k,v])=>['ship/'+k,v]))},seat:!!(c?.seated||s.flight?.preparing),mode:String(c?.mode||s.travel?.mode||''),actions:finite(s.machinery?.attempts),machineLog:finite(s.machinery?.logs?.at?.(-1)?.time,-1)};
};
export class SurfaceAudio{
 constructor(settings,mission=null,{pack=null}={}){this.settings=settings;this.mission=mission;this.enabled=settings.sound===true&&settings.masterVolume>0;this.dead=false;this.events=0;this.cabinSound=false;this.pack=pack||new AstraAudioPack({maxCached:8,maxVoices:10});this.loops=new Map();this.pending=new Map();this.eventPending=new Map();this.walking=false;this.stepEpoch=0;this.stepAsset=null;this.stepPending=null;this.lastVolume=null;this.serial=0;this.ready=false;this.starting=null;this.gait=0;this.breathEffort=0;this.breathRate=1;this.flags=flags(mission);this.foregroundSurvey=null;this.contextKey='';this.wanted=new Map();this.boundaryWarningKey=null;this.resourceWarningKeys=new Set();this.warningEpoch=0;}
 get ctx(){return this.pack.audioContext;}
 setForegroundSurvey(view){
  if(this.dead)return;const next=view?.active===true?view:null;if(next===this.foregroundSurvey)return;
  // Scope transitions stop every old voice and invalidate in-flight decodes.
  // Keep this render-scene reference outside the mission/save object.
  this.foregroundSurvey=next;this.stopLoops();if(this.ready)this.pack.setContext(SILENT_CONTEXT);this.contextKey='';this.flags=next?surveyAudioFlags(next):flags(this.mission);this.gait=0;this.cabinSound=false;this.boundaryWarningKey=null;this.resourceWarningKeys.clear();this.warningEpoch++;
 }
 activate(){
  this.enabled=this.settings.sound===true&&this.settings.masterVolume>0;if(!this.enabled||this.dead)return;
  if(this.ready){if(this.ctx?.state==='suspended')this.pack.unlock().catch(()=>{});return;}
  if(this.starting)return;
  // unlock starts synchronously on the user gesture; never construct AudioContext before activation.
  let activation;try{activation=this.pack.unlock();}catch{return;}
  this.starting=Promise.all([activation,this.pack.init()]).then(()=>{if(this.dead)return;this.ready=true;this.applyVolume();}).catch(()=>{this.ready=false;}).finally(()=>{this.starting=null;});
 }
 applyVolume(){const v=clamp(this.settings.masterVolume/100)*.8;if(v!==this.lastVolume){this.lastVolume=v;this.pack.setVolume(v);}}
 stopLoops(){this.breathEffort=0;this.breathRate=1;this.walking=false;this.stepEpoch++;this.stepAsset=null;this.stepPending=null;this.wanted=new Map();this.serial++;for(const v of this.loops.values())v?.stop?.(0);this.loops.clear();this.pending.clear();this.eventPending.clear();this.pack.stopAll();}
 cue(id,gain=.55,{contactEvent=false,valid=()=>true}={}){
  if(!valid()||!this.ready||this.dead||!this.enabled||this.eventPending.has(id)||this.pack.audioContext?.state!=='running')return;
  let asset;try{asset=this.pack.getAsset(id);}catch{return;}
  const c=this.pack.context,context=contactEvent&&['suit','cabin'].includes(c.listener)?{...c,hullContact:true}:c;
  if(!canPlay(asset,context))return;
  const token={serial:this.serial};this.eventPending.set(id,token);
  Promise.resolve(this.pack.play(id,{loop:false,gain,contactEvent,guard:()=>!this.dead&&this.serial===token.serial&&valid()})).then(v=>{if(this.dead||this.serial!==token.serial)v?.stop?.(0);}).catch(()=>{}).finally(()=>{if(this.eventPending.get(id)===token)this.eventPending.delete(id);});
 }
 // Called only after the actual transaction confirms successfully stored contact.
 // Reuse the original equipment latch/click interpretation as a brief transmitted cue.
 pickupContact(){this.cue('control-toggle',.36,{contactEvent:true});}
 fireFootstep(terrain,sprint){
  if(this.stepPending||!this.stepAsset||!this.walking||!this.ready)return;
  const id=this.stepAsset,token={epoch:this.stepEpoch};this.stepPending=token;
  const guard=()=>!this.dead&&this.walking&&this.stepAsset===id&&this.stepEpoch===token.epoch;
  Promise.resolve(this.pack.play(id,{loop:false,...stepCue(terrain,this.events-1,sprint),guard})).then(v=>{if(!guard())v?.stop?.(0);}).catch(()=>{}).finally(()=>{if(this.stepPending===token)this.stepPending=null;});
 }
 update(dt,opts={}){
  if(this.dead)return;
  if(this.foregroundSurvey&&!this.foregroundSurvey.active)this.setForegroundSurvey(null);
  const mission=this.mission||opts.mission||{},next=this.foregroundSurvey?surveyAudioFlags(this.foregroundSurvey):flags(mission);
  this.enabled=this.settings.sound===true&&this.settings.masterVolume>0;
  if(next.scope!==this.flags.scope){this.stopLoops();this.contextKey='';this.flags=next;}
  if(!this.enabled||opts.paused){if(this.ready&&this.contextKey!=='paused'){this.pack.setContext(SILENT_CONTEXT);this.stopLoops();this.contextKey='paused';}this.gait=0;this.cabinSound=false;this.flags=next;return;}
  if(!this.ready||this.pack.audioContext?.state!=='running'){this.flags=next;return;}
  const {q,loops,terrain,stepAsset,breathDemand}=desiredAudio(mission,opts,this.settings,this.foregroundSurvey);this.cabinSound=q.context.cabinPressurized;
  const target=finite(breathDemand),elapsed=clamp(finite(dt),0,.25);
  this.breathEffort+=(target-this.breathEffort)*(1-Math.exp(-elapsed/(target>this.breathEffort?.85:2.6)));
  this.breathRate=1+.58*this.breathEffort;
  if(loops.has('suit-breath-calm'))loops.set('suit-breath-calm',.17+.03*this.breathEffort);

  const key=JSON.stringify(q.context);if(key!==this.contextKey){this.pack.setContext(q.context);this.contextKey=key;}
  this.applyVolume();
  this.wanted=loops;
  if(stepAsset!==this.stepAsset){this.stepEpoch++;this.stepAsset=stepAsset;this.stepPending=null;this.gait=0;if(stepAsset)this.pack.load?.(stepAsset).catch(()=>{});}
  this.walking=!!stepAsset;
  for(const [id,v] of this.loops){if(!loops.has(id)||!this.pack.voices.has(v)){v?.stop?.(0);this.loops.delete(id);}}
  for(const [id,gain] of loops){if(this.loops.has(id)){this.loops.get(id).setGain?.(gain);if(id==='suit-breath-calm')this.loops.get(id).setRate?.(this.breathRate);continue;}if(this.pending.has(id))continue;const token={serial:this.serial};this.pending.set(id,token);
   Promise.resolve(this.pack.play(id,{loop:true,gain,rate:id==='suit-breath-calm'?this.breathRate:1,guard:()=>!this.dead&&token.serial===this.serial&&this.pending.get(id)===token&&this.wanted.has(id)})).then(v=>{
    if(v){if(this.dead||token.serial!==this.serial||!this.wanted.has(id)||this.pending.get(id)!==token)v.stop(0);else {this.loops.set(id,v);v.setGain?.(this.wanted.get(id));if(id==='suit-breath-calm')v.setRate?.(this.breathRate);}}
   }).catch(()=>{}).finally(()=>{if(this.pending.get(id)===token)this.pending.delete(id);});
  }
  if(q.survey){this.flags=next;this.gait=0;return;}
  // Actual game state changes trigger one-shot mechanical cues (not a repeating fake sound).
  if(next.hatch!==this.flags.hatch)this.cue(next.hatch?'hatch-unlatch':'hatch-seal');
  if(next.doors!==this.flags.doors)this.cue('hatch-unlatch',.45);
  if(next.scope==='moon-sortie'||next.scope==='carrier'||next.scope==='primary'){
   const changes=Object.entries(next.doorFlags||{}).filter(([id,value])=>Object.hasOwn(this.flags.doorFlags||{},id)&&Boolean(value)!==Boolean(this.flags.doorFlags[id]));
   if(changes.some(([,v])=>v))this.cue('hatch-unlatch',.40);
   if(changes.some(([,v])=>!v))this.cue('hatch-seal',.40);
   if(next.seat!==this.flags.seat)this.cue('cabin-seat-creak',.45);
  }else if(next.seat&&!this.flags.seat)this.cue('cabin-seat-creak',.45);
  if(next.scope==='primary'&&next.mode!==this.flags.mode&&this.flags.mode)this.cue('control-toggle',.44);
  if(next.actions!==this.flags.actions||next.machineLog!==this.flags.machineLog)this.cue('equipment-relay',.42);
  this.flags=next;
  // The two aliases share the same original short source file. On a fresh
  // simultaneous entry choose one resource warning, never overlap/repeat it
  // when another already-active condition clears. A newer critical event
  // supersedes the old one-shot, invalidating any unfinished decode.
  const kind=audibleAstraBoundary(mission)?'astra-atmosphere-edge':null;
  const resources=gameResourceWarnings(mission,opts),newResource=resources.find(r=>!this.resourceWarningKeys.has(r));
  const newBoundary=kind&&kind!==this.boundaryWarningKey;
  this.boundaryWarningKey=kind;this.resourceWarningKeys=new Set(resources);
  if(newResource||(newBoundary&&!resources.length)){
   const epoch=++this.warningEpoch;
   for(const id of ['game-atmosphere-boundary-warning','game-resource-warning'])this.eventPending.delete(id);
   for(const voice of this.pack.voices)if(['game-atmosphere-boundary-warning','game-resource-warning'].includes(voice.asset?.id))voice.stop(0);
   if(newResource)this.cue('game-resource-warning',.72,{valid:()=>this.warningEpoch===epoch&&this.resourceWarningKeys.has(newResource)&&gameResourceWarnings(mission,opts).includes(newResource)});
   else this.cue('game-atmosphere-boundary-warning',.75,{valid:()=>this.warningEpoch===epoch&&this.boundaryWarningKey===kind&&audibleAstraBoundary(mission)});
  }
  if(q.walking||q.deckWalking){
   const d=q.moon&&Number.isFinite(opts.moonTravelM)?Math.max(0,opts.moonTravelM):q.deckWalking&&Number.isFinite(opts.deckTravelM)?Math.max(0,opts.deckTravelM):Math.max(0,finite(dt))*Math.max(0,finite(opts.speed));
   const sourceStep=finite(opts.sourceStepM),source=opts.sourceCadence===true&&sourceStep>=.24&&sourceStep<=1.1;
   // Normalized source step phase remains continuous when speed/stride changes;
   // never reinterpret a distance remainder from a legacy/non-avatar route.
   if(source!==!!this.sourceCadenceActive){this.gait=0;this.sourceCadenceActive=source;}
   const stride=source?1:sourceStep>=.45&&sourceStep<=1.1?sourceStep:q.deckWalking?.58:opts.sprint?1.2:.72;
   this.gait+=source?d/sourceStep:d;const advances=Math.floor(this.gait/stride);
   if(advances){this.events+=advances;this.gait%=stride;this.fireFootstep(terrain,source?opts.sourceSprint:opts.sprint);}
  }else{this.gait=0;this.sourceCadenceActive=false;}
 }
 step(){if(this.ready&&!this.dead)this.events++;}
 impact(severity=1){if(this.pack.context.medium==='atmosphere'&&this.pack.context.hullContact)this.cue('dust-hull-contact',.3+.2*clamp(severity));}
 destroy(){if(this.dead)return;this.dead=true;this.foregroundSurvey=null;this.stopLoops();Promise.resolve(this.pack.dispose()).catch(()=>{});}
}
