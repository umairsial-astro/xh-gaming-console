import {bridgePilotMount} from './astra-bridge-forward-v222.mjs';
import {astraBridgeAnimatedGripFrames} from './astra-bridge-controls-v153.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {poseAstraClip} from './antropik-motion-v113.mjs';
import {applyAstronautFPP,astronautEyeLocal} from './astronaut-fpp-v117.mjs';
// Exact authored native Astra bridge source chair. The seat faces local +Z,
// while carrier visual forward travel remains +X. This is a game-only body pose.
export const BRIDGE_SEAT=Object.freeze({root:[12.70,.235,-1.52],lean:.26});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const joint=(rig,i)=>new T.Vector3().setFromMatrixPosition(rig.correction.clone().multiply(rig.global[i]));
function transformTree(rig,i,pivot,q){const m=new T.Matrix4().makeTranslation(pivot.x,pivot.y,pivot.z).multiply(new T.Matrix4().makeRotationFromQuaternion(q)).multiply(new T.Matrix4().makeTranslation(-pivot.x,-pivot.y,-pivot.z));const src=rig.correctionInverse.clone().multiply(m).multiply(rig.correction);for(const n of rig.astraMotion.descendants[i])rig.global[n].premultiply(src);}
function solveArm(rig,shoulder,elbow,wrist,target){const a=joint(rig,shoulder),b=joint(rig,elbow),c=joint(rig,wrist),delta=target.clone().sub(a);const L1=a.distanceTo(b),L2=b.distanceTo(c),D=clamp(delta.length(),Math.abs(L1-L2)+.001,L1+L2-.001);delta.normalize();const want=a.clone().addScaledVector(delta,D);let bend=b.clone().sub(a);bend.addScaledVector(delta,-bend.dot(delta));if(bend.lengthSq()<1e-8)bend.set(0,-1,0);bend.normalize();const d=(L1*L1-L2*L2+D*D)/(2*D),nextElbow=a.clone().addScaledVector(delta,d).addScaledVector(bend,Math.sqrt(Math.max(0,L1*L1-d*d)));let q=new T.Quaternion().setFromUnitVectors(b.clone().sub(a).normalize(),nextElbow.clone().sub(a).normalize());transformTree(rig,shoulder,a,q);const B=joint(rig,elbow),C=joint(rig,wrist);q.setFromUnitVectors(C.clone().sub(B).normalize(),want.clone().sub(B).normalize());transformTree(rig,elbow,B,q);}
// Wrap the actual source finger branches around the authored rubber handle.
// Fingers retain source segment lengths and independent thumb opposition.
function aimChild(rig,parent,child,target){const a=joint(rig,parent),b=joint(rig,child),v=b.clone().sub(a),w=target.clone().sub(a);if(v.lengthSq()<1e-8||w.lengthSq()<1e-8)return;transformTree(rig,parent,a,new T.Quaternion().setFromUnitVectors(v.normalize(),w.normalize()));}
function closeSourceFingers(rig,left,g){
 const chains=left?[[29,30,31],[36,37,38],[40,41,42],[44,45,46]]:[[53,54,55],[60,61,62],[64,65,66],[68,69,70]];
 const radius=.047;
 for(const chain of chains){const a=joint(rig,chain[0]),h=a.clone().sub(g.center).dot(g.up),c=g.center.clone().addScaledVector(g.up,h),rad=a.clone().sub(c);let angle=Math.atan2(rad.dot(g.forward),rad.dot(g.outward));
  // Fingers run toward the forward face then toward the center-facing side.
  // Angle increment selected from the actual finger-chain lengths.
  if(angle<-.7||angle>1.2)angle=0;
  for(let k=0;k<chain.length-1;k++){const u=joint(rig,chain[k]),v=joint(rig,chain[k+1]),len=u.distanceTo(v);angle+=2*Math.asin(Math.min(.90,len/(2*radius)));const target=c.clone().addScaledVector(g.outward,Math.cos(angle)*radius).addScaledVector(g.forward,Math.sin(angle)*radius);aimChild(rig,chain[k],chain[k+1],target);}
 }
 // Thumb sits opposite the index finger on the rear/inside quadrant.
 const th=left?[32,33,34]:[56,57,58],a=joint(rig,th[0]),h=a.clone().sub(g.center).dot(g.up)+.012,c=g.center.clone().addScaledVector(g.up,h);
 aimChild(rig,th[0],th[1],c.clone().addScaledVector(g.outward,.017).addScaledVector(g.forward,-.046));aimChild(rig,th[1],th[2],c.clone().addScaledVector(g.outward,-.025).addScaledVector(g.forward,-.033).addScaledVector(g.up,-.006));
 return chains.map(chain=>chain.map(i=>{const p=joint(rig,i).sub(g.center);return p.addScaledVector(g.up,-p.dot(g.up)).length();}));
}
function reskin(rig){for(let i=0;i<71;i++)rig.skin[i].copy(rig.correction).multiply(rig.global[i]).multiply(rig.inverseBind[i]);const matrices=rig.skin.map(m=>m.elements);let minY=Infinity,maxY=-Infinity;for(const p of rig.parts){const out=p.mesh.geometry.attributes.position.array,norm=p.mesh.geometry.attributes.normal.array;for(let i=0,v=0;v<p.count;v++,i+=3){const x=p.rest[i],y=p.rest[i+1],z=p.rest[i+2],nx=p.normals[i],ny=p.normals[i+1],nz=p.normals[i+2];let px=0,py=0,pz=0,ox=0,oy=0,oz=0;for(let j=0;j<4;j++){const w=p.weights[v*4+j],m=matrices[p.joints[v*4+j]];if(w<=0)continue;px+=w*(m[0]*x+m[4]*y+m[8]*z+m[12]);py+=w*(m[1]*x+m[5]*y+m[9]*z+m[13]);pz+=w*(m[2]*x+m[6]*y+m[10]*z+m[14]);ox+=w*(m[0]*nx+m[4]*ny+m[8]*nz);oy+=w*(m[1]*nx+m[5]*ny+m[9]*nz);oz+=w*(m[2]*nx+m[6]*ny+m[10]*nz);}out[i]=px;out[i+1]=py;out[i+2]=pz;minY=Math.min(minY,py);maxY=Math.max(maxY,py);const l=Math.hypot(ox,oy,oz)||1;norm[i]=ox/l;norm[i+1]=oy/l;norm[i+2]=oz/l;}p.mesh.geometry.attributes.position.needsUpdate=true;p.mesh.geometry.attributes.normal.needsUpdate=true;}rig.bounds={minY,maxY};}
function sourceGripCenters(group){
 const caps=[];group.traverse(o=>{if(o.isMesh&&o.material?.name==='seat_Material_018')caps.push(o);});
 if(!caps.length)return null;
 const p=[[],[]],rootInv=group.matrixWorld.clone().invert();for(const mesh of caps){const a=mesh.geometry.attributes.position,mat=rootInv.clone().multiply(mesh.matrixWorld),v=new T.Vector3();for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(mat);p[v.x<12.7?0:1].push(v.clone());}}
 return p.map(pp=>{const b=new T.Box3().setFromPoints(pp);if(!pp.length)return null;const center=b.getCenter(new T.Vector3());return {center,radius:(b.max.x-b.min.x)/2,top:b.max.y};});
}
export function bridgeSourceGrips(control){control=bridgePilotMount(control)||control;control.updateWorldMatrix(true,true);return sourceGripCenters(control);}
// Existing source heel ledges (no new pedal mesh): match weighted boot sole to
// actual source cockpit extra surface measured at 0.19–0.20 m above deck.
const heelTargets=[[12.8935,.201,-1.514],[12.5188,.196,-1.542]];
function settleBoot(rig,actor,j){
 const ids=rig.astraMotion.soleCandidates[j],verts=ids.map(([k,i])=>new T.Vector3().fromBufferAttribute(rig.parts[k].mesh.geometry.attributes.position,i)),min=Math.min(...verts.map(v=>v.y)),points=verts.filter(v=>v.y<min+.018);
 const sole=points.reduce((v,p)=>v.addScaledVector(p,1/points.length),new T.Vector3()),target=new T.Vector3(...heelTargets[j]).sub(actor.position),[hip,knee,ankle,controller]=j===0?[5,7,8,16]:[10,12,13,15],old=joint(rig,ankle),offset=sole.clone().sub(old),len=joint(rig,hip).distanceTo(joint(rig,knee))+joint(rig,knee).distanceTo(old),rot=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(rig.correction.clone().multiply(rig.global[ankle])));
 solveArm(rig,hip,knee,ankle,target.clone().sub(offset));const next=joint(rig,ankle),q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(rig.correction.clone().multiply(rig.global[ankle])));transformTree(rig,ankle,next,rot.multiply(q.invert()));
 const move=next.clone().sub(old),src=rig.correctionInverse.clone().multiply(new T.Matrix4().makeTranslation(move.x,move.y,move.z)).multiply(rig.correction);for(const n of rig.astraMotion.descendants[controller])rig.global[n].premultiply(src);
 return {side:j,errorM:next.clone().add(offset).distanceTo(target),lengthErrorM:Math.abs(joint(rig,hip).distanceTo(joint(rig,knee))+joint(rig,knee).distanceTo(next)-len)};
}
export function poseAstraBridgeActor(actor,root,control,time,lookYaw=0,lookPitch=0){
 const rig=actor?.userData.userRig;if(!rig?.astraMotion||!control)return false;
 root.add(actor);actor.position.set(...BRIDGE_SEAT.root);actor.rotation.set(0,0,0,'YXZ');actor.updateWorldMatrix(true,true);
 poseAstraClip(actor,'seated',time%rig.astraMotion.d.clips.seated.duration,{headYaw:clamp(-lookYaw,-.75,.75),headPitch:clamp(lookPitch,-.38,.32),exactHead:true});
 // Reuse source pelvis and independently authored upper torso bones. A modest
 // seated lean closes the surveyed low-profile joystick reach without scaling.
 const pivot=joint(rig,0),lean=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),BRIDGE_SEAT.lean);
 transformTree(rig,1,pivot,lean);transformTree(rig,17,pivot,lean);
 const animated=astraBridgeAnimatedGripFrames(control),targets=animated||control.userData.bridgeSourceGripCenters||(control.userData.bridgeSourceGripCenters=bridgeSourceGrips(control));
 if(!targets||targets.some(v=>!v))return false;
 const metrics=[];for(const side of [-1,1]){
  const positive=side>0,shoulder=positive?24:48,elbow=positive?25:49,wrist=positive?27:51,knuckle=positive?29:53,src=targets[positive?1:0],center=src.center.clone().sub(actor.position);
  const qGrip=src.q||new T.Quaternion(),outward=src.outward||new T.Vector3(side,0,0),up=src.up||new T.Vector3(0,1,0),forward=src.forward||new T.Vector3(0,0,1),g={center,up,outward,forward}; 
  const offset=joint(rig,knuckle).sub(joint(rig,wrist)).multiplyScalar(.72).applyQuaternion(qGrip),targetPalm=center.clone().addScaledVector(outward,.035).addScaledVector(up,.039).addScaledVector(forward,-.012),targetWrist=targetPalm.clone().sub(offset);
  const oldQ=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(rig.correction.clone().multiply(rig.global[wrist]))),aLen=joint(rig,shoulder).distanceTo(joint(rig,elbow))+joint(rig,elbow).distanceTo(joint(rig,wrist));
  solveArm(rig,shoulder,elbow,wrist,targetWrist);const nextQ=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(rig.correction.clone().multiply(rig.global[wrist])));transformTree(rig,wrist,joint(rig,wrist),qGrip.clone().multiply(oldQ).multiply(nextQ.invert()));
  const radii=closeSourceFingers(rig,positive,g);const palm=joint(rig,wrist).add(offset),errorM=palm.distanceTo(targetPalm),length=joint(rig,shoulder).distanceTo(joint(rig,elbow))+joint(rig,elbow).distanceTo(joint(rig,wrist));
  metrics.push({side,errorM,palm:palm.toArray(),center:center.toArray(),lengthErrorM:Math.abs(aLen-length),fingerRadii:radii});
 }
 const feet=[settleBoot(rig,actor,0),settleBoot(rig,actor,1)];reskin(rig);actor.userData.bridgePilotFootContacts=feet;actor.userData.bridgePilotContacts=metrics;actor.userData.motionClip='seated';actor.visible=true;return true;
}
export function bridgePilotEye(actor,root){const eye=astronautEyeLocal(actor);return eye?actor.localToWorld(eye):root.localToWorld(new T.Vector3(12.7,1.45,-1.86));}
export function clearAstraBridgeActor(actor,camera,parent){if(!actor)return;applyAstronautFPP({root:actor,camera,enabled:false});if(parent)parent.add(actor);actor.rotation.set(0,0,0,'YXZ');actor.visible=false;delete actor.userData.bridgePilotContacts;delete actor.userData.bridgePilotFootContacts;const st=actor.userData.userRig?.astraMotion;if(st){Object.assign(st,{stance:'stand',transition:null,pendingAction:null,seat:0,airborne:false,landing:false,headYaw:0,headPitch:0,raise:0,side:0,reach:0,lastYaw:null,lastY:null});poseAstraClip(actor,'idle',0);actor.userData.motionClip='idle';}}
