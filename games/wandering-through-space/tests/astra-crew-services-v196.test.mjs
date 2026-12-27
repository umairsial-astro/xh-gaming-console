import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import '../qa/node-gltf-shim.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {loadAstraCarrierDeck,disposeAstraCarrierDeck,canWalkAstra,ASTRA_LAYOUT} from '../src/astra-original-carrier-v116.mjs';
import {loadAstraCrewServices,disposeAstraCrewServices,applyServiceDoors,SERVICE_ROOMS,SERVICE_ANCHORS,SERVICE_COLLISION,serviceDoorBoxes,restoreServiceDoors,serviceAction} from '../src/astra-crew-services-v196.mjs';
import {beginCarrierDock,stepCarrierVisit,canWalkCarrier,carrierTarget,carrierAction,carrierTargetLabel,restoreCarrierVisit} from '../src/carrier-state-v124-dock.mjs';
import {carrierCrewRoom} from '../src/carrier-rest-v155.mjs';
const native=globalThis.fetch;globalThis.fetch=async x=>{const u=new URL(x);if(u.protocol==='file:'){const b=await readFile(u);return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};}return native(x);};
const mission=()=>({spaceTravel:{version:1,phase:'orbit',anchor:{x:2,z:3,altitudeM:170,heading:.2}},surface:{flight:{energyPercent:100}},elapsedSimulationSeconds:0,solIndex:1,player:{healthPercent:100,stance:'stand',yawRad:0,bodyYawRad:0,pitchRad:0},vehicleControl:{owner:'astra-walk',docked:true,bridgeAuthorized:false}});
function step(m,seconds,input={}){for(let i=0;i<Math.ceil(seconds*60);i++)stepCarrierVisit(m,input,1/60);}
function walk(m,x,z){const s=m.carrierVisit;for(let i=0;i<600&&Math.hypot(s.x-x,s.z-z)>.028;i++){const dx=x-s.x,dz=z-s.z,d=Math.hypot(dx,dz);s.yaw=Math.atan2(-dx,-dz);stepCarrierVisit(m,{forward:Math.min(1,d/(1.45/60))},1/60);}assert(Math.hypot(s.x-x,s.z-z)<.035,JSON.stringify({from:[s.x,s.z],to:[x,z]}));}
const inDoor=Object.values(SERVICE_ROOMS).map(q=>q.id);
for(const software of [true,false])test(`actual ${software?'low':'high'} source rooms and native body rays, preserved cargo and corridor`,async()=>{
 const root=await loadAstraCarrierDeck({software,sections:['crew','Hatch_2','transit'],dockedCraft:null,crewServicesRequired:true}),a=root.userData.astra.crewServices;assert(a?.userData.astraCrewServices);root.updateMatrixWorld(true);const b=new T.Box3().setFromObject(a);assert(b.min.x>=-10.56&&b.max.x<=-7.4&&b.min.y>-.005&&b.max.y<=3.001&&b.min.z>=-3&&b.max.z<=3);
 const faces=[];root.traverse(o=>{if(o.isMesh)faces.push(o)});const ray=new T.Raycaster(); const bodyRay=(x,z)=>{ray.set(new T.Vector3(x,.035,z),new T.Vector3(0,1,0));ray.near=.001;ray.far=1.74;const hits=ray.intersectObjects(faces,false);assert.equal(hits.length,0,JSON.stringify({x,z,hits:hits.map(h=>h.object.name)}))};
 for(const q of Object.values(SERVICE_ROOMS)){const z=q.doorZ;assert(!canWalkAstra(root,q.doorX,z));const leaf=a.getObjectByName(q.id==='tools'?'DOOR_Tool_Leaf':'DOOR_Galley_L');assert(leaf);const old=new T.Box3().setFromObject(leaf).getCenter(new T.Vector3());root.userData.astra.crewServiceProgress={[q.id]:1};applyServiceDoors(a,root.userData.astra.crewServiceProgress);root.updateMatrixWorld(true);const newPos=new T.Box3().setFromObject(leaf).getCenter(new T.Vector3());assert(Math.abs(old.x-newPos.x)>.55);assert(canWalkAstra(root,q.doorX,z));for(let zz=0;zz<=1.80;zz+=.045){const z=zz*Math.sign(q.doorZ);assert(canWalkAstra(root,q.doorX,z),JSON.stringify({q:q.id,z}));for(const dx of [-.26,0,.26])bodyRay(q.doorX+dx,z);}assert(canWalkAstra(root,q.inspect[0],q.inspect[1]));}
 for(let x=-16.4;x<=-7.7;x+=.08){assert(canWalkAstra(root,x,0));for(const z of [-.26,0,.26])bodyRay(x,z);}
 // Existing native Dressing doorway/corner route remains legal with no new room/cargo changes.
 for(let z=0;z<=1.30;z+=.06){assert(canWalkAstra(root,-11.675,z));for(const dx of [-.20,0,.20])bodyRay(-11.675+dx,z);}for(let x=-11.675;x<=-10.85;x+=.05){assert(canWalkAstra(root,x,1.30));for(const dz of [-.20,0,.20])bodyRay(x,1.30+dz);}

 assert(!canWalkAstra(root,-9.26,-1.72));const cargo=ASTRA_LAYOUT.boxes.find(b=>b.id==='Cargo');assert(cargo);
 // Actual original cargo is a mesh in transit, not crew. Verify original source is present and no new duplicate inside its occupied interior.
 const transit=root.userData.astra.loaded.get('transit'),original=[];transit.traverse(o=>{if(o.isMesh)original.push(o)});ray.set(new T.Vector3(-9.26,1.15,-1.72),new T.Vector3(0,-1,0));ray.near=.001;ray.far=1.1;const cargoHits=ray.intersectObjects(original,false);assert(cargoHits.length>0);assert(cargoHits[0].object.name.startsWith('transit / hall'));assert(cargoHits[0].point.y>0.45&&cargoHits[0].point.y<.96);
 const cargoCore=new T.Box3(new T.Vector3(-9.96,.045,-2.54),new T.Vector3(-8.56,.89,-.905));let inside=0;a.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,q=new T.Vector3();for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i);o.localToWorld(q);if(cargoCore.containsPoint(q))inside++;}});assert.equal(inside,0,'no new mesh vertices in existing occupied cargo interior');
assert(!canWalkAstra(root,-9.2,2.55));assert.equal(carrierCrewRoom(-9.2,1.35).id,'galley');assert.equal(carrierCrewRoom(-8.1,-1.35).id,'tools');
 for(const [name,v] of Object.entries(SERVICE_ANCHORS)){const anchor=a.getObjectByName(name);assert(anchor);assert(anchor.getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3(...v))<.0001);}
 for(const id of inDoor){root.userData.astra.crewServiceProgress={[id]:0};applyServiceDoors(a,root.userData.astra.crewServiceProgress);assert(!canWalkAstra(root,SERVICE_ROOMS[id].doorX,SERVICE_ROOMS[id].doorZ));}disposeAstraCarrierDeck(root);assert.equal(root.children.length,0);
});
test('real carrier step movement, E physical doors, inspection, safe blocking and return; desktop/mobile same input',()=>{
 const m=mission();assert(beginCarrierDock(m).ok);m.surface.equipment={pack:{water:3,ration:2,patches:1}};Object.assign(m.player,{suitPercent:77,helmetPercent:88});const s=m.carrierVisit;Object.assign(s,{mode:'carrier',x:-12.2,z:0,seated:false});for(const q of Object.values(SERVICE_ROOMS)){
  walk(m,q.doorX,0);walk(m,q.doorX,Math.sign(q.doorZ)*.20);const id='service-door-'+q.id;assert.equal(carrierTarget(m),id);assert.match(carrierTargetLabel(m),/^Open /);assert(carrierAction(m,id).ok);step(m,.8);assert.equal(s.crewServices.progress[q.id],1);
  walk(m,q.doorX,q.doorZ);assert.equal(carrierTarget(m),id);assert(!carrierAction(m,id).ok,'cannot close on occupant');walk(m,...q.inspect);assert.equal(carrierTarget(m),'service-inspect-'+q.id);const before=JSON.stringify({inventory:m.inventory,pack:m.surface.equipment.pack,health:m.player.healthPercent,suit:m.player.suitPercent,helmet:m.player.helmetPercent,hover:s.hover});const inspection=carrierAction(m);assert(inspection.ok);assert.match(inspection.message,q.id==='galley'?/water pouches 3 \/ meal rations 2.*not a free refill/:/repair packs 1 \/ suit 77% \/ helmet 88%.*No automatic transfer or repair/);assert.equal(JSON.stringify({inventory:m.inventory,pack:m.surface.equipment.pack,health:m.player.healthPercent,suit:m.player.suitPercent,helmet:m.player.helmetPercent,hover:s.hover}),before);
  walk(m,q.doorX,0);walk(m,q.doorX,Math.sign(q.doorZ)*.20);assert(carrierAction(m,id).ok);step(m,.8);assert.equal(s.crewServices.progress[q.id],0);assert(!canWalkCarrier(s,q.doorX,q.doorZ));walk(m,q.doorX,0);
 }walk(m,-12.2,0);assert.equal(carrierCrewRoom(s.x,s.z),null);
 // Touch joystick uses same forward/right state channel. Diagonal walking obeys actual player collision.
 s.yaw=0;const old=[s.x,s.z];step(m,.2,{forward:.3,right:.6});assert(s.x>old[0]&&s.z<old[1]);
});
test('saved native door progress and legacy position recovery, no auto relocation outside affected room',()=>{
 const m=mission();assert(beginCarrierDock(m).ok);const s=m.carrierVisit;Object.assign(s,{mode:'carrier',x:-9.21,z:1.8});s.crewServices.wanted.galley=true;s.crewServices.progress.galley=1;const a=restoreCarrierVisit(m);assert.equal(a.x,-9.21);assert.equal(a.z,1.8);assert.equal(a.crewServices.progress.galley,1);
 delete a.crewServices;const b=restoreCarrierVisit(m);assert.equal(b.x,-9.21);assert.equal(b.z,1.8);assert.equal(b.crewServices.progress.galley,1);
 delete b.crewServices;Object.assign(b,{x:-9.21,z:2.55});const c=restoreCarrierVisit(m);assert(canWalkCarrier(c,c.x,c.z));assert.equal(carrierCrewRoom(c.x,c.z)?.id,'galley');assert(Math.hypot(c.x+9.21,c.z-2.55)<.9);
 delete c.crewServices;Object.assign(c,{x:-12.2,z:0});const d=restoreCarrierVisit(m);assert.equal(d.x,-12.2);assert.equal(d.z,0);
});
test('native services source failure is retryable; original materials remain marked and actual door-leaf centre seal blocks rays',async()=>{
 const mod=await import('../src/astra-crew-services-v196.mjs?isolated-v196');let n=0;const load=async url=>{n++;if(n===1)return {ok:false};return globalThis.fetch(url);};await assert.rejects(mod.loadAstraCrewServices({software:true,fetchImpl:load}),/Native crew services unavailable/);const a=await mod.loadAstraCrewServices({software:true,fetchImpl:load});assert.equal(n,2);a.updateMatrixWorld(true);const meshes=[];a.traverse(o=>{if(o.isMesh){assert(o.userData.astraNativeServices);assert(o.material.isMeshStandardMaterial);meshes.push(o);}});const atlases=new Set(meshes.map(o=>o.material).filter(m=>m.name==='Service Original Faceplate Atlas').map(m=>m.map));assert.equal(atlases.size,1);const atlas=[...atlases][0];assert(atlas?.image?.width===1024&&atlas.image.height===512);assert.equal(atlas.userData.sourceTopUV,true);assert.equal(atlas.flipY,false);let disposed=0;atlas.addEventListener('dispose',()=>disposed++);const ray=new T.Raycaster();for(const q of Object.values(SERVICE_ROOMS)){for(const dx of [-.24,0,.24]){ray.set(new T.Vector3(q.doorX+dx,1.25,0),new T.Vector3(0,0,Math.sign(q.doorZ)));ray.near=.001;ray.far=1.02;assert(ray.intersectObjects(meshes,false).length>0,'closed physical seal '+q.id+' '+dx);}mod.applyServiceDoors(a,{[q.id]:1});a.updateMatrixWorld(true);for(const dx of [-.24,0,.24]){ray.set(new T.Vector3(q.doorX+dx,1.25,0),new T.Vector3(0,0,Math.sign(q.doorZ)));assert.equal(ray.intersectObjects(meshes,false).length,0,'open physical clearance '+q.id+' '+dx);}}
 mod.disposeAstraCrewServices(a);assert.equal(disposed,1);
});

test('existing suit-prep corner: wall contact cannot trap a legal on-foot position, real return through native doorway',()=>{const m=mission();assert(beginCarrierDock(m).ok);const s=m.carrierVisit;Object.assign(s,{mode:'carrier',x:-11.675,z:0,seated:false});walk(m,-11.675,1.28);walk(m,-10.86,1.30);assert(canWalkCarrier(s,s.x,s.z));s.yaw=-1.563;step(m,1.1,{forward:1});assert(canWalkCarrier(s,s.x,s.z));assert(s.x<=-10.82);const x=s.x;step(m,.50,{forward:-1});assert(s.x<x-.5,'move physically away from old forward bulkhead');assert(canWalkCarrier(s,s.x,s.z));walk(m,-11.67,1.28);walk(m,-11.675,0);assert(Math.abs(s.z)<.035);});

test('full existing native Hatch 2 aperture remains legal when open, both sides through z±.625',()=>{const m=mission();assert(beginCarrierDock(m).ok);const s=m.carrierVisit;Object.assign(s,{mode:'carrier',x:-6.5,z:0});s.doors.Hatch_2=true;s.doorProgress.Hatch_2=1;for(let i=-25;i<=25;i++){const z=i*.025;assert(canWalkCarrier(s,-7.4,z),'actual source aperture offset '+z);}s.doors.Hatch_2=false;s.doorProgress.Hatch_2=0;for(const z of [-.625,-.5,0,.5,.625])assert(!canWalkCarrier(s,-7.4,z));s.doors.Hatch_2=true;s.doorProgress.Hatch_2=1;walk(m,-7.4,.5);walk(m,-7.6,.4);walk(m,-8.1,0);assert(canWalkCarrier(s,s.x,s.z));});

test('real slot serializer restores new room doors without modifying an existing slot',async()=>{
 const {makeMission,saveSlot,loadSlot}=await import('../src/state-mars-v119.mjs');
 const data=new Map,storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const m=Object.assign(makeMission('2026-12-27T14:00:00Z'),mission(),{phase:'space'});
 m.player.positionM=[0,0,0];m.player.suitPercent=m.player.helmetPercent=m.player.oxygenPercent=100;assert(beginCarrierDock(m).ok);
 const s=m.carrierVisit;Object.assign(s,{mode:'carrier',x:-9.21,z:1.8});s.crewServices.wanted.galley=true;s.crewServices.progress.galley=1;
 assert(saveSlot(storage,1,m).ok);
 const prior=[...data.values()][0];const read=loadSlot(storage,1);assert(read.ok&&read.mission);
 const restored=restoreCarrierVisit(read.mission);assert.equal(restored.crewServices.progress.galley,1);assert.deepEqual([restored.x,restored.z],[-9.21,1.8]);
 restored.crewServices.wanted.galley=false;assert.equal(saveSlot(storage,1,read.mission).ok,false);assert.equal([...data.values()][0],prior);
});
