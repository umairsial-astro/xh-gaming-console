import * as T from '../vendor/three/three.module.min.js';
import {RenderStage,lightScene,clearScene,globeURL} from './render-stage-v051.mjs';
import{makeRover}from './models.mjs';
import{makeDetailedSurveyor,makeCrew,poseCrew}from './crew-art-v051.mjs';
import{buildLandscape,configureSurfaceLighting}from './surface-art-v051.mjs';
import{updateEnvironment}from './environment-v05.mjs';
import{terrainHeight,SITES}from './surface-physics.mjs';
export const SHOTS=Object.freeze([
 {duration:9000,location:'EARTH ORBIT · SURVEYOR',subtitles:[[700,'Control: Surveyor, you are clear for departure.'],[4300,'Surveyor: Leaving Earth. Signal is strong.']],art:'earth'},
 {duration:10000,location:'SIGNAL LOST',subtitles:[[500,'Surveyor: Control? The stars are drifting.'],[3400,'Navigation computer: Position unavailable.'],[6900,'Surveyor: Emergency displacement! Hold on.']],art:'hole'},
 {duration:10500,location:'UNKNOWN WORLD · SOL 1',subtitles:[[900,'Surveyor: …Is anyone receiving?'],[6200,'No reply.']],art:'surface'}
]);
export function terrainY(x,z){return .36*Math.sin(x*.17)*Math.cos(z*.19)+.84*Math.sin(z*.071+x*.040)+.22*Math.sin(z*.53+x*.31)+.46*Math.sin(x*.095-z*.1);}
export class Cinematic{
 constructor(host,plate,quality,onAdvance,onProgress,reduced=false){this.host=host;this.plate=plate;this.stage=new RenderStage(host,quality);this.onAdvance=onAdvance;this.onProgress=onProgress;this.reduced=reduced;this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(43,1,.08,300);this.token=0;this.dead=false;this.raf=0;this.plate.className='cinematic-plate';}
 async show(index){cancelAnimationFrame(this.raf);let token=++this.token;clearScene(this.scene);this.scene.userData={};if(index===2)configureSurfaceLighting(this.scene,this.stage);else lightScene(this.scene);this.plate.replaceChildren();this.plate.dataset.shot=SHOTS[index].art;this.host.dataset.shot=SHOTS[index].art;let ship=makeDetailedSurveyor(this.stage.mode!=='webgl2');this.scene.add(ship);this.ship=ship;
  if(index===0){let img=document.createElement('img');img.className='planet-plate';img.alt='';this.plate.append(img);globeURL().then(src=>{if(!this.dead&&token===this.token)img.src=src;}).catch(()=>{});ship.scale.setScalar(.79);ship.position.set(0,0,0);}
  else if(index===1){let img=document.createElement('img');img.className='blackhole-plate';img.alt='';this.plate.append(img);import('../assets/cinematics/blackhole.mjs').then(m=>{if(!this.dead&&token===this.token)img.src=m.default;}).catch(()=>{});ship.scale.setScalar(.62);ship.position.set(0,-1,0);}
  else{this.landscape=buildLandscape(this.scene,this.stage.quality,this.stage.mode!=='webgl2');ship.position.set(SITES.ship.x,terrainHeight(SITES.ship.x,SITES.ship.z)+2.1,SITES.ship.z);ship.rotation.z=.058;let astronaut=makeCrew(this.stage.mode!=='webgl2');astronaut.position.set(0,terrainHeight(0,0),0);astronaut.rotation.y=-.5;this.scene.add(astronaut);this.astronaut=astronaut;let rover=makeRover();rover.position.set(SITES.rover.x,terrainHeight(SITES.rover.x,SITES.rover.z),SITES.rover.z);this.scene.add(rover);}
  if(index!==2)this.scene.fog=null;const shot=SHOTS[index],start=performance.now();let lastText='';
  const update=(now)=>{if(this.dead||token!==this.token)return;let t=now-start,progress=Math.min(1,t/shot.duration),u=this.reduced?.45:progress;this.animate(index,u,t);this.stage.draw(this.scene,this.camera,now);let sub=shot.subtitles.filter(([when])=>t>=when).at(-1)?.[1]||'';if(sub!==lastText){lastText=sub;this.onProgress?.(progress,sub,shot.location);}else this.onProgress?.(progress,null,shot.location);
   if(progress>=1){this.onAdvance?.();return;}this.raf=requestAnimationFrame(update);};
  this.raf=requestAnimationFrame(update);
 }
 animate(i,u,t){if(i===0){this.camera.position.set(12-4*u,6.2-1.2*u,19+4*u);this.camera.lookAt(0,0,0);this.ship.rotation.y=-.40+.32*u;this.ship.rotation.z=.06;this.ship.position.set(-2+3.5*u,-.4+.8*u,0);this.plate.style.setProperty('--shot-progress',String(u));}
  else if(i===1){this.camera.position.set(8+2*u,3-2*u,18-4*u);this.camera.lookAt(0,-.7,0);this.ship.position.set(-4+7*u,-1.3+.3*Math.sin(t*.005),0);this.ship.rotation.set(.10*Math.sin(t*.009),-.6+.4*u,.05+.18*u);this.plate.style.setProperty('--shot-progress',String(u));}
  else{this.camera.position.set(8-3*u,5.0-2.1*u,9-4*u);this.camera.lookAt(-2,1.4,-8);updateEnvironment(this.scene,0,this.camera);this.landscape?.updateLOD(this.camera.position.x,this.camera.position.z);this.plate.style.setProperty('--shot-progress',String(u));}}
 destroy(){this.dead=true;++this.token;cancelAnimationFrame(this.raf);clearScene(this.scene);this.stage.destroy();this.plate.replaceChildren();}
}

