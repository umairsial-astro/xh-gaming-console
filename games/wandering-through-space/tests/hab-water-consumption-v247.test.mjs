import {enterCabin,canWalk,doorClearance} from '../src/interior-state-mars-v124.mjs';
import {currentTarget} from '../src/surface-physics-machinery-mars-v124.mjs';
import {moonLocalSolar,formatLocalTime,SOLAR_DAY_SECONDS} from '../src/planet-solar-time-v147.mjs';import {moonGeo} from '../src/moon-sortie-state-v139.mjs';
import {fetchLocal} from "../qa/node-gltf-shim.mjs"; const nativeFetch=globalThis.fetch;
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
let nextRaf=0,rafs=new Map();globalThis.requestAnimationFrame=fn=>{rafs.set(++nextRaf,fn);return nextRaf;};globalThis.cancelAnimationFrame=id=>rafs.delete(id);globalThis.Image=class{};T.TextureLoader.prototype.load=function(url,ok,progress,error){const t=new T.Texture();(async()=>{try{const response=await fetchLocal(url);t.image=await createImageBitmap(await response.blob());t.needsUpdate=true;ok?.(t);}catch(e){error?.(e);}})();return t;};
globalThis.fetch=async url=>{const u=new URL(url);if(u.protocol==='blob:'||u.protocol==='data:')return nativeFetch(url);if(u.protocol!=='file:'||!u.pathname.includes('/assets/'))throw Error('fixture offline network');return new Response(await readFile(u),{status:200});};
const $=id=>document.getElementById(id),wait=async p=>{for(let i=0;i<2500;i++){if(p())return;await new Promise(r=>setTimeout(r,4));}throw Error('timed out: '+body.dataset.screen+' '+$('world-host').dataset.sourceModels);},screen=()=>body.dataset.screen;const click=id=>{assert($(id),id);$(id).fire('click');};
const rotate=(type,w,h)=>{window.innerWidth=globalThis.innerWidth=w;window.innerHeight=globalThis.innerHeight=h;orientation.type=type;orientation.fire('change');window.fire('orientationchange');window.fire('resize');};const visible=x=>{document.hidden=!x;document.fire('visibilitychange');};const frame=t=>{const a=[...rafs.values()];rafs.clear();for(const fn of a)fn(t);};

rotate('landscape-primary',844,390);root.dataset.mobileLandscape='true';body.dataset.screen='crash';$('crash').hidden=false;

import {RACK_SITE,equipmentState} from '../src/equipment-state-v110.mjs';
import {handDistance} from '../src/pickup-transaction-v126.mjs';
import {astronautEyeLocal} from '../src/astronaut-fpp-v117.mjs';
import {shelfContactClear} from '../src/pickup-transaction-v126.mjs';
const m=ensureSurface(makeMission());m.surface.habDeployed=m.surface.kitRecovered=true;assert(enterCabin(m,'hab'));
Object.assign(m.surface.interior,{x:RACK_SITE.x-.4,z:RACK_SITE.z-.6});m.player.yawRad=Math.PI;m.player.bodyYawRad=Math.PI;
const notices=[],w=new SurfaceWorld($('crash'),m,{...DEFAULT_SETTINGS,camera:'first-person',quality:'low',sound:false},{onPause(){},onNotice(n){notices.push(n);}});
try{
 assert(await w.sourceModelsReady,w.stage.host.dataset.sourceModelError);await wait(()=>w.hab?.userData.equipmentFixtures?.userData.items?.water);
 const item=w.hab.userData.equipmentFixtures.userData.items.water,rack=item.parent;
 const initial=equipmentState(m).pack.water,stock=m.surface.cabins.hab.waterL;
 const cases=[{name:'ordinary direct',dx:.188,dz:-.63,expect:'stored'},{name:'close left shoulder',dx:-.4,dz:-.6,expect:'stored'},{name:'close middle',dx:0,dz:-.8,expect:'stored'},{name:'close left offset',dx:-.2,dz:-.7,expect:'stored'},{name:'source rack side obstructed',dx:.6,dz:-.7,expect:'cancelled'},{name:'far from actual pouch',dx:-.6,dz:-.9,expect:'not-started'},{name:'pause returns original pouch',dx:-.4,dz:-.6,expect:'pause'}];
 for(const a of cases){
  const x=RACK_SITE.x+a.dx,z=RACK_SITE.z+a.dz;Object.assign(m.surface.interior,{x,z});m.player.yawRad=Math.PI;m.player.bodyYawRad=Math.PI;
  assert(canWalk('hab',x,z,.28,doorClearance(m.surface)));assert.equal(currentTarget(m),'equipment-rack');
  w.cameraFrame();w.updateHUD();const pos={...m.surface.interior},prior=equipmentState(m).pack.water,water=m.surface.cabins.hab.waterL,origP=item.position.clone(),origQ=item.quaternion.clone();
  w.use();assert.equal(w.overlay,'inventory');await w.packPhysical('water');
  if(a.expect==='not-started'){assert(!w._pickup);assert.match(notices.at(-1),/open front of the rack/);assert.equal(equipmentState(m).pack.water,prior);assert.equal(m.surface.cabins.hab.waterL,water);console.log(a.name,notices.at(-1));continue;}
  assert(w._pickup,JSON.stringify(notices.slice(-5)));const tx=w._pickup;let carried=false,frames=0;
  for(let i=0;i<200&&w._pickup;i++){
   w.keys.add('KeyW');w.keys.add('KeyD');w.stepSimulation({forward:1,right:1},1/60);w.cameraFrame(i*1000/60,w.input());assert.equal(m.surface.interior.x,pos.x);assert.equal(m.surface.interior.z,pos.z);
   if(w._pickup?.phase==='carry'){carried=true;frames++;assert(item.parent===w.player);assert(item.visible);assert.equal(equipmentState(m).pack.water,prior);assert.equal(m.surface.cabins.hab.waterL,water);
    if(a.expect==='pause'&&frames>12){w.toggle('inventory');assert(!w._pickup);w.toggle(null);break;}
   }
  }
  assert.equal(!!w._pickup,false);assert.equal(item.parent,rack);assert(item.position.distanceTo(origP)<1e-7);assert(item.quaternion.angleTo(origQ)<1e-6);
  if(a.expect==='stored'){assert(carried);assert.equal(tx.phase,'stored');assert(tx.minDistance<=.028);assert.equal(equipmentState(m).pack.water,prior+1);assert.equal(m.surface.cabins.hab.waterL,water-.25);}
  else{assert.equal(tx.phase,'cancelled');assert.equal(equipmentState(m).pack.water,prior);assert.equal(m.surface.cabins.hab.waterL,water);if(a.expect==='cancelled')assert(!carried);else assert(carried);}
  assert.equal(m.vehicleControl.owner,'crew');assert.equal(w.settings.camera,'first-person');assert.equal(mem.size,0);
  console.log(a.name,tx.phase,'contact mm',1000*tx.minDistance,'carry frames',frames,'stock',m.surface.cabins.hab.waterL,'pack',equipmentState(m).pack.water);
 }
 assert.equal(equipmentState(m).pack.water,initial+4);assert.equal(m.surface.cabins.hab.waterL,stock-1);
 // A source pouch temporarily not visible is never replaced with a detached,
 // synthetic stand-in or transferred while missing.
 Object.assign(m.surface.interior,{x:RACK_SITE.x+.188,z:RACK_SITE.z-.63});w.cameraFrame();w.updateHUD();w.use();assert.equal(w.overlay,'inventory');item.visible=false;
 await w.packPhysical('water');assert(!w._pickup);assert.equal(equipmentState(m).pack.water,initial+4);assert.equal(m.surface.cabins.hab.waterL,stock-1);assert.equal(item.parent,rack);w.toggle(null);item.visible=true;

 // Actual backpack Use button, with the four genuine physically packed pouches.
 w.toggle('inventory');let use=document.querySelector('[data-inventory-action="water:use"]');
 assert(use);assert(use.disabled);const waterBefore=m.surface.cabins.hab.waterL,packBefore=equipmentState(m).pack.water;
 use.fire('click');assert.equal(equipmentState(m).pack.water,packBefore);assert.equal(m.surface.cabins.hab.waterL,waterBefore);w.toggle(null);
 // Advance only the original valid 0.1s cabin simulation steps (no seeded injury,
 // no inventory insertion). Let genuine finite air/power and suit reserve run down.
 const {stepCabin}=await import('../src/interior-state-mars-v124.mjs');let ticks=0;
 while(m.player.healthPercent>97&&ticks++<100000)stepCabin(m,{},.1);
 assert(m.player.healthPercent<=97&&m.player.healthPercent>90);assert.equal(m.player.oxygenPercent,0);assert.equal(m.surface.cabins.hab.airSeconds,0);
 const health=m.player.healthPercent;w.cameraFrame();w.updateHUD();w.toggle('inventory');use=document.querySelector('[data-inventory-action="water:use"]');assert(use&&!use.disabled);use.fire('click');
 assert.equal(equipmentState(m).pack.water,packBefore-1);assert.equal(m.surface.cabins.hab.waterL,waterBefore);assert.equal(m.player.healthPercent,health+2);
 assert.equal(m.vehicleControl.owner,'crew');assert.equal(mem.size,0);console.log('actual Use button consumes one physically packed water pouch after',ticks,'ordinary cabin ticks. Health',health,'→',m.player.healthPercent,'pack',packBefore,'→',equipmentState(m).pack.water,'station',m.surface.cabins.hab.waterL,'L unchanged; no separate hydration value.');
}finally{w.destroy();}
