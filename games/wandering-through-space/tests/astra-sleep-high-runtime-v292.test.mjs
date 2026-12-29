import test from 'node:test';
import assert from 'node:assert/strict';
import {fetchLocal} from '../qa/node-gltf-shim.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {createRequire} from 'node:module';
import {makeMission,DEFAULT_SETTINGS} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {canWalkCarrier,stepCarrierVisit,carrierTarget,carrierAction} from '../src/carrier-state-v124-dock.mjs';
import {loadJazooneShip} from '../src/jazoone-surveyor-v124.mjs';
import {makeCarrierView,frameCarrierView,releaseCarrierView} from '../src/carrier-art-dock-clearance-v141.mjs';
import {astraSleepRoomPBRPending} from '../src/astra-sleep-room-pbr-v292.mjs';
import {astraCollisionBoxes} from '../src/astra-original-carrier-v116.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
globalThis.fetch=fetchLocal;globalThis.document={hidden:false,createElement:tag=>{if(tag==='canvas')return createCanvas(1,1);throw Error('Unexpected element '+tag);}};
globalThis.Image=class{};const urls=[],textures=[];
T.TextureLoader.prototype.load=function(url,ok,_progress,fail){
 const t=new T.Texture();const tracked=String(url).includes('/carrier-sleep-pbr-v292/');if(tracked){urls.push(String(url));textures.push(t);t.addEventListener('dispose',()=>t.userData.disposals=(t.userData.disposals||0)+1);}
 fetchLocal(url).then(r=>r.blob()).then(createImageBitmap).then(im=>{t.image=im;t.needsUpdate=true;ok?.(t);}).catch(fail);return t;
};
function identity(room){const m=[];room.traverse(o=>{if(o.isMesh)m.push({o,mat:o.material,geometry:o.geometry,uv:o.geometry.attributes.uv,idx:o.geometry.index});});return m;}
function unchanged(a){for(const e of a){assert.equal(e.o.material,e.mat);assert.equal(e.o.geometry,e.geometry);assert.equal(e.o.geometry.attributes.uv,e.uv);assert.equal(e.o.geometry.index,e.idx);assert(!e.o.geometry.attributes.uv1);}}
async function waitUntil(p){for(let j=0;j<500;j++){if(p())return;await new Promise(r=>setTimeout(r,10));}throw Error('Scene source loading timed out');}
for(const [software,quality]of[[true,'high'],[false,'balanced'],[false,'high']])test('native production carrier frame actual '+(software?'compatibility':quality+' GPU material path')+' sleep room demand and lifecycle',async()=>{
 const before=urls.length,source=await loadJazooneShip(software),view=await makeCarrierView({source,software,quality,deferHovercar:true,crewServicesRequired:true});
 const m=makeMission();m.pendingAstraStart=true;initializeAstraStart(m);const s=m.carrierVisit,camera=new T.PerspectiveCamera(69,480/330,.045,700);
 const w={m,camera,player:new T.Group(),hand:new T.Group(),dash:new T.Group(),flightDash:new T.Group(),settings:{...DEFAULT_SETTINGS,camera:'first-person',quality},software,stage:{mode:software?'software':'webgl2',lastDrawAt:1,host:{dataset:{}}},_carrierView:view,frameDt:1/60,poseBodyYaw(){},poseView(){},gaitInput(){return{};},poseCarrierCrew(){},disposed:false};
 const room=view.deck.userData.astra.sleepChamber,sourceRoom=identity(room),dressing=identity(view.deck.userData.astra.dressingRoom);
 const tick=()=>{frameCarrierView(view,w,0,{});assert.equal(m.vehicleControl.owner,'astra-walk');};
 function walk(x,z){for(let i=0;i<3000&&Math.hypot(s.x-x,s.z-z)>.055;i++){const dx=x-s.x,dz=z-s.z,r=Math.hypot(dx,dz),f=(-dx*Math.sin(s.yaw)-dz*Math.cos(s.yaw))/r,h=(dx*Math.cos(s.yaw)-dz*Math.sin(s.yaw))/r;stepCarrierVisit(m,{forward:f,right:h,sprint:false},1/60);}assert(Math.hypot(s.x-x,s.z-z)<.07,'actual accepted walk to '+[x,z]+' vs '+[s.x,s.z]);tick();assert(canWalkCarrier(s,s.x,s.z));}
 function door(id){assert.equal(carrierTarget(m),id);const r=carrierAction(m,id);assert(r.ok);for(let j=0;j<55;j++)stepCarrierVisit(m,{},1/60);tick();assert(s.doorProgress[id]>.99);}
 try{
  tick();assert.equal(urls.length,before);unchanged(sourceRoom);walk(11.2,0);walk(8,0);door('Hatch_3');walk(-6.8,0);door('Hatch_2');assert.equal(urls.length,before);unchanged(sourceRoom);
  // Physical approach at the actual native source doorway, not a teleport.
  walk(-13.975,-.3);walk(-13.975,-1.35);walk(-15.25,-1.27);
  const collisions=JSON.stringify(astraCollisionBoxes(view.deck)),state=JSON.stringify(m),pose=camera.position.clone(),rotation=camera.quaternion.clone();
  if(software||quality!=='high'){
   assert.equal(await astraSleepRoomPBRPending(room),false);assert.equal(urls.length,before);unchanged(sourceRoom);unchanged(dressing);
   // Repeated frame at unchanged inputs/native source keeps the exact
   // compatibility raster pixels/depth/receiver and physical source identity.
   if(software){
    const draw=()=>{view.scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const r=new SoftwareRaster(),data=new Uint8ClampedArray(320*220*4);r.draw(view.scene,camera,{data,width:320,height:220},320,220);return {data,depth:r.buffer.depth.slice(),receivers:r.buffer.receivers.slice()};};
    const a=draw(),b=draw();assert.deepEqual(a,b);console.log('exact original compatibility frame native color/depth/receiver');
   }
  }else{
   assert(await astraSleepRoomPBRPending(room));assert.equal(urls.length,before+3);tick();
   assert.equal(sourceRoom.filter(e=>e.o.material!==e.mat).length,74);assert(sourceRoom.filter(e=>e.o.material!==e.mat).every(e=>e.o.material.map?.image?.width===2048&&e.o.material.map.channel===1&&e.o.material.normalMap?.channel===1&&e.o.material.roughnessMap===e.o.material.metalnessMap));
   unchanged(dressing);assert(sourceRoom.every(e=>e.o.geometry===e.geometry&&e.o.geometry.attributes.uv===e.uv&&e.o.geometry.index===e.idx));
   assert.equal(JSON.stringify(m),state);assert(camera.position.distanceTo(pose)<1e-9);assert(camera.quaternion.angleTo(rotation)<1e-6);assert.equal(JSON.stringify(astraCollisionBoxes(view.deck)),collisions);
   console.log('actual High native carrier route maps',urls.slice(before).map(u=>u.split('/').at(-1)),'material objects 74, exact original camera/owner/mission/geometry/door collision');
   walk(-13.975,-1.35);walk(-13.975,-.3);walk(-11.675,.3);walk(-11.675,1.3);unchanged(sourceRoom);unchanged(dressing);assert(textures.slice(before).every(t=>t.userData.disposals===1));assert.equal(urls.length,before+3);
   walk(-11.675,.3);walk(-13.975,-.3);walk(-13.975,-1.35);assert(await astraSleepRoomPBRPending(room));assert.equal(urls.length,before+6);
   // Actual quality downgrade after source demand must immediately restore.
   w.settings.quality='balanced';tick();unchanged(sourceRoom);assert(textures.slice(before).every(t=>t.userData.disposals===1));
   w.settings.quality='high';tick();assert(await astraSleepRoomPBRPending(room));assert.equal(urls.length,before+9);
  }
  assert.equal(JSON.stringify(astraCollisionBoxes(view.deck)),collisions);
 }finally{releaseCarrierView(view,camera,w.player);w.disposed=true;}
 if(!software&&quality==='high'){unchanged(sourceRoom);assert(textures.slice(before).every(t=>t.userData.disposals===1));}
});
