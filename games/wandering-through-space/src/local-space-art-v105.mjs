import * as T from '../vendor/three/three.module.min.js';
import {LOCAL_SPACE,isLocalSpace} from './local-space-state-v105.mjs';
const TAU=Math.PI*2,R=100,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const abs=Math.abs;
function hash(x,y,z){return ((Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453)%1+1)%1;}
function smooth(t){return t*t*(3-2*t);}
function noise(v,scale){const x=v.x*scale,y=v.y*scale,z=v.z*scale,ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z),fx=smooth(x-ix),fy=smooth(y-iy),fz=smooth(z-iz),mix=(a,b,t)=>a+(b-a)*t;
 return mix(mix(mix(hash(ix,iy,iz),hash(ix+1,iy,iz),fx),mix(hash(ix,iy+1,iz),hash(ix+1,iy+1,iz),fx),fy),
 mix(mix(hash(ix,iy,iz+1),hash(ix+1,iy,iz+1),fx),mix(hash(ix,iy+1,iz+1),hash(ix+1,iy+1,iz+1),fx),fy),fz);
}
function makeWorld(software,quality){
 const lo=software||quality==='low',geo=new T.SphereGeometry(R,lo?104:144,lo?64:80),pos=geo.attributes.position,p=new T.Vector3(),normal=new T.Vector3();
 for(let i=0;i<pos.count;i++){
  p.fromBufferAttribute(pos,i).normalize();const wide=noise(p,3.8),med=noise(p,12.8),fine=noise(p,40),v=wide*.56+med*.30+fine*.14;
  const ridge=Math.pow(abs(2*med-1),4)*.20,fluvial=Math.pow(abs(2*wide-1),2)*.23,relief=((v-.48)*.19+ridge*.048-fluvial*.03);
  normal.copy(p).multiplyScalar(R+relief);pos.setXYZ(i,normal.x,normal.y,normal.z);
 }
 geo.computeVertexNormals();geo.computeBoundingSphere();
 const W=lo?512:1024,H=W/2,data=new Uint8Array(W*H*4),craters=[];
 for(let i=0;i<24;i++){const z=hash(i,8,3)*2-1,t=hash(i,9,5)*TAU,f=Math.sqrt(1-z*z);craters.push({v:new T.Vector3(f*Math.cos(t),z,f*Math.sin(t)),r:.02+hash(i,7,2)*.17});}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  // Three SphereGeometry uses +Z at u=.25; DataTexture has unflipped row origin.
  const theta=(y+.5)/H*Math.PI,phi=(x+.5)/W*TAU,sin=Math.sin(theta);
  p.set(-Math.cos(phi)*sin,-Math.cos(theta),Math.sin(phi)*sin);
  const n=noise(p,4.1)*.55+noise(p,15.2)*.25+noise(p,55)*.14+noise(p,150)*.06;
  let shade=clamp((n-.24)*1.7,0,1),cr=0;
  for(const c of craters){const chord2=2-2*p.dot(c.v),r2=c.r*c.r;if(chord2<r2*1.7){const q=Math.sqrt(Math.max(0,chord2))/c.r;cr+=.18*Math.exp(-((q-.96)**2)/.016)-.13*Math.exp(-(q*q)/.17);}}
  shade=clamp(shade+cr,0,1);const mineral=clamp((noise(p,26)-.35)*.55,0,.35),i=(y*W+x)*4;
  data[i]=Math.round(83+shade*110+mineral*10);data[i+1]=Math.round(78+shade*99-mineral*5);data[i+2]=Math.round(72+shade*86-mineral*9);data[i+3]=255;
 }
 const map=new T.DataTexture(data,W,H,T.RGBAFormat);map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
 const mat=new T.MeshStandardMaterial({map,roughness:1,metalness:0});
 const mesh=new T.Mesh(geo,mat);mesh.name='Fictional unidentified world — illustrative globe';return mesh;
}
export function makeStars(software,{upperOnly=false}={}){
 const p=[],c=[],u=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),color=new T.Color();let seed=92;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<(software?380:680);i++){
  const h=random()*2-1,az=random()*TAU,l=Math.sqrt(1-h*h),dist=480;
  u.set(l*Math.cos(az),h,l*Math.sin(az));a.crossVectors(u,new T.Vector3(0,1,0)).normalize();if(a.lengthSq()<.1)a.set(1,0,0);b.crossVectors(u,a).normalize();
  const r=(.36+Math.pow(random(),5)*.65)*(software?1.4:1),v=u.clone().multiplyScalar(dist),q1=v.clone().addScaledVector(a,r).addScaledVector(b,-r),q2=v.clone().addScaledVector(a,-r).addScaledVector(b,-r),q3=v.clone().addScaledVector(b,r*1.5);
  const bright=.48+Math.pow(random(),3)*.52;color.setRGB(bright,bright*.97,bright*(.91+random()*.09));
  if(upperOnly&&h<.02)continue;for(const q of [q1,q2,q3]){p.push(q.x,q.y,q.z);c.push(color.r,color.g,color.b);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));
 const s=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,depthWrite:false}));s.name='Fictional field stars';s.renderOrder=-10;return s;
}
export function makeLocalOrbitView({software=false,quality='balanced'}={}){
 const scene=new T.Scene(),black=new T.Color(0x010204);scene.background=black;
 scene.userData.sky={zenith:black,horizon:black,ground:black,day:1,direction:new T.Vector3(-.6,.3,.5).normalize()};
 const world=makeWorld(software,quality);scene.add(world,makeStars(software));const limb=new T.Mesh(new T.SphereGeometry(R+.13,software?80:112,software?48:70),new T.MeshBasicMaterial({color:0xb3baad,transparent:true,opacity:.19,side:T.BackSide,depthWrite:false}));limb.name='Illustrative thin atmospheric rim';scene.add(limb);
 const sunPosition=new T.Vector3(-200,95,170).normalize(),sun=new T.DirectionalLight(0xffeed4,2.5);sun.position.copy(sunPosition).multiplyScalar(300);scene.userData.sunDirection=sunPosition;scene.userData.sky.direction.copy(sunPosition);scene.add(sun,new T.AmbientLight(0x88929a,.17));
 const sunDisc=new T.Mesh(new T.SphereGeometry(1.2,12,8),new T.MeshBasicMaterial({color:0xfff5d9}));sunDisc.position.copy(sunPosition).multiplyScalar(420);sunDisc.name='Illustrative local stellar light';scene.add(sunDisc);
 const shipAnchor=new T.Group();shipAnchor.name='Optional Surveyor source asset — visual enlargement only';scene.add(shipAnchor);
 return {scene,world,shipAnchor,sun,sunPosition,visualRadius:R};
}
// Attach a deep clone of the loaded source model. Geometry/material/texture
// objects remain shared with the source (DO NOT dispose them from this view).
export function attachOrbitModel(view,source){
 if(!view?.shipAnchor||!source)return false;
 // Copy only meshes and transform nodes; actual source userData may contain
 // functions and cyclic mesh references. Skip local thruster/smoke effects.
 const copy=(node,root=false)=>{
  if(!root&&(/plume|smoke|dust|emissive plume|motes|thruster|exhaust/i.test(node.name||'')||!node.visible))return null;
  const target=node.isMesh?new T.Mesh(node.geometry,node.material):new T.Group();
  if(!root){target.position.copy(node.position);target.quaternion.copy(node.quaternion);target.scale.copy(node.scale);}
  else target.scale.copy(node.scale);
  target.name=node.name;for(const child of node.children){const next=copy(child);if(next)target.add(next);}
  return target;
 };
 const clone=copy(source,true);if(!clone)return false;
 clone.updateMatrixWorld(true);const box=new T.Box3().setFromObject(clone),size=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3()),extent=Math.max(size.x,size.y,size.z);
 if(!Number.isFinite(extent)||extent<=0)return false;
 view.shipAnchor.clear();clone.position.sub(c);const wrapper=new T.Group();wrapper.add(clone);wrapper.scale.setScalar(9.0/extent);view.shipAnchor.add(wrapper);return true;
}
export function frameLocalOrbit(view,m,camera,settings={}){
 if(!view||!isLocalSpace(m)||!camera)return false;
 const s=m.spaceTravel,a=s.angleRad,reduce=settings.reducedMotion===true,exterior=settings.camera!=='first-person';
 // Legitimate rendered scale is illustrative. Ascent camera scales smoothly
 // from near-ground horizon to orbital staging, without pretending real physics.
 const physical=s.altitudeM/LOCAL_SPACE.bodyRadiusM,displayAlt=Math.max(1.1,R*physical),r=R+displayAlt;
 const radial=new T.Vector3(Math.sin(a),0,Math.cos(a)),tangent=new T.Vector3(Math.cos(a),0,-Math.sin(a)),up=new T.Vector3(0,1,0);
 const pos=radial.clone().multiplyScalar(r),forward=tangent.clone(),look=forward.clone().multiplyScalar(Math.cos(s.lookYaw)).addScaledVector(radial,Math.sin(s.lookYaw));
 look.multiplyScalar(Math.cos(s.lookPitch)).addScaledVector(up,Math.sin(s.lookPitch)).normalize();
 const inward=s.phase==='orbit'?.30:.52,desiredDir=look.clone().addScaledVector(radial,-inward).addScaledVector(up,-.14).normalize();
 const orientation=new T.Matrix4().lookAt(pos,pos.clone().add(tangent),radial);view.shipAnchor.position.copy(pos);view.shipAnchor.quaternion.setFromRotationMatrix(orientation);view.shipAnchor.visible=exterior;view.shipAnchor.scale.setScalar(exterior?1:.16);
 camera.near=.03;camera.far=700;camera.fov=exterior?64:72;
 if(exterior){
  camera.position.copy(pos).addScaledVector(tangent,-40*Math.cos(s.lookYaw)).addScaledVector(radial,83).addScaledVector(up,12+55*s.lookPitch);camera.up.copy(up);
  camera.lookAt(pos.clone().addScaledVector(radial,-57).addScaledVector(tangent,35*Math.sin(s.lookYaw)).addScaledVector(up,25*s.lookPitch));
 }else{
  camera.position.copy(pos).addScaledVector(radial,.25).addScaledVector(tangent,.55);camera.up.copy(radial);camera.lookAt(camera.position.clone().add(desiredDir));
 }
 camera.updateProjectionMatrix();camera.updateMatrixWorld(true);view.world.updateMatrixWorld(true);return true;
}
export function releaseLocalOrbit(view,camera){
 if(!view)return;
 view.shipAnchor.clear();view.shipAnchor.removeFromParent();
 // Dispose only owned scene meshes, not the shared source ship model clone.
 view.scene.traverse(o=>{if(o.isMesh){o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else {o.material?.map?.dispose();o.material?.dispose();}}});view.scene.clear();
 if(camera){camera.up.set(0,1,0);camera.near=.08;camera.far=190;camera.fov=69;camera.updateProjectionMatrix();}
}
