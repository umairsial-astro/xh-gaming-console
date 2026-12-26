import META from '../assets/equipment/equipment-meta-v110.mjs';
import CREDITS from '../assets/equipment/equipment-credits-v110.mjs';
import {bodySocket,place as socketPlace,socketMatrix} from '../assets/equipment/equipment-sockets-v110.mjs';
export {META,CREDITS,bodySocket,socketPlace,socketMatrix};
const decode=(s,Type)=>new Type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
export const EQUIPMENT_NAMES=Object.freeze({antenna:'Relay antenna',battery:'Power module',cradle:'Oxygen tank cradle',drill:'Core sample drill',med:'First aid kit',patches:'Repair patch pack',rack:'Modular storage rack',ration:'Meal ration',sample:'Sample canister',scanner:'Handheld environmental scanner',scoop:'Geology scoop',tank:'Portable oxygen tank',toolkit:'Service tool kit',water:'Water pouch'});
const C=new Map();
export async function loadEquipment(id,{T,quality='low',software=false}={}){
 if(!META[id]||!T?.Group)throw new Error('Unknown equipment or Three missing');
 const lod=quality==='high'&&!software?'high':'low',key=id+'/'+lod;
 if(!C.has(key))C.set(key,import('../assets/equipment/equip-'+id+'-'+lod+'-v110.mjs').then(m=>m.default));
 const data=await C.get(key),root=new T.Group();root.name='Astra / '+EQUIPMENT_NAMES[id];
 const mats={};for(const [name,d] of Object.entries(data.materials)){
  const color=new T.Color().fromArray(d.color),alpha=d.alpha??1;
  mats[name]=software?new T.MeshBasicMaterial({color,transparent:alpha<1,opacity:alpha,depthWrite:alpha>=1,side:T.DoubleSide}):new T.MeshStandardMaterial({color,metalness:d.metalness,roughness:d.roughness,emissive:new T.Color().fromArray(d.emissive),emissiveIntensity:d.emissiveIntensity,transparent:alpha<1,opacity:alpha,depthWrite:alpha>=1,side:T.DoubleSide});
  mats[name].name=name;
 }
 for(const p of data.parts){const g=new T.BufferGeometry(),pos=Float32Array.from(decode(p.p,Int16Array),v=>v*p.scale),idx=decode(p.i,Uint16Array);
  if(pos.some(v=>!Number.isFinite(v))||idx.some(v=>v>=pos.length/3))throw new Error('Unusable equipment geometry '+id);
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(Float32Array.from(decode(p.n,Int16Array),v=>v/32767),3));g.setAttribute('uv',new T.BufferAttribute(Float32Array.from(decode(p.uv,Uint16Array),(v,i)=>p.uvMin[i%2]+v/65535*p.uvRange[i%2]),2));g.setIndex(new T.BufferAttribute(idx,1));g.computeBoundingSphere();
  const mesh=new T.Mesh(g,mats[p.mat]);mesh.position.set(...p.pivot);mesh.castShadow=mesh.receiveShadow=!software;root.add(mesh);
 }
 root.userData.equipment={id,lod,meta:META[id],triangles:data.triangles,source:'Original X HORIZON Astra geometry; NASA/ESA conceptual visual references',excludedIllustrativeReadouts:data.excludedIllustrativeReadouts};
 if(id==='scanner')addScreen(T,root);
 return root;
}
function addScreen(T,root){
 const mat=new T.MeshBasicMaterial({color:0x061a25,fog:false});mat.userData.cpuScreen=true;mat.userData.cpuDisplay=true;
 // Actual source screen lies at z=.036, y=.201. Static sample numerals and graph removed.
 const face=new T.Mesh(new T.PlaneGeometry(.077,.066),mat);face.position.set(0,.201,.0394);face.name='LIVE source screen';root.add(face);
 if(typeof document!=='undefined')try{
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=440;const ctx=canvas.getContext('2d');
  if(ctx){const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;mat.map=texture;mat.color.set(0xffffff);mat.needsUpdate=true;root.userData.liveScreen={ctx,texture,key:''};}
 }catch{}
 updateScanner(root,null);
}
export function scannerReading(state){if(!state||!Number.isFinite(state.temperatureK)||!Number.isFinite(state.pressurePa)||!Number.isFinite(state.oxygen))return ['MODEL PREVIEW','NO LIVE DATA','—','—'];return ['LOCAL / SIM',Math.round(state.temperatureK)+' K',Math.round(state.pressurePa)+' Pa','SUIT O₂ '+Math.round(state.oxygen)+'%'];}
export function updateScanner(root,state){const lines=scannerReading(state);root.userData.readings=lines;const d=root.userData.liveScreen;if(!d)return;const key=lines.join('|');if(d.key===key)return;d.key=key;const c=d.ctx;c.fillStyle='#061a25';c.fillRect(0,0,512,440);c.fillStyle='#7dd8df';c.font='600 37px monospace';c.fillText(lines[0],25,55);c.fillStyle='#e6fbff';c.font='600 63px monospace';c.fillText(lines[1],25,146);c.fillText(lines[2],25,236);c.font='600 49px monospace';c.fillStyle='#a9e8e1';c.fillText(lines[3],25,343);c.fillStyle='#50737c';c.fillRect(25,378,462,4);d.texture.needsUpdate=true;}
export function placeEquipmentInSlot(T,item,fixture,name){const a=fixture.userData.equipment.meta.markers[name],e=item.userData.equipment;item.position.fromArray(a.position);item.position.y+=.001-e.meta.lods[e.lod].min[1];item.quaternion.fromArray(a.quaternion);fixture.add(item);return item;}
export function poseEquipmentGrip(T,item,astronaut,slot='handA'){const rig=astronaut?.userData.userRig;if(!rig)return false;if(item.parent!==astronaut)astronaut.add(item);socketPlace(T,item,item.userData.equipment.meta.markers.GRIP,bodySocket(T,rig,slot));return true;}
