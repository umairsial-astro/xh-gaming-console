import * as T from '../vendor/three/three.module.min.js';
import {shortenCarrierCamera} from './carrier-art-v124-dock.mjs';
import {carrierShipPose} from './carrier-state-v124-dock.mjs';
// Actual source geometry occlusion test. No shell, bay wall or structural model is hidden.
export function chooseDockCamera(view,visit){if(!view?.deck||!visit)return null;const pose=carrierShipPose(visit),anchor=new T.Vector3(pose.x,pose.y+2.3,pose.z),x=pose.x,roots=[view.deck],skip=[view.survey,view.hover].filter(Boolean),candidates=[
 [Math.min(-38,x-14),pose.y+4.1,pose.z+3.4],[Math.min(-38,x-14),pose.y+4.1,pose.z-3.4],[x-17,pose.y+3.6,pose.z+1.9],[x-17,pose.y+3.6,pose.z-1.9],[x-12,pose.y+5.2,pose.z],[x+6,pose.y+3.6,pose.z+4.8],[x+6,pose.y+3.6,pose.z-4.8],[x-8,pose.y+4,pose.z],
 ];let best=null;for(const p of candidates){const desired=new T.Vector3(...p),actual=shortenCarrierCamera(roots,anchor,desired,.4,skip),length=actual.distanceTo(anchor),wanted=desired.distanceTo(anchor),clear=actual.distanceTo(desired)<.05;if(length<3.5)continue;const score=(clear?100:0)+Math.min(length,24)-(p[0]>x?5:0);if(!best||score>best.score)best={position:actual,anchor,clear,score,length,wanted};}return best;}
// Preserve an actual previous external camera only when it belongs to the
// current native manual scene. Existing first-person→cinematic cut remains.
export function captureExternalDockCamera(world){
 const cam=world?.camera,space=world?.spaceView?.scene,m=world?.m;
 if(world?.settings?.camera!=='third-person'||!cam||cam.parent!==space||!m?.manualSpace?.positionM)return null;
 const inverse=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-(m.astraFlight?.yaw||0));
 cam.updateWorldMatrix(true,false);const offset=cam.getWorldPosition(new T.Vector3()).multiplyScalar(1000).applyQuaternion(inverse),rotation=inverse.clone().multiply(cam.getWorldQuaternion(new T.Quaternion()));
 if(!offset.toArray().every(Number.isFinite)||offset.length()<=7.96||offset.length()>180||!Number.isFinite(cam.fov))return null;
 return {offset:offset.toArray(),quaternion:rotation.toArray(),fov:cam.fov};
}
// View continuity only: no saved game schema or serialized camera changes.
// Pause disposes the renderer but keeps the same in-memory mission. Match
// the validated prelude's exact pose and elapsed time; a cold load cannot
// inherit a stale view. All existing physical source ray guards run again.
const pausedDockViews=new WeakMap(),stamp=p=>JSON.stringify([p.start,p.rotation,p.duration,p.elapsed]);
export function rememberDockEntryCamera(world,entry){
 const m=world.m,v=world._carrierView,p=m.carrierVisit?.dockPrelude;
 pausedDockViews.delete(m);if(v)v.dockEntryCamera=p&&entry?entry:null;
}
function entryCameraPose(view,visit,result){
 const entry=view.dockEntryCamera,prelude=visit.dockPrelude;if(!entry||!prelude)return null;
 const p=carrierShipPose(visit),t=Math.max(0,Math.min(1,prelude.elapsed/prelude.duration)),u=t*t*(3-2*t),prior=new T.Vector3(...entry.offset).add(new T.Vector3(p.x,p.y,p.z));
 const desired=prior.lerp(result.position,u);
 // Actual source camera ray must remain unobstructed; never force a
 // previous external view through a structural hull. Anchor follows source.
 const clear=shortenCarrierCamera([view.deck],result.anchor,desired,.4,[view.survey,view.hover].filter(Boolean));
 if(clear.distanceTo(desired)>.05||desired.distanceTo(new T.Vector3(p.x,p.y,p.z))<=7.96){view.dockEntryCamera=null;return null;}
 const target=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(result.position,result.anchor,new T.Vector3(0,1,0))),rotation=new T.Quaternion(...entry.quaternion).slerp(target,u);
 return {position:desired,rotation,fov:entry.fov+(60-entry.fov)*u};
}
export function applyDockCamera(world){const m=world.m,s=m.carrierVisit,v=world._carrierView,p=s?.mode==='approach'?s.dockPrelude:null;
 if(!p)pausedDockViews.delete(m);
 if(!v||!s||!['approach','departing','securing'].includes(s.mode))return false;
 const result=chooseDockCamera(v,s);if(!result)return false;v.scene.add(world.camera);
 if(p&&!v.dockEntryCamera&&world._resumeInMemory===true){const saved=pausedDockViews.get(m);if(saved?.stamp===stamp(p))v.dockEntryCamera=saved.entry;}
 const entry=entryCameraPose(v,s,result);world.camera.up.set(0,1,0);
 if(entry){pausedDockViews.set(m,{stamp:stamp(p),entry:v.dockEntryCamera});world.camera.position.copy(entry.position);world.camera.quaternion.copy(entry.rotation);world.camera.fov=entry.fov;world.camera.updateProjectionMatrix();}
 else{pausedDockViews.delete(m);v.dockEntryCamera=null;world.camera.position.copy(result.position);world.camera.lookAt(result.anchor);}
 world.camera.updateMatrixWorld(true);world.stage.host.dataset.dockCameraClear=String(result.clear);world.stage.host.dataset.dockCameraDistance=world.camera.position.distanceTo(result.anchor).toFixed(2);return true;}
