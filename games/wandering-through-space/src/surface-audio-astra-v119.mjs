// Astra's original commissioned non-musical game audio, no exterior vacuum sound.
// Routing uses actual game state, not the render camera. No measured mission audio.
import {AstraAudioPack,SILENT_CONTEXT,canPlay} from '../assets/audio/audio-pack.mjs';
export {noiseBuffer} from './surface-audio-v09.mjs';
const finite=(n,d=0)=>Number.isFinite(n)?n:d,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const SPACE_VISUAL_BOUNDARY_M=120000;
const hatchThreshold=.01;
const pos=(v)=>Number.isFinite(v)&&v>hatchThreshold;
export function audioState(m={}, opts={},settings={}){
 const s=m.surface||{},carrier=m.carrierVisit,manual=m.manualSpace,space=!!m.spaceTravel,altitude=finite(manual?.positionM?.[1],finite(m.spaceTravel?.altitudeM,finite(s.flight?.altitudeM,0)));
 if(opts.paused)return {context:{...SILENT_CONTEXT},inside:false,driving:false,suited:false,dust:false,walking:false};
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
 return {context,inside,driving,flying,suited,dust,walking:grounded&&suited&&finite(opts.speed)>.15,gust:finite(weather?.gustMps),dustAmount:finite(weather?.dust),pressure:finite(weather?.pressurePa)};
}
export function desiredAudio(m,opts,settings={}){
 const q=audioState(m,opts,settings),loops=new Map(),speed=finite(opts.speed);
 if(opts.paused)return {q,loops};
 if(q.suited)loops.set(opts.sprint&&speed>.2?'suit-breath-exertion':'suit-breath-calm',.72);
 if(q.walking){const terrain=opts.terrain==='coarse'?'coarse':opts.terrain==='compacted'?'compacted':'fine';loops.set('footsteps-'+terrain+'-regolith',opts.sprint?.84:.62);}
 if(q.context.cabinPressurized)loops.set('cabin-ventilation',.38);
 if(q.driving&&Math.abs(speed)>.12)loops.set('rover-cabin-drive',.54);
 if(q.dust)loops.set('dust-hull-contact',.36);
 if(q.context.medium==='atmosphere'&&q.context.externalMic&&q.gust>.5)loops.set('mars-wind',.48);
 if(q.context.gasPath)loops.set('airlock-pump',.55);
 const c=m?.surface?.interior,res=c&&m.surface?.cabins?.[c.kind];
 if(q.context.cabinPressurized&&res?.powerPercent>0&&m?.surface?.machinery?.actions?.[c.kind+'/life_support/fan']>.5)loops.set('equipment-coolant-pump',.42);
 return {q,loops};
}
const flags=m=>{
 const s=m?.surface||{},c=m?.carrierVisit;
 const doors=Object.entries(s.habHatches||{}).sort().map(([k,v])=>k+':'+Boolean(v)).join('|');
 const hatch=c?!!c.hatchTarget:!!s.access?.targetOpen;
 return {hatch,doors,seat:!!(c?.seated||s.flight?.preparing),mode:String(c?.mode||s.travel?.mode||''),actions:finite(s.machinery?.attempts),machineLog:finite(s.machinery?.logs?.at?.(-1)?.time,-1)};
};
export class SurfaceAudio{
 constructor(settings,mission=null,{pack=null}={}){this.settings=settings;this.mission=mission;this.enabled=settings.sound===true&&settings.masterVolume>0;this.dead=false;this.events=0;this.cabinSound=false;this.pack=pack||new AstraAudioPack({maxCached:8,maxVoices:10});this.loops=new Map();this.pending=new Map();this.eventPending=new Set();this.serial=0;this.ready=false;this.starting=null;this.gait=0;this.flags=flags(mission);this.contextKey='';this.wanted=new Map();}
 get ctx(){return this.pack.audioContext;}
 activate(){
  if(!this.enabled||this.dead)return;
  if(this.ready){if(this.ctx?.state==='suspended')this.pack.unlock().catch(()=>{});return;}
  if(this.starting)return;
  // unlock starts synchronously on the user gesture; never construct AudioContext before activation.
  let activation;try{activation=this.pack.unlock();}catch{return;}
  this.starting=Promise.all([activation,this.pack.init()]).then(()=>{if(this.dead)return;this.ready=true;this.pack.setVolume(clamp(this.settings.masterVolume/100)*.8);}).catch(()=>{this.ready=false;}).finally(()=>{this.starting=null;});
 }
 stopLoops(){this.wanted=new Map();this.serial++;for(const v of this.loops.values())v?.stop?.(0);this.loops.clear();this.pending.clear();this.eventPending.clear();this.pack.stopAll();}
 cue(id,gain=.55){
  if(!this.ready||this.dead||!this.enabled||this.eventPending.has(id)||this.pack.audioContext?.state!=='running')return;
  let asset;try{asset=this.pack.getAsset(id);}catch{return;}
  if(!canPlay(asset,this.pack.context))return;
  this.eventPending.add(id);const serial=this.serial;
  Promise.resolve(this.pack.play(id,{loop:false,gain})).then(v=>{if(this.dead||this.serial!==serial)v?.stop?.(0);}).catch(()=>{}).finally(()=>this.eventPending.delete(id));
 }
 update(dt,opts={}){
  if(this.dead)return;
  const mission=this.mission||opts.mission||{},next=flags(mission);
  if(!this.enabled||opts.paused){if(this.ready&&this.contextKey!=='paused'){this.pack.setContext(SILENT_CONTEXT);this.stopLoops();this.contextKey='paused';}this.gait=0;this.cabinSound=false;this.flags=next;return;}
  if(!this.ready||this.pack.audioContext?.state!=='running'){this.flags=next;return;}
  const {q,loops}=desiredAudio(mission,opts,this.settings);this.cabinSound=q.context.cabinPressurized;
  const key=JSON.stringify(q.context);if(key!==this.contextKey){this.pack.setContext(q.context);this.contextKey=key;}
  this.pack.setVolume(clamp(this.settings.masterVolume/100)*.8);
  this.wanted=loops;
  for(const [id,v] of this.loops){if(!loops.has(id)||!this.pack.voices.has(v)){v?.stop?.(0);this.loops.delete(id);}}
  for(const [id,gain] of loops){if(this.loops.has(id)||this.pending.has(id))continue;const token={serial:this.serial};this.pending.set(id,token);
   Promise.resolve(this.pack.play(id,{loop:true,gain})).then(v=>{
    if(v){if(this.dead||token.serial!==this.serial||!this.wanted.has(id)||this.pending.get(id)!==token)v.stop(0);else this.loops.set(id,v);}
   }).catch(()=>{}).finally(()=>{if(this.pending.get(id)===token)this.pending.delete(id);});
  }
  // Actual game state changes trigger one-shot mechanical cues (not a repeating fake sound).
  if(next.hatch!==this.flags.hatch)this.cue(next.hatch?'hatch-unlatch':'hatch-seal');
  if(next.doors!==this.flags.doors)this.cue('hatch-unlatch',.45);
  if(next.seat&&!this.flags.seat)this.cue('cabin-seat-creak',.45);
  if(next.mode!==this.flags.mode&&this.flags.mode)this.cue('control-toggle',.44);
  if(next.actions!==this.flags.actions||next.machineLog!==this.flags.machineLog)this.cue('equipment-relay',.42);
  this.flags=next;
  if(q.walking){this.gait+=Math.max(0,finite(dt))*Math.max(0,finite(opts.speed));const stride=opts.sprint?1.2:.72;const advances=Math.floor(this.gait/stride);if(advances){this.events+=advances;this.gait%=stride;}}else this.gait=0;
 }
 step(){if(this.ready&&!this.dead)this.events++;}
 impact(severity=1){if(this.pack.context.medium==='atmosphere'&&this.pack.context.hullContact)this.cue('dust-hull-contact',.3+.2*clamp(severity));}
 destroy(){if(this.dead)return;this.dead=true;this.stopLoops();Promise.resolve(this.pack.dispose()).catch(()=>{});}
}
