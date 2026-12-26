// The source Surveyor has a recessed exterior hatch well. Its original inner
// panels extend into the separately modelled pressurized deck. For the
// independent docked cabin view only, clip these EXACT fixed access meshes at
// the physical hull-space threshold (+1.50m). Keep the exterior aperture/sill,
// hinged door, stair recess and all deployable stairs intact. Outside the
// cabin the complete original fixed geometry is restored.
import * as T from '../vendor/three/three.module.min.js';
export const CABIN_THRESHOLD_X=1.50;
const EPS=1e-7;
export function clipExteriorAccessGeometry(g,threshold=CABIN_THRESHOLD_X){
 const attrs=Object.entries(g.attributes),position=g.attributes.position,ind=g.index,count=ind?ind.count:position.count,output=attrs.map(()=>[]);
 const vertex=id=>attrs.map(([,a])=>Array.from({length:a.itemSize},(_,j)=>a.array[id*a.itemSize+j]));
 const pi=attrs.findIndex(([name])=>name==='position'),ni=attrs.findIndex(([name])=>name==='normal');
 const inside=v=>v[pi][0]>=threshold-EPS;
 function join(a,b){const dx=b[pi][0]-a[pi][0],t=Math.abs(dx)<EPS?0:(threshold-a[pi][0])/dx;const o=a.map((v,i)=>v.map((x,j)=>x+(b[i][j]-x)*t));o[pi][0]=threshold;if(ni>=0){const n=o[ni],len=Math.hypot(...n);if(len>EPS)for(let i=0;i<n.length;i++)n[i]/=len;}return o;}
 for(let i=0;i<count;i+=3){const src=[vertex(ind?ind.getX(i):i),vertex(ind?ind.getX(i+1):i+1),vertex(ind?ind.getX(i+2):i+2)],poly=[];let a=src[2];for(const b of src){const ia=inside(a),ib=inside(b);if(ia!==ib)poly.push(join(a,b));if(ib)poly.push(b);a=b;}
  for(let j=1;j+1<poly.length;j++){const A=poly[0][pi],B=poly[j][pi],C=poly[j+1][pi],u=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],v=[C[0]-A[0],C[1]-A[1],C[2]-A[2]],area=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]);if(area<EPS*EPS)continue;for(const p of [poly[0],poly[j],poly[j+1]])for(let k=0;k<attrs.length;k++)output[k].push(...p[k]);}
 }
 const trimmed=new T.BufferGeometry();for(let i=0;i<attrs.length;i++){const [name,attr]=attrs[i];trimmed.setAttribute(name,new T.Float32BufferAttribute(output[i],attr.itemSize,attr.normalized));}trimmed.computeBoundingSphere();trimmed.computeBoundingBox();return trimmed;
}
export function setDockAccessClearance(access,inside){
 if(!access?.fixed)return false;
 if(!access.cabinClearance){const pieces=[];access.fixed.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes.position)return;
  // Authored fixed pieces are already supplied in the source root coordinate
  // frame. Do not apply an unrelated generic hull/room visibility rule.
  const original=o.geometry,trimmed=clipExteriorAccessGeometry(original);
  pieces.push({mesh:o,original,trimmed});});
  access.cabinClearance={pieces,inside:null};
 }
 const rec=access.cabinClearance;if(rec.inside===inside)return false;rec.inside=inside;
 for(const {mesh,original,trimmed} of rec.pieces)mesh.geometry=inside?trimmed:original;
 return true;
}
export function releaseDockAccessClearance(root){
 root?.traverse(o=>{const a=o.userData?.jazooneAccess,rec=a?.cabinClearance;if(!rec)return;for(const {mesh,original,trimmed}of rec.pieces){mesh.geometry=original;trimmed.dispose();}delete a.cabinClearance;});
}
