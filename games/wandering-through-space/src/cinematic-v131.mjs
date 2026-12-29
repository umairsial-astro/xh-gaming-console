import * as T from '../vendor/three/three.module.min.js';
import {RenderStage,clearScene} from './render-stage-continuity-v124.mjs';
import {loadJazooneShip} from './jazoone-surveyor-v124.mjs';
import {placeSurveyorLevel,restoreSurveyorFeet} from './ship-placement-v102.mjs';
import {makeCrate,makeBeacon} from './surface-props-v1.mjs';
import {seatGroundItem} from './pickup-transaction-v126.mjs';
import {loadSEV,poseSEV} from './lezalit-rover-v099.mjs';
import {loadUserAstronaut,poseAstraClip} from './antropik-motion-v113.mjs';
import {applyAstronautFPP,releaseAstronautFPP} from './astronaut-fpp-v117.mjs';
import {loadEquipment} from './astra-equipment-material-v117.mjs';
import {gripSourceScanner} from './astronaut-scanner-grip-v119.mjs';
import {buildLandscape} from './surface-art-mars-hysteresis-v150.mjs';
import {initializeEnvironment,updateEnvironment} from './environment-mars-v119.mjs';
import {conditionsAt,applyWeather,makeAtmosphericFlow,updateAtmosphericFlow,disposeAtmosphericFlow} from './weather-art-mars-v135.mjs';
import {terrainHeight,SITES,ensureSurface} from './surface-physics-machinery-mars-v124.mjs';
import {makeFlightEffects,updateFlightEffects,disposeFlightEffects} from './ship-flight-effects-v124.mjs';
import {makeInterior} from './interior-art-v124.mjs';
import {loadAstraCockpit,installCockpitAsset,refreshAstraDisplays} from './astra-cockpit-art-v127.mjs';
import {poseNativePilot} from './astra-cockpit-pilot-v127.mjs';
import {makeMission} from './state-mars-v119.mjs';
import {planetResource,decodeHeightPNG,makePlanetGlobe} from './astra-planets-v104.mjs';
import {SHOTS,cinematicPlan,cinemaTick} from './cinematic-plan-v131.mjs';
import {CinematicSound} from './cinematic-audio-v131.mjs';
export {SHOTS,cinematicPlan,cinemaTick};
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const asset=(s)=>new URL(s,import.meta.url).href;
const texture=(url)=>new Promise((ok,fail)=>new T.TextureLoader().load(url,t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;ok(t)},undefined,fail));
function spaceScene(name,source){
 const s=new T.Scene();s.name=name;s.userData.sunDirection=new T.Vector3(-.48,.65,.55).normalize();s.userData.cinematicSource=source;
 const ambient=new T.HemisphereLight(0xe6e9f0,0x191616,.52),sun=new T.DirectionalLight(0xfff1dc,3.2);sun.position.copy(s.userData.sunDirection.clone().multiplyScalar(50));s.add(ambient,sun);
 const reflected=new T.DirectionalLight(0x9eb7d7,.40);reflected.position.set(30,-4,-45);s.add(reflected);return s;
}
function put(scene,o,x,z){o.position.set(x,terrainHeight(x,z),z);scene.add(o);return o;}
async function prepareCockpit(rec,software,quality,fetchImpl){
 const scene=makeInterior('ship',software);scene.userData.interiorActive=true;scene.userData.sunDirection=new T.Vector3(-.3,.8,-.5).normalize();scene.name='Actual Astra source cockpit / Surveyor host';
 rec.scenes.cockpit=scene;
 try{const [cockpit,pilot]=await Promise.all([loadAstraCockpit({software,quality,fetchImpl}),loadUserAstronaut({software})]);installCockpitAsset(scene,cockpit);scene.add(pilot);rec.cockpit=cockpit;rec.pilot=pilot;return true;}
 catch(e){clearScene(scene);delete rec.scenes.cockpit;rec.cockpitError=String(e?.message||e);return false;}
}
async function globe(rec,index,software,quality,textureLoader,fetchImpl){
 const scene=rec.scenes[index===0?'earth':'mars'];
 if(index===0){const tex=await textureLoader((await import('../assets/cinematics/earth.mjs')).default);const m=new T.MeshStandardMaterial({color:0xffffff,map:tex,roughness:1,metalness:0});const p=new T.Mesh(new T.SphereGeometry(25,software?72:112,software?48:72),m);p.position.set(-55,-5,-27);p.rotation.y=.35;p.name='NASA December 2004 Blue Marble / illustrative orbital composition';scene.add(p);if(!software){const atm=new T.Mesh(new T.SphereGeometry(25.45,72,48),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.FrontSide,uniforms:{strength:{value:.38}},vertexShader:'varying vec3 n; varying vec3 v; void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'uniform float strength; varying vec3 n;varying vec3 v;void main(){float f=pow(1.-max(0.,dot(normalize(n),normalize(v))),3.2);gl_FragColor=vec4(.21,.47,.92,f*strength);}'}));p.add(atm);}rec.planet=p;return;}
 const url=asset('../assets/mars-globe/Mars-MDIM21-'+(software||quality==='low'?'low':'high')+'.webp'),tex=await textureLoader(url);let grid;
 try{const r=await fetchImpl(asset('../assets/planets/Mars-height.png'));if(r.ok)grid=await decodeHeightPNG(await r.arrayBuffer());}catch{}
 const mat=new T.MeshStandardMaterial({color:0xffffff,map:tex,roughness:1,metalness:0});const radius=27;
 let p;if(grid)p=makePlanetGlobe(planetResource('mars'),grid,{quality:software?'low':'high',radius,material:mat});else p=new T.Mesh(new T.SphereGeometry(radius,software?72:112,software?48:72),mat);
 p.position.set(-54,-11,-26);p.rotation.set(.17,-.55,.08);p.name='Mars / NASA Viking MDIM2.1 processed optical imagery'+(grid?' + measured MOLA relief':'');scene.add(p);rec.planet=p;rec.marsSource=grid?'NASA Viking MDIM2.1 optical + measured MOLA relief':'NASA Viking MDIM2.1 optical';
}
async function prepareSurface(rec,stage,software,quality){
 const s=new T.Scene();s.name='Exact game crash scene / Gale source terrain';rec.scenes.surface=s;initializeEnvironment(s,stage);rec.landscape=buildLandscape(s,quality,software);
 const [astronaut,rover,scanner]=await Promise.all([loadUserAstronaut({software}),loadSEV({software}),loadEquipment('scanner',{T,software,quality:'low'})]);
 rec.astronaut=astronaut;rec.scanner=scanner;rec.rover=rover;s.add(astronaut);astronaut.visible=false;s.add(poseSEV(rover,{x:SITES.rover.x,z:SITES.rover.z,yawRad:.45},terrainHeight));const crate=put(s,makeCrate(),SITES.kit.x,SITES.kit.z);seatGroundItem(crate,terrainHeight);rec.crate=crate;put(s,makeBeacon(),SITES.hab.x,SITES.hab.z);
 s.add(rec.ship);rec.ship.userData.setAccess?.(0,0);rec.ship.userData.setGear?.(1);placeSurveyorLevel(rec.ship,terrainHeight,SITES.ship.x,SITES.ship.z,.14);rec.landed={position:rec.ship.position.clone(),quaternion:rec.ship.quaternion.clone()};
 rec.flightFX=makeFlightEffects(rec.ship,s,software);rec.atmoFX=makeAtmosphericFlow(s,software,quality);rec.wx=conditionsAt(0,[0,terrainHeight(0,0),0],0);
 return s;
}
export async function prepareCinematicChapter(index,{stage,software=true,quality='balanced',textureLoader=texture,fetchImpl=globalThis.fetch}={}){
 if(!SHOTS[index])throw Error('Invalid cinematic chapter');
 const rec={index,stage,software,quality,scenes:{},ship:null,pilot:null,astronaut:null,scanner:null,mission:ensureSurface(makeMission()),lastMode:null,cockpit:null,disposed:false};
 try{
  rec.ship=await loadJazooneShip(software);rec.ship.userData.setAccess?.(0,0);rec.ship.userData.setGear?.(0);
  if(index===0){rec.scenes.earth=spaceScene('Earth departure','NASA Blue Marble optical composite');await Promise.all([globe(rec,0,software,quality,textureLoader,fetchImpl),prepareCockpit(rec,software,quality,fetchImpl)]);}
  if(index===1){rec.scenes.hole=spaceScene('Outside horizon / source NASA visualization','NASA scientific visualization; fictional narrative only');await prepareCockpit(rec,software,quality,fetchImpl);}
  if(index===2){rec.scenes.mars=spaceScene('Mars approach / source optical globe','NASA Viking MDIM2.1 source optical map + MOLA');await Promise.all([globe(rec,2,software,quality,textureLoader,fetchImpl),prepareSurface(rec,stage,software,quality)]);}
  return rec;
 }catch(e){disposeCinematicRecord(rec);throw e;}
}
// Existing scientific visualization remains a composited background, never
// a simulated event-horizon transit. Native source cockpit windows naturally
// reveal the same already loaded plate through transparent apertures.
export function cinematicAnomalyPlate(index,mode,p){
 if(index===1&&mode==='cockpit'&&p.mode==='cockpit'){
  const scale=p.fault >= 1 ? .88 : .70;
  return {opacity:'1',transform:'translate(-8.3%, -30%) scale('+scale+')'};
 }
 return {opacity:mode==='hole'?'1':'0',transform:'scale('+(mode==='hole'?(p.holeScale||1.12):1)+')'};
}
function starPlate(plate){const c=document.createElement('canvas');c.width=1000;c.height=580;c.className='cinematic-stars';const g=c.getContext('2d');if(!g)return c;c.setAttribute('aria-hidden','true');let state=15281;const rand=()=>{state=Math.imul(state,48271)|0;return(state>>>0)/4294967296};g.fillStyle='#010204';g.fillRect(0,0,c.width,c.height);for(let i=0;i<105;i++){const x=rand()*c.width,y=rand()*c.height,w=rand();g.fillStyle='rgba(198,209,231,'+(.035+w*w*.35)+')';g.beginPath();g.arc(x,y,.3+w*.35,0,Math.PI*2);g.fill();}plate.append(c);return c;}
function storyDisplays(rec,p,t){
 const c=rec.cockpit;if(!c)return;if(rec.storyLastDisplay!==undefined&&Math.abs(t-rec.storyLastDisplay)<170)return;rec.storyLastDisplay=t;const fault=p.fault||0,stat={altitude:p.mode==='cockpit'?420000:0,speed:2400,flightMode:fault>.1?'STORY / NAV LOST':'STORY / ORBITAL SURVEY',energy:100-27*fault,power:100-30*fault,hull:100,airHours:4,low:fault>.8,dock:false,manual:false};
 refreshAstraDisplays(c,stat,rec.mission,t+1000);
 for(const [name,a,b,footer] of [['Navigation',fault>.1?'STAR FIX LOST':'STAR FIX VALID',fault>.1?'POSITION —':'EARTH DEPARTURE',fault>.1?'HORIZON AVOIDANCE':'FICTIONAL FLIGHT'],['Communications',fault>.5?'NO SIGNAL':'LINK NOMINAL','MISSION CONTROL','STORY TELEMETRY'],['Systems',fault>.85?'DRIVE FAULT':'SYSTEMS NOMINAL',fault>.85?'DISPLACEMENT FAULT':'SOURCE MODEL','FICTIONAL NARRATIVE']]){
  const d=c.displays.get(name);if(!d)continue;const g=d.ctx;g.fillStyle='#101719';g.fillRect(0,0,512,288);g.strokeStyle=fault>.1?'#a88454':'#698a82';g.lineWidth=3;g.strokeRect?.(9,9,494,270);g.fillStyle='#88a5a0';g.font='bold 23px monospace';g.fillText('SURVEYOR / '+name.toUpperCase(),24,39);g.fillStyle=fault>.1?'#ffbb76':'#d8e9dd';g.font='bold 44px monospace';g.fillText(a,22,126);g.font='bold 30px monospace';g.fillText(b,22,187);g.font='20px monospace';g.fillText(footer,22,251);d.map.needsUpdate=true;
 }
}
export function frameCinematicRecord(rec,camera,p,t,{cameraMode='first-person',reduced=false}={}){
 const mode=p.mode==='cockpit'&&!rec.cockpit?(rec.index===0?'earth':'hole'):p.mode;
 // Asset load failure never inserts a generic fabricated pilot. It falls back
 // only to the already loaded actual source hull and exterior visual.
 if(p.mode==='cockpit'&&mode!=='cockpit')p={...p,mode,ship:[5,0,0],camera:[10,5,24],look:[-4,0,-3],yaw:.45,pitch:0,roll:0,fov:48};
 const scene=rec.scenes[mode==='descent'||mode==='wake'?'surface':mode];if(!scene)throw Error('Cinematic scene unavailable');const ship=rec.ship;
 scene.add(camera);camera.near=.035;camera.far=mode==='descent'||mode==='wake'?190:300;camera.fov=p.fov;camera.position.fromArray(p.camera);camera.lookAt(...p.look);camera.updateProjectionMatrix();
 if(rec.lastMode!==mode&&rec.astronaut?.userData.astraFPP?.active)releaseAstronautFPP(rec.astronaut,camera);
 if(mode==='cockpit'){
  poseNativePilot(rec.pilot,scene,rec.cockpit,p.input,{active:true,travel:true,blend:1,dt:.033,headYaw:p.fault?-.16:0,headPitch:0});
  storyDisplays(rec,p,t);ship.visible=false;
 }else{
  scene.add(ship);ship.visible=true;ship.position.fromArray(p.ship);ship.rotation.set(p.pitch||0,p.yaw||0,p.roll||0,'YXZ');ship.userData.setAccess?.(0,0);
  if(mode!=='descent'&&mode!=='wake'){restoreSurveyorFeet(ship);ship.userData.setGear?.(0);if(rec.flightFX){rec.flightFX.group.visible=false;rec.flightFX.dust.visible=false;}if(rec.planet)rec.planet.rotation.y=(rec.index===0?.35:-.55)+.07*clamp(t/SHOTS[rec.index].duration);}
  else{
   const ground=terrainHeight(p.ship[0],p.ship[2]),alt=p.altitude||0,landing=alt<.001;
   if(landing){ship.position.copy(rec.landed.position);ship.quaternion.copy(rec.landed.quaternion);ship.userData.setGear?.(1);}else{restoreSurveyorFeet(ship);ship.userData.setGear?.(p.gear??0);}
   rec.landscape.updateLOD(p.ship[0],p.ship[2],alt);updateEnvironment(scene,0,camera);const wx=conditionsAt(0,p.ship,alt);applyWeather(scene,wx);updateAtmosphericFlow(rec.atmoFX,camera,terrainHeight,wx,t*.001,{visible:true,reducedMotion:reduced});
   updateFlightEffects(rec.flightFX,{piloting:!landing,altitudeM:alt,plume:p.plume||0,pitch:p.pitch||0,bank:p.roll||0,travelBlend:0},t,terrainHeight,wx,camera);
   rec.astronaut.visible=mode==='wake';
   if(mode==='wake'){
    const a=rec.astronaut;a.position.fromArray(p.crew);a.rotation.y=Math.PI;
    const d=a.userData.userRig.astraMotion.d.clips;
    if(p.rise<=0)poseAstraClip(a,'prone_idle',Math.min(.7,t*.0004));else if(p.rise<1)poseAstraClip(a,'rise_prone',p.rise*d.rise_prone.duration);else poseAstraClip(a,'idle',0);
    if(p.firstPerson&&cameraMode==='first-person'){camera.position.set(0,p.crew[1]+1.61,0);camera.lookAt(0,p.crew[1]+1.61,-12);applyAstronautFPP({root:a,camera,enabled:true});if(gripSourceScanner(rec.scanner,a))rec.scanner.visible=true;}
    else{applyAstronautFPP({root:a,camera,enabled:false});rec.scanner.visible=false;}
   }
   scene.userData.groundOccluders=[{x:p.ship[0],z:p.ship[2],rx:3,rz:6.7,height:2.6+alt,opacity:.85},{x:SITES.rover.x,z:SITES.rover.z,rx:1.76,rz:2.713,height:1.5,opacity:.8}];if(rec.astronaut.visible)scene.userData.groundOccluders.push({x:0,z:0,rx:.42,rz:.65,height:.7,opacity:.75});
  }
 }
 rec.lastMode=mode;scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);return {scene,mode};
}
export function disposeCinematicRecord(rec){if(!rec||rec.disposed)return;rec.disposed=true;if(rec.astronaut)releaseAstronautFPP(rec.astronaut,null);disposeFlightEffects(rec.flightFX);disposeAtmosphericFlow(rec.atmoFX);if(rec.scanner&&!rec.scanner.parent)clearScene(rec.scanner);if(rec.ship&&!rec.ship.parent)clearScene(rec.ship);for(const s of new Set(Object.values(rec.scenes)))clearScene(s);}
export class Cinematic{
 constructor(host,plate,quality,onAdvance,onProgress,reduced=false,settings={},audioContext=null,onRuntimeError=null){
  this.host=host;this.plate=plate;this.quality=quality;this.stage=new RenderStage(host,quality);this.onAdvance=onAdvance;this.onProgress=onProgress;this.onRuntimeError=onRuntimeError;this.reduced=reduced;this.settings=settings;this.camera=new T.PerspectiveCamera(45,1,.035,300);this.scene=new T.Scene;this.token=0;this.dead=false;this.raf=0;this.audio=new CinematicSound(audioContext,settings);this.elapsedMs=0;this.lastFrame=null;this.plate.className='cinematic-plate';this.visibility=()=>{this.lastFrame=null;if(document.hidden)this.audio.pause();};document.addEventListener('visibilitychange',this.visibility);
 }
 alive(token){return !this.dead&&token===this.token;}
 async show(index,startMs=0){
  cancelAnimationFrame(this.raf);this.audio.pause();const token=++this.token;disposeCinematicRecord(this.record);this.record=null;this.elapsedMs=Math.max(0,Math.min(Number(startMs)||0,SHOTS[index].duration-.01));this.lastFrame=null;this.plate.replaceChildren();this.plate.dataset.shot=SHOTS[index].art;this.host.dataset.shot=SHOTS[index].art;this.host.dataset.cut='loading source assets';this.onProgress?.(this.elapsedMs/SHOTS[index].duration,'','LOADING ORIGINAL MODELS');
  const stars=starPlate(this.plate);let hole=null;
  if(index===1){hole=document.createElement('img');hole.className='blackhole-plate cinematic-hole';hole.alt='';hole.style.opacity='0';hole.src=(await import('../assets/cinematics/blackhole.mjs')).default;if(!this.alive(token))return;this.plate.append(hole);}
  let rec;try{rec=await prepareCinematicChapter(index,{stage:this.stage,software:this.stage.mode!=='webgl2',quality:this.quality});}catch(e){if(this.alive(token))throw e;return;}if(!this.alive(token)){disposeCinematicRecord(rec);return;}this.record=rec;const shot=SHOTS[index];let lastText='';this.host.dataset.cut='playing';
  // Render first frame immediately, not an empty black plate while waiting for RAF.
  const update=now=>{if(!this.alive(token))return;const tick=cinemaTick(this.elapsedMs,this.lastFrame,now,document.hidden);this.elapsedMs=Math.min(shot.duration,tick.elapsed);this.lastFrame=tick.last;if(document.hidden){this.audio.pause();this.raf=requestAnimationFrame(safeUpdate);return;}const t=this.elapsedMs,u=clamp(t/shot.duration),p=cinematicPlan(index,u,this.reduced),{scene,mode}=frameCinematicRecord(rec,this.camera,p,t,{cameraMode:this.settings.camera||'first-person',reduced:this.reduced});this.scene=scene;
   if(stars)stars.style.opacity=['earth','mars'].includes(mode)?'.75':mode==='hole'?'0':'0';if(hole){const art=cinematicAnomalyPlate(index,mode,p);hole.style.opacity=art.opacity;hole.style.transform=art.transform;}
   this.host.parentElement?.style?.setProperty('--cine-fade',String(p.fade||0));this.host.dataset.cinematicScene=mode;this.host.dataset.location=p.location;this.host.dataset.shipMaterial=rec.ship.userData.materialState;this.host.dataset.cinematicAudio=this.audio.enabled?p.listener:'muted';this.host.dataset.avatar=rec.astronaut?'Antropik source rig':rec.pilot?'Astra original cockpit + Antropik seated pilot':'source Surveyor';this.host.dataset.marsSource=rec.marsSource||'';
   this.audio.update(p.listener,index,u);this.stage.draw(scene,this.camera,now);let sub=shot.subtitles.filter(([when])=>t>=when).at(-1)?.[1]||'';this.onProgress?.(u,sub===lastText?null:sub,p.location);lastText=sub;
   if(u>=1){this.host.dataset.cut='complete';this.onAdvance?.();return;}this.raf=requestAnimationFrame(safeUpdate);
  };
  // A later animation callback is outside show()'s awaited import/asset
  // preparation. Recover here, retaining the last completed visible frame.
  const safeUpdate=now=>{if(!this.alive(token))return;const elapsed=this.elapsedMs;try{update(now);}catch(error){if(!this.alive(token))return;this.elapsedMs=elapsed;this.lastFrame=null;cancelAnimationFrame(this.raf);this.raf=0;this.audio.pause();this.host.dataset.cut='rendering unavailable';this.onRuntimeError?.(error);}};
  safeUpdate(performance.now()+35);
 }
 destroy(){this.dead=true;++this.token;cancelAnimationFrame(this.raf);this.audio.destroy();document.removeEventListener('visibilitychange',this.visibility);disposeCinematicRecord(this.record);this.record=null;this.stage.destroy();this.plate.replaceChildren();this.host.parentElement?.style?.removeProperty('--cine-fade');}
}
