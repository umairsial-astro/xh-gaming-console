import * as T from '../vendor/three/three.module.min.js';import {loadUserAstronaut} from '../src/antropik-motion-v113.mjs';import {carrierTarget,carrierFootY} from '../src/carrier-state-v117-dock.mjs';
import {MANUAL,manualStatus,canManualDock} from '../src/manual-space-state-v120.mjs';
import assert from 'node:assert/strict';import {SurfaceWorld} from '../src/surface-world-hab-repair-v126.mjs';import {makeMission,DEFAULT_SETTINGS,saveSlot,loadSlot} from '../src/state-mars-v119.mjs';import {loadJazooneShip} from '../src/jazoone-surveyor-v103.mjs';
let canvases=[],ids=new Map(),listeners=new Map();
function elem(id){if(!ids.has(id)){const ctx={paths:[],path:[],fillStyle:'',clearRect(){},beginPath(){this.path=[];},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},strokeRect(){},fillRect(){},save(){},restore(){},translate(){},rotate(){},fillText(){},arc(){}};const o={id,ctx,style:{},dataset:{},attrs:new Map(),setAttribute(k,v){this.attrs.set(k,v);},toggleAttribute(){},hidden:false,width:1080,height:741,getBoundingClientRect:()=>({width:390,height:844}),getContext:k=>k==='2d'?ctx:null,replaceChildren(){},focus(){},addEventListener(type,fn){listeners.set(id+':'+type,fn);},querySelectorAll(){return []},classList:{remove(){},add(){}},removeAttribute(){},append(){}};ids.set(id,o);}return ids.get(id);}
globalThis.document={createElement(){let e=elem('created'+canvases.length);canvases.push(e);return e;},getElementById:elem,addEventListener(type,fn){listeners.set('document:'+type,fn);},hidden:false};globalThis.window={addEventListener(){}};globalThis.ResizeObserver=class{observe(){}disconnect(){}};globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};globalThis.devicePixelRatio=1;
const notices=[],m=makeMission(),w=new SurfaceWorld(elem('world'),m,DEFAULT_SETTINGS,{onPause(){},onNotice(n){notices.push(n);}});

assert(!w._habSourcePrewarm);assert(!w.hab);
const actor=await loadUserAstronaut({software:true});w.player.removeFromParent();w.player=actor;w.scene.add(actor);
const {groundClearance}=await import('../src/pickup-transaction-v126.mjs');
const {terrainHeight,SITES}=await import('../src/surface-physics-machinery-mars-v124.mjs');
const x=SITES.kit.x,z=SITES.kit.z+1.06;m.player.positionM=[x,terrainHeight(x,z),z];m.player.yawRad=0;m.player.bodyYawRad=0;w.cameraFrame();w.settings={...w.settings,camera:'third-person'};
w.use();assert(w._pickup);const tx=w._pickup;w.keys.add('KeyW');w.keys.add('KeyD');w.keys.add('Space');assert.deepEqual(w.input(),{forward:0,right:0,sprint:false,jump:false,strafe:0});w.setStance('prone');assert.equal(m.player.stance,'stand');for(let i=0;i<12;i++)w.use();assert.equal(w._pickup,tx);
const pos=m.player.positionM.slice();let grasped=false;
for(let i=0;i<115;i++){w.stepSimulation({forward:1,right:1,jump:true,sprint:true},1/60);w.cameraFrame(i*16.7);assert.equal(m.player.positionM[0],pos[0]);assert.equal(m.player.positionM[2],pos[2]);assert(!m.surface.kitRecovered);if(w._pickup?.phase==='carry'){grasped=true;assert.equal(w.crate.parent,w.player);assert(w.crate.visible);assert(groundClearance(w.crate,terrainHeight)>=-.0001);}}
assert(grasped);assert.equal(m.inventory.filter(k=>k.id==='hab-kit').length,0);
const mem=new Map,storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
assert(saveSlot(storage,1,m).ok);const loaded=loadSlot(storage,1).mission;assert(!loaded.surface.kitRecovered);assert.equal(loaded.inventory.filter(k=>k.id==='hab-kit').length,0);
assert(!w._habSourcePrewarm);assert(!w.hab);w.cancelPickup('test cancel');assert.equal(w.crate.parent,w.scene);assert(w.crate.visible);assert(!m.surface.kitRecovered);
w.use();assert(w._pickup);for(let i=0;i<170;i++){w.keys.add('KeyW');w.stepSimulation(w.input(),1/60);w.cameraFrame(2000+i*16.7);if(!w._pickup)break;}assert(m.surface.kitRecovered);assert(!w.crate.visible);assert.equal(m.inventory.filter(k=>k.id==='hab-kit').length,1);assert.equal(w.crate.parent,w.scene);
assert(w._habSourcePrewarm instanceof Promise);const prewarm=w._habSourcePrewarm;await prewarm;
assert(!w.hab);assert(!m.surface.habDeployed);w.syncObjects();assert.equal(w._habSourcePrewarm,prewarm);
assert(saveSlot(storage,2,m).ok);const saved=loadSlot(storage,2).mission;assert(saved.surface.kitRecovered);assert.equal(saved.inventory.filter(k=>k.id==='hab-kit').length,1);w.use();assert.equal(m.inventory.filter(k=>k.id==='hab-kit').length,1);// Deploy at the original site through its existing guarded interaction.
const hx=SITES.hab.x,hz=SITES.hab.z;m.player.positionM=[hx,terrainHeight(hx,hz),hz];w.cameraFrame();w.use();assert(m.surface.habDeployed);assert(w.hab);assert(w.hab.userData.loading);
for(let i=0;i<200&&!w.hab.userData.asset;i++)await new Promise(r=>setTimeout(r,10));
assert(w.hab.userData.asset?.userData.habExteriorRepair);assert.equal(w.hab.userData.asset.userData.astraHabitat.nodes.size,6);assert.equal(w.hab.userData.asset.userData.astraHabitat.lod,'low');assert.equal(w._habSourcePrewarm,prewarm);assert.equal(m.inventory.filter(k=>k.id==='hab-kit').length,0);
w.destroy();console.log('PASS current HAB source prewarm after committed pickup, actual deployment and existing active world movement/stance lock, 12 repeat inputs, real source crate visible until grasp, cancellation restores, before/after save reload exact inventory');
