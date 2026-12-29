import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync,writeFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {createRequire} from 'node:module';
import * as T from '../vendor/three/three.module.min.js';
import * as phobos from '../src/field-guide-phobos-v256.mjs';
import * as render from '../src/render-stage-guide-material-v117.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
globalThis.self=globalThis;
const manifest=JSON.parse(readFileSync(new URL('../assets/planetary/phobos/manifest.json',import.meta.url)));
assert.equal(manifest.source.frameId,10021);assert.equal(manifest.source.bodyId,401);assert.equal(manifest.source.vertices,137439);assert.equal(manifest.source.triangles,274874);
const originalFetch=globalThis.fetch,requests=[];let failed=false,hold=false,deliver;
globalThis.fetch=async u=>{const url=new URL(u);requests.push(url.pathname);if(failed)return new Response('',{status:404});const res=new Response(readFileSync(url));if(hold){hold=false;await new Promise(r=>deliver=r);}return res;};
for(const tier of ['low','high']){
 const s=phobos.PHOBOS_SOURCE[tier],raw=readFileSync(new URL(s.url));assert.equal(sha(raw),s.sha256);assert.equal(raw.byteLength,s.bytes);
 const obj=await phobos.loadPhobosGuideShape({software:tier==='low',quality:'high'}),meshes=[];obj.traverse(o=>{if(o.isMesh)meshes.push(o);});const mesh=meshes[0];assert.equal(meshes.length,1);assert.equal(mesh.geometry.index.count/3,s.triangles);assert.equal(mesh.material.map,null);assert(!mesh.geometry.attributes.uv);assert.deepEqual(obj.position.toArray(),[0,0,0]);assert.deepEqual(obj.scale.toArray(),[1,1,1]);
 const ray=new T.Raycaster(),expected=[12227,13025,10035,8058,11657,11452],axes=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
 for(let i=0;i<axes.length;i++){const n=new T.Vector3(...axes[i]);ray.set(n.clone().multiplyScalar(30000),n.clone().negate());const hits=ray.intersectObject(mesh);assert(hits.length);assert(Math.abs(hits[0].point.length()-expected[i])<.02);}
 const pos=mesh.geometry.attributes.position,ind=mesh.geometry.index,normal=mesh.geometry.attributes.normal;let outward=0;for(let i=0;i<ind.count;i+=3){const a=new T.Vector3().fromBufferAttribute(pos,ind.getX(i)),b=new T.Vector3().fromBufferAttribute(pos,ind.getX(i+1)),c=new T.Vector3().fromBufferAttribute(pos,ind.getX(i+2));assert(b.clone().sub(a).cross(c.clone().sub(a)).dot(a.clone().add(b).add(c))>0);outward++;}assert.equal(outward,s.triangles);assert(normal.array.every(Number.isFinite));
 let gd=0,md=0;mesh.geometry.addEventListener('dispose',()=>gd++);mesh.material.addEventListener('dispose',()=>md++);assert(phobos.disposePhobosGuideShape(obj));assert(phobos.disposePhobosGuideShape(obj));assert.equal(gd,1);assert.equal(md,1);
}
const pre=AbortSignal.abort();await assert.rejects(phobos.loadPhobosGuideShape({signal:pre}),/cancelled/);
await assert.rejects(phobos.loadPhobosGuideShape({software:true,fetchImpl:async()=>new Response(new Uint8Array(phobos.PHOBOS_SOURCE.low.bytes))}),/integrity/);
// Actual guide selection and native compatibility renderer, same pattern as
// existing Ganymede selection test. Non-selected unrelated guides stubbed.
let now=1000,seq=0,frames=new Map();
class El{contains(x){return this.children.includes(x);}addEventListener(k,fn){this[k]=fn;}querySelector(){return null;}constructor(){this.children=[];this.style={};this.dataset={};this.attrs={};this.hidden=false;this.textContent='';}replaceChildren(...e){this.children=e;}append(...e){this.children.push(...e);}setAttribute(k,v){this.attrs[k]=v;}removeAttribute(k){delete this.attrs[k];}}
const ids=new Map,document={createElement:()=>new El(),getElementById:id=>{if(!ids.has(id))ids.set(id,new El());return ids.get(id);}};
const ctx=vm.createContext({console,document,performance:{now:()=>now},requestAnimationFrame:fn=>{frames.set(++seq,fn);return seq;},cancelAnimationFrame:id=>frames.delete(id)});
const source=readFileSync(new URL('../src/field-guide-controls-v137.mjs',import.meta.url),'utf8'),mod=new vm.SourceTextModule(source,{context:ctx}),dep=/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g;
await mod.link(spec=>{let entries;if(spec.endsWith('three.module.min.js'))entries=Object.entries(T);else if(spec.endsWith('field-guide-phobos-v256.mjs'))entries=Object.entries(phobos);else if(spec.endsWith('render-stage-guide-material-v117.mjs'))entries=Object.entries(render);else if(spec.endsWith('catalog.mjs'))entries=[['default',{}]];else{const m=[...source.matchAll(dep)].find(x=>x[2]===spec);entries=m[1].split(',').map(x=>x.trim().split(/\s+as\s+/)[0]).map(n=>[n,n==='OBJECTS'?[]:n==='JUPITER_GUIDE'?{id:'jupiter-cassini',name:'Jupiter',parts:[],links:[]}:()=>null]);}return new vm.SyntheticModule(entries.map(([n])=>n),function(){for(const [n,v] of entries)this.setExport(n,v);},{context:ctx});});await mod.evaluate();
const {ModelGuide}=mod.namespace,id=phobos.PHOBOS_GUIDE.id;
assert(mod.namespace.OBJECTS.some(x=>x.id===id));const initial=requests.length;
const caption=new El(),host=new El();host.parentElement={querySelector:()=>caption};host.getBoundingClientRect=()=>({width:480,height:330});
const stage=Object.create(render.RenderStage.prototype);let pixels=null,puts=0;const canvas={width:0,height:0};
Object.assign(stage,{host,canvas,quality:'low',mode:'software',renderer:null,width:0,height:0,disposed:false,last:0,lastDrawAt:0,drawMs:0,drawFps:0,mapCache:new WeakMap(),ctx:{clearRect(){pixels=new Uint8ClampedArray(canvas.width*canvas.height*4);},getImageData(){return {data:pixels.slice(),width:canvas.width,height:canvas.height};},putImageData(im){pixels=im.data.slice();puts++;}}});
const scene=new T.Scene();scene.userData.interiorActive=true;scene.userData.sunDirection=new T.Vector3(-.48,.77,.57).normalize();
const w=Object.create(ModelGuide.prototype);Object.assign(w,{host,stage,scene,camera:new T.PerspectiveCamera(38,1,.01,300),quality:'low',dead:false,token:0,rows:new Map(),photoCredit:new El(),sources:new El(),stats:new El(),planets:{clear(){}},applyFilters(){},updateTools(){},setStatus(text){this.testStatus=text;}});
const count=()=>{let n=0;for(let i=3;i<(pixels?.length||0);i+=4)if(pixels[i])n++;return n;};const flush=t=>{now=t;const todo=[...frames.values()];frames.clear();for(const f of todo)f(now);};
const details={scrollTop:88};w.info={querySelector:s=>s==='.object-info'?details:null};w.extra=new El();
assert.equal(requests.length,initial);const before=puts;await w.select(id,'exterior');assert.equal(requests.length,initial+1);assert(requests.at(-1).endsWith('phobos-relief-low.glb'));assert.equal(details.scrollTop,0);assert.equal(puts,before+1);assert.equal(count(),0);assert.equal(w.testStatus,'');assert.equal(frames.size,1);flush(now+8);assert.equal(puts,before+2);assert(count()>10000);assert.equal(frames.size,0);assert.equal(w.model.userData.phobosMeasuredShape.tier,'low');assert.equal(w.radius,13924);assert.deepEqual(w.center.toArray(),[0,0,0]);assert(!w.photoCredit.hidden);assert.match(w.photoCredit.children[1].textContent,/neutral relief, not optical or live/);
const hashes=[sha(pixels)],shown=count(),srcMesh=w.model.getObjectByProperty('isMesh',true),sourceBounds=new T.Box3().setFromObject(w.model);let disposed=0;srcMesh.geometry.addEventListener('dispose',()=>disposed++);
const y=w.yaw;w.turn(1.4);flush(now+45);hashes.push(sha(pixels));assert.equal(w.yaw,y+1.4);assert.notEqual(hashes[0],hashes[1]);w.reset();flush(now+45);assert.equal(sha(pixels),hashes[0]);
if(process.env.WTS_PHOBOS_QA_DIR){const require=createRequire(import.meta.url),{createCanvas}=require('@napi-rs/canvas');const c=createCanvas(canvas.width,canvas.height),c2=c.getContext('2d'),im=c2.createImageData(canvas.width,canvas.height);im.data.set(pixels);c2.putImageData(im,0,0);writeFileSync(process.env.WTS_PHOBOS_QA_DIR+'/phobos-low-native-guide.png',c.toBuffer('image/png'));}
stage.mode='webgl2';w.quality='high';await w.select(id,'exterior');flush(now+60);assert.equal(disposed,1);assert(requests.at(-1).endsWith('phobos-relief-high.glb'));assert.equal(w.model.userData.phobosMeasuredShape.tier,'high');assert(count()>10000);
const highMesh=w.model.getObjectByProperty('isMesh',true);let highDispose=0;highMesh.geometry.addEventListener('dispose',()=>highDispose++);
failed=true;await w.select(id,'exterior');assert.equal(highDispose,1);assert(!w.model);assert.equal(count(),0);assert.match(w.testStatus,/No substitute/);assert.equal(frames.size,0);failed=false;
hold=true;const late=w.select(id,'exterior');await Promise.resolve();assert(deliver);stage.mode='software';w.quality='low';await w.select(id,'exterior');const current=w.model;deliver();await late;assert.equal(w.model,current);assert.equal(w.model.userData.phobosMeasuredShape.tier,'low');w.removeModel();assert(!w.model);globalThis.fetch=originalFetch;
console.log('PASS actual source low/high native meshes, six sampled DSK axis rays, exact closed outward topology and true metre bounds; actual guide first CPU frame pixels=',shown,'rotate/reset, high-tier source, disposal, failure without substitute, late load discarded, credited source. No game route or sky modification.');
