import {habSolarStatus,installHabSolar,toggleHabSolar} from './hab-solar-state-v139.mjs';
import META from '../assets/machinery/machine-meta-v113.mjs';
import {equipmentState} from './equipment-state-v110.mjs';
import {repairEquipment} from './atmosphere-survival-v100.mjs';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),num=(v,d)=>Number.isFinite(v)?v:d;
export const MACHINE_NAMES={analysis:'Sample archive and analysis',charger:'Power-module charger',communications:'Communications console',electrical:'Electrical diagnostics',environment:'Environmental station',life_support:'Life support and oxygen station',maintenance:'Maintenance workshop',medical:'Medical station'};
const make=(id,x,z,yaw)=>{const [w,,d]=META[id].lods.high.size;const side=Math.abs(Math.sin(yaw))>.5;return {id,x,z,yaw,w:side?d:w,d:side?w:d}};
export const HAB_MACHINES=[make('life_support',-28.85,-2.47,0),make('electrical',-27.05,-2.5,0),make('charger',-23.05,-2.49,0),make('maintenance',-17.15,-2.46,0),make('environment',-11.12,-2.46,0),make('analysis',-11.03,2.46,Math.PI),make('medical',-5.02,-2.46,0),make('communications',-4.94,2.46,Math.PI)];
export const SHIP_MACHINES=[{...make('electrical',-1.17,-.82,Math.PI/2),replaces:'diagnostics'}, {...make('communications',1.18,-.83,-Math.PI/2),replaces:'science'},{...make('life_support',1.10,1.3,-Math.PI/2),replaces:'ship-oxygen'}];
export const machinesFor=k=>k==='hab'?HAB_MACHINES:k==='ship'?SHIP_MACHINES:[];
function rec(v){return v&&typeof v==='object'?v:{};}
export function initMachinery(m){
 const s=m.surface,old=rec(s.machinery),a=rec(old.actions),f=rec(old.filters),logs=Array.isArray(old.logs)?old.logs.filter(v=>typeof v?.text==='string'&&v.text.length<300&&Number.isFinite(v.time)).slice(-12):[],samples=Array.isArray(old.samples)?old.samples.filter(v=>typeof v?.id==='string'&&[v.x,v.z,v.elevationM,v.temperatureK,v.pressurePa,v.slope].every(Number.isFinite)).slice(0,6).map(v=>({...v,analyzed:v.analyzed===true})):[];
 const a2={};for(const k of ['hab','ship'])for(const p of machinesFor(k))for(const name of Object.keys(META[p.id].moving))a2[k+'/'+p.id+'/'+name]=clamp(num(a[k+'/'+p.id+'/'+name],0),0,1);
 return s.machinery={version:1,actions:a2,filters:{hab:clamp(Math.trunc(num(f.hab,2)),0,2),ship:clamp(Math.trunc(num(f.ship,1)),0,1)},batteryPercent:clamp(num(old.batteryPercent,25),0,100),samples,sampleCount:clamp(Math.trunc(num(old.sampleCount,samples.length)),samples.length,6),attempts:clamp(Math.trunc(num(old.attempts,0)),0,999),logs};
}
function state(m){return m.surface.machinery?.version===1?m.surface.machinery:initMachinery(m);}
const hit=(r,x,z,pad)=>Math.abs(x-r.x)<r.w/2+pad&&Math.abs(z-r.z)<r.d/2+pad;
export function machineWalk(kind,x,z,pad=.28,actions={}){return machinesFor(kind).every(r=>{const dx=x-r.x,dz=z-r.z,a=dx*Math.cos(r.yaw)-dz*Math.sin(r.yaw),b=dx*Math.sin(r.yaw)+dz*Math.cos(r.yaw),meta=META[r.id],lo=meta.lods.high.min,hi=meta.lods.high.max;let sweep=0;for(const [name,v] of Object.entries(meta.moving)){if((actions[kind+'/'+r.id+'/'+name]||0)>.01)sweep=Math.max(sweep,name==='Drawer'?v.slideMetres:name==='Guard'||name==='Retainer'?.36:.08);}return !(a>lo[0]-pad&&a<hi[0]+pad&&b>lo[2]-pad&&b<hi[2]+sweep+pad);});}
export function machineNear(c,r){
 if(!c||!r)return false;
 const dx=c.x-r.x,dz=c.z-r.z,localX=dx*Math.cos(r.yaw)-dz*Math.sin(r.yaw),localZ=dx*Math.sin(r.yaw)+dz*Math.cos(r.yaw);
 const meta=META[r.id],front=meta.lods.high.max[2];return localZ>=front+.23&&localZ<=front+1.0&&Math.abs(localX)<=meta.lods.high.size[0]/2+.30;
}
export function machineTarget(c){return machinesFor(c?.kind).filter(r=>machineNear(c,r)).sort((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)-Math.hypot(b.x-c.x,b.z-c.z))[0]?.id||null;}
function log(m,text){state(m).logs.push({time:m.elapsedSimulationSeconds,text});state(m).logs=state(m).logs.slice(-12);return{ok:true,message:text};}
function fail(message){return{ok:false,message};}
function pay(cab,amount){if(cab.powerPercent<amount)return false;cab.powerPercent=clamp(cab.powerPercent-amount,0,100);return true;}
export function canCollectSample(m){const s=m.surface,p=m.player;return !m.spaceTravel&&!m.carrierVisit&&!s.interior&&!s.rover?.driving&&!s.flight?.piloting&&s.grounded&&p.healthPercent>0&&state(m).sampleCount<6;}
export function collectSample(m,{terrainHeight,weather}){
 if(!canCollectSample(m))return fail('Stop on the surface with a spare sample canister');
 const e=state(m),[x,,z]=m.player.positionM,elevationM=terrainHeight(x,z),dx=terrainHeight(x+.5,z)-terrainHeight(x-.5,z),dz=terrainHeight(x,z+.5)-terrainHeight(x,z-.5),slope=Math.atan(Math.hypot(dx,dz))*180/Math.PI;
 if(![elevationM,slope,weather.temperatureK,weather.pressurePa].every(Number.isFinite))return fail('Local modeled data unavailable');
 if(e.samples.some(s=>Math.hypot(s.x-x,s.z-z)<1))return fail('Sample already recorded within 1 m');
 e.sampleCount++;e.samples.push({id:'field-'+e.sampleCount,x,z,elevationM,slope,temperatureK:weather.temperatureK,pressurePa:weather.pressurePa,analyzed:false});
 return log(m,'Collected fictional field sample '+e.sampleCount+' / 6 · no measured composition');
}
export function machineAction(m,id,action,{weather={},habSite={x:13,z:-12}}={}){
 const s=m.surface,c=s.interior,p=m.player,e=state(m);if(!c||m.spaceTravel||m.carrierVisit||s.flight?.piloting||s.rover?.driving||p.healthPercent<=0||machineTarget(c)!==id)return fail('Approach the machine operator face first');
 const cab=s.cabins[c.kind],eq=equipmentState(m);
 if(action.startsWith('move:')){
  const name=action.slice(5),spec=META[id].moving[name];if(!spec)return fail('Unknown authored mechanism');
  const r=machinesFor(c.kind).find(x=>x.id===id),dx=c.x-r.x,dz=c.z-r.z,localZ=dx*Math.sin(r.yaw)+dz*Math.cos(r.yaw),front=META[id].lods.high.max[2];
  if(localZ<front+.52&&['Drawer','Guard','Retainer','Lid'].includes(name))return fail('Step back from the moving part');
  const key=c.kind+'/'+id+'/'+name;e.actions[key]=e.actions[key]>.5?0:1;return log(m,name+(e.actions[key]?' opening':' closing'));
 }
 if(action==='status')return log(m,MACHINE_NAMES[id]+' · power '+cab.powerPercent.toFixed(1)+'% · air '+(cab.airSeconds/3600).toFixed(2)+' game h');
 if(id==='electrical'&&c.kind==='hab'&&action==='solar-install'){const r=installHabSolar(m);return r.ok?log(m,r.message):r;}
 if(id==='electrical'&&c.kind==='hab'&&action==='solar-toggle'){const r=toggleHabSolar(m);return r.ok?log(m,r.message):r;}
 if(id==='electrical'&&action==='diagnose'){if(!pay(cab,.2))return fail('Insufficient cabin power');return log(m,'Electrical self-check complete · reserve '+cab.powerPercent.toFixed(1)+'% · fictional system');}
 if(id==='life_support'&&action==='refill'){const pool=c.kind==='hab'?s:cab,key=c.kind==='hab'?'oxygenReserveSeconds':'oxygenSeconds',amount=Math.min(pool[key],(100-p.oxygenPercent)*21600/100);if(amount<=.01)return fail('No refill needed or reserve empty');pool[key]-=amount;p.oxygenPercent=clamp(p.oxygenPercent+amount/21600*100,0,100);return log(m,'Suit oxygen replenished from finite reserve');}
 if(id==='life_support'&&action==='filter'){if(e.filters[c.kind]<1)return fail('Filter cartridges exhausted');if(!pay(cab,.3))return fail('Insufficient cabin power');e.filters[c.kind]--;return log(m,'Fictional filter service logged · '+e.filters[c.kind]+' cartridges left · air not created');}
 if(id==='medical'&&action==='treat'){if(p.healthPercent>=100)return fail('Health already nominal');if(eq.medStock[c.kind]<1)return fail('Medical supplies depleted');if(!pay(cab,.3))return fail('Insufficient cabin power');eq.medStock[c.kind]--;p.healthPercent=clamp(p.healthPercent+12,0,100);return log(m,'Fictional medical treatment · one finite first aid kit consumed');}
 if(id==='maintenance'&&action==='repair'){if(cab.powerPercent<.3)return fail('Insufficient cabin power');const r=repairEquipment(m);if(!r.ok)return fail(r.message);pay(cab,.3);return log(m,r.message);}
 if(id==='charger'&&action==='charge'){let amount=Math.min(100-e.batteryPercent,cab.powerPercent*4,20);if(amount<.01)return fail('Module full or insufficient cabin power');pay(cab,amount/4);e.batteryPercent+=amount;return log(m,'Portable module charged to '+e.batteryPercent.toFixed(1)+'% · cabin reserve reduced');}
 if(id==='charger'&&action==='rover'){const r=s.rover;if(!r||r.driving||Math.hypot(r.x-habSite.x,r.z-habSite.z)>12)return fail('Park rover within 12 m of the habitat entrance');let amount=Math.min(100-r.chargePercent,cab.powerPercent*2,10);if(amount<.01)return fail('Rover full or cabin reserve empty');pay(cab,amount/2);r.chargePercent+=amount;return log(m,'Fictional local rover top-up · '+r.chargePercent.toFixed(1)+'%');}
 if(id==='communications'&&action==='signal'){if(!pay(cab,.4))return fail('Insufficient cabin power');e.attempts++;return log(m,'Simulated distress signal '+e.attempts+' · no reply; location unknown');}
 if(id==='environment'&&action==='record'){if(![weather.temperatureK,weather.pressurePa,weather.windMps].every(Number.isFinite))return fail('Modeled weather unavailable');if(!pay(cab,.15))return fail('Insufficient cabin power');return log(m,'Model observation · '+Math.round(weather.temperatureK)+' K · '+Math.round(weather.pressurePa)+' Pa · '+weather.windMps.toFixed(1)+' m/s');}
 if(id==='analysis'&&action==='analyze'){const a=e.samples.find(v=>!v.analyzed);if(!a)return fail('Collect a field sample before analysis');if(!pay(cab,.5))return fail('Insufficient cabin power');a.analyzed=true;return log(m,a.id+' · archive '+a.elevationM.toFixed(2)+' m elevation · '+a.slope.toFixed(1)+'° modeled slope · '+Math.round(a.temperatureK)+' K · composition unmeasured');}
 return fail('Action unavailable');
}
export function machineButtons(id,kind,m){const a={electrical:['diagnose'],life_support:['refill','filter'],medical:['treat'],maintenance:['repair'],charger:['charge','rover'],communications:['signal'],environment:['record'],analysis:['analyze']};return ['status',...(a[id]||[]),...(id==='electrical'&&kind==='hab'&&m?[habSolarStatus(m).installed?'solar-toggle':'solar-install']:[]),...Object.keys(META[id]?.moving||{}).map(n=>'move:'+n)];}
export function machineLines(m,kind,id,weather={}){
 const e=state(m),c=m.surface.cabins[kind],p=m.player;
 if(id==='environment')return ['LOCAL / MODEL',Number.isFinite(weather.temperatureK)?Math.round(weather.temperatureK)+' K':'— K',Number.isFinite(weather.pressurePa)?Math.round(weather.pressurePa)+' Pa':'— Pa'];
 if(id==='communications')return ['SIM / NO REPLY','ATTEMPTS '+e.attempts,'UNKNOWN ANCHOR'];
 if(id==='analysis')return ['SAMPLE ARCHIVE',e.samples.filter(x=>x.analyzed).length+'/'+e.sampleCount+' LOGGED','NO COMPOSITION'];
 if(id==='electrical')return ['CABIN POWER',c.powerPercent.toFixed(1)+'%',kind==='hab'?'SOLAR '+habSolarStatus(m).mode:'MODEL RESERVE'];
 if(id==='life_support')return ['CABIN AIR',(c.airSeconds/3600).toFixed(2)+' h','SUIT O₂ '+Math.round(p.oxygenPercent)+'%'];
 if(id==='medical')return ['CREW HEALTH',Math.round(p.healthPercent)+'%','STOCK '+equipmentState(m).medStock[kind]];
 return [MACHINE_NAMES[id].toUpperCase(),'MODEL STATION','READY'];
}
