import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {loadJazooneShip} from '../src/jazoone-surveyor-v124.mjs';
import {loadLezalitRover} from '../src/lezalit-rover-v099.mjs';
import {loadLionsharpHovercar} from '../src/lionsharp-hovercar-v102.mjs';
import {vehicleLightMounts,frameVehicleNightLights,clearVehicleNightLights,vehicleBeamContribution} from '../src/vehicle-night-lights-v159.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
const scene=()=>{const s=new T.Scene();s.userData.sky={day:0};s.userData.sunDirection=new T.Vector3(0,-1,0);return s;};
const world=(s,m,extra={})=>({m,scene:s,activeScene:()=>s,stage:{host:{dataset:{}}},...extra});
const rootState=r=>JSON.stringify({position:r.position.toArray(),quaternion:r.quaternion.toArray(),scale:r.scale.toArray(),children:r.children.length,visible:r.visible});
test('Actual native Surveyor, rover and hovercar source rays anchor lenses with zero source transform/geometry mutation',async()=>{
 const [ship,rover,hover]=await Promise.all([loadJazooneShip(true),loadLezalitRover({software:true}),loadLionsharpHovercar({software:true})]);
 for(const [kind,r,n] of [['ship',ship,1],['rover',rover,2],['hover',hover,2]]){
  const prior=rootState(r);const mounted=vehicleLightMounts(r,kind);assert.equal(mounted.length,n,kind);assert(mounted.every(p=>Number.isFinite(p.position.z)&&p.normal.length()>.99));console.log(kind,mounted.map(p=>p.position.toArray().map(x=>+x.toFixed(3))));assert.equal(rootState(r),prior);
 }
 const s=scene();s.add(ship,rover);ship.position.set(-12,0,0);rover.position.set(0,0,0);
 const m={surface:{flight:{energyPercent:100,piloting:false,altitudeM:0},rover:{driving:true,chargePercent:100},interior:null},player:{positionM:[0,0,0]}};
 const w=world(s,m,{ship,rover});const before=[rootState(ship),rootState(rover)];frameVehicleNightLights(w);assert.equal(w.stage.host.dataset.vehicleNightLights,'3');assert.equal(s.userData.vehicleLightBeams.length,3);assert.deepEqual([rootState(ship),rootState(rover)],before);
 // FPP hides visual body, but detached scene lights continue illuminating path.
 rover.visible=false;frameVehicleNightLights(w);assert.equal(s.userData.vehicleLightBeams.length,3);const lights=[];s.traverse(o=>{if(o.isSpotLight&&o.visible)lights.push(o)});assert.equal(lights.length,3);assert(lights.every(l=>!l.castShadow&&l.intensity>0));
 s.userData.sky.day=1;frameVehicleNightLights(w);assert.equal(s.userData.vehicleLightBeams.length,0);
 s.userData.sky.day=0;m.surface.interior={kind:'hab'};frameVehicleNightLights(w);assert.equal(s.userData.vehicleLightBeams.length,0);
 const orbit=scene();orbit.add(hover);const carrier={carrierVisit:{mode:'hover-flight',hover:{charge:100}},surface:{},player:{positionM:[0,0,0]}};const wc=world(orbit,carrier,{_carrierView:{scene:orbit,hover}});frameVehicleNightLights(wc);assert.equal(wc.stage.host.dataset.vehicleNightLights,'2');assert.equal(orbit.userData.vehicleLightBeams.length,0,'no exterior vacuum beam');
 const lamps=[];orbit.traverse(o=>{if(o.isSpotLight&&o.visible)lamps.push(o)});assert.equal(lamps.length,0);clearVehicleNightLights(orbit);
 const moon=scene();moon.add(ship);const moonMission={planetExpedition:{bodyId:'moon',phase:'observing',moonSortie:{version:1,phase:'eva',ship:{altitudeM:0},player:{health:100}}}};const wm=world(moon,moonMission,{_moonView:{scene:moon,ship,ready:true}});frameVehicleNightLights(wm);assert.equal(moon.userData.vehicleLightBeams.length,1);moon.userData.sky.day=1;frameVehicleNightLights(wm);assert.equal(moon.userData.vehicleLightBeams.length,0);
});
test('Actual CPU raster night ground illuminated ahead, no artificial cone/backlight, unchanged day and unlit scopes',async()=>{
 const s=scene(),rover=await loadLezalitRover({software:true});s.add(rover);
 const terrain=new T.Mesh(new T.PlaneGeometry(36,36,36,36),new T.MeshStandardMaterial({color:0xa78b73,roughness:.9}));terrain.geometry.rotateX(-Math.PI/2);terrain.material.userData.receiverTerrain=true;s.add(terrain);
 const m={surface:{flight:{energyPercent:0},rover:{driving:true,chargePercent:100},interior:null},player:{positionM:[0,0,0]}},w=world(s,m,{rover});
 const camera=new T.PerspectiveCamera(65,1.5,.08,90);camera.position.set(9,6,-10);camera.lookAt(0,0,5);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 frameVehicleNightLights(w);const beams=s.userData.vehicleLightBeams;assert.equal(beams.length,2);
 const b=beams[0],ahead=vehicleBeamContribution(beams,b.x,b.y-b.dy*-5,b.z+5,0,1,0),back=vehicleBeamContribution(beams,b.x,b.y,b.z-5,0,1,0);assert.equal(back,0);
 const W=300,H=200,raster=new SoftwareRaster(),render=()=>{const img={data:new Uint8ClampedArray(W*H*4)};img.data.fill(0);s.updateMatrixWorld(true);raster.draw(s,camera,img,W,H);return img.data;};
 const lit=render();clearVehicleNightLights(s);const dark=render();let brighter=0;for(let i=0;i<lit.length;i+=4)if(lit[i]+lit[i+1]+lit[i+2]>dark[i]+dark[i+1]+dark[i+2]+9)brighter++;assert(brighter>30,brighter);console.log('Actual CPU brightened local pixels',brighter);
 s.userData.sky.day=1;frameVehicleNightLights(w);const day=render();clearVehicleNightLights(s);assert.deepEqual(render(),day);
});
import {attachOrbitModel} from '../src/local-space-art-v105.mjs';
test('Actual source Surveyor orbital clone uses correct scaled visibility lens, no vacuum beam/FPP glare or source mutation',async()=>{
 const source=await loadJazooneShip(true),before=rootState(source),s=scene(),shipAnchor=new T.Group();s.add(shipAnchor);
 const view={scene:s,shipAnchor};assert(attachOrbitModel(view,source));
 shipAnchor.scale.setScalar(.001);shipAnchor.children[0].scale.setScalar(1);shipAnchor.children[0].children[0].position.set(0,0,0);s.updateMatrixWorld(true);
 const w=world(s,{spaceTravel:{phase:'orbit'},surface:{flight:{energyPercent:100}},player:{positionM:[0,0,0]}},{spaceView:view,ship:source});
 frameVehicleNightLights(w);assert.equal(w.stage.host.dataset.vehicleNightLights,'1');assert.equal(s.userData.vehicleLightBeams.length,0);
 const lens=s.getObjectByName('Subtle source-mounted fictional light lens');assert(lens.visible&&lens.scale.x<.001&&lens.position.length()<.02);assert.equal(rootState(source),before);
 shipAnchor.visible=false;frameVehicleNightLights(w);assert.equal(lens.visible,false);assert.equal(s.userData.vehicleLightBeams.length,0);
});
