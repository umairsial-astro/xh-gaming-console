import * as T from '../vendor/three/three.module.min.js';
import fs from 'node:fs/promises';import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),sharp=require('sharp'),{createCanvas}=require('@napi-rs/canvas');
globalThis.Image=class{};globalThis.self=globalThis;globalThis.navigator??={userAgent:'Node'};
const listeners=new Map;globalThis.document={hidden:false,addEventListener(k,v){listeners.set(k,v)},removeEventListener(k,v){listeners.delete(k)},createElement(tag){if(tag==='canvas'){const c=createCanvas(512,512),get=c.getContext.bind(c);c.getContext=(type,...a)=>type==='webgl2'?null:get(type,...a);c.style={};c.setAttribute=()=>{};return c;}return {style:{},setAttribute(){}}}};
globalThis.ResizeObserver=class{observe(){}disconnect(){}};globalThis.devicePixelRatio=1;
const raf=new Map;let id=0;globalThis.requestAnimationFrame=cb=>{const n=++id;raf.set(n,cb);return n};globalThis.cancelAnimationFrame=n=>raf.delete(n);
const host=()=>({dataset:{},children:[],className:'',style:{},parentElement:{style:{setProperty(){},removeProperty(){}}},replaceChildren(...x){this.children=x},append(x){this.children.push(x)},getBoundingClientRect(){return {width:740,height:420}}});

const baseFetch=globalThis.fetch;
globalThis.fetch=async (url,opts)=>{const s=typeof url==='string'?url:url.url||String(url);if(s.startsWith('file:')){const b=await fs.readFile(fileURLToPath(s));return new Response(b,{status:200});}return baseFetch(url,opts);};
globalThis.createImageBitmap=async blob=>{const {data,info}=await sharp(Buffer.from(await blob.arrayBuffer())).ensureAlpha().raw().toBuffer({resolveWithObject:true});return {data:new Uint8Array(data),width:info.width,height:info.height,close(){}};};
T.TextureLoader.prototype.load=function(url,ok,progress,fail){const t=new T.DataTexture();(async()=>{const b=url.startsWith('data:')?Buffer.from(url.split(',')[1],'base64'):await fs.readFile(url.startsWith('file:')?fileURLToPath(url):url);const {data,info}=await sharp(b).ensureAlpha().raw().toBuffer({resolveWithObject:true});t.image={data:new Uint8Array(data),width:info.width,height:info.height};t.flipY=true;t.needsUpdate=true;ok?.(t);})().catch(fail);return t;};



const {prepareCinematicChapter,frameCinematicRecord,disposeCinematicRecord,SHOTS,cinematicPlan}=await import('../src/cinematic-v131.mjs');
const {RenderStage}=await import('../src/render-stage-continuity-v124.mjs');
const sizes=[[1366,768],[844,390],[667,375],[480,330]];
let legacyClips=0,frames=0,minimum=Infinity,maximum=-Infinity,minimumY=Infinity,maximumY=-Infinity;
for(const software of [true,false]){
 const h=host();h.getBoundingClientRect=()=>({width:480,height:330});const stage=new RenderStage(h,'low');
 const rec=await prepareCinematicChapter(1,{stage,software,quality:software?'low':'high'}),camera=new T.PerspectiveCamera(45,1,.035,300);
 for(const [w,h] of sizes){
  camera.aspect=w/h;camera.updateProjectionMatrix();
  for(let k=0;k<=80;k++){
   const u=.32+.399999*k/80,p=cinematicPlan(1,u),t=u*SHOTS[1].duration;
   const measure=plan=>{
    const {mode}=frameCinematicRecord(rec,camera,plan,t);assert.equal(mode,'hole');
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,count=0,vertices=0;
    const v=new T.Vector3();
    rec.ship.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes.position)return;const g=o.geometry;vertices+=g.attributes.position.count;g.computeBoundingBox();const {min,max}=g.boundingBox;
      // Each convex transformed local mesh AABB is conservative for all its actual vertices.
      for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z]){
       v.set(x,y,z).applyMatrix4(o.matrixWorld);const eye=v.clone().applyMatrix4(camera.matrixWorldInverse);assert(eye.z<-camera.near);v.project(camera);minX=Math.min(minX,v.x);maxX=Math.max(maxX,v.x);minY=Math.min(minY,v.y);maxY=Math.max(maxY,v.y);count++;
      }
    });assert(count>=8&&vertices>10000,'actual source mesh geometry measured: '+count+' '+vertices);return {minX,maxX,minY,maxY};
   };
   const old=measure({...p,look:[-5,0,0]}),now=measure(p);
   if(old.maxX>1)legacyClips++;
   assert(now.minX>-.90&&now.maxX<.90&&now.minY>-.90&&now.maxY<.90,JSON.stringify({software,w,h,u,now}));
   assert(now.maxX>0&&now.minX>-.25,'ship remains foreground right, not shifted across source plate');
   minimum=Math.min(minimum,now.minX);maximum=Math.max(maximum,now.maxX);minimumY=Math.min(minimumY,now.minY);maximumY=Math.max(maximumY,now.maxY);frames++;
  }
 }
 disposeCinematicRecord(rec);stage.destroy();
}
assert(legacyClips>0);console.log('PASS source native hull bounds, low/high, 4 viewport aspects, 81 shot samples each', {frames,legacyClips,minimum,maximum,minimumY,maximumY});
