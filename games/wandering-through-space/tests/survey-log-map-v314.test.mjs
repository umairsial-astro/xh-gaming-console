import test from 'node:test';import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';import {createRequire} from 'node:module';import * as T from '../vendor/three/three.module.min.js';
import {loadGaleHiriseSurvey} from '../src/mars-gale-hirise-source-v297.mjs';
import {loadEberswaldeCtxSurvey} from '../src/mars-eberswalde-ctx-source-v301.mjs';
import {surveySourceReading,appendSurveyObservation,surveyJournal} from '../src/survey-observation-state-v306.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';
import {surveyLogMapPoints,surveyLogMapCoordinates,describeSurveyLogReference,drawSurveyLogMap,surveyFieldDirection} from '../src/survey-log-map-v314.mjs';
import {drawSurveyMap,surveyLayout} from '../src/planet-survey-map-raster-v172.mjs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas'),sharp=createRequire(import.meta.url)('sharp'),read=url=>readFile(new URL(url)).then(b=>new Response(b,{status:200})),textureLoader=async data=>{const {width,height}=await sharp(Buffer.from(data)).metadata();return new T.Texture({width,height});};
const load=fn=>fn({software:true,quality:'low',fetchImpl:read,textureLoader});
const sample=(f,m,x,z)=>surveySourceReading({active:true,measured:true,field:f,position:new T.Vector3(x,f.heightAt(x,z),z),velocityY:0,elapsed:10},m);
test('historical source log map: exact registered horizontal projection, source/epoch/stride gates, no mutation, anchor and player overdraw',async()=>{
 const gale=(await load(loadGaleHiriseSurvey)).field,eb=(await load(loadEberswaldeCtxSurvey)).field,high=(await loadGaleHiriseSurvey({software:false,quality:'high',fetchImpl:read,textureLoader})).field,m=makeMission();
 for(const f of [gale,eb])for(const sign of [-1,1])assert(appendSurveyObservation(m,sample(f,m,sign*3*f.displaySpacingM,sign*4*f.displaySpacingM)).ok);
 const rows=surveyJournal(m),snap=JSON.stringify(m);const v={active:true,measured:true,id:'mars',field:gale,anchor:{x:rows[0].xM,z:rows[0].zM},position:{x:rows[1].xM,z:rows[1].zM}};
 let points=surveyLogMapPoints(v,m);assert.deepEqual(points.map(p=>p.id),[1,2]);assert.equal(surveyLogMapPoints(v,m),points);
 const other={...v,field:eb};assert.deepEqual(surveyLogMapPoints(other,m).map(p=>p.id),[3,4]);assert.deepEqual(surveyLogMapPoints({...v,field:high},m).map(p=>p.id),[1,2]);
 assert.deepEqual(surveyLogMapPoints({...v,active:false},m),[]);assert.deepEqual(surveyLogMapPoints({...v,measured:false},m),[]);assert.deepEqual(surveyLogMapPoints({...v,field:{...gale,geographicSourceValidated:false}},m),[]);assert.deepEqual(surveyLogMapPoints({...v,field:{...gale,bounds:null}},m),[]);
 const bad={...m,surveyObservations:[{...rows[0],sourceEpoch:'different source'},{...rows[1],elevationM:rows[1].elevationM+10},rows[2],rows[3]]};assert.deepEqual(surveyLogMapPoints({...v},bad),[]);
 const activeHigh={...v,field:high},highPoints=surveyLogMapPoints(activeHigh,m),text=describeSurveyLogReference({points:highPoints,pair:[1,2],focus:1,position:v.position,displaySpacingM:high.displaySpacingM});assert.match(text,/different displayed mesh stride/);assert.match(text,/Read-only, not a waypoint/);
 for(const [W,H]of [[540,360],[844,390]]){
  const layout=surveyLayout(v,W,H),P=surveyLogMapCoordinates(points[0],gale,layout),Q=surveyLogMapCoordinates(points[1],gale,layout),scale=layout.w/gale.size.x;assert(Math.abs(scale-layout.h/gale.size.z)<1e-12);assert(Math.abs((Q.x-P.x)-(points[1].x-points[0].x)*scale)<1e-10);assert(Math.abs((Q.y-P.y)-(points[1].z-points[0].z)*scale)<1e-10);
  const base=createCanvas(W,H),marked=createCanvas(W,H);drawSurveyMap(v,base);drawSurveyMap(v,marked,(ctx,l,f)=>drawSurveyLogMap(ctx,l,f,{points,pair:[1,2],focus:1}));
  const x=base.getContext('2d').getImageData(0,0,W,H).data,y=marked.getContext('2d').getImageData(0,0,W,H).data;let changes=0;
  for(let i=0;i<y.length;i+=4)if(x[i]!==y[i]||x[i+1]!==y[i+1]||x[i+2]!==y[i+2]){changes++;const u=i/4%W,z=Math.floor(i/4/W);assert(u>=Math.floor(layout.x)&&u<=Math.ceil(layout.x+layout.w)&&z>=Math.floor(layout.z)&&z<=Math.ceil(layout.z+layout.h),'change outside measured crop');}
  assert(changes>30&&changes<W*H*.08);const pixel=p=>Array.from(y.slice(4*(Math.round(p.y)*W+Math.round(p.x)),4*(Math.round(p.y)*W+Math.round(p.x))+3));assert.deepEqual(pixel(P),[170,178,186]);assert.deepEqual(pixel(Q),[255,255,255]);console.log(W,H,'real exact source chart journal-only changed pixels',changes,'anchor/player exact');
 }
 assert.equal(JSON.stringify(m),snap);
 // Dense high-resolution actual source records remain individually selectable,
 // with at most one label per point and the focused label retained.
 const dense=makeMission();for(let j=0;j<4;j++)for(let i=0;i<6;i++)assert(appendSurveyObservation(dense,sample(high,dense,i*2,j*2)).ok);
 const dv={...v,field:high},dp=surveyLogMapPoints(dv,dense);assert.equal(dp.length,24);
 const labels=[],circles=[],dc={save(){},restore(){},beginPath(){},rect(){},clip(){},moveTo(){},lineTo(){},stroke(){},fill(){},arc(x,y,r){circles.push([x,y,r]);},setLineDash(){},measureText:s=>({width:s.length*7}),strokeText(s,x,y){labels.push({s,x,y,w:s.length*7+3,h:13});},fillText(){}};
 const dl=surveyLayout(dv,540,360);drawSurveyLogMap(dc,dl,high,{points:dp,focus:8,pair:[1,24]});assert.equal(circles.length,24);assert(labels.some(l=>l.s==='8'));assert(labels.length<24,'crowded labels must be decluttered');for(let i=0;i<labels.length;i++)for(let j=i+1;j<labels.length;j++){const a=labels[i],b=labels[j];assert(!(a.x<b.x+b.w&&a.x+a.w>b.x&&Math.abs(a.y-b.y)<13),'overlapping labels');}
});

test('field reference follows source-plane bearing and actual view yaw; not a route or waypoint',()=>{
 const p={x:0,z:0},north={x:0,z:-25},east={x:25,z:0},south={x:0,z:25},west={x:-25,z:0};
 for(const [target,grid,cardinal,turn] of [[north,0,'N','Ahead'],[east,90,'E','Right 90°'],[south,180,'S','Behind'],[west,270,'W','Left 90°']]){
  const r=surveyFieldDirection(target,p,0);assert.equal(r.range,25);assert.equal(r.grid,grid);assert.equal(r.cardinal,cardinal);assert.equal(r.turn,turn);
 }
 assert.equal(surveyFieldDirection(east,p,-Math.PI/2).turn,'Ahead');assert.equal(surveyFieldDirection(west,p,Math.PI/2).turn,'Ahead');
 assert.equal(surveyFieldDirection(south,p,-Math.PI/2).turn,'Right 90°');assert.equal(surveyFieldDirection(south,p,Math.PI/2).turn,'Left 90°');
 assert.equal(surveyFieldDirection({x:1,z:-1},p,2*Math.PI).grid,45);
 assert.equal(surveyFieldDirection({x:-.01,z:-30},p,0).grid,0);
 assert.equal(surveyFieldDirection({x:1,z:0},p,0).range,1);
 const near=surveyFieldDirection({x:.5,z:.5},p,Math.PI);assert.equal(near.grid,null);assert.equal(near.relative,null);assert.equal(near.turn,'Near logged point');
 assert.equal(surveyFieldDirection(null,p,0),null);assert.equal(surveyFieldDirection(east,p,NaN),null);assert.equal(surveyFieldDirection(east,{x:NaN,z:0},0),null);
});
