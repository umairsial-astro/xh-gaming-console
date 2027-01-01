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

test('actual source map after rebase draws both correctly centred game limit rings, preserving original chart and heading',async()=>{
 const rec=createGaleSurvey(await source('local'),{software:true,context:await source('context')});rec.park={x:26,z:0};
 const old=globalThis.document;globalThis.document={createElement:()=>createCanvas(1,1)};
 try{
  for(const [W,H] of [[256,256],[540,360],[390,195]]){
   const canvas=createCanvas(W,H),ctx=canvas.getContext('2d'),q={crewXZ:null,offsetXZ:[224,0],groundPose:{x:26,z:0,yaw:0},heading:0,mapMarks:{pilot:null}};
   const before=JSON.stringify(q),arcs=[],draw=ctx.arc.bind(ctx),dash=ctx.setLineDash.bind(ctx);let pattern=[];
   ctx.setLineDash=p=>{pattern=p.slice();return dash(p);};ctx.arc=(x,y,r,...rest)=>{arcs.push({x,y,r,pattern:pattern.slice()});return draw(x,y,r,...rest);};
   assert(drawAstraGroundMap(canvas,rec,q));const p=groundMapProjection(canvas,q),original=p.project(-26,0),current=p.project(0,0);
   assert(arcs.some(a=>Math.hypot(a.x-original[0],a.y-original[1])<1e-9&&Math.abs(a.r-p.k*250)<1e-9&&!a.pattern.length));
   assert(arcs.some(a=>Math.hypot(a.x-current[0],a.y-current[1])<1e-9&&Math.abs(a.r-p.k*250)<1e-9&&a.pattern.join(',')==='3,4'));
   assert.deepEqual(pattern,[]);assert.equal(JSON.stringify(q),before);
  }
 }finally{globalThis.document=old;}
});

test('rebased original pad label avoids current ring, actual ship, source marker and scale while retaining exact projected square',async()=>{
 const rec=createGaleSurvey(await source('local'),{software:true,context:await source('context')});
 const old=globalThis.document;globalThis.document={createElement:()=>createCanvas(1,1)};
 try{
  for(const [W,H] of [[256,256],[540,360],[390,195],[160,160]])for(const [x,z] of [[31,0],[-31,0],[0,31],[0,-31]]){
   rec.park={x,z};const canvas=createCanvas(W,H),ctx=canvas.getContext('2d'),q={crewXZ:null,offsetXZ:[0,0],groundPose:{x,z,yaw:0},heading:0,mapMarks:{pilot:[-80,0]}};
   const project=groundMapProjection(canvas,q),orig=project.project(-x,-z),current=project.project(0,0),ref=project.project(-80,0),texts=[],rects=[];
   const normalText=ctx.fillText.bind(ctx),normalRect=ctx.strokeRect.bind(ctx);
   ctx.fillText=(t,tx,ty)=>{texts.push({t,x:tx,y:ty,w:ctx.measureText(t).width});return normalText(t,tx,ty);};
   ctx.strokeRect=(...a)=>{rects.push(a);return normalRect(...a);};
   const snap=JSON.stringify(q);assert(drawAstraGroundMap(canvas,rec,q));assert.equal(JSON.stringify(q),snap);
   assert(rects.some(a=>Math.abs(a[0]+4-orig[0])<1e-9&&Math.abs(a[1]+4-orig[1])<1e-9&&a[2]===8&&a[3]===8));
   const found=texts.find(x=>x.t==='Original pad');
   if(project.D>=179)assert(found,'expanded/source map keeps original pad label '+[W,H,x,z]);
   if(!found)continue;
   const box=[found.x-4,found.y-11,Math.ceil(found.w)+8,16],outside=(p,r)=>box[0]+box[2]<=p[0]-r||box[0]>=p[0]+r||box[1]+box[3]<=p[1]-r||box[1]>=p[1]+r;
   assert(outside(current,28),'label must not obscure current ship/heading');assert(outside(ref,8),'label must not obscure map reference');assert(box[0]>=project.left+2&&box[1]>=project.top+2&&box[0]+box[2]<=project.left+project.D-2&&box[1]+box[3]<=project.top+project.D-2);
  }
 }finally{globalThis.document=old;}
});
