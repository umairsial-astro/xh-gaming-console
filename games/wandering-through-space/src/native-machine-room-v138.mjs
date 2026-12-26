import {loadMachine,updateMachineRoom,META} from './astra-machines-v113.mjs';
import {machinesFor,MACHINE_NAMES} from './machine-state-v113.mjs';
const clearObject=o=>{o.removeFromParent();o.traverse(n=>{if(n.isMesh){n.geometry.dispose();for(const m of Array.isArray(n.material)?n.material:[n.material]){m.map?.dispose();m.dispose();}}});};
function signs(T,parent,station,failed,interactive=true){if(typeof document==='undefined')return;if(!station.sign){const p=station.place,meta=META[p.id],canvas=document.createElement('canvas');canvas.width=512;canvas.height=180;const ctx=canvas.getContext('2d');if(!ctx)return;const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;const mesh=new T.Mesh(new T.PlaneGeometry(Math.min(.65,meta.lods.high.size[0]*.85),.18),new T.MeshBasicMaterial({map,color:0xffffff,side:T.FrontSide,toneMapped:false}));mesh.name='Native station availability / '+p.id;const back=meta.lods.high.min[2]+.017;mesh.position.set(p.x+Math.sin(p.yaw)*back,Math.min(1.25,meta.lods.high.size[1]*.8),p.z+Math.cos(p.yaw)*back);mesh.rotation.y=p.yaw;parent.add(mesh);station.sign={ctx,map,mesh};}const {ctx:g,map}=station.sign;g.fillStyle='#172125';g.fillRect(0,0,512,180);g.fillStyle=failed?'#edbb79':'#b8d8ce';g.font='bold 26px system-ui';g.fillText(MACHINE_NAMES[station.place.id].toUpperCase(),12,38,488);g.fillStyle='#deebe5';g.font='bold 25px system-ui';g.fillText(failed?'SOURCE MODEL UNAVAILABLE':'SOURCE MODEL LOADING',12,91);g.font='19px system-ui';g.fillText(interactive?(failed?'Retrying · game controls available':'Game controls remain available'):(failed?'Retrying · docked read-only':'Docked · read-only'),12,145);map.needsUpdate=true;}
function clearSign(s){if(!s.sign)return;const {mesh,map}=s.sign;mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();map.dispose();s.sign=null;}
export function machineSourceStatus(parent,id){return parent?.userData?.machineGate?.stations.get(id)?.status||'unrequested';}
export function nativeMachineRoom(T,parent,kind){if(!parent)return null;if(parent.userData.machineGate)return parent.userData.machineGate;const room=new T.Group();room.name='Astra / proximity-loaded source '+kind+' machinery';room.userData.machineRoom=[];parent.add(room);const stations=new Map(machinesFor(kind).map(place=>[place.id,{place,status:'unrequested',retryAt:0,pending:null,machine:null,sign:null}]));const rec={room,stations,kind};parent.userData.machineRoom=room;parent.userData.machineGate=rec;return rec;}
export function nativeMachineSummary(parent){const g=parent?.userData?.machineGate;if(!g)return {ready:0,total:0,loading:0,unavailable:0};let ready=0,loading=0,unavailable=0;for(const s of g.stations.values()){if(s.status==='ready')ready++;if(s.status==='loading'||s.status==='retrying')loading++;if(s.status==='unavailable')unavailable++;}return{ready,total:g.stations.size,loading,unavailable};}
// Only station modules within the current connected cabin approach radius are
// requested. Each source model can recover independently; no placeholder model.
export function syncNativeMachineRoom(T,parent,kind,{interior,mission,weather={},software=false,quality='low',dt=.033,clock=performance.now(),loader=loadMachine,isDisposed=()=>false,onProgress=()=>{},interactive=true}={}){
 if(!parent||!interior||interior.kind!==kind||parent.userData.interior?.disposed||isDisposed())return null;const gate=nativeMachineRoom(T,parent,kind),radius=kind==='hab'?7.25:3.25;
 const busy=()=>parent.userData.interior?.disposed||isDisposed();
 for(const s of gate.stations.values()){
  if(s.machine||s.pending||clock<s.retryAt||Math.hypot(interior.x-s.place.x,interior.z-s.place.z)>radius)continue;
  const prior=s.status;s.status=prior==='unavailable'?'retrying':'loading';signs(T,parent,s,prior==='unavailable',interactive);onProgress(nativeMachineSummary(parent));
  const job=Promise.resolve().then(()=>loader(s.place.id,{T,software,quality})).then(machine=>{
   if(busy()){clearObject(machine);return false;}
   const p=s.place;machine.position.set(p.x,0,p.z);machine.rotation.y=p.yaw;gate.room.add(machine);gate.room.userData.machineRoom.push({p,machine});s.machine=machine;s.status='ready';s.retryAt=0;clearSign(s);
   for(const n of Object.keys(machine.userData.machine.meta.moving))machine.userData.setMotion(n,mission?.surface?.machinery?.actions[kind+'/'+p.id+'/'+n]||0);
   if(mission)updateMachineRoom(gate.room,mission,kind,weather,dt);onProgress(nativeMachineSummary(parent));return true;
  }).catch(e=>{if(!busy()){s.status='unavailable';s.error=String(e?.message||e);s.retryAt=performance.now()+12000;signs(T,parent,s,true,interactive);onProgress(nativeMachineSummary(parent));}return false;}).finally(()=>{s.pending=null;parent.userData.machineLoading=[...gate.stations.values()].some(n=>!!n.pending);});s.pending=job;
 }
 parent.userData.machineLoading=[...gate.stations.values()].some(s=>!!s.pending);if(mission)updateMachineRoom(gate.room,mission,kind,weather,dt);return gate;
}
