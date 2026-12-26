import * as T from '../vendor/three/three.module.min.js';
// Antropik, "astronaut" (source USDZ uploaded by the project owner).
// CC Attribution 4.0: https://sketchfab.com/3d-models/astronaut-482bf87662fd4b378bcb3a2931d59ca3
// 71 original skinning joints, exact source weights and textures, web conversion
// and new original game gait. Source export contains one standing pose, not a walk clip.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),B=(s,Type)=>new Type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
const matrix=v=>new T.Matrix4().fromArray(v);
const sourceMeshes=[()=>import('../assets/models/antropik-astronaut-mesh0-v095.mjs'),()=>import('../assets/models/antropik-astronaut-mesh1-v095.mjs'),()=>import('../assets/models/antropik-astronaut-mesh2-v095.mjs'),()=>import('../assets/models/antropik-astronaut-mesh3-v095.mjs')];
const tex=(url,color)=>new Promise((resolve,reject)=>new T.TextureLoader().load(url,t=>{t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;resolve(t);},undefined,reject));
const axis=new T.Vector3(1,0,0),q=new T.Quaternion(),rot=new T.Matrix4();
function globals(rig,angles){
 const {restLocal,restGlobal,local,global,parents,axes}=rig;
 for(let i=0;i<local.length;i++){
  local[i].copy(restLocal[i]);const a=angles[i]||0;if(Math.abs(a)>1e-7)local[i].multiply(rot.makeRotationAxis(axes[i],a));
  global[i].copy(local[i]);if(parents[i]>=0)global[i].premultiply(global[parents[i]]);
 }
 // Source foot controller roots have independent weights. Follow their
 // corresponding ankle's actual joint transform so soles do not tear apart.
 for(const [controller,ankle] of [[15,13],[16,8]])global[controller].copy(global[ankle]).multiply(rig.restInverseGlobal[ankle]).multiply(restGlobal[controller]);
 for(let i=0;i<global.length;i++)rig.skin[i].copy(rig.correction).multiply(global[i]).multiply(rig.inverseBind[i]);
}
function skin(rig,groundContact=false){
 const mats=rig.skin.map(m=>m.elements);let minY=Infinity,maxY=-Infinity;
 for(const part of rig.parts){
  const {rest,normals,joints,weights,mesh}=part,pos=mesh.geometry.attributes.position.array,norm=mesh.geometry.attributes.normal.array;
  for(let v=0,i=0;v<part.count;v++,i+=3){
   const x=rest[i],y=rest[i+1],z=rest[i+2],nx=normals[i],ny=normals[i+1],nz=normals[i+2],o=v*4;let px=0,py=0,pz=0,vx=0,vy=0,vz=0;
   for(let k=0;k<4;k++){const w=weights[o+k];if(w<=0)continue;const m=mats[joints[o+k]];
    px+=w*(m[0]*x+m[4]*y+m[8]*z+m[12]);py+=w*(m[1]*x+m[5]*y+m[9]*z+m[13]);pz+=w*(m[2]*x+m[6]*y+m[10]*z+m[14]);
    vx+=w*(m[0]*nx+m[4]*ny+m[8]*nz);vy+=w*(m[1]*nx+m[5]*ny+m[9]*nz);vz+=w*(m[2]*nx+m[6]*ny+m[10]*nz);
   }pos[i]=px;pos[i+1]=py;pos[i+2]=pz;minY=Math.min(minY,py);maxY=Math.max(maxY,py);const d=Math.hypot(vx,vy,vz)||1;norm[i]=vx/d;norm[i+1]=vy/d;norm[i+2]=vz/d;
  }
 }
 // The entire character is translated as one stable articulated skeleton.
 // At least one stance sole contacts the ground; no flattened vertex feet.
 const lift=groundContact?clamp(-minY,-.12,.12):0;
 for(const part of rig.parts){const pos=part.mesh.geometry.attributes.position.array;if(lift)for(let i=1;i<pos.length;i+=3)pos[i]+=lift;part.mesh.geometry.attributes.position.needsUpdate=true;part.mesh.geometry.attributes.normal.needsUpdate=true;}
 rig.bounds={minY:minY+lift,maxY:maxY+lift};return rig.bounds;
}
export async function loadUserAstronaut({software=false}={}){
 const [{default:meta},...mods]=await Promise.all([import('../assets/models/antropik-astronaut-rig-v095.mjs'),...sourceMeshes.map(f=>f())]);
 const mat=new T.MeshStandardMaterial({color:0xf2f0eb,roughness:.62,metalness:.18,side:T.DoubleSide});let texture='untextured source';
 if(typeof Image!=='undefined'){try{const a=(await import('../assets/models/antropik-astronaut-albedo-v095.mjs')).default;mat.map=await tex(a,true);mat.color.set(0xffffff);texture='Antropik source albedo';if(!software){const [n,r,m]=await Promise.all([import('../assets/models/antropik-astronaut-normal-v095.mjs'),import('../assets/models/antropik-astronaut-rough-v095.mjs'),import('../assets/models/antropik-astronaut-metal-v095.mjs')]);const [nm,rm,mm]=await Promise.all([tex(n.default,false),tex(r.default,false),tex(m.default,false)]);mat.normalMap=nm;mat.roughnessMap=rm;mat.metalnessMap=mm;mat.normalScale.set(.85,.85);mat.roughness=1;mat.metalness=1;}mat.needsUpdate=true;}catch{}}
 const root=new T.Group();root.name='Antropik astronaut · credited source rig';const restLocal=meta.restLocal.map(matrix),restGlobal=[],axes=[],restInverseGlobal=[],inverseBind=meta.inverseBind.map(matrix),correction=matrix(meta.correction),parts=[];
 for(let i=0;i<restLocal.length;i++){const g=restLocal[i].clone();if(meta.parents[i]>=0)g.premultiply(restGlobal[meta.parents[i]]);restGlobal.push(g);restInverseGlobal.push(g.clone().invert());q.setFromRotationMatrix(new T.Matrix4().extractRotation(g)).invert();axes.push(axis.clone().applyQuaternion(q).normalize());}
 for(const {default:d} of mods){const p=Float32Array.from(B(d.p,Int16Array),v=>v*d.scale),n=Float32Array.from(B(d.n,Int16Array),v=>v/32767),uv=Float32Array.from(B(d.uv,Uint16Array),v=>d.uvMin+v/65535*d.uvRange),i=B(d.i,Uint16Array),j=B(d.j,Uint8Array),raw=B(d.w,Uint16Array),weights=new Float32Array(raw.length);
  for(let k=0;k<raw.length;k+=4){const total=raw[k]+raw[k+1]+raw[k+2]+raw[k+3]||1;for(let l=0;l<4;l++)weights[k+l]=raw[k+l]/total;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p.slice(),3));g.setAttribute('normal',new T.Float32BufferAttribute(n.slice(),3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(i,1));const mesh=new T.Mesh(g,mat);mesh.name=d.name;mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);parts.push({rest:p,normals:n,joints:j,weights,mesh,count:d.vertices});}
 const rig={meta,restLocal,restGlobal,restInverseGlobal,inverseBind,correction,parents:meta.parents,axes,global:restLocal.map(()=>new T.Matrix4()),local:restLocal.map(()=>new T.Matrix4()),skin:restLocal.map(()=>new T.Matrix4()),parts,active:0,phase:0,lastKey:'',texture,software};
 root.userData.userRig=rig;globals(rig,new Float32Array(71));skin(rig,false);
 for(const p of parts)p.mesh.geometry.computeBoundingSphere();return root;
}
export function poseUserAstronaut(root,{strideDistance=0,speed=0,grounded=true,sprint=false,reduced=false,dt=.033}={}){
 const rig=root?.userData.userRig;if(!rig)return;rig.phase+=Math.max(0,strideDistance);const desired=reduced?0:Math.min(1,speed/.85);rig.active+=(desired-rig.active)*Math.min(1,Math.max(.01,dt)*8);if(desired===0&&rig.active<.002)rig.active=0;const k=rig.active,cycle=rig.phase/(sprint?1.72:1.20),angles=new Float32Array(71),leg=[];
 for(let side=0;side<2;side++){const p=((cycle+side*.5)%1+1)%1,stance=p<.60,u=stance?p/.60:(p-.60)/.40,fore=stance?1-2*u:-1+2*u,flex=stance?.025:(.10+.55*Math.sin(u*Math.PI)),hip=grounded?-k*(sprint?.38:.27)*fore:-.12,knee=grounded?k*flex*(sprint?1.2:1):.23,ankle=grounded?-(hip+knee)*.72:.02;
  const ids=side===0?[5,6,7,8,24,26]:[10,11,12,13,48,50];angles[ids[0]]=hip;angles[ids[1]]=knee*.70;angles[ids[2]]=knee*.30;angles[ids[3]]=ankle;angles[ids[4]]=k*(sprint?.37:.23)*fore;angles[ids[5]]=-k*(sprint?.19:.10)*Math.max(0,fore);leg.push({stance,phase:p});
 }
 // Small synchronized shoulder/torso sway; no artificial neck tuck.
 const key=[...angles].map(a=>a.toFixed(3)).join(',')+'/'+grounded;if(key===rig.lastKey)return;rig.lastKey=key;globals(rig,angles);skin(rig,grounded);rig.gait={active:k,phase:cycle%1,legs:leg};
}
