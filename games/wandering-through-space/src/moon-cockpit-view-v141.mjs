import * as T from '../vendor/three/three.module.min.js';
import {makeInterior} from './interior-art-v124.mjs';
import {ensureNativeCockpit,poseNativePilot} from './astra-cockpit-pilot-v127.mjs';
import {cockpitAnchor,screenPlaneUV} from './astra-cockpit-art-v127.mjs';
import {ACCESS} from './ship-access-v100.mjs';
import {applyAstronautFPP} from './astronaut-fpp-v117.mjs';
import {clearScene} from './render-stage-v051.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function makeMoonCockpit(view,{software=false,quality='medium',fetchImpl=globalThis.fetch}={}){
 const cabin=makeInterior('ship',software);cabin.name='Surveyor source flight deck / Moon local view';cabin.visible=false;view.scene.add(cabin);
 const rec={view,cabin,source:null,active:false,disposed:false,lookYaw:0,lookPitch:0,lastDisplay:-Infinity,displays:new Map()};
 rec.pending=ensureNativeCockpit(cabin,{software,quality,fetchImpl}).then(source=>{if(!rec.disposed)rec.source=source;return !!source;});
 cabin.traverse(o=>{if(o.isHemisphereLight)o.intensity*=.36;else if(o.isAmbientLight)o.intensity*=.28;});
 return rec;
}
export function moonCockpitLook(rec,dx,dy){rec.lookYaw=clamp(rec.lookYaw-dx*.0025,-.66,.66);rec.lookPitch=clamp(rec.lookPitch-dy*.0025,-.46,.30);}
function updateDisplays(rec,s,time){if(typeof document==='undefined'||time-rec.lastDisplay<200)return;rec.lastDisplay=time;const a=s.ship,p=s.player;
 const rows={Navigation:[a.altitudeM.toFixed(1)+' m',Math.round(Math.hypot(a.vx,a.vz)*3.6)+' km/h'],Environment:['VACUUM','EXTERNAL / MOON'],Attitude:[Math.round(a.heading*180/Math.PI)+'°','GAME HEADING'],Communications:['LOCAL SORTIE','NO LIVE RADIO'],Systems:[s.phase.toUpperCase(),'SURVEYOR / MOON'],Power:['—','NOT SIMULATED']};
 for(const [name,[main,sub]] of Object.entries(rows)){const panel=rec.source.root.getObjectByName('SCREEN_'+name+'_DISPLAY');if(!panel?.isMesh)continue;let d=rec.displays.get(name);if(!d){const c=document.createElement('canvas');c.width=512;c.height=288;const ctx=c.getContext('2d');if(!ctx)continue;const plane=screenPlaneUV(rec.source,panel);if(!plane)continue;const prior=panel.geometry;panel.geometry=plane.geo;prior.dispose();const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;panel.material=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,toneMapped:false});d={ctx,tex};rec.displays.set(name,d);}const g=d.ctx;g.fillStyle='#102023';g.fillRect(0,0,512,288);g.fillStyle='#9abdbd';g.font='bold 25px monospace';g.fillText('SURVEYOR / '+name.toUpperCase(),16,40);g.fillStyle='#e6efed';g.font='bold 48px monospace';g.fillText(main,16,125);g.font='30px monospace';g.fillText(sub,16,198);g.fillStyle='#9abdbd';g.font='22px monospace';g.fillText('LOCAL GAME TELEMETRY',16,257);d.tex.needsUpdate=true;}
}
export function frameMoonCockpit(rec,camera,s,input={},dt=.033,time=0){
 if(!rec?.source||rec.disposed||s.phase==='eva')return false;const {view,cabin,source}=rec,ship=view.ship,actor=view.astronaut;
 // Same transform as the existing source-space cabin, in actual local scene metres.
 cabin.position.copy(ship.position).add(new T.Vector3(0,ACCESS.sillY,0).applyQuaternion(ship.quaternion));cabin.quaternion.copy(ship.quaternion).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI));cabin.visible=true;cabin.updateMatrixWorld(true);
 const eye=cabin.worldToLocal(cockpitAnchor(source,'ANCHOR_PilotEye'));if(!eye.toArray().every(Number.isFinite))return false;
 const posed=poseNativePilot(actor,cabin,source,input,{active:s.phase==='flight',travel:true,dt,headYaw:-rec.lookYaw,headPitch:rec.lookPitch});
 // Keep the shared scene camera unparented from the cabin; actual world coordinates.
 const dir=new T.Vector3(-Math.sin(rec.lookYaw)*Math.cos(rec.lookPitch),Math.sin(rec.lookPitch),-Math.cos(rec.lookYaw)*Math.cos(rec.lookPitch));
 camera.position.copy(cabin.localToWorld(eye.clone()));camera.up.set(0,1,0);camera.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(camera.position,cabin.localToWorld(eye.clone().add(dir)),camera.up));camera.near=.016;camera.fov=camera.aspect<.8?86:69;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 // The exterior shell is hidden only from its own interior camera; actual terrain
 // remains behind the fitted existing canopy, not a composited scenery image.
 ship.visible=false;actor.visible=!!posed;actor.userData.moonShadowActive=false;
 if(posed)applyAstronautFPP({root:actor,camera,enabled:true});
 rec.active=true;view.scene.userData.cabinExposureActive=true;updateDisplays(rec,s,time);view.scene.updateMatrixWorld(true);return true;
}
export function detachMoonCockpit(rec,camera,{dispose=false}={}){if(!rec)return;const {view,cabin}=rec;if(rec.active){const actor=view.astronaut;applyAstronautFPP({root:actor,camera,enabled:false});view.scene.add(actor);actor.visible=false;view.ship.visible=true;rec.active=false;}cabin.visible=false;view.scene.userData.cabinExposureActive=false;if(dispose&&!rec.disposed){rec.disposed=true;cabin.userData.interior.disposed=true;cabin.removeFromParent();clearScene(cabin);}}
