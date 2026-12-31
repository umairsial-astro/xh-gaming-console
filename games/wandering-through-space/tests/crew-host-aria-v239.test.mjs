import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readFile as readAsset} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import * as T from '../vendor/three/three.module.min.js';
import '../qa/node-gltf-shim.mjs';
import {SurfaceWorld} from '../src/surface-world-mobile-controls-v149.mjs';
import {makeMission,DEFAULT_SETTINGS} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {rememberCrewLocation,readCrewLocation,poseToShip,deckMetric,createLiftState,BRIDGE_LIFT} from '../src/decks-state-v160.mjs';
import {startFlight,engage} from '../src/navigation-flight-v160.mjs';
import {BODIES,positionKm} from '../src/cosmos-data-v160.mjs';
import {LOCAL_SPACE} from '../src/local-space-state-v105.mjs';
import {SurfaceAudio} from '../src/surface-audio-astra-v159.mjs';
import {SILENT_CONTEXT,canPlay} from '../src/astra-audio-pack-v143.mjs';
import {FOLEY_ASSETS} from '../assets/audio/foley/manifest-v143.mjs';
import {BOUNDARY_WARNING_ASSETS} from '../assets/audio/foley/manifest-boundary-v158.mjs';
const nativeFetch=globalThis.fetch;
// Actual current HTML and modules, deterministic DOM/device fixture, not a physical phone.
const buildHTML=await readFile(new URL('../index.html',import.meta.url),'utf8');
const mapped=JSON.parse(buildHTML.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
assert.equal(mapped['./src/decks-v160.mjs'],'./src/decks-v160.mjs?rev=0.10.55.132');
assert.equal(mapped['./src/surface-world-mobile-controls-v149.mjs'],'./src/surface-world-mobile-controls-v149.mjs?rev=0.10.55.209');
assert.equal(mapped['./src/astra-compact-chart-v235.mjs'],'./src/astra-compact-chart-v235.mjs?rev=0.10.55.207');
const headerBuild=buildHTML.match(/id="build-id">(0\.10\.55\.(\d+))<\/span>/),footerBuild=buildHTML.match(/<span>VER\. (0\.10\.55\.\d+)<\/span>/);assert(headerBuild&&footerBuild,'current development build and footer must be present');assert(Number(headerBuild[2])>=102,'source basis update or a later candidate is required');assert.equal(headerBuild[1],footerBuild[1],'visible build ID and footer agree');
const markup=JSON.parse(execFileSync('python',['-c',`from lxml import html\nimport json,sys\nr=html.parse(sys.argv[1]).getroot()\ndef n(e):return {'tag':e.tag,'attrs':dict(e.attrib),'text':e.text or '', 'children':[n(c) for c in e if isinstance(c.tag,str)]}\nprint(json.dumps(n(r)))`,new URL('../index.html',import.meta.url).pathname],{encoding:'utf8',maxBuffer:2e6}));
class Hub{constructor(){this.events=new Map();}addEventListener(k,fn,o){const a=this.events.get(k)||[];const item={fn,o};a.push(item);this.events.set(k,a);o?.signal?.addEventListener?.('abort',()=>this.removeEventListener(k,fn),{once:true});}removeEventListener(k,fn){this.events.set(k,(this.events.get(k)||[]).filter(x=>x.fn!==fn));}fire(k,extra={}){const e={type:k, target:this,preventDefault(){},stopPropagation(){},stopImmediatePropagation(){this.stopped=true},...extra};for(const item of [...(this.events.get(k)||[])]){if(item.o?.signal?.aborted)continue;item.fn(e);if(item.o?.once)this.removeEventListener(k,item.fn);if(e.stopped)break;}return e;}count(k){return(this.events.get(k)||[]).filter(x=>!x.o?.signal?.aborted).length;}}
const ctx={clearRect(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},strokeRect(){},fillRect(){},save(){},restore(){},translate(){},rotate(){},fillText(){},arc(){},drawImage(){},setTransform(){},strokeText(){},measureText(s){return{width:s.length*8}},createLinearGradient(){return{addColorStop(){}}},createRadialGradient(){return{addColorStop(){}}}};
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

// The world/controller/physics/camera/audio are the production classes. Only
// browser facilities, the renderer sink and audio-device transport are faked.
const manifest=JSON.parse(await readAsset(new URL('../assets/audio/manifest.json',import.meta.url),'utf8'));
manifest.assets.push(...FOLEY_ASSETS,...BOUNDARY_WARNING_ASSETS,{...BOUNDARY_WARNING_ASSETS[0],id:'game-resource-warning'});
class AudioDevice{
 constructor(){this.context={...SILENT_CONTEXT};this.voices=new Set();this.calls=[];this.audioContext=null;}
 async unlock(){this.audioContext={state:'running'};}async init(){}async load(){}
 getAsset(id){return manifest.assets.find(a=>a.id===id);}setVolume(){}
 setContext(c){this.context={...c};for(const v of [...this.voices])if(!canPlay(v.asset,c))v.stop();}
 async play(id,opts){
  const asset=this.getAsset(id),context=opts.contactEvent?{...this.context,hullContact:true}:this.context;
  assert.ok(asset,id);assert.ok(canPlay(asset,context),id);if(opts.guard&&!opts.guard())return null;
  this.calls.push({id,...opts});const voice={asset,stop:()=>this.voices.delete(voice),setGain(){},setRate(){}};
  this.voices.add(voice);return voice;
 }
 stopAll(){for(const v of [...this.voices])v.stop();}async dispose(){this.stopAll();this.audioContext=null;}
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const closeTo=(actual,expected,label)=>assert.ok(Math.abs(actual-expected)<1e-7,`${label}: ${actual} != ${expected}`);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
async function createWorld(saved){
 document.hidden=false;rafs.clear();rotate('landscape-primary',844,390);
 root.dataset.mobileLandscape='true';body.dataset.screen='crash';$('crash').hidden=false;
 const m=initializeAstraStart({...makeMission(),pendingAstraStart:true});
 Object.assign(m.carrierVisit,{x:3.2,z:-.85,yaw:0,pitch:0});rememberCrewLocation(m,saved);
 assert.deepEqual(readCrewLocation(m),saved,'fixture is a valid saved crew location');
 const cfg={...DEFAULT_SETTINGS,camera:'first-person',quality:'low',sound:false},notices=[];
 const w=new SurfaceWorld($('crash'),m,cfg,{onPause(){},onNotice:n=>notices.push(n)});
 assert.equal(await w.sourceModelsReady,true);await wait(()=>w._carrierView?.deck&&w.crewDeck?.active);
 w.cameraFrame();w.updateHUD();
 const camera=w.camera,actor=w.player,draws=[];
 w.stage.draw=(scene,view,t)=>draws.push({scene,view,t});
 w.audio.destroy();cfg.sound=true;
 const device=new AudioDevice();w.audio=new SurfaceAudio(cfg,m,{pack:device});w.audio.activate();await w.audio.starting;
 const audioFrames=[],update=w.audio.update;
 w.audio.update=function(dt,opts){audioFrames.push({dt,...opts});return update.call(this,dt,opts);};
 async function tick(t){
  const callback=rafs.get(w.raf);assert.equal(typeof callback,'function','native world schedules the next frame');
  rafs.delete(w.raf);callback(t);await flush();
 }
 return {w,m,cfg,device,audioFrames,draws,camera,actor,notices,tick};
}
function course(m){
 const lookup=id=>BODIES.find(b=>b.id===id),now=Date.now();
 const f=m.astraNavigation=startFlight(lookup('mars'),positionKm('mars',now));
 assert.ok(engage(f,lookup('earth'),positionKm('earth',now),{speed:10000,warp:1}));return f;
}


test('actual optional compartment accessibility follows room, lift and native passage return',async()=>{
 const label=()=>$('world-host').getAttribute('aria-label'),check=(w,name)=>{
  const before=JSON.stringify(w.m);w.updateHUD();assert.equal(JSON.stringify(w.m),before,'presentational only');assert.equal($('coordinates').textContent,'ASTRA / '+name);assert(label().startsWith('Walkable Astra · '+name+';'),label());assert.match(label(),/WASD or joystick.*drag to look.*M opens crew deck plan/);assert(!label().includes('Transit corridor'));assert.equal($('world-map').getAttribute('aria-label'),'Expand current Astra crew deck plan');
 };
 async function run(saved,f){const h=await createWorld(saved);try{await f(h.w,h.m,h.tick);}finally{h.w.destroy();rafs.clear();}}
 await run({area:'passage',index:0,room:0,x:3.2,z:-1.15,yaw:Math.PI,pitch:0},async(w,m,tick)=>{
  check(w,'Bridge passage');document.fire('keydown',{code:'KeyW',target:$('world-host')});w.last=1000;w.acc=0;w.lastHUD=1000;await tick(1000);for(let i=1;i<=20;i++)await tick(1000+i*50);assert(!w.crewDeck.active);assert.equal(readCrewLocation(m),null);w.updateHUD();assert.equal(label(),'Walkable Astra · Transit corridor; WASD or joystick moves, drag to look, E for nearby interactions, M opens carrier plan.');assert.equal($('world-map').getAttribute('aria-label'),'Expand Astra carrier floor plan');
 });
 await run({area:'hall',index:0,room:0,x:0,z:0,yaw:0,pitch:0},async(w)=>check(w,'Central hall'));
 await run({area:'lift',index:BRIDGE_LIFT,room:0,x:0,z:0,yaw:-Math.PI/2,pitch:0,lift:{...createLiftState('lower'),phase:'moving',door:0,progress:.3}},async(w,m)=>{
  check(w,'Lift BRIDGE');for(let i=0;i<800;i++)w.stepSimulation({},1/60);assert.equal(m.crewLocation.lift.phase,'landed');check(w,'Lift BRIDGE');for(let i=0;i<120&&m.crewLocation.area==='lift';i++)w.stepSimulation({forward:-1},1/60);assert.equal(m.crewLocation.area,'hall');check(w,'Central hall');
 });
 await run({area:'suite',index:3,room:84,x:0,z:3.1,yaw:Math.PI,pitch:0},async(w,m)=>{
  check(w,'Suite 84');assert(!label().includes('E issues'));for(let i=0;i<120&&m.crewLocation.area==='suite';i++)w.stepSimulation({forward:1},1/60);assert.equal(m.crewLocation.area,'corridor');check(w,'Deck 2 / D · Suites 76–100');for(let i=0;i<120&&m.crewLocation.area==='corridor';i++)w.stepSimulation({forward:-1},1/60);assert.equal(m.crewLocation.area,'suite');check(w,'Suite 84');
 });
 await run({area:'suite',index:3,room:84,x:0,z:-2,yaw:Math.PI,pitch:0},async(w,m)=>{check(w,'Suite 84');assert(label().includes('E issues the crew suit and oxygen'));assert(!$('world-interact').hidden);assert.equal($('world-interact').getAttribute('aria-label'),'Wear crew suit and oxygen');assert(!m.crewKits?.includes(84));});
});

test('crew map owns local title and legend while celestial atlas owns its independent title',async()=>{
 const h=await createWorld({area:'passage',index:0,room:0,x:3.2,z:-1.15,yaw:Math.PI,pitch:0});
 const {w,m}=h;try{
  const before=JSON.stringify(m);w.toggle('map');assert.equal(w.overlay,'map');assert.equal($('map-title').textContent,'Astra / Bridge passage');assert.equal($('map-subtitle').textContent,'CREW DECK PLAN / METRES');
  assert.match($('waypoint-label').textContent,/White arrow/);assert.equal($('surface-map').querySelector('[data-map-scope="local"]').textContent,'Crew deck');
  const pending=w.atlasBridge.open();assert.equal(w.atlasBridge.active,true);assert.equal($('map-title').textContent,'Celestial reference atlas');
  w.updateHUD();w.updateWaypoint();assert.equal($('map-title').textContent,'Celestial reference atlas');assert.match($('map-subtitle').textContent,/SOLAR SYSTEM/);
  w.atlasBridge.close({refresh:true});await pending;assert.equal($('map-title').textContent,'Astra / Bridge passage');assert.match($('waypoint-label').textContent,/White arrow/);assert.equal(JSON.stringify(m),before);
 }finally{w.destroy();rafs.clear();}
});

// Real atlas module and actual game overlay, with a scoped native DOM fixture
// supporting its shadow markup. This verifies JS lifecycle/state, not browser
// layout, hardware rendering or a physical touch device.
test('mounted celestial reference selection and mark survive crew HUD refresh, without changing mission travel state',async()=>{
 const h=await createWorld({area:'passage',index:0,room:0,x:3.2,z:-1.15,yaw:Math.PI,pitch:0});
 const {w,m}=h,proto=El.prototype,prior=Object.getOwnPropertyDescriptor(proto,'innerHTML');
 const parse=s=>JSON.parse(execFileSync('python',['-c',`from lxml import html
import json,sys
r=html.fragment_fromstring(sys.stdin.read(),create_parent='div')
def n(e):return {'tag':e.tag,'attrs':dict(e.attrib),'text':e.text or '', 'children':[n(c) for c in e if isinstance(c.tag,str)]}
print(json.dumps([n(c) for c in r if isinstance(c.tag,str)]))`],{input:s,encoding:'utf8',maxBuffer:2e6}));
 const from=n=>{const e=new El(n.tag,n.attrs);e._atlasFixture=true;e.textContent=n.text;e.append(...n.children.map(from));return e;};
 proto.attachShadow=function(){const shadow=new El('div');shadow._atlasFixture=true;this.shadowRoot=shadow;return shadow;};
 proto.after=function(node){this.parent.insertBefore(node,this.parent.children[this.parent.children.indexOf(this)+1]??null);};
 Object.defineProperty(proto,'innerHTML',{...prior,set(s){if(!this._atlasFixture)return prior.set.call(this,s);this._inner=s;this.replaceChildren(...parse(s).map(from));}});
 try{
  const before=structuredClone(m);w.toggle('map');assert.equal($('map-title').textContent,'Astra / Bridge passage');
  assert.equal(await w.atlasBridge.open(),true,'actual atlas mounts with real module');
  const mount=$('surface-map').querySelector('[data-astro-mount]'),shadow=mount.children[0].shadowRoot;assert.ok(shadow);
  shadow.querySelector('[data-layer="neighbors"]').fire('click');
  const list=shadow.querySelector('.list'),barnard=list.querySelector('[data-id="barnard"]');assert.ok(barnard);
  list.fire('click',{target:barnard,detail:1});shadow.querySelector('.mark').fire('click');
  assert.equal(m.astronomyReference.selected.neighbors,'barnard');assert.equal(m.astronomyReference.marks.neighbors,'barnard');
  const reference=structuredClone(m.astronomyReference);w.updateHUD();w.updateWaypoint();
  assert.equal($('map-title').textContent,'Celestial reference atlas');assert.match($('map-subtitle').textContent,/SOLAR SYSTEM/);assert.deepEqual(m.astronomyReference,reference);
  w.atlasBridge.close({refresh:true});assert.equal($('map-title').textContent,'Astra / Bridge passage');assert.match($('waypoint-label').textContent,/White arrow/);
  const after=structuredClone(m);delete after.astronomyReference;delete before.astronomyReference;assert.deepEqual(after,before);
 }finally{w.destroy();rafs.clear();delete proto.attachShadow;delete proto.after;Object.defineProperty(proto,'innerHTML',prior);}
});
