import * as T from '../vendor/three/three.module.min.js';
import {moonSortieActive} from './moon-sortie-state-v139.mjs';
// Game-only fictional exterior lights: actual source hull ray contacts, no
// model geometry editing, real vehicle lighting specification or beam haze.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mounts=new WeakMap(),rigs=new WeakMap();
const configs={
 ship:{x:[0],y:2.2,radius:.085,range:26,angle:.47,down:.30},
 rover:{x:[-.55,.55],y:1.5,radius:.065,range:19,angle:.39,down:.21},
 hover:{x:[-.72,.72],y:.85,radius:.047,range:9,angle:.37,down:.17}
};
const ray=new T.Raycaster(),origin=new T.Vector3(),direction=new T.Vector3(),normal=new T.Vector3(),q=new T.Quaternion(),unitZ=new T.Vector3(0,0,1);
function sourceTarget(root,kind){
 if(kind==='ship')return root.userData.hullMesh||null;
 return root.children.find(o=>o.isMesh&&o.name===(kind==='rover'?'body':'cdp_body'))||null;
}
export function vehicleLightMounts(root,kind){
 if(!root||!configs[kind])return [];
 const old=mounts.get(root);if(old?.kind===kind)return old.points;
 const target=sourceTarget(root,kind);if(!target)return [];
 root.updateWorldMatrix(true,true);
 const cfg=configs[kind],points=[];
 for(const x of cfg.x){
  origin.set(x,cfg.y,10);root.localToWorld(origin);
  direction.set(0,0,-1).transformDirection(root.matrixWorld);
  ray.set(origin,direction);const hit=ray.intersectObject(target,false)[0];
  if(!hit?.face)continue;
  const p=root.worldToLocal(hit.point.clone());
  normal.copy(hit.face.normal).transformDirection(target.matrixWorld).transformDirection(new T.Matrix4().copy(root.matrixWorld).invert());
  if(normal.z<0)normal.negate();
  points.push({position:p,normal:normal.clone(),kind});
 }
 if(points.length===cfg.x.length)mounts.set(root,{kind,points});return points;
}
export function nightLightStrength(scene){
 const day=scene?.userData?.sky?.day;
 if(!Number.isFinite(day))return 0;
 const x=clamp((.22-day)/.22);return x*x*(3-2*x);
}
function makeSceneRig(scene){
 const group=new T.Group();group.name='Original game-only vehicle visibility lights';scene.add(group);
 const record={group,lights:[],beams:[]};rigs.set(scene,record);return record;
}
function fixture(record,index){
 let f=record.lights[index];if(f)return f;
 const marker=new T.Mesh(new T.CircleGeometry(1,12),new T.MeshBasicMaterial({color:0xd9e9f2,side:T.FrontSide,toneMapped:false}));
 marker.name='Subtle source-mounted fictional light lens';marker.visible=false;
 const light=new T.SpotLight(0xe7e9df,0,1,.4,.45,2);light.name='Vehicle-local non-glare light';light.visible=false;light.castShadow=false;
 const target=light.target;record.group.add(marker,light,target);f={marker,light,target};record.lights.push(f);return f;
}
export function clearVehicleNightLights(scene){
 if(!scene)return;const rec=rigs.get(scene);
 if(rec){for(const f of rec.lights){f.marker.visible=false;f.light.intensity=0;f.light.visible=false;}}
 scene.userData.vehicleLightBeams=[];
}
function visibleTree(o){for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;}
function addVehicle(record,root,kind,{strength,beam=true,marker=true,mountRoot=root},index){
 if(!root||strength<=.005||(!beam&&!marker))return index;
 const cfg=configs[kind],points=vehicleLightMounts(mountRoot,kind);if(!points.length)return index;
 root.updateWorldMatrix(true,true);root.getWorldQuaternion(q);const worldScale=root.getWorldScale(new T.Vector3()).x;
 for(const p of points){
  const f=fixture(record,index++),local=p.position.clone().addScaledVector(p.normal,.025);
  const world=root.localToWorld(local),face=p.normal.clone().applyQuaternion(q).normalize();
  f.marker.position.copy(world);f.marker.quaternion.setFromUnitVectors(unitZ,face);f.marker.scale.setScalar(cfg.radius*Math.max(.00001,worldScale));f.marker.visible=marker&&visibleTree(root);
  f.marker.material.color.setRGB(.50+.25*strength,.65+.15*strength,.77+.15*strength);
  f.light.position.copy(world);const dir=new T.Vector3(0,-cfg.down,1).applyQuaternion(q).normalize();
  f.target.position.copy(world).addScaledVector(dir,10);f.light.target.updateMatrixWorld(true);f.light.angle=cfg.angle;f.light.distance=cfg.range;f.light.intensity=beam?strength*(kind==='ship'?48:kind==='rover'?32:12):0;f.light.visible=beam;
  if(beam)record.beams.push({x:world.x,y:world.y,z:world.z,dx:dir.x,dy:dir.y,dz:dir.z,range:cfg.range,cos:Math.cos(cfg.angle),strength});
 }
 return index;
}
// Bounded game-light art for CPU receiver-terrain vertices. No atmospheric
// glow, no lighting behind the fixture, no per-pixel pass or dynamic shadows.
export function vehicleBeamContribution(beams,x,y,z,nx,ny,nz){
 let total=0;
 for(const b of beams){const dx=x-b.x,dy=y-b.y,dz=z-b.z,d2=dx*dx+dy*dy+dz*dz;if(d2<.01||d2>b.range*b.range)continue;
  const inv=1/Math.sqrt(d2),cos=(dx*b.dx+dy*b.dy+dz*b.dz)*inv;if(cos<=b.cos)continue;
  const a=clamp((cos-b.cos)/(1-b.cos));const incidence=Math.max(0,-(nx*dx+ny*dy+nz*dz)*inv);const fall=1-Math.sqrt(d2)/b.range;
  total+=b.strength*a*a*(3-2*a)*fall*fall*incidence*1.4;
 }return Math.min(.72,total);
}
export function frameVehicleNightLights(w){
 const scene=w.activeScene(),m=w.m;if(!scene)return;
 if(w._vehicleNightScene&&w._vehicleNightScene!==scene)clearVehicleNightLights(w._vehicleNightScene);
 w._vehicleNightScene=scene;let record=rigs.get(scene);if(record){record.beams=[];clearVehicleNightLights(scene);}
 let nodes=[],strength=nightLightStrength(scene);
 if(moonSortieActive(m)){
  const view=w._moonView,s=m.planetExpedition.moonSortie;
  if(view?.ready&&view.scene===scene&&strength>0&&s.player.health>0){nodes.push([view.ship,'ship',{strength,beam:!s.cabin&&s.ship.altitudeM<24,marker:true}]);}
 }else if(m.carrierVisit){
  // Local exterior chase in vacuum: only small marker lenses, no illuminated
  // gas cone, no sunlight change and no cabin flooding.
  if(w._carrierView?.scene===scene&&w._carrierView?.hover&&m.carrierVisit.mode.startsWith('hover')&&m.carrierVisit.hover.charge>0)
   nodes.push([w._carrierView.hover,'hover',{strength:.55,beam:false,marker:true}]);
  if(w._carrierView?.scene===scene&&w._carrierView?.survey&&w.ship?.userData?.hullMesh&&m.surface.flight?.energyPercent>0)
   nodes.push([w._carrierView.survey,'ship',{strength:.42,beam:false,marker:true,mountRoot:w.ship}]);
 }else if(m.spaceTravel&&w.spaceView?.scene===scene&&w.ship?.userData?.hullMesh&&m.surface.flight?.energyPercent>0){
  const clone=w.spaceView.shipAnchor?.children[0]?.children[0];
  if(clone)nodes.push([clone,'ship',{strength:.55,beam:false,marker:true,mountRoot:w.ship}]);
 }else if(!m.spaceTravel&&scene===w.scene&&strength>0&&!m.surface.interior){
  const s=m.surface,p=m.player.positionM,flight=s.flight,rover=s.rover;
  if(w.ship?.userData?.hullMesh&&flight?.energyPercent>0){
   const active=flight.piloting?flight.altitudeM<26:Math.hypot(p[0]-w.ship.position.x,p[2]-w.ship.position.z)<24;
   nodes.push([w.ship,'ship',{strength,beam:active,marker:true}]);
  }
  if(w.rover?.userData?.sev&&rover?.chargePercent>0){const nearby=Math.hypot(p[0]-w.rover.position.x,p[2]-w.rover.position.z)<14;
   nodes.push([w.rover,'rover',{strength,beam:rover.driving||nearby,marker:true}]);}
 }
 if(!nodes.length){if(w.stage?.host)w.stage.host.dataset.vehicleNightLights='0';return;}
 record??=makeSceneRig(scene);let index=0;
 for(const args of nodes)index=addVehicle(record,...args,index);
 scene.userData.vehicleLightBeams=record.beams;
 if(w.stage?.host)w.stage.host.dataset.vehicleNightLights=String(index);
}
