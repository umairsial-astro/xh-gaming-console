// Explicit fictional in-game observations from historical registered terrain.
// No live sensor, weather, navigation, sub-grid topography or new physical tool.
import {marsGroundSurveySite} from './mars-ctx-ground-sites-v289.mjs';
const MAX=24,R=3396190,RAD=Math.PI/180;
const wrap180=x=>((x+180)%360+360)%360-180;
const finite=Number.isFinite;
const validText=(x,max)=>typeof x==='string'&&x.length>0&&x.length<=max;
export function normalizeSurveyObservation(row){
 const site=marsGroundSurveySite(row?.siteId);
 if(!site||site.sourceScannerSupported===false||!validText(row.sourceEpoch,280)||!validText(row.uncertainty,360)||row.datum!=='Mars areoid elevation'||row.sourceUrl!==site.source||
 ![row.latitudeDeg,row.longitudeDeg,row.xM,row.zM,row.elevationM,row.sourceSpacingM,row.displaySpacingM,row.missionGameSeconds,row.surveyElapsedSeconds].every(finite)||
 Math.abs(row.latitudeDeg)>90||row.longitudeDeg<0||row.longitudeDeg>=360||Math.abs(row.xM)>4000||Math.abs(row.zM)>4000||Math.abs(row.elevationM)>30000||
 row.elevationM%10!==0||Math.abs(row.sourceSpacingM-site.postingM)>1e-7||row.displaySpacingM<row.sourceSpacingM||row.displaySpacingM>row.sourceSpacingM*8+1e-6||row.missionGameSeconds<0||row.surveyElapsedSeconds<0||
 !(row.slopeDeg===null||finite(row.slopeDeg)&&Number.isInteger(row.slopeDeg)&&row.slopeDeg>=0&&row.slopeDeg<=90))return null;
 const cos=Math.cos(site.lat*RAD),expectedX=wrap180(row.longitudeDeg-site.lonEast)*RAD*R*cos,expectedZ=(site.lat-row.latitudeDeg)*RAD*R;
 if(Math.abs(expectedX-row.xM)>.001||Math.abs(expectedZ-row.zM)>.001||Math.abs(row.xM)>128*site.postingM*cos+1||Math.abs(row.zM)>128*site.postingM+1)return null;
 return {siteId:site.siteId,sourceEpoch:row.sourceEpoch,sourceUrl:site.source,uncertainty:row.uncertainty,datum:row.datum,latitudeDeg:row.latitudeDeg,longitudeDeg:row.longitudeDeg,xM:row.xM,zM:row.zM,elevationM:row.elevationM,slopeDeg:row.slopeDeg,sourceSpacingM:row.sourceSpacingM,displaySpacingM:row.displaySpacingM,missionGameSeconds:row.missionGameSeconds,surveyElapsedSeconds:row.surveyElapsedSeconds};
}
export function surveyJournal(m){return Array.isArray(m?.surveyObservations)?m.surveyObservations.slice(0,MAX).map(normalizeSurveyObservation).filter(Boolean):[];}
export function surveySourceReading(v,m){
 const f=v?.field,site=marsGroundSurveySite(f?.siteId),p=v?.position;
 if(!v?.active||!site||!v.measured||f.measuredSourceValidated!==true||f.geographicSourceValidated!==true||!p||![p.x,p.y,p.z].every(finite)||typeof f.geoAt!=='function'||typeof f.heightAt!=='function')return null;
 const h=f.heightAt(p.x,p.z);if(!finite(h)||Math.abs(p.y-h)>.035||Math.abs(v.velocityY||0)>.05)return null;
 const geo=f.geoAt(p.x,p.z),d=f.displaySpacingM;if(!geo||!finite(d)||d<=0)return null;
 const samples=[f.heightAt(p.x-d,p.z),f.heightAt(p.x+d,p.z),f.heightAt(p.x,p.z-d),f.heightAt(p.x,p.z+d)];
 const slope=samples.every(finite)?Math.round(Math.atan(Math.hypot((samples[1]-samples[0])/(2*d),(samples[3]-samples[2])/(2*d)))*180/Math.PI):null;
 return normalizeSurveyObservation({siteId:site.siteId,sourceEpoch:f.sourceEpoch,sourceUrl:site.source,uncertainty:f.registeredUncertainty,datum:geo.datum,latitudeDeg:geo.latitudeDeg,longitudeDeg:(geo.longitudeDeg+360)%360,xM:p.x,zM:p.z,elevationM:Math.round(geo.elevationM/10)*10,slopeDeg:slope,sourceSpacingM:f.sourceSpacingM,displaySpacingM:d,missionGameSeconds:m.elapsedSimulationSeconds||0,surveyElapsedSeconds:v.elapsed||0});
}
export function appendSurveyObservation(m,record){
 const r=normalizeSurveyObservation(record);if(!r)return {ok:false,message:'Historical source reading unavailable.'};
 const rows=surveyJournal(m);if(rows.length>=MAX)return{ok:false,message:'Source journal full (24 observations). Existing observations preserved.'};
 if(rows.some(x=>x.siteId===r.siteId&&Math.hypot(x.xM-r.xM,x.zM-r.zM)<Math.max(x.displaySpacingM,r.displaySpacingM)))return{ok:false,message:'Already logged within the displayed source mesh spacing.'};
 m.surveyObservations=[...rows,r];return{ok:true,message:'Historical source observation logged. Save the mission to keep it.'};
}
export function observationCoordinates(row){const decimals=row.sourceSpacingM>=10?3:4;return Math.abs(row.latitudeDeg).toFixed(decimals)+'°'+(row.latitudeDeg<0?'S':'N')+' / '+row.longitudeDeg.toFixed(decimals)+'°E';}
export function observationSummary(row){return '≈ '+row.elevationM+' m areoid · mesh slope '+(row.slopeDeg===null?'unavailable':row.slopeDeg+'°')+' · '+row.sourceSpacingM.toFixed(2)+' m DEM posts / '+row.displaySpacingM.toFixed(2)+' m mesh stride; slope from ± one mesh stride (approx.)';}
