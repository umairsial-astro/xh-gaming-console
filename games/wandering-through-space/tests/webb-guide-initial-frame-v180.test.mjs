// Exact active guide selection + native source planes + actual throttled CPU
// RenderStage. Deterministic RAF time reproduces fast-cache image selection.
// Run node --experimental-vm-modules tests/webb-guide-initial-frame-v180.test.mjs
import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {execFileSync} from 'node:child_process';import * as T from '../vendor/three/three.module.min.js';
import * as web from '../src/ice-giant-webb-v179.mjs';import * as render from '../src/render-stage-guide-material-v117.mjs';
let now=1000,seq=0,frames=new Map();
class El{constructor(){this.children=[];this.style={};this.dataset={};this.attrs={};this.hidden=false;this.textContent='';}replaceChildren(...e){this.children=e;}append(...e){this.children.push(...e);}setAttribute(k,v){this.attrs[k]=v;}removeAttribute(k){delete this.attrs[k];}}
const ids=new Map,document={createElement:()=>new El(),getElementById:id=>{if(!ids.has(id))ids.set(id,new El());return ids.get(id);}};
const ctx=vm.createContext({console,document,performance:{now:()=>now},requestAnimationFrame:fn=>{frames.set(++seq,fn);return seq;},cancelAnimationFrame:id=>frames.delete(id)});
const source=readFileSync(new URL('../src/field-guide-controls-v137.mjs',import.meta.url),'utf8'),mod=new vm.SourceTextModule(source,{context:ctx}),dep=/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g;
await mod.link(spec=>{let entries;if(spec.endsWith('three.module.min.js'))entries=Object.entries(T);else if(spec.endsWith('ice-giant-webb-v179.mjs'))entries=Object.entries(web);else if(spec.endsWith('render-stage-guide-material-v117.mjs'))entries=Object.entries(render);else if(spec.endsWith('catalog.mjs'))entries=[['default',{}]];else{const m=[...source.matchAll(dep)].find(x=>x[2]===spec);entries=m[1].split(',').map(x=>x.trim().split(/\s+as\s+/)[0]).map(n=>[n,n==='OBJECTS'?[]:n==='JUPITER_GUIDE'?{id:'jupiter-cassini',name:'Jupiter',parts:[],links:[]}:()=>null]);}return new vm.SyntheticModule(entries.map(([n])=>n),function(){for(const [n,v] of entries)this.setExport(n,v);},{context:ctx});});await mod.evaluate();
const {ModelGuide}=mod.namespace;
T.TextureLoader.prototype.load=function(url,done,progress,error){try{const a=readFileSync(new URL(url)),raw=execFileSync('python',['-c','import io,sys,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:a,maxBuffer:16e6});const t=new T.DataTexture(new Uint8Array(raw.subarray(8)),raw.readUInt32LE(0),raw.readUInt32LE(4));t.flipY=true;t.needsUpdate=true;queueMicrotask(()=>done(t));return t;}catch(e){queueMicrotask(()=>error(e));}};
const caption=new El(),host=new El();host.parentElement={querySelector:()=>caption};host.getBoundingClientRect=()=>({width:350,height:420});
const stage=Object.create(render.RenderStage.prototype);let pixels=null,puts=0;const canvas={width:0,height:0};
Object.assign(stage,{host,canvas,quality:'low',mode:'software',renderer:null,width:0,height:0,disposed:false,last:0,lastDrawAt:0,drawMs:0,drawFps:0,mapCache:new WeakMap(),ctx:{clearRect(){pixels=new Uint8ClampedArray(canvas.width*canvas.height*4);},getImageData(){return {data:pixels.slice(),width:canvas.width,height:canvas.height};},putImageData(im){pixels=im.data.slice();puts++;}}});
const w=Object.create(ModelGuide.prototype);Object.assign(w,{host,stage,scene:new T.Scene(),camera:new T.PerspectiveCamera(38,1,.01,300),quality:'low',dead:false,token:0,rows:new Map(),photoCredit:new El(),sources:new El(),stats:new El(),planets:{clear(){}},applyFilters(){},updateTools(){},setStatus(text){this.testStatus=text;}});
const count=()=>{let n=0;for(let i=3;i<(pixels?.length||0);i+=4)if(pixels[i])n++;return n;};const flush=t=>{now=t;const todo=[...frames.values()];frames.clear();for(const f of todo)f(now);};
for(const spec of web.WEBB_GUIDE_OBJECTS){
 // Explicit old symptom: future-timestamp clear blocks real first draw.
 const model=await web.loadWebbIceGiantPlate(spec);const other=new T.Scene(),camera=new T.PerspectiveCamera(38,350/420,.01,300);stage.draw(other,camera,now+100);other.add(model);web.frameWebbIceGiantPlate(model,camera,350/420,1);const prior=puts;stage.draw(other,camera,now+8);assert.equal(puts,prior,'original throttle rejects source ready draw');assert.equal(count(),0);web.disposeWebbIceGiantPlate(model);
 const base=puts;await w.select(spec.id);assert.equal(puts,base+1,'one actual loading clear even after future last timestamp');assert.equal(count(),0);assert.equal(w.testStatus,'');assert.match(caption.textContent,/Fixed historical photograph/);assert.match(host.attrs['aria-label'],/No rotation/);assert.equal(frames.size,1);
 // ResizeObserver or a coalesced pointer call may replace the queued RAF;
 // the selection flag survives and the real source draws on that first RAF.
 w.draw();assert.equal(frames.size,1);flush(now+8);assert.equal(puts,base+2,'one real source-ready frame, no user click');assert(count()>40000,{id:spec.id,count:count()});assert.equal(frames.size,0);assert.equal(stage.last,now);
 w.draw();flush(now+2);assert.equal(puts,base+2,'ordinary CPU throttle is preserved');assert.equal(frames.size,0);
 console.log(spec.id,'first native source draw',count(),'pixels; real timestamp',stage.last,'no extra RAF');
 now+=60;
}
await w.select('jupiter-cassini');assert.match(caption.textContent,/Drag to rotate/);assert.match(host.attrs['aria-label'],/Interactive 3D model/);
console.log('PASS reproducible previous blank frame, native source first frame without zoom, selection coalescing, normal throttle and non-fixed instruction restoration.');
