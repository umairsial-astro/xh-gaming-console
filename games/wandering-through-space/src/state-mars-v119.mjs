import {surveyJournal} from './survey-observation-state-v306.mjs';
import {normalizeAstraGroundChapter} from './astra-ground-chapter-v226.mjs';
import {newGameCelestialReference} from './game-celestial-reference-mode-v177.mjs';
import {SOLAR_DAY_SECONDS} from './planet-solar-time-v147.mjs';
/** Save/settings and story domain model. SI quantities and simulation state are kept separate from rendering. */
export const VERSION=1;
export const PREFIX='xh.wandering-through-space.v1';
export const SETTINGS_KEY=PREFIX+'.settings';
export const SLOT_COUNT=3;
export const DEFAULT_SETTINGS=Object.freeze({quality:'balanced',sound:true,masterVolume:65,camera:'first-person',sensitivity:1,mobileControls:'joystick',invertY:false,reducedMotion:false,externalMic:false,onlineCTX:false,motionBlur:true});
const choices={quality:['low','balanced','high'],camera:['first-person','third-person'],mobileControls:['joystick','arrows']};
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const finite=(v,d)=>typeof v==='number'&&Number.isFinite(v)?v:d;
export function normalizeSettings(value){
 const v=value&&typeof value==='object'?value:{};
 return {quality:choices.quality.includes(v.quality)?v.quality:DEFAULT_SETTINGS.quality,
 sound:typeof v.sound==='boolean'?v.sound:DEFAULT_SETTINGS.sound,
 masterVolume:Math.round(clamp(finite(v.masterVolume,65),0,100)),
 camera:choices.camera.includes(v.camera)?v.camera:DEFAULT_SETTINGS.camera,
 sensitivity:clamp(finite(v.sensitivity,1),.25,3),mobileControls:choices.mobileControls.includes(v.mobileControls)?v.mobileControls:DEFAULT_SETTINGS.mobileControls,
 invertY:v.invertY===true,reducedMotion:v.reducedMotion===true,externalMic:v.externalMic===true,onlineCTX:v.onlineCTX===true,motionBlur:v.motionBlur!==false};
}
export const STORY=Object.freeze([
 {id:'departure',chapter:'01 / Departure',title:'Beyond Earth',text:'Earth fades into the sunlight behind Surveyor. Your mission is simple: chart unvisited regions using an experimental civilian research craft. You carry a small habitat kit, scientific instruments and a supply of life-support consumables.',telemetry:'Mission status · Departure nominal',art:'earth'},
 {id:'anomaly',chapter:'02 / The anomaly',title:'The sky goes wrong',text:'A navigation fault erases the expected star fixes. Surveyor enters the vicinity of a black hole; the field bends the surrounding light, and your instruments disagree on position. The drive surges into an unexplained, fictional displacement before reaching the event horizon.',telemetry:'Navigation · Lost · Experimental drive anomaly',art:'hole'},
 {id:'landing',chapter:'03 / Awakening',title:'No signal from home',text:'Emergency systems guide the damaged research ship toward Mars, near Gale crater. It comes to rest against a ridge. Your radio returns only static. Your first task is survival: inspect the hull, establish shelter, and ration your supplies while you work toward a way home.',telemetry:'Location · Mars / Gale region · Sol 1',art:'surface'}
]);
export function makeMission(now=new Date().toISOString()){
 return {version:VERSION,id:'mission-'+now,createdAt:now,celestialReference:newGameCelestialReference(now),savedAt:null,phase:'prologue',chapter:0,worldId:'unknown-world-01',solIndex:1,elapsedSimulationSeconds:0,
 player:{positionM:[0,0,0],yawRad:0,pitchRad:0,bodyYawRad:0,stance:'stand',healthPercent:100,suitPercent:100,helmetPercent:100,oxygenPercent:100},
 vehicle:{id:'surveyor',conditionPercent:37},hab:{deployed:false},inventory:[],markers:[],
 worldDisplayName:'Mars',dataModel:'mars-source-gale-game-start',simulationReady:false};
}
const percent=v=>clamp(finite(v,0),0,100);
export function normalizeMission(data){
 if(!data||data.version!==VERSION||typeof data.id!=='string'||typeof data.createdAt!=='string'||!Number.isFinite(Date.parse(data.createdAt)))return null;
 if(!['prologue','crash-site','surface','hab','ship','space'].includes(data.phase))return null;
 const p=data.player;if(!p||!Array.isArray(p.positionM)||p.positionM.length!==3||!p.positionM.every(Number.isFinite))return null;
 const ground=data.astraGroundChapter===undefined?null:normalizeAstraGroundChapter(data.astraGroundChapter);if(data.astraGroundChapter!==undefined||data.startMode==='astra-ground-inspection'){if(!ground||data.startMode!=='astra-ground-inspection'||data.phase!=='space'||data.spaceTravel?.phase!=='orbit'||!['carrier','ship-cabin'].includes(data.carrierVisit?.mode)||data.astraNavigation?.route||data.planetExpedition)return null;}
 return {...data,...(ground?{astraGroundChapter:ground}:{}),phase:data.phase,chapter:Math.round(clamp(finite(data.chapter,0),0,STORY.length-1)),
 solIndex:1+Math.floor(Math.max(0,finite(data.elapsedSimulationSeconds,0))/SOLAR_DAY_SECONDS.mars),elapsedSimulationSeconds:Math.max(0,finite(data.elapsedSimulationSeconds,0)),
 player:{...p,positionM:[...p.positionM],yawRad:finite(p.yawRad,0),pitchRad:finite(p.pitchRad,0),bodyYawRad:finite(p.bodyYawRad,finite(p.yawRad,0)),stance:['stand','crouch','prone'].includes(p.stance)?p.stance:'stand',healthPercent:percent(p.healthPercent),suitPercent:percent(p.suitPercent),helmetPercent:percent(p.helmetPercent),oxygenPercent:percent(p.oxygenPercent)},
 inventory:Array.isArray(data.inventory)?data.inventory:[],markers:Array.isArray(data.markers)?data.markers:[],...(data.surveyObservations===undefined?{}:{surveyObservations:surveyJournal(data)})};
}
const slotKey=i=>Number.isInteger(i)&&i>=1&&i<=SLOT_COUNT?PREFIX+'.slot.'+i:null;
export function readSettings(storage){try{return normalizeSettings(JSON.parse(storage.getItem(SETTINGS_KEY)||'null'));}catch{return normalizeSettings(null);}}
export function saveSettings(storage,value){const s=normalizeSettings(value);try{storage.setItem(SETTINGS_KEY,JSON.stringify(s));return {ok:true,value:s};}catch{return{ok:false,value:s,error:'Local storage is unavailable. Changes apply for this session only.'};}}
export function loadSlot(storage,index){const k=slotKey(index);if(!k)return {ok:false,error:'Invalid save slot.'};try{const raw=storage.getItem(k);if(!raw)return {ok:true,mission:null};const mission=normalizeMission(JSON.parse(raw));return mission?{ok:true,mission}:{ok:false,error:'Save is damaged or from an incompatible game version.'};}catch{return {ok:false,error:'This save could not be read.'};}}
export function listSlots(storage){return Array.from({length:SLOT_COUNT},(_,i)=>({index:i+1,...loadSlot(storage,i+1)}));}
export function saveSlot(storage,index,mission,{overwrite=false,now=new Date().toISOString()}={}){
 const key=slotKey(index),safe=normalizeMission(mission);if(!key||!safe)return{ok:false,error:'Invalid save slot or mission.'};
 const prior=loadSlot(storage,index);if(!prior.ok&&!overwrite)return{ok:false,error:'This slot could not be read. Choose another slot.'};
 if(prior.mission&&!overwrite)return{ok:false,error:'This slot has a saved mission. Confirm replacement first.'};
 const stamped={...safe,savedAt:now};try{storage.setItem(key,JSON.stringify(stamped));return{ok:true,mission:stamped};}catch{return{ok:false,error:'Unable to save locally. Your current mission is still running.'};}
}

