import * as T from '../vendor/three/three.module.min.js';
// The actual Astra carrier is not the original Surveyor Mars-local view.
// Its top frame always attaches the measured celestial controller before
// drawing. Keep only the scene/lights required by that source controller;
// never generate an illustrative globe, fake stars or redundant carrier.
export function makeStationOrbitScene(){
 const scene=new T.Scene(),black=new T.Color(0x000000);
 scene.background=black;scene.userData.sky={zenith:black,horizon:black,ground:black,day:1,direction:new T.Vector3(-.6,.3,.5).normalize(),vacuum:true};
 const sunPosition=new T.Vector3(-200,95,170).normalize(),sun=new T.DirectionalLight(0xffeed4,2.5),ambient=new T.AmbientLight(0x88929a,.17);
 sun.position.copy(sunPosition).multiplyScalar(300);scene.userData.sunDirection=sunPosition;scene.userData.sky.direction.copy(sunPosition);scene.add(sun,ambient);
 return {scene,sun,sunPosition,ambient,stationOnly:true,disposed:false};
}
// Only the two light objects are owned here. Source celestial controllers,
// actor/camera and native station meshes are independently owned and released
// by their existing lifecycle; never traverse/dispose them as a local globe.
export function releaseStationOrbitScene(view,camera=null){
 if(!view?.stationOnly||view.disposed)return;view.disposed=true;
 view.sun.removeFromParent();view.ambient.removeFromParent();
 if(camera){camera.up.set(0,1,0);camera.near=.08;camera.far=190;camera.fov=69;camera.updateProjectionMatrix();}
}
