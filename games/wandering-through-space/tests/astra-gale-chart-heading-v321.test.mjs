import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import * as T from '../vendor/three/three.module.min.js';
import {decodeMarsTile} from '../src/mars-source-terrain-v119.mjs';
import {createGaleSurvey} from '../src/mars-gale-survey-v175.mjs';
import {drawAstraGroundMap,groundMapProjection} from '../src/astra-ground-map-v226.mjs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
async function source(k){
 const b=new URL('../assets/mars-gale-'+k+'/',import.meta.url);
 const t=decodeMarsTile(JSON.parse(await readFile(new URL('manifest.json',b))),await readFile(new URL('height.bin',b)));
 t.texture=new T.Texture();return t;
}
test('actual measured Gale chart: true cardinal headings outside centre dot, pad retained at parking, inverse and source samples unchanged',async()=>{
 const rec=createGaleSurvey(await source('local'),{software:true,context:await source('context')});
 const old=globalThis.document;globalThis.document={createElement:()=>createCanvas(1,1)};
 try{
  for(const [W,H] of [[256,256],[540,360],[390,195]]){
   const canvas=createCanvas(W,H),ctx=canvas.getContext('2d');
   const field=rec.field;let samples=0;
   const s={field:{...field,heightAt(...a){samples++;return field.heightAt(...a);}}};
   const q={crewXZ:null,offsetXZ:[50,45],heading:0,mapMarks:{pilot:[-80,30],crew:null}};
   const project=groundMapProjection(canvas,q),[x,y]=project.project(...q.offsetXZ),white=(x,y)=>{const d=ctx.getImageData(Math.round(x)-1,Math.round(y)-1,3,3).data;for(let i=0;i<d.length;i+=4)if(d[i]>=200&&d[i+1]>=200&&d[i+2]>=200)return true;return false;};
   for(const [angle,dx,dz] of [[0,1,0],[Math.PI/2,0,-1],[Math.PI,-1,0],[-Math.PI/2,0,1]]){
    q.heading=angle;const snapshot=JSON.stringify(q);
    assert(drawAstraGroundMap(canvas,s,q));assert.equal(JSON.stringify(q),snapshot);
    assert(white(x,y));assert(white(x+dx*9,y+dz*9),'white forward arrow beyond dot '+[W,H,angle]);
    assert(!white(x-dx*9,y-dz*9),'no false rear heading '+[W,H,angle]);
    assert.deepEqual(project.inverse(...project.project(50,45)).map(Math.round),[50,45]);
   }
   q.offsetXZ=[0,0];q.heading=0;assert(drawAstraGroundMap(canvas,s,q));
   const [px,py]=project.project(0,0),gold=ctx.getImageData(Math.round(px)-2,Math.round(py-9)-2,5,5).data;
   let padPixels=0;for(let i=0;i<gold.length;i+=4)if(gold[i]>185&&gold[i+1]>145&&gold[i+2]<150)padPixels++;
   assert(padPixels>=4,'gold pad visible under parked craft '+[W,H,padPixels]);
   assert(white(px,py));assert(white(px+7,py));assert.equal(samples,1024,'unchanged cached measured terrain');
  }
 }finally{globalThis.document=old;}
});
