// Local game UI authorization only. Never changes flight, course or lock.
const SOLID=new Set(['mercury','venus','earth','mars','moon','pluto','europa']);
export function canSurveyBody(id){return SOLID.has(id);}
export function arrivedSurveyBody(f,id,datedEuropa=false){
 return canSurveyBody(id)&&(id!=='europa'||datedEuropa===true)&&!!f&&f.lock===id&&f.target===id&&f.phase==='Station keeping'&&!f.route;
}
// A draft-only arrival altitude for a stopped manually flown ship already
// near a supported local survey. This never confers survey authorization,
// changes a route, moves the ship or bypasses the existing clearance hold.
export function surveyCurrentStandOffKm(f,body,centre,datedEuropa=false){
 const id=body?.id,vector=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
 if(!canSurveyBody(id)||id==='europa'&&!datedEuropa||!f||f.route||f.lock||f.clearanceBody||f.phase!=='Manual station flight'||!vector(f.position)||!vector(f.velocity)||!vector(centre)||Math.hypot(...f.velocity)>.01||!(body.radiusKm>0&&Number.isFinite(body.radiusKm)))return null;
 const altitude=Math.hypot(...f.position.map((n,i)=>n-centre[i]))-body.radiusKm;
 // Existing normal game arrival envelope and minimum allowed arrival input.
 if(altitude<1.5||altitude>2.8*body.radiusKm||altitude>1e9)return null;
 return Math.round(altitude*1000)/1000;
}
export function surveyPanelState(f,selected,bodyName=id=>id,datedEuropa=false){
 const preview=selected!==f?.target,eligible=arrivedSurveyBody(f,selected,datedEuropa);
 // The progress bar belongs to the selected card, not a different prior arrival.
 const route=f?.route;
 const progress=preview?0:route&&Number.isFinite(route.t)&&Number.isFinite(route.duration)&&route.duration>0?Math.min(1,Math.max(0,route.t/route.duration)):f?.lock===f?.target&&f?.phase==='Station keeping'?1:0;
 const current=f?.target,selectedName=bodyName(selected);
 const hint=preview?(arrivedSurveyBody(f,current,datedEuropa)?'Preview only. Select '+bodyName(current)+' to survey the current locked world, or engage a new course.':'Preview only. Surface survey requires arrival and station keeping at the selected world.'):eligible?'Station keeping confirmed at '+selectedName+'. Deploy its local survey.':selected==='europa'&&!datedEuropa?'Europa Yelland requires a dated Galilean game-centre source; legacy approximate flight remains unchanged.':!canSurveyBody(selected)?'No local solid-surface survey is available for '+selectedName+'.':'Surface survey becomes available after arrival and station keeping at '+selectedName+'.';
 return {eligible,preview,progress,hint,label:'Deploy '+selectedName+' surface survey'};
}
export function registeredSurveyInfo(profile){
 const t=profile?.terrain;
 if(!(t?.registered===true||t?.measured===true&&t?.georeferenced===true))return '';
 const name=t.sourceLabel||t.name;
 const local=profile.surface?.localTerrain||profile.surface?.terrainProvenance||profile.provenance?.localTerrain;
 return ['Registered local survey: '+(name||'measured local terrain'),local].filter(Boolean).join(' · ');
}
// The flight record belongs to its actual course. A preview has only the
// current ship position and proposed leg, never the prior course's path.
export function selectedCoursePresentation(plan,actualTarget,selectedTarget){
 if(actualTarget===selectedTarget)return plan;
 return {...plan,coveredKm:0,track:[plan.position],via:undefined};
}
