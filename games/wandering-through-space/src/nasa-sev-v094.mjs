import * as T from '../vendor/three/three.module.min.js';
// NASA/LaRC Advanced Concepts Lab source visualization. Retained source geometry,
// original UVs and source color/normal imagery; wheel articulation is game art.
function decode(s,Type){const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0));return new Type(b.buffer);}
const texture=(url,color)=>new Promise((resolve,reject)=>new T.TextureLoader().load(url,t=>{t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;resolve(t);},undefined,reject));
export async function loadSEV({software=false}={}){
 const {default:d}=await import('../assets/models/sev-rover-hi-v07.mjs');
 const p=Float32Array.from(decode(d.p,Int16Array),v=>v*d.scale),n=Float32Array.from(decode(d.n,Int16Array),v=>v/32767),uv=Float32Array.from(decode(d.uv,Uint16Array),v=>v/65535),i=decode(d.i,Uint16Array),groups=decode(d.wheels,Uint8Array);
 const mat=new T.MeshStandardMaterial({color:0xd3d9d7,metalness:.16,roughness:.55,side:T.DoubleSide});let material='untextured source geometry';
 if(typeof Image!=='undefined'){try{const a=await import('../assets/models/sev-albedo-v07.mjs');mat.map=await texture(a.default,true);mat.color.set(0xffffff);material='NASA source material';if(!software){const nm=await import('../assets/models/sev-normal-v07.mjs');mat.normalMap=await texture(nm.default,false);mat.normalScale.set(.66,.66);}mat.needsUpdate=true;}catch{}}
 const root=new T.Group();root.name='SEV-derived pressurized rover';const wheelMeshes=[];const tris=Array.from({length:13},()=>[]);
 for(let j=0;j<i.length;j+=3){const group=groups[i[j]];if(group!==groups[i[j+1]]||group!==groups[i[j+2]])throw new Error('SEV mesh component mismatch');tris[group].push(i[j],i[j+1],i[j+2]);}
 for(let id=0;id<tris.length;id++){
  const map=new Map(),coords=[],normals=[],tex=[],ix=[],pivot=id?d.pivots[id-1]:[0,0,0];
  for(const v of tris[id]){let key=map.get(v);if(key===undefined){key=map.size;map.set(v,key);coords.push(p[v*3]-pivot[0],p[v*3+1]-pivot[1],p[v*3+2]-pivot[2]);normals.push(...n.slice(v*3,v*3+3));tex.push(uv[v*2],uv[v*2+1]);}ix.push(key);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2));geo.setIndex(ix);geo.computeBoundingSphere();
  const mesh=new T.Mesh(geo,mat);mesh.name=id?'Source wheel '+id:'Source vehicle cabin and chassis';mesh.position.set(...pivot);mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);if(id){mesh.userData.axleZ=pivot[2];mesh.userData.pivot=pivot;wheelMeshes.push(mesh);}
 }
 root.userData.sev={wheelMeshes,triangles:d.triangles,material,sourceHeight:d.heightM,software};return root;
}
export function poseSEV(root,s,terrainHeight){
 const x=s.x,z=s.z,t=2.1,sx=(terrainHeight(x+t,z)-terrainHeight(x-t,z))/(2*t),sz=(terrainHeight(x,z+t)-terrainHeight(x,z-t))/(2*t);
 const tilt=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-sx,1,-sz).normalize());
 // Source model's visual front is +Z; game heading zero faces -Z.
 const heading=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),s.yawRad+(root.userData.sev?Math.PI:0));root.quaternion.copy(tilt).multiply(heading);
 root.position.set(x,terrainHeight(x,z),z);const angle=(s.wheelTravelM||0)/.40,steer=s.steerRad||0;for(const wheel of root.userData.sev?.wheelMeshes||[]){const z=wheel.userData.axleZ,yaw=z>.5?-steer:z< -1.3?steer*.7:0;wheel.quaternion.setFromAxisAngle(new T.Vector3(0,1,0),yaw).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),angle));wheel.userData.steeringRad=yaw;wheel.userData.rollRad=angle;}
 return root;
}
