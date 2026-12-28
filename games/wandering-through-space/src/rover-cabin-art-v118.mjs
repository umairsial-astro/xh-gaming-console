import {ROVER_DRIVER_ROOT} from './rover-cabin-demand-v239.mjs';
import {decodeSourceArray} from './source-array-decode-v151.mjs';
import * as T from '../vendor/three/three.module.min.js';
import glassData from '../assets/models/lezalit-rover-glass-indices-v118.mjs';
import interiorCut from '../assets/models/lezalit-rover-interior-cut-v118.mjs';
import accessData from '../assets/models/lezalit-rover-rear-access-v118.mjs';
import d from '../assets/models/original-rover-cabin-v118.mjs';
// Original fictional cabin, designed for owner-provided Lezalit exterior.
// Model-space coordinates in metres: +Z forward, ground Y=0.
export const FIT=Object.freeze({scale:[.80,.87,.95],offset:[0,-.20,-.08]});
export const ROVER_CABIN=Object.freeze({camera:Object.freeze([-.24,1.89,.86]),cameraAim:Object.freeze([-.24,1.83,2.7]),sizeM:Object.freeze([1.15,1.44,3.62]),triangles:d.triangles,steerPivot:Object.freeze(d.steerPivot.slice()),floor:.72,driverRoot:ROVER_DRIVER_ROOT,rearExitZ:-1.52});
const decode=decodeSourceArray;
export function makeRoverCabin(){
 const g=new T.Group();g.name='Original fictional crewed rover cockpit';const steering=new T.Group();steering.name='Articulated game steering control';steering.position.set(...d.steerPivot);g.add(steering);let display=null;
 const mats={};for(const [k,v] of Object.entries(d.materials))mats[k]=new T.MeshStandardMaterial({color:v.color,roughness:v.roughness,metalness:v.metalness,side:T.DoubleSide,emissive:v.emission?v.color:0,emissiveIntensity:v.emission});
 for(const part of d.parts){
  const geo=new T.BufferGeometry(),p=Float32Array.from(decode(part.p,Int16Array),v=>v*part.scale),n=Float32Array.from(decode(part.n,Int16Array),v=>v/32767),uv=Float32Array.from(decode(part.uv,Uint16Array),v=>v/65535);
  // Screen faces the pilot along -Z; flip horizontal UVs to read correctly from inside.
  if(part.group==='display')for(let i=0;i<uv.length;i+=2)uv[i]=1-uv[i];
  geo.setAttribute('position',new T.BufferAttribute(p,3));geo.setAttribute('normal',new T.BufferAttribute(n,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setIndex(new T.BufferAttribute(decode(part.i,Uint16Array),1));geo.computeBoundingSphere();
  let material=mats[part.material];
  if(part.group==='display'){
   material=new T.MeshBasicMaterial({color:0x263934,side:T.DoubleSide});
   if(typeof document!=='undefined'){const canvas=document.createElement('canvas');canvas.width=768;canvas.height=240;const ctx=canvas.getContext('2d');if(ctx){const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;material.map=map;material.color.set(0xffffff);display={ctx,map,last:''};}}
  }
  const mesh=new T.Mesh(geo,material);mesh.name=part.group+' / '+part.material;mesh.castShadow=false;mesh.receiveShadow=false;
  (part.group==='steering'?steering:g).add(mesh);
 }
 g.userData.steering=steering;g.userData.display=display;g.userData.triangles=d.triangles;g.position.set(...FIT.offset);g.scale.set(...FIT.scale);g.visible=true;return g;
}
export function poseRoverCabin(cabin,exterior){if(cabin.parent!==exterior)exterior.add(cabin);cabin.position.set(...FIT.offset);cabin.rotation.set(0,0,0);cabin.scale.set(...FIT.scale);return cabin;}
function sourcePart(p,mat,name){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(Float32Array.from(decode(p.p,Int16Array),x=>x*p.scale),3));g.setAttribute('normal',new T.BufferAttribute(Float32Array.from(decode(p.n,Int16Array),x=>x/32767),3));g.setAttribute('uv',new T.BufferAttribute(Float32Array.from(decode(p.uv,Uint16Array),(x,i)=>p.uvMin[i%2]+x/65535*p.uvRange[i%2]),2));g.setAttribute('uv1',new T.BufferAttribute(g.attributes.uv.array.slice(),2));g.computeBoundingSphere();const o=new T.Mesh(g,mat);o.name=name;o.position.set(...p.pivot);o.castShadow=o.receiveShadow=true;return o;}
function rearSteps(){const g=new T.Group();g.name='Original compact retractable rear access ladder / game art';const m=new T.MeshStandardMaterial({color:0x687276,metalness:.64,roughness:.42}),r=new T.MeshStandardMaterial({color:0x333b3d,metalness:.35,roughness:.7});const beam=(a,b,width,mat)=>{const x=new T.Vector3(...a),y=new T.Vector3(...b),v=y.clone().sub(x),o=new T.Mesh(new T.BoxGeometry(width,v.length(),width),mat);o.position.copy(x).add(y).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());g.add(o);};for(const side of [-1,1])beam([side*.32,.12,-2.62],[side*.32,1.32,-2.29],.055,m);for(let i=0;i<6;i++){let k=i/5,y=.16+1.10*k,z=-2.61+.30*k;beam([-.32,y,z],[.32,y,z],.055,r);}return g;}
// Patch exact source body index with measured pane triangles and reclip only
// the rear opening. All remaining source vertices, UV, normals and wheels preserved.
export function installRoverCabin(exterior){
 if(!exterior?.userData?.lezalit)return null;if(exterior.userData.roverCabin)return exterior.userData.roverCabin;
 const lod=exterior.userData.lezalit.software?'low':'high',body=exterior.children.find(x=>x.name==='body'),a=accessData[lod],data=glassData[lod];
 if(!body?.geometry?.index||body.geometry.index.count/3!==a.originalTriangles||data.triangleCount!==a.originalTriangles)return null;
 const src=body.geometry,orig=src.index.array,glass=new Set(data.glassFaces),cfit=interiorCut[lod],cut=new Set([...a.removedFaceIndices,...cfit.removedFaceIndices]),opaque=[],clear=[];
 for(let i=0;i<orig.length;i+=3){if(glass.has(i/3))clear.push(orig[i],orig[i+1],orig[i+2]);else if(!cut.has(i/3))opaque.push(orig[i],orig[i+1],orig[i+2]);}
 const geom=new T.BufferGeometry();for(const [k,v]of Object.entries(src.attributes))geom.setAttribute(k,v);geom.setIndex(clear);geom.computeBoundingSphere();
 src.setIndex(opaque);src.computeBoundingSphere();
 const glazeMat=new T.MeshPhysicalMaterial({color:0x91a8b0,metalness:.02,roughness:.16,clearcoat:.45,transparent:true,opacity:.125,depthWrite:false,side:T.DoubleSide});glazeMat.userData.cpuGlass=true;
 const glazing=new T.Mesh(geom,glazeMat);glazing.name='Lezalit original 20 glazing surfaces / transparent';glazing.position.copy(body.position);exterior.add(glazing);
 const edge=sourcePart(a.edge,body.material,'Original source rear cut boundary');exterior.add(edge);const linerEdge=sourcePart(cfit.outside,body.material,'Original source hull outside measured crew clearance');exterior.add(linerEdge);
 const left=sourcePart(a.left,body.material,'Original left rear door skin'),right=sourcePart(a.right,body.material,'Original right rear door skin');exterior.add(left,right);
 const ladder=rearSteps();ladder.visible=false;exterior.add(ladder);const cabin=makeRoverCabin();poseRoverCabin(cabin,exterior);
 const result={cabin,glazing,edge,linerEdge,left,right,ladder,originalFaceCount:a.originalTriangles,glassFaces:clear.length/3,cutFaces:a.removedFaceIndices.length};exterior.userData.roverCabin=result;return result;
}
export function poseRoverAccess(assembly,p=0){if(!assembly)return;const k=Math.max(0,Math.min(1,p)),v=k*k*(3-2*k);assembly.left.rotation.y=1.43*v;assembly.right.rotation.y=-1.43*v;assembly.ladder.visible=k>.25;assembly.ladder.scale.y=Math.max(.01,Math.min(1,(k-.25)/.75));}

export function updateRoverCabin(cabin,state){const steer=state.steerRad||0;cabin.userData.steering.rotation.z=-steer*2.3;const d=cabin.userData.display;if(!d)return;
 const speed=Math.round(Math.abs(state.speedMps||0)*3.6),charge=Math.round(state.chargePercent||0),reserve=Math.max(0,Math.ceil((state.cabinReserveSeconds||0)/60)),gear=state.speedMps<-.03?'R':state.speedMps>.03?'D':'P',key=[speed,charge,reserve,gear].join('|');if(d.last===key)return;d.last=key;const c=d.ctx;
 c.fillStyle='#0b1516';c.fillRect(0,0,768,240);c.strokeStyle='#405957';c.lineWidth=3;c.strokeRect(7,7,754,226);
 c.fillStyle='#b9d4ce';c.font='bold 25px system-ui';c.fillText('ROVER / LOCAL TRAVERSE',20,32);
 c.fillStyle='#e6f5ec';c.font='bold 100px system-ui';c.fillText(String(speed).padStart(2,'0'),20,139);c.font='bold 24px system-ui';c.fillText('KM/H',159,131);
 c.font='bold 58px system-ui';c.fillStyle='#ffbd73';c.fillText(gear,246,137);c.fillStyle='#b9d4ce';c.font='bold 22px system-ui';c.fillText('CABIN',24,210);
 c.strokeStyle='#405957';c.beginPath();c.moveTo(337,45);c.lineTo(337,219);c.stroke();
 for(const [name,val,max,y,tint] of [['BATTERY',charge,100,55,'#70cdb5'],['AIR',reserve,360,141,'#91c7ee']]){c.fillStyle='#b9d4ce';c.font='bold 22px system-ui';c.fillText(name,362,y+12);c.fillStyle=val<20?'#ff9968':'#ecf7ed';c.textAlign='right';c.fillText(val+(name==='AIR'?' min':'%'),730,y+12);c.textAlign='left';c.fillStyle='#253839';c.fillRect(362,y+23,368,17);c.fillStyle=tint;c.fillRect(362,y+23,368*Math.max(0,Math.min(1,val/max)),17);}
 d.map.needsUpdate=true;
}
export function roverCabinEye(exterior){return new T.Vector3(...ROVER_CABIN.camera).applyQuaternion(exterior.quaternion).add(exterior.position);}
