import * as T from '../vendor/three/three.module.min.js';

// Batch the entire retrofit by finish so both the pilot clone and the
// software fallback can render conventional indexed meshes.
export function fitArray(shell,cache,low){
 const box=new T.BoxGeometry(), batches=new Map();
 function plate(finish,x,y,z,w,h,d,yaw=0){
  if(!batches.has(finish)) batches.set(finish,{positions:[],indices:[]});
  const {positions,indices}=batches.get(finish),base=positions.length/3;
  const v=new T.Vector3();
  for(let i=0;i<24;i++){
   v.fromBufferAttribute(box.attributes.position,i).multiply(new T.Vector3(w,h,d));
   v.applyAxisAngle(new T.Vector3(0,1,0),yaw);
   positions.push(v.x+x,v.y+y,v.z+z);
  }
  for(const k of box.index.array)indices.push(base+k);
 }
 const finishes={
  titanium:[0x9da7b3,.64,.36],carbon:[0x28303d,.42,.52],
  photovoltaic:[0x133a68,.35,.21,0x06152e],bus:[0x82acca,.68,.32],
  amber:[0xffcb60,.1,.25,0xffad27],ice:[0xddfaff,.1,.2,0x79e1ff]
 };
 for(const s of [-1,1]){
  // Stepped, swept armour and outer lighting, clear of the stern and airlock.
  for(let i=0;i<5;i++){
   const x=-17-i*2.72,z=s*(15.5+i*2.72),span=24-i*3.2;
   plate('carbon',x,9.7,z,span,3.1,3.2);
   plate('titanium',x,11.27,z,span-.36,.46,2.97);
   plate('titanium',x,8.12,z,span-.7,.38,2.94);
   plate('amber',x+span/2+.02,10.55,z,.09,.14,2.31);
   for(let j=-1;j<=1;j++)plate('carbon',x+j*span*.235,11.53,z,.24,.1,2.45);
  }
  plate('ice',-28,9.96,s*28.01,6,.2,.14);
  for(let i=0;i<4;i++){
   const x=-23+i*6.2,z=s*5.45;
   for(const side of [-1,1])plate('carbon',x+2.3*side,15.36,z,.38,1.25,4.66);
   plate('titanium',x,16.03,z,6.1,.24,5.64);
   plate('photovoltaic',x,16.19,z,5.92,.11,5.46);
   for(let j=-2;j<=2;j++)plate('bus',x+j,16.255,z,.025,.02,5.46);
   for(let j=-2;j<=2;j+=low?2:1)plate('bus',x,16.255,z+j*.91,5.92,.02,.025);
   plate('amber',x,16.06,z+s*2.83,1.4,.08,.055);
  }
 }
 box.dispose();
 let count=0;
 for(const [name,b] of batches){
  const [color,metalness,roughness,emissive=0]=finishes[name];
  const material=new T.MeshStandardMaterial({color,metalness,roughness,emissive});
  material.name='Astra retrofit '+name;cache.set(material.name,material);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(b.positions,3));
  g.setIndex(b.indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,material);mesh.name=material.name;shell.add(mesh);
  count+=b.indices.length/3;
 }
 return count;
}
