import META from '../assets/machinery/machine-meta-v113.mjs';
import CREDITS from '../assets/machinery/machine-credits-v113.mjs';
import {MACHINE_NAMES,machinesFor,machineLines} from './machine-state-v113.mjs';
export {META,CREDITS};
const decode=(str,Type)=>new Type(Uint8Array.from(atob(str),c=>c.charCodeAt(0)).buffer);
const assets=new Map(),attempts=new Map(),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export async function loadMachine(id,{T,software=false,quality='low'}={}){
 if(!T?.Group||!META[id])throw new Error('Unknown machine');
 const lod=quality==='high'&&!software?'high':'low',key=id+'/'+lod;
 if(!assets.has(key)){const retry=attempts.get(key)||0,url='../assets/machinery/machine-'+id+'-'+lod+'-v113.mjs'+(retry?'?retry='+retry:'');assets.set(key,import(url).then(m=>m.default).catch(e=>{assets.delete(key);attempts.set(key,retry+1);throw e;}));}
 const d=await assets.get(key),root=new T.Group(),groups={};root.name='Astra / '+MACHINE_NAMES[id];groups.static=root;
 for(const [n,pose] of Object.entries(d.poses)){const g=new T.Group();g.name=n;g.position.fromArray(pose[0].p);root.add(g);groups[n]=g;}
 const mats={};for(const [name,m] of Object.entries(d.materials)){const opts={color:new T.Color().fromArray(m.color),side:T.DoubleSide,opacity:m.alpha??1,transparent:(m.alpha??1)<1};mats[name]=new T.MeshStandardMaterial({...opts,metalness:m.metalness,roughness:m.roughness,emissive:new T.Color().fromArray(m.emissive),emissiveIntensity:m.emissiveIntensity});mats[name].name=name;}
 for(const p of d.parts){const g=new T.BufferGeometry(),pos=Float32Array.from(decode(p.p,Int16Array),v=>v*p.scale),idx=decode(p.i,Uint16Array);if(pos.some(v=>!Number.isFinite(v))||idx.some(i=>i>=pos.length/3))throw new Error('Invalid machine geometry');g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(Float32Array.from(decode(p.n,Int16Array),v=>v/32767),3));g.setIndex(new T.BufferAttribute(idx,1));g.computeBoundingSphere();const mesh=new T.Mesh(g,mats[p.mat]);mesh.position.set(...p.pivot);mesh.castShadow=mesh.receiveShadow=!software;groups[p.section].add(mesh);}
 const screens=[];for(const p of d.screens){const mat=new T.MeshBasicMaterial({color:0x071e29,fog:false});mat.userData.cpuScreen=true;mat.userData.cpuDisplay=true;const mesh=new T.Mesh(new T.PlaneGeometry(p.width,p.height),mat);mesh.position.fromArray(p.position);mesh.position.z+=.0015;mesh.name='Live fictional station display';groups[p.section].add(mesh);if(typeof document!=='undefined')try{const c=document.createElement('canvas');c.width=512;c.height=300;const ctx=c.getContext('2d');if(ctx){const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;mat.map=tex;mat.color.set(0xffffff);screens.push({ctx,tex,key:''});}}catch{}}
 root.userData.machine={id,lod,triangles:d.triangles,meta:META[id],excludedReadouts:d.excluded,groups,poses:d.poses,screens,progress:{}};
 root.userData.setMotion=(name,t)=>{const poses=d.poses[name];if(!poses)return;const g=groups[name];t=clamp(t,0,1);const a=t<.5?0:1,k=t*2-a;g.position.fromArray(poses[a].p).lerp(new T.Vector3().fromArray(poses[a+1].p),k);g.quaternion.fromArray(poses[a].q).slerp(new T.Quaternion().fromArray(poses[a+1].q),k);root.userData.machine.progress[name]=t;};
 root.userData.lines=['MODEL PREVIEW','NO LIVE DATA','—'];renderLines(root,root.userData.lines);return root;
}
export function renderLines(root,lines){root.userData.lines=lines;for(const d of root.userData.machine.screens){const key=lines.join('|');if(d.key===key)continue;d.key=key;const c=d.ctx;c.fillStyle='#071e29';c.fillRect(0,0,512,300);c.fillStyle='#79d6db';c.font='600 36px monospace';c.fillText(lines[0],16,55,480);c.fillStyle='#edfaff';c.font='600 51px monospace';c.fillText(lines[1],16,143,480);c.font='600 32px monospace';c.fillText(lines[2],16,225,480);c.fillStyle='#4c8292';c.fillRect(16,260,480,3);d.tex.needsUpdate=true;}}
export async function makeMachineRoom(T,kind,{software=false,quality='low'}={}){
 const root=new T.Group();root.name='Astra / '+kind+' machinery';const places=machinesFor(kind);
 const results=await Promise.all(places.map(async p=>{const machine=await loadMachine(p.id,{T,software,quality:quality==='high'?'high':'low'});machine.position.set(p.x,0,p.z);machine.rotation.y=p.yaw;return {p,machine};}));
 for(const {machine} of results)root.add(machine);root.userData.machineRoom=results;return root;
}
export function updateMachineRoom(root,m,kind,weather,dt=.033){if(!root||!m.surface.machinery)return;for(const {p,machine} of root.userData.machineRoom){const st=m.surface.machinery;for(const name of Object.keys(META[p.id].moving)){const wanted=st.actions[kind+'/'+p.id+'/'+name]||0,cur=machine.userData.machine.progress[name]??wanted;const step=Math.max(0,Math.min(.1,dt));machine.userData.setMotion(name,cur+clamp(wanted-cur,-step,step));}renderLines(machine,machineLines(m,kind,p.id,weather));}}
