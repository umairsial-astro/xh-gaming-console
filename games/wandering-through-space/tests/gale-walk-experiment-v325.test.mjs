import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createRequire} from 'node:module';import * as T from '../vendor/three/three.module.min.js';
import {decodeMarsTile} from '../src/mars-source-terrain-v119.mjs';import {createGaleSurvey} from '../src/mars-gale-survey-v175.mjs';import {galeWalkReading,galeWalkModel,recordGaleWalkStop,resetGaleWalk,drawGaleWalk} from '../src/gale-walk-experiment-v325.mjs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
async function load(k){const u=new URL('../assets/mars-gale-'+k+'/',import.meta.url);const t=decodeMarsTile(JSON.parse(await readFile(new URL('manifest.json',u))),await readFile(new URL('height.bin',u)));t.texture=new T.Texture();return t;}
test('only actual grounded points in the registered inner Gale DEM; no context seam, mid-hop, stale authorization, other source, carrier changes or saved field state',async()=>{
 for(const software of [true,false]){
  const {root,field}=createGaleSurvey(await load('local'),{software,context:await load('context')}),position=new T.Vector3(0,field.heightAt(0,0),0);
  const v={id:'mars',active:true,measured:true,root,field,position,velocityY:0},m={astraNavigation:{lock:'mars',target:'mars',phase:'Station keeping',route:null,xyz:[1,2,3]},inventory:[]},w={m,planetSurface:v,overlay:'map'},before=JSON.stringify(m);
  const move=(x,z)=>position.set(x,field.heightAt(x,z),z);
  assert(recordGaleWalkStop(w));assert(!recordGaleWalkStop(w));move(0,-11.99);assert(!recordGaleWalkStop(w));move(0,-12.1);position.y+=.05;assert(!galeWalkReading(v));assert(!recordGaleWalkStop(w));move(0,-12.1);v.velocityY=1;assert(!recordGaleWalkStop(w));v.velocityY=0;
  move(0,-160);assert(Number.isFinite(position.y));assert(!galeWalkReading(v));assert(!recordGaleWalkStop(w));move(0,-20);
  w.atlasBridge={active:true};assert(!recordGaleWalkStop(w));w.atlasBridge.active=false;w.overlay='inventory';assert(!recordGaleWalkStop(w));w.overlay='map';m.astraNavigation.lock=null;assert(!recordGaleWalkStop(w));m.astraNavigation.lock='mars';
  assert(recordGaleWalkStop(w));const r=galeWalkModel(w);assert.equal(r.distanceM,20);assert.equal(r.changeM,field.heightAt(0,-20)-field.heightAt(0,0));assert.equal(r.b.latitudeDeg,field.geoAt(0,-20).latitudeDeg);assert.equal(r.strideM,software?4:2);assert(!recordGaleWalkStop(w));assert.equal(JSON.stringify(m),before);
  const canvas=createCanvas(540,360),ctx=canvas.getContext('2d');drawGaleWalk(ctx,{metric:true,x:90,z:0,w:360,h:360},field,r);const rgb=ctx.getImageData(0,0,540,360).data;let cyan=0;for(let i=0;i<rgb.length;i+=4)if(rgb[i]<150&&rgb[i+1]>180&&rgb[i+2]>175&&rgb[i+3]>50)cyan++;assert(cyan>10);
  assert(resetGaleWalk(w));assert.equal(galeWalkModel(w).a,null);assert(recordGaleWalkStop(w));w.planetSurface={...v};assert.equal(galeWalkModel(w).a,null);assert.equal(JSON.stringify(m),before);w.planetSurface.groundEntry={};assert(!galeWalkModel(w));w.planetSurface=v;v.active=false;assert(!galeWalkModel(w));
 }
});
