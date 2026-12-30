// Read-only cartography of actual journal positions in the current registered
// source. Neither the selection nor the A/B chord is a mission waypoint.
import {surveyJournal,observationCoordinates} from './survey-observation-state-v306.mjs';
import {marsGroundSurveySite} from './mars-ctx-ground-sites-v289.mjs';
import {sameCtxGroundEntry} from './mars-olympus-ground-entry-v287.mjs';
import {surveyOpticalBacking,prepareSurveyOpticalMap} from './planet-survey-map-raster-v172.mjs';
const states=new WeakMap(),mounts=new WeakMap(),finite=Number.isFinite;
const state=v=>{let r=states.get(v);if(!r){r={field:null,journal:null,points:[],focus:null,pair:null,fieldCue:false,opticalMode:false,opticalError:false};states.set(v,r);}return r;};
const viable=v=>!!(v?.active&&v.measured&&v.field?.measuredSourceValidated===true&&v.field?.geographicSourceValidated===true&&marsGroundSurveySite(v.field.siteId));
const authorized=w=>!w?.disposed&&viable(w?.planetSurface)&&sameCtxGroundEntry(w,w.planetSurface.groundEntry,{loading:true,active:true});
export function surveyLogMapPoints(v,m){
 if(!viable(v))return [];
 const f=v.field,r=state(v),site=marsGroundSurveySite(f.siteId);
 if(![f.bounds?.min?.x,f.bounds?.max?.x,f.bounds?.min?.z,f.bounds?.max?.z,f.size?.x,f.size?.z].every(finite)||f.size.x<=0||f.size.z<=0||typeof f.geoAt!=='function')return [];
 if(r.field===f&&r.journal===m?.surveyObservations)return r.points;
 const rows=surveyJournal(m);
 r.field=f;r.journal=m?.surveyObservations;r.points=rows.flatMap((row,i)=>{
  if(row.siteId!==site.siteId||row.sourceEpoch!==f.sourceEpoch||row.sourceUrl!==site.source||row.sourceSpacingM!==f.sourceSpacingM||
   ![row.xM,row.zM].every(finite)||row.xM<f.bounds.min.x||row.xM>f.bounds.max.x||row.zM<f.bounds.min.z||row.zM>f.bounds.max.z)return [];
  const geo=f.geoAt?.(row.xM,row.zM);if(!geo||geo.datum!==row.datum||!finite(geo.elevationM)||Math.abs(geo.latitudeDeg-row.latitudeDeg)>1e-7||
   Math.abs(((geo.longitudeDeg-row.longitudeDeg+540)%360)-180)>1e-7)return [];
  // Same stride must reproduce the rounded original observation. A point
  // recorded at another legitimate stride is still a valid chart location,
  // but the panel explicitly shows the different historic mesh.
  if(row.displaySpacingM===f.displaySpacingM&&Math.round(geo.elevationM/10)*10!==row.elevationM)return [];
  return [{id:i+1,x:row.xM,z:row.zM,row}];
 });
 if(!r.points.some(p=>p.id===r.focus)){r.focus=null;r.fieldCue=false;}
 if(r.pair&&!r.pair.every(id=>r.points.some(p=>p.id===id)))r.pair=null;
 return r.points;
}
export function rememberSurveyMapPair(w,a,b){
 if(w?.overlay!=='inventory'||!authorized(w))return false;
 const v=w.planetSurface,points=surveyLogMapPoints(v,w.m),lookup=row=>points.find(p=>row&&p.row.siteId===row.siteId&&p.x===row.xM&&p.z===row.zM);
 const A=lookup(a),B=lookup(b);if(!A||!B||A.id===B.id)return false;
 state(v).pair=[A.id,B.id];return true;
}
export function readSurveyMapPair(w){
 if(w?.overlay!=='inventory'||!authorized(w))return null;
 const v=w.planetSurface;surveyLogMapPoints(v,w.m);return state(v).pair?.slice()||null;
}
export function surveyLogMapModel(w){
 if(w?.overlay!=='map'||w.atlasBridge?.active||!authorized(w))return null;
 const v=w.planetSurface,points=surveyLogMapPoints(v,w.m),r=state(v);if(![v.position?.x,v.position?.z].every(finite))return null;
 return {points,pair:r.pair?.slice()||null,focus:r.focus,position:{x:v.position.x,z:v.position.z},displaySpacingM:v.field.displaySpacingM,fieldCue:r.fieldCue===true,opticalMode:r.opticalMode===true};
}
export function surveyLogMapCoordinates(point,f,layout){
 return {x:layout.x+(point.x-f.bounds.min.x)/f.size.x*layout.w,y:layout.z+(point.z-f.bounds.min.z)/f.size.z*layout.h};
}
export function drawSurveyLogMap(ctx,layout,f,model){
 if(!model?.points.length||!layout.metric||!ctx?.save||!ctx?.strokeText||!ctx?.measureText||!ctx?.rect||!ctx?.clip)return;
 const pp=p=>surveyLogMapCoordinates(p,f,layout),byId=id=>model.points.find(p=>p.id===id);
 ctx.save();
 // Only draw into the actual measured chart; keep the original player and
 // return-beacon markers on top of all journal geometry.
 ctx.beginPath();ctx.rect(layout.x,layout.z,layout.w,layout.h);ctx.clip();
 if(model.pair){const a=byId(model.pair[0]),b=byId(model.pair[1]);if(a&&b){const A=pp(a),B=pp(b);ctx.strokeStyle='#15191b';ctx.lineWidth=4;ctx.setLineDash?.([6,4]);ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(B.x,B.y);ctx.stroke();ctx.strokeStyle='#ffca76';ctx.lineWidth=2;ctx.stroke();ctx.setLineDash?.([]);}}
 ctx.font='bold 11px system-ui';ctx.textBaseline='middle';ctx.textAlign='left';
 const pins=model.points.map(p=>({...p,at:pp(p),selected:p.id===model.focus,paired:!!model.pair?.includes(p.id)})),priority=p=>p.selected?2:p.paired?1:0;
 // Markers first, focus on top. Place labels in priority order so a crowded
 // high-resolution group stays readable instead of covering other pins.
 for(const p of [...pins].sort((a,b)=>priority(a)-priority(b))){ctx.strokeStyle=p.selected?'#f4f7f8':'#ffd285';ctx.lineWidth=p.selected?2.4:1.8;ctx.fillStyle='#15191b';ctx.beginPath();ctx.arc(p.at.x,p.at.y,p.selected?7:5,0,Math.PI*2);ctx.fill();ctx.stroke();}
 const labels=[],intersects=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
 for(const p of [...pins].sort((a,b)=>priority(b)-priority(a)||a.id-b.id)){
  const label=String(p.id)+(p.paired?(p.id===model.pair[0]?'A':'B'):''),tw=Math.ceil(ctx.measureText(label).width)+3,th=13,{x,y}=p.at;
  const slots=[[x+9,y-th/2],[x-tw-9,y-th/2],[x-tw/2,y-th-9],[x-tw/2,y+9],[x+8,y-th-8],[x-tw-8,y+8]];
  const boxes=slots.map(([x,y])=>({x,y,w:tw,h:th})),fits=a=>a.x>=layout.x+1&&a.y>=layout.z+1&&a.x+a.w<=layout.x+layout.w-1&&a.y+a.h<=layout.z+layout.h-1&&!labels.some(b=>intersects(a,b));
  const rect=boxes.find(a=>fits(a)&&!pins.some(q=>q!==p&&intersects(a,{x:q.at.x-6,y:q.at.y-6,w:12,h:12})))||(p.selected?boxes.find(fits):null);
  if(!rect)continue;labels.push(rect);ctx.lineWidth=3;ctx.strokeStyle='#111416';ctx.strokeText(label,rect.x+1,rect.y+th/2);ctx.fillStyle=p.selected?'#fff':'#ffe1a5';ctx.fillText(label,rect.x+1,rect.y+th/2);
 }
 ctx.restore();
}
const offset=(n,plus,minus)=>Math.abs(Math.round(n))+' m '+(Math.round(n)===0?plus+'/'+minus:n>0?plus:minus);
export function describeSurveyLogReference(model){
 if(!model)return '';
 const base=model.points.length+' logged point'+(model.points.length===1?'':'s')+' in this verified source. Amber numbered circles: observations. White: player; silver: return beacon. North up, east right. Close points may share space; focus a numbered record to highlight it.';
 const pair=model.pair?' Dashed amber #'+model.pair[0]+'A → #'+model.pair[1]+'B is the selected source-plane chord, not a travelled route.':' Select A/B in Backpack terrain transect to show their chord.';
 const p=model.points.find(p=>p.id===model.focus);
 if(!p)return base+pair+(model.points.length?'':' Raise the original source scanner and log a point on this terrain.');
 const dx=p.x-model.position.x,dz=model.position.z-p.z;
 return base+pair+' Focus #'+p.id+': '+observationCoordinates(p.row)+' · ≈ '+Math.round(Math.hypot(dx,dz))+' m away · '+offset(dx,'E','W')+' · '+offset(dz,'N','S')+'. '+(p.row.displaySpacingM!==model.displaySpacingM?'Logged at a different displayed mesh stride; position reference only. ':'')+'Read-only, not a waypoint.';
}
// Approximate bearing in the registered *game* source plane: +x east,
// -z north. Yaw follows the actual walk/look transform, not a compass sensor.
// No bearing at sub-metre separation, where direction is unstable.
export function surveyFieldDirection(point,position,yaw){
 if(!point||![point.x,point.z,position?.x,position?.z,yaw].every(finite))return null;
 const dx=point.x-position.x,north=position.z-point.z,range=Math.hypot(dx,north);
 if(!finite(range))return null;
 if(range<1)return {range,grid:null,cardinal:null,relative:null,turn:'Near logged point'};
 const norm=d=>((d%360)+360)%360,bearing=norm(Math.atan2(dx,north)*180/Math.PI),relative=norm(bearing+yaw*180/Math.PI+180)-180;
 const cardinal=['N','NE','E','SE','S','SW','W','NW'][Math.round(bearing/45)%8];
 const a=Math.abs(relative),turn=a<=12?'Ahead':a>=168?'Behind':(relative>0?'Right ':'Left ')+Math.round(a)+'°';
 return {range,grid:Math.round(bearing)%360,cardinal,relative,turn};
}
export function clearSurveyFieldReference(w,doc=globalThis.document){const cue=doc?.getElementById?.('survey-focus-cue');if(cue){if(!cue.hidden)cue.hidden=true;if(cue.textContent)cue.textContent='';}}
export function syncSurveyFieldReference(w,doc=globalThis.document){
 const cue=doc?.getElementById?.('survey-focus-cue'),v=w?.planetSurface,r=v&&states.get(v);
 if(!cue)return false;
 // Off by default; avoid source checks while no reference was requested.
 if(!r?.fieldCue||w.overlay||!authorized(w)){clearSurveyFieldReference(w,doc);return false;}
 const point=surveyLogMapPoints(v,w.m).find(p=>p.id===r.focus),ref=surveyFieldDirection(point,v.position,v.yaw);
 if(!point||!ref){clearSurveyFieldReference(w,doc);return false;}
 const text='FIELD REF #'+point.id+' · '+(ref.grid===null?'<1 m · Near logged point':'≈ '+Math.round(ref.range)+' m · '+ref.cardinal+' '+ref.grid+'° · '+ref.turn);
 if(cue.textContent!==text)cue.textContent=text;if(cue.hidden)cue.hidden=false;return true;
}
export function surveyLogOpticalUnavailable(w){if(!w?.planetSurface)return;const r=state(w.planetSurface);r.opticalMode=false;r.opticalError=true;syncSurveyLogMapUI(w,{local:true});}
export function surveyLogOpticalLayer(w,canvas){
 if(canvas?.id!=='large-map'||w?.overlay!=='map'||w.atlasBridge?.active||!authorized(w))return null;
 const v=w.planetSurface,r=state(v);if(!r.opticalMode)return null;
 const layer=prepareSurveyOpticalMap(v,canvas);
 if(!layer)surveyLogOpticalUnavailable(w);
 return layer;
}
export function clearSurveyLogMapUI(w,doc=globalThis.document){
 const r=mounts.get(w);if(r){r.select.removeEventListener?.('change',r.change);r.button.removeEventListener?.('click',r.open);r.fieldButton.removeEventListener?.('click',r.toggleField);r.opticalButton.removeEventListener?.('click',r.toggleOptical);r.opticalPanel.hidden=true;r.panel.hidden=true;mounts.delete(w);}
 for(const id of ['survey-log-map-panel','survey-optical-panel']){const panel=doc?.getElementById?.(id);if(panel&&!panel.hidden)panel.hidden=true;}
}
export function syncSurveyLogMapUI(w,{local=false,doc=globalThis.document}={}){
 if(!viable(w?.planetSurface)||w.overlay!=='map'||w.atlasBridge?.active){clearSurveyLogMapUI(w,doc);return false;}
 if(!local)return false;
 const model=surveyLogMapModel(w);if(!model){clearSurveyLogMapUI(w,doc);return false;}
 const panel=doc?.getElementById?.('survey-log-map-panel'),select=doc?.getElementById?.('survey-log-map-focus'),button=doc?.getElementById?.('survey-log-map-backpack'),info=doc?.getElementById?.('survey-log-map-status'),fieldButton=doc?.getElementById?.('survey-log-map-field'),opticalPanel=doc?.getElementById?.('survey-optical-panel'),opticalButton=doc?.getElementById?.('survey-optical-toggle'),opticalStatus=doc?.getElementById?.('survey-optical-status');if(!panel||!select||!button||!info||!fieldButton||!opticalPanel||!opticalButton||!opticalStatus)return false;
 let r=mounts.get(w);if(!r||r.v!==w.planetSurface){clearSurveyLogMapUI(w,doc);const v=w.planetSurface;
  const change=()=>{const next=surveyLogMapModel(w);if(!next)return;const n=Number(select.value);const r=state(v);r.focus=next.points.some(p=>p.id===n)?n:null;if(r.focus===null)r.fieldCue=false;syncSurveyLogMapUI(w,{local:true,doc});const canvas=doc.getElementById('large-map');if(canvas)w.map?.(canvas,true);};
  const open=()=>{if(surveyLogMapModel(w)){clearSurveyLogMapUI(w,doc);w.toggle?.('inventory');}};const toggleField=()=>{const next=surveyLogMapModel(w);if(!next?.points.some(p=>p.id===next.focus))return;state(v).fieldCue=!state(v).fieldCue;syncSurveyLogMapUI(w,{local:true,doc});};select.addEventListener('change',change);button.addEventListener('click',open);fieldButton.addEventListener('click',toggleField);const toggleOptical=()=>{if(!surveyLogMapModel(w))return;const q=state(v),canvas=doc.getElementById('large-map');if(q.opticalMode){q.opticalMode=false;q.opticalError=false;}else{q.opticalMode=!!prepareSurveyOpticalMap(v,canvas);q.opticalError=!q.opticalMode;}syncSurveyLogMapUI(w,{local:true,doc});if(canvas)w.map?.(canvas,true);};opticalButton.addEventListener('click',toggleOptical);r={v,panel,select,button,fieldButton,opticalPanel,opticalButton,change,open,toggleField,toggleOptical,points:null};mounts.set(w,r);
 }
 if(r.points!==model.points){const opt=(value,text)=>{const o=doc.createElement('option');o.value=String(value);o.textContent=text;return o;};select.replaceChildren(opt('', 'All logged points'),...model.points.map(p=>opt(p.id,'#'+p.id+' · '+observationCoordinates(p.row))));r.points=model.points;}
 const value=model.focus===null?'':String(model.focus);if(select.value!==value)select.value=value;if(select.disabled!==!model.points.length)select.disabled=!model.points.length;if(panel.hidden)panel.hidden=false;
 const available=model.focus!==null,enabled=available&&model.fieldCue;if(fieldButton.disabled!==!available)fieldButton.disabled=!available;if(fieldButton.getAttribute('aria-pressed')!==String(enabled))fieldButton.setAttribute('aria-pressed',String(enabled));const fieldText=enabled?'Hide field reference':'Show field reference';if(fieldButton.textContent!==fieldText)fieldButton.textContent=fieldText;
 const q=state(w.planetSurface),backing=surveyOpticalBacking(w.planetSurface);
 if(!backing){q.opticalMode=false;opticalPanel.hidden=true;}else{
  if(opticalPanel.hidden)opticalPanel.hidden=false;
  const pressed=String(q.opticalMode);if(opticalButton.getAttribute('aria-pressed')!==pressed)opticalButton.setAttribute('aria-pressed',pressed);
  const buttonText=q.opticalMode?'Show mesh relief':'Show historical optical';if(opticalButton.textContent!==buttonText)opticalButton.textContent=buttonText;
  const posting=w.planetSurface.field.opticalPostingM,layerText=q.opticalMode?'Historical optical · '+posting.toFixed(posting<1?3:2)+' m projected image posting · grayscale, not current weather or height.':q.opticalError?'Historical optical unavailable; displayed mesh relief retained. Try again.':'Displayed mesh relief · monochrome relative elevation (not optical imagery).';
  if(opticalStatus.textContent!==layerText)opticalStatus.textContent=layerText;
 }
 const text=describeSurveyLogReference(model)+(available?' Optional field reference: approximate range and source-grid direction while walking; no route or waypoint.':'');if(info.textContent!==text)info.textContent=text;
 return true;
}
