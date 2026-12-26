import * as T from '../vendor/three/three.module.min.js';
import {loadJazooneShip} from '../src/jazoone-surveyor-v103.mjs';
import {placeSurveyorLevel,restoreSurveyorFeet} from '../src/ship-placement-v102.mjs';
import {makeFlightEffects,updateFlightEffects,disposeFlightEffects} from '../src/ship-flight-effects-v103.mjs';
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
 updateFlightEffects(fx,{piloting:true,plume:.9,altitudeM:5,heading:.4,x:0,z:0},2000,()=>0,{windVectorMps:[1,0,2]},camera);
 if(!fx.anchored||!fx.group.visible||!fx.dust.visible||fx.jets.length!==4)throw Error('anchor');
 const anchors=fx.jets.map(q=>q.anchor.position.toArray());if(anchors.some(a=>!a.every(Number.isFinite)))throw Error('NaN');
 console.log(software?'CPU':'GPU','feet+stairs level, measured anchors',JSON.stringify(anchors),'visible motes',fx.motes.filter(m=>m.mesh.visible).length,'transparent maps',fx.smokeMaps.map(m=>m.image.data.reduce((n,x,i)=>n+(i%4===3&&x>0&&x<255),0)));
 updateFlightEffects(fx,{piloting:false,plume:0,altitudeM:0},2100,()=>0,{},camera);
 if(fx.group.visible||fx.dust.visible)throw Error('not off');
 disposeFlightEffects(fx);
}
