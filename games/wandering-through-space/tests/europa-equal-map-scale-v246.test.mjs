import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three/three.module.min.js';
import {loadSurveyTerrain} from '../src/europa-yelland-survey-v212.mjs';
import {drawSurveyMap} from '../src/planet-survey-map-raster-v172.mjs';
class Canvas{constructor(W=1,H=1,doc){this.width=W;this.height=H;this.ownerDocument=doc;this.ctx=new Ctx(this)}getContext(){return this.ctx}}
class Ctx{constructor(canvas){this.canvas=canvas;this.rect=[];this.mark=[];this.blits=0;this.globalAlpha=1;this.globalCompositeOperation='source-over';this.filter='none';this.shadowBlur=this.shadowOffsetX=this.shadowOffsetY=0;}getTransform(){return{isIdentity:true}}fillRect(...r){this.rect.push([this.fillStyle,...r])}beginPath(){}arc(x,z,r){this.mark.push([x,z,r])}fill(){}drawImage(src,x,z){assert.equal(x,0);assert.equal(z,0);this.rect=src.ctx.rect;this.blits++}}
const doc={createElement:()=>new Canvas(1,1,doc)};
const fetchImpl=async u=>new Response(await readFile(new URL(u))),textureLoader=async()=>new T.DataTexture(new Uint8Array(417*185*4),417,185);
test('actual registered Europa DTM low/high crop: true metric projection, source cell bounds, stationary cache and marker parity',async()=>{
 for(const options of [{software:true,quality:'low'},{software:false,quality:'high'}]){
  const {field:f,root}=await loadSurveyTerrain({...options,fetchImpl,textureLoader}),anchor={x:f.start.x,z:f.start.z},v={active:true,id:'europa',field:f,anchor,position:{...anchor}};
  for(const [W,H] of [[540,360],[256,256],[540,270]]){const c=new Canvas(W,H,doc),s=Math.min(W/f.size.x,H/f.size.z),w=f.size.x*s,h=f.size.z*s,left=(W-w)/2,top=(H-h)/2,position=()=>c.ctx.mark.at(-1);
   const current={x:anchor.x,z:anchor.z};v.position={...current};drawSurveyMap(v,c);const start=position();assert.equal(c.ctx.blits,1);assert.deepEqual(start.slice(0,2),c.ctx.mark.at(-2).slice(0,2));
   const rect=c.ctx.rect.slice(1);assert(rect.length>400);const minX=Math.min(...rect.map(r=>r[1])),minZ=Math.min(...rect.map(r=>r[2])),maxX=Math.max(...rect.map(r=>r[1]+r[3])),maxZ=Math.max(...rect.map(r=>r[2]+r[4]));
   assert.equal(minX,Math.round(left));assert.equal(minZ,Math.round(top));assert.equal(maxX,Math.round(left+w));assert.equal(maxZ,Math.round(top+h));assert(rect.every(r=>r[3]>=0&&r[4]>=0));
   const area=rect.reduce((a,r)=>a+r[3]*r[4],0);assert.equal(area,(maxX-minX)*(maxZ-minZ));
   for(const [dx,dz] of [[100,0],[0,100],[100,100]]){v.position={x:current.x+dx,z:current.z+dz};drawSurveyMap(v,c);const p=position();assert(Math.abs(p[0]-start[0]-dx*s)<1e-10);assert(Math.abs(p[1]-start[1]-dz*s)<1e-10);assert.equal(c.ctx.mark.at(-2)[0],start[0]);assert.equal(c.ctx.mark.at(-2)[1],start[1]);}
   assert.equal(c.ctx.blits,4);assert.equal(c.ctx.rect.length,rect.length+1);
   const fallback=new Canvas(W,H,doc);fallback.ctx.drawImage=null;drawSurveyMap(v,fallback);assert.deepEqual(fallback.ctx.rect,c.ctx.rect);assert.deepEqual(fallback.ctx.mark,c.ctx.mark.slice(-2));
   console.log(options,W,H,'actual extent',f.size.x,f.size.z,'old unequal px per 100m',W/f.size.x*100,H/f.size.z*100,'new both',s*100,'terrain box',minX,minZ,maxX,maxZ);
  }
  root.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});
 }
});
