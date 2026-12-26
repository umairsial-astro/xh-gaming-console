import * as T from '../vendor/three/three.module.min.js';
function decode(text,unsigned=false){const bytes=Uint8Array.from(atob(text),c=>c.charCodeAt(0)),view=new DataView(bytes.buffer),a=unsigned?new Uint16Array(bytes.length/2):new Int16Array(bytes.length/2);for(let i=0;i<a.length;i++)a[i]=unsigned?view.getUint16(i*2,true):view.getInt16(i*2,true);return a;}
export async function makeEMU(){
 const {default:asset}=await import('../assets/models/emu-lod-weld.mjs');const g=new T.Group();
 g.name='NASA EMU reference — web LOD, insignia textures omitted';
 for(const p of asset.parts){const pos=decode(p.p),nor=decode(p.n),indices=decode(p.i,true),positions=Float32Array.from(pos,v=>v*asset.scale),normals=Float32Array.from(nor,v=>v/32767);const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(positions,3));geo.setAttribute('normal',new T.BufferAttribute(normals,3));geo.setIndex(new T.BufferAttribute(indices,1));geo.computeBoundingSphere();const mat=new T.MeshStandardMaterial({color:new T.Color().setRGB(...p.color),metalness:Math.min(.8,p.metallic),roughness:Math.max(.2,p.rough),side:T.DoubleSide});const o=new T.Mesh(geo,mat);o.castShadow=o.receiveShadow=true;g.add(o);}
 // Blender original presents the wearer facing -Three Z; face forward in guide.
 g.rotation.y=Math.PI;return g;
}
