import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import * as T from '../vendor/three/three.module.min.js';
import {loadGaleHiriseSurvey} from '../src/mars-gale-hirise-source-v297.mjs';
import {loadEberswaldeCtxSurvey} from '../src/mars-eberswalde-ctx-source-v301.mjs';
import {surveySourceReading,appendSurveyObservation,surveyJournal} from '../src/survey-observation-state-v306.mjs';
import {compareSurveyEndpoints,sampleSurveyTransect,renderSurveyTransect,surveyTransectCSV} from '../src/survey-transect-v313.mjs';
import {makeMission,normalizeMission} from '../src/state-mars-v119.mjs';
const sharp=createRequire(import.meta.url)('sharp'),read=url=>readFile(new URL(url)).then(b=>new Response(b,{status:200})),textureLoader=async data=>{const {width,height}=await sharp(Buffer.from(data)).metadata();return new T.Texture({width,height});};
const load=fn=>fn({software:true,quality:'low',fetchImpl:read,textureLoader});
function sample(f,m,x,z){return surveySourceReading({active:true,measured:true,field:f,position:new T.Vector3(x,f.heightAt(x,z),z),velocityY:0,elapsed:13},m);}
test('actual registered HiRISE and CTX terrain transects: bounded sample spacing, reverse parity, rounded endpoints only and no mission mutation',async()=>{
 const gale=(await load(loadGaleHiriseSurvey)).field,eb=(await load(loadEberswaldeCtxSurvey)).field,m=makeMission();
 for(const f of [gale,eb]){
  const d=f.displaySpacingM,a=sample(f,m,-3*d,-2*d),b=sample(f,m,4*d,5*d);assert(a&&b);assert(appendSurveyObservation(m,a).ok&&appendSurveyObservation(m,b).ok);
  const snap=JSON.stringify(m),cmp=compareSurveyEndpoints(a,b),rev=compareSurveyEndpoints(b,a);assert(cmp&&rev);assert(Math.abs(cmp.distanceM-Math.hypot(7*d,7*d))<1e-8);assert.equal(cmp.deltaM,b.elevationM-a.elevationM);assert.equal(rev.deltaM+cmp.deltaM,0);assert.equal(cmp.grade.roundingLow+rev.grade.roundingHigh,0);assert.equal(cmp.grade.roundingHigh+rev.grade.roundingLow,0);
  const p=sampleSurveyTransect(a,b,f),r=sampleSurveyTransect(b,a,f);assert(p&&r);assert(p.points.length>=3&&p.points.length<=65);assert(p.spacingM+1e-7>=d);assert.equal(p.points[0].relativeM,0);const base=f.geoAt(a.xM,a.zM).elevationM;assert(Math.abs(p.points.at(-1).relativeM-(f.geoAt(b.xM,b.zM).elevationM-base))<1e-8);for(let i=0;i<p.points.length;i++){const t=i/(p.points.length-1),x=a.xM+(b.xM-a.xM)*t,z=a.zM+(b.zM-a.zM)*t,e=f.geoAt(x,z).elevationM;assert(Math.abs(p.points[i].relativeM-(e-base))<1e-9);assert(Math.abs(r.points.at(-1-i).relativeM-(p.points[i].relativeM-p.points.at(-1).relativeM))<1e-8);}
  assert.equal(p.minM,Math.min(...p.points.map(x=>x.relativeM)));assert.equal(p.maxM,Math.max(...p.points.map(x=>x.relativeM)));assert.equal(JSON.stringify(m),snap);
  assert(!sampleSurveyTransect(a,b,null));assert(!sampleSurveyTransect(a,b,{...f,displaySpacingM:d/2}));assert(!sampleSurveyTransect(a,b,{...f,measuredSourceValidated:false}));assert(!sampleSurveyTransect(a,b,{...f,sourceEpoch:'other'}));assert(!sampleSurveyTransect(a,{...b,elevationM:b.elevationM+10},f));assert(!sampleSurveyTransect(a,b,{...f,geoAt:()=>null}));assert(!compareSurveyEndpoints(a,a));assert(!compareSurveyEndpoints(a,{...b,sourceEpoch:'other'}));assert(!compareSurveyEndpoints(a,{...b,sourceUrl:'unknown'}));
  console.log(f.siteId,'actual historical model transect',p.points.length,'samples spacing',p.spacingM,'relative range',p.minM,p.maxM,'endpoint rounding interval',cmp.grade);
 }
 const [a,b,c]=surveyJournal(m);assert(!compareSurveyEndpoints(a,c));assert(!sampleSurveyTransect(a,b,eb));assert.deepEqual(normalizeMission(JSON.parse(JSON.stringify(m))).surveyObservations,surveyJournal(m));
 const q=sample(gale,m,0,0),short=sample(gale,m,gale.displaySpacingM*1.1,0);assert(q&&short);const shortCmp=compareSurveyEndpoints(q,short);assert(shortCmp&&!shortCmp.grade);assert(!sampleSurveyTransect(q,short,gale));
 const edgeA=sample(gale,m,-100,-100),edgeB=sample(gale,m,100,100);assert(edgeA&&edgeB);assert(sampleSurveyTransect(edgeA,edgeB,gale).points.length<=65);
});

test('same-source selectors, current source preference, high-resolution sample cap and archived read-only comparison',async()=>{
 const gale=(await load(loadGaleHiriseSurvey)).field,eb=(await load(loadEberswaldeCtxSurvey)).field,high=(await loadGaleHiriseSurvey({software:false,quality:'high',fetchImpl:read,textureLoader})).field,m=makeMission();
 for(const f of [gale,eb])for(const sign of [-1,1])assert(appendSurveyObservation(m,sample(f,m,sign*3*f.displaySpacingM,sign*4*f.displaySpacingM)).ok);
 const rows=surveyJournal(m),before=JSON.stringify(m);
 // High-resolution same source is real too, but cannot be silently substituted
 // for previously logged coarse mesh points.
 assert(!sampleSurveyTransect(rows[0],rows[1],high));
 const a=sample(high,m,-100,-100),b=sample(high,m,100,100),p=sampleSurveyTransect(a,b,high);assert(p);assert.equal(p.points.length,65);assert(p.spacingM>=high.displaySpacingM);assert(compareSurveyEndpoints(rows[0],b));
 class E{constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.events={};this.textContent='';this.value='';this.className='';}
 append(...nodes){this.children.push(...nodes);}replaceChildren(...nodes){this.children=nodes;}setAttribute(k,v){this.attrs[k]=String(v);}addEventListener(k,f){this.events[k]=f;}fire(k){this.events[k]?.();}getContext(){return this.canvas?this.canvas.getContext('2d'):null;}
 get width(){return this.canvas?.width||0;}set width(v){if(this.canvas)this.canvas.width=v;}get height(){return this.canvas?.height||0;}set height(v){if(this.canvas)this.canvas.height=v;}}
 const canvas=createRequire(import.meta.url)('@napi-rs/canvas').createCanvas,doc={createElement:t=>{const e=new E(t);if(t==='canvas')e.canvas=canvas(1,1);return e;}};
 const find=(n,id)=>n.id===id?n:n.children.map(c=>find(c,id)).find(Boolean);
 const src=new E('section');renderSurveyTransect({m},src,rows,doc,eb);
 const A=find(src,'survey-transect-a'),B=find(src,'survey-transect-b');assert(A&&B);assert.equal(A.value,'2');assert.deepEqual(B.children.map(o=>o.value),['3']);assert(find(src,'survey-transect-profile'));assert(find(src,'survey-transect-export'));A.value='1';A.fire('change');assert.deepEqual(B.children.map(o=>o.value),['0']);assert(!find(src,'survey-transect-profile'));assert(!find(src,'survey-transect-export'));assert.equal(JSON.stringify(m),before);
 const archived=new E('section');renderSurveyTransect({m},archived,rows,doc,null);assert.equal(find(archived,'survey-transect-a').value,'0');assert(!find(archived,'survey-transect-profile'));assert(!find(archived,'survey-transect-export'));assert(find(archived,'survey-transect-result').children.some(x=>x.textContent.includes('no interpolated terrain')));assert.equal(JSON.stringify(m),before);
 const lone=new E('section');renderSurveyTransect({m},lone,[rows[0]],doc,gale);assert(!find(lone,'survey-transect-a'));assert(lone.children[0].children.some(x=>x.textContent.includes('Log at least two')));
});

test('portable historical transect reports preserve every actual plotted sample, source context and reversal',async()=>{
 const m=makeMission(),gale=(await load(loadGaleHiriseSurvey)).field,eb=(await load(loadEberswaldeCtxSurvey)).field;
 const parse=csv=>JSON.parse(execFileSync('python',['-c','import csv,sys,io,json; print(json.dumps(list(csv.DictReader(io.StringIO(sys.stdin.read().lstrip(chr(65279))))),ensure_ascii=True))'],{input:csv,encoding:'utf8'}));
 for(const f of [gale,eb])for(const sign of [-1,1])assert(appendSurveyObservation(m,sample(f,m,sign*f.displaySpacingM*4,sign*f.displaySpacingM*3)).ok);
 const rows=surveyJournal(m),before=JSON.stringify(m);
 for(const [f,i,j]of [[gale,0,1],[gale,1,0],[eb,2,3],[eb,3,2]]){
  const A=rows[i],B=rows[j],p=sampleSurveyTransect(A,B,f),csv=surveyTransectCSV(rows,i,j,f),actual=parse(csv);
  assert(csv.startsWith('\uFEFF')&&csv.endsWith('\r\n'));assert(!csv.includes(m.id));assert.equal(actual.length,p.points.length);
  for(const [k,r]of actual.entries()){
   const t=k/(actual.length-1),x=A.xM+(B.xM-A.xM)*t,z=A.zM+(B.zM-A.zM)*t;
   assert.equal(+r.sample_number,k+1);assert.equal(+r.point_a_observation,i+1);assert.equal(+r.point_b_observation,j+1);
   assert.equal(r.site_id,A.siteId);assert.equal(+r.distance_from_a_m,+p.points[k].distanceM.toFixed(1));
   assert.equal(+r.source_plane_east_m,+x.toFixed(1));assert.equal(+r.source_plane_south_m,+z.toFixed(1));
   assert.equal(+r.model_areoid_elevation_m,+f.geoAt(x,z).elevationM.toFixed(1));assert.equal(+r.relative_model_elevation_from_a_m,+p.points[k].relativeM.toFixed(1));
   assert.equal(+r.dem_posting_m,+A.sourceSpacingM.toFixed(3));assert.equal(+r.display_mesh_stride_m,+A.displaySpacingM.toFixed(3));assert.equal(+r.profile_sample_spacing_m,+p.spacingM.toFixed(3));
   assert.equal(r.vertical_datum,A.datum);assert.equal(r.source_epoch,A.sourceEpoch);assert.equal(r.source_url,A.sourceUrl);assert.equal(r.source_uncertainty,A.uncertainty);assert.match(r.interpretation,/not measurement accuracy, live data, travelled path or route assessment/);
  }
  assert.equal(+actual[0].relative_model_elevation_from_a_m,0);console.log('actual portable profile',A.siteId,i+1,'→',j+1,actual.length,'samples');
 }
 assert.equal(surveyTransectCSV(rows,0,2,gale),null);assert.equal(surveyTransectCSV(rows,0,1,null),null);assert.equal(surveyTransectCSV(rows,0,1,eb),null);assert.equal(surveyTransectCSV(rows,0,0,gale),null);assert.equal(surveyTransectCSV(rows,0,1,{...gale,sourceEpoch:'wrong'}),null);
 const unsafe=rows.map(r=>({...r,uncertainty:'  =SUM(1,2)'}));assert.equal(parse(surveyTransectCSV(unsafe,0,1,gale))[0].source_uncertainty,"'  =SUM(1,2)");
 assert.equal(JSON.stringify(m),before);
});
