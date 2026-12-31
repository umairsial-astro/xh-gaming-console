import {HAB_CREDIT,HAB_DOORS,HAB_LAYOUT,habDoorCentre,habDoorProgress,HAB_ASSETS} from './astra-habitat-v104.mjs';
const importAsset=async(name)=>(await import('../assets/habitat/'+name+'-v104.mjs')).default;
const decode=(s,Type)=>new Type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
// Start only the selected source tier, after the player has recovered the kit.
// The same source promise is shared by actual deployment and the prewarm; no
// textures, meshes, lights, GPU buffers, mission state or scene are created here.
const sourcePromises=new Map();
const sourceSections=['wing','scan',...HAB_DOORS.map(d=>d.node)];
const sourceLod=({quality='low',software=false}={})=>quality==='high'&&!software?'high':'low';
function habitatSources(options={}){
 const lod=sourceLod(options);if(sourcePromises.has(lod))return sourcePromises.get(lod);
 const pending=Promise.all([
  Promise.all(sourceSections.map(n=>importAsset('astra-hab-'+lod+'-'+n))),
  importAsset('astra-hab-materials-'+lod),importAsset('astra-hab-maps-'+lod+'-base'),importAsset('astra-hab-door-poses-'+lod)
 ]).catch(error=>{if(sourcePromises.get(lod)===pending)sourcePromises.delete(lod);throw error;});
 sourcePromises.set(lod,pending);return pending;
}
export async function prewarmNativeAstraHabitat(options={}){await habitatSources(options);}
export async function loadNativeAstraHabitat({T,quality='low',software=false}={}){
 if(!T?.Group)throw new TypeError('Pass game Three module');
 const lod=sourceLod({quality,software}),sections=sourceSections;
 const [parts,materials,maps,poses]=await habitatSources({quality,software});
 const root=new T.Group();root.name='Astra Field habitat / fictional extension and source MDRS scan';
 const materialByName=new Map(),textures=new Map(),hatches=new Map(),lights=[];
 const makeMap=async k=>{if(!k||!maps[k]||typeof Image==='undefined')return null;
  if(!textures.has(k))textures.set(k,new Promise((ok,fail)=>new T.TextureLoader().load(maps[k],tex=>{tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;tex.wrapS=tex.wrapT=T.RepeatWrapping;ok(tex)},undefined,fail)));
  return textures.get(k);
 };
 for(const all of Object.values(materials))for(const [name,d] of Object.entries(all)){
  if(materialByName.has(name))continue;
  const map=await makeMap(d.maps.base),color=new T.Color().fromArray(d.color),opacity=d.alpha??1;
  if(map)color.set(0xffffff);
  const common={name,color,map,side:T.DoubleSide,opacity,transparent:opacity<1,depthWrite:opacity>=1};
  const m=new T.MeshStandardMaterial({...common,roughness:d.roughness,metalness:d.metalness,emissive:new T.Color().fromArray(d.emissive),emissiveIntensity:d.emissiveIntensity});
  if(software&&!map&&name.startsWith('hab_'))m.color.setHex(0xb8a28d);
  if(name==='Viewport')m.userData.cpuGlass=true;
  materialByName.set(name,m);
 }
 let triangles=0;
 for(let i=0;i<sections.length;i++){
  const section=sections[i],group=new T.Group();group.name=section;root.add(group);
  const d=HAB_DOORS.find(d=>d.node===section);
  if(d){
   const p=poses[section];
   if(p[0].some((v,i)=>Math.abs(v-d.closed[i])>.001)||p[2].some((v,i)=>Math.abs(v-d.open[i])>.001)||p[1].some((v,i)=>Math.abs(v-(p[0][i]+p[2][i])/2)>.001))throw new Error('Incorrect authored hatch pose '+section);
   group.position.set(...d.closed);hatches.set(d.id,group);
  }
  for(const p of parts[i].parts){
   const g=new T.BufferGeometry();
   const positions=Float32Array.from(decode(p.p,Int16Array),v=>v*p.scale);
   const normals=Float32Array.from(decode(p.n,Int16Array),v=>v/32767);
   const uv=Float32Array.from(decode(p.uv,Uint16Array),(v,i)=>p.uvMin[i%2]+v/65535*p.uvRange[i%2]);
   const idx=decode(p.i,Uint16Array);
   if(positions.some(v=>!Number.isFinite(v))||idx.some(v=>v>=positions.length/3))throw new Error('Invalid geometry '+section);
   g.setAttribute('position',new T.BufferAttribute(positions,3));g.setAttribute('normal',new T.BufferAttribute(normals,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(idx,1));g.computeBoundingSphere();
   const mesh=new T.Mesh(g,materialByName.get(p.material));mesh.name=section+' / '+p.material;mesh.position.set(...p.pivot);mesh.castShadow=mesh.receiveShadow=!software;group.add(mesh);triangles+=idx.length/3;
  }
 }
 {
  // Budget actual authored bay lamps to 2 adjacent rooms, including compatibility renderer. These neutral ambient sources illuminate existing authored fixtures.
  for(const [name,x0,x1] of HAB_LAYOUT.zones){const lamp=new T.PointLight(0xecf4ff,14,8,2);lamp.name=name+' local illumination';lamp.userData.cpuCabinLight=true;lamp.position.set((x0+x1)/2,2.7,0);lamp.visible=false;root.add(lamp);lights.push(lamp);}
 }
 root.userData.astraHabitat={lod,triangles,credits:HAB_CREDIT,interiorLights:lights,nodes:hatches};
 root.userData.setHabHatches=s=>{for(const d of HAB_DOORS)hatches.get(d.id).position.set(...habDoorCentre(d,habDoorProgress(s,d.id)));};
 root.userData.setHabLightRegion=(x,inside)=>{for(const l of lights)l.visible=inside&&Math.abs(l.position.x-x)<6.1;};
 return root;
}
