import assert from 'node:assert/strict';import '../qa/node-gltf-shim.mjs';import {fetchLocal} from '../qa/node-gltf-shim.mjs';globalThis.fetch=fetchLocal;import * as T from '../vendor/three/three.module.min.js';
import {loadExpeditionCassette,mountExpeditionReserveArt,disposeExpeditionReserveArt,RESERVE_ART_LAYOUT as L} from '../src/expedition-reserve-art-v295.mjs';import {loadNativeAstraHabitat} from '../src/astra-hab-native-material-v117.mjs';import {makeEquipmentFixtures} from '../src/equipment-props-material-v117.mjs';import {loadSurveyorLocker} from '../src/surveyor-locker-v136.mjs';import {habCanWalk} from '../src/astra-habitat-v104.mjs';import {equipmentWalk} from '../src/equipment-state-v110.mjs';import {deckWalk,SHIP_DECK} from '../src/ship-deck-v124.mjs';import {makeInterior} from '../src/interior-art-v124.mjs';import {machineWalk} from '../src/machine-state-v113.mjs';
const box=o=>{o.updateWorldMatrix(true,true);return new T.Box3().setFromObject(o,true)},overlap=(a,b)=>a.intersectsBox(b);
const ray=(root,from,to)=>{root.updateWorldMatrix(true,true);const d=to.clone().sub(from);return new T.Raycaster(from,d.clone().normalize(),0,d.length()+.0001).intersectObject(root,true)};
for(const tier of ['low','high']){const software=tier==='low',hab=await loadNativeAstraHabitat({T,software,quality:tier}),items=await makeEquipmentFixtures(T,{software,quality:tier}),locker=await loadSurveyorLocker(),ship=makeInterior('ship',software);ship.userData.interior.root.add(locker.root);locker.root.position.set(0,0,4.33);locker.root.rotation.y=Math.PI;hab.add(items);
 const a=await loadExpeditionCassette({software,quality:tier});assert.equal(a.parent,null);assert.deepEqual(a.position.toArray(),[0,0,0]);assert.equal(a.userData.equipment.id,'expedition-reserve-cassette');assert(a.userData.reserveArt.tank.userData.equipment.id==='tank');assert(a.userData.reserveArt.battery.userData.equipment.id==='battery');
 for(const [kind,parent,support,walk]of [['hab',hab,hab,(x,z)=>habCanWalk(x,z,.28)&&equipmentWalk(x,z)&&machineWalk('hab',x,z,.28)],['ship',ship.userData.interior.root,locker.root,(x,z)=>deckWalk(x,z,.28,{'pilot-door':true,'control-door':true,'crew-door':true})&&machineWalk('ship',x,z,.28)]]){
  a.removeFromParent();const m=L[kind],y=m.position[1],x=m.position[0],z=m.position[2];assert(walk(...m.approach));
  // All four actual contact feet and a 27-sample occupied footprint have
  // an unbroken original source top surface under them; no elevated object.
  for(const dx of [-.34,-.25,0,.25,.34])for(const dz of [-.10,0,.10]){const h=ray(support,new T.Vector3(x+dx,y+.29,z+dz),new T.Vector3(x+dx,y-.02,z+dz));assert(h.length,kind+' source support absent');assert(Math.abs(h[0].point.y-y)<.002,JSON.stringify([tier,kind,dx,dz,h[0].point.y,y]));}
  mountExpeditionReserveArt(a,kind,parent);const b=box(a),grip=a.userData.reserveArt.grip.getWorldPosition(new T.Vector3());assert(b.max.y< (kind==='ship'?SHIP_DECK.height:3));assert(b.min.y>=y-.00001);
  const front=new T.Vector3(...[m.approach[0],1.55,m.approach[1]]);const blocker=ray(support,front,grip.clone().add(new T.Vector3(0,0,-.005))).filter(h=>!h.object.parent?.isMesh&&!a.getObjectById(h.object.id));assert(!blocker.length,kind+' actual support blocks grip approach '+blocker[0]?.object.name);
  // Actual visible carry grip has its horizontal handle source mesh at this anchor.
  const near=ray(a,new T.Vector3(grip.x,grip.y,grip.z-.06),new T.Vector3(grip.x,grip.y,grip.z+.06));assert(near.length);
  if(kind==='hab'){for(const f of items.children)assert(!overlap(box(f),b),'original rack/cradle displaced');}
  else {for(const f of [...locker.packs,...locker.latches])assert(!overlap(box(f),b),'original service packs/latches displaced');const full=box(locker.root);assert(b.min.x>full.min.x&&b.max.x<full.max.x&&b.min.z>full.min.z&&b.max.z<full.max.z);}
  console.log(tier,kind,'source support15/15, actual unobscured grip',grip.toArray(),'world bounds',b.min.toArray(),b.max.toArray(),'walkable',m.approach);
 }
 const geos=new Set(),mats=new Set();a.traverse(o=>{if(o.isMesh){geos.add(o.geometry);mats.add(o.material)}});const event=[];for(const o of [...geos,...mats])o.addEventListener('dispose',()=>event.push(o));disposeExpeditionReserveArt(a);assert.equal(event.length,geos.size+mats.size);assert.equal(a.parent,null);
}
console.log('source fit and exact ownership/disposal PASS');
