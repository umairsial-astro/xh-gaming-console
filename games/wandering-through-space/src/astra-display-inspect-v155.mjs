import * as T from '../vendor/three/three.module.min.js';
const names=['MAIN','DOCK','CREW'];
const control=w=>w?._astraPilotVisual?.groups.find(x=>x.id==='control')?.o;
const ready=w=>!w?.disposed&&!w?.overlay&&w?.activeAstra?.()&&w.settings.camera==='first-person'&&!!control(w);
const meshFor=(w,id)=>names.includes(id)?control(w)?.getObjectByName('Bridge live '+id):null;
const shown=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
export function pickAstraDisplay(w,e,navOnly=false){if(!ready(w)||e.button!==0||navOnly&&w._astraDisplayFocus!=='MAIN')return null;const c=control(w),host=w.stage.host,r=host.getBoundingClientRect(),locked=document.pointerLockElement===host;if(!r.width||!r.height)return null;
 const ndc=new T.Vector2(locked?0:(e.clientX-r.left)*2/r.width-1,locked?0:1-(e.clientY-r.top)*2/r.height);if(!Number.isFinite(ndc.x+ndc.y)||Math.abs(ndc.x)>1||Math.abs(ndc.y)>1)return null;
 c.updateWorldMatrix(true,true);w.camera.updateWorldMatrix(true,false);const ray=new T.Raycaster();ray.setFromCamera(ndc,w.camera);const planes=names.map(id=>meshFor(w,id)).filter(o=>o&&shown(o)),hit=ray.intersectObjects(planes,false)[0];if(!hit||navOnly&&(hit.object.name!=='Bridge live MAIN'||hit.uv.y<.77))return null;
 const blocked=ray.intersectObject(c,true).find(h=>h.distance<hit.distance-1e-7&&h.object!==hit.object&&shown(h.object)&&!h.object.material?.transparent);if(blocked)return null;return hit.object.name.replace('Bridge live ','');
}
export function inspectAstraDisplay(w,id='MAIN'){if(!ready(w)||!meshFor(w,id))return false;w._astraDisplayFocus=w._astraDisplayFocus===id?null:id;w.cameraFrame();return true;}
export function displayAim(w,root){if(!ready(w)){w._astraDisplayFocus=null;return null;}const id=w._astraDisplayFocus,o=meshFor(w,id);if(!o||!shown(o))return null;const target=o.getWorldPosition(new T.Vector3()),local=root.worldToLocal(target.clone()),delta=local.sub(new T.Vector3(12.7,1.45,-1.62));const yaw=-Math.atan2(delta.x,delta.z),pitch=Math.atan2(delta.y,Math.hypot(delta.x,delta.z));return{id,target,yaw,pitch,height:o.geometry.parameters.height};}
export function frameDisplayAim(w,cam,aim){if(!aim)return false;cam.lookAt(aim.target);const distance=cam.position.distanceTo(aim.target),height=aim.height*.001;cam.fov=Math.max(9.5,Math.min(23,2*Math.atan(height/(2*distance*.50))*180/Math.PI));return true;}
export function bindAstraDisplayInspection(w){const host=w.stage.host;w.listen(host,'pointerdown',e=>{const id=pickAstraDisplay(w,e);if(!id)return;if(inspectAstraDisplay(w,id)){e.preventDefault();e.stopImmediatePropagation();}},{capture:true});w.listen(document,'keydown',e=>{if(e.code!=='KeyB'||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target?.matches?.('input,select,textarea,button'))return;if(ready(w)&&inspectAstraDisplay(w)){e.preventDefault();e.stopImmediatePropagation();}},{capture:true});}
