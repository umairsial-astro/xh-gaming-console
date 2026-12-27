import {test} from 'node:test';import assert from 'node:assert/strict';
import {drawSurveyMap} from '../src/planet-survey-map-raster-v172.mjs';
// Exact .55.3 / v171 pre-cache implementation, used only as pixel/operation reference.
function oldMap(v,canvas){const ctx=canvas.getContext('2d'),f=v.field,n=f.resolution,W=canvas.width,H=canvas.height;ctx.fillStyle='#111315';ctx.fillRect(0,0,W,H);let lo=Infinity,hi=-Infinity;for(const y of f.grid)if(Number.isFinite(y)){lo=Math.min(lo,y);hi=Math.max(hi,y);}for(let z=0;z<n;z+=2)for(let x=0;x<n;x+=2){const y=f.grid[z*n+x];if(!Number.isFinite(y))continue;const l=30+Math.round(145*(y-lo)/Math.max(1,hi-lo));ctx.fillStyle=`rgb(${l},${l},${l})`;ctx.fillRect(x/n*W,z/n*H,Math.ceil(W/n*2),Math.ceil(H/n*2));}const mark=(p,color,r)=>{const x=(p.x-f.bounds.min.x)/f.size.x*W,z=(p.z-f.bounds.min.z)/f.size.z*H;ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,z,r,0,Math.PI*2);ctx.fill();};mark(v.anchor,'#aab2ba',5);mark(v.position,'#ffffff',3);}
// Real current native source meshes and registered elevation grids; no generated
// geometry, approximated source values or committed duplicate fixtures.
import {fetchLocal} from '../qa/node-gltf-shim.mjs';
import {loadRubySurveyTerrain} from '../src/earth-ruby-survey-v169.mjs';
import {loadNathairSurveyTerrain} from '../src/mercury-nathair-survey-v170.mjs';
import {loadModel,releaseModel} from '../src/planetary-assets-v168.mjs';
globalThis.fetch=fetchLocal;
const fixture=[];
for(const [name,result] of [
 ['Earth/Ruby Beach',await loadRubySurveyTerrain({loadModel,releaseModel})],
 ['Mercury/Nathair low',await loadNathairSurveyTerrain({software:true,loadModel,releaseModel})],
 ['Mercury/Nathair high',await loadNathairSurveyTerrain({software:false,quality:'balanced',loadModel,releaseModel})]
]){
 const f=result.field,anchor={x:f.start.x,z:f.start.z};
 fixture.push({name,active:true,field:{grid:f.grid,resolution:f.resolution,size:{x:f.size.x,z:f.size.z},bounds:{min:{x:f.bounds.min.x,z:f.bounds.min.z}}},anchor,position:{...anchor}});releaseModel(result.root);
}
function rgb(color){if(color.startsWith('#'))return[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));const x=+color.match(/\d+/)[0];return[x,x,x];}
const counters={rect:0,blit:0,marker:0,create:0};
class Canvas{
 constructor(W=1,H=1,doc=null){this.ownerDocument=doc;this._width=W;this._height=H;this.allocate();this.context=new Context(this);}
 get width(){return this._width;}get height(){return this._height;}set width(v){this._width=v;this.allocate();}set height(v){this._height=v;this.allocate();}
 allocate(){this.pixels=new Uint8ClampedArray(this._width*this._height*3);}
 getContext(){return this.context;}
}
class Context{
 constructor(canvas){this.canvas=canvas;this.globalAlpha=1;this.globalCompositeOperation='source-over';this.filter='none';this.shadowBlur=this.shadowOffsetX=this.shadowOffsetY=0;this.fillStyle='#000000';}
 getTransform(){return{isIdentity:true};}
 blend(x,z,c,k){const at=(z*this.canvas.width+x)*3;for(let n=0;n<3;n++)this.canvas.pixels[at+n]=c[n]*k+this.canvas.pixels[at+n]*(1-k);}
 fillRect(x,z,W,H){counters.rect++;const c=rgb(this.fillStyle),ww=this.canvas.width,hh=this.canvas.height;for(let j=Math.max(0,Math.floor(z));j<Math.min(hh,Math.ceil(z+H));j++)for(let i=Math.max(0,Math.floor(x));i<Math.min(ww,Math.ceil(x+W));i++){const k=Math.max(0,Math.min(i+1,x+W)-Math.max(i,x))*Math.max(0,Math.min(j+1,z+H)-Math.max(j,z));this.blend(i,j,c,k);}}
 drawImage(image,x,z){assert.equal(x,0);assert.equal(z,0);assert.equal(image.width,this.canvas.width);assert.equal(image.height,this.canvas.height);counters.blit++;this.canvas.pixels.set(image.pixels);}
 beginPath(){}arc(x,z,r){this.arcData=[x,z,r];}
 fill(){counters.marker++;const [x,z,r]=this.arcData,c=rgb(this.fillStyle),ww=this.canvas.width,hh=this.canvas.height;for(let j=Math.max(0,Math.floor(z-r));j<Math.min(hh,Math.ceil(z+r));j++)for(let i=Math.max(0,Math.floor(x-r));i<Math.min(ww,Math.ceil(x+r));i++){let k=0;for(const a of [.125,.375,.625,.875])for(const b of [.125,.375,.625,.875])if(Math.hypot(i+a-x,j+b-z)<=r)k++;this.blend(i,j,c,k/16);}}
}
const doc={createElement(tag){assert.equal(tag,'canvas');counters.create++;return new Canvas(1,1,doc);}};
const snap=()=>({...counters}),delta=(a,b)=>Object.fromEntries(Object.keys(a).map(k=>[k,a[k]-b[k]]));
const ms=arr=>arr.reduce((a,b)=>a+b,0)/arr.length;
test('exact measured source fields, software pixel-equivalence and static operation reduction',()=>{
 for(const v of fixture){
  for(const [W,H] of [[256,256],[540,360]]){
   const old=new Canvas(W,H,doc),cached=new Canvas(W,H,doc);let before=snap();oldMap(v,old);const full=delta(snap(),before);
   before=snap();drawSurveyMap(v,cached);const cold=delta(snap(),before);
   assert.deepEqual(cached.pixels,old.pixels);assert.equal(cold.rect,full.rect);assert.equal(cold.create,1);
   const baseline=[],optimized=[];before=snap();
   for(let i=0;i<20;i++){v.position.x=v.anchor.x+Math.sin(i)*v.field.size.x*.02;v.position.z=v.anchor.z+Math.cos(i)*v.field.size.z*.02;
    let t=performance.now();oldMap(v,old);baseline.push(performance.now()-t);t=performance.now();drawSurveyMap(v,cached);optimized.push(performance.now()-t);assert.deepEqual(cached.pixels,old.pixels);}
   const repeated=delta(snap(),before);assert.equal(repeated.rect,full.rect*20);assert.equal(repeated.blit,20);assert.equal(repeated.marker,80);assert.equal(repeated.create,0);
   console.log(`${v.name} ${W}x${H}: baseline ${full.rect} static rectangles/repaint, cached 0 + 1 blit; software fixture avg ${ms(baseline).toFixed(3)} → ${ms(optimized).toFixed(3)} ms; exact pixel buffers all 20 moves`);
  }
 }
});
test('resize, replacement grid, field replacement and unsupported context retain identical rendering; bounded cache',()=>{
 const v=fixture[0],before=snap(),old=new Canvas(333,222,doc),cached=new Canvas(333,222,doc);
 oldMap(v,old);drawSurveyMap(v,cached);assert.deepEqual(cached.pixels,old.pixels);const first=delta(snap(),before);assert.equal(first.create,1);
 // Third size evicts oldest cache entry (at most two per field).
 const revisit=new Canvas(256,256,doc);let b=snap();drawSurveyMap(v,revisit);assert.equal(delta(snap(),b).create,1);
 v.field.grid=v.field.grid.slice();v.field.grid[11]=1234;b=snap();oldMap(v,old);drawSurveyMap(v,cached);assert.deepEqual(cached.pixels,old.pixels);assert.equal(delta(snap(),b).create,1);
 v.field={...v.field};b=snap();drawSurveyMap(v,cached);assert.deepEqual(cached.pixels,old.pixels);assert.equal(delta(snap(),b).create,1);
 cached.context.drawImage=undefined;b=snap();drawSurveyMap(v,cached);assert.deepEqual(cached.pixels,old.pixels);assert(delta(snap(),b).rect>1000);assert.equal(delta(snap(),b).create,0);
});
