import {decodeSourceArray,queueSourceImage} from './source-array-decode-v151.mjs';
import * as T from '../vendor/three/three.module.min.js';
// Antropik, "astronaut" (source USDZ uploaded by the project owner).
// CC Attribution 4.0: https://sketchfab.com/3d-models/astronaut-482bf87662fd4b378bcb3a2931d59ca3
// 71 original skinning joints, exact source weights and textures, web conversion
// and new original game gait. Source export contains one standing pose, not a walk clip.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),B=decodeSourceArray;
const matrix=v=>new T.Matrix4().fromArray(v);
const sourceMeshes=[()=>import('../assets/models/antropik-astronaut-mesh0-v095.mjs'),()=>import('../assets/models/antropik-astronaut-mesh1-v095.mjs'),()=>import('../assets/models/antropik-astronaut-mesh2-v095.mjs'),()=>import('../assets/models/antropik-astronaut-mesh3-v095.mjs')];
const tex=(url,color)=>queueSourceImage(()=>new Promise((resolve,reject)=>new T.TextureLoader().load(url,t=>{t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;resolve(t);},undefined,reject)));
const axesWorld=[new T.Vector3(1,0,0),new T.Vector3(0,1,0),new T.Vector3(0,0,1)],q=new T.Quaternion(),rot=new T.Matrix4();
function globals(rig,angles,prone=0){
 const {restLocal,restGlobal,local,global,parents,axes}=rig;
 // The source file has independent upper/lower-body roots. Apply one
 // shared game-space posture transform to every root before skinning.
 const pivot=new T.Vector3().setFromMatrixPosition(rig.correction.clone().multiply(restGlobal[0]));
 const tilt=new T.Matrix4().makeTranslation(pivot.x,pivot.y,pivot.z).multiply(new T.Matrix4().makeRotationX(prone*Math.PI/2)).multiply(new T.Matrix4().makeTranslation(-pivot.x,-pivot.y,-pivot.z));
 const rootPose=rig.correctionInverse.clone().multiply(tilt).multiply(rig.correction);
 for(let i=0;i<local.length;i++){
  local[i].copy(restLocal[i]);for(let axis=0;axis<3;axis++){const a=angles[i*3+axis]||0;if(Math.abs(a)>1e-7)local[i].multiply(rot.makeRotationAxis(axes[i][axis],a));}
  global[i].copy(local[i]);if(parents[i]>=0)global[i].premultiply(global[parents[i]]);else global[i].premultiply(rootPose);
 }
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
 const lift=groundContact?-minY:0;
 for(const part of rig.parts){const pos=part.mesh.geometry.attributes.position.array;if(lift)for(let i=1;i<pos.length;i+=3)pos[i]+=lift;part.mesh.geometry.attributes.position.needsUpdate=true;part.mesh.geometry.attributes.normal.needsUpdate=true;}
 rig.bounds={minY:minY+lift,maxY:maxY+lift};return rig.bounds;
}
export async function loadUserAstronaut({software=false}={}){
 const meshReady=Promise.all([import('../assets/models/antropik-astronaut-rig-v095.mjs'),...sourceMeshes.map(f=>f())]);
 const mat=new T.MeshStandardMaterial({color:0xf2f0eb,roughness:.62,metalness:.18,side:software?T.FrontSide:T.DoubleSide});let texture='untextured source';
 const texturesReady=(async()=>{if(typeof Image==='undefined')return;
  const jobs=[import('../assets/models/antropik-astronaut-albedo-v095.mjs').then(m=>tex(m.default,true))];
  if(!software)jobs.push(import('../assets/models/antropik-astronaut-normal-v095.mjs').then(m=>tex(m.default,false)),import('../assets/models/antropik-astronaut-rough-v095.mjs').then(m=>tex(m.default,false)),import('../assets/models/antropik-astronaut-metal-v095.mjs').then(m=>tex(m.default,false)));
  const maps=await Promise.allSettled(jobs);if(maps[0].status!=='fulfilled'){for(const x of maps.slice(1))if(x.status==='fulfilled')x.value.dispose();return;}
  mat.map=maps[0].value;mat.color.set(0xffffff);texture='Antropik source albedo';
  if(!software&&maps.slice(1).every(x=>x.status==='fulfilled')){[mat.normalMap,mat.roughnessMap,mat.metalnessMap]=maps.slice(1).map(x=>x.value);mat.normalScale.set(.85,.85);mat.roughness=mat.metalness=1;}else for(const x of maps.slice(1))if(x.status==='fulfilled')x.value.dispose();
  mat.needsUpdate=true;
 })();
 const [[{default:meta},...mods]]=await Promise.all([meshReady,texturesReady]);
 const root=new T.Group();root.name='Antropik astronaut · credited source rig';const restLocal=meta.restLocal.map(matrix),restGlobal=[],axes=[],restInverseGlobal=[],inverseBind=meta.inverseBind.map(matrix),correction=matrix(meta.correction),parts=[];
 for(let i=0;i<restLocal.length;i++){const g=restLocal[i].clone();if(meta.parents[i]>=0)g.premultiply(restGlobal[meta.parents[i]]);restGlobal.push(g);restInverseGlobal.push(g.clone().invert());q.setFromRotationMatrix(new T.Matrix4().extractRotation(correction.clone().multiply(g))).invert();axes.push(axesWorld.map(axis=>axis.clone().applyQuaternion(q).normalize()));}
 for(const {default:d} of mods){const p=Float32Array.from(B(d.p,Int16Array),v=>v*d.scale),n=Float32Array.from(B(d.n,Int16Array),v=>v/32767),uv=Float32Array.from(B(d.uv,Uint16Array),v=>d.uvMin+v/65535*d.uvRange),i=B(d.i,Uint16Array),j=B(d.j,Uint8Array),raw=B(d.w,Uint16Array),weights=new Float32Array(raw.length);
  for(let k=0;k<raw.length;k+=4){const total=raw[k]+raw[k+1]+raw[k+2]+raw[k+3]||1;for(let l=0;l<4;l++)weights[k+l]=raw[k+l]/total;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p.slice(),3));g.setAttribute('normal',new T.Float32BufferAttribute(n.slice(),3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(i,1));const mesh=new T.Mesh(g,mat);mesh.name=d.name;mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);parts.push({rest:p,normals:n,joints:j,weights,mesh,count:d.vertices});}
 const rig={meta,restLocal,restGlobal,restInverseGlobal,inverseBind,correction,correctionInverse:correction.clone().invert(),parents:meta.parents,axes,global:restLocal.map(()=>new T.Matrix4()),local:restLocal.map(()=>new T.Matrix4()),skin:restLocal.map(()=>new T.Matrix4()),parts,active:0,phase:0,lastKey:'',texture,software,posture:{crouch:0,prone:0,headYaw:0,headPitch:0,raise:0,side:0,reach:0,seat:0}};
 root.userData.userRig=rig;globals(rig,new Float32Array(213));skin(rig,false);
 for(const p of parts)p.mesh.geometry.computeBoundingSphere();return root;
}
export function poseUserAstronaut(root,{strideDistance=0,speed=0,grounded=true,sprint=false,reduced=false,dt=.033,stance='stand',headYaw=0,headPitch=0,gesture='none',seatBlend=0,climbing=false}={}){
 const rig=root?.userData.userRig;if(!rig)return;dt=clamp(dt,.001,.25);const damp=(a,b,rate)=>a+(b-a)*(1-Math.exp(-dt*rate));
 const p=rig.posture;p.crouch=damp(p.crouch,stance==='crouch'?1:0,8);p.prone=damp(p.prone,stance==='prone'?1:0,6);p.headYaw=damp(p.headYaw,clamp(headYaw,-1.05,1.05),12);p.headPitch=damp(p.headPitch,clamp(headPitch,-.46,.46),12);
 p.seat=damp(p.seat,clamp(seatBlend,0,1),11);p.raise=damp(p.raise,gesture==='raise'?1:0,7);p.side=damp(p.side,gesture==='side'?1:0,7);p.reach=damp(p.reach,gesture==='reach'?1:0,10);
 for(const name of Object.keys(p))if(Math.abs(p[name])<.001)p[name]=0;
 const c=p.crouch,pr=p.prone,seated=p.seat,stand=Math.max(0,1-c-pr-seated),crawl=Math.max(0,pr),a=new Float32Array(213),set=(i,x=0,y=0,z=0)=>{a[i*3]=x;a[i*3+1]=y;a[i*3+2]=z;};
 rig.phase+=Math.max(0,strideDistance);const desired=reduced?0:Math.min(1,speed/(stance==='prone'?.45:stance==='crouch'?.75:.85));
 rig.active=damp(rig.active,desired,9);if(desired===0&&rig.active<.002)rig.active=0;const k=rig.active,stride=sprint?1.72:stance==='prone'?.70:stance==='crouch'?.82:climbing?.52:1.20,cycle=rig.phase/stride,leg=[];
 set(1,.15*c+.04*k*stand+.04*seated+.09*k*(climbing?1:0));set(2,.13*c+.02*seated);set(19,.25*c-.07*crawl+.06*seated);
 set(20,-p.headPitch*.30-crawl*.30,p.headYaw*.35);set(21,-p.headPitch*.40-crawl*.29,p.headYaw*.45);set(22,-p.headPitch*.30-crawl*.22,p.headYaw*.20);
 for(let side=0;side<2;side++){
  const phase=((cycle+side*.5)%1+1)%1,stanceFoot=phase<.60,u=stanceFoot?phase/.60:(phase-.60)/.40,fore=stanceFoot?1-2*u:-1+2*u,lift=stanceFoot?.025:.10+.55*Math.sin(u*Math.PI),sign=side===0?1:-1;
  const hip=grounded?(-k*(climbing?.42:sprint?.37:.28)*fore*stand -1.26*c-1.42*seated-.24*c*k*fore-.14*crawl*k*fore):- .15;
  const knee=grounded?(k*lift*stand*(climbing?1.45:1)+1.96*c+1.48*seated+.37*c*k*(lift-.15)+.22*crawl*k*(1+fore)):.28;
  const ankle=grounded?-(hip+knee)*.72:.02;
  const ids=side===0?[5,6,7,8,23,24,25,26,27]:[10,11,12,13,47,48,49,50,51];
  set(ids[0],hip,0,sign*.06*c);set(ids[1],knee*.70);set(ids[2],knee*.30);set(ids[3],ankle);
  const walkArm=k*(sprint?.37:.24)*fore*stand,armUp=-1.85*p.raise*(1-crawl),armsSide=sign*1.20*p.side*(1-crawl),reach=-1.05*p.reach*(1-crawl);
  set(ids[4],-.08*c,0,sign*.05*p.side);set(ids[5],walkArm-.32*c+.16*c*k*fore-.58*seated-2.12*crawl+.28*crawl*k*fore+armUp+reach,0,armsSide);
  set(ids[6],-.08*k*stand-.18*c-.42*crawl-.60*seated-.18*p.raise-.32*p.reach);set(ids[7],-.12*Math.max(0,fore)*k*stand-.10*c-.26*crawl-.20*seated);set(ids[8],.08*crawl);
  leg.push({stance:stanceFoot,phase});
 }
 const key=[...a].map(x=>x.toFixed(3)).join(',')+'/'+grounded+'/'+pr.toFixed(3);if(key===rig.lastKey)return;rig.lastKey=key;globals(rig,a,pr);skin(rig,grounded);rig.gait={active:k,phase:cycle%1,legs:leg,stance,posture:{...p},headYaw:p.headYaw};
}
