import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import {createRequire} from 'node:module';
import * as T from '../vendor/three/three.module.min.js';
import {makeMission,DEFAULT_SETTINGS} from '../src/state-mars-v119.mjs';
import {initializeEnvironment,updateEnvironment} from '../src/environment-mars-v119.mjs';
import {installAstraSkyShader} from '../src/astra-mars-sky-v135.mjs';
import {applyWeather} from '../src/weather-art-mars-v135.mjs';
import {conditionsAt} from '../src/atmosphere-survival-mars-v119.mjs';
import {marsSolarContext} from '../src/mars-solar-context-v147.mjs';
import {makeLocalOrbitView,releaseLocalOrbit} from '../src/local-space-art-v105.mjs';
import {beginManualSpace} from '../src/manual-space-state-v124.mjs';
import {manualStatus} from '../src/manual-space-state-v127.mjs';
import {frameManualSpace,releaseManualPreview} from '../src/manual-space-art-v124.mjs';
import {syncVehicleOwner} from '../src/vehicle-control-owner-v127.mjs';
import {terrainHeight,ENV} from '../src/surface-physics-core-mars-v118.mjs';
import {ensureSurface} from "../src/surface-physics-machinery-mars-v124.mjs";
import {activateGroundFrame} from '../src/mars-ground-frame-v134.mjs';
import {marsAtmosphericLook} from '../src/mars-geo-continuity-v124.mjs';
import {marsLocalSolar} from '../src/planet-solar-time-v147.mjs';
import {paintSky} from '../src/render-stage-v051.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
const require=createRequire(import.meta.url),sharp=require('sharp'),{createCanvas}=require('@napi-rs/canvas');
const W=480,H=330,settings={...DEFAULT_SETTINGS,camera:'first-person',quality:'low'};
const image=async path=>{const {data,info}=await sharp(await fs.readFile(new URL('../assets/'+path,import.meta.url))).ensureAlpha().raw().toBuffer({resolveWithObject:true});const t=new T.DataTexture(new Uint8Array(data),info.width,info.height,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.flipY=true;t.needsUpdate=true;return t;};
const rows=await fs.readFile(new URL('../assets/sky-catalog/hyg-v41-bright-5p5.json',import.meta.url));
let clearNight=null;for(let t=1000;t<200000;t+=1000)if(marsLocalSolar(t).day===0&&conditionsAt(t,[0,0,0],0).dust<.25){clearNight=t;break;}assert(clearNight!==null);
async function fixture(t,frame=frameManualSpace,release=releaseManualPreview){
 activateGroundFrame(null);const m=makeMission();ensureSurface(m);const f=m.surface.flight;Object.assign(f,{piloting:true,x:0,z:0,altitudeM:170,heading:0,energyPercent:100});m.surface.travel={mode:'travel',blend:1,departureQueued:false};m.player.positionM=[0,terrainHeight(0,0)+170,0];assert(beginManualSpace(m,{terrainHeight,extentM:ENV.extentM,ceilingM:170,accessStowed:true,cameraMode:'first-person'}).ok);m.elapsedSimulationSeconds=t;m.spaceTravel.lookPitch=.28;m.spaceTravel.lookYaw=0;syncVehicleOwner(m);
 const view=makeLocalOrbitView({software:true,quality:'low'}),camera=new T.PerspectiveCamera(72,W/H,.00005,18000),groundScene=new T.Scene(),sourceGround=new T.Group();groundScene.add(sourceGround);initializeEnvironment(groundScene,{renderer:{shadowMap:{}},quality:'low'});
 const day=await image('atmosphere/panoramas/mars-low-day-mobile.webp'),twilight=await image('atmosphere/panoramas/mars-low-twilight-mobile.webp');
 assert(installAstraSkyShader(groundScene.userData.skyMesh.material,day,twilight));updateEnvironment(groundScene,t,camera,marsSolarContext(m));applyWeather(groundScene,conditionsAt(t,[0,0,0],0));groundScene.userData.skyMesh.material.uniforms.astraPressureVisual.value=1; // actual ground panorama resting exposure
 const fetchOld=globalThis.fetch;globalThis.fetch=async u=>String(u).includes('/assets/sky-catalog/')?new Response(rows):fetchOld(u);
 const raster=new SoftwareRaster(),sourceMap=await image('mars-globe/Mars-MDIM21-low.webp');sourceMap.userData.orbitalBilinear=true;sourceMap.wrapS=T.RepeatWrapping;
 let mounted=false;
 async function sample(h){
  m.manualSpace.positionM[1]=h;m.spaceTravel.altitudeM=h;const before=JSON.stringify(m);assert(frame(view,m,camera,settings,true,sourceGround));assert.equal(JSON.stringify(m),before);assert.equal(syncVehicleOwner(m).owner,'surveyor');
  if(!mounted){view.world.material.map=sourceMap;view.world.material.color.set(0xffffff);view.world.material.needsUpdate=true;mounted=true;}
  await view.scene.userData.catalogueSky?.pending;assert(frame(view,m,camera,settings,true,sourceGround));
  const agl=manualStatus(m).groundClearanceM,sky=view.scene.userData.sky,u=view.manualPreview.skyMesh.material.uniforms;
  const canvas=createCanvas(W,H),ctx=canvas.getContext('2d');paintSky(ctx,W,H,camera,sky);const im=ctx.getImageData(0,0,W,H),background=Uint8ClampedArray.from(im.data);raster.draw(view.scene,camera,im,W,H);ctx.putImageData(im,0,0);
  const rgb=(v)=>v.toArray().map(x=>Math.round(x*1e7)/1e7);
  return {agl,day:sky.day,colors:[sky.zenith,sky.horizon,sky.ground].map(rgb),pressure:u.astraPressureVisual.value,halo:u.astraTwilightHalo.value,starOpacity:view.scene.userData.catalogueSky?.asset?.mesh.material.opacity??0,dir:sky.direction.toArray(),image:Uint8ClampedArray.from(im.data),background,png:canvas.toBuffer('image/png')};
 }
 return {sample,dispose(){release(view);releaseLocalOrbit(view,camera);day.dispose();twilight.dispose();globalThis.fetch=fetchOld;}};
}
const change=(a,b)=>{let sum=0,max=0;for(let i=0;i<a.length;i+=4)for(let c=0;c<3;c++){const d=Math.abs(a[i+c]-b[i+c]);sum+=d;max=Math.max(max,d);}return{mean:sum/(a.length/4*3),max};};
test('actual manual Mars game camera at clear midnight stays dark across 20km, with source star/clock and native authored pressure continuity',async()=>{
 const f=await fixture(clearNight);
 try{const a=await f.sample(19990),b=await f.sample(20010),c=await f.sample(80000);assert.equal(a.day,0);assert.equal(b.day,0);assert.equal(c.day,0);assert.deepEqual(a.dir,b.dir);assert(Math.abs(a.agl-19990)<1e-6);assert(Math.abs(b.agl-20010)<1e-6);
 assert(change(a.background,b.background).mean<.4);assert(change(a.background,b.background).max<2);assert(c.background.reduce((n,x,i)=>i%4===3?n:Math.max(n,x),0)<=6);assert(b.starOpacity>0&&c.starOpacity>b.starOpacity);
 for(const q of [a,b,c])assert(Math.abs(q.pressure-marsAtmosphericLook(q.agl).haze)<1e-12);
 assert(c.pressure<.001);assert.equal(c.halo,0);console.log('actual native night',clearNight,'clearance',a.agl,b.agl,c.agl,'sky delta',change(a.background,b.background),'pressure',a.pressure,b.pressure,c.pressure,'stars',a.starOpacity,b.starOpacity,c.starOpacity);
 if(process.env.WTS_SKY_QA_DIR){for(const [n,q]of [['19990',a],['20010',b],['80000',c]])await fs.writeFile(process.env.WTS_SKY_QA_DIR+'/candidate-night-'+n+'.png',q.png);}
 }finally{f.dispose();}
});
test('daylight palette and genuine source direction retained; authored cumulative haze falls with altitude, not a fixed ground panorama',async()=>{
 const f=await fixture(0);try{const low=await f.sample(19990),high=await f.sample(80000);assert(low.day>.9);assert.equal(low.day,high.day);assert.deepEqual(low.dir,high.dir);
 const expected=marsAtmosphericLook(low.agl);assert.deepEqual(low.colors,[expected.sky,expected.horizon,expected.ground].map(v=>v.toArray().map(x=>Math.round(x*1e7)/1e7)));assert(high.pressure<low.pressure/100);if(process.env.WTS_SKY_QA_DIR)await fs.writeFile(process.env.WTS_SKY_QA_DIR+'/candidate-day-19990.png',low.png);
 }finally{f.dispose();}
});
