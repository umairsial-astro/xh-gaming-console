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
let nextRaf=0,rafs=new Map();globalThis.requestAnimationFrame=fn=>{rafs.set(++nextRaf,fn);return nextRaf;};globalThis.cancelAnimationFrame=id=>rafs.delete(id);globalThis.Image=class{};let holdTextures=false,waiting=[];T.TextureLoader.prototype.load=function(url,ok,progress,error){
 const source=/\/assets\/mars-gale-(?:local|context)\/ortho(?:-high)?\.webp$/.test(String(url));
 const t=new T.DataTexture(new Uint8Array([110,115,120,255]),1,1,T.RGBAFormat);
 const fn=()=>{if(!source){ok?.(t);return;}readFile(new URL(url)).then(bytes=>createImageBitmap(new Blob([bytes]))).then(image=>{t.image=image;t.flipY=true;t.needsUpdate=true;ok?.(t);}).catch(error);};
 holdTextures?waiting.push(fn):queueMicrotask(fn);return t;
};
globalThis.fetch=async url=>{const u=new URL(url);if(u.protocol==='blob:'||u.protocol==='data:')return nativeFetch(url);if(process.env.COCKPIT_FAILURE==='1'&&u.pathname.includes('/assets/cockpit/models/'))throw Error('fixture optional GLB unavailable');if(u.protocol!=='file:'||!u.pathname.includes('/assets/'))throw Error('fixture offline network');const data=await readFile(u);return{ok:true,json:async()=>JSON.parse(data),arrayBuffer:async()=>data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)};};
const $=id=>document.getElementById(id),wait=async p=>{for(let i=0;i<2500;i++){if(p())return;await new Promise(r=>setTimeout(r,4));}throw Error('timed out: '+body.dataset.screen+' '+$('world-host').dataset.sourceModels);},screen=()=>body.dataset.screen;const click=id=>{assert($(id),id);$(id).fire('click');};
const rotate=(type,w,h)=>{window.innerWidth=globalThis.innerWidth=w;window.innerHeight=globalThis.innerHeight=h;orientation.type=type;orientation.fire('change');window.fire('orientationchange');window.fire('resize');};const visible=x=>{document.hidden=!x;document.fire('visibilitychange');};const frame=t=>{const a=[...rafs.values()];rafs.clear();for(const fn of a)fn(t);};

rotate('landscape-primary',844,390);root.dataset.mobileLandscape='true';body.dataset.screen='crash';$('crash').hidden=false;


import fs from 'node:fs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {groundPortalAt,groundHatchReady,toggleGroundHatch,groundCrewPose} from '../src/astra-ground-crew-v226.mjs';
import {SurfaceAudio,desiredAudio} from '../src/surface-audio-astra-v159.mjs';
import {SILENT_CONTEXT,canPlay} from '../src/astra-audio-pack-v143.mjs';
import {FOLEY_ASSETS} from '../assets/audio/foley/manifest-v143.mjs';
import {BOUNDARY_WARNING_ASSETS} from '../assets/audio/foley/manifest-boundary-v158.mjs';
const manifest=JSON.parse(fs.readFileSync(new URL('../assets/audio/manifest.json',import.meta.url)));manifest.assets.push(...FOLEY_ASSETS,...BOUNDARY_WARNING_ASSETS,{...BOUNDARY_WARNING_ASSETS[0],id:'game-resource-warning'});
const tick=()=>new Promise(r=>setImmediate(r));
class MockPack{
 constructor(){this.context={...SILENT_CONTEXT};this.voices=new Set();this.calls=[];this.audioContext=null;this.unlocks=0;}
 async unlock(){this.audioContext={state:'running'};this.unlocks++;}async init(){}async load(){}
 setContext(c){this.context={...c};for(const v of [...this.voices])if(!canPlay(v.asset,c))v.stop();}
 getAsset(id){return manifest.assets.find(a=>a.id===id);}setVolume(v){this.volume=v;}
 async play(id,o){const asset=this.getAsset(id),c=o.contactEvent?{...this.context,hullContact:true}:this.context;assert(asset,id);assert(canPlay(asset,c),id);this.calls.push({id,...o});if(o.guard&&!o.guard())return null;let v={asset,stop:()=>this.voices.delete(v),setGain(){}};this.voices.add(v);return v;}
 stopAll(){for(const v of [...this.voices])v.stop();}async dispose(){this.stopAll();this.audioContext=null;this.disposed=true;}
}
const ids=p=>[...p.voices].map(v=>v.asset.id);

const m=ensureSurface(makeMission());m.pendingAstraStart=m.pendingAstraGroundStart=true;initializeAstraStart(m);
const cfg={...DEFAULT_SETTINGS,camera:'third-person',quality:'low',sound:true,masterVolume:65,externalMic:false},notices=[],w=new SurfaceWorld($('crash'),m,cfg,{onPause(){},onNotice:n=>notices.push(n)});
let pack, audio;
try{
 assert(await w.sourceModelsReady,w.stage.host.dataset.sourceModelError);
 await w.prepareInitialScene({heading:{},caption:{},progress:{}});
 assert(w._astraGround&&w._carrierView?.deck&&w.player?.userData?.userRig?.astraMotion);
 assert(w._astraGround.field.measuredSourceValidated);
 w.stage.draw=()=>{};
 // Legal portal restore fixture, then normal game hatch action and actual key motion.
 const s=m.carrierVisit,q=m.astraGroundChapter;s.x=-34.7;s.z=-4.5;s.yaw=Math.PI/2;s.pitch=0;
 assert(groundPortalAt(m));assert(toggleGroundHatch(m));
 w.audio.destroy();pack=new MockPack();audio=w.audio=new SurfaceAudio(cfg,m,{pack});audio.activate();await tick();
 const records=[],update=audio.update.bind(audio);let captured;
 audio.update=(dt,opts={})=>{captured={dt,opts,q:desiredAudio(m,opts,cfg).q,events:audio.events};return update(dt,opts);};
 w.last=1000;let time=1000;
 async function frame(ms=100){
  const before=q.crewXZ??[s.x,s.z],ev=audio.events,phase0=w.player.userData.userRig.gait?.phase,kind0=w.groundCrewPose()?.kind??'interior';
  time+=ms;w.frame(time);await tick();assert(captured);
  const after=q.crewXZ??[s.x,s.z],pose=w.groundCrewPose(),count=audio.events-ev,row={kind:pose?.kind??'interior',distance:Math.hypot(after[0]-before[0],after[1]-before[1]),events:count,ctx:pack.context,asset:audio.stepAsset,step:captured.opts.sourceStepM,loops:ids(pack)};
  const rig=w.player.userData.userRig;row.phaseDelta=Number.isFinite(phase0)&&Number.isFinite(rig.gait?.phase)?(rig.gait.phase-phase0+1)%1:0;row.rigStride=rig.motionDiagnostics?.strideM;row.clip=rig.motionDiagnostics?.clip;row.visible=w.player.visible;row.kind0=kind0;row.audioM=captured.opts.speed*captured.dt;row.breathRate=audio.breathRate;row.breathGain=audio.wanted.get('suit-breath-calm')??0;records.push(row);
  assert.equal(syncVehicleOwner(m).owner,'astra-walk');assert(ids(pack).filter(id=>id==='suit-breath-calm').length<=1);
  assert(!ids(pack).includes('mars-wind')||cfg.externalMic===true);
  if(pose&&captured.opts.paused!==true&&cfg.sound&&cfg.masterVolume>0){assert.equal(pack.context.listener,'suit');assert.equal(pack.context.medium,'atmosphere');assert.equal(pack.context.groundContact,pose.kind==='terrain');assert.equal(pack.context.hullContact,pose.kind==='ramp');assert(!ids(pack).includes('cabin-ventilation'));if(row.distance>.02){assert.equal(row.asset,pose.kind==='ramp'?'metal-deck-contact':'footsteps-fine-regolith');assert(row.step>0);}}
  return row;
 }
 for(let i=0;i<30&&!groundHatchReady(m);i++)await frame();assert(groundHatchReady(m));
 assert(!q.crewXZ);assert.equal(pack.context.medium,'vacuum');
 w.keys.add('KeyW');w.keyboardKeys.add('KeyW');
 for(let i=0;i<240&&(!q.crewXZ||q.crewXZ[0]>-58);i++) await frame();
 assert(q.crewXZ?.[0]<=-58);w.release();await frame();
 assert.equal(w.groundCrewPose().kind,'terrain');assert.equal(audio.stepAsset,null);assert(ids(pack).includes('suit-breath-calm'));assert(!ids(pack).includes('mars-wind'));
 const calm=pack.calls.filter(x=>x.id==='suit-breath-calm')[0];assert(calm.gain>=.17&&calm.gain<=.20);const maxBreathRate=Math.max(...records.map(r=>r.breathRate)),maxBreathGain=Math.max(...records.map(r=>r.breathGain));assert(maxBreathRate>1.20&&maxBreathRate<=1.58);assert(maxBreathGain>=.17&&maxBreathGain<=.20);
 // Explicit microphone only; motionless exterior does not fire a footstep.
 cfg.externalMic=true;const still=audio.events;await frame();assert(ids(pack).includes('mars-wind'));assert.equal(audio.events,still);
 w.overlay='pause';await frame();assert.equal(pack.voices.size,0);assert.equal(audio.events,still);
 w.overlay=null;await frame();assert(ids(pack).includes('mars-wind'));assert(ids(pack).includes('suit-breath-calm'));assert.equal(audio.events,still);
 cfg.masterVolume=0;await frame();assert.equal(pack.voices.size,0);cfg.masterVolume=65;
 // Turn back to source ramp using ordinary backward key; exterior mic stops aboard.
 w.keys.add('KeyS');w.keyboardKeys.add('KeyS');
 for(let i=0;i<240&&q.crewXZ;i++)await frame();assert(!q.crewXZ);w.release();await frame();assert(!ids(pack).includes('mars-wind'));assert.equal(pack.context.medium,'vacuum');
 const by={};for(const r of records){const k=r.kind,b=by[k]??={frames:0,metres:0,events:0,assets:new Set(),steps:new Set()};b.frames++;b.metres+=r.distance;b.events+=r.events;if(r.asset)b.assets.add(r.asset);if(r.step)b.steps.add(r.step.toFixed(6));}
 for(const [k,b]of Object.entries(by)){b.assets=[...b.assets];b.steps=[...b.steps];}
 assert(by.ramp.events>40);assert(by.terrain.events>4);assert.deepEqual(by.ramp.assets,['metal-deck-contact']);assert.deepEqual(by.terrain.assets,['footsteps-fine-regolith']);
 assert(by.ramp.steps.some(s=>Math.abs(+s-.25335)<1e-6));assert(by.terrain.steps.some(s=>+s>.6));
 assert.equal(pack.calls.filter(x=>x.id==='metal-deck-contact'||x.id==='footsteps-fine-regolith').length,audio.events,'one actual source cue for each step event');
 const samples=records.filter(r=>r.distance>.13&&r.kind===r.kind0&&r.kind!=='interior'&&r.visible&&r.rigStride&&['walk','stairs_up','stairs_down'].includes(r.clip));const accepted=samples.reduce((a,r)=>a+r.distance,0),posed=samples.reduce((a,r)=>a+r.phaseDelta*r.rigStride,0),audible=samples.reduce((a,r)=>a+r.audioM,0);assert(samples.length>100);assert(Math.abs(accepted-posed)<1e-6);assert(Math.abs(accepted-audible)<1e-6);console.log('native TPP source gait and audio distance',JSON.stringify({frames:samples.length,accepted,posed,audible}));assert.equal(mem.size,0);console.log('native actual Gale crew route',JSON.stringify({by,total:audio.events,pressure:w._astraGround.presentation.weather.pressurePa,position:[s.x,s.z],owner:m.vehicleControl.owner,breathGain:calm.gain,maxBreathRate,maxBreathGain,settingsWrites:mem.size}));
 // Physically reach the ramp side boundary, keep holding sideways after
 // collision. A level strafe is ordinary walk cadence, blocked steps are zero.
 cfg.externalMic=false;w.keys.add('KeyW');w.keyboardKeys.add('KeyW');
 for(let i=0;i<80&&(!q.crewXZ||q.crewXZ[0]>-40);i++)await frame();assert.equal(w.groundCrewPose().kind,'ramp');w.release();
 w.keys.add('KeyD');w.keyboardKeys.add('KeyD');let sideStep=false;
 for(let i=0;i<20;i++){const row=await frame();if(row.distance>.08){assert(row.step>.60,'lateral level ramp uses walk cadence');sideStep=true;}}
 assert(sideStep);const blockedBefore=audio.events;const blockedPos=q.crewXZ.slice();
 for(let i=0;i<12;i++){const row=await frame();assert.equal(row.distance,0);assert.equal(row.asset,null);}
 assert.deepEqual(q.crewXZ,blockedPos);assert.equal(audio.events,blockedBefore);assert(ids(pack).includes('suit-breath-calm'));assert(!ids(pack).includes('mars-wind'));w.release();
 console.log('actual source ramp side contact and blocked key',JSON.stringify({blockedPos,stepsAfterBlocked:audio.events-blockedBefore,owner:m.vehicleControl.owner}));
 // Effective source FPP must use the same distance and actual ramp/terrain
 // classification at 30/60 FPS and the earlier six-tick render cadence.
 cfg.camera='first-person';w.settings.camera='first-person';
 w.keys.add('KeyW');w.keyboardKeys.add('KeyW');
 const cadence=[];
 for(const hz of [30,60]){const list=[];for(let i=0;i<45;i++)list.push(await frame(1000/hz));const stable=list.filter(r=>r.distance>0&&r.kind===r.kind0&&r.visible&&r.clip?.startsWith('stairs_'));assert(stable.length>20);const accepted=stable.reduce((a,r)=>a+r.distance,0),posed=stable.reduce((a,r)=>a+r.phaseDelta*r.rigStride,0),audible=stable.reduce((a,r)=>a+r.audioM,0);assert(Math.abs(accepted-posed)<1e-6);assert(Math.abs(accepted-audible)<1e-6);cadence.push({hz,frames:stable.length,accepted,posed,audible});}
 for(let i=0;i<180&&w.groundCrewPose().kind!=='terrain';i++)await frame();assert.equal(w.groundCrewPose().kind,'terrain');
 const fppTerrain=[];for(let i=0;i<25;i++)fppTerrain.push(await frame());const level=fppTerrain.filter(r=>r.distance>.13&&r.kind===r.kind0&&r.visible&&r.clip==='walk');assert(level.length>15);const acceptedLevel=level.reduce((a,r)=>a+r.distance,0),posedLevel=level.reduce((a,r)=>a+r.phaseDelta*r.rigStride,0),audibleLevel=level.reduce((a,r)=>a+r.audioM,0);assert(Math.abs(acceptedLevel-posedLevel)<1e-6);assert(Math.abs(acceptedLevel-audibleLevel)<1e-6);w.release();console.log('native FPP source contact/audio accepted distance',JSON.stringify({cadence,terrain:{frames:level.length,accepted:acceptedLevel,posed:posedLevel,audible:audibleLevel}}));
 // An unavailable source route cannot borrow stale internal cabin or wind.
 audio.update(.1,{weather:{pressurePa:0,densityKgM3:0,gustMps:0}});await tick();assert.equal(pack.voices.size,0);assert.equal(audio.stepAsset,null);
 audio.destroy();await tick();assert.equal(pack.voices.size,0);assert(pack.disposed);
}finally{w.destroy();}
