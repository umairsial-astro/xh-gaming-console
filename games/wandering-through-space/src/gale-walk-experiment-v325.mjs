// Two physically visited stops on the existing independent NASA/USGS Gale
// inner crop only. This optional temporary field exercise is not a live sensor,
// flight waypoint, mission journal, route, inventory operation or saved state.
import {arrivedSurveyBody} from './planet-survey-authorization-v171.mjs';
import {GALE_SOURCE,GALE_SURVEY_DATUM_M} from './gale-survey-source-v218.mjs';
const finite=Number.isFinite,states=new WeakMap(),mounts=new WeakMap();
const within=(b,x,z)=>b&&x>=b.min.x&&x<=b.max.x&&z>=b.min.z&&z<=b.max.z;
function viable(v){
 const f=v?.field,mesh=v?.root?.children?.[0];
 return v?.active===true&&v.id==='mars'&&v.measured===true&&!v.groundEntry&&f?.measuredSourceValidated===true&&f.siteName===GALE_SOURCE.name&&
 f.sourceEpoch==='MSL Gale merged v3 historical orbital mosaics'&&f.sourceSpacingM===2&&[2,4].includes(f.displaySpacingM)&&
 mesh?.name==='GALE_REGISTERED_USGS'&&!!mesh.geometry?.boundingBox&&typeof f.geoAt==='function'&&typeof f.heightAt==='function';
}
const authorized=w=>!w?.disposed&&w.overlay==='map'&&!w.atlasBridge?.active&&viable(w.planetSurface)&&arrivedSurveyBody(w.m?.astraNavigation,'mars');
const state=v=>{let s=states.get(v);if(!s){s={a:null,b:null};states.set(v,s);}return s;};
export function galeWalkReading(v){
 if(!viable(v))return null;const f=v.field,p=v.position,b=v.root.children[0].geometry.boundingBox;
 if(!p||![p.x,p.y,p.z,v.velocityY].every(finite)||!within(b,p.x,p.z)||!within(f.localBounds||f.bounds,p.x,p.z)||Math.abs(v.velocityY)>.05)return null;
 const y=f.heightAt(p.x,p.z),geo=f.geoAt(p.x,p.z);
 if(![y,geo?.elevationM,geo?.latitudeDeg,geo?.longitudeDeg].every(finite)||Math.abs(y-p.y)>.035||Math.abs(geo.elevationM-(GALE_SURVEY_DATUM_M+y))>1e-6)return null;
 return {x:p.x,z:p.z,y,latitudeDeg:geo.latitudeDeg,longitudeDeg:geo.longitudeDeg};
}
export function galeWalkModel(w){
 if(!authorized(w))return null;const v=w.planetSurface,s=state(v),reading=galeWalkReading(v),minimumM=Math.max(12,3*v.field.displaySpacingM);
 const distanceM=s.a&&s.b?Math.hypot(s.b.x-s.a.x,s.b.z-s.a.z):null,changeM=s.a&&s.b?s.b.y-s.a.y:null,rangeM=s.a&&reading?Math.hypot(reading.x-s.a.x,reading.z-s.a.z):null;
 return {a:s.a,b:s.b,reading,minimumM,distanceM,changeM,rangeM,strideM:v.field.displaySpacingM};
}
export function recordGaleWalkStop(w){
 const model=galeWalkModel(w);if(!model?.reading||model.b||model.a&&model.rangeM<model.minimumM)return false;
 const s=state(w.planetSurface);if(!s.a)s.a=Object.freeze(model.reading);else s.b=Object.freeze(model.reading);return true;
}
export function resetGaleWalk(w){if(!authorized(w))return false;states.delete(w.planetSurface);return true;}
const fmt=n=>(Math.abs(n)<.05?'0.0':n.toFixed(1)),signed=n=>(n>=.05?'+':'')+fmt(n);
const coords=p=>Math.abs(p.latitudeDeg).toFixed(4)+'°'+(p.latitudeDeg<0?'S':'N')+' / '+p.longitudeDeg.toFixed(4)+'°E';
export function describeGaleWalk(m){
 if(!m)return '';
 if(m.b)return 'A '+coords(m.a)+' · B '+coords(m.b)+' · '+fmt(m.distanceM)+' m straight separation · '+signed(m.changeM)+' m relative model elevation (B − A). Return to the beacon whenever ready.';
 if(m.a)return 'A '+coords(m.a)+'. '+(m.reading?fmt(m.rangeM)+' m from A; '+(m.rangeM>=m.minimumM?'record stop B now.':'close map and walk at least '+m.minimumM+' m from A before recording B.'):'Stand on the inner historical crop, not the coarse context or in mid-hop.');
 return m.reading?'Record your actual position as stop A, close the map and walk at least '+m.minimumM+' m before recording B.':'Stand still on the inner historical crop to begin; the coarse context and seam are excluded.';
}
export function clearGaleWalkUI(w,doc=globalThis.document,{forget=false}={}){
 const r=mounts.get(w);if(r){r.capture.removeEventListener('click',r.take);r.reset.removeEventListener('click',r.clear);r.panel.hidden=true;mounts.delete(w);}
 const panel=doc?.getElementById?.('gale-walk-experiment');if(panel)panel.hidden=true;
 if(forget&&w?.planetSurface)states.delete(w.planetSurface);
}
export function syncGaleWalkUI(w,{local=false,doc=globalThis.document}={}){
 if(!authorized(w)){clearGaleWalkUI(w,doc);return false;}if(!local)return false;
 const $=id=>doc?.getElementById?.(id),panel=$('gale-walk-experiment'),capture=$('gale-walk-record'),reset=$('gale-walk-reset'),status=$('gale-walk-status'),limits=$('gale-walk-limits');
 if(!panel||!capture||!reset||!status||!limits)return false;
 let r=mounts.get(w);
 if(r?.v!==w.planetSurface){clearGaleWalkUI(w,doc);const v=w.planetSurface,refresh=()=>{syncGaleWalkUI(w,{local:true,doc});const canvas=$('large-map');if(canvas)w.map?.(canvas,true);};
  const current=()=>mounts.get(w)===r&&w.planetSurface===v&&authorized(w);
  const take=()=>{if(current()&&recordGaleWalkStop(w))refresh();},clear=()=>{if(current()&&resetGaleWalk(w))refresh();};
  r={v,panel,capture,reset,take,clear};mounts.set(w,r);capture.addEventListener('click',take);reset.addEventListener('click',clear);
 }
 const m=galeWalkModel(w);if(!m)return false;
 panel.hidden=false;capture.disabled=!m.reading||!!m.b||!!m.a&&m.rangeM<m.minimumM;reset.disabled=!m.a;
 const label=m.b?'Two stops recorded':m.a?'Record stop B':'Record stop A';if(capture.textContent!==label)capture.textContent=label;
 const description=describeGaleWalk(m);if(status.textContent!==description)status.textContent=description;
 const limitText='Historical MSL Gale merged DEM v3 · native 1 m posts, sampled at 2 m, '+m.strideM+' m display mesh. Relative model relief, not measured accuracy; approximate horizontal registration ~100 m; vertical accuracy not established. No live sensor. Temporary exercise ends on survey return.';if(limits.textContent!==limitText)limits.textContent=limitText;
 return true;
}
export function drawGaleWalk(ctx,layout,f,model){
 if(!model?.a||!layout.metric||!ctx?.save||!ctx?.strokeText||!ctx?.fillText)return;
 const project=p=>[layout.x+(p.x-f.bounds.min.x)/f.size.x*layout.w,layout.z+(p.z-f.bounds.min.z)/f.size.z*layout.h];
 const a=project(model.a),b=model.b&&project(model.b);ctx.save();ctx.strokeStyle='#79e7dd';ctx.lineWidth=1.5;ctx.fillStyle='#79e7dd';
 if(b){ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();}
 for(const [p,label,side] of [[a,'A',-1],...(b?[[b,'B',1]]:[])]){
  ctx.beginPath();ctx.arc(...p,7,0,Math.PI*2);ctx.stroke();ctx.font='bold 12px system-ui';ctx.textAlign=side<0?'right':'left';ctx.textBaseline='middle';
  ctx.strokeStyle='#111315';ctx.lineWidth=3;ctx.strokeText(label,p[0]+side*9,p[1]-8);ctx.fillText(label,p[0]+side*9,p[1]-8);ctx.strokeStyle='#79e7dd';ctx.lineWidth=1.5;
 }
 ctx.restore();
}
