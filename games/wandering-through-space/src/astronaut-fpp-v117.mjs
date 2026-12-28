import * as T from '../vendor/three/three.module.min.js';
import {soleLift} from '../assets/equipment/equipment-sockets-v110.mjs';
// Original supplied Antropik shell (CC BY 4.0) and separate visor mesh. No screen-space helmet artwork.
// The source has no separate inner liner or human face; this is an explicitly fictional interior material
// on the author's original shell, with the actual curved visor as translucent glass.
const states=new WeakMap(),HEAD=22,REST_EYE=new T.Vector3(0,1.675,.005),NEAR=.016;
export function astronautEyeLocal(root,target=new T.Vector3()){
 const rig=root?.userData?.userRig;if(!rig||rig.global.length!==71)return null;
 const rest=rig.correction.clone().multiply(rig.restGlobal[HEAD]),posed=rig.correction.clone().multiply(rig.global[HEAD]);
 target.copy(REST_EYE).applyMatrix4(rest.invert()).applyMatrix4(posed);target.y+=soleLift(T,rig);return target;
}
function get(root){
 if(states.has(root))return states.get(root);
 const rig=root?.userData?.userRig;if(!rig)return null;
 const shell=rig.parts.find(p=>p.mesh.name==='helmet_astronaut_0')?.mesh,visor=rig.parts.find(p=>p.mesh.name==='_')?.mesh;
 if(!shell||!visor)return null;
 // Source author supplied the exterior paint/helmet, not a separate liner.
 // Present its *same* indexed surface and source map as matte inner polymer
 // only while seen from within. The source exterior materials are restored
 // verbatim on third-person view; no added helmet or painted screen overlay.
 const liner=shell.material.clone();liner.name='Antropik source helmet / game-only matte inner surface';liner.side=T.DoubleSide;liner.color.set(0x464c50);liner.roughness=.91;liner.metalness=0;liner.emissive?.set(0);liner.emissiveIntensity=0;
 const glazing=new T.MeshPhysicalMaterial({name:'Antropik actual curved visor / interior glass',color:0x9bb5c2,metalness:.05,roughness:.14,clearcoat:.75,clearcoatRoughness:.12,transparent:true,opacity:.072,depthWrite:false,side:T.DoubleSide});glazing.userData.cpuGlass=true;
 const jacket=rig.parts.find(p=>p.mesh.name==='jacket_astronaut_0'),jacketOriginal=jacket?.mesh.geometry.index.array.slice(),collarTriangles=[];
 // Author rig joints 17–22 are the upper-torso/neck path; all arm/finger
 // chains are distinct. Limit the reversible aperture to those source
 // upper-torso triangles, never sleeves/hands or legs.
 if(jacketOriginal){const upper=v=>{if(jacket.rest[v*3+1]<1.32)return false;let torso=0;for(let k=0;k<4;k++){const j=jacket.joints[v*4+k];if(j>=17&&j<=22)torso+=jacket.weights[v*4+k];}return torso>.80;};for(let i=0;i<jacketOriginal.length;i+=3)if(upper(jacketOriginal[i])&&upper(jacketOriginal[i+1])&&upper(jacketOriginal[i+2]))collarTriangles.push(i);}
 const s={jacket,jacketOriginal,collarTriangles,bodyCut:false,shell,visor,originalShell:shell.material,originalVisor:visor.material,liner,glazing,active:false,bounds:rig.parts.map(p=>({mesh:p.mesh,sphere:p.mesh.geometry.boundingSphere?.clone()})),shellOriginal:shell.geometry.index.array.slice(),shellP:shell.position.clone(),shellQ:shell.quaternion.clone(),visorP:visor.position.clone(),visorQ:visor.quaternion.clone(),cut:false,camera:null};states.set(root,s);return s;
}
function restoreCut(s){if(!s.cut)return;s.shell.geometry.index.array.set(s.shellOriginal);s.shell.geometry.index.needsUpdate=true;s.cut=false;}
function cutaway(s,eye,dir){
 // Keep full source shell for normal gaze. If an extreme head/body mismatch would occlude the central gaze,
 // reveal only a cone of the *actual* obstructing shell. The original index is restored on camera switch.
 const pos=s.shell.geometry.attributes.position,ix=s.shell.geometry.index.array;
 // Three raycasting needs world coordinates, so the caller passes local eye/dir and the aperture test uses
 // the exact local mesh triangles. CPU/GPU receive identical indexed triangle changes.
 const threshold=dir.y<-.55?.79:.90;let changed=false;
 for(let i=0;i<s.shellOriginal.length;i+=3){const a=s.shellOriginal[i],b=s.shellOriginal[i+1],c=s.shellOriginal[i+2],x=(pos.getX(a)+pos.getX(b)+pos.getX(c))/3-eye.x,y=(pos.getY(a)+pos.getY(b)+pos.getY(c))/3-eye.y,z=(pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3-eye.z,len=Math.hypot(x,y,z);const remove=len>.005&&len<.32&&(x*dir.x+y*dir.y+z*dir.z)/len>threshold;ix[i]=a;ix[i+1]=remove?a:b;ix[i+2]=remove?a:c;changed||=remove;}
 s.shell.geometry.index.needsUpdate=true;s.cut=changed;
}
function restoreBodyCut(s){if(!s.bodyCut||!s.jacket)return;s.jacket.mesh.geometry.index.array.set(s.jacketOriginal);s.jacket.mesh.geometry.index.needsUpdate=true;s.bodyCut=false;}
function cutBodyAperture(s,eye,dir){
 // Only near-camera upper torso may obstruct a level rearward gaze.
 // Use the posed actual vertices and same reversible indexed surface in both
 // renderers; no part visibility toggle, material substitution, or skin edit.
 if(!s.jacket)return;const g=s.jacket.mesh.geometry,ix=g.index.array,pos=g.attributes.position.array;
 let changed=false,dirty=false;
 const near=(x,y,z)=>{x-=eye.x;y-=eye.y;z-=eye.z;const d2=x*x+y*y+z*z,d=x*dir.x+y*dir.y+z*dir.z;return d>.005&&d2<.32*.32&&d*d>.26*d2;};
 for(const i of s.collarTriangles){const a=s.jacketOriginal[i],b=s.jacketOriginal[i+1],c=s.jacketOriginal[i+2],A=a*3,B=b*3,C=c*3;
  const remove=near(pos[A],pos[A+1],pos[A+2])||near(pos[B],pos[B+1],pos[B+2])||near(pos[C],pos[C+1],pos[C+2])||near((pos[A]+pos[B]+pos[C])/3,(pos[A+1]+pos[B+1]+pos[C+1])/3,(pos[A+2]+pos[B+2]+pos[C+2])/3);
  const ib=remove?a:b,ic=remove?a:c;if(ix[i+1]!==ib||ix[i+2]!==ic){ix[i+1]=ib;ix[i+2]=ic;dirty=true;}changed||=remove;
 }if(dirty)g.index.needsUpdate=true;s.bodyCut=changed;
}
function cameraNear(camera,active,root=null){
 if(!camera)return;
 const state=camera.userData;
 if(active){
  // Projection near is measured in camera-local units. In Astra the actor
  // is metre-scaled beneath a .001 parent while the camera is in the orbital
  // scene; Surveyor's camera and actor share a metre-scaled cabin. Preserve
  // the exact .016 m physical view clearance in both without accidental clips.
  const actorScale=root?.getWorldScale(new T.Vector3()),cameraScale=camera.getWorldScale(new T.Vector3()),ratio=actorScale&&cameraScale.x>1e-12?Math.abs(actorScale.x/cameraScale.x):1,near=Math.abs(ratio-1)<1e-12?NEAR:NEAR*ratio;
  if(state.astraHelmetPriorNear===undefined||camera.near!==state.astraHelmetAppliedNear)state.astraHelmetPriorNear=camera.near;
  state.astraHelmetAppliedNear=near;if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix();}
 }else if(state.astraHelmetPriorNear!==undefined){
  if(camera.near===state.astraHelmetAppliedNear){camera.near=state.astraHelmetPriorNear;camera.updateProjectionMatrix();}
  delete state.astraHelmetPriorNear;delete state.astraHelmetAppliedNear;
 }
}
export function applyAstronautFPP({root,camera,enabled=true,allowCutaway=false,allowBodyAperture=false}={}){
 if(!root||enabled&&!camera)return false;const s=enabled?get(root):states.get(root);
 if(!s){if(!enabled)cameraNear(camera,false);return false;}
 if(!enabled){if(s.active){restoreCut(s);restoreBodyCut(s);s.shell.material=s.originalShell;s.visor.material=s.originalVisor;s.shell.position.copy(s.shellP);s.shell.quaternion.copy(s.shellQ);s.visor.position.copy(s.visorP);s.visor.quaternion.copy(s.visorQ);for(const e of s.bounds)e.mesh.geometry.boundingSphere=e.sphere?.clone()||null;s.active=false;}cameraNear(camera,false);if(root.userData.astraFPP)root.userData.astraFPP.active=false;return false;}
 if(!s.active){s.shell.material=s.liner;s.visor.material=s.glazing;for(const e of s.bounds)e.mesh.geometry.boundingSphere=new T.Sphere(new T.Vector3(0,.9,0),1.55);s.active=true;}
 const eye=astronautEyeLocal(root);if(!eye||!eye.toArray().every(Number.isFinite))return false;
 root.updateWorldMatrix(true,true);camera.updateWorldMatrix(true,false);
 const worldForward=camera.getWorldDirection(new T.Vector3()),localForward=worldForward.clone().transformDirection(root.matrixWorld.clone().invert());
 const rig=root.userData.userRig,rest=rig.correction.clone().multiply(rig.restGlobal[HEAD]),posed=rig.correction.clone().multiply(rig.global[HEAD]),delta=posed.multiply(rest.invert()),headForward=new T.Vector3(0,0,1).transformDirection(delta);
 // Keep the supplied physical helmet/visor aperture aligned to the view using a rigid head-only
 // transform about the actual eye. Source body pose and weighted limb geometry remain untouched.
 // This avoids the prone/steep-look camera viewing through opaque shell triangles rather than the visor.
 const aim=new T.Quaternion().setFromUnitVectors(headForward,localForward);
 for(const [mesh,p0,q0] of [[s.shell,s.shellP,s.shellQ],[s.visor,s.visorP,s.visorQ]]){
  mesh.quaternion.copy(aim).multiply(q0);
  mesh.position.copy(p0).sub(eye).applyQuaternion(aim).add(eye);
  mesh.updateMatrix();
 }
 if(allowCutaway&&headForward.dot(localForward)<.60)cutaway(s,eye,localForward);else restoreCut(s);
 if(allowBodyAperture&&localForward.z<.40&&localForward.y>-.30)cutBodyAperture(s,eye,localForward);else restoreBodyCut(s);
 const worldEye=root.localToWorld(eye.clone()),local=camera.parent?camera.parent.worldToLocal(worldEye):worldEye;camera.position.copy(local);cameraNear(camera,true,root);camera.updateMatrixWorld(true);
 root.visible=true;root.userData.astraFPP={active:true,eyeLocal:eye.toArray(),visor:s.visor.name,helmet:s.shell.name,cutaway:s.cut,bodyAperture:s.bodyCut,headAligned:true,source:'Antropik supplied original geometry'};return true;
}
export function releaseAstronautFPP(root,camera){if(!root)return;const s=states.get(root);if(s){applyAstronautFPP({root,camera,enabled:false});s.liner.dispose();s.glazing.dispose();states.delete(root);}if(root.userData.astraFPP)root.userData.astraFPP.active=false;}
