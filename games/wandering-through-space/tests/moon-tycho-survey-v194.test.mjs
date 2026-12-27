import assert from 'node:assert/strict';import {readFile,writeFile} from 'node:fs/promises';import {execFileSync} from 'node:child_process';import * as T from '../vendor/three/three.module.min.js';
import {deployPlanetSurface,stepPlanetSurface,framePlanetSurface,surfaceInstrument,sampleSurfaceWeather,usePlanetSurface,surfaceMap,closePlanetSurface} from '../src/planet-surface-v168.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {TYCHO,createTychoSurvey,loadTychoSurveyTerrain} from '../src/moon-tycho-survey-v194.mjs';
import {applyPlanetSurfaceMapUI} from '../src/planet-surface-map-ui-v169.mjs';
const nativeFetch=globalThis.fetch,requested=[];globalThis.self=globalThis;globalThis.fetch=async url=>{const u=new URL(typeof url==='string'?url:url.url||url.href);if(u.protocol==='blob:'||u.protocol==='data:')return nativeFetch(url);assert.equal(u.protocol,'file:');requested.push(u.pathname);return new Response(await readFile(u));};
T.TextureLoader.prototype.load=function(url,done,progress,error){(url.startsWith('blob:')?nativeFetch(url).then(r=>r.arrayBuffer()).then(Buffer.from):url.startsWith('data:')?Promise.resolve(Buffer.from(url.split(',')[1],'base64')):readFile(new URL(url))).then(a=>{const raw=execFileSync('python',['-c','import io,sys,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:a,maxBuffer:16e6}),t=new T.DataTexture(new Uint8Array(raw.subarray(8)),raw.readUInt32LE(0),raw.readUInt32LE(4),T.RGBAFormat);t.flipY=true;t.needsUpdate=true;done(t);}).catch(error);};
class Element{constructor(tag='div'){this.tag=tag;this.textContent='';this.hidden=false;this.disabled=false;this.attrs=new Map();this.dataset={};this.style={};this.children=[];this.handlers={};}getAttribute(k){return this.attrs.get(k);}setAttribute(k,v){this.attrs.set(k,String(v));}removeAttribute(k){this.attrs.delete(k);}append(...items){for(const n of items){n.parentElement=this;this.children.push(n);}}replaceChildren(...items){this.children=[];this.append(...items);}insertAdjacentElement(where,n){assert.equal(where,'afterend');const p=this.parentElement,i=p.children.indexOf(this);p.children.splice(i+1,0,n);n.parentElement=p;}addEventListener(k,f){this.handlers[k]=f;}removeEventListener(k){delete this.handlers[k];}remove(){if(this.parentElement){const p=this.parentElement;p.children=p.children.filter(n=>n!==this);this.parentElement=null;}}}
const localPanel=new Element('div'),ids=new Map();function elem(id){if(!ids.has(id)){const e=new Element();e.id=id;ids.set(id,e);localPanel.append(e);}return ids.get(id);}
const all=(e,tag)=>[...(e.tag===tag?[e]:[]),...e.children.flatMap(n=>all(n,tag))];
globalThis.document={getElementById:elem,createElement:tag=>new Element(tag),hidden:false};const m={astraNavigation:{lock:'moon',target:'moon',phase:'Station keeping',route:null,xyz:[10,20,30]},spaceTravel:{anchor:{x:123,z:-456,altitudeM:88}},vehicleControl:{owner:'astra'},missionState:{fuel:75,inventory:['sample bag']}};
const before=JSON.stringify(m),notices=[],camera=new T.PerspectiveCamera(69,16/9,.08,1000),scene=new T.Scene(),carrier={scene:new T.Scene()};carrier.scene.add(camera);
const w={m,software:true,settings:{quality:'low',sensitivity:1},camera,scene,_carrierView:carrier,overlay:null,disposed:false,stage:{host:{dataset:{},focus(){}}},release(){},cameraFrame(){framePlanetSurface(this);},updateHUD(){surfaceInstrument(this);},onNotice(n){notices.push(n);}};
const opt='tycho-west-flank',sourceBase='/tycho-west-flank/';
const sourceRaw=await readFile(new URL('../assets/planetary/moon/tycho-west-flank/height.bin',import.meta.url)),sourceView=new DataView(sourceRaw.buffer,sourceRaw.byteOffset,sourceRaw.byteLength);
assert.equal(requested.length,0);
m.astraNavigation.lock='mars';assert.equal(await deployPlanetSurface(w,'moon',{site:opt}),false);assert.equal(requested.length,0);m.astraNavigation.lock='moon';
assert.equal(await deployPlanetSurface(w,'mars',{site:opt}),false);assert.equal(requested.length,0);
let sharedAnchor;
for(const [software,quality] of [[true,'low'],[false,'balanced'],[false,'high']]){
 w.software=software;w.settings.quality=quality;assert(await deployPlanetSurface(w,'moon',{site:opt}),notices.at(-1));
 const v=w.planetSurface,f=v.field,mesh=v.root.children[0],geo=mesh.geometry;
 assert(v.measured&&f.measuredSourceValidated&&f.geographicSourceValidated);assert.equal(v.scene.fog,null);assert.equal(v.weather.windMps,0);assert.equal(v.weather.pressurePa,0);assert.equal(v.weather.cloudCover,0);assert.equal(v.particles,null);assert.equal(v.profile.gravityMps2,1.62);
 assert(Math.abs(v.clock.latitudeDeg+43.429)<.02);assert(Math.abs(v.clock.longitudeDeg-348.57)<.03);assert(Math.abs(v.clock.localSolarHours24-10.5)<.002);
 assert.equal(f.displaySpacingM,software?8:quality==='high'?2:4);assert.equal(geo.index.count/3,software?8192:quality==='high'?131072:32768);assert(mesh.material.map.userData.sourceTopUV);assert(mesh.material.map.flipY===false);assert.equal(geo.attributes.uv.getY(0),Math.fround(software?.5/257:.75/642));assert.equal(geo.attributes.uv.getX(0),Math.fround(software?.5/257:1.25/642));assert.equal(mesh.material.map.image.width,software?257:642);assert.equal(f.opticalPostingM,software?2:.8);
 const stride=f.displaySpacingM/2,expectedN=256/stride+1;
 assert.equal(geo.attributes.position.count,expectedN*expectedN);
 for(let j=0;j<expectedN;j++)for(let i=0;i<expectedN;i++){const k=j*expectedN+i;
  assert.equal(geo.attributes.position.getY(k),sourceView.getFloat32((j*stride*257+i*stride)*4,true));
  assert.equal(f.grid[k],geo.attributes.position.getY(k));
 }
 assert(f.size.x>510&&f.size.x<512);assert.equal(f.size.z,512);assert(f.size.y>300&&f.size.y<312);
 assert.match(elem('objective-distance').textContent,/Tycho central peak.*2 m source/);assert.match(elem('coordinates').textContent,/TYCHO CENTRAL PEAK.*43\.4\d+°S/);assert.match(elem('sol-clock').textContent,/29\.53 Earth d/);assert(!w.planetSurface.scene.fog);
 // Direct Three mesh vertical rays exactly equal native collision and source mapping.
 const ray=new T.Raycaster();let maxErr=0;for(let i=0;i<300;i++){
  const x=f.bounds.min.x+(f.size.x)*(.01+.98*((i*.61803398875)%1)),z=f.bounds.min.z+f.size.z*(.01+.98*((i*.31830988618)%1));
  ray.set(new T.Vector3(x,1000,z),new T.Vector3(0,-1,0));const hit=ray.intersectObject(mesh)[0];assert(hit);const y=f.heightAt(x,z);maxErr=Math.max(maxErr,Math.abs(y-hit.point.y));assert(Math.abs(y-hit.point.y)<.0001);
  const q=f.geoAt(x,z);assert(Math.abs(q.elevationM-(y+TYCHO.datumElevationM))<1e-8);
 }
 assert(Number.isNaN(f.heightAt(f.bounds.max.x+.01,0)));assert.equal(f.geoAt(0,257),null);
 const anchor=v.anchor.toArray();if(sharedAnchor)assert.deepEqual(anchor,sharedAnchor);else sharedAnchor=anchor;
 assert(Math.abs(v.position.y-f.heightAt(v.position.x,v.position.z))<1e-8);
 assert(applyPlanetSurfaceMapUI(w,{local:true}));assert.match(elem('waypoint-label').textContent,/LE 2.38 m; LOLA RMS 2.11 m/);assert(!/0\.77/.test(elem('waypoint-label').textContent));
 const overview=all(localPanel,'details').find(e=>e.id==='survey-body-overview');assert(overview);assert(overview.children.some(s=>/2.38 m.*2.11 m/.test(s.textContent)));assert(!all(overview,'img')[0].src);
 // Render actual same native 3D mesh at eye height looking north/uphill, east,
 // and a separate terrain overview documenting the visible source shape.
 const W=600,H=360;for(const [label,yaw,pitch] of [['north',0,0],['east',-Math.PI/2,0],['west',Math.PI/2,-.04],['south',Math.PI,0]]){
  camera.aspect=W/H;v.yaw=yaw;v.pitch=pitch;w.cameraFrame();const raster=new SoftwareRaster(),data=new Uint8ClampedArray(W*H*4),t=performance.now();raster.draw(v.scene,camera,{data,width:W,height:H},W,H);const dt=performance.now()-t;let count=0;for(const z of raster.buffer.depth)if(z>0)count++;assert(count>W*H*.05);
  const rgb=Buffer.alloc(W*H*3);for(let i=0;i<W*H;i++)rgb.set(data.subarray(i*4,i*4+3),i*3);
  await writeFile(new URL('../qa/'+quality+'-'+label+'.ppm',import.meta.url),Buffer.concat([Buffer.from('P6\n'+W+' '+H+'\n255\n'),rgb]));
  console.log(quality,label,'frame',dt.toFixed(1),'ms, coverage',count);
 }
 // Representative half-cycle night has no atmospheric lights or clouds, without changing source terrain or mission.
 const dayTemp=v.weather.temperatureK,dayY=v.position.y,clockElapsed=v.elapsed;
 v.elapsed=v.clock.solarDaySeconds/2;sampleSurfaceWeather(v);assert(v.sun.intensity===0);assert(v.weather.temperatureK<dayTemp);assert(v.weather.windMps===0&&v.weather.pressurePa===0&&v.scene.fog===null);assert(v.position.y===dayY);
 v.elapsed=clockElapsed;sampleSurfaceWeather(v);assert(v.sun.intensity>0);
 v.yaw=0;v.pitch=0;const start=v.position.clone();for(let i=0;i<240;i++)stepPlanetSurface(w,{forward:1},1/60);assert(v.position.distanceTo(start)>8);assert(!usePlanetSurface(w));for(let i=0;i<240;i++)stepPlanetSurface(w,{forward:-1},1/60);assert(usePlanetSurface(w));assert.equal(w.planetSurface,null);assert.equal(camera.parent,carrier.scene);assert.equal(JSON.stringify(m),before);
 assert.equal(all(localPanel,'details').length,0);console.log(quality,'ray collision max error',maxErr,'anchor',anchor,'walk movement verified',f.size.toArray());
}
assert.equal(requested.filter(x=>x.includes(sourceBase)).length,9);assert.equal(requested.filter(x=>x.endsWith('/ortho.webp')).length,1);assert.equal(requested.filter(x=>x.endsWith('/ortho-high.webp')).length,2);assert(!requested.some(x=>x.includes('apollo11-terrain.glb')));
const nativeFile=globalThis.fetch;
let decoded=false;await assert.rejects(loadTychoSurveyTerrain({fetchImpl:async url=>url.endsWith('height.bin')?new Response(new Uint8Array(264196)):nativeFile(url),textureLoader:async()=>{decoded=true;throw Error('unexpected decode');}}),/integrity/);assert(!decoded);
// Existing optional optical failure must safely retain a verified low-resolution source.
for(const failure of ['http','hash','decode']){
 const req=[],released=[];const fallback=await loadTychoSurveyTerrain({software:false,quality:'high',fetchImpl:async url=>{
  req.push(url);if(url.endsWith('ortho-high.webp')&&failure==='http')return new Response(null,{status:503});
  if(url.endsWith('ortho-high.webp')&&failure==='hash')return new Response(new Uint8Array(24));
  return nativeFile(url);
 },textureLoader:async b=>{
  // Texture decode of the genuine high asset fails (or invalid dimensions).
  const isHigh=b.byteLength===(await readFile(new URL('../assets/planetary/moon/tycho-west-flank/ortho-high.webp',import.meta.url))).byteLength;
  const tex=new T.Texture({width:isHigh?641:257,height:isHigh?642:257});tex.addEventListener('dispose',()=>released.push(tex.image.width));return tex;
 }});
 assert.equal(fallback.field.displaySpacingM,2);assert.equal(fallback.field.opticalPostingM,2);assert.match(fallback.field.sourceNote,/0.8 m optical unavailable/);
 assert.match(fallback.field.sourceLabel,/2 m historical grayscale optical/);assert.equal(fallback.root.children[0].geometry.attributes.uv.getX(0),Math.fround(.5/257));
 assert.equal(req.length,4);assert.equal(req.filter(x=>x.endsWith('ortho.webp')).length,1);
 fallback.root.children[0].material.map.dispose();fallback.root.children[0].geometry.dispose();fallback.root.children[0].material.dispose();
 assert.deepEqual(released,failure==='decode'?[641,257]:[257]);console.log('Actual optional high optical failure fallback',failure,'retains 2 m native geometry and 2 m source map');
}
// No inadvertent detail increase on forced software High or hardware Low.
const meta=JSON.parse(await readFile(new URL('../assets/planetary/moon/tycho-west-flank/manifest.json',import.meta.url),'utf8'));
for(const [software,quality] of [[true,'high'],[false,'low']]){
 const r=createTychoSurvey(meta,sourceRaw.buffer.slice(sourceRaw.byteOffset,sourceRaw.byteOffset+sourceRaw.byteLength),new T.Texture({width:257,height:257}),{software,quality});
 assert.equal(r.field.displaySpacingM,8);assert.equal(r.root.children[0].geometry.index.count/3,8192);assert.equal(r.field.opticalPostingM,2);
 r.root.children[0].material.map.dispose();r.root.children[0].geometry.dispose();r.root.children[0].material.dispose();
}
console.log('PASS exact Tycho registered source, low/high native collision, airless source clock, separate authorization, own map/overview, walking return and unchanged carrier state.');
