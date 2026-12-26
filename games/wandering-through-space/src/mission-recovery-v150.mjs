// Explicit reload recovery is session-local and never touches the saved-game slots.
import {normalizeMission} from './state-mars-v119.mjs';
const KEY='wts.surface-recovery-v150',TTL=30*60*1000;
export function captureMissionRecovery(storage,mission,resumeInMemory,now=Date.now()){
 try{const safe=normalizeMission(mission);if(!safe)return false;const data=JSON.stringify({schema:1,at:now,mission:safe,resumeInMemory:!!resumeInMemory});storage.setItem(KEY,data);return storage.getItem(KEY)===data;}catch{return false;}
}
export function readMissionRecovery(storage,now=Date.now()){
 try{const record=JSON.parse(storage.getItem(KEY)||'null');if(record?.schema!==1||!Number.isFinite(record.at)||now-record.at>TTL||record.at>now+1000){storage.removeItem(KEY);return null;}const m=normalizeMission(record.mission);if(!m){storage.removeItem(KEY);return null;}return {mission:m,resumeInMemory:record.resumeInMemory===true};}catch{return null;}
}
export function clearMissionRecovery(storage){try{storage.removeItem(KEY);}catch{}}
