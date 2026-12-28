import {isolatedStartupMenu} from './source-startup-fixture-v222.mjs';
import {fetchLocal} from "../qa/node-gltf-shim.mjs"; const nativeFetch=globalThis.fetch;
import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {execFileSync} from 'node:child_process';import * as T from '../vendor/three/three.module.min.js';import {makeMission,saveSlot,loadSlot} from '../src/state-mars-v119.mjs';import {ensureSurface,terrainHeight} from '../src/surface-physics-machinery-mars-v124.mjs';
// Actual current HTML and modules, deterministic DOM/device fixture, not a physical phone.
const markup=JSON.parse(execFileSync('python',['-c',`from lxml import html\nimport json,sys\nr=html.parse(sys.argv[1]).getroot()\ndef n(e):return {'tag':e.tag,'attrs':dict(e.attrib),'text':e.text or '', 'children':[n(c) for c in e if isinstance(c.tag,str)]}\nprint(json.dumps(n(r)))`,new URL('../index.html',import.meta.url).pathname],{encoding:'utf8',maxBuffer:2e6}));
class Hub{constructor(){this.events=new Map();}addEventListener(k,fn,o){const a=this.events.get(k)||[];const item={fn,o};a.push(item);this.events.set(k,a);o?.signal?.addEventListener?.('abort',()=>this.removeEventListener(k,fn),{once:true});}removeEventListener(k,fn){this.events.set(k,(this.events.get(k)||[]).filter(x=>x.fn!==fn));}fire(k,extra={}){const e={type:k, target:this,preventDefault(){},stopPropagation(){},stopImmediatePropagation(){this.stopped=true},...extra};for(const item of [...(this.events.get(k)||[])]){if(item.o?.signal?.aborted)continue;item.fn(e);if(item.o?.once)this.removeEventListener(k,item.fn);if(e.stopped)break;}return e;}count(k){return(this.events.get(k)||[]).filter(x=>!x.o?.signal?.aborted).length;}}
const ctx={clearRect(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},strokeRect(){},fillRect(){},save(){},restore(){},translate(){},rotate(){},fillText(){},arc(){},drawImage(){},setTransform(){},strokeText(){},measureText(s){return{width:s.length*8}},createLinearGradient(){return{addColorStop(){}}},createRadialGradient(){return{addColorStop(){}}}};
const camel=k=>k.replace(/-([a-z])/g,(_,c)=>c.toUpperCase());let document,window;
class El extends Hub{constructor(tag='div',attrs={}){super();this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.attrs={};this.hidden=false;this.disabled=false;this.value='';this.textContent='';this.className='';this.style={setProperty(k,v){this[k]=v;},removeProperty(k){delete this[k];}};this.width=1080;this.height=741;this.classList={toggle:(k,on)=>{const w=new Set(this.className.split(/\s+/));on?w.add(k):w.delete(k);this.className=[...w].join(' ')},add:k=>this.classList.toggle(k,true),remove:k=>this.classList.toggle(k,false),contains:k=>this.className.split(/\s+/).includes(k)};for(const [k,v] of Object.entries(attrs))this.setAttribute(k,v);}
 setAttribute(k,v){this.attrs[k]=String(v);if(k==='id')this.id=String(v);if(k==='class')this.className=String(v);if(k==='hidden')this.hidden=true;if(k==='disabled')this.disabled=true;if(k==='value')this.value=String(v);if(k.startsWith('data-'))this.dataset[camel(k.slice(5))]=String(v);}
 getAttribute(k){return this.attrs[k]??null;}removeAttribute(k){delete this.attrs[k];if(k==='hidden')this.hidden=false;if(k.startsWith('data-'))delete this.dataset[camel(k.slice(5))];}toggleAttribute(k,v){v?this.setAttribute(k,''):this.removeAttribute(k);}
 get nextSibling(){if(!this.parent)return null;return this.parent.children[this.parent.children.indexOf(this)+1]||null;}get parentNode(){return this.parent;}get parentElement(){return this.parent;}get ownerDocument(){return document;}get options(){return this.children;}
 append(...xs){for(const x of xs){if(typeof x==='string')continue;x.remove();x.parent=this;this.children.push(x);}}appendChild(x){this.append(x);return x;}remove(){if(this.parent){this.parent.children=this.parent.children.filter(c=>c!==this);this.parent=null;}}
 replaceChildren(...xs){for(const c of [...this.children])c.remove();this.append(...xs);}insertBefore(x,r){if(r==null){this.append(x);return x;}x.remove();const i=this.children.indexOf(r);assert(i>=0);x.parent=this;this.children.splice(i,0,x);}insertAdjacentElement(_,x){x.remove();const i=this.parent.children.indexOf(this);x.parent=this.parent;this.parent.children.splice(i+1,0,x);}replaceWith(x){this.parent.insertBefore(x,this);this.remove();}
 contains(x){return this===x||this.children.some(c=>c.contains(x));}matches(q){if(q.includes(','))return q.split(',').some(x=>this.matches(x.trim()));if(q.includes(':not([hidden])'))return !this.hidden&&this.matches(q.replace(':not([hidden])',''));if(q.replace(/\[.*?\]/g,'').includes(' ')){const i=q.lastIndexOf(' ');return this.matches(q.slice(i+1))&&!!this.parent?.closest(q.slice(0,i));}let attr=q.match(/\[([^=\]]+)(?:="([^"\]]*)")?\]/);if(attr){const [full,k,v]=attr,val=k.startsWith('data-')?this.dataset[camel(k.slice(5))]:this.attrs[k];if(v===undefined?val===undefined:val!==v)return false;q=q.replace(full,'');}const id=q.match(/#([a-zA-Z0-9_-]+)/);if(id&&this.id!==id[1])return false;q=q.replace(/#[a-zA-Z0-9_-]+/g,'');const classes=[...q.matchAll(/\.([a-zA-Z0-9_-]+)/g)];if(classes.some(x=>!this.classList.contains(x[1])))return false;q=q.replace(/\.[a-zA-Z0-9_-]+/g,'');return !q||q==='*'||this.tagName.toLowerCase()===q.toLowerCase();}
 closest(q){return this.matches(q)?this:this.parent?.closest(q);}querySelectorAll(q){const a=[];for(const c of this.children){if(c.matches(q))a.push(c);a.push(...c.querySelectorAll(q));}return a;}querySelector(q){return this.querySelectorAll(q)[0]||null;}
 getBoundingClientRect(){return {left:0,top:0,width:window.innerWidth,height:window.innerHeight};}getContext(k){if(k!=='2d'||this.id==='stars'||this.className==='scene-canvas')return null;return ctx;}
 focus(){document.activeElement=this;}setPointerCapture(){}releasePointerCapture(){}requestPointerLock(){}scrollIntoView(){}cloneNode(){const n=new El(this.tagName,this.attrs);n.textContent=this.textContent;n.style={...this.style};return n;}
 set innerHTML(h){this._inner=h;this.replaceChildren();for(const m of h.matchAll(/<(button|a|p) id="([^"]+)"([^>]*)>/g))this.append(new El(m[1],{id:m[2],...(m[3].includes('hidden')?{hidden:''}:{})}));}get innerHTML(){return this._inner||'';}}
function make(n){const e=new El(n.tag,n.attrs);e.textContent=n.text;e.append(...n.children.map(make));return e;}
const root=make(markup),body=root.querySelector('body');document=new Hub();Object.assign(document,{body,documentElement:root,activeElement:body,hidden:false,fullscreenEnabled:true,fullscreenElement:null,createElement:t=>new El(t),getElementById:id=>root.querySelector('#'+id),querySelector:s=>root.querySelector(s),querySelectorAll:s=>root.querySelectorAll(s),exitFullscreen:async()=>{document.fullscreenElement=null},exitPointerLock(){this.pointerLockElement=null;}});globalThis.document=document;
const mem=new Map(),storage={getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};const original=ensureSurface(makeMission());Object.assign(original.surface.flight,{piloting:true,altitudeM:170,x:650,z:100,heading:0,energyPercent:89,bank:.04,pitch:.02});original.surface.travel={mode:'travel',blend:1,departureQueued:false};original.player.positionM=[650,terrainHeight(650,100)+170,100];const {beginManualSpace,MANUAL}=await import('../src/manual-space-state-v124.mjs');assert(beginManualSpace(original,{terrainHeight,extentM:8e6,ceilingM:170,accessStowed:true}).ok);original.manualSpace.positionM=[0,2000,0];original.spaceTravel.altitudeM=2000;assert(saveSlot(storage,1,original).ok);
window=new Hub();const orientation=Object.assign(new Hub(),{type:'portrait-primary',lock:async()=>{throw Error('fixture native lock denied')},unlock(){}});Object.assign(window,{innerWidth:390,innerHeight:844,navigator:{maxTouchPoints:5,userAgent:'Android fixture'},screen:{orientation,width:390,height:844},visualViewport:new Hub(),location:{href:'https://fixture.invalid/game/'},localStorage:storage,matchMedia:q=>({matches:q==='(pointer: coarse)'||q==='(hover: none)',addEventListener(){}}),scrollTo(){}});const session=new Map();window.sessionStorage={getItem:k=>session.get(k)||null,setItem:(k,v)=>session.set(k,v),removeItem:k=>session.delete(k)};let reloads=0;window.location.reload=()=>reloads++;window.top=window.self=window;root.requestFullscreen=async()=>{throw Error('fixture native fullscreen denied')};globalThis.window=window;globalThis.innerWidth=390;globalThis.innerHeight=844;globalThis.devicePixelRatio=1;globalThis.ResizeObserver=class{observe(){}disconnect(){}};
let nextRaf=0,rafs=new Map();globalThis.requestAnimationFrame=fn=>{rafs.set(++nextRaf,fn);return nextRaf;};globalThis.cancelAnimationFrame=id=>rafs.delete(id);globalThis.Image=class{};let holdTextures=false,waiting=[];const actualTextureSources=[];
T.TextureLoader.prototype.load=function(url,ok,progress,fail){const t=new T.Texture();actualTextureSources.push(String(url));const fn=async()=>{try{const r=await fetchLocal(url);if(!r.ok)throw Error('source texture unavailable '+String(url));t.image=await createImageBitmap(await r.blob());t.needsUpdate=true;ok?.(t);}catch(e){fail?.(e);}};holdTextures?waiting.push(fn):queueMicrotask(fn);return t;};
const contexts=[];class Ctx{constructor(){this.state='running';this.currentTime=0;this.destination={};this.sources=new Set();this.started=0;contexts.push(this);}param(){return{value:1,setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){}};}createGain(){return{gain:this.param(),connect(){return this;},disconnect(){}};}createBiquadFilter(){return{frequency:this.param(),connect(){return this;},disconnect(){}};}createOscillator(){return{frequency:this.param(),connect(){return this;},start(){},stop(){}};}createBufferSource(){const c=this,source={playbackRate:this.param(),connect(){return this;},disconnect(){},start(){c.started++;c.sources.add(this);},stop(){c.sources.delete(this);this.onended?.();}};return source;}resume(){this.state='running';return Promise.resolve();}suspend(){this.state='suspended';return Promise.resolve();}close(){assert.equal(this.sources.size,0,'all source voices must stop before context close');this.state='closed';return Promise.resolve();}decodeAudioData(){return Promise.resolve({duration:3});}}globalThis.AudioContext=window.AudioContext=Ctx;globalThis.fetch=fetchLocal;

const $=id=>document.getElementById(id),wait=async p=>{for(let i=0;i<2500;i++){if(p())return;await new Promise(r=>setTimeout(r,4));}throw Error('timed out: '+body.dataset.screen+' '+$('world-host').dataset.sourceModels);},screen=()=>body.dataset.screen;const click=id=>{assert($(id),id);$(id).fire('click');};
const rotate=(type,w,h)=>{window.innerWidth=globalThis.innerWidth=w;window.innerHeight=globalThis.innerHeight=h;orientation.type=type;orientation.fire('change');window.fire('orientationchange');window.fire('resize');};const visible=x=>{document.hidden=!x;document.fire('visibilitychange');};const frame=t=>{const a=[...rafs.values()];rafs.clear();for(const fn of a)fn(t);};
const ready=()=>screen()==='crash'&&$('world-host').dataset.sourceModels==='ready'&&!$('source-model-loading');
function saveTo(index){click('save-mission');assert.equal(screen(),'slots');const b=root.querySelector(`[aria-label="Save to slot ${index}"]`);assert(b);b.fire('click');if(!$('overwrite').hidden)click('overwrite-yes');assert.equal(screen(),'pause-menu');return loadSlot(storage,index).mission;}
function compare(a,b){const f=x=>x.surface.flight;for(const key of ['x','z','altitudeM','heading','bank','pitch','energyPercent','vx','vz','climbMps'])assert(Math.abs(f(a)[key]-f(b)[key])<1e-7,key+' '+f(a)[key]+' '+f(b)[key]);assert.equal(a.elapsedSimulationSeconds,b.elapsedSimulationSeconds);assert.equal(a.player.oxygenPercent,b.player.oxygenPercent);assert.equal(a.surface.cabins.ship.airSeconds,b.surface.cabins.ship.airSeconds);assert.deepEqual(a.player.positionM,b.player.positionM);}


const {SurfaceWorld:World}=await import('../src/surface-world-moon-cabin-v142.mjs');let activeWorld;const oldFrame=World.prototype.frame;World.prototype.frame=function(t){activeWorld=this;return oldFrame.call(this,t);};
const mobile=process.env.WTS_DESKTOP!=='1';if(!mobile){window.navigator.maxTouchPoints=0;window.navigator.userAgent='Desktop fixture';window.matchMedia=q=>({matches:false,addEventListener(){}});rotate('landscape-primary',1280,720);}

const before=new Map(mem),source=await import('../src/mars-mola16-mission-v144.mjs'),surface=await import('../src/surface-world-mobile-controls-v149.mjs'),initializer=await import('../src/new-astra-mission-v151.mjs');
let failure=process.env.WTS_NATIVE==='1'?'native':'fetch',imports=[],probes=[],pendingInitializer=false;
globalThis.__surfaceProbe=async(u,{signal}={})=>{probes.push(u);if(failure==='fetch'&&u.includes('new-astra-mission'))return{ok:false,status:503};if(failure==='delay'&&u.includes('new-astra-mission')){pendingInitializer=true;await new Promise((resolve,reject)=>{signal.addEventListener('abort',()=>reject(Error('controlled rotation canceled initializer preflight')),{once:true});});}return{ok:true,status:200,headers:{get:()=> 'text/javascript'},arrayBuffer:async()=>new ArrayBuffer(0)};};
globalThis.__surfaceImport=async u=>{imports.push(u);if(u.includes('new-astra-mission')){if(failure==='native')throw TypeError('controlled native initializer failure');return initializer;}return u.includes('surface-world')?surface:source;};


failure='none';await import(isolatedStartupMenu());
globalThis.location={origin:'https://fixture.invalid'};
const messages=[]; const exit=$('exit-link'); const activate=()=>exit.fire('click',{preventDefault(){this.defaultPrevented=true}});
window.parent={postMessage:(...args)=>messages.push(args)};
click('quit');assert.equal(screen(),'exit');assert.equal(activate().defaultPrevented,true);assert.equal(messages.length,1);assert.equal(exit.textContent,'Open Gaming Console');
// Actual fallback link must allow deliberate second navigation without duplicate post.
assert(!activate().defaultPrevented);assert.equal(messages.length,1);
click('exit-back');assert.equal(screen(),'menu');
click('new-ground');if(mobile)rotate('landscape-primary',Number(process.env.WTS_TOUCH_WIDTH)||844,390);
await wait(()=>ready()&&!$('world-hud').hidden||!$('world-error').hidden||$('world-host').dataset.sourceModels==='failed');
assert(ready(),'actual source ready');frame(1000);
const ground=activeWorld.m;assert.equal(ground.vehicleControl.owner,'astra-walk');
click('pause');assert.equal(screen(),'pause-menu');
let saved=saveTo(2);assert.deepEqual(saved.astraGroundChapter,ground.astraGroundChapter);const savedBytes=new Map(mem);
click('pause-quit');assert.equal(screen(),'exit');click('exit-back');assert.equal(screen(),'pause-menu');
click('pause-quit');assert.equal(screen(),'exit');
const result=activate();assert.equal(result.defaultPrevented,true,'pause quit must prevent library navigation even after embedded fallback');
assert.equal(screen(),'menu','pause quit must return to menu');assert.deepEqual(mem,savedBytes);assert.equal(messages.length,1);
assert.equal(exit.getAttribute('target'),null,'stale new-tab target removed');
click('continue-latest');await wait(()=>ready()&&!$('world-hud').hidden);frame(1100);
assert.equal(activeWorld.m.vehicleControl.owner,'astra-walk');assert.deepEqual(activeWorld.m.astraGroundChapter,saved.astraGroundChapter);
click('pause');click('pause-quit');assert.equal(activate().defaultPrevented,true);assert.equal(screen(),'menu');
assert.deepEqual(mem,savedBytes);
click('quit');assert.equal(exit.textContent,'Return to Gaming Console');assert.equal(activate().defaultPrevented,true);assert.equal(messages.length,2);click('exit-back');
window.parent=window;
click('quit');assert.equal(exit.textContent,'Return to Gaming Console');assert(!activate().defaultPrevented,'direct standalone library navigation remains normal');assert.equal(exit.getAttribute('target'),null);assert.equal(messages.length,2);
click('exit-back');assert.equal(screen(),'menu');assert.deepEqual(mem,savedBytes);

// Loaded slot 1 is the original previously saved Surveyor manual-space mission.
click('saved');assert.equal(screen(),'slots');root.querySelector('[aria-label="Load slot 1"]').fire('click');
await wait(()=>ready()&&!$('world-hud').hidden);frame(1200);
const surveyor=activeWorld.m;assert(surveyor.manualSpace.version===1);assert.deepEqual(surveyor.manualSpace.positionM,original.manualSpace.positionM);
click('pause');assert.equal(screen(),'pause-menu');click('pause-quit');click('exit-back');click('resume');
await wait(()=>ready()&&!$('world-hud').hidden);frame(1300);assert.deepEqual(activeWorld.m.manualSpace.positionM,original.manualSpace.positionM);
click('pause');click('pause-quit');assert.equal(activate().defaultPrevented,true);assert.equal(screen(),'menu');assert.deepEqual(mem,savedBytes);
// New orbital crew->explicit pilot activation, pause/stay/resume, save and cold reload.
click('new');await wait(()=>ready()&&!$('world-hud').hidden);frame(1400);
const orbital=activeWorld.m;assert.equal(orbital.vehicleControl.owner,'astra-walk');
document.fire('keydown',{code:'KeyE',repeat:false});document.fire('keyup',{code:'KeyE',repeat:false});
assert.equal(orbital.vehicleControl.owner,'astra-pilot');
const pose=structuredClone(orbital.astraFlight.positionM);click('pause');click('pause-quit');click('exit-back');click('resume');
await wait(()=>ready()&&!$('world-hud').hidden);frame(1500);assert.equal(activeWorld.m.vehicleControl.owner,'astra-pilot');assert.deepEqual(activeWorld.m.astraFlight.positionM,pose);
click('pause');const orbitalSaved=saveTo(3);assert.deepEqual(orbitalSaved.astraFlight.positionM,pose);
const allSaved=new Map(mem);for(const [key,value] of savedBytes)assert.equal(mem.get(key),value);
click('pause-quit');assert.equal(activate().defaultPrevented,true);assert.equal(screen(),'menu');click('saved');root.querySelector('[aria-label="Load slot 3"]').fire('click');
await wait(()=>ready()&&!$('world-hud').hidden);frame(1600);assert.deepEqual(activeWorld.m.astraFlight.positionM,pose);
assert.equal(activeWorld.m.vehicleControl.owner,'astra-walk','cold orbital saved slot must not assume pilot ownership');
click('pause');click('pause-quit');assert.equal(activate().defaultPrevented,true);assert.equal(screen(),'menu');assert.deepEqual(mem,allSaved);
console.log('PASS embedded/direct quit, ground save/continue, Surveyor saved pause/resume, orbital crew/pilot pause/resume and cold save/load, no unrequested writes');process.exit(0);

