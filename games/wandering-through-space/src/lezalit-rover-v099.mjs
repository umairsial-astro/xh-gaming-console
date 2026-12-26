import {decodeSourceArray,queueSourceImage} from './source-array-decode-v151.mjs';
import * as T from '../vendor/three/three.module.min.js';
// User-provided original: Mars Rover 2 by Lezalit, CC BY 4.0.
// Source mesh/UVs preserved and reduced; four authentic wheel centers separated.
// Suspension/steering are fictional visual game articulation, not real engineering.
export const ROVER_SOURCE=Object.freeze({
 creator:'Lezalit',
 title:'Mars Rover 2',
 url:'https://sketchfab.com/3d-models/mars-rover-2-51650fa1c23c48818a05aa1ece9f712e',
 license:'CC BY 4.0',
 lengthM:4.846,widthM:3.520,heightM:2.998,
 // Rover local +Z is windshield/forward. Bounding sphere accommodates rear extremity.
 collisionRadiusM:3.24, wheelRadiusM:.402, wheelbaseM:3.458, trackWidthM:2.716,
 // These are four source tire pivots, not invented wheel locations.
 trackPivots:Object.freeze([[-1.358,1.729],[1.358,1.729],[-1.358,-1.729],[1.358,-1.729]].map(Object.freeze)),
 trackHalfWidthM:.15,cameraLocal:Object.freeze([0,2.15,1.35])
});
const HIGH=[()=>import('../assets/models/lezalit-rover-high-body-v099.mjs'),()=>import('../assets/models/lezalit-rover-high-suspension-v099.mjs'),()=>import('../assets/models/lezalit-rover-high-wheels-v099.mjs')];
const LOW=[()=>import('../assets/models/lezalit-rover-low-body-v099.mjs'),()=>import('../assets/models/lezalit-rover-low-suspension-v099.mjs'),()=>import('../assets/models/lezalit-rover-low-wheels-v099.mjs')];
const TILES={
 base:{albedo:()=>import('../assets/models/lezalit-rover-base-albedo-v099.mjs'),normal:()=>import('../assets/models/lezalit-rover-base-normal-v099.mjs'),orm:()=>import('../assets/models/lezalit-rover-base-orm-v099.mjs'),emissive:()=>import('../assets/models/lezalit-rover-base-emissive-v099.mjs')},
 legs:{albedo:()=>import('../assets/models/lezalit-rover-legs-albedo-v099.mjs'),normal:()=>import('../assets/models/lezalit-rover-legs-normal-v099.mjs'),orm:()=>import('../assets/models/lezalit-rover-legs-orm-v099.mjs'),emissive:()=>import('../assets/models/lezalit-rover-legs-emissive-v099.mjs')}
};
const decode=decodeSourceArray;
const texture=async(fn,color)=>{const {default:url}=await fn();return queueSourceImage(()=>new Promise((ok,fail)=>new T.TextureLoader().load(url,t=>{
 t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;ok(t);
},undefined,fail)));};
async function makeMaterial(key,software){
 const mat=new T.MeshStandardMaterial({color:key==='base'?0xd3b296:0xb0b2b0,roughness:.72,metalness:.22,side:T.DoubleSide});
 if(typeof Image==='undefined')return {mat,textured:false};
 const requests=[texture(TILES[key].albedo,true)];if(!software)requests.push(texture(TILES[key].normal,false),texture(TILES[key].orm,false),texture(TILES[key].emissive,true));
 const loaded=await Promise.allSettled(requests),color=loaded[0].status==='fulfilled';
 if(color){mat.map=loaded[0].value;mat.color.set(0xffffff);}
 if(!color)for(const x of loaded.slice(1))if(x.status==='fulfilled')x.value.dispose();
 if(color&&!software){const settled=loaded.slice(1);
  if(settled[0].status==='fulfilled'){mat.normalMap=settled[0].value;mat.normalScale.set(.75,.75);}
  if(settled[1].status==='fulfilled'){const orm=settled[1].value;mat.aoMap=orm;mat.aoMapIntensity=.85;mat.roughnessMap=orm;mat.metalnessMap=orm;mat.roughness=mat.metalness=1;}
  if(settled[2].status==='fulfilled'){mat.emissiveMap=settled[2].value;mat.emissive.set(0xffffff);mat.emissiveIntensity=.32;}
 }
 mat.needsUpdate=true;return{mat,textured:color};
}
export async function loadLezalitRover({software=false}={}){
 const [assets,base,legs]=await Promise.all([Promise.all((software?LOW:HIGH).map(load=>load())),makeMaterial('base',software),makeMaterial('legs',software)]);
 const root=new T.Group();root.name='Lezalit Mars Rover 2 / fictional crewed research rover';
 const wheelMeshes=[];let triangles=0;
 for(const {default:obj} of assets){
  for(const d of obj.parts){
   const p=Float32Array.from(decode(d.p,Int16Array),v=>v*d.scale),n=Float32Array.from(decode(d.n,Int16Array),v=>v/32767);
   const uv=Float32Array.from(decode(d.uv,Uint16Array),(v,j)=>d.uvMin[j%2]+v/65535*d.uvRange[j%2]);
   const i=decode(d.i,Uint16Array),geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(p,3));geo.setAttribute('normal',new T.BufferAttribute(n,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setAttribute('uv1',new T.BufferAttribute(uv.slice(),2));geo.setIndex(new T.BufferAttribute(i,1));geo.computeBoundingSphere();
   const mesh=new T.Mesh(geo,d.material==='base'?base.mat:legs.mat);mesh.name=d.name;mesh.position.set(...d.pivot);mesh.castShadow=mesh.receiveShadow=true;
   root.add(mesh);triangles+=d.triangles;
   if(d.name.startsWith('wheel-')){mesh.userData.pivot=d.pivot.slice();mesh.userData.axleZ=d.pivot[2];mesh.userData.radiusM=d.radiusM;mesh.userData.measuredGroundContactM=d.measuredGroundContactM;mesh.userData.maxRadialM=d.maxRadialM;wheelMeshes.push(mesh);}
  }
 }
 const linkage=prepareSourceSuspension(root.children.find(o=>o.name==='legs'));
 const state={source:'lezalit-cc-by-4',wheelMeshes,linkage,triangles,material:base.textured&&legs.textured?'Lezalit original source albedo + PBR textures':'Lezalit source geometry',sourceHeight:ROVER_SOURCE.heightM,software,dimensions:ROVER_SOURCE};
 root.userData.lezalit=state;root.userData.sev=state; // compatibility with existing HUD/diagnostics, not a NASA model
 return root;
}
const Y=new T.Vector3(0,1,0),X=new T.Vector3(1,0,0),clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
// Original source arm geometry retained, including exact UVs/indices. The
// source is static and has no native rig. These bounded skin weights are
// fictional game art: fixed chassis attachment and axle end travel follow
// the same terrain wheel pose, without detached add-on hardware.
const smooth=(a,b,v)=>{const u=clamp((v-a)/(b-a),0,1);return u*u*(3-2*u);};
function linkWeight(x,y,z){
 const ax=Math.abs(x),az=Math.abs(z);
 // Measured plate pivot near Z=±1.25, Y=.82; axle near Z=±1.729,Y=.41.
 const t=((az-1.25)*.479+(y-.82)*(-.407))/(.479*.479+.407*.407);
 return smooth(.88,1.015,ax)*smooth(.06,.78,t);
}
function wheelIndex(x,z){return(z>0?0:2)+(x>0?1:0);}
export function prepareSourceSuspension(mesh){
 if(!mesh?.geometry?.attributes.position)return null;
 const p=mesh.geometry.attributes.position,n=mesh.geometry.attributes.normal,rest=p.array.slice(),normals=n.array.slice(),weights=new Float32Array(p.count),derivatives=new Float32Array(p.count*3),indices=new Uint8Array(p.count),counts=[0,0,0,0],eps=.0005;
 for(let i=0;i<p.count;i++){const j=i*3,x=rest[j],y=rest[j+1],z=rest[j+2],w=linkWeight(x,y,z);weights[i]=w;indices[i]=wheelIndex(x,z);if(w>.00001)counts[indices[i]]++;
  derivatives[j]=(linkWeight(x+eps,y,z)-linkWeight(x-eps,y,z))/(2*eps);derivatives[j+1]=(linkWeight(x,y+eps,z)-linkWeight(x,y-eps,z))/(2*eps);derivatives[j+2]=(linkWeight(x,y,z+eps)-linkWeight(x,y,z-eps))/(2*eps);
 }
 mesh.frustumCulled=false;mesh.name='legs';return {mesh,rest,normals,weights,derivatives,indices,counts,last:[NaN,NaN,NaN,NaN]};
}
export function poseSourceSuspension(linkage,travels){
 if(!linkage||travels.every((v,i)=>Math.abs(v-linkage.last[i])<.00015))return false;
 const {mesh,rest,normals,weights,derivatives,indices}=linkage,p=mesh.geometry.attributes.position,n=mesh.geometry.attributes.normal;
 for(let i=0;i<p.count;i++){const j=i*3,d=travels[indices[i]]||0,w=weights[i];p.array[j]=rest[j];p.array[j+1]=rest[j+1]+w*d;p.array[j+2]=rest[j+2];
  // Inverse transpose of the local visual-skin deformation Jacobian;
  // authored source normals preserved at rest and fixed motor mounts.
  const nx=normals[j],ny=normals[j+1]/Math.max(.25,1+d*derivatives[j+1]),nz=normals[j+2],x=nx-d*derivatives[j]*ny,z=nz-d*derivatives[j+2]*ny,L=Math.hypot(x,ny,z)||1;n.array[j]=x/L;n.array[j+1]=ny/L;n.array[j+2]=z/L;}
 p.needsUpdate=true;n.needsUpdate=true;linkage.last=travels.slice();mesh.userData.sourceSuspensionTravelM=travels.slice();return true;
}
// Terrain-aligned chassis and true tire-centred wheel articulation. Ackermann-inspired
// left/right visual front steering, with free-rolling rear tires. This is visual gameplay only.
export function poseLezalitRover(root,s,terrainHeight){
 const x=s.x,z=s.z,model=root.userData.lezalit,angle=(s.yawRad||0)+(model?Math.PI:0),c=Math.cos(angle),si=Math.sin(angle);
 const wx=(a,b)=>[x+a*c+b*si,z-a*si+b*c];
 if(!model){
  const t=2.1,sx=(terrainHeight(x+t,z)-terrainHeight(x-t,z))/(2*t),sz=(terrainHeight(x,z+t)-terrainHeight(x,z-t))/(2*t);
  root.quaternion.setFromUnitVectors(Y,new T.Vector3(-sx,1,-sz).normalize()).multiply(new T.Quaternion().setFromAxisAngle(Y,angle));root.position.set(x,terrainHeight(x,z),z);return root;
 }
 const sites=ROVER_SOURCE.trackPivots.map(([a,b])=>{const [tx,tz]=wx(a,b);return terrainHeight(tx,tz);});
 const gx=(sites[1]+sites[3]-sites[0]-sites[2])/(2*ROVER_SOURCE.trackWidthM),gz=(sites[0]+sites[1]-sites[2]-sites[3])/(2*ROVER_SOURCE.wheelbaseM);
 const normal=new T.Vector3(-gx*c-gz*si,1,gx*si-gz*c).normalize();
 root.quaternion.setFromUnitVectors(Y,normal).multiply(new T.Quaternion().setFromAxisAngle(Y,angle));
 const center=sites.reduce((a,b)=>a+b,0)/4;root.position.set(x,center,z);
 const vertical=new T.Vector3(0,1,0).applyQuaternion(root.quaternion).y,steer=clamp(s.steerRad||0,-.43,.43),travel=s.wheelTravelM||0;
 const travels=[0,0,0,0];
 const R=Math.abs(steer)>1e-4?ROVER_SOURCE.wheelbaseM/Math.tan(Math.abs(steer)):Infinity;const delta=Number.isFinite(model.lastTravelM)?travel-model.lastTravelM:0;
 for(const wheel of model.wheelMeshes){
  const [lx,ly,lz]=wheel.userData.pivot,front=lz>0;
  wheel.position.set(lx,ly,lz);
  const world=new T.Vector3(lx,ly,lz).applyQuaternion(root.quaternion).add(root.position),contact=terrainHeight(world.x,world.z);
  const targetY=contact+wheel.userData.measuredGroundContactM*vertical;
  // Small visual suspension travel compensates residual rough-surface differences.
  wheel.position.y+=clamp((targetY-world.y)/Math.max(vertical,.4),-.10,.10);
  const localR=R+Math.sign(steer)*lx,steerYaw=front&&Number.isFinite(R)?-Math.sign(steer)*Math.atan(ROVER_SOURCE.wheelbaseM/Math.max(localR,.6)):0;
  // Inner and outer wheel trajectories roll at different speeds during a turn.
  const rollingScale=Number.isFinite(R)?(front?Math.hypot(localR,ROVER_SOURCE.wheelbaseM)/Math.hypot(R,ROVER_SOURCE.wheelbaseM):localR/R):1;
  const roll=Number.isFinite(wheel.userData.rollRad)?wheel.userData.rollRad+delta*rollingScale/ROVER_SOURCE.wheelRadiusM:travel/ROVER_SOURCE.wheelRadiusM;
  wheel.quaternion.setFromAxisAngle(Y,steerYaw).multiply(new T.Quaternion().setFromAxisAngle(X,roll));
  wheel.userData.steeringRad=steerYaw;wheel.userData.rollRad=roll;wheel.userData.suspensionM=wheel.position.y-ly;travels[wheelIndex(lx,lz)]=wheel.userData.suspensionM;
 }
 poseSourceSuspension(model.linkage,travels);model.lastTravelM=travel;return root;
}
// Optional aliases so integration can replace only the import, while the caller is migrated.
export const loadSEV=loadLezalitRover;
export const poseSEV=poseLezalitRover;
