import assert from 'node:assert/strict';import {readFile,writeFile} from 'node:fs/promises';import {execFileSync} from 'node:child_process';import * as T from '../vendor/three/three.module.min.js';
import {deployPlanetSurface,stepPlanetSurface,framePlanetSurface,surfaceInstrument,usePlanetSurface,surfaceMap,closePlanetSurface} from '../src/planet-surface-v168.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {createTerrainSampler,registerApolloGrid} from '../src/planetary/moon.mjs';
import {terrainHeightfield} from '../src/planet-heightfield-v168.mjs';
import {prepareApolloSurveyOptical} from '../src/moon-apollo-optical-v195.mjs';
import {applyPlanetSurfaceMapUI} from '../src/planet-surface-map-ui-v169.mjs';
const nativeFetch=globalThis.fetch,requested=[];globalThis.self=globalThis;globalThis.fetch=async url=>{const u=new URL(typeof url==='string'?url:url.url||url.href);if(u.protocol==='blob:'||u.protocol==='data:')return nativeFetch(url);assert.equal(u.protocol,'file:');requested.push(u.pathname);return new Response(await readFile(u));};
globalThis.createImageBitmap=async blob=>{const raw=execFileSync('python',['-c','import io,sys,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:Buffer.from(await blob.arrayBuffer()),maxBuffer:16e6});return {width:raw.readUInt32LE(0),height:raw.readUInt32LE(4),data:new Uint8Array(raw.subarray(8)),close(){}};};
T.TextureLoader.prototype.load=function(url,done,progress,error){(url.startsWith('blob:')?nativeFetch(url).then(r=>r.arrayBuffer()).then(Buffer.from):url.startsWith('data:')?Promise.resolve(Buffer.from(url.split(',')[1],'base64')):readFile(new URL(url))).then(a=>{const raw=execFileSync('python',['-c','import io,sys,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:a,maxBuffer:16e6}),t=new T.DataTexture(new Uint8Array(raw.subarray(8)),raw.readUInt32LE(0),raw.readUInt32LE(4),T.RGBAFormat);t.flipY=true;t.needsUpdate=true;done(t);}).catch(error);};
class Element{constructor(tag='div'){this.tag=tag;this.textContent='';this.hidden=false;this.disabled=false;this.attrs=new Map();this.dataset={};this.style={};this.children=[];this.handlers={};}getAttribute(k){return this.attrs.get(k);}setAttribute(k,v){this.attrs.set(k,String(v));}removeAttribute(k){this.attrs.delete(k);}append(...items){for(const n of items){n.parentElement=this;this.children.push(n);}}replaceChildren(...items){this.children=[];this.append(...items);}insertAdjacentElement(where,n){assert.equal(where,'afterend');const p=this.parentElement,i=p.children.indexOf(this);p.children.splice(i+1,0,n);n.parentElement=p;}addEventListener(k,f){this.handlers[k]=f;}removeEventListener(k){delete this.handlers[k];}remove(){if(this.parentElement){const p=this.parentElement;p.children=p.children.filter(n=>n!==this);this.parentElement=null;}}}
const localPanel=new Element('div'),ids=new Map();function elem(id){if(!ids.has(id)){const e=new Element();e.id=id;ids.set(id,e);localPanel.append(e);}return ids.get(id);}
const all=(e,tag)=>[...(e.tag===tag?[e]:[]),...e.children.flatMap(n=>all(n,tag))];
globalThis.document={getElementById:elem,createElement:tag=>new Element(tag),hidden:false};const m={astraNavigation:{lock:'moon',target:'moon',phase:'Station keeping',route:null,xyz:[1,2,3]},spaceTravel:{anchor:{x:123,z:-456,altitudeM:88}},vehicleControl:{owner:'astra'},missionState:{fuel:75,inventory:['sample bag']}};
const before=JSON.stringify(m),notices=[],camera=new T.PerspectiveCamera(69,16/9,.08,1000),scene=new T.Scene(),carrier={scene:new T.Scene()};carrier.scene.add(camera);const w={m,software:true,settings:{quality:'low',sensitivity:1},camera,scene,_carrierView:carrier,overlay:null,disposed:false,stage:{host:{dataset:{},focus(){}}},release(){},cameraFrame(){framePlanetSurface(this);},updateHUD(){surfaceInstrument(this);},onNotice(n){notices.push(n);}};


const counts=()=>requested.filter(x=>x.includes('/apollo11-optical/')).length;
const geometrySnapshot=g=>({p:Array.from(g.attributes.position.array),uv:Array.from(g.attributes.uv.array),idx:Array.from(g.index.array)});
let reference=null,anchor=null;
for(const [software,quality,expected] of [[true,'high',2],[false,'low',2],[false,'high',.5]]){
 w.software=software;w.settings.quality=quality;const startReads=counts();assert(await deployPlanetSurface(w,'moon'),notices.at(-1));const v=w.planetSurface,f=v.field,mesh=v.root.getObjectByName('Moon_Apollo11_Measured_Terrain'),map=mesh.material.map;
 assert(f.geographicSourceValidated);assert.equal(f.opticalPostingM,expected);assert.equal(map.image.width,expected===.5?1024:256);assert.equal(map.flipY,false);assert(map.userData.sourceTopUV&&map.userData.orbitalBilinear);assert.equal(counts()-startReads,expected===.5?2:0);
 const g=geometrySnapshot(mesh.geometry);if(reference)assert.deepEqual(g,reference);else reference=g;
 const prior=terrainHeightfield(v.root,f.resolution);assert.deepEqual(prior.grid,f.grid);assert.equal(prior.start.x,f.start.x);assert.equal(prior.start.z,f.start.z);assert(f.sourceTriangleCollisionValidated);
 assert.deepEqual(v.anchor.toArray(),[f.start.x,f.start.y,f.start.z]);if(!software){if(anchor)assert.deepEqual(v.anchor.toArray(),anchor);else anchor=v.anchor.toArray();}
 assert.match(elem('objective-distance').textContent,new RegExp(expected===.5?'0\\.5 m historical grayscale optical':'2 m historical grayscale optical'));
 // Correctly north-up original texture UV; independent high map shares exact
 // pixel boundaries, no texture transform nor geometry attribute edits.
 for(let i=0;i<mesh.geometry.attributes.uv.count;i+=63){const a=mesh.geometry.attributes.position,u=mesh.geometry.attributes.uv;assert(Math.abs(u.getX(i)-(a.getX(i)+256)/512)<1e-7);assert(Math.abs(u.getY(i)-(a.getZ(i)+256)/512)<1e-7);}
 const W=480,H=330;camera.aspect=W/H;v.pitch=-.1;w.cameraFrame();const r=new SoftwareRaster(),data=new Uint8ClampedArray(W*H*4);r.draw(v.scene,camera,{data,width:W,height:H},W,H);
 assert(data.some(n=>n>90));assert(v.scene.fog===null);assert.equal(v.weather.windMps,0);assert.equal(v.weather.pressurePa,0);
 const start=v.position.clone();for(let i=0;i<240;i++)stepPlanetSurface(w,{forward:1},1/60);assert(v.position.distanceTo(start)>7);assert(!usePlanetSurface(w));for(let i=0;i<240;i++)stepPlanetSurface(w,{forward:-1},1/60);
 let disposed=0;map.addEventListener('dispose',()=>disposed++);assert(usePlanetSurface(w));assert.equal(disposed,1);assert.equal(camera.parent,carrier.scene);assert.equal(JSON.stringify(m),before);
 console.log(software,quality,'actual '+expected+'m optical',g.p.length/3,'same original vertices, source grid and return. Requests',counts()-startReads);
}
// Corruption or 503 must retain actual 2m map, no unvalidated texture decode.
w.software=true;w.settings.quality='low';assert(await deployPlanetSurface(w,'moon'));const v=w.planetSurface;
const prep=()=>{v.field.sourceLabel='LROC Apollo 11';v.field.mapSourceLabel='2 m source';const g=globalThis.fetch;let called=0;
 return {g,count:()=>called,opts:{root:v.root,field:v.field,software:false,quality:'high',fetchImpl:async url=>String(url).endsWith('ortho50cm.webp')?new Response(new Uint8Array(15)):g(url),textureLoader:async()=>{called++;throw Error('unexpected decode');}}};};
let p=prep();const old=v.root.getObjectByName('Moon_Apollo11_Measured_Terrain').material.map;assert(await prepareApolloSurveyOptical(p.opts));assert.equal(p.count(),0);assert.equal(v.field.opticalPostingM,2);assert.equal(v.root.getObjectByName('Moon_Apollo11_Measured_Terrain').material.map,old);assert.match(v.field.opticalSourceFallback,/retaining actual 2 m/);
// Unavailable manifest and corrupt image dimensions both retain the known source.
p=prep();p.opts.fetchImpl=async url=>String(url).endsWith('manifest.json')?new Response('',{status:503}):p.g(url);assert(await prepareApolloSurveyOptical(p.opts));assert.equal(p.count(),0);assert.equal(v.field.opticalPostingM,2);
p=prep();p.opts.fetchImpl=p.g;let rejected=new T.Texture({width:512,height:512}),badDispose=0;rejected.addEventListener('dispose',()=>badDispose++);p.opts.textureLoader=async()=>rejected;assert(await prepareApolloSurveyOptical(p.opts));assert.equal(badDispose,1);assert.equal(v.field.opticalPostingM,2);
let texture=new T.Texture({width:1024,height:1024}),oldDisposed=0;old.addEventListener('dispose',()=>oldDisposed++);p=prep();p.opts.fetchImpl=p.g;p.opts.textureLoader=async()=>texture;assert(await prepareApolloSurveyOptical(p.opts));assert.equal(oldDisposed,1);assert.equal(v.field.opticalPostingM,.5);let disposed=0;texture.addEventListener('dispose',()=>disposed++);assert(usePlanetSurface(w));assert.equal(disposed,1);assert.equal(JSON.stringify(m),before);
console.log('PASS Apollo optical exact geometry/UV/collision/clock, lazy per tier, high integrity fallback, old and new texture ownership, E return.');
