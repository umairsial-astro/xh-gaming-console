import * as T from '../vendor/three/three.module.min.js';
import {poseAstraClip} from './antropik-motion-v113.mjs';
import {soleLift} from '../assets/equipment/equipment-sockets-v110.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const IDLE_INPUT=Object.freeze({forward:0,right:0,sprint:false,jump:false,strafe:0});
export function palmPoint(actor){const rig=actor.userData.userRig;const centers=[27,29,36,40,44].map(i=>new T.Vector3().setFromMatrixPosition(rig.correction.clone().multiply(rig.global[i])));const p=centers.slice(1).reduce((a,v)=>a.add(v),new T.Vector3()).multiplyScalar(.25).lerp(centers[0],.15);p.y+=soleLift(T,rig);return p;}
const handCache=new WeakMap;
function handVertices(actor){
 const rig=actor.userData.userRig;let ids=handCache.get(rig);if(!ids){ids=rig.parts.map(p=>{const a=[];for(let v=0;v<p.count;v++)if([0,1,2,3].some(k=>p.weights[v*4+k]>.45&&p.joints[v*4+k]>=27&&p.joints[v*4+k]<=46))a.push(v);return a;});handCache.set(rig,ids);}
 const pts=[];rig.parts.forEach((p,i)=>{for(const v of ids[i])pts.push(new T.Vector3().fromBufferAttribute(p.mesh.geometry.attributes.position,v).applyMatrix4(actor.matrixWorld));});return pts;
}
export function handDistance(actor,object){
 actor.updateWorldMatrix(true,false);object.updateWorldMatrix(true,true);const box=new T.Box3().setFromObject(object),pts=handVertices(actor).filter(v=>box.distanceToPoint(v)<.10);if(!pts.length)return Infinity;const handBox=new T.Box3().setFromPoints(pts).expandByScalar(.04);
 const tris=[];object.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,p=g.attributes.position,ix=g.index;for(let i=0;i<(ix?.count||p.count);i+=3){const a=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,ix?ix.getX(i+k):i+k).applyMatrix4(o.matrixWorld));const b=new T.Box3().setFromPoints(a);if(handBox.intersectsBox(b))tris.push(new T.Triangle(...a));}});
 let d=Infinity;const out=new T.Vector3;for(const p of pts)for(const tri of tris){tri.closestPointToPoint(p,out);d=Math.min(d,p.distanceToSquared(out));if(d<.000001)return Math.sqrt(d);}return Math.sqrt(d);
}
const armCache=new WeakMap,JP=(rig,i)=>new T.Vector3().setFromMatrixPosition(rig.correction.clone().multiply(rig.global[i]));
function turnTree(rig,i,pivot,q){
 const m=new T.Matrix4().makeTranslation(pivot.x,pivot.y,pivot.z).multiply(new T.Matrix4().makeRotationFromQuaternion(q)).multiply(new T.Matrix4().makeTranslation(-pivot.x,-pivot.y,-pivot.z));const src=rig.correctionInverse.clone().multiply(m).multiply(rig.correction);
 for(const j of rig.astraMotion.descendants[i])rig.global[j].premultiply(src);
}
function deformArm(rig,lift){
 let data=armCache.get(rig);if(!data){const ids=new Set(rig.astraMotion.descendants[24]);data={ids,list:rig.parts.map(p=>{const out=[];for(let v=0;v<p.count;v++)if([0,1,2,3].some(k=>p.weights[v*4+k]>0&&ids.has(p.joints[v*4+k])))out.push(v);return out;})};armCache.set(rig,data);}
 for(const i of data.ids)rig.skin[i].copy(rig.correction).multiply(rig.global[i]).multiply(rig.inverseBind[i]);const mats=rig.skin.map(m=>m.elements);
 rig.parts.forEach((p,pi)=>{const a=p.mesh.geometry.attributes.position,b=p.mesh.geometry.attributes.normal;for(const v of data.list[pi]){const i=v*3,x=p.rest[i],y=p.rest[i+1],z=p.rest[i+2],nx=p.normals[i],ny=p.normals[i+1],nz=p.normals[i+2];let px=0,py=0,pz=0,vx=0,vy=0,vz=0;for(let k=0;k<4;k++){const w=p.weights[v*4+k];if(!w)continue;const m=mats[p.joints[v*4+k]];px+=w*(m[0]*x+m[4]*y+m[8]*z+m[12]);py+=w*(m[1]*x+m[5]*y+m[9]*z+m[13]);pz+=w*(m[2]*x+m[6]*y+m[10]*z+m[14]);vx+=w*(m[0]*nx+m[4]*ny+m[8]*nz);vy+=w*(m[1]*nx+m[5]*ny+m[9]*nz);vz+=w*(m[2]*nx+m[6]*ny+m[10]*nz);}const d=Math.hypot(vx,vy,vz)||1;a.setXYZ(v,px,py+lift,pz);b.setXYZ(v,vx/d,vy/d,vz/d);}a.needsUpdate=b.needsUpdate=true;});
}
function nearestSurface(actor,item,p){
 const world=actor.localToWorld(p.clone()),tmp=new T.Vector3(),best=new T.Vector3();let d=Infinity;item.updateWorldMatrix(true,true);
 item.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,a=g.attributes.position,ix=g.index;for(let i=0;i<(ix?.count||a.count);i+=3){const tri=new T.Triangle(...[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(a,ix?ix.getX(i+k):i+k).applyMatrix4(o.matrixWorld)));tri.closestPointToPoint(world,tmp);const q=tmp.distanceToSquared(world);if(q<d){d=q;best.copy(tmp);}}});return Number.isFinite(d)?actor.worldToLocal(best):null;
}
// A shelf grasp may not pass through its actual source rack or another
// visible source supply. Check the physical articulated arm centreline.
export function shelfContactClear(actor,item,fixture){
 if(!fixture)return true;
 actor.updateWorldMatrix(true,false);fixture.updateWorldMatrix(true,true);
 const rig=actor.userData.userRig,lift=soleLift(T,rig),meshes=[];
 function gather(o){if(o===item||o===actor||!o.visible)return;if(o.isMesh)meshes.push(o);for(const c of o.children)gather(c);}
 gather(fixture);
 const points=[24,25,27].map(i=>{const p=JP(rig,i);p.y+=lift;return actor.localToWorld(p);});
 const palm=palmPoint(actor),target=nearestSurface(actor,item,palm);if(!target)return false;
 points.push(actor.localToWorld(palm),actor.localToWorld(target));
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dir=b.clone().sub(a),dist=dir.length();if(dist<=.008)continue;const ray=new T.Raycaster(a,dir.normalize(),.004,dist-.004);if(ray.intersectObjects(meshes,false).length)return false;}
 return true;
}
// Small shelf item: solve anatomically bounded arm to actual source mesh, preserving bone lengths.
function targetArm(actor,item,blend,palmOverride){
 const rig=actor.userData.userRig,lift=soleLift(T,rig),a=JP(rig,24),b=JP(rig,25),c=JP(rig,27),p=palmPoint(actor),surface=palmOverride||nearestSurface(actor,item,p);if(!surface)return;
 const offset=p.clone().sub(c),target=surface.clone().sub(offset),delta=target.sub(c).multiplyScalar(blend).add(c).sub(a),L1=a.distanceTo(b),L2=b.distanceTo(c),D=clamp(delta.length(),Math.abs(L1-L2)+.001,L1+L2-.001);if(delta.lengthSq()<1e-8)return;delta.normalize();
 const end=a.clone().addScaledVector(delta,D);let bend=b.clone().sub(a);bend.addScaledVector(delta,-bend.dot(delta));if(bend.lengthSq()<1e-8)bend.set(0,-1,0);bend.normalize();const d=(L1*L1-L2*L2+D*D)/(2*D),elbow=a.clone().addScaledVector(delta,d).addScaledVector(bend,Math.sqrt(Math.max(0,L1*L1-d*d)));
 const oldQ=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(rig.correction.clone().multiply(rig.global[27])));
 turnTree(rig,24,a,new T.Quaternion().setFromUnitVectors(b.clone().sub(a).normalize(),elbow.clone().sub(a).normalize()));const B=JP(rig,25),C=JP(rig,27);turnTree(rig,25,B,new T.Quaternion().setFromUnitVectors(C.clone().sub(B).normalize(),end.clone().sub(B).normalize()));const now=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(rig.correction.clone().multiply(rig.global[27])));turnTree(rig,27,JP(rig,27),oldQ.multiply(now.invert()));deformArm(rig,lift);
}
// Actual source crate geometry bounds, sampled against the same local terrain used
// by player physics. A level crate rests on the highest support in its footprint.
export function groundClearance(item,height){
 item.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(item);let peak=-Infinity;
 for(let i=0;i<=6;i++)for(let j=0;j<=6;j++){const x=b.min.x+(b.max.x-b.min.x)*i/6,z=b.min.z+(b.max.z-b.min.z)*j/6;peak=Math.max(peak,height(x,z));}
 return b.min.y-peak;
}
export function seatGroundItem(item,height){
 if(!item?.parent||typeof height!=='function')return false;
 const clearance=groundClearance(item,height);if(!Number.isFinite(clearance))return false;
 // Convert the vertical correction into its parent's coordinates, no horizontal move.
 if(Math.abs(clearance-.003)>.0005){const p=item.getWorldPosition(new T.Vector3);p.y+=.003-clearance;item.position.copy(item.parent.worldToLocal(p));item.updateMatrix();}
 return true;
}
export class PickupTransaction{
 constructor(actor,item,{clip='pickup',commit,temporary=false,contactRadius=.15,adaptive=false,groundHeight=null,fixture=null,reachFailure=null}={}){
  if(!actor?.userData.userRig?.astraMotion||!item?.parent||!item.visible)throw Error('source object or motion unavailable');this.actor=actor;this.item=item;this.clip=clip;this.duration=actor.userData.userRig.astraMotion.d.clips[clip].duration;this.commit=commit;this.temporary=temporary;this.contactRadius=contactRadius;this.adaptive=adaptive;this.fixture=fixture;this.reachFailure=reachFailure;this.groundHeight=typeof groundHeight==='function'?groundHeight:null;this.groundLift=!!this.groundHeight;if(this.groundLift)seatGroundItem(item,this.groundHeight);this.time=0;this.phase='reach';this.original={parent:item.parent,position:item.position.clone(),quaternion:item.quaternion.clone(),scale:item.scale.clone(),visible:item.visible};this.minDistance=Infinity;
 }
 advance(dt){this.time=clamp(this.time+clamp(Number(dt)||0,0,.25),0,this.duration);}
 pose(){if(this.phase==='cancelled'||this.phase==='stored')return false;const actor=this.actor,item=this.item;poseAstraClip(actor,this.clip,this.time);actor.userData.motionClip=this.clip;
  if(this.adaptive&&this.phase==='reach'&&this.time>this.duration*.10&&this.time<this.duration*.72){targetArm(actor,item,clamp((this.time/this.duration-.10)/.22,0,1));}
  if(this.adaptive&&this.phase==='carry'&&this.contactPalm){const b=clamp(1-(this.time-this.contactTime)/.42,0,1);if(b>0)targetArm(actor,item,b,this.contactPalm);}
  // The actual 2.6 s source clip lowers its palm until 0.90 s, then remains in a
  // stable grasp pose through 1.65 s before rising. Taking an early touch at
  // .45–.73 s would drag the crate down with the descending hand.
  const hand=palmPoint(actor);
  if(this.phase==='reach'&&this.time>=(this.groundLift?.90:this.duration*.12)&&this.time<=this.duration*.72){
   const d=handDistance(actor,item);this.minDistance=Math.min(this.minDistance,d);
   if(d<=this.contactRadius&&shelfContactClear(actor,item,this.fixture)){actor.updateWorldMatrix(true,false);actor.attach(item);item.updateMatrix();this.offset=item.position.clone().sub(hand);this.contactTime=this.time;this.contactPalm=hand.clone();this.phase='carry';if(this.groundLift){this.lastCarryY=item.getWorldPosition(new T.Vector3).y;this.contactWorldBottom=new T.Box3().setFromObject(item).min.y;}}
  }
  if(this.phase==='carry'){
   item.position.copy(hand).add(this.offset);item.updateMatrix();
   if(this.groundLift){
    let worldY=item.getWorldPosition(new T.Vector3).y,clearance=groundClearance(item,this.groundHeight);
    // Preserve physical contact: solve the source arm upward, never teleport the object
    // independently. Only engage if terrain or unusual frame sampling needs a correction.
    const raise=Math.max(0,this.lastCarryY-worldY,.003-clearance);
    if(raise>.0005){const desired=hand.clone().add(new T.Vector3(0,raise,0));targetArm(actor,item,1,desired);item.position.copy(palmPoint(actor)).add(this.offset);item.updateMatrix();worldY=item.getWorldPosition(new T.Vector3).y;clearance=groundClearance(item,this.groundHeight);}
    this.lastCarryY=Math.max(this.lastCarryY,worldY);this.carryClearance=clearance;
   }
  }
  if(this.time>=this.duration){if(this.phase==='carry'){
    if(this.groundLift){
     // Complete while still physically carried. Hide only on successful transaction, before
     // restoring its transform for state bookkeeping; no visible return-to-ground frame.
     const result=this.commit?.();if(result?.ok){item.visible=false;this.restore(false);this.phase='stored';}else{this.restore();this.phase='cancelled';}return result||{ok:false,message:'Pickup cancelled'};
    }
    this.restore();const result=this.commit?.();this.phase=result?.ok?'stored':'cancelled';return result||{ok:false,message:'Pickup cancelled'};
   }this.cancel();return {ok:false,message:this.reachFailure||'Hand did not reach object. Move closer and retry.'};}
  return null;
 }
 restore(visibility=this.original.visible){const a=this.original;this.item.removeFromParent();a.parent.add(this.item);this.item.position.copy(a.position);this.item.quaternion.copy(a.quaternion);this.item.scale.copy(a.scale);this.item.visible=visibility;this.item.updateMatrix();if(this.temporary)this.item.removeFromParent();}
 cancel(){if(this.phase==='stored'||this.phase==='cancelled')return;this.restore();this.phase='cancelled';}
}
