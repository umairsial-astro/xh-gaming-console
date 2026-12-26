import * as T from '../vendor/three/three.module.min.js';
import {poseAstraClip} from './antropik-motion-v113.mjs';
import {ASTRA_COCKPIT,loadAstraCockpit,installCockpitAsset,sampleCockpitClip,cockpitAnchor,refreshAstraDisplays,setNativeGripStow} from './astra-cockpit-art-v127.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const joint=(rig,i)=>new T.Vector3().setFromMatrixPosition(rig.correction.clone().multiply(rig.global[i]));
function transformTree(rig,i,pivot,q){const m=new T.Matrix4().makeTranslation(pivot.x,pivot.y,pivot.z).multiply(new T.Matrix4().makeRotationFromQuaternion(q)).multiply(new T.Matrix4().makeTranslation(-pivot.x,-pivot.y,-pivot.z));const src=rig.correctionInverse.clone().multiply(m).multiply(rig.correction);for(const n of rig.astraMotion.descendants[i])rig.global[n].premultiply(src);}
function solveArm(rig,shoulder,elbow,wrist,target){const a=joint(rig,shoulder),b=joint(rig,elbow),c=joint(rig,wrist),delta=target.clone().sub(a);const L1=a.distanceTo(b),L2=b.distanceTo(c),D=clamp(delta.length(),Math.abs(L1-L2)+.001,L1+L2-.001);delta.normalize();const want=a.clone().addScaledVector(delta,D);let bend=b.clone().sub(a);bend.addScaledVector(delta,-bend.dot(delta));if(bend.lengthSq()<1e-8)bend.set(0,-1,0);bend.normalize();const d=(L1*L1-L2*L2+D*D)/(2*D),nextElbow=a.clone().addScaledVector(delta,d).addScaledVector(bend,Math.sqrt(Math.max(0,L1*L1-d*d)));let q=new T.Quaternion().setFromUnitVectors(b.clone().sub(a).normalize(),nextElbow.clone().sub(a).normalize());transformTree(rig,shoulder,a,q);const B=joint(rig,elbow),C=joint(rig,wrist);q.setFromUnitVectors(C.clone().sub(B).normalize(),want.clone().sub(B).normalize());transformTree(rig,elbow,B,q);}
function reskin(rig){for(let i=0;i<71;i++)rig.skin[i].copy(rig.correction).multiply(rig.global[i]).multiply(rig.inverseBind[i]);const matrices=rig.skin.map(m=>m.elements);let minY=Infinity,maxY=-Infinity;for(const p of rig.parts){const out=p.mesh.geometry.attributes.position.array,norm=p.mesh.geometry.attributes.normal.array;for(let i=0,v=0;v<p.count;v++,i+=3){const x=p.rest[i],y=p.rest[i+1],z=p.rest[i+2],nx=p.normals[i],ny=p.normals[i+1],nz=p.normals[i+2];let px=0,py=0,pz=0,ox=0,oy=0,oz=0;for(let j=0;j<4;j++){const w=p.weights[v*4+j],m=matrices[p.joints[v*4+j]];if(w<=0)continue;px+=w*(m[0]*x+m[4]*y+m[8]*z+m[12]);py+=w*(m[1]*x+m[5]*y+m[9]*z+m[13]);pz+=w*(m[2]*x+m[6]*y+m[10]*z+m[14]);ox+=w*(m[0]*nx+m[4]*ny+m[8]*nz);oy+=w*(m[1]*nx+m[5]*ny+m[9]*nz);oz+=w*(m[2]*nx+m[6]*ny+m[10]*nz);}out[i]=px;out[i+1]=py;out[i+2]=pz;minY=Math.min(minY,py);maxY=Math.max(maxY,py);const l=Math.hypot(ox,oy,oz)||1;norm[i]=ox/l;norm[i+1]=oy/l;norm[i+2]=oz/l;}p.mesh.geometry.attributes.position.needsUpdate=true;p.mesh.geometry.attributes.normal.needsUpdate=true;}rig.bounds={minY,maxY};}

export function ensureNativeCockpit(cabin,{software=false,quality='medium',fetchImpl=globalThis.fetch,onReady}={}){
 if(!cabin||cabin.userData.interior?.kind!=='ship')return null;
 if(cabin.userData.nativeAstraCockpit)return Promise.resolve(cabin.userData.nativeAstraCockpit);
 if(cabin.userData.nativeCockpitPending)return cabin.userData.nativeCockpitPending;
 if(cabin.userData.nativeCockpitError)return null;
 const pending=loadAstraCockpit({software,quality,fetchImpl}).then(rec=>{if(cabin.userData.interior?.disposed){rec.root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});return null;}installCockpitAsset(cabin,rec);onReady?.(rec);return rec;}).catch(e=>{cabin.userData.nativeCockpitError=String(e?.message||e);return null;}).finally(()=>{cabin.userData.nativeCockpitPending=null;});cabin.userData.nativeCockpitPending=pending;return pending;
}
export function updateNativeCockpit(rec,input={},options={}){
 if(!rec)return false;
 const f=options.active?clamp(Number(input.forward)||0,-1,1):0,turn=options.active?clamp(Number(input.right)||0,-1,1):0,throttle=options.active?((input.jump?1:0)-(input.sprint&&!options.travel?1:0)):0,k=1-Math.exp(-Math.min(.1,Math.max(.001,options.dt||.033))*13);
 const target={CTRL_Grip_Left_pitch:.5+(options.travel?f:throttle)*.5,CTRL_Grip_Right_pitch:.5+(options.travel?throttle:f)*.5,CTRL_Grip_Left_roll:.5+turn*.5,CTRL_Grip_Right_roll:.5+turn*.5,CTRL_Throttle_travel:options.active?Math.max(Math.abs(f),Math.abs(throttle),input.sprint?1:0):0,CTRL_Pedal_Left_press:Math.max(0,-turn),CTRL_Pedal_Right_press:Math.max(0,turn),SEAT_Pilot_arm_left_fold:options.occupied?0:1,SEAT_Pilot_arm_right_fold:options.occupied?0:1,SEAT_Pilot_slide:.5};
 for(const [n,p]of Object.entries(target)){const prior=rec.poses[n]??p,now=prior+(clamp(p,0,1)-prior)*k;rec.poses[n]=now;sampleCockpitClip(rec,n,now);}
 // Source trigger press authored clip; bind to currently held game input only.
 for(const [name,held]of [['CTRL_Grip_Left_trigger_press',!!input.jump],['CTRL_Grip_Right_trigger_press',!!input.sprint]]){const p=options.active&&held?.56:0;sampleCockpitClip(rec,name,p);}
 rec.stow=(rec.stow??1)+(Number(!options.occupied)-(rec.stow??1))*k;setNativeGripStow(rec,rec.stow);rec.root.updateWorldMatrix(true,true);return true;
}
export function poseNativePilot(actor,cabin,rec,input={},options={}){
 const rig=actor?.userData.userRig;if(!rig?.astraMotion||!rec)return false;
 updateNativeCockpit(rec,input,{...options,occupied:(options.blend??1)>.80});
 cabin.add(actor);const anchor=cabin.worldToLocal(cockpitAnchor(rec,'ANCHOR_PilotActor')),sit=cabin.worldToLocal(cockpitAnchor(rec,'SEAT_Pilot_SIT'));anchor.add(sit.sub(rec.referenceSeatSIT||new T.Vector3(.65,.412,-3.11)));const blend=clamp(options.blend??1,0,1);if(blend<.995)anchor.z=-3.72+(anchor.z+3.72)*blend;actor.position.copy(anchor);actor.rotation.set(0,Math.PI,0);actor.updateWorldMatrix(true,true);
 rec.clock=((rec.clock||0)+(options.dt||.033))%2;const clip=blend>.995?'seated':'seat_entry';poseAstraClip(actor,clip,clip==='seated'?rec.clock:rig.astraMotion.d.clips[clip].duration*blend,{headYaw:clamp(options.headYaw||0,-.66,.66),headPitch:clamp(options.headPitch||0,-.30,.30)});
 if(blend<.95){actor.userData.motionClip=clip;return true;}const metrics=[];
 for(const side of [-1,1]){const right=side<0,shoulder=right?24:48,elbow=right?25:49,wrist=right?27:51,knuckle=right?29:53;const offset=joint(rig,knuckle).sub(joint(rig,wrist)).multiplyScalar(.72);offset.x+=right?-.025:.025;
  const targetPalm=actor.worldToLocal(cockpitAnchor(rec,side<0?'CTRL_Grip_Left_HAND':'CTRL_Grip_Right_HAND')),targetWrist=targetPalm.clone().sub(offset),oldQ=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(rig.correction.clone().multiply(rig.global[wrist])));solveArm(rig,shoulder,elbow,wrist,targetWrist);const newQ=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(rig.correction.clone().multiply(rig.global[wrist])));transformTree(rig,wrist,joint(rig,wrist),oldQ.multiply(newQ.invert()));metrics.push({side,errorM:joint(rig,wrist).add(offset).distanceTo(targetPalm)});
 }reskin(rig);actor.userData.pilotContacts=metrics;actor.userData.motionClip='seated';return true;
}
