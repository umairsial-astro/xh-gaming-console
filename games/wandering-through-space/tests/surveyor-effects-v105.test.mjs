import * as T from '../vendor/three/three.module.min.js';
import {loadJazooneShip} from '../src/jazoone-surveyor-v103.mjs';
import {placeSurveyorLevel,restoreSurveyorFeet} from '../src/ship-placement-v102.mjs';
import {makeFlightEffects,updateFlightEffects,disposeFlightEffects} from '../src/ship-flight-effects-v105.mjs';
import {terrainHeight} from '../src/surface-physics-v100.mjs';
for(const software of [false,true]) {
 const ship=await loadJazooneShip(software);const scene=new T.Scene();scene.add(ship);
 const prof=[[-2,-12,.14],[72,50,1.1],[-120,63,2.3]];
 for(const [x,z,yaw] of prof){
  placeSurveyorLevel(ship,terrainHeight,x,z,yaw);
  if(ship.userData.levelFootContacts.length!==4||ship.userData.levelFootContacts.some(p=>Math.abs(p.ground-p.padBase)>1e-7))throw Error('contacts');
  if(Math.abs(ship.position.y-terrainHeight(x,z))>1e-8||Math.abs(new T.Vector3(0,1,0).applyQuaternion(ship.quaternion).y-1)>1e-8)throw Error('level');
 }
 restoreSurveyorFeet(ship);ship.userData.setGear(0);ship.userData.setAccess(0,0);
 const fx=makeFlightEffects(ship,scene,software),camera=new T.PerspectiveCamera();camera.position.set(10,7,10);camera.lookAt(0,0,0);scene.add(camera);ship.position.set(0,5,0);ship.rotation.set(0,.4,0);
 updateFlightEffects(fx,{piloting:true,plume:.9,pitch:.13,bank:.15,altitudeM:5,heading:.4,x:0,z:0},2000,()=>0,{windVectorMps:[1,0,2]},camera);
 if(!fx.anchored||!fx.group.visible||!fx.dust.visible||fx.jets.length!==4||!fx.aftAnchored||!fx.nozzleGroup.visible||fx.aft.length!==2)throw Error('anchor');
 if(fx.aft.some(j=>!j.anchor.visible||j.cards.some(c=>c.material.opacity<=0)))throw Error('rear exhaust not visible');
 if(fx.jets.some(j=>Math.abs(j.anchor.rotation.x)<.1||j.anchor.rotation.x!==j.pivot.rotation.x))throw Error('collar/visual mismatch');
 const aft=fx.aft.map(j=>j.anchor.position.toArray());if(aft.some(a=>a[2]>-4.3||a[2]<-4.7))throw Error('rear disc attachment invalid');
 if(Math.abs(aft[0][1]-aft[1][1])>.001)throw Error('aft rings are not level');
 updateFlightEffects(fx,{piloting:true,plume:.9,pitch:-.13,bank:-.15,altitudeM:5,heading:.4},2050,()=>0,{},camera);
 if(fx.aft.some(j=>j.anchor.visible)||fx.jets.some(j=>j.anchor.rotation.x>=0))throw Error('reverse/tilt visual behavior');

 const anchors=fx.jets.map(q=>q.anchor.position.toArray());if(anchors.some(a=>!a.every(Number.isFinite)))throw Error('NaN');
 console.log(software?'CPU':'GPU','feet+stairs level, measured anchors',JSON.stringify(anchors),'visible motes',fx.motes.filter(m=>m.mesh.visible).length,'transparent maps',fx.smokeMaps.map(m=>m.image.data.reduce((n,x,i)=>n+(i%4===3&&x>0&&x<255),0)));
 updateFlightEffects(fx,{piloting:false,plume:0,altitudeM:0},2100,()=>0,{},camera);
 if(fx.group.visible||fx.dust.visible)throw Error('not off');
 disposeFlightEffects(fx);
}
