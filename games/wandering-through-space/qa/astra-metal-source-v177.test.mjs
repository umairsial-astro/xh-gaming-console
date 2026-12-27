import {test} from 'node:test';
import assert from 'node:assert/strict';
import './node-gltf-shim.mjs';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as T from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three-loader/GLTFLoader.js';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {markStationExteriorMetal} from '../src/station-design-v168.mjs';
import {frameAstraExteriorCamera} from '../src/astra-stern-visual-v154.mjs';
import {BODIES,positionKm} from '../src/cosmos-data-v160.mjs';
import {startFlight,heading} from '../src/navigation-flight-v160.mjs';

const bytes=await readFile(new URL('../assets/station-v168/station-shell-low.glb',import.meta.url));
const hash=im=>createHash('sha256').update(im.data).digest('hex');
const W=480,H=330;
// Same heliocentric Sun vector and day=1 exterior policy as frameStationWorld,
// at a fixed epoch on the initial Mars flight route. Source camera uses .001
// game-metre scale and the native pilot exterior orbit function.
const epoch=Date.parse('2026-12-27T12:00:00Z'),f=startFlight(BODIES.find(b=>b.id==='mars'),positionKm('mars',epoch));
const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),new T.Vector3(...heading(f)).normalize()).invert();
const sun=positionKm('sol',epoch),direction=new T.Vector3(sun[0]-f.position[0],sun[1]-f.position[1],sun[2]-f.position[2]).normalize().applyQuaternion(rotation);
async function ppm(path,im){const rgb=Buffer.alloc(W*H*3);for(let i=0;i<W*H;i++){rgb[i*3]=im.data[i*4];rgb[i*3+1]=im.data[i*4+1];rgb[i*3+2]=im.data[i*4+2];}await writeFile(path,Buffer.concat([Buffer.from('P6\n'+W+' '+H+'\n255\n'),rgb]));}
test('Astra native hull metal response preserves source and exact night pixels',async()=>{
 const hull=(await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;
 const scene=new T.Scene(),root=new T.Group();root.scale.setScalar(.001);root.add(hull);scene.add(root);scene.userData.sky={day:1};scene.userData.sunDirection=direction;
 const originals=[],materials=new Set();hull.traverse(o=>{if(o.isMesh){materials.add(o.material);originals.push({o,g:o.geometry,m:o.material,p:o.geometry.attributes.position,n:o.geometry.attributes.normal,uv:o.geometry.attributes.uv,idx:o.geometry.index,c:o.material.color.toArray(),rough:o.material.roughness,metal:o.material.metalness,map:o.material.map,em:o.material.emissive.toArray(),intensity:o.material.emissiveIntensity});}});
 const cam=new T.PerspectiveCamera(62,W/H,.00005,18000),raster=new SoftwareRaster(),views=[[-1.9,.40],[-.8,.45],[2.1,.32]];
 function draw(day,az,el){scene.userData.sky.day=day;frameAstraExteriorCamera(root,cam,az,el);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);scene.updateMatrixWorld(true);const im={data:new Uint8ClampedArray(W*H*4)};for(let i=3;i<im.data.length;i+=4)im.data[i]=255;const stats=raster.draw(scene,cam,im,W,H);assert(stats.fragments>1000);return {im,stats,hash:hash(im)};}
 let changedPixels=0;
 for(const [k,[az,el]]of views.entries()){
  for(const m of materials)delete m.userData.stationExteriorMetal;
  const before=draw(1,az,el),night=draw(0,az,el);
  markStationExteriorMetal(hull);
  const after=draw(1,az,el),afterNight=draw(0,az,el);
  for(const key of ['visible','fragments','shadowed']){assert.equal(after.stats[key],before.stats[key]);assert.equal(afterNight.stats[key],night.stats[key]);} // Candidate cache may reduce scanned count only.
  assert.equal(afterNight.hash,night.hash,'night presentation remains exact');
  assert.notEqual(after.hash,before.hash,'native source lighting changes at ordinary daylight');
  for(let i=0;i<before.im.data.length;i+=4)if(before.im.data[i]!==after.im.data[i]||before.im.data[i+1]!==after.im.data[i+1]||before.im.data[i+2]!==after.im.data[i+2])changedPixels++;
  // Optional private render for review only; standard tests write no files.
  if(process.env.WTS_METAL_PREVIEW_DIR&&k===0){await ppm(process.env.WTS_METAL_PREVIEW_DIR+'/astra-before.ppm',before.im);await ppm(process.env.WTS_METAL_PREVIEW_DIR+'/astra-after.ppm',after.im);}
  for(const m of materials)delete m.userData.stationExteriorMetal;
  assert.equal(draw(1,az,el).hash,before.hash,'same-scene shade cache invalidates marker toggles');
 }
 assert(changedPixels>5000);markStationExteriorMetal(hull);assert.equal([...materials].filter(m=>m.userData.stationExteriorMetal===true).length,2);
 for(const q of originals){assert.equal(q.o.geometry,q.g);assert.equal(q.o.material,q.m);assert.equal(q.g.attributes.position,q.p);assert.equal(q.g.attributes.normal,q.n);assert.equal(q.g.attributes.uv,q.uv);assert.equal(q.g.index,q.idx);assert.deepEqual(q.m.color.toArray(),q.c);assert.equal(q.m.roughness,q.rough);assert.equal(q.m.metalness,q.metal);assert.equal(q.m.map,q.map);assert.deepEqual(q.m.emissive.toArray(),q.em);assert.equal(q.m.emissiveIntensity,q.intensity);assert.equal(q.m.userData.stationExteriorMetal===true,['XH_Pearl_White_Metal','XH_Brushed_Silver'].includes(q.m.name));}
});
