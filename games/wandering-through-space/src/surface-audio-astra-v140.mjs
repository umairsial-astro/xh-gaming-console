// Astra's original commissioned non-musical game audio, no exterior vacuum sound.
// Routing uses actual game state, not the render camera. No measured mission audio.
import {AstraAudioPack,SILENT_CONTEXT,canPlay} from './astra-audio-pack-v120.mjs';
export {noiseBuffer} from './surface-audio-v09.mjs';
import {moonSortieActive,MOON_SORTIE} from './moon-sortie-state-v139.mjs';
import {stairLane} from './ship-access-v100.mjs';
const finite=(n,d=0)=>Number.isFinite(n)?n:d,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const SPACE_VISUAL_BOUNDARY_M=120000;
const hatchThreshold=.01;
const pos=(v)=>Number.isFinite(v)&&v>hatchThreshold;
// Access only the independent optional Moon sortie. Do not borrow stale Mars,
 // Astra or rover state for its audio. Vacuum is unconditional, regardless of mic option.
export function moonSortieAudioOptions(m,dt,{ready=true,paused=false,distanceM=0,sprint=false}={}){
 if(!moonSortieActive(m)||!ready||paused)return {paused:true};
 const s=m.planetExpedition.moonSortie,p=s.player,a=s.ship,eva=s.phase==='eva';
 const deck=s.phase==='parked'&&s.cabin?.mode==='walk';const d=(eva&&p.grounded||deck)?Math.max(0,finite(distanceM)):0;
 const stairs=eva&&p.grounded&&a.altitudeM<=.001&&a.access>=.99&&stairLane({...a,yaw:a.heading},p.x,p.z,.05);
 return {moon:true,cabinWalk:deck,paused:false,grounded:eva&&p.grounded||deck,moonHullContact:stairs||deck,moonTravelM:d,speed:eva||deck?d/Math.max(.001,finite(dt)):Math.hypot(a.vx,a.vz,a.vy),sprint:eva&&sprint,
   oxygen:clamp(finite(p.oxygen)/MOON_SORTIE.oxygenSeconds)*100,terrain:deck?'metal':stairs?'compacted':'fine',inside:!eva,flying:s.phase==='flight',
   weather:{pressurePa:0,densityKgM3:0,dust:0,gustMps:0}};
}
export function moonSortieAudioState(m,opts={}){
 const s=m.planetExpedition.moonSortie,p=s.player,a=s.ship,eva=s.phase==='eva',alive=finite(p.health)>0;
 // The game's onboard phases are treated as a sealed fictional crew compartment only
 // while access is fully stowed. No actual lunar cabin pressure/airlock model is implied.
 const cabin=!eva&&!a.accessTarget&&finite(a.access)<=.01&&(!s.cabin||finite(s.cabin.airSeconds)>0);
 const deck=s.phase==='parked'&&s.cabin?.mode==='walk';const ground=(eva&&p.grounded===true||deck)&&alive;
 const suited=!cabin, breathAllowed=suited&&alive&&finite(p.oxygen)>0;
 const context={medium:'vacuum',listener:cabin?'cabin':'suit',cabinPressurized:cabin,externalMic:false,
   groundContact:ground,hullContact:!eva||!!opts.moonHullContact,gasPath:false};
 return {context,inside:!eva,driving:false,flying:s.phase==='flight',suited,dust:false,walking:ground&&finite(opts.speed)>.15,gust:0,dustAmount:0,pressure:0,density:0,moon:true,breathAllowed,oxygenPercent:clamp(finite(p.oxygen)/MOON_SORTIE.oxygenSeconds)*100};
}
export function audioState(m={}, opts={},settings={}){
 const s=m.surface||{},carrier=m.carrierVisit,manual=m.manualSpace,space=!!m.spaceTravel,altitude=finite(manual?.positionM?.[1],finite(m.spaceTravel?.altitudeM,finite(s.flight?.altitudeM,0)));
 if(opts.paused)return {context:{...SILENT_CONTEXT},inside:false,driving:false,suited:false,dust:false,walking:false};
 if(moonSortieActive(m))return moonSortieAudioState(m,opts);
 // Space transition may still be within the illustrative thin atmosphere. No exterior wind above the visual boundary.
 const weather=opts.weather,atmosphere=!carrier&&(!space||altitude<SPACE_VISUAL_BOUNDARY_M)&&(!weather||finite(weather.pressurePa,1)>0.01);
 let room=s.interior?.kind||null,driving=!!(opts.driving||s.rover?.driving),flying=!!(opts.flying||s.flight?.piloting||space),inside=!!(opts.inside||room||driving||flying);
 let pressurized=false,hull=false,gasPath=false;
 const shipAir=s.cabins?.ship?.airSeconds,habAir=s.cabins?.hab?.airSeconds;
 if(carrier){
   inside=true;driving=false;
   // Carrier modes are fictional enclosed decks; hover exterior camera does not imply detached listener.
   pressurized=['carrier','ship-cabin','approach','securing','departing'].includes(carrier.mode);
   hull=true;
   // Carrier ship-cabin hatch opens into the pressurized dock, never an outdoor atmosphere.
   gasPath=carrier.mode==='ship-cabin'&&carrier.hatchTarget&&finite(carrier.hatch)<.99;
 }else if(driving){
   // Game rover is a driven crew cabin.
   pressurized=true;hull=true;
 }else if(flying){
   pressurized=!(Number.isFinite(shipAir)&&shipAir<=0)&&!s.access?.targetOpen&&!pos(s.access?.door);
   hull=true;
 }else if(room==='ship'||room==='hab'||inside){
   const outsideHatchOpen=room==='hab'?(!!s.habHatches?.['hab-hatch-1']||pos(s.habHatchProgress?.['hab-hatch-1'])):(!!s.access?.targetOpen||pos(s.access?.door));
   const air=room==='hab'?habAir:shipAir;
   pressurized=!outsideHatchOpen&&!(Number.isFinite(air)&&air<=0);
   hull=true;
   // When the outer hatch is closed and an inner HAB lock is operating, gas path remains enclosed.
   gasPath=room==='hab'&&pressurized&&!!s.habHatches?.['hab-hatch-2']&&finite(s.habHatchProgress?.['hab-hatch-2'])<.99;
 }
 const suited=!pressurized, grounded=!!opts.grounded&&!flying&&!driving&&!carrier;
 const dust=atmosphere&&finite(weather?.dust,0)>.18&&(hull||grounded);
 // Surface dust striking the suited body is explicitly a material-contact route, never unheard exterior air in vacuum.
 const context={medium:atmosphere?'atmosphere':'vacuum',listener:suited?'suit':'cabin',cabinPressurized:pressurized,externalMic:settings.externalMic===true,
  groundContact:grounded&&suited,hullContact:hull||dust,gasPath};
 return {context,inside,driving,flying,suited,dust,walking:grounded&&suited&&finite(opts.speed)>.15,gust:finite(weather?.gustMps),dustAmount:finite(weather?.dust),pressure:finite(weather?.pressurePa),density:Math.max(0,finite(weather?.densityKgM3,finite(weather?.pressurePa,0)*.000018))};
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
 const centers=FOOTFALL_CENTERS[terrain]||FOOTFALL_CENTERS.fine;
 return {offset:Math.max(0,centers[Math.max(0,index)%centers.length]-.13),duration:.48,rate:sprint?1.13:1,gain:sprint?.84:.66};
}
export function desiredAudio(m,opts,settings={}){
 const q=audioState(m,opts,settings),loops=new Map(),speed=finite(opts.speed),density=atmosphericGain(q),terrain=opts.terrain==='coarse'?'coarse':opts.terrain==='compacted'?'compacted':'fine';
 if(opts.paused)return {q,loops};
 if(q.suited&&q.breathAllowed!==false)loops.set(opts.sprint&&speed>.2?'suit-breath-exertion':'suit-breath-calm',.72);
 if(q.context.cabinPressurized)loops.set('cabin-ventilation',.38);
 if(q.driving&&Math.abs(speed)>.12)loops.set('rover-cabin-drive',.54);
 if(q.dust)loops.set('dust-hull-contact',.43*density*clamp((q.dustAmount-.18)/.55));
 if(q.context.medium==='atmosphere'&&q.context.externalMic)loops.set('mars-wind',.56*density*clamp(q.gust/12)* (q.context.listener==='cabin'?.72:1));
 if(q.context.gasPath)loops.set('airlock-pump',.55);
 const c=m?.surface?.interior,res=c&&m.surface?.cabins?.[c.kind];
 if(!q.moon&&q.context.cabinPressurized&&res?.powerPercent>0&&m?.surface?.machinery?.actions?.[c.kind+'/life_support/fan']>.5)loops.set('equipment-coolant-pump',.42);
 return {q,loops,terrain,stepAsset:q.walking&&!opts.cabinWalk?'footsteps-'+terrain+'-regolith':null};
}
const flags=m=>{
 if(moonSortieActive(m)){const v=m.planetExpedition.moonSortie;return {scope:'moon-sortie',hatch:!!v.ship.accessTarget,doors:v.cabin?JSON.stringify(v.cabin.doors):'',seat:v.phase==='parked'&&!v.cabin,mode:v.phase,actions:0,machineLog:-1};}
 const s=m?.surface||{},c=m?.carrierVisit;
 const doors=Object.entries(s.habHatches||{}).sort().map(([k,v])=>k+':'+Boolean(v)).join('|');
 const hatch=c?!!c.hatchTarget:!!s.access?.targetOpen;
 return {scope:'primary',hatch,doors,seat:!!(c?.seated||s.flight?.preparing),mode:String(c?.mode||s.travel?.mode||''),actions:finite(s.machinery?.attempts),machineLog:finite(s.machinery?.logs?.at?.(-1)?.time,-1)};
};
export class SurfaceAudio{
 constructor(settings,mission=null,{pack=null}={}){this.settings=settings;this.mission=mission;this.enabled=settings.sound===true&&settings.masterVolume>0;this.dead=false;this.events=0;this.cabinSound=false;this.pack=pack||new AstraAudioPack({maxCached:8,maxVoices:10});this.loops=new Map();this.pending=new Map();this.eventPending=new Map();this.walking=false;this.stepEpoch=0;this.stepAsset=null;this.stepPending=null;this.lastVolume=null;this.serial=0;this.ready=false;this.starting=null;this.gait=0;this.flags=flags(mission);this.contextKey='';this.wanted=new Map();}
 get ctx(){return this.pack.audioContext;}
 activate(){
  this.enabled=this.settings.sound===true&&this.settings.masterVolume>0;if(!this.enabled||this.dead)return;
  if(this.ready){if(this.ctx?.state==='suspended')this.pack.unlock().catch(()=>{});return;}
  if(this.starting)return;
  // unlock starts synchronously on the user gesture; never construct AudioContext before activation.
  let activation;try{activation=this.pack.unlock();}catch{return;}
  this.starting=Promise.all([activation,this.pack.init()]).then(()=>{if(this.dead)return;this.ready=true;this.applyVolume();}).catch(()=>{this.ready=false;}).finally(()=>{this.starting=null;});
 }
 applyVolume(){const v=clamp(this.settings.masterVolume/100)*.8;if(v!==this.lastVolume){this.lastVolume=v;this.pack.setVolume(v);}}
 stopLoops(){this.walking=false;this.stepEpoch++;this.stepAsset=null;this.stepPending=null;this.wanted=new Map();this.serial++;for(const v of this.loops.values())v?.stop?.(0);this.loops.clear();this.pending.clear();this.eventPending.clear();this.pack.stopAll();}
 cue(id,gain=.55,{contactEvent=false}={}){
  if(!this.ready||this.dead||!this.enabled||this.eventPending.has(id)||this.pack.audioContext?.state!=='running')return;
  let asset;try{asset=this.pack.getAsset(id);}catch{return;}
  const c=this.pack.context,context=contactEvent&&['suit','cabin'].includes(c.listener)?{...c,hullContact:true}:c;
  if(!canPlay(asset,context))return;
  const token={serial:this.serial};this.eventPending.set(id,token);
  Promise.resolve(this.pack.play(id,{loop:false,gain,contactEvent,guard:()=>!this.dead&&this.serial===token.serial})).then(v=>{if(this.dead||this.serial!==token.serial)v?.stop?.(0);}).catch(()=>{}).finally(()=>{if(this.eventPending.get(id)===token)this.eventPending.delete(id);});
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
  const mission=this.mission||opts.mission||{},next=flags(mission);
  this.enabled=this.settings.sound===true&&this.settings.masterVolume>0;
  if(next.scope!==this.flags.scope){this.stopLoops();this.contextKey='';this.flags=next;}
  if(!this.enabled||opts.paused){if(this.ready&&this.contextKey!=='paused'){this.pack.setContext(SILENT_CONTEXT);this.stopLoops();this.contextKey='paused';}this.gait=0;this.cabinSound=false;this.flags=next;return;}
  if(!this.ready||this.pack.audioContext?.state!=='running'){this.flags=next;return;}
  const {q,loops,terrain,stepAsset}=desiredAudio(mission,opts,this.settings);this.cabinSound=q.context.cabinPressurized;
  const key=JSON.stringify(q.context);if(key!==this.contextKey){this.pack.setContext(q.context);this.contextKey=key;}
  this.applyVolume();
  this.wanted=loops;
  if(stepAsset!==this.stepAsset){this.stepEpoch++;this.stepAsset=stepAsset;this.stepPending=null;this.gait=0;if(stepAsset)this.pack.load?.(stepAsset).catch(()=>{});}
  this.walking=!!stepAsset;
  for(const [id,v] of this.loops){if(!loops.has(id)||!this.pack.voices.has(v)){v?.stop?.(0);this.loops.delete(id);}}
  for(const [id,gain] of loops){if(this.loops.has(id)){this.loops.get(id).setGain?.(gain);continue;}if(this.pending.has(id))continue;const token={serial:this.serial};this.pending.set(id,token);
   Promise.resolve(this.pack.play(id,{loop:true,gain,guard:()=>!this.dead&&token.serial===this.serial&&this.pending.get(id)===token&&this.wanted.has(id)})).then(v=>{
    if(v){if(this.dead||token.serial!==this.serial||!this.wanted.has(id)||this.pending.get(id)!==token)v.stop(0);else {this.loops.set(id,v);v.setGain?.(this.wanted.get(id));}}
   }).catch(()=>{}).finally(()=>{if(this.pending.get(id)===token)this.pending.delete(id);});
  }
  // Actual game state changes trigger one-shot mechanical cues (not a repeating fake sound).
  if(next.hatch!==this.flags.hatch)this.cue(next.hatch?'hatch-unlatch':'hatch-seal');
  if(next.doors!==this.flags.doors)this.cue('hatch-unlatch',.45);
  if(next.seat&&!this.flags.seat)this.cue('cabin-seat-creak',.45);
  if(next.scope!=='moon-sortie'&&next.mode!==this.flags.mode&&this.flags.mode)this.cue('control-toggle',.44);
  if(next.actions!==this.flags.actions||next.machineLog!==this.flags.machineLog)this.cue('equipment-relay',.42);
  this.flags=next;
  if(q.walking){this.gait+=q.moon&&Number.isFinite(opts.moonTravelM)?Math.max(0,opts.moonTravelM):Math.max(0,finite(dt))*Math.max(0,finite(opts.speed));const stride=opts.sprint?1.2:.72;const advances=Math.floor(this.gait/stride);if(advances){this.events+=advances;this.gait%=stride;this.fireFootstep(terrain,opts.sprint);}}else this.gait=0;
 }
 step(){if(this.ready&&!this.dead)this.events++;}
 impact(severity=1){if(this.pack.context.medium==='atmosphere'&&this.pack.context.hullContact)this.cue('dust-hull-contact',.3+.2*clamp(severity));}
 destroy(){if(this.dead)return;this.dead=true;this.stopLoops();Promise.resolve(this.pack.dispose()).catch(()=>{});}
}
