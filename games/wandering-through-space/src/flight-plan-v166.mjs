import {noteAcceptedGameMotion} from './game-flight-measurements-v193.mjs';
// Flight computer settings are game controls. Warp scales simulated distance
// per second and is not an implementation of any physical warp theory.
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const numeric=v=>typeof v==='number'?v:typeof v==='string'?Number(v):NaN;
export function settings(options={}){
 const speed=numeric(options?.speed??0);
 const scale=options?.pace==='scale';
 const warp=scale?1:numeric(options?.warp??1);
 const rawAltitude=options?.arrivalAltitudeKm;
 const arrivalAltitudeKm=rawAltitude==null||rawAltitude===''?null:numeric(rawAltitude);
 const valid=(!scale&&speed===0||speed>=1&&speed<=299792)&&warp>=1&&warp<=1e9&&(arrivalAltitudeKm===null||Number.isFinite(arrivalAltitudeKm)&&arrivalAltitudeKm>=1.5&&arrivalAltitudeKm<=1e9);
 return {speed,warp,valid,limitKms:speed*warp,arrivalAltitudeKm};
}
// New scale-paced drafts are explicit. Existing saves retain their recorded
// speed/warp and legacy Auto remains available only in the chosen demo UI.
export const DEFAULT_GAME_SPEED_KMS=300;
export function coursePaceLabel({speed=0,warp=1,valid=true}={}){
 if(!valid)return 'PACE · INVALID INPUT';
 return speed>0&&warp===1?'GAME-SCALE '+speed.toLocaleString('en')+' KM/S':speed>0?'DEMO '+speed.toLocaleString('en')+' KM/S ×'+warp.toLocaleString('en'):'DEMO AUTO ×'+warp.toLocaleString('en');
}
// A pace value belongs to either an engaged course, a proposed course or
// retained settings from earlier motion. A fresh station has no active course.
// Do not change the saved legacy speed/warp or arrival history.
export function courseDisplayPaceLabel(f,selectedId,plan){
 const label=coursePaceLabel(plan);
 if(f?.route&&f.target===selectedId)return label;
 if(f?.lock===selectedId&&f.target===selectedId)
  return f.coveredKm>0?'STORED '+label:'NO ACTIVE COURSE';
 return 'DRAFT '+label;
}
export function arrivalOffset(position,p,radiusKm,altitudeKm=null){
 const d=distance(position,p),r=altitudeKm==null?3.8*radiusKm:radiusKm+altitudeKm;
 return d?p.map((v,i)=>(position[i]-v)*r/d):[0,0,r];
}
export function flightDuration(km,{limitKms,warp}){
 if(limitKms)return km/limitKms;
 // Preserve the original Auto schedule at 1×. Allow at least one
 // rendering interval for boosted Auto, even on a short trip.
 return Math.max(.15,Math.min(32,4+2*Math.log10(1+km/1000))/warp);
}

export function flightPlan(f,body,p,options={}){
 const selected=f.target===body.id;
 const route=selected&&f.route;
 const held=selected&&f.lock===body.id;
 const config=settings(route||held?f:options);
 const offset=route?.approach||arrivalOffset(f.position,p,body.radiusKm,config.arrivalAltitudeKm);
 const end=held?f.position:p.map((n,i)=>n+offset[i]);
 const via=route?.via;
 const remainingKm=via?distance(f.position,via)+distance(via,end):distance(f.position,end);
 const etaSeconds=held?0:!config.valid?NaN:route?route.duration-route.t:flightDuration(remainingKm,config);
 return {...config,remainingKm,coveredKm:f.coveredKm??0,etaSeconds,
  position:f.position,end,via,track:f.track||[route?.start||f.position]};
}

export function etaLabel(seconds){
 if(!Number.isFinite(seconds)||seconds<0)return '—';
 const t=Math.ceil(seconds);
 if(t<60)return t+'s';
 if(t<3600)return Math.floor(t/60)+'m '+t%60+'s';
 if(t<86400)return Math.floor(t/3600)+'h '+Math.floor(t/60)%60+'m';
 if(t<31557600)return Math.floor(t/86400)+'d '+Math.floor(t/3600)%24+'h';
 return (t/31557600).toLocaleString('en',{maximumFractionDigits:2})+' yr';
}

// Keep corners, suppress straight-line samples, and bound each save slot.
export function recordMotion(f,start,end,seconds,mode){
 const step=distance(start,end);
 noteAcceptedGameMotion(f,step,seconds,mode);
 if(!step)return;
 f.coveredKm=(f.coveredKm??0)+step;
 const track=f.track??=[start.slice()];
 if(track.length>1){
  const a=track.at(-2),b=track.at(-1);
  // Replace the prior endpoint if both legs run in the same direction.
  const l=distance(a,b),dot=(b[0]-a[0])*(end[0]-b[0])+
   (b[1]-a[1])*(end[1]-b[1])+(b[2]-a[2])*(end[2]-b[2]);
  if(dot>=.99999*l*step)track.pop();
 }
 if(track.length===64)track.splice(1,1);
 track.push(end.slice());
}

// Orthographic view in the two axes of greatest extent. Draw sampled flight
// in solid cyan and projected legs in dashed gold. Both use the same scale.
export function drawTrajectory(ctx,plan,{physicalDisplay=false}={}){
 if(!ctx)return;
 const {width:w,height:h}=ctx.canvas;
 const {track,position,via,end}=plan;
 const future=via?[position,via,end]:[position,end];
 const points=track.concat(future);
 const axes=[0,1,2].map(i=>{
  const a=points.map(v=>v[i]),min=Math.min(...a),max=Math.max(...a);
  return {i,mid:(min+max)/2,extent:max-min};
 }).sort((a,b)=>b.extent-a.extent);
 const [x,y]=axes;
 const r=Math.max(2,Math.min(w,h)*.045);
 const scale=Math.min((w-r*6)/Math.max(x.extent,1e-6),(h-r*6)/Math.max(y.extent,1e-6));
 const plot=p=>[w/2+(p[x.i]-x.mid)*scale,h/2-(p[y.i]-y.mid)*scale];
 ctx.save();
 ctx.clearRect(0,0,w,h);
 // Physical 512px instrument maps are projected to fewer screen pixels in
 // compatibility mode. A stronger grid survives source-texel sampling without
 // increasing the raster budget or changing the projected path coordinates.
 ctx.strokeStyle=physicalDisplay?'#39566b':'#29435a';ctx.lineWidth=physicalDisplay?2.5:1;ctx.beginPath();
 for(let i=1;i<8;i++){ctx.moveTo(i*w/8,0);ctx.lineTo(i*w/8,h);}
 for(let i=1;i<4;i++){ctx.moveTo(0,i*h/4);ctx.lineTo(w,i*h/4);}
 ctx.stroke();
 function line(path,color){
  ctx.beginPath();ctx.moveTo(...plot(path[0]));
  for(let i=1;i<path.length;i++)ctx.lineTo(...plot(path[i]));
  ctx.strokeStyle=color;ctx.lineWidth=Math.max(physicalDisplay?3:1,r*.48);ctx.stroke();
 }
 line(track,'#77d6ff');
 ctx.setLineDash([r*1.4,r]);line(future,'#ffdb7b');ctx.setLineDash([]);
 ctx.beginPath();ctx.arc(...plot(end),r*1.65,0,Math.PI*2);ctx.stroke();
 ctx.fillStyle='#d9f6ff';
 ctx.beginPath();ctx.arc(...plot(position),r,0,Math.PI*2);ctx.fill();
 ctx.restore();
}
