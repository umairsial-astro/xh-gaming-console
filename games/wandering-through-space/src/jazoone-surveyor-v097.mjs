import * as T from '../vendor/three/three.module.min.js';
import {makeSurveyor062,placeSurveyor,retireSurveyor} from './surveyor-v062.mjs';
import {clearScene} from './render-stage-v051.mjs';
export {placeSurveyor,retireSurveyor};
const decode=(s,A)=>new A(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
const tex=(url,colour)=>new Promise((resolve,reject)=>new T.TextureLoader().load(url,t=>{t.colorSpace=colour?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=4;resolve(t);},undefined,reject));
export const SHIP_SCALE=.85,SHIP_HULL_Y=.65;
const metalTemplate=new T.MeshStandardMaterial({color:0x7a7c7b,roughness:.60,metalness:.35}),darkTemplate=new T.MeshStandardMaterial({color:0x303537,roughness:.74,metalness:.2}),brightTemplate=new T.MeshStandardMaterial({color:0xbfc4c2,roughness:.56,metalness:.38}),amberTemplate=new T.MeshStandardMaterial({color:0xdeb775,emissive:0x8b621d,emissiveIntensity:.30,roughness:.4});
function box(r,x,y,z,w,h,d,m){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;r.add(o);return o;}
function brace(r,a,b,radius,m){const x=new T.Vector3(...a),y=new T.Vector3(...b),q=y.clone().sub(x),o=new T.Mesh(new T.CylinderGeometry(radius,radius,q.length(),9),m);o.position.copy(x).addScaledVector(q,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.normalize());o.castShadow=true;r.add(o);}
function crewAccess(root){
 const group=new T.Group(),metal=metalTemplate.clone(),dark=darkTemplate.clone(),bright=brightTemplate.clone(),amber=amberTemplate.clone();group.name='Original fictional crew access and landing presentation';root.add(group);
 for(const sx of [-1,1])for(const z of [-2.65,2.3]){let x=sx*1.82;box(group,x,.09,z,.62,.17,.78,dark);brace(group,[x,.18,z],[sx*1.42,.90,z],.115,metal);brace(group,[x,.21,z],[sx*1.02,.78,z+.40],.065,bright);}
 // The uploaded exterior has no operable cabin; this visual hatch identifies
 // the independently implemented fictional crew access. No real hardware claim.
 const x=2.07,z=.25;box(group,x,1.55,z,.14,1.85,.99,dark);box(group,x+.08,1.55,z,.07,1.69,.86,metal);box(group,x+.12,1.63,z,.035,.52,.64,dark);box(group,x+.14,1.63,z,.025,.43,.54,bright);
 box(group,x+.15,1.10,z-.26,.035,.23,.055,amber);
 for(const side of [-1,1]){brace(group,[x+.08,.5,z+side*.53],[x+.76,.11,z+side*.53],.05,bright);brace(group,[x+.08,1.00,z+side*.57],[x+.76,.20,z+side*.57],.035,metal);}
 for(let i=0;i<4;i++)box(group,x+.18+i*.19,.53-i*.13,z,.23,.055,.88,metal);
 return group;
}
export async function loadJazooneShip(software=false){
 const d=(await (software?import('../assets/models/jazoone-ship-geometry-low-v097.mjs'):import('../assets/models/jazoone-ship-geometry-v097.mjs'))).default;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(Float32Array.from(decode(d.p,Int16Array),v=>v*d.scale),3));g.setAttribute('normal',new T.Float32BufferAttribute(Float32Array.from(decode(d.n,Int16Array),v=>v/32767),3));g.setAttribute('uv',new T.Float32BufferAttribute(Float32Array.from(decode(d.uv,Uint16Array),v=>v/65535),2));g.setIndex(new T.BufferAttribute(decode(d.i,Uint16Array),1));
 const mat=new T.MeshStandardMaterial({color:0xd4d6d5,roughness:.67,metalness:.27,side:software?T.FrontSide:T.DoubleSide});let materialState='JazOone source geometry';
 if(typeof Image!=='undefined'){try{mat.map=await tex((await import('../assets/models/jazoone-ship-albedo-v097.mjs')).default,true);mat.color.set(0xffffff);materialState='JazOone source albedo';if(!software){const mods=await Promise.all([import('../assets/models/jazoone-ship-normal-v097.mjs'),import('../assets/models/jazoone-ship-rough-v097.mjs'),import('../assets/models/jazoone-ship-metal-v097.mjs'),import('../assets/models/jazoone-ship-emissive-v097.mjs')]);const maps=await Promise.all(mods.map((m,i)=>tex(m.default,i===3)));[mat.normalMap,mat.roughnessMap,mat.metalnessMap,mat.emissiveMap]=maps;mat.roughness=mat.metalness=1;mat.emissive.set(0xffffff);mat.emissiveIntensity=.4;}mat.needsUpdate=true;}catch{}}
 const root=new T.Group();root.name='Surveyor / JazOone supplied source';const o=new T.Mesh(g,mat);o.name='JazOone / SpaceShip source hull';o.castShadow=o.receiveShadow=true;o.rotation.y=Math.PI;o.scale.setScalar(SHIP_SCALE);o.position.y=SHIP_HULL_Y;root.add(o);crewAccess(root);
 root.userData.sourceTriangles=d.triangles;root.userData.sourceExtent=d.extent;root.userData.materialState=materialState;return root;
}
export function makeSurveyor097(software=false){
 const root=new T.Group();root.name='Surveyor MK II / source model loading';const fallback=makeSurveyor062(software);root.add(fallback);crewAccess(fallback);root.userData.materialState='Original fallback loading';
 root.userData.materialsReady=typeof Image==='undefined'?Promise.resolve(fallback):loadJazooneShip(software).then(ship=>{if(root.userData.disposed){clearScene(ship);return false;}root.remove(fallback);retireSurveyor(fallback);clearScene(fallback);root.add(ship);root.name=ship.name;root.userData.materialState=ship.userData.materialState;root.userData.sourceTriangles=ship.userData.sourceTriangles;return true;}).catch(()=>{root.userData.materialState='Original fallback';return false;});
 return root;
}
