import * as T from '../vendor/three/three.module.min.js';
import {RenderStage,clearScene} from './render-stage-v092.mjs';
import {lightScene} from './render-stage-v051.mjs';
import {makeRover} from './models.mjs';
import {makeCrate,makeBeacon} from './surface-props-v1.mjs';
import {loadSEV,poseSEV} from './lezalit-rover-v099.mjs';
import {makeCrew,poseCrew,makeHandMeter,displayState} from './crew-art-v051.mjs';
import {makeSurveyor100,placeSurveyor,retireSurveyor} from './jazoone-surveyor-v100.mjs';
import {loadUserAstronaut,poseUserAstronaut} from './antropik-astronaut-v100.mjs';
import {buildLandscape,configureSurfaceLighting,fitHand} from './surface-art-v092.mjs';
import {updateEnvironment} from './environment-v05.mjs';
import {conditionsAt,applyWeather} from './weather-v073.mjs';
import {terrainHeight,SITES} from './surface-physics-v091-core.mjs';
import {SHOTS,cinematicPlan,cinemaTick} from './cinematic-plan-v093.mjs';
import {CinematicAudio} from './cinematic-audio-v093.mjs';
export {SHOTS,cinematicPlan,cinemaTick} from './cinematic-plan-v093.mjs';
function bounded(promise,ms=2200){return new Promise(resolve=>{const timer=setTimeout(()=>resolve(null),ms);Promise.resolve(promise).then(v=>{clearTimeout(timer);resolve(v);},()=>{clearTimeout(timer);resolve(null);});});}
function stars(plate){const c=document.createElement('canvas');c.width=1100;c.height=700;c.className='cinematic-stars';const g=c.getContext('2d');if(!g)return;c.setAttribute('aria-hidden','true');let s=53171;const rand=()=>{s=Math.imul(s,48271)|0;return(s>>>0)/4294967296;};g.fillStyle='#030405';g.fillRect(0,0,c.width,c.height);for(let i=0;i<620;i++){const x=rand()*c.width,y=rand()*c.height,w=rand();g.fillStyle='rgba(226,232,240,'+(.07+w*w*.65)+')';g.beginPath();g.arc(x,y,.27+w*.65,0,Math.PI*2);g.fill();}plate.append(c);}
function put(scene,o,x,z){o.position.set(x,terrainHeight(x,z),z);scene.add(o);}
function dustGroup(scene,software){const root=new T.Group();scene.add(root);for(let i=0;i<(software?14:34);i++){const m=new T.MeshBasicMaterial({color:0xb6a58f,transparent:true,opacity:.0,depthWrite:false}),o=new T.Mesh(new T.IcosahedronGeometry(1,0),m);root.add(o);}return root;}
function dustFrame(root,p){if(!root)return;root.visible=p.dust>.005;for(let i=0;i<root.children.length;i++){const o=root.children[i],a=i*2.399963,rad=1.8+(1-p.dust)*5+(i%3)*.65,x=SITES.ship.x+Math.cos(a)*rad,z=SITES.ship.z+Math.sin(a)*rad;o.position.set(x,terrainHeight(x,z)+.30+(i%4)*.17,z);o.scale.set(1.15+(i%4)*.24,.33+(i%3)*.10,1.1+(i%5)*.14);o.material.opacity=p.dust*(.09+.02*(i%3));}}
export class Cinematic{
 constructor(host,plate,quality,onAdvance,onProgress,reduced=false,settings={},audioContext=null){this.host=host;this.plate=plate;this.stage=new RenderStage(host,quality);this.onAdvance=onAdvance;this.onProgress=onProgress;this.reduced=reduced;this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(43,1,.08,300);this.token=0;this.dead=false;this.raf=0;this.plate.className='cinematic-plate';this.audio=new CinematicAudio(audioContext,settings);this.elapsedMs=0;this.lastFrame=null;this.visibility=()=>{this.lastFrame=null;if(document.hidden)this.audio.pause();};document.addEventListener('visibilitychange',this.visibility);}
 alive(token){return !this.dead&&token===this.token;}
 async show(index,startMs=0){
  cancelAnimationFrame(this.raf);let token=++this.token;retireSurveyor(this.ship);clearScene(this.scene);this.scene.userData={};this.astronaut=null;this.prevWalkDist=0;this.dust=null;this.meter=null;this.earth=null;this.landscape=null;this.hole=null;const loads=[];this.elapsedMs=Math.max(0,Math.min(startMs,SHOTS[index].duration-.01));this.lastFrame=null;
  const soil=index===2,software=this.stage.mode!=='webgl2';this.plate.replaceChildren();this.plate.dataset.shot=SHOTS[index].art;this.host.dataset.shot=SHOTS[index].art;
  if(soil)configureSurfaceLighting(this.scene,this.stage);else{stars(this.plate);lightScene(this.scene);this.scene.userData.sunDirection=new T.Vector3(-.55,.62,.56).normalize();this.scene.fog=null;}
  this.ship=makeSurveyor100(software);this.scene.add(this.ship);loads.push(this.ship.userData.materialsReady);
  if(index===0){
   const mat=new T.MeshStandardMaterial({color:0xbacbdf,roughness:.94,metalness:0});this.earth=new T.Mesh(new T.SphereGeometry(28,software?48:80,software?28:48),mat);this.earth.name='Earth: NASA December 2004 Blue Marble';this.earth.position.set(-27,-8,-51);this.scene.add(this.earth);
   try{const source=(await import('../assets/cinematics/earth.mjs')).default;if(!this.alive(token))return;const load=new Promise((resolve,reject)=>new T.TextureLoader().load(source,resolve,undefined,reject)),texture=await bounded(load,2400);if(!texture){load.then(t=>t.dispose()).catch(()=>{});throw new Error('Earth texture timeout');}if(!this.alive(token)){texture.dispose();return;}texture.colorSpace=T.SRGBColorSpace;mat.map=texture;mat.color.set(0xffffff);mat.needsUpdate=true;this.host.dataset.earthSource='NASA Blue Marble surface composite / actual 3D sphere';}catch{if(!this.alive(token))return;try{const a=await import('../assets/cinematics/globe.mjs');const img=document.createElement('img');img.className='planet-plate';img.alt='';img.src=a.default;this.plate.append(img);this.earth.visible=false;await bounded(img.decode?.(),1800);this.host.dataset.earthSource='NASA Blue Marble static globe fallback';}catch{this.host.dataset.earthSource='texture unavailable / illustrative fallback';}}
  }else if(index===1){const img=document.createElement('img');img.className='blackhole-plate cinematic-hole';img.alt='';this.plate.append(img);this.hole=img;try{const q=await import('../assets/cinematics/blackhole.mjs');if(!this.alive(token))return;img.src=q.default;await bounded(img.decode?.(),2000);}catch{}}
  else{
   this.landscape=buildLandscape(this.scene,this.stage.quality,software);placeSurveyor(this.ship,terrainHeight,SITES.ship.x,SITES.ship.z);this.landedQuaternion=this.ship.quaternion.clone();
   let astronaut=makeCrew(software);astronaut.visible=false;this.scene.add(astronaut);this.astronaut=astronaut;this.host.dataset.avatar='original fallback loading';loads.push(loadUserAstronaut({software}).then(model=>{if(!this.alive(token)){clearScene(model);return;}model.position.copy(astronaut.position);model.rotation.copy(astronaut.rotation);model.visible=astronaut.visible;this.scene.remove(astronaut);clearScene(astronaut);this.scene.add(model);this.astronaut=model;this.host.dataset.avatar='Antropik source rig';}).catch(()=>{}));
   const rover=poseSEV(makeRover(),{x:SITES.rover.x,z:SITES.rover.z,yawRad:.45},terrainHeight);this.scene.add(rover);loads.push(loadSEV({software}).then(model=>{if(!this.alive(token)){clearScene(model);return;}this.scene.remove(rover);clearScene(rover);this.scene.add(poseSEV(model,{x:SITES.rover.x,z:SITES.rover.z,yawRad:.45},terrainHeight));this.host.dataset.roverModel='Lezalit source rover / '+model.userData.sev.material;}).catch(()=>{}));
   put(this.scene,makeCrate(),SITES.kit.x,SITES.kit.z);put(this.scene,makeBeacon(),SITES.hab.x,SITES.hab.z);this.dust=dustGroup(this.scene,software);
   this.scene.add(this.camera);this.meter=makeHandMeter(software);this.camera.add(this.meter);this.meter.visible=false;this.meter.rotation.set(.30,-.17,.09);
  }
  await bounded(Promise.allSettled(loads),2500);if(!this.alive(token))return;
  const shot=SHOTS[index];this.audio.prime(index,this.elapsedMs/shot.duration);let lastText='';this.host.dataset.cut='playing';
  const update=(now)=>{if(!this.alive(token))return;const tick=cinemaTick(this.elapsedMs,this.lastFrame,now,document.hidden);this.elapsedMs=tick.elapsed;this.lastFrame=tick.last;if(document.hidden){this.audio.pause();this.raf=requestAnimationFrame(update);return;}const t=this.elapsedMs,progress=Math.min(1,t/shot.duration),p=cinematicPlan(index,progress,this.reduced);this.animate(index,p,t);this.audio.update(index,progress);this.host.dataset.cinematicAudio=this.audio.enabled&&this.audio.ctx?.state==='running'?'internal cabin audio':'muted / unavailable';this.host.dataset.shipMaterial=this.ship.userData.materialState;this.stage.draw(this.scene,this.camera,now);let sub=shot.subtitles.filter(([when])=>t>=when).at(-1)?.[1]||'';this.onProgress?.(progress,sub===lastText?null:sub,p.location);lastText=sub;if(progress>=1){this.host.dataset.cut='complete';this.onAdvance?.();return;}this.raf=requestAnimationFrame(update);};
  this.raf=requestAnimationFrame(update);
 }
 animate(index,p,t){
  this.ship.position.fromArray(p.ship);this.ship.rotation.set(p.pitch,p.yaw,p.roll);
  if(index===2&&p.ship[1]<=terrainHeight(SITES.ship.x,SITES.ship.z)+.03&&Math.abs(p.ship[0]-SITES.ship.x)<.02)this.ship.quaternion.copy(this.landedQuaternion);
  this.camera.position.fromArray(p.camera);this.camera.fov=p.fov;this.camera.lookAt(...p.look);
  if(this.earth)this.earth.rotation.y=p.earthRotation;if(this.hole){this.hole.style.opacity=String(p.holeOpacity);this.hole.style.transform='scale('+p.holeScale+')';}
  this.host.parentElement?.style?.setProperty('--cine-fade',String(p.fade||0));this.host.dataset.location=p.location;this.plate.style.setProperty('--shot-progress',String(Math.min(1,t/SHOTS[index].duration)));
  if(index===2){
   updateEnvironment(this.scene,0,this.camera);applyWeather(this.scene,conditionsAt(0));this.landscape?.updateLOD(p.ship[0],p.ship[2]);dustFrame(this.dust,p);
   const a=this.astronaut;if(a){a.visible=!!p.crewVisible;if(p.crew){a.position.set(p.crew[0],terrainHeight(...p.crew),p.crew[1]);a.rotation.y=Math.PI;const distance=(p.walk||0)*2.4,step=Math.max(0,distance-this.prevWalkDist);this.prevWalkDist=distance;const gait={strideDistance:step,speed:p.walk>0&&p.walk<1?1:0,grounded:true,sprint:false,reduced:this.reduced};if(a.userData.userRig)poseUserAstronaut(a,gait);else poseCrew(a,gait);}}
   if(this.meter){this.meter.visible=!!p.meter;const w=conditionsAt(0),aspect=this.host.getBoundingClientRect().width/Math.max(1,this.host.getBoundingClientRect().height),f=fitHand(aspect);this.meter.position.set(f.x,f.y,f.z);this.meter.scale.setScalar(f.scale);displayState(this.meter,{temperatureK:w.temperatureK,pressurePa:w.pressurePa,oxygen:100});}
   this.scene.userData.groundOccluders=[{x:p.ship[0],z:p.ship[2],rx:3.3,rz:3.3,height:2.5+Math.max(0,p.ship[1]-terrainHeight(p.ship[0],p.ship[2])),opacity:.75},{x:SITES.rover.x,z:SITES.rover.z,rx:1.76,rz:2.713,height:1.5,opacity:.8}];if(a?.visible)this.scene.userData.groundOccluders.push({x:a.position.x,z:a.position.z,rx:.42,rz:.65,height:.7,opacity:.75});
  }
 }
 destroy(){this.dead=true;++this.token;retireSurveyor(this.ship);cancelAnimationFrame(this.raf);this.audio.destroy();document.removeEventListener('visibilitychange',this.visibility);clearScene(this.scene);this.stage.destroy();this.plate.replaceChildren();this.host.parentElement?.style?.removeProperty('--cine-fade');}
}
