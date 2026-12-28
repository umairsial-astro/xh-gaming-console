import './node-gltf-shim.mjs';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three-loader/GLTFLoader.js';
import {loadAstraCarrierDeck,disposeAstraCarrierDeck,requestAstraCrewRooms} from '../src/astra-original-carrier-v116.mjs';
import {neutralStationMaterial} from '../src/station-design-v168.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {installAstraOuterDoors} from '../src/astra-outer-door-art-v158.mjs';
const native=globalThis.fetch;globalThis.fetch=async u=>{const v=new URL(u);if(v.protocol!=='file:')return native(u);const b=await readFile(v);return{ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}};
const deck=await loadAstraCarrierDeck({software:true,sections:['control','Hatch_3','transit','Hatch_2','crew'],dockedCraft:'both',deferCrewRooms:true}),state=deck.userData.astra;
assert(!state.sleepChamber&&!state.dressingRoom);
for(const [id,g] of state.loaded)g.traverse(o=>{if(o.isMesh&&!o.material.userData?.xhNeutral)o.material=neutralStationMaterial(o.material);});
const scene=new T.Scene(),cam=new T.PerspectiveCamera(69,320/210,.045,700),raster=new SoftwareRaster();scene.add(deck,cam);
const shell=new T.Group(),raw=await readFile(new URL('../assets/station-v168/station-shell-low.glb',import.meta.url));
assert.equal(createHash('sha1').update(Buffer.concat([Buffer.from('blob '+raw.length),Buffer.from([0]),raw])).digest('hex'),'158c41a8264531487f8bb0c4a0a84777ce05f98c');
const gltf=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');
shell.add(gltf.scene);deck.add(shell);await installAstraOuterDoors(shell,'low',new Map());scene.userData.interiorActive=true;scene.userData.sky={day:1};scene.userData.sunDirection=new T.Vector3(-.42,.83,.36).normalize();scene.updateMatrixWorld(true);
const W=320,H=210;
function draw(pos,pitch,yaw){const dir=new T.Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));cam.position.set(...pos);cam.lookAt(cam.position.clone().add(dir));cam.updateMatrixWorld(true);scene.updateMatrixWorld(true);const im={data:new Uint8ClampedArray(W*H*4)};raster.draw(scene,cam,im,W,H);return [im.data,raster.buffer.depth.slice()];}
const views=[];
for(const pos of [[11.2,1.65,-1.73],[8.15,1.65,0],[15.2,1.65,0],[11.2,1.65,2.5],[11.2,1,-1.73]])for(const pitch of [-.6,0,.6])for(let i=0;i<12;i++){const yaw=i*Math.PI/6;views.push({pos,pitch,yaw,first:draw(pos,pitch,yaw)});}
deck.userData.stationV168={};assert(await requestAstraCrewRooms(deck));assert(state.sleepChamber&&state.dressingRoom);
for(const v of views)assert.deepEqual(draw(v.pos,v.pitch,v.yaw),v.first,JSON.stringify({pos:v.pos,pitch:v.pitch,yaw:v.yaw}));
assert.equal(views.length,180);delete deck.userData.stationV168;disposeAstraCarrierDeck(deck);console.log('PASS actual source closed bridge 180 pixel/depth-identical views comparing true deferred absence and actual late atomic insertion');
