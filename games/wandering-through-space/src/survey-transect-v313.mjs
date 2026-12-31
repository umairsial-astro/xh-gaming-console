// Compare only historical observations in one registered Mars source frame.
// This is a display-only analysis, never a navigation route or instrument reading.
import {normalizeSurveyObservation,observationCoordinates,surveyJournal} from './survey-observation-state-v306.mjs';
import {rememberSurveyMapPair,readSurveyMapPair} from './survey-log-map-v314.mjs';
import {marsGroundSurveySite} from './mars-ctx-ground-sites-v289.mjs';
import {textCell,numeric,downloadSurveyCSV} from './survey-journal-export-v321.mjs';
import {sameCtxGroundEntry} from './mars-olympus-ground-entry-v287.mjs';
const sameSource=(a,b)=>a&&b&&a.siteId===b.siteId&&a.sourceUrl===b.sourceUrl&&a.sourceEpoch===b.sourceEpoch&&a.datum===b.datum&&a.sourceSpacingM===b.sourceSpacingM;
const finite=Number.isFinite, signed=(n,unit)=>((n>0?'+':'')+((n===0?0:n).toLocaleString('en-US'))+unit);
export function compareSurveyEndpoints(a,b){
 a=normalizeSurveyObservation(a);b=normalizeSurveyObservation(b);
 if(!sameSource(a,b))return null;
 const distance=Math.hypot(b.xM-a.xM,b.zM-a.zM),stride=Math.max(a.displaySpacingM,b.displaySpacingM);
 if(!finite(distance)||distance+1e-6<stride)return null;
 const delta=b.elevationM-a.elevationM;
 // The journal stores each endpoint rounded to 10 m, hence up to ±10 m
 // difference uncertainty from rounding alone, before the source DEM error.
 const grade=distance>=Math.max(stride*2,20)?{estimate:Math.round(100*delta/distance),roundingLow:Math.floor(100*(delta-10)/distance),roundingHigh:Math.ceil(100*(delta+10)/distance)}:null;
 return {distanceM:distance,deltaM:delta,strideM:stride,grade};
}
export function sampleSurveyTransect(a,b,field){
 const cmp=compareSurveyEndpoints(a,b);
 if(!cmp||!field||field.measuredSourceValidated!==true||field.geographicSourceValidated!==true||field.siteId!==a.siteId||field.sourceEpoch!==a.sourceEpoch||
  field.sourceSpacingM!==a.sourceSpacingM||field.displaySpacingM!==a.displaySpacingM||field.displaySpacingM!==b.displaySpacingM||typeof field.geoAt!=='function')return null;
 const n=Math.min(64,Math.floor(cmp.distanceM/field.displaySpacingM));
 if(n<2)return null;
 const points=[];
 for(let i=0;i<=n;i++){const t=i/n,x=a.xM+(b.xM-a.xM)*t,z=a.zM+(b.zM-a.zM)*t;
  const p=field.geoAt(x,z);if(!p||p.datum!==a.datum||!finite(p.elevationM))return null;
  // Use the loaded integrity-checked physical triangle field, not a synthetic
  // line between rounded records. No sampling finer than display spacing.
  points.push({distanceM:cmp.distanceM*t,elevationM:p.elevationM});
 }
 if(Math.round(points[0].elevationM/10)*10!==a.elevationM||Math.round(points.at(-1).elevationM/10)*10!==b.elevationM)return null;
 const start=points[0].elevationM,relative=points.map(p=>({distanceM:p.distanceM,relativeM:p.elevationM-start,elevationM:p.elevationM}));
 return {points:relative,distanceM:cmp.distanceM,spacingM:cmp.distanceM/n,minM:Math.min(...relative.map(x=>x.relativeM)),maxM:Math.max(...relative.map(x=>x.relativeM))};
}
// Export the exact existing chart's source-plane chord, including absolute
// displayed model elevations for independent plotting; never invent a profile
// from archived or mismatched endpoints.
export const TRANSECT_CSV_FILENAME='xhorizon-mars-historical-transect.csv';
export function surveyTransectCSV(rows,aIndex,bIndex,field){
 if(!Number.isInteger(aIndex)||!Number.isInteger(bIndex)||aIndex===bIndex)return null;
 const A=normalizeSurveyObservation(rows?.[aIndex]),B=normalizeSurveyObservation(rows?.[bIndex]);
 if(!A||!B)return null;
 const p=sampleSurveyTransect(A,B,field);if(!p)return null;
 const columns=['sample_number','point_a_observation','point_b_observation','site_id','distance_from_a_m','source_plane_east_m','source_plane_south_m','model_areoid_elevation_m','relative_model_elevation_from_a_m','dem_posting_m','display_mesh_stride_m','profile_sample_spacing_m','vertical_datum','source_epoch','source_url','source_uncertainty','interpretation'];
 const caveat='Historical displayed mesh estimates along a straight source-plane chord. Numerical display precision only, not measurement accuracy, live data, travelled path or route assessment.';
 const lines=[columns.join(',')];
 for(const [i,s] of p.points.entries()){
  const t=i/(p.points.length-1);
  lines.push([i+1,aIndex+1,bIndex+1,textCell(A.siteId),numeric(s.distanceM,1),numeric(A.xM+(B.xM-A.xM)*t,1),numeric(A.zM+(B.zM-A.zM)*t,1),numeric(s.elevationM,1),numeric(s.relativeM,1),numeric(A.sourceSpacingM,3),numeric(A.displaySpacingM,3),numeric(p.spacingM,3),textCell(A.datum),textCell(A.sourceEpoch),textCell(A.sourceUrl),textCell(A.uncertainty+(A.uncertainty!==B.uncertainty?' | Point B: '+B.uncertainty:'')),textCell(caveat)].join(','));
 }
 return '\uFEFF'+lines.join('\r\n')+'\r\n';
}
export function downloadActiveSurveyTransect(w,field,aIndex,bIndex,options){
 const v=w.planetSurface;
 if(w.overlay!=='inventory'||!v?.active||!v.measured||v.field!==field||!sameCtxGroundEntry(w,v.groundEntry,{loading:true,active:true}))return false;
 return downloadSurveyCSV(surveyTransectCSV(surveyJournal(w.m),aIndex,bIndex,field),TRANSECT_CSV_FILENAME,options);
}
const element=(d,tag,cls,text)=>{const n=d.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const round=n=>Math.round(n),modelM=n=>(Math.abs(n)<10 ? Number(n.toFixed(1)) : Math.round(n));
function drawProfile(canvas,profile){
 canvas.width=620;canvas.height=212;
 const c=canvas.getContext?.('2d');if(!c)return;
 const W=canvas.width,H=canvas.height,l=68,r=18,t=24,b=38,lo=Math.min(-1,Math.floor(profile.minM)),hi=Math.max(1,Math.ceil(profile.maxM)),range=hi-lo;
 const x=v=>l+(W-l-r)*v/profile.distanceM,y=v=>t+(H-t-b)*(hi-v)/range;
 c.fillStyle='#0c0e10';c.fillRect(0,0,W,H);c.font='13px system-ui';c.textAlign='right';c.textBaseline='middle';
 const ticks=Math.min(4,range);for(let i=0;i<=ticks;i++){const v=lo+range*i/ticks,yy=y(v);c.strokeStyle=v===0?'#90989c':'#34393c';c.beginPath();c.moveTo(l,yy);c.lineTo(W-r,yy);c.stroke();c.fillStyle='#c5c8cc';c.fillText((range<=5?Number(v.toFixed(1)):Math.round(v))+' m',l-7,yy);}
 c.strokeStyle='#677176';c.beginPath();c.moveTo(l,t);c.lineTo(l,H-b);c.lineTo(W-r,H-b);c.stroke();
 c.strokeStyle='#dce8eb';c.lineWidth=2;c.beginPath();profile.points.forEach((p,i)=>{const xx=x(p.distanceM),yy=y(p.relativeM);i?c.lineTo(xx,yy):c.moveTo(xx,yy);});c.stroke();
 c.fillStyle='#e2c68f';for(const p of profile.points){c.beginPath();c.arc(x(p.distanceM),y(p.relativeM),2.5,0,Math.PI*2);c.fill();}
 c.font='13px system-ui';c.textBaseline='top';c.textAlign='left';c.fillStyle='#ddd';c.fillText('A · 0 m',l,H-b+7);c.textAlign='right';c.fillText('B · ≈ '+round(profile.distanceM)+' m',W-r,H-b+7);
 c.textAlign='center';c.fillText('Local source-plane distance', (l+W-r)/2,H-15);c.fillText('Relative model elevation from A', (l+W-r)/2,5);
}
export function renderSurveyTransect(w,section,rows,doc,field=null){
 const box=element(doc,'section','survey-transect');box.append(element(doc,'h4','','Terrain transect · historical source analysis'));
 const intro=element(doc,'p','survey-transect-note','Compare two logged points in the same registered source. A → B is a straight source-plane chord, not a travelled route or actual live measurement.');box.append(intro);
 const pairs=(i)=>rows.flatMap((r,j)=>i!==j&&compareSurveyEndpoints(rows[i],r)?[j]:[]);
 const starts=rows.flatMap((_,i)=>pairs(i).length?[i]:[]);
 if(!starts.length){box.append(element(doc,'p','survey-transect-note','Log at least two observations separated by one displayed mesh stride within the same source to compare.'));section.append(box);return;}
 const controls=element(doc,'div','survey-transect-controls'),a=element(doc,'select'),b=element(doc,'select');a.id='survey-transect-a';b.id='survey-transect-b';
 const option=(i)=>{const o=element(doc,'option','','#'+(i+1)+' · '+marsGroundSurveySite(rows[i].siteId).name+' · '+observationCoordinates(rows[i]));o.value=String(i);return o;};
 for(const i of starts)a.append(option(i));
 const activeIndex=starts.find(i=>field&&rows[i].siteId===field.siteId&&rows[i].displaySpacingM===field.displaySpacingM&&pairs(i).some(j=>rows[j].displaySpacingM===field.displaySpacingM));const remembered=field?readSurveyMapPair(w):null,preferredA=remembered?remembered[0]-1:null;a.value=String(starts.includes(preferredA)?preferredA:activeIndex??starts[0]);const la=element(doc,'label','','Point A'),lb=element(doc,'label','','Point B');la.setAttribute('for',a.id);lb.setAttribute('for',b.id);la.append(a);lb.append(b);controls.append(la,lb);box.append(controls);
 const result=element(doc,'div','survey-transect-result');result.id='survey-transect-result';result.setAttribute('role','status');result.setAttribute('aria-live','polite');box.append(result);
 function update(){
  const A=rows[Number(a.value)],B=rows[Number(b.value)],cmp=compareSurveyEndpoints(A,B);
  result.replaceChildren();
  if(!cmp){result.append(element(doc,'p','','Select two distinct compatible observations.'));return;}
  result.append(element(doc,'p','survey-transect-note','Point #'+(Number(a.value)+1)+' → #'+(Number(b.value)+1)+' · '+observationCoordinates(A)+' → '+observationCoordinates(B)));
  const metrics=element(doc,'div','survey-transect-metrics');
  for(const [label,value]of [['Source-plane separation','≈ '+round(cmp.distanceM).toLocaleString('en-US')+' m'],['Endpoint elevation change',signed(cmp.deltaM,' m')+' (rounded)'],['Endpoint grade',cmp.grade?signed(cmp.grade.estimate,'%'):'Not resolved']]){const tile=element(doc,'div');tile.append(element(doc,'small','',label),element(doc,'strong','',value));metrics.append(tile);}result.append(metrics);
  const grade=cmp.grade?'Endpoint grade from rounded records: '+signed(cmp.grade.roundingLow,'%')+' to '+signed(cmp.grade.roundingHigh,'%')+' from rounding alone (source DEM uncertainty not included). Not the slope or traversability of the intervening terrain.':'Separation is too short for a useful endpoint grade given journal rounding and mesh spacing.';
  result.append(element(doc,'p','survey-transect-note',grade));
  // Only the active, validated matching source chapter can supply intermediate
  // terrain. Archived comparisons work offline, and never fetch or fabricate it.
  if(field)rememberSurveyMapPair(w,A,B);
  const profile=sampleSurveyTransect(A,B,field);
  if(profile){
   const fig=element(doc,'figure','survey-transect-figure'),chart=element(doc,'canvas');chart.id='survey-transect-profile';chart.setAttribute('role','img');chart.setAttribute('aria-label','Historical displayed mesh relative to Point A: '+profile.points.length+' samples, approximate min '+modelM(profile.minM)+' m, max '+modelM(profile.maxM)+' m.');drawProfile(chart,profile);
   fig.append(chart,element(doc,'figcaption','survey-transect-note','Actual loaded historical mesh profile relative to A · '+profile.points.length+' estimates, ≈ '+round(profile.spacingM)+' m apart (never finer than the displayed mesh). Relative model relief (display precision only) ≈ '+modelM(profile.minM)+' to '+modelM(profile.maxM)+' m relative to A; not measurement accuracy or a traversable path.'));result.append(fig);
   const exportControls=element(doc,'div','equipment-actions'),download=element(doc,'button','backpack-action','Download transect CSV'),status=element(doc,'p','survey-transect-note','Export these exact plotted model samples, along with source positions, references and limits.');
   download.id='survey-transect-export';download.type='button';status.setAttribute('role','status');
   const ai=Number(a.value),bi=Number(b.value);
   download.addEventListener('click',()=>{if(Number(a.value)!==ai||Number(b.value)!==bi)return;const ok=downloadActiveSurveyTransect(w,field,ai,bi,{doc});status.textContent=ok?'Transect CSV download requested. Journal and mission unchanged.':'Transect unavailable; select two points in the active matching source.';});
   exportControls.append(download);result.append(exportControls,status);

  }else result.append(element(doc,'p','survey-transect-note','Intermediate mesh profile unavailable unless both points match the active registered source and mesh stride. Endpoint comparison remains available; no interpolated terrain is invented.'));
  result.append(element(doc,'p','survey-transect-note','Historical source: '+A.sourceEpoch+' · '+A.uncertainty+(A.uncertainty!==B.uncertainty?' · Point B source limitation: '+B.uncertainty:'')));
 }
 function chooseB(preferred=null){const options=pairs(Number(a.value));b.replaceChildren(...options.map(option));const matching=field&&rows[Number(a.value)]?.siteId===field.siteId?options.find(j=>rows[j].displaySpacingM===field.displaySpacingM):undefined;b.value=String(options.includes(preferred)?preferred:matching??options[0]);update();}
 a.addEventListener('change',()=>chooseB());b.addEventListener('change',update);chooseB(remembered?remembered[1]-1:null);section.append(box);
}
