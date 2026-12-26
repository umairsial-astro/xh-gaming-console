import * as T from '../vendor/three/three.module.min.js';
import {makeSurveyor062,placeSurveyor,retireSurveyor} from './surveyor-v062.mjs';
import {roundedBox} from './crew-art-v051.mjs';
import {clearScene} from './render-stage-v051.mjs';
import {loadJazooneHullAccess,setJazooneAccess} from './jazoone-access-v103.mjs';
export {placeSurveyor,retireSurveyor};
const decode=(s,A)=>new A(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
const tex=(url,colour)=>new Promise((resolve,reject)=>new T.TextureLoader().load(url,t=>{t.colorSpace=colour?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=4;resolve(t);},undefined,reject));
export const SHIP_SCALE=1.15,SHIP_HULL_Y=.48;
const metalTemplate=new T.MeshStandardMaterial({color:0x7a7c7b,roughness:.60,metalness:.35}),darkTemplate=new T.MeshStandardMaterial({color:0x303537,roughness:.74,metalness:.2}),brightTemplate=new T.MeshStandardMaterial({color:0xbfc4c2,roughness:.56,metalness:.38}),amberTemplate=new T.MeshStandardMaterial({color:0xdeb775,emissive:0x8b621d,emissiveIntensity:.30,roughness:.4});
function box(r,x,y,z,w,h,d,m){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;r.add(o);return o;}
function brace(r,a,b,radius,m){const x=new T.Vector3(...a),y=new T.Vector3(...b),q=y.clone().sub(x),o=new T.Mesh(new T.CylinderGeometry(radius,radius,q.length(),9),m);o.position.copy(x).addScaledVector(q,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.normalize());o.castShadow=true;r.add(o);}
function crewAccess(root,hull=null){
 const group=new T.Group(),metal=metalTemplate.clone(),dark=darkTemplate.clone(),bright=brightTemplate.clone(),amber=amberTemplate.clone();group.name='Original connected crew access and landing presentation';root.add(group);
 const choose=(x,z)=>{if(!hull)return [x*.68,1.75,z];root.updateMatrixWorld(true);const previous=hull.material.side;hull.material.side=T.DoubleSide;let hit;for(const factor of [1,.8,.65,.5,.3,0]){const r=new T.Raycaster(new T.Vector3(x*factor,-.5,z),new T.Vector3(0,1,0));hit=r.intersectObject(hull)[0];if(hit)break;}hull.material.side=previous;return hit?[hit.point.x,hit.point.y+.16,hit.point.z]:[x*.4,1.9,z];};
 for(const sx of [-1,1])for(const z of [-3.45,2.70]){const anchor=choose(sx*(z<0?1.55:.68),z),x=sx*(z<0?2.08:1.18);box(group,x,.12,z,.76,.20,.87,dark);brace(group,[x,.23,z],anchor,.16,metal);brace(group,[x,.23,z+.14],[anchor[0],anchor[1]-.18,anchor[2]+.18],.065,bright);box(group,anchor[0],anchor[1]-.05,anchor[2],.42,.26,.47,dark);}
 // The original model's exact cut hatch/stair module now supplies
 // all exterior access; this group contains only surface-anchored pads.
 return group;
}
export async function loadJazooneShip(software=false){
 const mat=new T.MeshStandardMaterial({color:0xd4d6d5,roughness:.67,metalness:.27,side:T.DoubleSide});let materialState='JazOone source geometry';
 if(typeof Image!=='undefined'){try{mat.map=await tex((await import('../assets/models/jazoone-ship-albedo-v103.mjs')).default,true);mat.color.set(0xffffff);materialState='JazOone source albedo';if(!software){const mods=await Promise.all([import('../assets/models/jazoone-ship-normal-v097.mjs'),import('../assets/models/jazoone-ship-rough-v097.mjs'),import('../assets/models/jazoone-ship-metal-v097.mjs'),import('../assets/models/jazoone-ship-emissive-v103.mjs')]);const maps=await Promise.all(mods.map((m,i)=>tex(m.default,i===3)));[mat.normalMap,mat.roughnessMap,mat.metalnessMap,mat.emissiveMap]=maps;mat.roughness=mat.metalness=1;mat.emissive.set(0xffffff);mat.emissiveIntensity=.4;}mat.needsUpdate=true;}catch{}}
 const root=await loadJazooneHullAccess({software,sourceMaterial:mat});root.name='Surveyor / actual source hull with folding access';const supports=crewAccess(root,root.userData.hullMesh);supports.name='Surface-anchored retractable fictional landing pads';root.userData.gear=supports;root.userData.materialState=materialState+' / integrated hinged source skin';root.userData.setAccess=(d,p)=>setJazooneAccess(root,d,p);root.userData.setGear=v=>{supports.visible=v>.015;supports.scale.y=Math.max(.02,v);supports.position.y=(1-v)*1.5;};return root;
}
export function makeSurveyor103(software=false){
 const root=new T.Group();root.name='Surveyor MK II / source model loading';const fallback=makeSurveyor062(software);root.add(fallback);root.userData.materialState='Original fallback loading';
 root.userData.materialsReady=typeof Image==='undefined'?Promise.resolve(fallback):loadJazooneShip(software).then(ship=>{if(root.userData.disposed){clearScene(ship);return false;}root.remove(fallback);retireSurveyor(fallback);clearScene(fallback);root.add(ship);root.name=ship.name;root.userData.materialState=ship.userData.materialState;root.userData.sourceTriangles=ship.userData.sourceTriangles;root.userData.setAccess=ship.userData.setAccess;root.userData.setGear=ship.userData.setGear;root.userData.hullMesh=ship.userData.hullMesh;return true;}).catch(()=>{root.userData.materialState='Original fallback';return false;});
 return root;
}
