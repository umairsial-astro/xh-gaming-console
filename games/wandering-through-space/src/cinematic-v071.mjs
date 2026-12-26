import * as T from '../vendor/three/three.module.min.js';
import {RenderStage,clearScene} from './render-stage-v063.mjs';
import {lightScene,globeURL} from './render-stage-v051.mjs';
import{makeRover}from './models.mjs';
import{loadSEV,poseSEV}from './nasa-sev-v071.mjs';
import{makeCrew,poseCrew}from './crew-art-v051.mjs';
import{makeSurveyor062,placeSurveyor,retireSurveyor}from './surveyor-v062.mjs';
import{loadZ2Crew,poseZ2}from './z2-crew-v062.mjs';
import{buildLandscape,configureSurfaceLighting}from './surface-art-v07.mjs';
import{updateEnvironment}from './environment-v05.mjs';
import{terrainHeight,SITES}from './surface-physics-v07.mjs';
export const SHOTS=Object.freeze([
 {duration:9000,location:'EARTH ORBIT · SURVEYOR',subtitles:[[700,'Control: Surveyor, you are clear for departure.'],[4300,'Surveyor: Leaving Earth. Signal is strong.']],art:'earth'},
 {duration:10000,location:'SIGNAL LOST',subtitles:[[500,'Surveyor: Control? The stars are drifting.'],[3400,'Navigation computer: Position unavailable.'],[6900,'Surveyor: Emergency displacement! Hold on.']],art:'hole'},
 {duration:10500,location:'UNKNOWN WORLD · SOL 1',subtitles:[[900,'Surveyor: …Is anyone receiving?'],[6200,'No reply.']],art:'surface'}
]);
export function terrainY(x,z){return .36*Math.sin(x*.17)*Math.cos(z*.19)+.84*Math.sin(z*.071+x*.040)+.22*Math.sin(z*.53+x*.31)+.46*Math.sin(x*.095-z*.1);}
export class Cinematic{
 constructor(host,plate,quality,onAdvance,onProgress,reduced=false){this.host=host;this.plate=plate;this.stage=new RenderStage(host,quality);this.onAdvance=onAdvance;this.onProgress=onProgress;this.reduced=reduced;this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(43,1,.08,300);this.token=0;this.dead=false;this.raf=0;this.plate.className='cinematic-plate';}
 async show(index){cancelAnimationFrame(this.raf);let token=++this.token;retireSurveyor(this.ship);clearScene(this.scene);this.scene.userData={};if(index===2)configureSurfaceLighting(this.scene,this.stage);else lightScene(this.scene);this.plate.replaceChildren();this.plate.dataset.shot=SHOTS[index].art;this.host.dataset.shot=SHOTS[index].art;let ship=makeSurveyor062(this.stage.mode!=='webgl2');this.scene.add(ship);this.ship=ship;
  if(index===0){let img=document.createElement('img');img.className='planet-plate';img.alt='';this.plate.append(img);globeURL().then(src=>{if(!this.dead&&token===this.token)img.src=src;}).catch(()=>{});ship.scale.setScalar(.79);ship.position.set(0,0,0);}
  else if(index===1){let img=document.createElement('img');img.className='blackhole-plate';img.alt='';this.plate.append(img);import('../assets/cinematics/blackhole.mjs').then(m=>{if(!this.dead&&token===this.token)img.src=m.default;}).catch(()=>{});ship.scale.setScalar(.62);ship.position.set(0,-1,0);}
  else{this.landscape=buildLandscape(this.scene,this.stage.quality,this.stage.mode!=='webgl2');placeSurveyor(ship,terrainHeight,SITES.ship.x,SITES.ship.z);let astronaut=makeCrew(this.stage.mode!=='webgl2');astronaut.position.set(0,terrainHeight(0,0),0);astronaut.rotation.y=-.5;this.scene.add(astronaut);this.astronaut=astronaut;this.host.dataset.avatar='original fallback loading';loadZ2Crew({software:this.stage.mode!=='webgl2'}).then(model=>{if(this.dead||token!==this.token){clearScene(model);return;}model.position.copy(astronaut.position);model.rotation.copy(astronaut.rotation);this.scene.remove(astronaut);clearScene(astronaut);this.scene.add(model);this.astronaut=model;this.host.dataset.avatar='NASA Z2 derived model';}).catch(()=>{if(!this.dead&&token===this.token)this.host.dataset.avatar='original fallback';});let rover=poseSEV(makeRover(),{x:SITES.rover.x,z:SITES.rover.z,yawRad:.45},terrainHeight);this.scene.add(rover);this.host.dataset.roverModel='original fallback loading';loadSEV({software:this.stage.mode!=='webgl2'}).then(model=>{if(this.dead||token!==this.token){clearScene(model);return;}this.scene.remove(rover);clearScene(rover);this.scene.add(poseSEV(model,{x:SITES.rover.x,z:SITES.rover.z,yawRad:.45},terrainHeight));this.host.dataset.roverModel='NASA SEV derivative / '+model.userData.sev.material;}).catch(()=>{if(!this.dead&&token===this.token)this.host.dataset.roverModel='original fallback';});this.scene.userData.groundOccluders=[{x:SITES.ship.x,z:SITES.ship.z,rx:3.3,rz:3.3,height:2.5,opacity:.85},{x:SITES.rover.x,z:SITES.rover.z,rx:2.1,rz:2.8,height:1.5,opacity:.8},{x:0,z:0,rx:.42,rz:.65,height:.7,opacity:.75}];}
  if(index!==2)this.scene.fog=null;const shot=SHOTS[index],start=performance.now();let lastText='';
  const update=(now)=>{if(this.dead||token!==this.token)return;let t=now-start,progress=Math.min(1,t/shot.duration),u=this.reduced?.45:progress;this.animate(index,u,t);this.host.dataset.shipMaterial=this.ship.userData.materialState;this.stage.draw(this.scene,this.camera,now);let sub=shot.subtitles.filter(([when])=>t>=when).at(-1)?.[1]||'';if(sub!==lastText){lastText=sub;this.onProgress?.(progress,sub,shot.location);}else this.onProgress?.(progress,null,shot.location);
   if(progress>=1){this.onAdvance?.();return;}this.raf=requestAnimationFrame(update);};
  this.raf=requestAnimationFrame(update);
 }
 animate(i,u,t){if(i===0){this.camera.position.set(12-4*u,6.2-1.2*u,19+4*u);this.camera.lookAt(0,0,0);this.ship.rotation.y=-.40+.32*u;this.ship.rotation.z=.06;this.ship.position.set(-2+3.5*u,-2.8+.8*u,0);this.plate.style.setProperty('--shot-progress',String(u));}
  else if(i===1){this.camera.position.set(8+2*u,3-2*u,18-4*u);this.camera.lookAt(0,-.7,0);this.ship.position.set(-4+7*u,-3+.3*Math.sin(t*.005),0);this.ship.rotation.set(.10*Math.sin(t*.009),-.6+.4*u,.05+.18*u);this.plate.style.setProperty('--shot-progress',String(u));}
  else{this.camera.position.set(8-3*u,5.0-2.1*u,9-4*u);this.camera.lookAt(-2,2.5,-8);updateEnvironment(this.scene,0,this.camera);this.landscape?.updateLOD(this.camera.position.x,this.camera.position.z);this.plate.style.setProperty('--shot-progress',String(u));}}
 destroy(){this.dead=true;++this.token;retireSurveyor(this.ship);cancelAnimationFrame(this.raf);clearScene(this.scene);this.stage.destroy();this.plate.replaceChildren();}
}

