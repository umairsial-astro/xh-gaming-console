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

test('native frame advances crew movement, mission time and course once, with collision-resolved deck audio',async()=>{
 const saved={area:'hall',index:0,room:0,x:0,z:0,yaw:0,pitch:0};
 const h=await createWorld(saved),{w,m,tick,camera,actor,device,audioFrames,draws}=h;
 try{
  const f=course(m),beforeTime=m.elapsedSimulationSeconds,before=w.crewDeck.view.pose;
  const native={x:m.carrierVisit.x,z:m.carrierVisit.z,yaw:m.carrierVisit.yaw};
  document.fire('keydown',{code:'KeyW',target:$('world-host')});
  assert.equal(w.input().forward,1);assert.equal(w.overlay,null);
  w.last=1000;w.acc=0;w.lastHUD=1000;
  await tick(1000);assert.equal(f.route.t,0,'course baseline frame does not advance');
  for(let i=1;i<=20;i++)await tick(1000+i*50);
  closeTo(distance(w.crewDeck.view.pose,before),1.45,'native standing pace over one second');
  closeTo(m.elapsedSimulationSeconds-beforeTime,LOCAL_SPACE.clockRate,'single mission clock advancement');
  closeTo(f.route.t,1,'single stellar course advancement');
  closeTo(audioFrames.reduce((n,o)=>n+(o.deckTravelM||0),0),1.45,'audio receives actual physical travel');
  assert.ok(audioFrames.filter(o=>o.deckTravelM>0).every(o=>o.terrain==='metal'&&o.speed>0));
  assert.ok(w.audio.events>=1&&device.calls.some(o=>o.id==='metal-deck-contact'));
  assert.ok(!device.calls.some(o=>o.id==='footsteps-fine-regolith'||o.id==='mars-wind'));
  assert.deepEqual({x:m.carrierVisit.x,z:m.carrierVisit.z,yaw:m.carrierVisit.yaw},native,'saved bridge anchor stays stationary');
  assert.equal(w.camera,camera);assert.equal(w.player,actor);assert.equal(w.activeScene(),w.crewDeck.scene);
  assert.ok(actor.userData.astraFPP?.active);assert.equal(camera.fov,69);
  assert.ok(draws.every(d=>d.scene===w.crewDeck.scene&&d.view===camera));
  assert.equal(document.getElementById('crew-decks'),null,'no separate fullscreen crew controller');
  document.fire('keyup',{code:'KeyW',target:$('world-host')});

  const snapshot=()=>JSON.stringify({crew:readCrewLocation(m),clock:m.elapsedSimulationSeconds,flight:m.astraNavigation});
  w.toggle('map');const paused=snapshot(),drawCount=draws.length;
  await tick(2500);await tick(3000);
  assert.equal(snapshot(),paused);assert.equal(draws.length,drawCount);assert.equal(device.voices.size,0);
  assert.ok(audioFrames.at(-1).paused,'map overlay pauses the native audio path');
  w.toggle(null);visible(false);const hidden=snapshot();await tick(3500);await tick(4000);
  assert.equal(snapshot(),hidden);assert.ok(audioFrames.at(-1).paused);assert.equal(device.voices.size,0);
  visible(true);

  w.setStance('crouch');assert.equal(m.player.stance,'crouch');
  const crouchStart=w.crewDeck.view.pose;document.fire('keydown',{code:'KeyW',target:$('world-host')});
  w.last=4500;w.acc=0;
  for(let i=1;i<=10;i++)await tick(4500+i*50);
  closeTo(distance(w.crewDeck.view.pose,crouchStart),1.45*.56*.5,'native crouch pace');
  assert.equal($('posture-control').hidden,false);assert.equal($('posture-label').textContent,'CROUCH');
 }finally{w.destroy();rafs.clear();document.hidden=false;}
});

test('native input walks back through the passage without disposing the shared camera, astronaut or deck',async()=>{
 const saved={area:'passage',index:0,room:0,x:3.2,z:-1.15,yaw:Math.PI,pitch:0};
 const {w,m,tick,camera,actor,audioFrames}=await createWorld(saved);
 let disposed=0;
 const sharedGeometry=new Set();actor.traverse(o=>{if(o.geometry)sharedGeometry.add(o.geometry);});
 w._carrierView.deck.traverse(o=>{if(o.geometry)sharedGeometry.add(o.geometry);});
 for(const g of sharedGeometry)g.addEventListener('dispose',()=>disposed++);
 try{
  const f=course(m),start=w.crewDeck.view.pose,time=m.elapsedSimulationSeconds,anchor=structuredClone(m.spaceTravel.anchor);
  assert.equal(w._carrierView.deck.parent,w.crewDeck.scene,'passage borrows the native visible deck');
  document.fire('keydown',{code:'KeyW',target:$('world-host')});w.last=1000;w.acc=0;w.lastHUD=1000;
  await tick(1000);assert.equal(f.route.t,0,'course baseline frame does not advance');
  for(let i=1;i<=20;i++)await tick(1000+i*50);
  assert.equal(w.crewDeck.active,false);assert.equal(readCrewLocation(m),null);
  closeTo(m.carrierVisit.x,start.x,'native return x');closeTo(m.carrierVisit.z,start.z+1.45,'native return z');
  closeTo(m.carrierVisit.yaw,Math.PI,'native return heading');
  closeTo(m.elapsedSimulationSeconds-time,LOCAL_SPACE.clockRate,'return boundary advances the clock once');
  closeTo(f.route.t,1,'return boundary advances course once');
  closeTo(audioFrames.reduce((n,o)=>n+(o.deckTravelM||0),0),1.45,'audio travel remains continuous across return');
  assert.deepEqual(m.spaceTravel.anchor,anchor);assert.equal(w.camera,camera);assert.equal(w.player,actor);
  assert.equal(w._carrierView.deck.parent,w._carrierView.scene);assert.equal(w.activeScene(),w._carrierView.scene);
  assert.ok(actor.userData.astraFPP?.active);assert.equal(disposed,0,'room cleanup never disposes borrowed source geometry');
  assert.equal(w.input().forward,1,'held native movement survives crossing');
 }finally{w.destroy();rafs.clear();}
});

test('a saved moving lift uses the native clock and freezes during overlays and hidden frames without footsteps',async()=>{
 const lift={...createLiftState('lower'),phase:'moving',door:0,progress:.3};
 const saved={area:'lift',index:BRIDGE_LIFT,room:0,x:0,z:0,yaw:.4,pitch:-.1,lift};
 const {w,m,tick,audioFrames,device}=await createWorld(saved);
 try{
  const before=w.crewDeck.view.pose,time=m.elapsedSimulationSeconds;
  w.last=1000;w.acc=0;w.lastHUD=1000;
  for(let i=1;i<=10;i++)await tick(1000+i*50);
  assert.ok(w.crewDeck.view.pose.y>before.y);closeTo(distance(w.crewDeck.view.pose,before),0,'lift has no horizontal walking');
  closeTo(m.elapsedSimulationSeconds-time,LOCAL_SPACE.clockRate*.5,'lift shares the mission clock');
  assert.ok(audioFrames.every(o=>!o.deckTravelM));assert.ok(!device.calls.some(o=>o.id==='metal-deck-contact'));
  w.toggle('map');const paused=structuredClone(m.crewLocation),timePaused=m.elapsedSimulationSeconds;
  await tick(2500);await tick(3000);assert.deepEqual(m.crewLocation,paused);assert.equal(m.elapsedSimulationSeconds,timePaused);
  w.toggle(null);visible(false);await tick(3500);assert.deepEqual(m.crewLocation,paused);
  visible(true);
 }finally{w.destroy();rafs.clear();document.hidden=false;}
});

test('actual native hide/show and overlay open/close with no RAF cannot bank paused route time',async()=>{
 const h=await createWorld({area:'hall',index:0,room:0,x:0,z:0,yaw:0,pitch:0}),{w,m,tick}=h;
 try {const f=course(m);w.last=1000;w.acc=0;await tick(1000);await tick(1050);closeTo(f.route.t,.05,'active initial motion');
  const frozen=()=>structuredClone({flight:f,pose:m.astraWorldPose,missionTime:m.elapsedSimulationSeconds,owner:m.carrierVisit.mode,anchor:m.spaceTravel.anchor});
  const before=frozen();visible(false);visible(true);await tick(11050);assert.deepEqual(frozen(),before,'ten seconds hidden without native RAF must not be banked');
  await tick(11100);closeTo(f.route.t,.10,'fresh resumed real time only');
  const beforeMap=frozen();w.toggle('map');w.toggle(null);await tick(21100);assert.deepEqual(frozen(),beforeMap,'map with no RAF must not bank route time');
  await tick(21150);closeTo(f.route.t,.15,'fresh map resume interval');
  const beforeInventory=frozen();w.toggle('inventory');w.toggle(null);await tick(31150);assert.deepEqual(frozen(),beforeInventory,'inventory with no RAF must not bank route or local clock time');
  await tick(31200);closeTo(f.route.t,.20,'fresh inventory resume interval');
  // The actual production navigation modal sets this same overlay value and
  // explicitly delegates its route frame to the world (worldOwned=true).
  // The fixture does not implement native shadow DOM, so assert the native
  // world loop under precisely that screen state rather than fake a click.
  const beforeNav=frozen(),loc=structuredClone(readCrewLocation(m));w.overlay='navigation';await tick(31250);await tick(31300);
  closeTo(f.route.t,.30,'navigation computer uses one live world course clock');
  assert.equal(m.elapsedSimulationSeconds,beforeNav.missionTime,'modal pauses local player walk/clock');
  assert.deepEqual(readCrewLocation(m),loc);assert.ok(f.coveredKm>beforeNav.flight.coveredKm);
  assert.notDeepEqual(m.astraWorldPose.positionKm,beforeNav.pose.positionKm);
  assert.equal(m.carrierVisit.mode,beforeNav.owner);assert.deepEqual(m.spaceTravel.anchor,beforeNav.anchor);
  w.overlay=null;w.last=0;w.acc=0;await tick(31350);
  closeTo(f.route.t,.35,'closing flight computer preserves live course timeline');

 }finally{w.destroy();rafs.clear();document.hidden=false;}
});
