import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {BODIES} from '../src/cosmos-data-v160.mjs';
import {gameBodyCenter,createGameNavigation} from '../src/game-celestial-reference-v177.mjs';
import {startFlight,engage,validFlight} from '../src/navigation-flight-v160.mjs';
import {advanceCourse} from '../src/astra-terminal-v160.mjs';
import {stationMapContext} from '../src/astra-context-map-v189.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {createSpaceView,ROSS128_VISUAL,SPACE_BODY_IDS} from '../src/space-view-v168.mjs';
const find=id=>BODIES.find(b=>b.id===id),m=makeMission();m.pendingAstraStart=true;initializeAstraStart(m);const f=m.astraNavigation??=createGameNavigation(m,find('mars'),startFlight),w={m,activeAstra:()=>true,root:{hidden:false},onNotice(){}};
const anchor=JSON.stringify(m.spaceTravel),owner=JSON.stringify(m.vehicleControl),epoch=Date.now(),get=id=>gameBodyCenter(f,id,epoch),ross=get('ross128'),start=f.position.slice();assert(!SPACE_BODY_IDS.includes('ross128'));assert.equal(find('ross128').radiusKm,139140);const d=Math.hypot(...ross.map((n,j)=>n-start[j]));assert(d/9460730472580.8>10.99&&d/9460730472580.8<11.02);
const config={speed:100000,warp:100000000};assert(engage(f,find('ross128'),ross,config));let prev=f.position.slice(),seen=new Set(),i=0;
while(f.route&&i++<10000){advanceCourse(w,{},.05);assert(validFlight(f,find));assert(Math.hypot(...prev.map((n,j)=>n-f.position[j]))<=5e11+2);prev=f.position.slice();seen.add(stationMapContext(w).kind);}
assert.equal(f.lock,'ross128');assert.deepEqual([...seen],['solar','galaxy','stellar']);assert.equal(stationMapContext(w).label,'Ross 128');assert.equal(JSON.stringify(m.spaceTravel),anchor);assert.equal(JSON.stringify(m.vehicleControl),owner);const revived=JSON.parse(JSON.stringify(f));assert(validFlight(revived,find));assert.deepEqual(revived.position,f.position);assert.equal(revived.lock,f.lock);
const W=480,H=330,range=Math.hypot(...ross.map((n,j)=>n-f.position[j])),snap=JSON.stringify(f);assert(Math.abs(range-528732)<.05);assert(Math.abs(ROSS128_VISUAL.radiusKm-136844.19)<1e-6);
function render(software,bodyIds,observer){const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,W/H,.001,18000);camera.lookAt(new T.Vector3(...ross).sub(new T.Vector3(...observer)).normalize());camera.updateMatrixWorld(true);const view=createSpaceView({scene,camera,software,mobile:true,bodyIds,lookup:get,loadDefaults:false,streamingAssets:true,fetchImpl:async()=>new Response('',{status:404})});view.update({observerKm:observer,unixMs:epoch,selectedBodyId:'ross128',starVisibility:0});scene.updateMatrixWorld(true);const im=new Uint8ClampedArray(W*H*4);if(software)new SoftwareRaster().draw(scene,camera,{data:im},W,H);return{view,im};}
const old=render(true,[],f.position),native=render(true,['ross128'],f.position),r=native.view.samples[0];assert.equal(r.rangeKm,range);assert.equal(r.illuminatedFraction,1);assert.equal(r.visualEquatorialRadiusKm,ROSS128_VISUAL.radiusKm);assert.equal(native.view.streamInventory().requests,0);assert.match(native.view.visualSource('ross128').label,/representative emissive colour only/);assert(Math.abs(2*r.angularRadiusRad*180/Math.PI-30)<.01);
let pixels=0,minx=W,maxx=0,miny=H,maxy=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=(y*W+x)*4;if(native.im[k]!==old.im[k]||native.im[k+1]!==old.im[k+1]||native.im[k+2]!==old.im[k+2]){pixels++;minx=Math.min(minx,x);maxx=Math.max(maxx,x);miny=Math.min(miny,y);maxy=Math.max(maxy,y);}}
assert(pixels>16000&&pixels<18000);const expected=H*Math.tan(r.angularRadiusRad)/Math.tan(31*Math.PI/180);assert(Math.abs(maxx-minx+1-expected)<3&&Math.abs(maxy-miny+1-expected)<3);
const shader=render(false,['ross128'],f.position),mesh=shader.view.group.children.find(o=>o.name==='Ross 128 / real angular disk');assert(mesh.visible);assert.equal(mesh.material.uniforms.uStar.value,1);assert.equal(mesh.material.uniforms.uHasMap.value,0);assert(Math.abs(mesh.material.uniforms.uRadii.value.x-ROSS128_VISUAL.radiusKm/range)<1e-12);
for(const q of [old,native,shader])q.view.dispose();assert.equal(JSON.stringify(f),snap);
assert(engage(f,find('mars'),get('mars'),config));i=0;while(f.route&&i++<10000)advanceCourse(w,{},.05);assert.equal(f.lock,'mars');assert.equal(stationMapContext(w).kind,'solar');assert.equal(JSON.stringify(m.spaceTravel),anchor);assert.equal(JSON.stringify(m.vehicleControl),owner);console.log('PASS actual game continuous route+return, rendered source-sized Ross host, no star texture or save/owner change. CPU actual; GPU uniforms only.',pixels);
