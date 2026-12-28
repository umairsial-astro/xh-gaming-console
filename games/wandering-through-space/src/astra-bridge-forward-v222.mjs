// Exact original pilot source mesh assembly mount; game art and camera only.
import * as T from '../vendor/three/three.module.min.js';
export const BRIDGE_FORWARD_MOUNT='Astra forward-facing original pilot assembly';
const pivot=new T.Vector3(12.7,0,-1.73);
export const FORWARD_PILOT_BOX=Object.freeze({id:'Pilot',center:Object.freeze([12.7075,.805,-1.6955]),size:Object.freeze([1.81,1.65,2.03])});
export function bridgePilotMount(control){if(!control)return null;return control.name===BRIDGE_FORWARD_MOUNT?control:control.getObjectByName?.(BRIDGE_FORWARD_MOUNT)||null;}
export function orientBridgePilotMount(control){const old=bridgePilotMount(control);if(old)return old;const parts=control.children.filter(o=>o.isMesh&&/^seat_/.test(o.material?.name||''));if(![25,27].includes(parts.length)||!parts.some(o=>o.material.name==='seat_Material_018')||!parts.some(o=>o.material.name==='seat_Material_021'))throw Error('Original pilot assembly source mismatch');const mount=new T.Group();mount.name=BRIDGE_FORWARD_MOUNT;mount.rotation.y=Math.PI/2;mount.position.copy(pivot).sub(pivot.clone().applyQuaternion(mount.quaternion));control.add(mount);for(const o of parts)mount.add(o);control.updateWorldMatrix(true,true);return mount;}
