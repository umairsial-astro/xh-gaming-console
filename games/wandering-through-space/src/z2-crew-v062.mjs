import * as T from '../vendor/three/three.module.min.js';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const decode=(s,type)=>{const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0));return type==='u16'?new Uint16Array(b.buffer):new Int16Array(b.buffer);};
export function prepareRig(positions){
 const weights=new Float32Array(positions.length/3*4);for(let i=0;i<positions.length;i+=3){const x=positions[i],y=positions[i+1],z=positions[i+2],o=i/3*4;
  weights[o]=1-smooth(.78,.96,y);weights[o+1]=1-smooth(.42,.61,y);weights[o+2]=smooth(.215,.325,Math.abs(x))*smooth(.91,1.08,y)*smooth(-.37,-.18,z)*(1-smooth(1.52,1.69,y));weights[o+3]=1-smooth(1.12,1.34,y);
 }return weights;
}
function texture(url,colour){return new Promise((resolve,reject)=>new T.TextureLoader().load(url,t=>{t.colorSpace=colour?T.SRGBColorSpace:T.NoColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;t.anisotropy=4;resolve(t);},undefined,reject));}
export async function loadZ2Crew({software=false}={}){
 const {default:d}=await (software?import('../assets/models/z2-crew-software-v062.mjs'):import('../assets/models/z2-crew-v06.mjs')),p=Float32Array.from(decode(d.p,'i16'),v=>v*d.scale),n=Float32Array.from(decode(d.n,'i16'),v=>v/32767),uv=Float32Array.from(decode(d.uv,'u16'),v=>v/65535),indices=decode(d.i,'u16');
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(p.slice(),3));geo.setAttribute('normal',new T.BufferAttribute(n.slice(),3));geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setIndex(new T.BufferAttribute(indices,1));geo.computeBoundingSphere();
 const mat=new T.MeshStandardMaterial({color:0xdad6ca,metalness:.15,roughness:.58,side:T.DoubleSide});
 if(typeof Image!=='undefined'){try{const a=await import('../assets/models/z2-albedo-v06.mjs');mat.map=await texture(a.default,true);mat.color.set(0xffffff);mat.userData.cpuPattern=true;if(!software){const nm=await import('../assets/models/z2-normal-v06.mjs');mat.normalMap=await texture(nm.default,false);mat.normalScale.set(.75,.75);}mat.needsUpdate=true;}catch{}}
 const mesh=new T.Mesh(geo,mat);mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;const group=new T.Group();group.name='Z2-based articulated exploration suit';group.add(mesh);group.userData.z2Rig={mesh,rest:p,normals:n,weights:prepareRig(p),phase:0,lastSpeed:-1,texture:mat.map?'NASA material':'untextured fallback'};return group;
}
function rotateYZ(y,z,py,pz,a){let c=Math.cos(a),s=Math.sin(a),dy=y-py,dz=z-pz;return [py+dy*c-dz*s,pz+dy*s+dz*c];}
export function poseZ2(root,{strideDistance=0,speed=0,grounded=true,sprint=false,reduced=false}={}){
 const rig=root?.userData?.z2Rig;if(!rig)return;rig.phase+=strideDistance;const active=reduced?0:Math.min(1,speed/.8);if(active===0&&rig.lastSpeed===0&&grounded)return;rig.lastSpeed=active;const phase=rig.phase/(sprint?1.92:1.44)*Math.PI*2,attr=rig.mesh.geometry.attributes.position,na=rig.mesh.geometry.attributes.normal,P=rig.rest,N=rig.normals,W=rig.weights;
 const swings=[-1,1].map(side=>{const a=phase+(side===1?Math.PI:0);return {hip:grounded?active*(sprint?.42:.28)*Math.sin(a):-.12,knee:grounded?active*.44*Math.max(0,Math.cos(a)):.25,arm:-active*.21*Math.sin(a),elbow:.08*active*Math.max(0,-Math.sin(a))};});
 for(let i=0;i<P.length;i+=3){const j=i/3,o=j*4,x=P[i],y=P[i+1],z=P[i+2],a=swings[x>=0?1:0],leg=W[o],knee=W[o+1],arm=W[o+2],elbow=W[o+3];
  let yy=y,zz=z,ny=N[i+1],nz=N[i+2],ang=0;
  if(leg>0){let ky=y,kz=z;[ky,kz]=rotateYZ(ky,kz,.47,.065,a.knee*knee);[ky,kz]=rotateYZ(ky,kz,.87,.045,a.hip);yy+=(ky-y)*leg;zz+=(kz-z)*leg;ang+=(a.hip+a.knee*knee)*leg;}
  if(arm>0){let ay=y,az=z;[ay,az]=rotateYZ(ay,az,1.18,.185,a.elbow*elbow);[ay,az]=rotateYZ(ay,az,1.43,.04,a.arm);yy+=(ay-y)*arm;zz+=(az-z)*arm;ang+=(a.arm+a.elbow*elbow)*arm;}
  let c=Math.cos(ang),s=Math.sin(ang);attr.setXYZ(j,x,Math.max(-.025,yy),zz);na.setXYZ(j,N[i],ny*c-nz*s,ny*s+nz*c);
 }
 attr.needsUpdate=true;na.needsUpdate=true;
}
