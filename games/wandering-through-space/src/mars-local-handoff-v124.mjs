import {updateHandoffClip} from './mars-handoff-clip-v146.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {sourceLocalPoint} from './mars-geo-continuity-v124.mjs';
// Borrow only existing landscape geometry and texture objects; never mutate or dispose source assets.
const renderChildren=node=>node.children.filter(c=>c.isMesh||c.isGroup);
function copyShared(node,materials,root=false,pairs=null){
 const out=node.isMesh?new T.Mesh(node.geometry,cloneMaterial(node.material,materials)):new T.Group();
 if(!root){out.position.copy(node.position);out.quaternion.copy(node.quaternion);out.scale.copy(node.scale);}
 out.name=node.name;out.visible=node.visible;const children=renderChildren(node);if(pairs)pairs.push({source:node,copy:out,children});for(const c of children)out.add(copyShared(c,materials,false,pairs));return out;
}
function cloneMaterial(m,materials){
 if(Array.isArray(m))return m.map(a=>cloneMaterial(a,materials));
 if(materials.has(m))return materials.get(m);
 const c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;c.userData={...m.userData};c.terrainCliffMap=m.terrainCliffMap;materials.set(m,c);return c;
}
function markContinuity(root){root.renderOrder=3;root.traverse(o=>{if(o.isMesh){o.renderOrder=3;o.userData.marsContinuityLayer=3;}});}
function changedChildren({source,children}){let i=0;for(const c of source.children){if(!(c.isMesh||c.isGroup))continue;if(children[i++]!==c)return true;}return i!==children.length;}
function pruneMaterials(handoff){const used=new Set();handoff.root.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])used.add(m);});for(const [source,clone] of handoff.materials)if(!used.has(clone)){clone.dispose();handoff.materials.delete(source);}}
// Nearby source props are live borrow-only projections, not a snapshot of the
// player position at the last terrain-LOD change. Root and child transforms,
// visibility, actual geometry and native model replacements stay in sync.
function syncNearbyAssets(handoff,sourceFrame,sourceAssets){
 const {root,materials,assetCopies}=handoff;
 const eligible=new Set(sourceAssets.filter(obj=>obj?.visible&&(!sourceFrame||Math.hypot(obj.position.x-sourceFrame.x,obj.position.z-sourceFrame.z)<=700)));
 let prune=false;
 for(const [obj,rec] of assetCopies){if(!eligible.has(obj)||rec.pairs.some(changedChildren)){rec.copy.removeFromParent();assetCopies.delete(obj);prune=true;}}
 for(const obj of eligible){
  let rec=assetCopies.get(obj);
  if(!rec){const pairs=[],copy=copyShared(obj,materials,false,pairs);markContinuity(copy);root.add(copy);rec={copy,pairs};assetCopies.set(obj,rec);}
  for(const pair of rec.pairs){
   const {source,copy}=pair;if(!copy.position.equals(source.position))copy.position.copy(source.position);if(!copy.quaternion.equals(source.quaternion))copy.quaternion.copy(source.quaternion);if(!copy.scale.equals(source.scale))copy.scale.copy(source.scale);if(copy.visible!==source.visible)copy.visible=source.visible;
   if(source.isMesh){if(copy.geometry!==source.geometry)copy.geometry=source.geometry;if(pair.materialSource!==source.material){if(pair.materialSource!==undefined)prune=true;copy.material=cloneMaterial(source.material,materials);pair.materialSource=source.material;}}
  }
 }
 if(prune)pruneMaterials(handoff);
}
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function groundHandoffOpacity(a){return 1-smooth((a-200)/480);}
export function frameLocalGroundHandoff(view,rec,sourceGround,center,altitude,sourceFrame=null,sourceAssets=[]){
 if(!sourceGround){releaseLocalGroundHandoff(rec);updateHandoffClip(view,null,altitude);return;}
 const opacity=groundHandoffOpacity(altitude);if(opacity<=.001){releaseLocalGroundHandoff(rec);updateHandoffClip(view,null,altitude);return;}const signature=sourceGround.children.map(o=>o.id).join(':');if(rec.handoff&&rec.handoff.signature!==signature)releaseLocalGroundHandoff(rec);
 if(!rec.handoff){const materials=new Map(),root=copyShared(sourceGround,materials,true);root.name='Original existing Mars terrain handoff';root.scale.setScalar(.001);markContinuity(root);view.scene.add(root);rec.handoff={materials,root,signature,assetCopies:new Map()};}
 const {root,materials}=rec.handoff;root.visible=true;
 syncNearbyAssets(rec.handoff,sourceFrame,sourceAssets);
 if(sourceFrame){root.rotation.y=sourceFrame.rotationY||0;root.position.set(-sourceFrame.x*.001,-sourceFrame.y*.001,-sourceFrame.z*.001).applyAxisAngle(new T.Vector3(0,1,0),root.rotation.y);}else{root.rotation.y=0;root.position.copy(center).add(sourceLocalPoint(0,0,0).multiplyScalar(.001));}// Shared screen-ray ownership, not a vertical depth offset; source surface remains at actual mapped height.
 for(const [source,clone] of materials){clone.map=source.map;clone.userData.secondaryTerrainMap=source.userData.secondaryTerrainMap;clone.terrainCliffMap=source.terrainCliffMap;clone.opacity=source.userData.receiverTerrain?opacity:source.opacity;clone.transparent=true;clone.depthWrite=source.userData.receiverTerrain?true:source.depthWrite;}updateHandoffClip(view,root.visible?root:null,altitude);
}
export function releaseLocalGroundHandoff(rec){if(!rec?.handoff)return;const {root,materials}=rec.handoff;root.removeFromParent();for(const mat of materials.values())mat.dispose();rec.handoff=null;}
