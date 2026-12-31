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

const m=ensureSurface(makeMission());m.surface.habDeployed=true;assert(enterCabin(m,'hab'));Object.assign(m.surface.interior,{x:-8.7,z:-1.5});assert(canWalk('hab',-8.7,-1.5,.28,doorClearance(m.surface)));m.player.yawRad=0;m.player.bodyYawRad=0;
const cfg={...DEFAULT_SETTINGS,camera:'first-person',quality:'low',sound:false},w=new SurfaceWorld($('crash'),m,cfg,{onPause(){},onNotice(n){console.log("notice",n);}});assert(await w.sourceModelsReady,w.stage.host.dataset.sourceModelError);await wait(()=>w.hab?.userData.asset&&w.player.userData.userRig);w.cameraFrame();w.updateHUD();

const {applyAstronautFPP,releaseAstronautFPP}=await import('../src/astronaut-fpp-v117.mjs');
const jacket=w.player.userData.userRig.parts.find(p=>p.mesh.name==='jacket_astronaut_0'),original=jacket.mesh.geometry.index.array.slice(),others=w.player.userData.userRig.parts.filter(p=>p!==jacket).map(p=>[p.mesh,p.mesh.geometry.index.array.slice()]);
const torso=v=>{if(jacket.rest[v*3+1]<1.32)return false;let q=0;for(let k=0;k<4;k++){const j=jacket.joints[v*4+k];if(j>=17&&j<=22)q+=jacket.weights[v*4+k];}return q>.80;};
const rays=()=>{const ray=new T.Raycaster();let count=0;w.activeScene().updateMatrixWorld(true);w.camera.updateMatrixWorld(true);for(let y=-4;y<=4;y++)for(let x=-6;x<=6;x++){ray.setFromCamera(new T.Vector2(x/10,y/10),w.camera);const first=ray.intersectObject(w.player,true).find(v=>v.distance>.016&&v.distance<.7&&!v.object.material?.transparent);if(first?.object===jacket.mesh)count++;}return count;};
const raw=()=>new Uint8Array(jacket.mesh.geometry.attributes.position.array.buffer.slice(0));
let maxCuts=0,legacyBlocks=0,candidateBlocks=0,frames=0;
function validateFrame(label,expectCut){
 const after=jacket.mesh.geometry.index.array,state=structuredClone(m),pose=raw(),quat=w.player.quaternion.toArray(),eye=w.camera.position.toArray(),gaze=w.camera.quaternion.toArray();let cuts=0;
 for(let i=0;i<after.length;i+=3){if(after[i]!==original[i]||after[i+1]!==original[i+1]||after[i+2]!==original[i+2]){assert(torso(original[i])&&torso(original[i+1])&&torso(original[i+2]),'only weighted source collar/upper torso');assert(after[i]===after[i+1]&&after[i]===after[i+2]);cuts++;}}
 for(const [mesh,ix]of others)assert.deepEqual(mesh.geometry.index.array,ix,'helmet, visor, accessory unchanged');
 assert.equal(!!cuts,expectCut,label);if(expectCut)assert(w.player.userData.astraFPP.bodyAperture);
 const fixed=rays();applyAstronautFPP({root:w.player,camera:w.camera,enabled:true,allowBodyAperture:false});assert.deepEqual(after,original);const legacy=rays();
 applyAstronautFPP({root:w.player,camera:w.camera,enabled:true,allowBodyAperture:true});assert.deepEqual(raw(),pose);assert.deepEqual(w.player.quaternion.toArray(),quat);assert.deepEqual(w.camera.position.toArray(),eye);assert.deepEqual(w.camera.quaternion.toArray(),gaze);assert.deepEqual(m,state);
 if(expectCut){assert(legacy>0,label+' actual near-source occlusion');assert(fixed<=2,label+' corrected jacket rays '+fixed);legacyBlocks+=legacy;candidateBlocks+=fixed;maxCuts=Math.max(maxCuts,cuts);frames++;}
 else assert.deepEqual(after,original);
}
validateFrame('idle',false);
const step=(input,i)=>{const before=[m.surface.interior.x,m.surface.interior.z];w.stepSimulation(input,1/60);const after=[m.surface.interior.x,m.surface.interior.z];w.motionDX=after[0]-before[0];w.motionDZ=after[1]-before[1];w.distanceFrame=Math.hypot(w.motionDX,w.motionDZ);w.travelSpeed=w.distanceFrame*60;w.frameDt=1/60;w.cameraFrame(i*1000/60,input);};
for(let i=0;i<90;i++){step({forward:-1,right:0},i);if([15,30,45,60,89].includes(i))validateFrame('backward '+i,true);}
const backwardPos=[m.surface.interior.x,m.surface.interior.z];assert.notDeepEqual(backwardPos,[-8.7,-1.5]);
for(let i=90;i<150;i++){step({forward:-1,right:.6},i);if([110,130,149].includes(i))validateFrame('diagonal '+i,true);}
const down=-1.0;m.player.pitchRad=down;w.cameraFrame();validateFrame('intentional down view',false);
m.player.pitchRad=0;w.cameraFrame();validateFrame('rear level returns',true);
w.settings={...w.settings,camera:'third-person'};w.cameraFrame();assert.deepEqual(jacket.mesh.geometry.index.array,original);assert(!w.player.userData.astraFPP.active);for(const [mesh,ix]of others)assert.deepEqual(mesh.geometry.index.array,ix);
w.settings={...w.settings,camera:'first-person'};w.cameraFrame();validateFrame('FPP restored',true);
m.player.yawRad=m.player.bodyYawRad;for(let i=0;i<30;i++)w.cameraFrame();validateFrame('aligned forward',false);
assert(maxCuts>0&&maxCuts<original.length/3*.12,'limited collar only');assert.equal(m.surface.interior.kind,'hab');
// Re-enter a reverse-facing FPP view, then load an independent source actor.
// The underlying decoded asset may be cached; geometry/index instances must not be shared.
m.player.yawRad+=Math.PI;w.cameraFrame();assert(w.player.userData.astraFPP.bodyAperture);
const {loadUserAstronaut}=await import('../src/antropik-motion-v113.mjs'),other=await loadUserAstronaut({software:true}),otherJacket=other.userData.userRig.parts.find(p=>p.mesh.name==='jacket_astronaut_0');
assert.notEqual(otherJacket.mesh.geometry.index.array,jacket.mesh.geometry.index.array);assert.deepEqual(otherJacket.mesh.geometry.index.array,original);
releaseAstronautFPP(w.player,null);assert.deepEqual(jacket.mesh.geometry.index.array,original);assert.deepEqual(otherJacket.mesh.geometry.index.array,original);
w.cameraFrame();assert(w.player.userData.astraFPP.bodyAperture);assert.deepEqual(otherJacket.mesh.geometry.index.array,original);
console.log('PASS actual source HAB FPP backward/diagonal, down and view switches', {frames,legacyBlocks,candidateBlocks,maxCuts,sourceTris:original.length/3,backwardPos});
// Additional live-world HUD check against the same underlying reserves.
const cabin=m.surface.interior,res=m.surface.cabins.hab;
Object.assign(cabin,{x:-32.95,z:0});m.player.yawRad=m.player.bodyYawRad=-Math.PI/2;
w.cameraFrame();w.updateHUD();assert.equal($('weather-reading').textContent,'CABIN · life support active');
assert.equal(currentTarget(m),'hab-hatch-1');w.use();
for(let i=0;i<65;i++)w.stepSimulation({},1/60);w.cameraFrame();w.updateHUD();
assert.equal($('weather-reading').textContent,'AIRLOCK OPEN · suit O₂ in use');
let air=res.airSeconds,oxygen=m.player.oxygenPercent;
for(let i=0;i<60;i++)w.stepSimulation({},1/60);w.updateHUD();
assert.equal(res.airSeconds,air);assert(m.player.oxygenPercent<oxygen);
w.use();for(let i=0;i<65;i++)w.stepSimulation({},1/60);w.cameraFrame();w.updateHUD();
assert.equal($('weather-reading').textContent,'CABIN · life support active');
air=res.airSeconds;oxygen=m.player.oxygenPercent;
for(let i=0;i<60;i++)w.stepSimulation({},1/60);w.updateHUD();
assert(res.airSeconds<air);assert.equal(m.player.oxygenPercent,oxygen);
res.airSeconds=0;w.updateHUD();assert.equal($('weather-reading').textContent,'CABIN · suit reserve only');
console.log('PASS actual current mobile HAB airlock HUD and original suit/cabin reserve rates');
w.destroy();assert.deepEqual(jacket.mesh.geometry.index.array,original);assert.deepEqual(otherJacket.mesh.geometry.index.array,original);process.exit(0);
