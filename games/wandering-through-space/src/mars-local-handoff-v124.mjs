import {updateHandoffClip} from './mars-handoff-clip-v146.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {sourceLocalPoint} from './mars-geo-continuity-v124.mjs';
// Borrow only existing landscape geometry and texture objects; never mutate or dispose source assets.
function copyShared(node,materials,root=false){
 const out=node.isMesh?new T.Mesh(node.geometry,cloneMaterial(node.material,materials)):new T.Group();
 if(!root){out.position.copy(node.position);out.quaternion.copy(node.quaternion);out.scale.copy(node.scale);}
 out.name=node.name;out.visible=node.visible;for(const c of node.children){if(c.isMesh||c.isGroup)out.add(copyShared(c,materials));}return out;
}
function cloneMaterial(m,materials){
 if(Array.isArray(m))return m.map(a=>cloneMaterial(a,materials));
 if(materials.has(m))return materials.get(m);
 const c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;c.userData={...m.userData};c.terrainCliffMap=m.terrainCliffMap;materials.set(m,c);return c;
}
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function groundHandoffOpacity(a){return 1-smooth((a-200)/480);}
export function frameLocalGroundHandoff(view,rec,sourceGround,center,altitude,sourceFrame=null,sourceAssets=[]){
 if(!sourceGround){updateHandoffClip(view,null,altitude);return;}
 const opacity=groundHandoffOpacity(altitude),signature=sourceGround.children.map(o=>o.id).join(':');if(rec.handoff&&opacity>0&&rec.handoff.signature!==signature)releaseLocalGroundHandoff(rec);
 if(!rec.handoff&&opacity>0){const materials=new Map(),root=copyShared(sourceGround,materials,true);for(const obj of sourceAssets||[]){if(!obj?.visible)continue;if(sourceFrame&&Math.hypot(obj.position.x-sourceFrame.x,obj.position.z-sourceFrame.z)>700)continue;root.add(copyShared(obj,materials,false));}root.name='Original existing Mars terrain handoff';root.scale.setScalar(.001);root.renderOrder=3;root.traverse(o=>{if(o.isMesh){o.renderOrder=3;o.userData.marsContinuityLayer=3;}});view.scene.add(root);rec.handoff={materials,root,signature};}
 if(!rec.handoff){updateHandoffClip(view,null,altitude);return;}const {root,materials}=rec.handoff;root.visible=opacity>.001;
 if(sourceFrame){root.rotation.y=sourceFrame.rotationY||0;root.position.set(-sourceFrame.x*.001,-sourceFrame.y*.001,-sourceFrame.z*.001).applyAxisAngle(new T.Vector3(0,1,0),root.rotation.y);}else{root.rotation.y=0;root.position.copy(center).add(sourceLocalPoint(0,0,0).multiplyScalar(.001));}// Shared screen-ray ownership, not a vertical depth offset; source surface remains at actual mapped height.
 for(const [source,clone] of materials){clone.map=source.map;clone.userData.secondaryTerrainMap=source.userData.secondaryTerrainMap;clone.terrainCliffMap=source.terrainCliffMap;clone.opacity=source.userData.receiverTerrain?opacity:source.opacity;clone.transparent=true;clone.depthWrite=source.userData.receiverTerrain?true:source.depthWrite;}updateHandoffClip(view,root.visible?root:null,altitude);
}
export function releaseLocalGroundHandoff(rec){if(!rec?.handoff)return;const {root,materials}=rec.handoff;root.removeFromParent();for(const mat of materials.values())mat.dispose();rec.handoff=null;}
