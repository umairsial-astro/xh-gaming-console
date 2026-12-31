import * as T from '../vendor/three/three.module.min.js';
import {astraGroundChapter} from './astra-ground-chapter-v226.mjs';
const names=['MAIN','DOCK','CREW'];
const control=w=>w?._astraPilotVisual?.groups?.find(x=>x.id==='control')?.o;
const ready=w=>!w?.disposed&&!w?.overlay&&!w?.planetSurface?.active&&!w?.crewDeck?.active&&w?.activeAstra?.()&&w.settings?.camera==='first-person'&&!!control(w);
// Source group ownership may be replaced on lazy loading/resume. Cache only
// live attached screen objects by weak group identity, not per-frame lookups.
const displayRefs=new WeakMap();
function meshFor(w,id){
 const c=names.includes(id)&&control(w);if(!c)return null;
 let refs=displayRefs.get(c);if(!refs){refs=new Map();displayRefs.set(c,refs);}
 let o=refs.get(id),p=o;while(p&&p!==c)p=p.parent;if(p===c&&o.name==='Bridge live '+id)return o;
 o=c.getObjectByName('Bridge live '+id);if(o)refs.set(id,o);else refs.delete(id);return o||null;
}
const shown=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
export function pickAstraDisplay(w,e,navOnly=false){if(!ready(w)||e.button!==0||navOnly&&w._astraDisplayFocus!=='MAIN')return null;const c=control(w),host=w.stage.host,r=host.getBoundingClientRect(),locked=document.pointerLockElement===host;if(!r.width||!r.height)return null;
 const ndc=new T.Vector2(locked?0:(e.clientX-r.left)*2/r.width-1,locked?0:1-(e.clientY-r.top)*2/r.height);if(!Number.isFinite(ndc.x+ndc.y)||Math.abs(ndc.x)>1||Math.abs(ndc.y)>1)return null;
 c.updateWorldMatrix(true,true);w.camera.updateWorldMatrix(true,false);const ray=new T.Raycaster();ray.setFromCamera(ndc,w.camera);const planes=names.map(id=>meshFor(w,id)).filter(o=>o&&shown(o)),hit=ray.intersectObjects(planes,false)[0];if(!hit||navOnly&&(hit.object.name!=='Bridge live MAIN'||hit.uv.y<.77))return null;
 const blocked=ray.intersectObject(c,true).find(h=>h.distance<hit.distance-1e-7&&h.object!==hit.object&&shown(h.object)&&!h.object.material?.transparent);if(blocked)return null;return hit.object.name.replace('Bridge live ','');
}
// Choose only real mounted cabin display surfaces, not the painted console
// details. Explicit Overview changes camera aim only (never the pilot owner).
export function selectAstraDisplay(w,id=''){if(!ready(w))return false;if(id){const o=meshFor(w,id);if(!o||!shown(o))return false;}w._astraDisplayFocus=id||null;w.cameraFrame();return true;}
export function inspectAstraDisplay(w,id='MAIN'){if(!ready(w))return false;const o=meshFor(w,id);if(!o||!shown(o))return false;return selectAstraDisplay(w,w._astraDisplayFocus===id?'':id);}
export function syncAstraDisplaySelector(w,doc=globalThis.document){
 const container=doc?.getElementById?.('astra-display-picker'),select=doc?.getElementById?.('astra-display-select');if(!container||!select)return false;
 const available=ready(w)?names.filter(id=>{const o=meshFor(w,id);return !!o&&shown(o);}):[];
 if(w?._astraDisplayFocus&&!available.includes(w._astraDisplayFocus)){w._astraDisplayFocus=null;if(w.root?.dataset)w.root.dataset.bridgeDisplay='';}
 const visible=available.length>0;if(container.hidden===visible)container.hidden=!visible;
 if(!visible){if(select.value!=='')select.value='';if(!select.disabled)select.disabled=true;return false;}
 if(select.disabled)select.disabled=false;for(const option of Array.from(select.options||[])){const disabled=option.value!==''&&!available.includes(option.value);if(option.disabled!==disabled)option.disabled=disabled;}
 const value=available.includes(w._astraDisplayFocus)?w._astraDisplayFocus:'';if(select.value!==value)select.value=value;return true;
}
export function displayAim(w,root){if(!ready(w)){w._astraDisplayFocus=null;return null;}const id=w._astraDisplayFocus,o=meshFor(w,id);if(!o||!shown(o)){w._astraDisplayFocus=null;return null;}const target=o.getWorldPosition(new T.Vector3()),local=root.worldToLocal(target.clone()),delta=local.sub(new T.Vector3(12.7,1.45,-1.62));const yaw=-Math.atan2(delta.x,delta.z),pitch=Math.atan2(delta.y,Math.hypot(delta.x,delta.z));return{id,target,yaw,pitch,height:o.geometry.parameters.height,mesh:o};}
// The local Gale HUD is taller than the ordinary orbital display HUD.
// Fit the actual source display plane into its central clear area, leaving
// the original controls and life-support visible. Only widen the existing
// view if needed; keep the source eye, target and orbital framing unchanged.
const localCorner=new T.Vector3();
export function frameDisplayAim(w,cam,aim){
 if(!aim)return false;cam.lookAt(aim.target);
 const distance=cam.position.distanceTo(aim.target),height=aim.height*.001;
 cam.fov=Math.max(9.5,Math.min(23,2*Math.atan(height/(2*distance*.50))*180/Math.PI));
 if(!astraGroundChapter(w.m)||!aim.mesh)return true;
 const {width:vw,height:vh}=w.stage; if(!(vw>1&&vh>1))return true;
 const mobile=globalThis.document?.documentElement?.dataset?.mobileLandscape==='true'&&vh<=540;
 // Same upper limits as the page-local ground HUD; reserve its inset and
 // a little clearance. Compact mobile bottom commands stay outside the fit.
 const side=Math.min(mobile?200:280,vw*(mobile?.31:.33))+(mobile?22:36);
 const safeX=Math.max(.28,1-2*side/vw),safeY=mobile?Math.max(.22,Math.min(.48,1-2*132/vh)):.50;
 cam.aspect=vw/vh;cam.updateMatrixWorld(true);aim.mesh.updateWorldMatrix(true,false);
 let halfTan=Math.tan(cam.fov*Math.PI/360);
 const {width:sw,height:sh}=aim.mesh.geometry.parameters;
 for(const x of [-sw/2,sw/2])for(const y of [-sh/2,sh/2]){
  localCorner.set(x,y,0).applyMatrix4(aim.mesh.matrixWorld).applyMatrix4(cam.matrixWorldInverse);
  if(localCorner.z<0)halfTan=Math.max(halfTan,Math.abs(localCorner.x/localCorner.z)/(cam.aspect*safeX),Math.abs(localCorner.y/localCorner.z)/safeY);
 }
 cam.fov=2*Math.atan(halfTan)*180/Math.PI;return true;
}
export function bindAstraDisplayInspection(w){const host=w.stage.host;const picker=document.getElementById('astra-display-select');if(picker)w.listen(picker,'change',()=>{if(selectAstraDisplay(w,picker.value)){host.focus?.({preventScroll:true});}syncAstraDisplaySelector(w);});w.listen(host,'pointerdown',e=>{const id=pickAstraDisplay(w,e);if(!id)return;if(inspectAstraDisplay(w,id)){e.preventDefault();e.stopImmediatePropagation();}},{capture:true});w.listen(document,'keydown',e=>{if(e.code!=='KeyB'||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target?.matches?.('input,select,textarea,button'))return;if(ready(w)&&inspectAstraDisplay(w)){e.preventDefault();e.stopImmediatePropagation();}},{capture:true});}
