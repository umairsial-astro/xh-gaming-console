import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import * as T from '../vendor/three/three.module.min.js';
import {makeMission} from '../src/state-mars-v119.mjs';
import {loadGaleHiriseSurvey} from '../src/mars-gale-hirise-source-v297.mjs';
import {loadEberswaldeCtxSurvey} from '../src/mars-eberswalde-ctx-source-v301.mjs';
import {surveySourceReading,appendSurveyObservation,surveyJournal} from '../src/survey-observation-state-v306.mjs';
import {surveyJournalCSV,downloadSurveyJournalCSV,SURVEY_CSV_FILENAME} from '../src/survey-journal-export-v321.mjs';
import {renderSurveyJournal} from '../src/survey-scanner-world-v306.mjs';
const sharp=createRequire(import.meta.url)('sharp'),read=url=>readFile(new URL(url)).then(b=>new Response(b,{status:200})),textureLoader=async data=>{const {width,height}=await sharp(Buffer.from(data)).metadata();return new T.Texture({width,height});};
const load=fn=>fn({software:true,quality:'low',fetchImpl:read,textureLoader});
const sample=(f,m,x,z,slope=true)=>{const r=surveySourceReading({active:true,measured:true,field:f,position:new T.Vector3(x,f.heightAt(x,z),z),velocityY:0,elapsed:13},m);assert(r);return slope?r:{...r,slopeDeg:null};};
const parse=csv=>JSON.parse(execFileSync('python',['-c','import csv,sys,io,json; print(json.dumps(list(csv.DictReader(io.StringIO(sys.stdin.read().lstrip(chr(65279))))),ensure_ascii=True))'],{input:csv,encoding:'utf8'}));
test('historical CSV from different real registered Mars source fields, exact journal order, units, source context, no private mission data or mutation',async()=>{
 const m=makeMission();assert.equal(surveyJournalCSV(m),null);
 const gale=(await load(loadGaleHiriseSurvey)).field,eb=(await load(loadEberswaldeCtxSurvey)).field;
 for(const f of [gale,eb])for(const sign of [-1,1])assert(appendSurveyObservation(m,sample(f,m,sign*f.displaySpacingM*3,sign*f.displaySpacingM*4,sign>0)).ok);
 m.surveyObservations.push({...m.surveyObservations[0],siteId:'not registered'});
 const before=JSON.stringify(m),csv=surveyJournalCSV(m);assert(csv.startsWith('\uFEFF'));assert(csv.endsWith('\r\n'));const rows=parse(csv),logged=surveyJournal(m);
 assert.equal(rows.length,4);assert.equal(csv.includes(m.id),false);assert.equal(csv.includes(m.createdAt),false);assert.equal(csv.includes('inventory'),false);
 for(const [i,r]of rows.entries()){
  const l=logged[i],d=l.sourceSpacingM>=10?3:4;assert.equal(r.observation_number,String(i+1));assert.equal(r.record_type,'historical-source-model');assert.equal(r.site_id,l.siteId);
  assert.equal(Number(r.latitude_deg_signed),Number(l.latitudeDeg.toFixed(d)));assert.equal(Number(r.longitude_deg_east_0_360),Number(l.longitudeDeg.toFixed(d)));
  assert.equal(Number(r.source_plane_east_m),Number(l.xM.toFixed(1)));assert.equal(Number(r.source_plane_south_m),Number(l.zM.toFixed(1)));
  assert.equal(Number(r.rounded_areoid_elevation_m),l.elevationM);assert.equal(r.approx_mesh_slope_deg,l.slopeDeg===null?'':String(l.slopeDeg));assert.equal(Number(r.dem_posting_m),Number(l.sourceSpacingM.toFixed(3)));assert.equal(Number(r.display_mesh_stride_m),Number(l.displaySpacingM.toFixed(3)));
  assert.equal(r.source_epoch,l.sourceEpoch);assert.equal(r.source_url,l.sourceUrl);assert.equal(r.source_uncertainty,l.uncertainty);assert.match(r.interpretation,/not a live measurement, navigable route, landing assessment/);
 }
 assert.equal(JSON.stringify(m),before);assert.equal(surveyJournalCSV(m),csv);
 // Malformed external/save text must not become an executable spreadsheet formula.
 const unsafe={...logged[0],sourceEpoch:'  =SUM(1,2)',uncertainty:'\t@x,"quoted"\nnew line'};
 const adversarial={surveyObservations:[unsafe]};const out=parse(surveyJournalCSV(adversarial))[0];assert.equal(out.source_epoch,"'  =SUM(1,2)");assert.equal(out.source_uncertainty,"'\t@x,\"quoted\"\nnew line");assert.equal(Number(out.rounded_areoid_elevation_m),unsafe.elevationM);
 console.log('actual historical Gale and Eberswalde fields: 4 validated exported rows, source and precision preserved, formula-leading restored text neutralized, no state change');
});
test('local download requests one explicit blob and cleans it up; archived backpack control only when observations exist',async()=>{
 const m=makeMission(),f=(await load(loadGaleHiriseSurvey)).field;assert(appendSurveyObservation(m,sample(f,m,0,0)).ok);
 let blob,anchor,clicks=0,revoked=0,scheduled,removed=0;
 const doc={body:{append(a){assert.equal(a,anchor);}},createElement(tag){assert.equal(tag,'a');return anchor={click(){clicks++;},remove(){removed++;}};}};
 const urlApi={createObjectURL(b){blob=b;return 'blob:fixture';},revokeObjectURL(url){assert.equal(url,'blob:fixture');revoked++;}};
 const schedule=(fn,ms)=>{assert.equal(ms,30000);scheduled=fn;};
 assert.equal(downloadSurveyJournalCSV(makeMission(),{doc,urlApi,schedule}),false);assert.equal(clicks,0);
 assert(downloadSurveyJournalCSV(m,{doc,urlApi,schedule}));assert.equal(clicks,1);assert.equal(removed,1);assert.equal(anchor.download,SURVEY_CSV_FILENAME);assert.equal(anchor.href,'blob:fixture');assert.equal(anchor.hidden,true);assert.equal(blob.type,'text/csv;charset=utf-8');assert.equal(await blob.text(),surveyJournalCSV(m).slice(1));scheduled();assert.equal(revoked,1);
 class E{constructor(tag){this.tagName=tag;this.children=[];this.events={};this.textContent='';}append(...nodes){this.children.push(...nodes);}setAttribute(k,v){this[k]=v;}addEventListener(k,f){this.events[k]=f;}}
 const dom={createElement:tag=>new E(tag)},host=new E('div'),find=(n,id)=>n.id===id?n:n.children.map(c=>find(c,id)).find(Boolean);
 renderSurveyJournal({m:makeMission(),overlay:'inventory'},host,dom);assert.equal(host.children.length,0);
 const world={m,overlay:'inventory'};renderSurveyJournal(world,host,dom);const button=find(host,'survey-journal-export');assert(button);assert.equal(button.type,'button');assert.equal(button.textContent,'Download observations CSV');assert(button.events.click);world.overlay=null;button.events.click();
 assert.deepEqual(parse(surveyJournalCSV(m)).length,1);
});
