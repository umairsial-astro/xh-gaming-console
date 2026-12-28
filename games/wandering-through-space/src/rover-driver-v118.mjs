import * as T from '../vendor/three/three.module.min.js';
import {poseAstraClip} from './antropik-motion-v113.mjs';
import {ROVER_DRIVER_ROOT} from './rover-cabin-demand-v239.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const joint=(rig,i)=>new T.Vector3().setFromMatrixPosition(rig.correction.clone().multiply(rig.global[i]));
function transformTree(rig,i,pivot,q){const m=new T.Matrix4().makeTranslation(pivot.x,pivot.y,pivot.z).multiply(new T.Matrix4().makeRotationFromQuaternion(q)).multiply(new T.Matrix4().makeTranslation(-pivot.x,-pivot.y,-pivot.z));const src=rig.correctionInverse.clone().multiply(m).multiply(rig.correction);for(const n of rig.astraMotion.descendants[i])rig.global[n].premultiply(src);}
function solveArm(rig,shoulder,elbow,wrist,target){const a=joint(rig,shoulder),b=joint(rig,elbow),c=joint(rig,wrist),delta=target.clone().sub(a);const L1=a.distanceTo(b),L2=b.distanceTo(c),D=clamp(delta.length(),Math.abs(L1-L2)+.001,L1+L2-.001);delta.normalize();const want=a.clone().addScaledVector(delta,D);let bend=b.clone().sub(a);bend.addScaledVector(delta,-bend.dot(delta));if(bend.lengthSq()<1e-8)bend.set(0,-1,0);bend.normalize();const d=(L1*L1-L2*L2+D*D)/(2*D),nextElbow=a.clone().addScaledVector(delta,d).addScaledVector(bend,Math.sqrt(Math.max(0,L1*L1-d*d)));let q=new T.Quaternion().setFromUnitVectors(b.clone().sub(a).normalize(),nextElbow.clone().sub(a).normalize());transformTree(rig,shoulder,a,q);const B=joint(rig,elbow),C=joint(rig,wrist);q.setFromUnitVectors(C.clone().sub(B).normalize(),want.clone().sub(B).normalize());transformTree(rig,elbow,B,q);}
function reskin(rig){for(let i=0;i<71;i++)rig.skin[i].copy(rig.correction).multiply(rig.global[i]).multiply(rig.inverseBind[i]);const matrices=rig.skin.map(m=>m.elements);let minY=Infinity,maxY=-Infinity;for(const p of rig.parts){const out=p.mesh.geometry.attributes.position.array,norm=p.mesh.geometry.attributes.normal.array;for(let i=0,v=0;v<p.count;v++,i+=3){const x=p.rest[i],y=p.rest[i+1],z=p.rest[i+2],nx=p.normals[i],ny=p.normals[i+1],nz=p.normals[i+2];let px=0,py=0,pz=0,ox=0,oy=0,oz=0;for(let j=0;j<4;j++){const w=p.weights[v*4+j],m=matrices[p.joints[v*4+j]];if(w<=0)continue;px+=w*(m[0]*x+m[4]*y+m[8]*z+m[12]);py+=w*(m[1]*x+m[5]*y+m[9]*z+m[13]);pz+=w*(m[2]*x+m[6]*y+m[10]*z+m[14]);ox+=w*(m[0]*nx+m[4]*ny+m[8]*nz);oy+=w*(m[1]*nx+m[5]*ny+m[9]*nz);oz+=w*(m[2]*nx+m[6]*ny+m[10]*nz);}out[i]=px;out[i+1]=py;out[i+2]=pz;minY=Math.min(minY,py);maxY=Math.max(maxY,py);const l=Math.hypot(ox,oy,oz)||1;norm[i]=ox/l;norm[i+1]=oy/l;norm[i+2]=oz/l;}p.mesh.geometry.attributes.position.needsUpdate=true;p.mesh.geometry.attributes.normal.needsUpdate=true;}rig.bounds={minY,maxY};}

// Retain unscaled source Antropik body and rig. Driver pose is sampled
// from actual Astra seated clip; IK moves wrists to actual wheel rim.
export function poseRoverDriver(actor,rover,assembly,time,headYaw=0,headPitch=0){
 const rig=actor?.userData?.userRig;if(!rig?.astraMotion)return false;
 actor.position.copy(new T.Vector3(...ROVER_DRIVER_ROOT).applyQuaternion(rover.quaternion).add(rover.position));actor.quaternion.copy(rover.quaternion);actor.updateWorldMatrix(true,true);
 poseAstraClip(actor,'seated',time%rig.astraMotion.d.clips.seated.duration,{headYaw,headPitch});
 const pivot=assembly.cabin.userData.steering,metrics=[];pivot.updateWorldMatrix(true,true);actor.updateWorldMatrix(true,true);
 for(const side of [-1,1]){
  const positive=side>0,shoulder=positive?24:48,elbow=positive?25:49,wrist=positive?27:51,knuckle=positive?29:53;
  const targetPalm=actor.worldToLocal(pivot.localToWorld(new T.Vector3(side*.132,.025,-.015))),offset=joint(rig,knuckle).sub(joint(rig,wrist)).multiplyScalar(.72),targetWrist=targetPalm.clone().sub(offset);
  const oldQ=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(rig.correction.clone().multiply(rig.global[wrist])));solveArm(rig,shoulder,elbow,wrist,targetWrist);const newQ=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(rig.correction.clone().multiply(rig.global[wrist])));transformTree(rig,wrist,joint(rig,wrist),oldQ.multiply(newQ.invert()));
  metrics.push({side,errorM:joint(rig,wrist).add(offset).distanceTo(targetPalm)});
 }
 reskin(rig);actor.userData.roverContacts=metrics;actor.userData.motionClip='seated';return true;
}
