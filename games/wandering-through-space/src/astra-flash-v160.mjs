import * as T from '../vendor/three/three.module.min.js';
// Expanding incandescent fragments. No smoke, airborne sound or pressure wave.
export function clearFlash(rec){
 if(!rec.flash)return;
 rec.flash.removeFromParent();rec.flash.geometry.dispose();rec.flash.material.dispose();rec.flash=null;
}
export function frameFlash(rec,scene,q){
 const hit=q.burst;
 if(!hit||hit.age>=1||!Array.isArray(hit.center)){clearFlash(rec);return;}
 if(!rec.flash){
  const g=new T.BufferGeometry(),p=new T.Float32BufferAttribute(new Float32Array(64*9),3);
  g.setAttribute('position',p);g.setIndex(Array.from({length:192},(_,i)=>i));
  rec.flash=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
  rec.flash.frustumCulled=false;scene.add(rec.flash);
 }
 const f=rec.flash,t=hit.age,p=f.geometry.attributes.position,k=Math.min(3,.65+Math.sqrt(hit.heat/1e9));
 f.position.set(...hit.center.map((x,i)=>(x-q.positionM[i])*.001));
 f.material.opacity=Math.pow(1-t,2);f.material.color.setRGB(1,.18+.8*Math.exp(-t*6),.55*Math.exp(-t*10));
 for(let i=0;i<64;i++){
  const az=i*2.399963,z=(i+.5)/32-1,r=Math.sqrt(1-z*z);
  const dx=r*Math.cos(az),dy=r*Math.sin(az),d=k*(.0005+t*(.007+.00031*(i%31))),w=k*(.00012+.00085*Math.exp(-15*t));
  p.setXYZ(3*i,dx*d,dy*d,z*d);
  p.setXYZ(3*i+1,dx*d*.83+w,dy*d*.83-w,z*d*.83);
  p.setXYZ(3*i+2,dx*d*.8,dy*d*.8+w,z*d*.8+w);
 }
 p.needsUpdate=true;
}
