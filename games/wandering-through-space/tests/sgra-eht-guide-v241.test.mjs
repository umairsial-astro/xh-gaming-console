// Exact active guide selection + native source planes + actual throttled CPU
// RenderStage. Deterministic RAF time reproduces fast-cache image selection.
// Run node --experimental-vm-modules tests/sgra-eht-guide-v241.test.mjs
import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {execFileSync} from 'node:child_process';import * as T from '../vendor/three/three.module.min.js';
import * as web from '../src/ice-giant-webb-v179.mjs';import * as opal from '../src/field-guide-neptune-opal-v181.mjs';import * as gan from '../src/field-guide-ganymede-v189.mjs';import * as enc from '../src/field-guide-enceladus-v185.mjs';import * as render from '../src/render-stage-guide-material-v117.mjs';
let now=1000,seq=0,frames=new Map();
class El{contains(x){return this.children.includes(x);}addEventListener(k,fn){this[k]=fn;}querySelector(){return null;}constructor(){this.children=[];this.style={};this.dataset={};this.attrs={};this.hidden=false;this.textContent='';}replaceChildren(...e){this.children=e;}append(...e){this.children.push(...e);}setAttribute(k,v){this.attrs[k]=v;}removeAttribute(k){delete this.attrs[k];}}
const ids=new Map,document={createElement:()=>new El(),getElementById:id=>{if(!ids.has(id))ids.set(id,new El());return ids.get(id);}};
const ctx=vm.createContext({console,document,performance:{now:()=>now},requestAnimationFrame:fn=>{frames.set(++seq,fn);return seq;},cancelAnimationFrame:id=>frames.delete(id)});
const source=readFileSync(new URL('../src/field-guide-controls-v137.mjs',import.meta.url),'utf8'),mod=new vm.SourceTextModule(source,{context:ctx}),dep=/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g;
await mod.link(spec=>{let entries;if(spec.endsWith('three.module.min.js'))entries=Object.entries(T);else if(spec.endsWith('ice-giant-webb-v179.mjs'))entries=Object.entries(web);else if(spec.endsWith('field-guide-neptune-opal-v181.mjs'))entries=Object.entries(opal);else if(spec.endsWith('field-guide-ganymede-v189.mjs'))entries=Object.entries(gan);else if(spec.endsWith('field-guide-enceladus-v185.mjs'))entries=Object.entries(enc);else if(spec.endsWith('render-stage-guide-material-v117.mjs'))entries=Object.entries(render);else if(spec.endsWith('catalog.mjs'))entries=[['default',{}]];else{const m=[...source.matchAll(dep)].find(x=>x[2]===spec);entries=m[1].split(',').map(x=>x.trim().split(/\s+as\s+/)[0]).map(n=>[n,n==='OBJECTS'?[]:n==='JUPITER_GUIDE'?{id:'jupiter-cassini',name:'Jupiter',parts:[],links:[]}:()=>null]);}return new vm.SyntheticModule(entries.map(([n])=>n),function(){for(const [n,v] of entries)this.setExport(n,v);},{context:ctx});});await mod.evaluate();
const {ModelGuide}=mod.namespace;
T.TextureLoader.prototype.load=function(url,done,progress,error){try{const a=readFileSync(new URL(url)),raw=execFileSync('python',['-c','import io,sys,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:a,maxBuffer:16e6});const t=new T.DataTexture(new Uint8Array(raw.subarray(8)),raw.readUInt32LE(0),raw.readUInt32LE(4));t.flipY=true;t.needsUpdate=true;queueMicrotask(()=>done(t));return t;}catch(e){queueMicrotask(()=>error(e));}};
const caption=new El(),host=new El();host.parentElement={querySelector:()=>caption};host.getBoundingClientRect=()=>({width:350,height:420});
const stage=Object.create(render.RenderStage.prototype);let pixels=null,puts=0;const canvas={width:0,height:0};
Object.assign(stage,{host,canvas,quality:'low',mode:'software',renderer:null,width:0,height:0,disposed:false,last:0,lastDrawAt:0,drawMs:0,drawFps:0,mapCache:new WeakMap(),ctx:{clearRect(){pixels=new Uint8ClampedArray(canvas.width*canvas.height*4);},getImageData(){return {data:pixels.slice(),width:canvas.width,height:canvas.height};},putImageData(im){pixels=im.data.slice();puts++;}}});
const w=Object.create(ModelGuide.prototype);Object.assign(w,{host,stage,scene:new T.Scene(),camera:new T.PerspectiveCamera(38,1,.01,300),quality:'low',dead:false,token:0,rows:new Map(),photoCredit:new El(),sources:new El(),stats:new El(),planets:{clear(){}},applyFilters(){},updateTools(){},setStatus(text){this.testStatus=text;}});
const count=()=>{let n=0;for(let i=3;i<(pixels?.length||0);i+=4)if(pixels[i])n++;return n;};const flush=t=>{now=t;const todo=[...frames.values()];frames.clear();for(const f of todo)f(now);};
const details={scrollTop:88};w.info={querySelector:s=>s==='.object-info'?details:null};
w.extra=new El();
import {createHash} from 'node:crypto';
import {BODIES} from '../src/cosmos-data-v160.mjs';
const imageBytes=readFileSync(new URL(web.sgrAEHTImageUrl()));
assert.equal(imageBytes.length,62877);assert.equal(createHash('sha256').update(imageBytes).digest('hex'),'43bef2802a78a06ca7dc41089dff623d59da63640a9898c8807f483f9ea84879');
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),mapped=JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
assert.equal(mapped['./src/ice-giant-webb-v179.mjs'],'./src/ice-giant-webb-v179.mjs?rev=0.10.55.83');assert.equal(mapped['./src/field-guide-controls-v137.mjs'],'./src/field-guide-controls-v137.mjs?rev=0.10.55.180');assert.equal(mapped['./src/surface-world-manual-continuity-v124.mjs'],'./src/surface-world-manual-continuity-v124.mjs?rev=0.10.55.122');
const spec=web.SGRA_EHT_GUIDE;assert(mod.namespace.OBJECTS.includes(spec));assert.equal(web.WEBB_GUIDE_OBJECTS.length,2);
const beforeBodies=JSON.stringify(BODIES);assert(!BODIES.some(b=>b.id===spec.id||b.id===spec.bodyId));assert.match(spec.fact,/51\.8 ± 2\.3 µas/);assert.match(spec.fact,/not the event horizon/);
let loads=0;const normal=T.TextureLoader.prototype.load;T.TextureLoader.prototype.load=function(...args){if(args[0].endsWith('/eso2208-eht-mwa.jpg'))loads++;return normal.apply(this,args);};
assert.equal(loads,0);await w.select(spec.id);assert.equal(loads,1);assert.equal(w.testStatus,'');assert.match(host.attrs['aria-label'],/EHT radio reconstruction/);assert.match(w.photoCredit.children[0].textContent,/EHT Collaboration/);assert.equal(w.photoCredit.children[0].href,spec.url);assert.match(w.photoCredit.children[1].textContent,/radio-intensity/);assert.doesNotMatch(w.photoCredit.children[1].textContent,/infrared/);assert(w.model.userData.fixedHistoricalPlate);assert.equal(w.model.children[0].geometry.index.count,6);assert.equal(w.model.children[0].material.side,T.FrontSide);w.draw();flush(now+8);assert(count()>40000);console.log('source visible first draw',count());
const model=w.model,tex=model.children[0].material.map;assert.equal(tex.image.width,1280);assert.equal(tex.image.height,1280);assert.equal(tex.minFilter,T.LinearFilter);assert.equal(tex.magFilter,T.LinearFilter);assert.equal(tex.userData.orbitalBilinear,true);
// Use the same actual native raster as the historic Webb color/orientation
// check; compare source non-black emission pixels rather than padded darkness.
const {SoftwareRaster}=await import('../src/software-raster-material-v117.mjs');
const raster=new SoftwareRaster(),scene=new T.Scene(),plateCamera=new T.PerspectiveCamera(38,1,.01,300);
const standalone=await web.loadSgrAEHTPlate(spec,{textureLoader:async url=>new Promise((yes,no)=>normal.call(new T.TextureLoader(),url,yes,undefined,no))});scene.add(standalone);
const original=standalone.children[0].material.map.image;
for(const [W,H] of [[760,480],[350,420]]){
 web.frameWebbIceGiantPlate(standalone,plateCamera,W/H,1);
 const data=new Uint8ClampedArray(W*H*4);raster.draw(scene,plateCamera,{data},W,H);
 let error=0,flipX=0,flipY=0,n=0;
 for(let j=1;j<20;j++)for(let i=1;i<20;i++){
  const u=i/20,v=j/20,xp=Math.floor(u*original.width),yp=Math.floor(v*original.height),src=(yp*original.width+xp)*4;
  if(original.data[src]+original.data[src+1]+original.data[src+2]<60)continue;
  const point=new T.Vector3(2*u-1,1-2*v,0).project(plateCamera),x=Math.floor((point.x*.5+.5)*W),y=Math.floor((.5-point.y*.5)*H),dst=(y*W+x)*4;
  assert.equal(data[dst+3],255);
  const fx=(yp*original.width+original.width-1-xp)*4,fy=((original.height-1-yp)*original.width+xp)*4;
  for(let k=0;k<3;k++){error+=Math.abs(original.data[src+k]-data[dst+k]);flipX+=Math.abs(original.data[fx+k]-data[dst+k]);flipY+=Math.abs(original.data[fy+k]-data[dst+k]);n++;}
 }
 assert(n>100&&error/n<14&&error<flipX&&error<flipY);console.log('EHT sampled emitting-pixel RGB error',W,H,error/n,'flipped',flipX/n,flipY/n,'components',n);
}
assert(web.disposeWebbIceGiantPlate(standalone));

for (const [W,H] of [[320,520],[540,360],[667,375]]){host.getBoundingClientRect=()=>({width:W,height:H});w.reset();flush(now+40);assert(w.camera.position.x===0&&w.camera.position.y===0&&w.camera.position.z>0);for(const x of [-1,1])for(const y of [-1,1]){const v=new T.Vector3(x,y,0).project(w.camera);assert(Math.abs(v.x)<1&&Math.abs(v.y)<1);}assert(count()>40000);console.log('size',W,H,'visible',count());}
let disposed=0;tex.addEventListener('dispose',()=>disposed++);await w.select(web.WEBB_GUIDE_OBJECTS[0].id);flush(now+60);assert.equal(disposed,1);assert.match(host.attrs['aria-label'],/Webb photograph/);assert.match(w.photoCredit.children[1].textContent,/assigned infrared colors/);assert(!w.photoCredit.children[1].textContent.includes('radio-intensity'));assert(count()>10000);
let resolveDelayed;const late=new T.DataTexture(new Uint8Array(1280*1280*4),1280,1280);let drops=0;late.addEventListener('dispose',()=>drops++);T.TextureLoader.prototype.load=function(url,done,p,e){if(url.endsWith('/eso2208-eht-mwa.jpg')){resolveDelayed=()=>done(late);return late;}return normal.call(this,url,done,p,e);};const pending=w.select(spec.id);await Promise.resolve();await w.select(web.WEBB_GUIDE_OBJECTS[1].id);resolveDelayed();await pending;assert.equal(drops,1);assert.equal(w.id,web.WEBB_GUIDE_OBJECTS[1].id);assert.match(w.photoCredit.children[1].textContent,/assigned infrared/);
T.TextureLoader.prototype.load=function(url,done,p,e){queueMicrotask(()=>e(Error('offline')));return new T.Texture();};await w.select(spec.id);assert(!w.model);assert.match(w.testStatus,/No substitute/);assert(w.photoCredit.hidden);T.TextureLoader.prototype.load=normal;
const wrong=new T.DataTexture(new Uint8Array(4),1,1);let wrongDrops=0;wrong.addEventListener('dispose',()=>wrongDrops++);await assert.rejects(()=>web.loadSgrAEHTPlate(spec,{textureLoader:async()=>wrong}),/dimensions/);assert.equal(wrongDrops,1);
assert.equal(JSON.stringify(BODIES),beforeBodies);
console.log('PASS actual EHT guide lifecycle, loaded only on selection, same Webb preceding/following, late discard and outage.');
