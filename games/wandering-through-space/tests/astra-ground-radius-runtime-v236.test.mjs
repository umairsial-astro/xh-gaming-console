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

failure='none';await import(isolatedStartupMenu());holdTextures=true;click('new-ground');if(mobile)rotate('landscape-primary',844,390);
await wait(()=>screen()==='crash'&&$('world-host').dataset.sourceModels==='loading'&&waiting.length>0);
assert($('world-hud').hidden);holdTextures=false;await Promise.all(waiting.splice(0).map(cb=>cb()));
await wait(()=>ready()&&!$('world-hud').hidden||!$('world-error').hidden||$('world-host').dataset.sourceModels==='failed');
if(!ready())throw Error('actual startup failed '+$('world-host').dataset.sourceModelError+' '+$('world-error-title').textContent);
let t=1000;frame(t);
const w=activeWorld,m=w.m,q=m.astraGroundChapter,rec=w._astraGround,notices=[],nativeNotice=w.onNotice;w.onNotice=x=>{notices.push(x);return nativeNotice.call(w,x);};
assert.equal(m.startMode,'astra-ground-inspection');assert.equal(m.vehicleControl.owner,'astra-walk');assert(q);assert.equal(q.mode,'landed');assert.equal(q.liftM,0);assert.equal(q.pads,1);assert(rec.field.measuredSourceValidated);assert(rec.root.children[0].material.map.image.width>10);assert(w._carrierView.deck.userData.astra.loaded.has('control'));assert(actualTextureSources.some(x=>x.includes('ortho.webp')));
console.log('SOURCE ready',rec.field.sourceLabel, rec.park,rec.root.children[0].material.map.image.width, m.vehicleControl.owner);
const key=(code,down)=>document.fire(down?'keydown':'keyup',{code,repeat:false});
key('KeyE',true);key('KeyE',false);assert.equal(m.vehicleControl.owner,'astra-pilot');
assert.equal($('crash').dataset.groundInspection,'pilot');assert(!$('flight-telemetry').hidden);assert(!$('world-map').hidden);assert.equal($('radar-caption').textContent,'GALE MAP');assert.equal($('coordinates').textContent,'X +0.00 m · Z +0.00 m · HDG +0.0°');assert.equal($('flight-alt').textContent,'0.00 m');assert.equal($('flight-mode').textContent,'LANDED · PADS 100%');assert(/Q\/F strafe/.test($('world-controls').textContent));assert.equal($('mobile-view-control').parentElement.id,mobile?'mobile-command-rail':'flight-telemetry');

// Source-native camera fit: the large Gale HUD covers the .185 MAIN title
// at 1363x936. Verify on the actual mounted original display plane, not a
// surrogate rectangle, and preserve the pilot eye, camera target and mission.
const {selectAstraDisplay}=await import('../src/astra-display-inspect-v155.mjs');
await wait(()=>w._astraPilotVisual?.groups.find(g=>g.id==='control')?.o.getObjectByName('Bridge live MAIN'));
const controls=w._astraPilotVisual.groups.find(g=>g.id==='control').o;
const initialSize=[window.innerWidth,window.innerHeight];
if(!mobile)rotate('landscape-primary',1363,936);
w.stage.resize();w.cameraFrame(t,{});const beforeFit=JSON.stringify(q),beforeOwner=JSON.stringify(m.vehicleControl);
const bounds=(mesh,cam)=>{mesh.updateWorldMatrix(true,false);cam.updateMatrixWorld(true);const points=mesh.geometry.attributes.position,out=[];for(let i=0;i<points.count;i++){const v=new T.Vector3().fromBufferAttribute(points,i).applyMatrix4(mesh.matrixWorld).project(cam);out.push([(v.x+1)*w.stage.width/2,(1-v.y)*w.stage.height/2]);}return [Math.min(...out.map(x=>x[0])),Math.min(...out.map(x=>x[1])),Math.max(...out.map(x=>x[0])),Math.max(...out.map(x=>x[1]))];};
for(const id of ['MAIN','DOCK','CREW']){
 assert(selectAstraDisplay(w,id));const cam=w.camera,mesh=controls.getObjectByName('Bridge live '+id);assert(mesh);
 const original=cam.clone(),centre=mesh.getWorldPosition(new T.Vector3()),height=mesh.geometry.parameters.height*.001;
 original.fov=Math.max(9.5,Math.min(23,2*Math.atan(height/(2*cam.position.distanceTo(centre)*.50))*180/Math.PI));original.updateProjectionMatrix();
 const a=bounds(mesh,original),b=bounds(mesh,cam),vw=w.stage.width,vh=w.stage.height;
 const side=Math.min(mobile?200:280,vw*(mobile?.31:.33))+(mobile?22:36);
 assert(b[0]>=side-1&&b[2]<=vw-side+1,'display remains outside reserved HUD side regions '+id+' '+b);
 if(mobile)assert(b[3]<=vh-132+1,'display remains above bottom command area '+id+' '+b);
 else if(id==='MAIN')assert(a[0]<side,'reproduced old title-side overlap '+a);
 assert(b[3]-b[1]>=100,'source display retains usable height '+id+' '+b);
 assert(cam.position.distanceTo(original.position)<1e-9);assert(cam.quaternion.angleTo(original.quaternion)<1e-7);assert(cam.fov>=original.fov-1e-8);
 assert.equal(JSON.stringify(q),beforeFit);assert.equal(JSON.stringify(m.vehicleControl),beforeOwner);
 console.log('ground native source display bounds',id,vw,vh,'old',a.map(x=>x.toFixed(1)),'new',b.map(x=>x.toFixed(1)),'fov',cam.fov);
}
assert(selectAstraDisplay(w,''));assert.equal(w.camera.fov,74);if(!mobile){rotate('landscape-primary',...initialSize);w.stage.resize();w.cameraFrame(t,{});}

// Actual source-native landed inspection picker. The original flight state
// and ground park remain unchanged; all five camera positions are distinct.
const picker=$('gale-hull-angle'),{galeOrbitClearanceM:clearance}=await import('../src/astra-gale-safe-orbit-v231.mjs');
assert(picker.hidden&&picker.disabled);assert.equal(w.settings.camera,'first-person');
const parked=()=>{const z=structuredClone(m);delete z.astraFlight.cameraYaw;delete z.astraFlight.cameraElevation;return z;};
const parkedBefore=parked(),cameraBefore=[m.astraFlight.cameraYaw,m.astraFlight.cameraElevation];
key('KeyX',true);key('KeyX',false);assert.equal(w.settings.camera,'third-person');assert(!picker.hidden&&!picker.disabled);
assert.equal(picker.parentElement.id,mobile?'mobile-command-actions':'flight-telemetry');
const positions=[];
for(const id of ['forward-quarter','aft-quarter','port','starboard','overhead']){
 picker.value=id;picker.fire('change');assert.equal(picker.value,id);assert.equal(surface.galeHullAngle(w),id);
 assert(clearance(w.camera,rec,q)>=1.5);assert.deepEqual(parked(),parkedBefore);
 const here=w.camera.position.clone();assert(positions.every(p=>p.distanceTo(here)>.005));positions.push(here);
}
assert.deepEqual(picker.children.map(o=>o.value),['','forward-quarter','aft-quarter','port','starboard','overhead']);
const last=m.astraFlight.cameraYaw;picker.value='underside';picker.fire('change');assert.equal(m.astraFlight.cameraYaw,last);assert.equal(picker.value,'overhead');
w.look(20,0);assert.equal(picker.value,'');assert.deepEqual(parked(),parkedBefore);
key('KeyX',true);key('KeyX',false);assert(picker.hidden&&picker.disabled);
const angle=m.astraFlight.cameraYaw;picker.value='port';picker.fire('change');assert.equal(m.astraFlight.cameraYaw,angle);assert(picker.hidden&&picker.disabled);
// Restore the original angle for all prior warning/raster assertions.
[m.astraFlight.cameraYaw,m.astraFlight.cameraElevation]=cameraBefore;w.cameraFrame(t,{});w.updateHUD();
console.log('five actual native landed hull cameras, free drag, original mission/owner unchanged');

// Real optional menu→ground pilot scene. Seed only this isolated fixture's
// modeled local clock, not user settings/slots. Compare original source
// materials and same-camera native normal/emergency/recovered frames.
const {gameAtmosphereWarning}=await import('../src/astra-game-warning-v157.mjs');
const {astraLightingState,LIGHT_ART}=await import('../src/astra-station-lighting-v225.mjs');
const {SOLAR_DAY_SECONDS}=await import('../src/planet-solar-time-v147.mjs');
const {SoftwareRaster:NightRaster}=await import('../src/software-raster-source-occlusion-v149.mjs');
const {renderMarsSkyPixels}=await import('../src/mars-sky-raster-v135.mjs');
const oldClock=m.elapsedSimulationSeconds,oldEnergy=m.astraFlight.energyPercent,oldYaw=m.astraFlight.cameraYaw,oldElevation=m.astraFlight.cameraElevation,groundBefore=JSON.stringify(q);
assert.equal(gameAtmosphereWarning(m),null);assert.equal(astraLightingState(m).mode,'normal');assert(m.astraFlight.atmosphereWarning);
m.elapsedSimulationSeconds=(22-10.5)*SOLAR_DAY_SECONDS.mars/24;w.cameraFrame(t,{});w.updateHUD();assert.equal(rec.presentation.clock.day,0);assert.equal(astraLightingState(m).mode,'normal');
const drawNight=(cam=w.camera)=>{const W=560,H=360,scene=w.activeScene();cam.updateProjectionMatrix();scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);const a=renderMarsSkyPixels(cam,scene.userData.sky,W,H),r=new NightRaster();r.draw(scene,cam,{data:a,width:W,height:H},W,H);return {a,depth:r.buffer.depth.slice(),camera:cam.matrixWorld.elements.slice(),projection:cam.projectionMatrix.elements.slice()};};
// Preserve bit-exact comparison without Node's enormous failed typed-array diff.
const exactArray=(a,b,label)=>{assert.equal(a.length,b.length,label+' length');let n=0,first=[];for(let i=0;i<a.length;i++)if(!Object.is(a[i],b[i])){n++;if(first.length<8)first.push([i,a[i],b[i]]);}assert.equal(n,0,label+' exact mismatch count '+n+' first '+JSON.stringify(first));};
const changed=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n;};
const controlSection=w._carrierView.deck.userData.astra.loaded.get('control'),ice=controlSection.children.find(o=>o.material?.name==='Ice').material;assert.equal(ice.emissive.getHex(),0xffecd0);
let annunciator;controlSection.traverse(o=>{if(o.isMesh&&o.material?.name==='seat_Translucent_Plastic_004'&&o.material.userData?.astraMaterial==='seat_Translucent_Plastic_004')annunciator=o.material;});assert(annunciator);const trimNormal=[annunciator.color.toArray(),annunciator.emissive.toArray(),annunciator.emissiveIntensity];
const checkNight=(label,cam=w.camera)=>{const normal=drawNight(cam);m.astraFlight.energyPercent=0;w.cameraFrame(t,{});assert.equal(astraLightingState(m).mode,'emergency');assert.equal(ice.emissive.getHex(),0xff221a);assert.equal(annunciator.emissive.getHex(),0xff221a);assert.equal(annunciator.emissiveIntensity,1.1*astraLightingState(m).pulse);const emergency=drawNight(cam);m.astraFlight.energyPercent=oldEnergy;w.cameraFrame(t,{});assert.equal(astraLightingState(m).mode,'normal');assert.equal(ice.emissive.getHex(),0xffecd0);assert.deepEqual([annunciator.color.toArray(),annunciator.emissive.toArray(),annunciator.emissiveIntensity],trimNormal);const recovered=drawNight(cam);assert.deepEqual(normal.camera,emergency.camera,label+' same-time camera');assert.deepEqual(normal.camera,recovered.camera,label+' recovered camera');assert.deepEqual(normal.projection,recovered.projection,label+' fixed projection');exactArray(normal.a,recovered.a,label+' normal/recovered RGBA');exactArray(normal.depth,emergency.depth,label+' normal/emergency depth');exactArray(normal.depth,recovered.depth,label+' normal/recovered depth');const n=changed(normal.a,emergency.a);console.log('actual native night warning RGB',label,n);return n;};
// Both the default lower gaze and actual original overhead source-light view
// remain independently readable. Use normal look controls, never alter camera.
const defaultPitch=m.astraFlight.lookPitch,lookPitchTo=p=>{w.look(0,(p-m.astraFlight.lookPitch)/(.003*(w.settings.sensitivity||1)*(w.settings.invertY?-1:1)));w.cameraFrame(t,{});};
assert(checkNight('pilot bridge default source trim')>25);
const nightClock=m.elapsedSimulationSeconds;m.astraFlight.energyPercent=0;
const pulseValues=[];for(const tick of [0,21]){m.elapsedSimulationSeconds=nightClock+tick;w.cameraFrame(t,{});const s=astraLightingState(m);assert.equal(annunciator.emissive.getHex(),s.color);assert.equal(annunciator.emissiveIntensity,1.1*s.pulse);pulseValues.push(annunciator.emissiveIntensity);}assert.notEqual(pulseValues[0],pulseValues[1],'native trim follows actual warning pulse');m.astraFlight.energyPercent=oldEnergy;m.elapsedSimulationSeconds=nightClock;w.cameraFrame(t,{});assert.deepEqual([annunciator.color.toArray(),annunciator.emissive.toArray(),annunciator.emissiveIntensity],trimNormal);
lookPitchTo(0);assert(Math.abs(m.astraFlight.lookPitch)<1e-12);assert(checkNight('pilot bridge overhead source practical')>25);lookPitchTo(defaultPitch);assert(Math.abs(m.astraFlight.lookPitch-defaultPitch)<1e-12);
key('KeyX',true);key('KeyX',false);assert.equal(w.settings.camera,'third-person');w.cameraFrame(t,{});const shell=w._astraPilotVisual.root.getObjectByName(LIGHT_ART),steady=shell.children.map(o=>o.material.color.getHex());assert(shell);
const sens=w.settings.sensitivity||1;
let exteriorChanges=0;for(const yaw of [0,Math.PI/2,-Math.PI/2]){const delta=Math.atan2(Math.sin(yaw-m.astraFlight.cameraYaw),Math.cos(yaw-m.astraFlight.cameraYaw));w.look(-delta/(.003*sens),0);w.cameraFrame(t,{});exteriorChanges+=checkNight('source exterior '+yaw);assert.deepEqual(shell.children.map(o=>o.material.color.getHex()),steady);}
assert(exteriorChanges>0);
// Same actual source-ready exterior scene, separate read-only close optical
// inspection camera; not a claim that the ordinary orbit can get this close.
const inspection=new T.PerspectiveCamera(45,560/360,.00005,100);
for(const [label,p,look] of [['garage',[-.030,.0025,.025],[-.030,.0016,.0115]],['forward',[.024,.0015,0],[.016,.0015,0]]]){inspection.position.set(...p);inspection.lookAt(...look);assert(checkNight(label+' optical source close',inspection)>100);assert.deepEqual(shell.children.map(o=>o.material.color.getHex()),steady);}
assert(!rec.visualShadow?.mesh.visible);assert.equal(JSON.stringify(q),groundBefore);assert.deepEqual(mem,before);
click('world-map');assert.match($('map-title').textContent,/Gale night/);click('map-close');assert.equal(JSON.stringify(q),groundBefore);
key('KeyX',true);key('KeyX',false);assert.equal(w.settings.camera,'first-person');
m.astraFlight.cameraYaw=oldYaw;m.astraFlight.cameraElevation=oldElevation;m.elapsedSimulationSeconds=oldClock;w.cameraFrame(t,{});w.updateHUD();assert.equal(rec.presentation.clock.day,1);assert.equal(astraLightingState(m).mode,'normal');

function ticks(seconds){for(let i=0;i<Math.round(seconds*10);i++){t+=100;frame(t);}}
const hold=(code,seconds)=>{key(code,true);ticks(seconds);key(code,false);};
hold('Space',1);assert.deepEqual(q.offsetXZ,[0,0]);
hold('KeyW',3);assert(q.liftM>10);assert.equal(q.pads,0);assert.equal(q.mode,'lifted');assert.equal(gameAtmosphereWarning(m),null);assert.equal(astraLightingState(m).mode,'normal');
console.log('LIFT',q.liftM,q.pads,q.offsetXZ);
assert.equal($('flight-alt').textContent,q.liftM.toFixed(2)+' m');assert.equal($('flight-speed').textContent,'4.00 m/s');assert.equal($('flight-mode').textContent,'PAD ALIGNED · PADS 0%');assert.match($('interaction-text').textContent,/Hold S/);assert(!$('flight-telemetry').hidden);

hold('Space',.1);assert(q.offsetXZ[0]>0&&q.offsetXZ[0]<1);assert.equal($('coordinates').textContent,'X +'+q.offsetXZ[0].toFixed(2)+' m · Z +0.00 m · HDG +0.0°');assert.match($('interaction-text').textContent,/Align to marked pad/);assert(!$('world-interact').disabled);assert.equal($('flight-speed').textContent,'6.00 m/s');
// Native input changes the actual game heading with a bounded onset;
 // an ordinary idle tick then continues easing before the map cancels tail.
const initialHeading=q.heading,initialOffset=q.offsetXZ.slice();hold('KeyA',.1);
assert(q.heading>initialHeading&&q.heading-initialHeading<.7*.1);
assert(w._astraGroundTurn.rate<0&&w._astraGroundTurn.rate>-1);
const releasedHeading=q.heading;ticks(.1);assert(q.heading>releasedHeading);assert(Math.abs(w._astraGroundTurn.rate)<.15);
assert.deepEqual(q.offsetXZ,initialOffset);assert(q.heading>0&&q.heading<.18);assert.match($('coordinates').textContent,new RegExp('HDG \\+'+(q.heading*180/Math.PI).toFixed(1).replace('.','\\.')+'°'));
const beforeMap=structuredClone(q);click('world-map');assert.equal(w.overlay,'map');assert.match($('map-title').textContent,/Gale daylight/);assert.equal(document.querySelector('[data-map-scope="local"]').textContent,'Gale terrain');ticks(.2);assert.deepEqual(q,beforeMap);assert.equal(w._astraGroundTurn,null);click('map-close');assert.equal(w.overlay,null);
hold('KeyS',2);assert.equal(q.liftM,10);assert(q.offsetXZ[0]>0);
key('KeyE',true);key('KeyE',false);assert.equal(q.aligning,true);assert($('world-interact').disabled);assert.match($('interaction-text').textContent,/Aligning/);ticks(2);assert.deepEqual(q.offsetXZ,[0,0]);assert.equal(q.aligning,false);
key('KeyX',true);key('KeyX',false);for(let i=0;i<100&&w.settings.camera!=='third-person';i++){await new Promise(r=>setTimeout(r,10));key('KeyX',true);key('KeyX',false);}
assert.equal(w.settings.camera,'third-person');ticks(.2);assert.equal($('crash').dataset.groundInspection,'pilot');assert(!$('flight-telemetry').hidden);assert.match(notices.at(-1),/measured Gale local inspection/);assert(!/Deep-space/.test(notices.at(-1)));assert.equal(rec.root.parent,w.activeScene());const art=w._astraPilotVisual.root.getObjectByName('Astra source-fit retracting landing visual');assert(art);assert.equal(art.visible,false);assert(picker.hidden&&picker.disabled);const airborneAngle=m.astraFlight.cameraYaw;picker.value='port';picker.fire('change');assert.equal(m.astraFlight.cameraYaw,airborneAngle);console.log('X exterior',w.activeScene().children.map(o=>o.name));
const {SoftwareRaster}=await import('../src/software-raster-source-occlusion-v149.mjs');const {writeFileSync}=await import('node:fs');const raster=new SoftwareRaster();
const draw=label=>{const width=480,height=330,data=new Uint8ClampedArray(width*height*4);w.activeScene().updateMatrixWorld(true);w.camera.updateMatrixWorld(true);const stats=raster.draw(w.activeScene(),w.camera,{data,width,height},width,height);assert(stats.triangles>0||stats.drawn>0||data.some(v=>v>30));if(process.env.WTS_GROUND_PREVIEW==='1'){const rgb=Buffer.alloc(width*height*3);for(let i=0;i<width*height;i++)rgb.set(data.subarray(4*i,4*i+3),3*i);writeFileSync(new URL('../'+label+'.ppm',import.meta.url),Buffer.concat([Buffer.from('P6\n'+width+' '+height+'\n255\n'),rgb]));}console.log('actual native raster',label,stats);return data;};const airborne=draw('lifted');
// Native runtime accepted manual controls, not a seeded displacement.
const start=performance.now();const direct=(input,n)=>{for(let i=0;i<n;i++)w.stepSimulation(input,1/60);w.cameraFrame(t+=16.7);w.updateHUD();};
direct({jump:true},2500);assert(q.offsetXZ[0]>249.8&&q.offsetXZ[0]<=250);assert.equal(q.pads,0);assert.equal(m.vehicleControl.owner,'astra-pilot');
direct({forward:-1},180);assert.equal(q.liftM,10);assert.match($('objective-distance').textContent,/250 m radius/);assert.match($('objective-distance').textContent,/Pad behind 180°/);assert.match($('interaction-text').textContent,/Pad behind 180°/);
const {galeOrbitClearanceM}=await import('../src/astra-gale-safe-orbit-v231.mjs');assert(galeOrbitClearanceM(w.camera,rec,q)>=1.5);
// The fixed-step fixture accelerates many simulated seconds into a few
// wall-clock milliseconds. Advance only the bounded presentation refresh
// gate before comparing the current actual measured context shadow.
const {updateAstraGaleVisualShadow}=await import('../src/astra-gale-shadow-v273.mjs');
const v=rec.presentation;assert(updateAstraGaleVisualShadow(rec,w._astraPilotVisual.root,{originM:[rec.park.x+q.offsetXZ[0],rec.park.y+q.liftM,rec.park.z+q.offsetXZ[1]],scale:.001,sun:v.clock.direction,day:v.clock.day,dust:v.weather.dust||0,pads:q.pads,ramp:q.ramp||0,now:(rec.visualShadow?.last||0)+201}));assert(rec.visualShadow.bounds[0]>rec.field.localBounds.max.x&&rec.visualShadow.mesh.visible);
const far=draw('far-250m');assert.notDeepEqual(far,airborne);rec.visualShadow.mesh.visible=false;const farNoShadow=draw('far-250m-no-shadow');rec.visualShadow.mesh.visible=true;assert.notDeepEqual(far,farNoShadow);const pauseFar=structuredClone(q);click('world-map');assert.match($('map-subtitle').textContent,/250 M FLIGHT RADIUS/);ticks(.5);assert.deepEqual(q,pauseFar);click('map-close');
direct({right:1},269);direct({jump:true},2499);direct({right:-1},269);assert(Math.hypot(...q.offsetXZ)<1);assert(Math.abs(q.heading)<.18);w.use();assert(q.aligning);direct({},180);assert.deepEqual(q.offsetXZ,[0,0]);assert.equal(q.heading,0);assert.equal(q.liftM,10);console.log('ACTUAL expanded 250m return controls, pause and frame ms',performance.now()-start);
const beforeView=structuredClone(q);click('mobile-view-control');assert.equal(w.settings.camera,'first-person');assert.deepEqual(q,beforeView);click('mobile-view-control');assert.equal(w.settings.camera,'third-person');assert.deepEqual(q,beforeView);
hold('KeyS',4);assert.equal(q.liftM,0);assert.equal(q.mode,'landed');assert.equal(q.pads,1);assert.equal(art.visible,true);assert(!picker.hidden&&!picker.disabled);assert(rec.visualShadow?.mesh.visible&&rec.visualShadow.source===w._astraPilotVisual.root);const landed=draw('landed');assert.notDeepEqual(landed,airborne);
key('KeyE',true);key('KeyE',false);assert.equal(m.vehicleControl.owner,'astra-walk');assert.equal($('crash').dataset.groundInspection,'walk');assert($('flight-telemetry').hidden);assert(picker.hidden&&picker.disabled);assert.equal($('mobile-view-control').parentElement,mobile?$('mobile-command-rail'):$('world-map').parentElement);
// Ordinary held source walk input after leaving the pilot seat.
const walkBefore=[m.carrierVisit.x,m.carrierVisit.z];hold('KeyS',.5);assert(Math.hypot(m.carrierVisit.x-walkBefore[0],m.carrierVisit.z-walkBefore[1])>.01);assert.equal(m.vehicleControl.owner,'astra-walk');
// Separately seed the exact verified source rear port aisle (not a claimed
// bridge-to-aft journey); all traversal from this point is ordinary held input.
const {canWalkCarrier}=await import('../src/carrier-state-v124-dock.mjs');
const {groundPortalAt,groundHatchReady,groundCrewSurface}=await import('../src/astra-ground-crew-v226.mjs');
Object.assign(m.carrierVisit,{x:-34.70,z:-4.5,yaw:Math.PI/2,pitch:0});
assert(canWalkCarrier(m.carrierVisit,-34.70,-4.5),'seed real source legal rear port aisle');assert(groundPortalAt(m));
w.cameraFrame(t);w.updateHUD();
key('KeyE',true);key('KeyE',false);assert(q.hatchOpen);
const tickNative=(seconds)=>{for(let i=0;i<Math.round(seconds*60);i++)w.stepSimulation(w.input(),1/60);w.cameraFrame(t+=16.7);w.updateHUD();};
tickNative(3);assert(groundHatchReady(m));assert.equal(q.ramp,1);
const rampArt=w._carrierView.deck.getObjectByName('Astra native rear-port access ramp');assert(rampArt?.visible);assert(rec.visualShadow?.mesh.visible&&rec.visualShadow.source===w._carrierView.deck);
// Second isolated modeled night clock checkpoint, then ordinary held ramp
// traversal and return; no geometry, source lighting or save changes.
m.elapsedSimulationSeconds=(22-10.5)*SOLAR_DAY_SECONDS.mars/24;w.cameraFrame(t,{});w.updateHUD();assert.equal(rec.presentation.clock.day,0);assert(!rec.visualShadow?.mesh.visible);assert.equal(astraLightingState(m).mode,'normal');assert(rampArt.visible);
key('KeyW',true);tickNative(15);key('KeyW',false);
assert(q.outside&&q.crewXZ);assert(!w._carrierView.interiorAmbient.visible);assert.equal(w._carrierView.interiorAmbient.intensity,.68);assert.equal($('crash').dataset.groundInspection,'outside');assert.match($('coordinates').textContent,/X −/);assert.equal($('radar-caption').textContent,'GALE MAP');assert(!$('world-map').hidden);assert.match($('world-host').getAttribute('aria-label'),/Measured Gale exterior walk/);assert.match($('objective-distance').textContent,/Return aboard via the open rear ramp/);assert(q.crewXZ[0]<-52,JSON.stringify(q.crewXZ));assert.equal(groundCrewSurface(m,rec,w._astraGroundRamp,...q.crewXZ).kind,'terrain');assert.equal(m.vehicleControl.owner,'astra-walk');console.log('ACTUAL seeded rear port→ramp→measured terrain',q.crewXZ,w.groundCrewPose());
const outsideMap=structuredClone(q);assert.equal(rec.presentation.clock.day,0);click('world-map');assert.equal(w.overlay,'map');assert.match($('map-title').textContent,/Gale night/);assert.equal(document.querySelector('[data-map-scope="local"]').textContent,'Gale terrain');assert.match($('map-subtitle').textContent,/±400 M X\/Z/);assert.match($('waypoint-label').textContent,/±400/);click('map-close');assert.deepEqual(q,outsideMap);
key('KeyS',true);tickNative(15);key('KeyS',false);
assert.equal(q.outside,false);assert.equal(q.crewXZ,null);assert(w._carrierView.interiorAmbient.visible);assert.equal(rec.presentation.clock.day,0);assert.equal(astraLightingState(m).mode,'normal');assert(groundPortalAt(m));key('KeyE',true);key('KeyE',false);assert.equal(q.hatchOpen,false);tickNative(3);assert.equal(q.ramp,0);assert.equal(m.carrierVisit.outerDoorProgress.dock,0);console.log('ACTUAL terrain→ramp→native rear port return and seal',m.carrierVisit.x,m.carrierVisit.z);
const snapshot=structuredClone(m.astraGroundChapter);click('world-pause');assert.equal(screen(),'pause-menu');assert.deepEqual(mem,before);click('resume');await wait(()=>ready()&&!$('world-hud').hidden);frame(t+=100);assert.deepEqual(activeWorld.m.astraGroundChapter,snapshot);
assert.deepEqual(mem,before);const saved=saveTo(2);assert.deepEqual(saved.astraGroundChapter,snapshot);for(const [k,v]of before)assert.equal(mem.get(k),v);console.log('PASS actual ground menu, measured source, pilot E, gated lift and local move/alignment, landing and pause/resume, explicit save exact');process.exit(0);
