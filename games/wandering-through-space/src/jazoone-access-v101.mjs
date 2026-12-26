import * as T from '../vendor/three/three.module.min.js';
import d from '../assets/models/jazoone-access-art-v101.mjs';
// Source exterior modified only where the actual starboard aperture and stair
// recess are cut. Hinged skin pieces are the exact clipped JazOone triangles,
// with source UVs/normals. Everything moves in root-space metres.
export const SHIP_ACCESS=Object.freeze({
 doorPivot:Object.freeze(d.doorPivot.slice()),bayPivot:Object.freeze(d.bayPivot.slice()),
 stairsPivot:Object.freeze(d.stairsPivot.slice()),stairsStowed:Object.freeze(d.stairsStowed.slice()),
 doorOpenRad:d.doorOpenRad,bayOpenRad:d.bayOpenRad,stepCount:d.stepCount,runM:d.runM,dropM:d.dropM,
 stepRunM:d.stepRunM,stepRiseM:d.stepRiseM,stepTopCenters:Object.freeze(d.stepTopCenters.map(v=>Object.freeze(v.slice()))),
 clearLaneHalfWidthM:.51,thresholdY:1.94,thresholdX:1.50,thresholdZ:-1.45,
 bottomX:3.78,bottomY:.12
});
const decode=(s,Type)=>new Type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
function geometry(part,source=false){
 const p=Float32Array.from(decode(part.p,Int16Array),v=>v*part.scale),n=Float32Array.from(decode(part.n,Int16Array),v=>v/32767),i=decode(part.i,Uint16Array);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));
 if(source){const uv=Float32Array.from(decode(part.uv,Uint16Array),v=>v/65535);g.setAttribute('uv',new T.BufferAttribute(uv,2));}
 g.setIndex(new T.BufferAttribute(i,1));g.computeBoundingSphere();return g;
}
function mesh(part,material,source=false){const o=new T.Mesh(geometry(part,source),material);o.name=part.name||part.group+' / '+part.material;o.castShadow=o.receiveShadow=true;return o;}
export async function loadJazooneHullAccess({software=false,sourceMaterial}={}){
 const {default:source}=await (software?import('../assets/models/jazoone-ship-cut-low-v101.mjs'):import('../assets/models/jazoone-ship-cut-high-v101.mjs'));
 const root=new T.Group();root.name='Surveyor / integrated source hull access';
 const material=sourceMaterial??new T.MeshStandardMaterial({color:0xd4d6d5,roughness:.67,metalness:.27,side:T.DoubleSide});
 const door=new T.Group();door.name='Hinged source hull hatch';door.position.set(...d.doorPivot);root.add(door);
 const bay=new T.Group();bay.name='Hinged original lower stair recess skin';bay.position.set(...d.bayPivot);root.add(bay);
 const fixed=new T.Group();fixed.name='Conforming recessed aperture and sill';root.add(fixed);
 let hullMesh=null,sourceTriangles=0;
 for(const part of source.parts){
  const o=mesh(part,material,true);
  if(part.name==='hull-cut'){o.name='JazOone / SpaceShip source hull (actual aperture cut)';root.add(o);hullMesh=o;}
  else if(part.name==='hatch-skin')door.add(o);
  else if(part.name==='bay-skin')bay.add(o);
  sourceTriangles+=part.triangles;
 }
 const mats={};for(const [k,v] of Object.entries(d.materials))mats[k]=new T.MeshStandardMaterial({color:v.color,roughness:v.roughness,metalness:v.metalness,side:T.DoubleSide,emissive:v.emission?v.color:0,emissiveIntensity:v.emission});
 let artTriangles=0;const template={section:[],rail:[]};
 const artParts=software?(await import('../assets/models/jazoone-access-art-low-v101.mjs')).default.parts:d.parts;
 for(const part of artParts){
  const o=mesh(part,mats[part.material]);const p=part.group;
  if(p==='fixed')fixed.add(o);else if(p==='door')door.add(o);else if(p==='bay')bay.add(o);else template[p].push(o);
  artTriangles+=part.triangles*(p==='section'?3:p==='rail'?6:1);
 }
 const stairs=new T.Group();stairs.name='Recessed three-section folding crew stairs';root.add(stairs);
 const sections=[],rails=[];
 for(let i=0;i<3;i++){
  const g=new T.Group();g.name='Fold section '+(i+1);if(i){g.position.set(...d.sectionEnd);sections[i-1].add(g);}else stairs.add(g);sections.push(g);
  for(const o of template.section)g.add(o.clone());
  for(const side of [-1,1]){const r=new T.Group();r.name='Retractable handrail '+side;r.position.set(0,-.065,side*d.railOffsetM);g.add(r);for(const o of template.rail)r.add(o.clone());rails.push({r,side});}
 }
 root.userData.jazooneAccess={door,bay,stairs,sections,rails,hullMesh};
 root.userData.hullMesh=hullMesh;root.userData.sourceTriangles=sourceTriangles;root.userData.accessArtTriangles=artTriangles;
 root.userData.totalTriangles=sourceTriangles+artTriangles;root.userData.sourceExtent=[5.0724983215,4.2183504105,11.5849485397];root.userData.materialState='JazOone source cut geometry with articulated original skin';
 setJazooneAccess(root,0,0);
 return root;
}
const clamp=x=>Math.max(0,Math.min(1,Number(x)||0)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},range=(p,a,b)=>smooth((p-a)/(b-a));
// Optional wrapper root can contain the access group; lookup once per frame.
// Door and stairs are independently driven normalised visual progress values.
export function setJazooneAccess(root,doorProgress=0,stairsProgress=0){
 let a=root?.userData?.jazooneAccess;if(!a&&root){root.traverse(o=>{if(!a&&o.userData.jazooneAccess)a=o.userData.jazooneAccess;});}if(!a)return;
 const dp=clamp(doorProgress),p=clamp(stairsProgress),bay=range(p,0,.18),swing=range(p,.18,.56),pull=range(p,.13,.48),fold2=range(p,.40,.79),fold3=range(p,.64,1),rail=range(p,.72,1);
 a.door.rotation.y=smooth(dp)*d.doorOpenRad;a.bay.rotation.z=bay*d.bayOpenRad;
 a.stairs.position.set(d.stairsStowed[0]+(d.stairsPivot[0]-d.stairsStowed[0])*pull,d.stairsStowed[1]+(d.stairsPivot[1]-d.stairsStowed[1])*pull,d.stairsPivot[2]);
 a.stairs.rotation.z=d.stowedRootZ*(1-swing);
 a.sections[1].rotation.z=(Math.PI-.035)*(1-fold2);a.sections[2].rotation.z=(-Math.PI+.030)*(1-fold3);
 const z=new T.Vector3(0,0,1),x=new T.Vector3(1,0,0);
 for(const {r,side} of a.rails)r.quaternion.setFromAxisAngle(z,d.slopeRad).multiply(new T.Quaternion().setFromAxisAngle(x,-side*Math.PI*.5*(1-rail)));
 // Hidden only when fully sealed/recessed, never when deploying.
 a.stairs.visible=p>.002;
 a.door.userData.openProgress=dp;a.bay.userData.openProgress=bay;a.stairs.userData.openProgress=p;return a;
}
export function setJazooneAccessProgress(root,progress=0){const p=clamp(progress);return setJazooneAccess(root,clamp(p/.37),clamp((p-.37)/.63));}
// Terrain-walkable horizontal treads: exact top profile of deployed asset.
export function jazooneStairTop(x,z){
 if(Math.abs(z-SHIP_ACCESS.thresholdZ)>SHIP_ACCESS.clearLaneHalfWidthM||x<SHIP_ACCESS.thresholdX-.02||x>SHIP_ACCESS.bottomX+.02)return null;
 const i=Math.max(0,Math.min(SHIP_ACCESS.stepCount-1,Math.floor((x-SHIP_ACCESS.thresholdX)/SHIP_ACCESS.stepRunM)));
 return SHIP_ACCESS.stepTopCenters[i][1];
}
