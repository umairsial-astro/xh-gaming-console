import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {loadJazooneShip} from '../src/jazoone-surveyor-v103.mjs';
import {makeFlightEffects,updateFlightEffects,disposeFlightEffects} from '../src/ship-flight-effects-v110.mjs';
import {makeLocalOrbitView,attachTravelOrbitModel,frameTravelOrbit,releaseTravelOrbit} from '../src/local-space-travel-art-v110.mjs';
test('actual source aligned hull, articulated recess anchors, stronger pair aft, no floating before source',async()=>{
 const root=await loadJazooneShip(true),scene=new T.Scene();scene.add(root);root.position.set(0,12,0);scene.updateMatrixWorld(true);
 const fx=makeFlightEffects(root,scene,true),cam=new T.PerspectiveCamera(69,1,.08,190);cam.position.set(15,16,-14);cam.lookAt(root.position);const terrain=()=>-2,wx={windVectorMps:[0,0,0]};
 const f={piloting:true,plume:1,altitudeM:12,heading:0,pitch:.12,bank:.06,travelBlend:0};
 updateFlightEffects(fx,f,1000,terrain,wx,cam);
 assert(fx.anchored);assert(fx.aftAnchored);assert(fx.aft.every(x=>x.anchor.visible));const driveLength=fx.aft[0].cards[0].scale.y;const anchor=fx.jets.map(j=>j.anchor.position.clone());
 f.travelBlend=.5;updateFlightEffects(fx,f,2000,terrain,wx,cam);assert(fx.jets.every(j=>j.anchor.rotation.x>.7&&j.anchor.rotation.x<1));assert(fx.aft.every(j=>j.anchor.visible));
 f.travelBlend=1;updateFlightEffects(fx,f,3000,terrain,wx,cam);
 assert(fx.jets.every((j,k)=>j.anchor.position.distanceTo(anchor[k])<1e-10&&Math.abs(j.anchor.rotation.x-Math.PI/2)<1e-10&&j.pivot.rotation.equals(j.anchor.rotation)));
 assert(fx.aft.length===2&&fx.aft.every(j=>j.anchor.visible&&j.cards.every(c=>c.scale.y>10&&c.scale.y>driveLength&&c.material.opacity>.6)));
 const smoke=fx.aftMotes.filter(m=>m.mesh.visible);assert(smoke.length);for(const m of smoke){const p=fx.aft[m.jetIndex].anchor.getWorldPosition(new T.Vector3());assert(m.mesh.position.distanceTo(p)<18);assert(m.mesh.position.z<p.z);}
 const view=makeLocalOrbitView({software:true,quality:'low'});assert(attachTravelOrbitModel(view,root));const mission={spaceTravel:{version:1,phase:'ascent',altitudeM:1200,angleRad:0,lookYaw:0,lookPitch:0,legRealSeconds:4,legDurationSeconds:15}};assert(frameTravelOrbit(view,mission,cam,{camera:'third-person'},fx,4000));assert(view.travelArt?.group.visible&&view.travelArt.jets.length===2);mission.spaceTravel.legRealSeconds=15;mission.spaceTravel.altitudeM=180000;mission.spaceTravel.phase='orbit';frameTravelOrbit(view,mission,cam,{camera:'third-person'},fx,5000);assert.equal(view.travelArt.group.visible,false);releaseTravelOrbit(view,cam);
 f.travelBlend=0;f.pitch=-.13;updateFlightEffects(fx,f,6000,terrain,wx,cam);assert(fx.aft.every(x=>!x.anchor.visible));assert(fx.jets.every(x=>Math.abs(x.anchor.rotation.x)<.3));disposeFlightEffects(fx);
});
