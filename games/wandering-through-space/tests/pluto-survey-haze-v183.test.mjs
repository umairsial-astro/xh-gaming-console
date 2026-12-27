import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as T from '../vendor/three/three.module.min.js';
import {profile,sampleWeather} from '../src/planetary/pluto.mjs';
import {deployPlanetSurface,stepPlanetSurface,framePlanetSurface,surfaceInstrument,surfaceMap,usePlanetSurface,sampleSurfaceWeather} from '../src/planet-surface-v168.mjs';
import {renderPlutoSkyPixels,plutoSkyColor} from '../src/pluto-survey-haze-v183.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
const terrain=await readFile(process.env.PLUTO_TERRAIN||new URL('../assets/planetary/pluto/pluto-ice-terrain.glb',import.meta.url));
assert.equal(createHash('sha1').update('blob '+terrain.length+'\0').update(terrain).digest('hex'),'c3e30344ff4396fa86a23e8ef8cd51214ba698bd');
const nativeFetch=globalThis.fetch;globalThis.self=globalThis;globalThis.createImageBitmap=async blob=>({width:256,height:256,close(){},size:blob.size});
const requests=[];globalThis.fetch=async url=>{const u=new URL(typeof url==='string'?url:url.url||url.href);if(u.protocol==='blob:'||u.protocol==='data:')return nativeFetch(url);requests.push(u.pathname);if(u.pathname.endsWith('/pluto-ice-terrain.glb'))return new Response(terrain);throw Error('Unexpected unrelated request '+u.pathname);};
const ids=new Map();function elem(id){if(!ids.has(id))ids.set(id,{textContent:'',hidden:false,disabled:false,dataset:{},attrs:new Map(),getAttribute(k){return this.attrs.get(k);},setAttribute(k,v){this.attrs.set(k,String(v));},removeAttribute(k){this.attrs.delete(k);}});return ids.get(id);}
globalThis.document={getElementById:elem,hidden:false};
const m={astraNavigation:{lock:'pluto',target:'pluto',phase:'Station keeping',route:null,xyz:[1,2,3]},spaceTravel:{anchor:{x:123,z:-456,altitudeM:88}},vehicleControl:{owner:'astra'},missionState:{fuel:75,inventory:['sample bag']}};
const original=JSON.stringify(m),notices=[],camera=new T.PerspectiveCamera(69,16/9,.08,1000),scene=new T.Scene(),carrier={scene:new T.Scene()};carrier.scene.add(camera);
const w={m,software:true,settings:{quality:'low',sensitivity:1},camera,scene,_carrierView:carrier,overlay:null,disposed:false,stage:{host:{dataset:{},focus(){}}},release(){},cameraFrame(){framePlanetSurface(this);},updateHUD(){surfaceInstrument(this);},onNotice(n){notices.push(n);}};
assert(await deployPlanetSurface(w,'pluto'),notices.at(-1));const v=w.planetSurface;assert(!v.measured);assert(v.root.children.length);assert.equal(v.scene.fog,null);assert(!v.particles&&!v.plutoHazeMesh);assert.equal(v.weather.live,false);assert.deepEqual(v.weather,sampleWeather(v.weatherArgs));assert(v.scene.userData.sky.plutoHaze.alpha>0&&v.scene.userData.sky.plutoHaze.alpha<=v.weather.hazeOpacity+1e-8);
assert.match(elem('objective').textContent,/ILLUSTRATIVE ICE SURVEY/);assert.match(elem('objective-distance').textContent,/not georeferenced/);assert.match(elem('weather-reading').textContent,/N₂ .*tendency/);assert.match(elem('weather-reading').getAttribute('title'),/Not measured local weather/);
const W=480,H=270;camera.aspect=W/H;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
const sky=v.scene.userData.sky,clear={...sky,plutoHaze:{...sky.plutoHaze,alpha:0}},a=renderPlutoSkyPixels(camera,clear,W,H),b=renderPlutoSkyPixels(camera,sky,W,H);
const renderer=new SoftwareRaster(),render=data=>{const image={data:data.slice(),width:W,height:H};renderer.draw(v.scene,camera,image,W,H);return {data:image.data,depth:renderer.buffer.depth.slice()};};
const before=render(a),after=render(b);let changed=0,unchangedGround=0,changedGround=0;
for(let i=0;i<W*H;i++){const j=i*4,d=Math.abs(before.data[j]-after.data[j])+Math.abs(before.data[j+1]-after.data[j+1])+Math.abs(before.data[j+2]-after.data[j+2]);assert.equal(before.depth[i],after.depth[i]);if(before.depth[i]>0){if(d)changedGround++;else unchangedGround++;}if(d)changed++;}
assert(changed>W*H*.02);assert.equal(changedGround,0);assert(unchangedGround>W*H*.05);
const base=plutoSkyColor(sky,.75),limb=plutoSkyColor(sky,0);assert(base.equals(sky.zenith));assert(limb.b>limb.g&&limb.g>limb.r);assert(plutoSkyColor(sky,-.1).equals(base));
if(process.env.PLUTO_QA_OUTPUT){await mkdir(process.env.PLUTO_QA_OUTPUT,{recursive:true});for(const [name,img]of [['before',before],['after',after]]){const rgb=Buffer.alloc(W*H*3);for(let i=0;i<W*H;i++)rgb.set(img.data.subarray(i*4,i*4+3),i*3);await writeFile(process.env.PLUTO_QA_OUTPUT+'/'+name+'.ppm',Buffer.concat([Buffer.from('P6\n'+W+' '+H+'\n255\n'),rgb]));}}
v.elapsed=v.clock.solarDaySeconds/2;sampleSurfaceWeather(v);assert.equal(v.scene.userData.sky.plutoHaze.alpha,0);assert.deepEqual(v.weather,sampleWeather(v.weatherArgs));v.elapsed=0;sampleSurfaceWeather(v);
let markers=0;surfaceMap(w,{width:256,height:256,getContext:()=>({fillRect(){},beginPath(){},arc(){markers++},fill(){}})});assert.equal(markers,2);
const start=v.position.clone();for(let i=0;i<180;i++)stepPlanetSurface(w,{forward:-1},1/60);assert(v.position.distanceTo(start)>4,'actual native model walk');assert(!usePlanetSurface(w));for(let i=0;i<180;i++)stepPlanetSurface(w,{forward:1},1/60);assert.equal(JSON.stringify(m),original);assert(usePlanetSurface(w));assert.equal(camera.parent,carrier.scene);assert.equal(JSON.stringify(m),original);
w.software=false;assert(await deployPlanetSurface(w,'pluto'));const gpu=w.planetSurface,mesh=gpu.plutoHazeMesh;assert(mesh&&mesh.parent===gpu.scene);assert.equal(mesh.material.uniforms.hazeAlpha.value,gpu.scene.userData.sky.plutoHaze.alpha);assert.equal(mesh.material.fog,false);assert.equal(mesh.material.depthWrite,false);assert(mesh.position.equals(camera.getWorldPosition(new T.Vector3())));assert.equal(gpu.scene.fog,null);assert(usePlanetSurface(w));assert.equal(JSON.stringify(m),original);
console.log('PASS actual Pluto .55.19 source terrain, representative profile unchanged, angular CPU background only; source ground identical '+unchangedGround+' pixels; haze changed '+changed+' sky pixels, no depth or ground changes. Actual walk/map/return and saved anchor/owner bytes unchanged. Native GPU mesh uniforms/placement verified; browser pixel parity separate.');
