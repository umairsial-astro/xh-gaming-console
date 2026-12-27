import * as T from '../vendor/three/three.module.min.js';
import {createSpaceView as changed,VISUAL_PLANET_AXES_KM} from '../src/space-view-v168.mjs';
import {SoftwareRaster as NewRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {BODIES} from '../src/cosmos-data-v160.mjs';
import assert from 'node:assert/strict';import fs from 'node:fs/promises';
const W=480,H=320,origin=[0,0,0],camera=new T.PerspectiveCamera(69,W/H,.08,190),lookup=id=>({mars:[0,0,-3500],jupiter:[0,0,-200000],mercury:[0,0,-30000],sol:[0,0,1e8]}[id]||[0,0,-1e10]);
const fetchImpl=async()=>new Response(await fs.readFile(new URL('../assets/sky-catalog/hyg-v41-bright-5p5.json',import.meta.url)));
function fixture(create,Raster,bodyIds=['mars'],panel=true){const scene=new T.Scene(); const sky=create({scene,camera,software:true,bodyIds,lookup,loadDefaults:false,fetchImpl});camera.position.set(0,0,0);camera.quaternion.identity();scene.add(camera);sky.update({observerKm:origin,unixMs:0,starVisibility:0});if(panel){const frame=new T.Mesh(new T.BoxGeometry(9,5,1),new T.MeshBasicMaterial({color:0x00cc55}));frame.position.set(0,0,-12);frame.name='QA foreground native mesh';scene.add(frame);}scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const image={data:new Uint8ClampedArray(W*H*4)};new Raster().draw(scene,camera,image,W,H);return {image,sky,scene};}
function pixel(a,x=W/2,y=H/2){return [...a.image.data.slice((y*W+x)*4,(y*W+x)*4+4)];}
const updated=fixture(changed,NewRaster);assert.deepEqual(pixel(updated),[0,204,85,255],'real foreground must not be occluded by distant celestial background');
const distant=fixture(changed,NewRaster,['jupiter'],false);const fallback=distant.sky.group.children.find(o=>o.name.includes('CPU orbital'));assert(fallback.visible);const d=fallback.position.distanceTo(camera.position),q=fallback.scale.x/d;
assert(Math.abs(q-71492/200000)<1e-12);assert(Math.abs(fallback.userData.globe.scale.y-66854/71492)<1e-12);console.log({JupiterRadiusRatio:q,expected:71492/200000,polar:fallback.userData.globe.scale.y,angleDeg:2*Math.asin(q)*180/Math.PI});
const scene2=new T.Scene();scene2.add(camera);const gpu=changed({scene:scene2,camera,software:false,bodyIds:['jupiter'],lookup,loadDefaults:false,fetchImpl});gpu.update({observerKm:origin,unixMs:0,starVisibility:0});const uniform=gpu.group.children[0].material.uniforms.uRadii.value;assert(Math.abs(uniform.x-71492/200000)<1e-12);assert(Math.abs(uniform.y-66854/200000)<1e-12);assert.deepEqual(camera.position.toArray(),origin);assert.equal(camera.near,.08);assert.equal(camera.far,190);
console.log('PASS CPU celestial depth foreground preservation and exact GPU/CPU Jupiter source radius ratio; unchanged camera.');

const overlapping=fixture(changed,NewRaster,['jupiter','mercury'],false),mercury=fixture(changed,NewRaster,['mercury'],false);assert.deepEqual(pixel(overlapping),pixel(mercury),'near Mercury overwrites far giant Jupiter at shared direction');
const noSky=fixture(changed,NewRaster,[],true);assert.deepEqual(pixel(noSky),[0,204,85,255]);
console.log('PASS physical common-direction Mercury/Jupiter ordering and identical noncelestial frame');
