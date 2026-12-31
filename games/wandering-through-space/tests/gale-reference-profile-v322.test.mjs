import test from 'node:test';import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';import {createRequire} from 'node:module';import * as T from '../vendor/three/three.module.min.js';
import {decodeMarsTile} from '../src/mars-source-terrain-v119.mjs';import {createGaleSurvey} from '../src/mars-gale-survey-v175.mjs';import {sampleAstraGalePark} from '../src/astra-gale-ground-v226.mjs';
import {galeReferenceProfile,drawGaleReferenceProfile} from '../src/gale-reference-profile-v322.mjs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
async function load(k){const u=new URL('../assets/mars-gale-'+k+'/',import.meta.url);const t=decodeMarsTile(JSON.parse(await readFile(new URL('manifest.json',u))),await readFile(new URL('height.bin',u)));t.texture=new T.Texture();return t;}
test('actual registered Gale local and context mesh sample profiles retain exact terrain, source spacing and coordinates',async()=>{
 for(const software of [true,false]){
  const rec=createGaleSurvey(await load('local'),{software,context:await load('context')});rec.park=sampleAstraGalePark(rec.field,rec.root.children[0]);assert(rec.park);const f=rec.field;
  const local=galeReferenceProfile(rec,[80,-40]);assert(local.local);assert.equal(local.strideM,software?4:2);assert(local.points.length>=3&&local.points.length<=33);assert(local.spacingM>=local.strideM);
  const outer=galeReferenceProfile(rec,[230,-12]);assert(!outer.local);assert(outer.strideM>=Math.max(12,f.contextCollision.maxRadialSpacingM,f.contextCollision.maxTangentialSpacingM));assert(outer.spacingM>=outer.strideM);assert(outer.points.length<local.points.length);
  for(const [mark,profile] of [[[80,-40],local],[[230,-12],outer]]){
   assert.equal(profile.relativeM,f.heightAt(...mark)-f.heightAt(0,0));
   const geo=f.geoAt(...mark);assert.equal(profile.latitudeDeg,geo.latitudeDeg);assert.equal(profile.longitudeDeg,geo.longitudeDeg);
   for(const p of profile.points){const t=p.distanceM/profile.distanceM;assert(Math.abs(p.relativeM-(f.heightAt(mark[0]*t,mark[1]*t)-f.heightAt(0,0)))<1e-9);}
   const canvas=createCanvas(1,1);assert(drawGaleReferenceProfile(canvas,profile));const ctx=canvas.getContext('2d'),rgb=ctx.getImageData(0,0,620,220).data;let cyan=0,gold=0;for(let i=0;i<rgb.length;i+=4){if(rgb[i]<150&&rgb[i+1]>180&&rgb[i+2]>175)cyan++;if(rgb[i]>200&&rgb[i+1]>150&&rgb[i+2]<140)gold++;}assert(cyan>200&&gold>100);
  }
  const short=galeReferenceProfile(rec,[1,.5]);assert(short&&short.points.length===0&&short.spacingM===null);assert(!galeReferenceProfile(rec,[2000,2000]));assert(!galeReferenceProfile(rec,[NaN,0]));assert(!galeReferenceProfile({...rec,field:{...f,sourceEpoch:'fake'}},[80,-40]));
  assert(!galeReferenceProfile({...rec,park:{...rec.park,x:1}},[80,-40]));
  console.log({software,local:local.points.length,localStep:local.spacingM,outer:outer.points.length,outerStep:outer.spacingM,localDelta:local.relativeM,outerDelta:outer.relativeM});
 }
});
