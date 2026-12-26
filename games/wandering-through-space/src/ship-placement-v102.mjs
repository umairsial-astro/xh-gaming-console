import * as T from '../vendor/three/three.module.min.js';
// Game art only. Keep source hull, aperture and stair contact coordinates intact.
// The hull is horizontal at ground-center height, exactly matching stair physics.
// Each existing visual support is independently adjusted to the actual local floor.
const Y=new T.Vector3(0,1,0),q=new T.Quaternion(),a=new T.Vector3(),b=new T.Vector3();
function findGear(root){
 let gear=root.userData.levelGear;
 if(gear?.parent)return gear;
 root.traverse(o=>{if(!gear&&o.name==='Surface-anchored retractable fictional landing pads')gear=o;});
 if(gear)root.userData.levelGear=gear;
 return gear;
}
// Existing crewAccess builder creates exactly 4 parts per support in root local metres:
// foot, main rod, short rod, source-mounted collar. Keep the original art.
function gearState(gear){
 if(gear.userData.terrainPads)return gear.userData.terrainPads;
 if(gear.children.length!==16)return null;
 const pads=[];
 for(let i=0;i<16;i+=4){
  const [foot,main,aux,collar]=gear.children.slice(i,i+4);
  if(!foot?.isMesh||!main?.isMesh||!aux?.isMesh||!collar?.isMesh||main.geometry.type!=='CylinderGeometry')return null;
  const range=mesh=>{
   const len=mesh.geometry.parameters.height,axis=new T.Vector3(0,1,0).applyQuaternion(mesh.quaternion).multiplyScalar(len*.5);
   let first=mesh.position.clone().sub(axis),end=mesh.position.clone().add(axis);
   if(first.y>end.y)[first,end]=[end,first];
   return {mesh,from:first,to:end,len};
  };
  pads.push({foot,origin:foot.position.clone(),collar,main:range(main),aux:range(aux)});
 }
 gear.userData.terrainPads=pads;return pads;
}
function adjustRod(r,dy){
 a.copy(r.from);a.y+=dy;b.copy(r.to);
 r.mesh.position.copy(a).add(b).multiplyScalar(.5);b.sub(a);
 const len=b.length();r.mesh.quaternion.setFromUnitVectors(Y,b.normalize());r.mesh.scale.y=Math.max(.015,len/r.len);
}
export function conformSurveyorFeet(root,terrainHeight){
 const gear=findGear(root);if(!gear)return [];
 // reset group only while landed: existing setGear(1) is identity. Not invoked during flight.
 gear.visible=true;gear.position.y=0;gear.scale.y=1;
 const pads=gearState(gear);if(!pads)return [];
 root.updateMatrixWorld(true);
 const results=[];
 for(const p of pads){
  a.copy(p.origin).setY(0).applyMatrix4(gear.matrixWorld);
  const wx=a.x,wz=a.z,ground=terrainHeight(wx,wz),localH=ground-root.position.y;
  const dy=localH-.02; // original pad base is exactly y=.02
  p.foot.position.copy(p.origin);p.foot.position.y+=dy;
  adjustRod(p.main,dy);adjustRod(p.aux,dy);
  results.push({x:wx,z:wz,ground,padBase:root.position.y+p.foot.position.y-.10});
 }
 root.userData.levelFootContacts=results;return results;
}
export function placeSurveyorLevel(root,terrainHeight,x,z,yaw=.14){
 // No -0.03 offset or slope tilt: stairs/threshold share ground-center Y.
 root.quaternion.copy(q.setFromAxisAngle(Y,yaw));root.position.set(x,terrainHeight(x,z),z);
 conformSurveyorFeet(root,terrainHeight);return root;
}
// Restore all source support geometry to its original rest shape at airborne pose;
// call before the existing setGear(v) scales/retracts the group.
export function restoreSurveyorFeet(root){
 const gear=findGear(root),pads=gear&&gearState(gear);if(!pads)return;
 for(const p of pads){p.foot.position.copy(p.origin);adjustRod(p.main,0);adjustRod(p.aux,0);}
}
