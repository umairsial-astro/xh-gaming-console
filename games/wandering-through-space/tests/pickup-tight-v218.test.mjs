import {enterCabin,canWalk,doorClearance} from '../src/interior-state-mars-v124.mjs';
import {currentTarget} from '../src/surface-physics-machinery-mars-v124.mjs';
import {moonLocalSolar,formatLocalTime,SOLAR_DAY_SECONDS} from '../src/planet-solar-time-v147.mjs';import {moonGeo} from '../src/moon-sortie-state-v139.mjs';
import "../qa/node-gltf-shim.mjs"; const nativeFetch=globalThis.fetch;
import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {execFileSync} from 'node:child_process';import * as T from '../vendor/three/three.module.min.js';import {makeMission,DEFAULT_SETTINGS,saveSlot,loadSlot} from '../src/state-mars-v119.mjs';import {ensureSurface,terrainHeight,ENV} from '../src/surface-physics-machinery-mars-v124.mjs';import {SurfaceWorld} from '../src/surface-world-mobile-controls-v149.mjs';import {beginManualSpace,MANUAL} from '../src/manual-space-state-v127.mjs';import {astraApproach} from '../src/astra-pilot-state-v127.mjs';import {beginCarrierDock,stepCarrierVisit,carrierAction} from '../src/carrier-state-v124-dock.mjs';import {syncVehicleOwner,authorizeVehicleDock,authorizeBridgePilot} from '../src/vehicle-control-owner-v127.mjs';import {beginPlanetExpedition,stepPlanetExpedition} from '../src/planet-expedition-state-v125.mjs';import {MOON_SORTIE,startMoonSortie,moonSortieActive,clearMoonLanding} from '../src/moon-sortie-state-v139.mjs';import {accessWorld,ACCESS,atThreshold} from '../src/ship-access-v100.mjs';import {moonSnapshot} from '../src/moon-sortie-ui-v141.mjs';
// Actual current HTML and modules, deterministic DOM/device fixture, not a physical phone.
const markup=JSON.parse(execFileSync('python',['-c',`from lxml import html\nimport json,sys\nr=html.parse(sys.argv[1]).getroot()\ndef n(e):return {'tag':e.tag,'attrs':dict(e.attrib),'text':e.text or '', 'children':[n(c) for c in e if isinstance(c.tag,str)]}\nprint(json.dumps(n(r)))`,new URL('../index.html',import.meta.url).pathname],{encoding:'utf8',maxBuffer:2e6}));
class Hub{constructor(){this.events=new Map();}addEventListener(k,fn,o){const a=this.events.get(k)||[];const item={fn,o};a.push(item);this.events.set(k,a);o?.signal?.addEventListener?.('abort',()=>this.removeEventListener(k,fn),{once:true});}removeEventListener(k,fn){this.events.set(k,(this.events.get(k)||[]).filter(x=>x.fn!==fn));}fire(k,extra={}){const e={type:k, target:this,preventDefault(){},stopPropagation(){},stopImmediatePropagation(){this.stopped=true},...extra};for(const item of [...(this.events.get(k)||[])]){if(item.o?.signal?.aborted)continue;item.fn(e);if(item.o?.once)this.removeEventListener(k,item.fn);if(e.stopped)break;}return e;}count(k){return(this.events.get(k)||[]).filter(x=>!x.o?.signal?.aborted).length;}}
const ctx={rect(){},clip(){},ellipse(){},setLineDash(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},strokeRect(){},fillRect(){},save(){},restore(){},translate(){},rotate(){},fillText(){},arc(){},drawImage(){},setTransform(){},strokeText(){},measureText(s){return{width:s.length*8}},createLinearGradient(){return{addColorStop(){}}},createRadialGradient(){return{addColorStop(){}}}};
const camel=k=>k.replace(/-([a-z])/g,(_,c)=>c.toUpperCase());let document,window;
class El extends Hub{constructor(tag='div',attrs={}){super();this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.attrs={};this.hidden=false;this.disabled=false;this.value='';this.textContent='';this.className='';this.style={setProperty(k,v){this[k]=v;},removeProperty(k){delete this[k];}};this.width=1080;this.height=741;this.classList={toggle:(k,on)=>{const w=new Set(this.className.split(/\s+/));on?w.add(k):w.delete(k);this.className=[...w].join(' ')},add:k=>this.classList.toggle(k,true),remove:k=>this.classList.toggle(k,false),contains:k=>this.className.split(/\s+/).includes(k)};for(const [k,v] of Object.entries(attrs))this.setAttribute(k,v);}
 setAttribute(k,v){this.attrs[k]=String(v);if(k==='id')this.id=String(v);if(k==='class')this.className=String(v);if(k==='hidden')this.hidden=true;if(k==='disabled')this.disabled=true;if(k==='value')this.value=String(v);if(k.startsWith('data-'))this.dataset[camel(k.slice(5))]=String(v);}
 getAttribute(k){return this.attrs[k]??null;}removeAttribute(k){delete this.attrs[k];if(k==='hidden')this.hidden=false;if(k.startsWith('data-'))delete this.dataset[camel(k.slice(5))];}toggleAttribute(k,v){v?this.setAttribute(k,''):this.removeAttribute(k);}
 get parentNode(){return this.parent;}get parentElement(){return this.parent;}get ownerDocument(){return document;}get options(){return this.children;}
 append(...xs){for(const x of xs){if(typeof x==='string')continue;x.remove();x.parent=this;this.children.push(x);}}appendChild(x){this.append(x);return x;}remove(){if(this.parent){this.parent.children=this.parent.children.filter(c=>c!==this);this.parent=null;}}
 replaceChildren(...xs){for(const c of [...this.children])c.remove();this.append(...xs);}insertBefore(x,r){if(r==null){this.append(x);return;}x.remove();const i=this.children.indexOf(r);assert(i>=0);x.parent=this;this.children.splice(i,0,x);}insertAdjacentElement(_,x){x.remove();const i=this.parent.children.indexOf(this);x.parent=this.parent;this.parent.children.splice(i+1,0,x);}replaceWith(x){this.parent.insertBefore(x,this);this.remove();}
 contains(x){return this===x||this.children.some(c=>c.contains(x));}matches(q){if(q.includes(','))return q.split(',').some(x=>this.matches(x.trim()));if(q.includes(':not([hidden])'))return !this.hidden&&this.matches(q.replace(':not([hidden])',''));if(q.replace(/\[.*?\]/g,'').includes(' ')){const i=q.lastIndexOf(' ');return this.matches(q.slice(i+1))&&!!this.parent?.closest(q.slice(0,i));}let attr=q.match(/\[([^=\]]+)(?:="([^"\]]*)")?\]/);if(attr){const [full,k,v]=attr,val=k.startsWith('data-')?this.dataset[camel(k.slice(5))]:this.attrs[k];if(v===undefined?val===undefined:val!==v)return false;q=q.replace(full,'');}const id=q.match(/#([a-zA-Z0-9_-]+)/);if(id&&this.id!==id[1])return false;q=q.replace(/#[a-zA-Z0-9_-]+/g,'');const classes=[...q.matchAll(/\.([a-zA-Z0-9_-]+)/g)];if(classes.some(x=>!this.classList.contains(x[1])))return false;q=q.replace(/\.[a-zA-Z0-9_-]+/g,'');return !q||q==='*'||this.tagName.toLowerCase()===q.toLowerCase();}
 closest(q){return this.matches(q)?this:this.parent?.closest(q);}querySelectorAll(q){const a=[];for(const c of this.children){if(c.matches(q))a.push(c);a.push(...c.querySelectorAll(q));}return a;}querySelector(q){return this.querySelectorAll(q)[0]||null;}
 getBoundingClientRect(){return {left:0,top:0,width:window.innerWidth,height:window.innerHeight};}getContext(k){if(k!=='2d'||this.id==='stars'||this.className==='scene-canvas')return null;return ctx;}
 focus(){document.activeElement=this;}setPointerCapture(){}releasePointerCapture(){}requestPointerLock(){}scrollIntoView(){}cloneNode(){const n=new El(this.tagName,this.attrs);n.textContent=this.textContent;n.style={...this.style};return n;}
 set innerHTML(h){this._inner=h;this.replaceChildren();for(const m of h.matchAll(/<(button|a|p) id="([^"]+)"([^>]*)>/g))this.append(new El(m[1],{id:m[2],...(m[3].includes('hidden')?{hidden:''}:{})}));}get innerHTML(){return this._inner||'';}}
function make(n){const e=new El(n.tag,n.attrs);e.textContent=n.text;e.append(...n.children.map(make));return e;}
const root=make(markup),body=root.querySelector('body');document=new Hub();Object.assign(document,{body,documentElement:root,activeElement:body,hidden:false,fullscreenEnabled:true,fullscreenElement:null,createElement:t=>new El(t),getElementById:id=>root.querySelector('#'+id),querySelector:s=>root.querySelector(s),querySelectorAll:s=>root.querySelectorAll(s),exitFullscreen:async()=>{document.fullscreenElement=null},exitPointerLock(){this.pointerLockElement=null;}});globalThis.document=document;
const mem=new Map(),storage={getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};
window=new Hub();const orientation=Object.assign(new Hub(),{type:'portrait-primary',lock:async()=>{throw Error('fixture native lock denied')},unlock(){}});Object.assign(window,{innerWidth:390,innerHeight:844,navigator:{maxTouchPoints:5,userAgent:'Android fixture'},screen:{orientation,width:390,height:844},visualViewport:new Hub(),location:{href:'https://fixture.invalid/game/'},localStorage:storage,matchMedia:q=>({matches:q==='(pointer: coarse)'||q==='(hover: none)',addEventListener(){}}),scrollTo(){}});window.top=window.self=window;root.requestFullscreen=async()=>{throw Error('fixture native fullscreen denied')};globalThis.window=window;globalThis.innerWidth=390;globalThis.innerHeight=844;globalThis.devicePixelRatio=1;globalThis.ResizeObserver=class{observe(){}disconnect(){}};
let nextRaf=0,rafs=new Map();globalThis.requestAnimationFrame=fn=>{rafs.set(++nextRaf,fn);return nextRaf;};globalThis.cancelAnimationFrame=id=>rafs.delete(id);globalThis.Image=class{};let holdTextures=false,waiting=[];T.TextureLoader.prototype.load=function(url,ok){const t=new T.DataTexture(new Uint8Array([110,115,120,255]),1,1,T.RGBAFormat);const fn=()=>ok?.(t);holdTextures?waiting.push(fn):queueMicrotask(fn);return t;};
globalThis.fetch=async url=>{const u=new URL(url);if(u.protocol==='blob:'||u.protocol==='data:')return nativeFetch(url);if(process.env.COCKPIT_FAILURE==='1'&&u.pathname.includes('/assets/cockpit/models/'))throw Error('fixture optional GLB unavailable');if(u.protocol!=='file:'||!u.pathname.includes('/assets/'))throw Error('fixture offline network');const data=await readFile(u);return{ok:true,json:async()=>JSON.parse(data),arrayBuffer:async()=>data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)};};
const $=id=>document.getElementById(id),wait=async p=>{for(let i=0;i<2500;i++){if(p())return;await new Promise(r=>setTimeout(r,4));}throw Error('timed out: '+body.dataset.screen+' '+$('world-host').dataset.sourceModels);},screen=()=>body.dataset.screen;const click=id=>{assert($(id),id);$(id).fire('click');};
const rotate=(type,w,h)=>{window.innerWidth=globalThis.innerWidth=w;window.innerHeight=globalThis.innerHeight=h;orientation.type=type;orientation.fire('change');window.fire('orientationchange');window.fire('resize');};const visible=x=>{document.hidden=!x;document.fire('visibilitychange');};const frame=t=>{const a=[...rafs.values()];rafs.clear();for(const fn of a)fn(t);};

rotate('landscape-primary',844,390);root.dataset.mobileLandscape='true';body.dataset.screen='crash';$('crash').hidden=false;

import {RACK_SITE,equipmentState} from '../src/equipment-state-v110.mjs';
import {handDistance} from '../src/pickup-transaction-v126.mjs';
import {astronautEyeLocal} from '../src/astronaut-fpp-v117.mjs';
const rows=[];
for(const [name,selected,yaw,expectTight,cancel] of [
 ['tight TPP carry + store','third-person',0,true,false],
 ['tight TPP carry + cancel','third-person',0,true,true],
 ['ordinary FPP carry + store','first-person',Math.PI,false,false],
 ['unobstructed TPP carry + store','third-person',Math.PI,false,false],
]){
 const m=ensureSurface(makeMission());m.surface.habDeployed=m.surface.kitRecovered=true;assert(enterCabin(m,'hab'));Object.assign(m.surface.interior,{x:RACK_SITE.x+.188,z:1.72});
 assert.equal(currentTarget(m),'equipment-rack');assert(canWalk('hab',RACK_SITE.x+.188,1.72,.28,doorClearance(m.surface)));
 m.player.yawRad=yaw;m.player.bodyYawRad=yaw;
 const cfg={...DEFAULT_SETTINGS,camera:selected,quality:'low',sound:false},notices=[],w=new SurfaceWorld($('crash'),m,cfg,{onPause(){},onNotice(n){notices.push(n);}});
 try{
  assert(await w.sourceModelsReady,w.stage.host.dataset.sourceModelError);
  await wait(()=>w.hab?.userData.equipmentFixtures?.userData.items?.water);
  assert.equal(w.player.userData.userRig.meta.jointNames.length,71);assert(w.player.userData.userRig.astraMotion);
  w.cameraFrame();w.updateHUD();
  const initialMode=w.stage.host.dataset.cameraMode;assert.equal(initialMode,expectTight?'tight-fpp':selected);
  const item=w.hab.userData.equipmentFixtures.userData.items.water,originalParent=item.parent,originalP=item.position.clone(),originalQ=item.quaternion.clone();
  let expectedMeshes=0;item.traverse(o=>{if(o.isMesh&&o.visible)expectedMeshes++;});assert(expectedMeshes>0,'genuine source mesh geometry');
  const before=equipmentState(m).pack.water,stock=m.surface.cabins.hab.waterL,pos={...m.surface.interior};
  w.use();assert.equal(w.overlay,'inventory');await w.packPhysical('water');assert(w._pickup,JSON.stringify(notices));
  const tx=w._pickup;let frames=0,hidden=0,dist=Infinity,maxEyeError=0,sourceEyeFrames=0;
  for(let i=0;i<195&&w._pickup;i++){
   w.keys.add('KeyW');w.keys.add('KeyD');w.keys.add('Space');w.stepSimulation({forward:1,right:1,jump:true,sprint:true},1/60);w.cameraFrame(i*1000/60,w.input());
   assert.equal(m.surface.interior.x,pos.x);assert.equal(m.surface.interior.z,pos.z);assert.equal(w.settings.camera,selected);
   if(w._pickup?.phase==='carry'){
    frames++;assert.equal(item.parent,w.player);assert(item.visible);
    if(w.player.visible===false)hidden++;
    // Source effective first-person must follow actual animated eye and retain exact near.
    const eyeFpp=selected==='first-person'||expectTight;
    assert.equal(!!w.player.userData.astraFPP?.active,eyeFpp);
    if(eyeFpp){
     sourceEyeFrames++;const eye=w.player.localToWorld(astronautEyeLocal(w.player));const camera=w.camera.getWorldPosition(new T.Vector3());maxEyeError=Math.max(maxEyeError,eye.distanceTo(camera));assert(Math.abs(w.camera.near-.016)<1e-7);
    }
    else{assert.equal(w.stage.host.dataset.cameraMode,'third-person');assert(w.camera.getWorldPosition(new T.Vector3()).distanceTo(w.player.getWorldPosition(new T.Vector3()))>1.50);}
    let occurrences=0;w.activeScene().traverse(o=>{if(o===item)occurrences++;});assert.equal(occurrences,1,'same actual source object, no duplicate');
    const visibleMeshes=new Set();item.traverse(o=>{if(o.isMesh&&o.visible)visibleMeshes.add(o);});let drawn=0;w.activeScene().traverseVisible(o=>{if(visibleMeshes.has(o))drawn++;});assert.equal(drawn,expectedMeshes,'all original carried meshes included in the scene visible traversal');
    assert.equal(equipmentState(m).pack.water,before);assert.equal(m.surface.cabins.hab.waterL,stock);
    if(i%12===0)dist=Math.min(dist,handDistance(w.player,item));
    if(cancel&&frames>=27){w.toggle('inventory');assert(!w._pickup);assert.equal(item.parent,originalParent);assert(item.visible);assert(item.position.distanceTo(originalP)<1e-7);assert(item.quaternion.angleTo(originalQ)<1e-6);w.toggle(null);break;}
   }
  }
  assert(frames>0,'actually grasped original water source');
  assert.equal(hidden,0,'grasped physical item must not inherit hidden actor in tight first-person fallback');
  assert(tx.minDistance<=.028);assert(maxEyeError<1e-7,'actual animated source eye transform');
  assert.equal(equipmentState(m).pack.water,before+(cancel?0:1));assert.equal(m.surface.cabins.hab.waterL,stock-(cancel?0:.25));
  assert.equal(w.settings.camera,selected);assert.equal(m.vehicleControl?.owner,'crew');assert(!w._pickup);assert.equal(item.parent,originalParent);
  w.cameraFrame();assert.equal(w.stage.host.dataset.cameraMode,initialMode);assert.equal(!!w.player.userData.astraFPP?.active,selected==='first-person');
  if(expectTight)assert.equal(w.player.visible,false,'normal non-pickup tight chase fallback restored');
  assert.equal(mem.size,0,'no simulator save or setting writes');
  const row={name,carryFrames:frames,hidden,sourceEyeFrames,maxEyeError,contactMm:1000*tx.minDistance,phase:tx.phase,transfer:equipmentState(m).pack.water-before,owner:m.vehicleControl.owner};rows.push(row);console.log(JSON.stringify(row));
 }finally{w.destroy();}
}
console.log('PASS 4 actual top .57 source water pickup camera/cancel scenarios; no source object duplication, position or setting changes, correct inventory.', JSON.stringify(rows));
