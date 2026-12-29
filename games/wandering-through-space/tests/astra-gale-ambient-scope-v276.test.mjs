import test from 'node:test';
import assert from 'node:assert/strict';
import '../qa/node-gltf-shim.mjs';
import {fetchLocal} from '../qa/node-gltf-shim.mjs';
globalThis.fetch=fetchLocal;
import * as T from '../vendor/three/three.module.min.js';
import {createRequire} from 'node:module';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
// Browser-like canvas allocation only, to select the exact production
// replacement-shell path during native low/high source loading.
globalThis.document={createElement:tag=>{if(tag==='canvas')return createCanvas(1,1);throw Error('Unexpected native fixture element '+tag);}};
import {makeMission,DEFAULT_SETTINGS} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {loadJazooneShip} from '../src/jazoone-surveyor-v124.mjs';
import {makeCarrierView,frameCarrierView,releaseCarrierView} from '../src/carrier-art-dock-clearance-v141.mjs';
import {loadAstraGaleGround,frameAstraGaleGround,releaseAstraGaleGround} from '../src/astra-gale-ground-v226.mjs';
import {installAstraLandingArt,setAstraLandingArt} from '../src/astra-landing-art-v226.mjs';
import {makeAstraLandingRampSpec,installAstraLandingRamp,setAstraLandingRamp} from '../src/astra-landing-ramp-v226.mjs';
import {groundCrewPose,groundCrewFloor,groundCrewMotion} from '../src/astra-ground-crew-v226.mjs';
import {createAstraPilotVisual,showPilotSections,releaseAstraPilotVisual} from '../src/astra-pilot-art-v127.mjs';
import {cabinExposureContext} from '../src/cabin-exposure-v144.mjs';
import {astraCollisionBoxes} from '../src/astra-original-carrier-v116.mjs';
import {loadUserAstronaut,poseUserAstronaut} from '../src/antropik-motion-v113.mjs';
import {SOLAR_DAY_SECONDS} from '../src/planet-solar-time-v147.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {renderMarsSkyPixels} from '../src/mars-sky-raster-v135.mjs';
const W=480,H=330,NIGHT=(22-10.5)*SOLAR_DAY_SECONDS.mars/24;
const textureLoader=async url=>{const r=await fetchLocal(url);assert(r.ok);const texture=new T.Texture(await createImageBitmap(await r.blob()));texture.colorSpace=T.SRGBColorSpace;texture.needsUpdate=true;return texture;};
// The actual source scene's visible uniform lights are the WebGL light
// contract. CPU native rendering does not accumulate generic ambient lights;
// keep its identical pixels rather than darkening the software nighttime view.
function ambient(scene){const sum=new T.Color(0,0,0);const visible=[];scene.traverseVisible(o=>{if(o.isAmbientLight){visible.push(o);sum.r+=o.color.r*o.intensity;sum.g+=o.color.g*o.intensity;sum.b+=o.color.b*o.intensity;}});return {sum:sum.toArray(),visible};}
const render=(scene,cam)=>{scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);const data=renderMarsSkyPixels(cam,scene.userData.sky,W,H),r=new SoftwareRaster();r.draw(scene,cam,{data,width:W,height:H},W,H);return {data,depth:r.buffer.depth.slice(),receivers:r.buffer.receivers.slice()};};
for(const software of [true,false])test((software?'low':'high')+' actual Gale crew exterior only drops the globally illuminating interior fill; source pilot/crew ambient matches and native images stay identical',async()=>{
 const quality=software?'low':'high',source=await loadJazooneShip(software),view=await makeCarrierView({source,software,quality,deferHovercar:true}),ground=await loadAstraGaleGround({software,quality,textureLoader,fetchImpl:fetchLocal}),spec=makeAstraLandingRampSpec(ground.field,ground.park);
 const fill=view.interiorAmbient;assert(fill?.isAmbientLight&&fill.parent===view.scene&&fill.intensity===.68);const color=fill.color.clone();
 const m=initializeAstraStart({...makeMission(),pendingAstraStart:true,pendingAstraGroundStart:true}),q=m.astraGroundChapter,s=m.carrierVisit,player=await loadUserAstronaut({software}),camera=new T.PerspectiveCamera(69,W/H,.045,700);
 const w={m,camera,player,settings:{...DEFAULT_SETTINGS,camera:'first-person',quality},software,frameDt:1/60,stage:{host:{dataset:{}}},hand:new T.Group(),dash:new T.Group(),flightDash:new T.Group(),poseBodyYaw(y){player.rotation.y=y+Math.PI;},poseView(){},gaitInput(){return {dt:1/60,stance:m.player.stance,grounded:true};},poseCarrierCrew(g){poseUserAstronaut(player,g);},groundCrewPose(){return groundCrewPose(m,ground,spec);},groundCrewFloor(x,z){return groundCrewFloor(m,ground,spec,x,z);},disposed:false};
 const crewFrame=()=>{frameCarrierView(view,w,0,{});assert(frameAstraGaleGround(ground,{view:view.bg,camera,scale:1,elapsedSeconds:m.elapsedSimulationSeconds}));};
 const inspect=new T.PerspectiveCamera(62,W/H,.045,700),pcam=new T.PerspectiveCamera(62,W/H,.000045,.7),pilot=createAstraPilotVisual({_carrierView:{deck:view.deck},software,camera:pcam});
 const clear=()=>{releaseAstraPilotVisual(pilot);releaseAstraGaleGround(ground);releaseCarrierView(view,camera,player);w.disposed=true;};
 try{
  assert(spec);installAstraLandingArt(view.deck);assert(setAstraLandingArt(view.deck,{progress:1,contacts:ground.park.contacts}));installAstraLandingRamp(view.deck,spec);setAstraLandingRamp(view.deck,1);
  const collision=JSON.stringify(astraCollisionBoxes(view.deck));
  s.x=-34.7;s.z=-4.5;s.yaw=Math.PI/2;s.pitch=0;s.groundAftOpen=true;s.outerDoorProgress.dock=1;q.hatchOpen=true;q.ramp=1;
  crewFrame();assert(fill.visible);assert(view.scene.userData.interiorActive);assert(cabinExposureContext(view.scene,camera).active);assert.equal(ambient(view.scene).visible.length,2);
  const interiorPoint=view.lights.filter(l=>l.visible);assert.equal(view.lights.length,software?0:7);if(!software)assert(interiorPoint.length>0);
  // Use real measured-floor movement from the legal port fixture, not a
  // fabricated camera/position. Each frame preserves the current source.
  let rampFrames=0,terrainFrames=0;
  for(let i=0;i<1300;i++){const motion=groundCrewMotion(m,{forward:1,right:0},1/60,ground,spec);assert(motion.distance>0);const pose=w.groundCrewPose();if(!pose)continue;if(pose.kind==='ramp')rampFrames++;else terrainFrames++;if(i%60===0||pose.x<=-57){crewFrame();assert(!fill.visible);assert(!view.scene.userData.interiorActive);assert(!cabinExposureContext(view.scene,camera).active);assert.deepEqual(ambient(view.scene).visible,[view.bg.ambient]);}if(pose.x<=-57)break;}
  assert(rampFrames>500&&terrainFrames>100);assert(q.outside&&q.crewXZ[0]<=-57);
  // Actual outdoor source and solar rig are shared across metre/km views.
  // Keep independent parked source model geometry and no GPU claim.
  showPilotSections(pilot,true);
  for(const time of [0,NIGHT]){
   m.elapsedSimulationSeconds=time;crewFrame();const before=JSON.stringify(m),sourceAmbient=ambient(view.scene);
   assert(!fill.visible);assert.equal(fill.intensity,.68);assert(fill.color.equals(color));
   const lights=view.lights.map(l=>({v:l.visible,i:l.intensity,c:l.color.getHex()}));
   for(const [p,look] of [[[-25,7,74],[-20,1,0]],[[-78,12,-4.5],[-15,1,0]],[[0,8,82],[0,-8,170]]]){
    inspect.position.set(...p);inspect.lookAt(...look);
    const scoped=render(view.scene,inspect);fill.visible=true;const legacy=render(view.scene,inspect);fill.visible=false;assert.deepEqual(scoped,legacy,'native software raster unaffected by uniform GPU ambient object');
   }
   const points=view.lights.map(l=>({v:l.visible,i:l.intensity,c:l.color.getHex()}));assert.deepEqual(points,lights);
   pcam.position.set(-.060,.010,.022);pcam.lookAt(0,0,0);assert(frameAstraGaleGround(ground,{view:pilot.space,camera:pcam,scale:.001,elapsedSeconds:time}));
   const other=ambient(pilot.space.scene);assert.equal(other.visible.length,1);assert.deepEqual(sourceAmbient.sum,other.sum);assert.equal(view.bg.sun.intensity,2.5,'prior orbit rig restored upon detach');
   assert(frameAstraGaleGround(ground,{view:view.bg,camera,scale:1,elapsedSeconds:time}));assert.deepEqual(ambient(view.scene).sum,other.sum);assert.equal(JSON.stringify(m),before);
   console.log(quality,'actual scene ambient contract day',ground.presentation.clock.day,'sum',other.sum,'owned interior fill hidden',!fill.visible,'native exact RGB/depth/receiver in 3 matching frames');
  }
  // Return using accepted ground movement, restore fill on the actual deck
  // (not only closing an overlay), preserve original light intensity/colors.
  for(let i=0;i<1300&&q.outside;i++){groundCrewMotion(m,{forward:-1,right:0},1/60,ground,spec);if(i%60===0||!q.outside)crewFrame();}
  assert(!q.outside&&q.crewXZ===null);crewFrame();assert(fill.visible);assert.equal(fill.intensity,.68);assert(fill.color.equals(color));assert.equal(ambient(view.scene).visible.length,2);assert(cabinExposureContext(view.scene,camera).active);
  // Existing non-Gale carrier scene is unchanged. Ground presentation
  // detach restores its prior orbit light ownership.
  releaseAstraGaleGround(ground);delete m.astraGroundChapter;frameCarrierView(view,w,0,{});assert(fill.visible);assert.equal(ambient(view.scene).visible.length,2);assert.equal(JSON.stringify(astraCollisionBoxes(view.deck)),collision);
 }finally{clear();}
 assert.equal(fill.parent,null);
});
