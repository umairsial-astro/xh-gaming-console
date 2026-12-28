import * as T from '../vendor/three/three.module.min.js';
export function makeAstraFrontViewport(control){
 const source=control?.children?.find(o=>o.isMesh&&o.material?.name==='Viewport'),g=source?.geometry,p=g?.attributes.position,idx=g?.index;
 if(!source||!p||idx?.count!==108||!source.material.transparent||!source.material.userData?.astraGlass)return null;
 source.updateMatrix();control.updateMatrix();const front=idx.array.slice(72,108),v=new T.Vector3(),b=new T.Box3();
 for(const i of front){v.fromBufferAttribute(p,i).applyMatrix4(source.matrix);if(v.x<15.90||v.x>16.10||v.y<-.002||v.y>3.002||Math.abs(v.z)>3.002)return null;b.expandByPoint(v);}
 if(Math.abs(b.min.x-15.91)>.002||Math.abs(b.max.x-16.09)>.002||Math.abs(b.min.y)>.002||Math.abs(b.max.y-3)>.002||Math.abs(b.min.z+3)>.002||Math.abs(b.max.z-3)>.002)return null;
 const geo=g.clone();geo.setIndex(new T.BufferAttribute(front,1));geo.clearGroups();geo.setDrawRange(0,front.length);const mesh=new T.Mesh(geo,source.material);mesh.name='Astra original exterior forward viewport';mesh.userData.astraFrontViewport=true;
 new T.Matrix4().multiplyMatrices(control.matrix,source.matrix).decompose(mesh.position,mesh.quaternion,mesh.scale);mesh.castShadow=source.castShadow;mesh.receiveShadow=source.receiveShadow;mesh.renderOrder=source.renderOrder;return mesh;
}
export function releaseAstraFrontViewport(mesh){mesh?.removeFromParent();mesh?.geometry?.dispose();}
