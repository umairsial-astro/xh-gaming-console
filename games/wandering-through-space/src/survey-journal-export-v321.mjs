// Read-only portable table of explicit historical source observations.
// No mission IDs, save contents, account information or network requests.
import {surveyJournal} from './survey-observation-state-v306.mjs';
import {marsGroundSurveySite} from './mars-ctx-ground-sites-v289.mjs';

export const SURVEY_CSV_FILENAME='xhorizon-mars-historical-observations.csv';
const columns=['observation_number','record_type','site_id','site_name','latitude_deg_signed','longitude_deg_east_0_360','source_plane_east_m','source_plane_south_m','rounded_areoid_elevation_m','approx_mesh_slope_deg','dem_posting_m','display_mesh_stride_m','mission_game_elapsed_s','survey_game_elapsed_s','source_epoch','source_url','source_uncertainty','interpretation'];
// Spreadsheet programs may evaluate imported text as formulas. Quote every
// text cell and neutralize formula-leading text (including whitespace/control
// prefixes) in restored or modified saves; actual numeric fields stay numeric.
export const textCell=value=>{
 let s=String(value??'');
 if(/^[\s\u0000-\u001f\u007f]*[=+\-@]/u.test(s)||/^[\t\r\n]/.test(s))s="'"+s;
 return '"'+s.replaceAll('"','""')+'"';
};
export const numeric=(n,d)=>Number.isFinite(n)?String(d===undefined?n:Number(n.toFixed(d))):'';
const interpretation='Historical source model sampled in fictional gameplay; not a live measurement, navigable route, landing assessment or stated accuracy. Model coordinates and display precision only; slope is an approximate mesh gradient.';
export function surveyJournalCSV(m){
 const rows=surveyJournal(m);if(!rows.length)return null;
 const lines=[columns.join(',')];
 for(const [index,r] of rows.entries()){
  const site=marsGroundSurveySite(r.siteId),decimals=r.sourceSpacingM>=10?3:4;
  lines.push([index+1,textCell('historical-source-model'),textCell(r.siteId),textCell(site.name),
   numeric(r.latitudeDeg,decimals),numeric(r.longitudeDeg,decimals),numeric(r.xM,1),numeric(r.zM,1),numeric(r.elevationM),numeric(r.slopeDeg),
   numeric(r.sourceSpacingM,3),numeric(r.displaySpacingM,3),numeric(r.missionGameSeconds,1),numeric(r.surveyElapsedSeconds,1),
   textCell(r.sourceEpoch),textCell(r.sourceUrl),textCell(r.uncertainty),textCell(interpretation)].join(','));
 }
 // UTF-8 BOM and CRLF retain source punctuation in common spreadsheet apps.
 return '\uFEFF'+lines.join('\r\n')+'\r\n';
}
export function downloadSurveyJournalCSV(m,options){return downloadSurveyCSV(surveyJournalCSV(m),SURVEY_CSV_FILENAME,options);}
export function downloadSurveyCSV(csv,filename,{doc=globalThis.document,urlApi=globalThis.URL,schedule=globalThis.setTimeout}={}){
 if(!csv||!doc?.body||typeof urlApi?.createObjectURL!=='function')return false;
 let url,a;
 try{
  url=urlApi.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  a=doc.createElement('a');a.href=url;a.download=filename;a.hidden=true;doc.body.append(a);a.click();return true;
 }catch{return false;}
 finally{
  a?.remove();if(url) schedule(()=>urlApi.revokeObjectURL(url),30000);
 }
}
