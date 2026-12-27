import {fetchLocal} from '../qa/node-gltf-shim.mjs';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';
import {deployPlanetSurface,stepPlanetSurface,framePlanetSurface,usePlanetSurface,lookPlanetSurface} from '../src/planet-surface-v168.mjs';
import {applyPlanetSurfaceMapUI,planetSurfaceMapContext} from '../src/planet-surface-map-ui-v169.mjs';
import {createRubySurveyField} from '../src/earth-ruby-survey-v169.mjs';
import {loadModel,releaseModel} from '../src/planetary-assets-v168.mjs';
import {loadRubyGrid,rubyGeoAt} from '../assets/planetary/earth/ruby-beach/earth-ruby-height.mjs';
const fetched=[];globalThis.fetch=async(input,...opts)=>{fetched.push(String(input));return fetchLocal(input,...opts);};
const elements=new Map();globalThis.document={getElementById:id=>{if(!elements.has(id))elements.set(id,{textContent:'',hidden:false,disabled:false,attrs:{},setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this.attrs[k];}});return elements.get(id);}};
const w={disposed:false,overlay:null,m:{astraNavigation:{lock:'earth',target:'earth',phase:'Station keeping',route:null,exactAnchor:'untouched'}},software:true,settings:{quality:'low',sensitivity:1},camera:new T.PerspectiveCamera(69,1),scene:new T.Scene(),_carrierView:{scene:new T.Scene()},stage:{host:{dataset:{},focus(){}}},release(){},updateHUD(){},cameraFrame(){framePlanetSurface(this)},onNotice(t){this.notice=t;}};
w._carrierView.scene.add(w.camera);const original=JSON.stringify(w.m);
import {loadRubySurveyTerrain} from '../src/earth-ruby-survey-v169.mjs';import {RUBY_HIGH_SOURCE,decodeRubyElevation1m,buildRubyHighGeometry} from '../src/earth-ruby-high-terrain-v205.mjs';import {rubyCanWalk} from '../assets/planetary/earth/ruby-beach/earth-ruby-height.mjs';import {readFile} from 'node:fs/promises';

const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),at=(mesh,x,z)=>{ray.set(new T.Vector3(x,1000,z),down);return ray.intersectObject(mesh,false)[0]?.point.y;},source=await decodeRubyElevation1m(await readFile(new URL('../assets/planetary/earth/ruby-beach/height-source-1m.bin',import.meta.url)).then(a=>a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength)));
const grid=await loadRubyGrid(),baseFetch=globalThis.fetch,manifest=JSON.parse(await readFile(new URL('../assets/planetary/earth/ruby-beach/manifest.json',import.meta.url)));assert.deepEqual([...RUBY_HIGH_SOURCE.sourceBoundsUTM],manifest.boundsUTM);assert.equal(RUBY_HIGH_SOURCE.sha256,manifest.assetSha256['height-source-1m.bin']);assert.equal(source.length,102400);
const highLoads=()=>fetched.filter(x=>x.endsWith('/height-source-1m.bin')).length,modelLoads=()=>fetched.filter(x=>x.endsWith('/ruby-beach/earth-ruby-beach.glb')).length;
for(const [software,quality,spacing] of [[true,'high',4],[false,'low',4],[false,'balanced',4],[false,'high',2]]){
 w.software=software;w.settings.quality=quality;const beforeH=highLoads(),beforeM=modelLoads(),startTimer=performance.now();
 assert(await deployPlanetSurface(w,'earth'),w.notice);const setupMs=performance.now()-startTimer,v=w.planetSurface,f=v.field;let mesh;v.root.traverse(o=>{if(o.isMesh)mesh=o;});assert(f.measuredSourceValidated);assert.equal(f.displaySpacingM,spacing);assert.equal(f.sourceSpacingM,1);assert.equal(highLoads()-beforeH,spacing===2?1:0);assert.equal(modelLoads()-beforeM,1);assert.equal(mesh.geometry.index.count/3,spacing===2?51200:12800);assert.equal(mesh.material.map.image.width,320);assert(mesh.material.map.userData.sourceTopUV);assert.equal(v.anchor.x,-50);assert.equal(v.anchor.z,0);assert.equal(f.start.y,v.anchor.y);assert.equal(v.clock.coordinatesAreIllustrative,false);assert(Math.abs(v.clock.latitudeDeg-rubyGeoAt(v.position.x,v.position.z).latitudeDeg)<1e-7);assert(match());
 function match(){return elements.get('objective-distance').textContent.includes(spacing+' m visible mesh');}
 assert(Math.abs(v.anchor.y-at(mesh,v.anchor.x,v.anchor.z))<.00002);let err=0,blocked=0;
 for(let i=0;i<550;i++){const x=-159+318*((i*.6180339887498948)%1),z=-159+318*((i*.414213562373095)%1),y=f.heightAt(x,z);assert.equal(Number.isFinite(y),rubyCanWalk(grid,x,z));if(Number.isFinite(y)){err=Math.max(err,Math.abs(y-at(mesh,x,z)));}else blocked++;}
 assert(err<.00003);assert(blocked>70);
 let sourceMax=0,sourceSquared=0,sourceCount=0,aboveHalf=0;const dryErrors=[];
 for(let j=0;j<320;j++)for(let i=0;i<320;i++){const x=i+.5-160,z=j+.5-160,y=f.heightAt(x,z);if(!Number.isFinite(y))continue;const e=Math.abs(y+4.9330028891563416-source[j*320+i]);sourceMax=Math.max(sourceMax,e);sourceSquared+=e*e;sourceCount++;if(e>.5)aboveHalf++;dryErrors.push(e);}
 dryErrors.sort((a,b)=>a-b);const sourceP95=dryErrors[Math.floor(sourceCount*.95)];if(spacing===2){assert(sourceMax<.378&&aboveHalf===0);}else{assert(sourceMax>1.12&&aboveHalf===468);}assert(Number.isNaN(f.heightAt(-100,0)));assert(Number.isNaN(f.heightAt(161,0)));
 const U=mesh.geometry.attributes.uv,P=mesh.geometry.attributes.position;for(let i=0;i<P.count;i++){assert(Math.abs(U.getX(i)-(P.getX(i)+160)/320)<1e-6);assert(Math.abs(U.getY(i)-(P.getZ(i)+160)/320)<1e-6);}
 let walkPen=0;for(let i=0;i<240;i++){stepPlanetSurface(w,{right:1},1/60);if(i%20===0)walkPen=Math.max(walkPen,at(mesh,v.position.x,v.position.z)-v.position.y);}assert(v.position.x>-43);assert(!usePlanetSurface(w));lookPlanetSurface(w,120,35);framePlanetSurface(w);assert(Math.abs(w.camera.position.y-v.position.y-1.68)<1e-7);v.yaw=0;
 for(let i=0;i<400;i++)stepPlanetSurface(w,{right:-1},1/60);assert(v.position.x>-55&&v.position.x<-50);assert(walkPen<.00003);let geoDispose=0,texDispose=0;mesh.geometry.addEventListener('dispose',()=>geoDispose++);mesh.material.map.addEventListener('dispose',()=>texDispose++);assert(usePlanetSurface(w));assert.equal(geoDispose,1);assert.equal(texDispose,1);assert.equal(w.camera.parent,w._carrierView.scene);assert.equal(JSON.stringify(w.m),original);
 console.log(JSON.stringify({software,quality,spacing,setupMs,rays:550,blocked,rayError:err,anchorY:v.anchor.y,walkPen,sourceCenterMax:sourceMax,sourceCenterP95:sourceP95,sourceCenters:sourceCount,sourceCenterAboveHalf:aboveHalf,sourceRequests:highLoads()-beforeH,geometryDisposed:geoDispose,textureDisposed:texDispose}));
}
// Exact high model transaction disposes old geometry once; same real texture.
let originalMesh,originalGeo,originalTexture,oldDisposed=0,texDisposed=0;
const result=await loadRubySurveyTerrain({software:false,quality:'high',loadModel:async url=>{const root=await loadModel(url);root.traverse(o=>{if(o.isMesh)originalMesh=o;});originalGeo=originalMesh.geometry;originalTexture=originalMesh.material.map;originalGeo.addEventListener('dispose',()=>oldDisposed++);originalTexture.addEventListener('dispose',()=>texDisposed++);return root;},releaseModel});
assert(result.field.highSourceValidated);assert.equal(oldDisposed,1);assert.notEqual(originalMesh.geometry,originalGeo);assert.equal(originalMesh.material.map,originalTexture);assert.equal(texDisposed,0);releaseModel(result.root);assert.equal(oldDisposed,1);assert.equal(texDisposed,1);
// Unavailable/corrupt optional high retains source 4m unchanged and real
// geometry/texture disposal; no fake high label.
for(const fail of [()=>new Response('',{status:503}),()=>new Response(new Uint8Array(409600)),()=>new Response(new Uint8Array(7))]){
 let mesh,old;const r=await loadRubySurveyTerrain({software:false,quality:'high',loadModel:async url=>{const root=await loadModel(url);root.traverse(o=>{if(o.isMesh)mesh=o;});old=mesh.geometry;return root;},releaseModel,fetchImpl:async url=>String(url).endsWith('/height-source-1m.bin')?fail():baseFetch(url)});
 assert.equal(r.field.highSourceValidated,undefined);assert.equal(r.field.displaySpacingM,4);assert.equal(mesh.geometry,old);assert.match(r.sourceLabel,/4 m visible mesh.*optional source unavailable/);releaseModel(r.root);
}
// True same registered values: mismatched source and UV cannot replace model.
const low=await loadRubySurveyTerrain({software:true,quality:'high',loadModel,releaseModel});let msh;low.root.traverse(o=>{if(o.isMesh)msh=o;});const old=msh.geometry,wrong=source.slice();wrong[0]+=3;
assert.throws(()=>buildRubyHighGeometry(low.root,low.field,grid,wrong),/registration mismatch/);assert.equal(msh.geometry,old);
const uv=old.attributes.uv,orig=uv.getY(0);uv.setY(0,orig+.1);assert.throws(()=>buildRubyHighGeometry(low.root,low.field,grid,source),/UV mismatch/);uv.setY(0,orig);releaseModel(low.root);
console.log('PASS Ruby high actual registered source geometry, low tier untouched/no extra fetch, high single source binary, exact guard/collision/camera/return, optional integrity fallback and disposal.');
