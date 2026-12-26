import * as T from '../vendor/three/three.module.min.js';
import {socketMatrix,soleLift} from '../assets/equipment/equipment-sockets-v110.mjs';
const fingerRoots=[29,36,40,44,33], fingers=[[29,30,31],[36,37,38],[40,41,42],[44,45,46],[33,34]];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),cache=new WeakMap;
const P=(rig,i)=>new T.Vector3().setFromMatrixPosition(rig.correction.clone().multiply(rig.global[i]));
function turn(rig,i,pivot,q,changed){
 const m=new T.Matrix4().makeTranslation(...pivot.toArray()).multiply(new T.Matrix4().makeRotationFromQuaternion(q)).multiply(new T.Matrix4().makeTranslation(...pivot.clone().negate().toArray()));
 const src=rig.correctionInverse.clone().multiply(m).multiply(rig.correction);
 for(const n of rig.astraMotion.descendants[i]){rig.global[n].premultiply(src);changed.add(n);}
}
function radial(p,c,y){const v=p.clone().sub(c);return v.addScaledVector(y,-v.dot(y));}
function closeDigit(rig,chain,center,axis,radius,normal,changed){
 let direction=0;
 for(let n=0;n<chain.length-1;n++){
  const i=chain[n],p=P(rig,i),q=P(rig,chain[n+1]),old=q.clone().sub(p),v=radial(p,center,axis),d=v.length(),len=old.length();
  if(d<.0001||len<.0001)continue;
  if(!direction){const tangent=axis.clone().cross(v);direction=Math.sign(tangent.dot(old))||Math.sign(tangent.dot(normal))||1;}
  const axial=old.dot(axis)*.25,l=Math.sqrt(Math.max(.000001,len*len-axial*axial)),theta=Math.acos(clamp((d*d+radius*radius-l*l)/(2*d*radius),-1,1));
  const target=center.clone().addScaledVector(axis,p.clone().sub(center).dot(axis)+axial).add(v.normalize().multiplyScalar(radius).applyAxisAngle(axis,direction*theta));
  const next=target.sub(p);if(next.lengthSq()<1e-8)continue;
  turn(rig,i,p,new T.Quaternion().setFromUnitVectors(old.normalize(),next.normalize()),changed);
 }
}
function skinHand(rig,changed,lift){
 let list=cache.get(rig);
 if(!list){const all=new Set(fingerRoots.flatMap(i=>rig.astraMotion.descendants[i]));list=rig.parts.map(part=>{let a=[];for(let v=0;v<part.count;v++)for(let k=0;k<4;k++)if(part.weights[v*4+k]>0&&all.has(part.joints[v*4+k])){a.push(v);break;}return a;});cache.set(rig,list);}
 for(const i of changed)rig.skin[i].copy(rig.correction).multiply(rig.global[i]).multiply(rig.inverseBind[i]);
 const mats=rig.skin.map(m=>m.elements);
 rig.parts.forEach((part,j)=>{const {rest,normals,joints,weights,mesh}=part,pa=mesh.geometry.attributes.position,na=mesh.geometry.attributes.normal;
 for(const v of list[j]){const i=v*3,x=rest[i],y=rest[i+1],z=rest[i+2],nx=normals[i],ny=normals[i+1],nz=normals[i+2];let px=0,py=0,pz=0,vx=0,vy=0,vz=0;
 for(let k=0;k<4;k++){const w=weights[v*4+k];if(!w)continue;const m=mats[joints[v*4+k]];px+=w*(m[0]*x+m[4]*y+m[8]*z+m[12]);py+=w*(m[1]*x+m[5]*y+m[9]*z+m[13]);pz+=w*(m[2]*x+m[6]*y+m[10]*z+m[14]);vx+=w*(m[0]*nx+m[4]*ny+m[8]*nz);vy+=w*(m[1]*nx+m[5]*ny+m[9]*nz);vz+=w*(m[2]*nx+m[6]*ny+m[10]*nz);}
 const d=Math.hypot(vx,vy,vz)||1;pa.setXYZ(v,px,py+lift,pz);na.setXYZ(v,vx/d,vy/d,vz/d);}
 pa.needsUpdate=na.needsUpdate=true;});
}
// Scene local body pose is already sampled. Cylinder centered in palm, not wrist-side.
export function gripSourceScanner(scanner,actor){
 const rig=actor?.userData.userRig,marker=scanner?.userData.equipment?.meta?.markers?.GRIP;
 if(!rig?.astraMotion||!marker)return false;
 const lift=soleLift(T,rig);
 const wrist=P(rig,27),ku=[29,36,40,44].map(i=>P(rig,i)),avg=ku.reduce((a,b)=>a.add(b),new T.Vector3()).multiplyScalar(.25);
 const y=ku[0].clone().sub(ku[3]).normalize(),along=avg.clone().sub(wrist).normalize();
 const inward=y.clone().cross(along).normalize();
 // Thumb is the original rig's reliable palm-side reference, independent of actor/camera yaw.
 if(inward.dot(P(rig,34).sub(avg))<0)inward.negate();
 const center=avg.clone().addScaledVector(inward,.049).addScaledVector(along,.005);
 const z=inward.clone().addScaledVector(y,-inward.dot(y)).normalize(),x=y.clone().cross(z).normalize();z.copy(x).cross(y).normalize();
 const changed=new Set;for(const chain of fingers)closeDigit(rig,chain,center,y,.049,inward,changed);
 skinHand(rig,changed,lift);
 if(scanner.parent!==actor)actor.add(scanner);
 const target=new T.Matrix4().makeBasis(x,y,z).setPosition(center.clone().add(new T.Vector3(0,lift,0)));
 target.multiply(socketMatrix(T,marker).invert()).decompose(scanner.position,scanner.quaternion,scanner.scale);scanner.updateMatrix();
 scanner.userData.sourceGrip={center:center.toArray(),axis:y.toArray(),radius:.049,fingers:changed.size};return true;
}
