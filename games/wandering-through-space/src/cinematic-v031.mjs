import * as T from '../vendor/three/three.module.min.js';
import {RenderStage,lightScene,clearScene,globeURL} from './render-stage-v031.mjs';
import{makeSurveyor,makeAstronaut,makeRover}from './models.mjs';
export const SHOTS=Object.freeze([
 {duration:9000,location:'EARTH ORBIT · SURVEYOR',subtitles:[[700,'Control: Surveyor, you are clear for departure.'],[4300,'Surveyor: Leaving Earth. Signal is strong.']],art:'earth'},
 {duration:10000,location:'SIGNAL LOST',subtitles:[[500,'Surveyor: Control? The stars are drifting.'],[3400,'Navigation computer: Position unavailable.'],[6900,'Surveyor: Emergency displacement! Hold on.']],art:'hole'},
 {duration:10500,location:'UNKNOWN WORLD · SOL 1',subtitles:[[900,'Surveyor: …Is anyone receiving?'],[6200,'No reply.']],art:'surface'}
]);
export function terrainY(x,z){return .36*Math.sin(x*.17)*Math.cos(z*.19)+.84*Math.sin(z*.071+x*.040)+.22*Math.sin(z*.53+x*.31)+.46*Math.sin(x*.095-z*.1);}
function terrain(scene){let g=new T.PlaneGeometry(150,150,56,56);g.rotateX(-Math.PI/2);const pos=g.attributes.position,colors=[];let c=new T.Color();for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),y=terrainY(x,z);pos.setY(i,y);c.set(0x776453).lerp(new T.Color(0x393f40),Math.min(.75,Math.max(0,(y+.8)/3)));colors.push(c.r,c.g,c.b);}g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();scene.add(new T.Mesh(g,new T.MeshStandardMaterial({color:0x8b7764,vertexColors:true,roughness:1})));
 let s=74133;const rng=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};const rockmat=new T.MeshStandardMaterial({color:0x6b5c50,roughness:1});for(let i=0;i<35;i++){let x=(rng()-.5)*48,z=(rng()-.5)*48;if(Math.hypot(x,z)<2)continue;const r=.13+rng()*1.1,rock=new T.Mesh(new T.DodecahedronGeometry(r,0),rockmat);rock.scale.set(1+.5*rng(),.4+.6*rng(),1);rock.position.set(x,terrainY(x,z)+r*.2,z);rock.rotation.set(rng(),rng()*6,rng());scene.add(rock);}
 for(let j=-2;j<=2;j++){let m=new T.Mesh(new T.ConeGeometry(16+Math.abs(j)*2,7+Math.abs(j)*2,8),new T.MeshStandardMaterial({color:0x655a54,roughness:1}));m.scale.set(1.7,1,.62);m.position.set(j*22,0,-47);m.rotation.y=j*.88;scene.add(m);}
}
export class Cinematic{
 constructor(host,plate,quality,onAdvance,onProgress,reduced=false){this.host=host;this.plate=plate;this.stage=new RenderStage(host,quality);this.onAdvance=onAdvance;this.onProgress=onProgress;this.reduced=reduced;this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(43,1,.08,300);this.token=0;this.dead=false;this.raf=0;this.plate.className='cinematic-plate';}
 async show(index){cancelAnimationFrame(this.raf);let token=++this.token;clearScene(this.scene);lightScene(this.scene);this.plate.replaceChildren();this.plate.dataset.shot=SHOTS[index].art;this.host.dataset.shot=SHOTS[index].art;let ship=makeSurveyor();this.scene.add(ship);this.ship=ship;
  if(index===0){let img=document.createElement('img');img.className='planet-plate';img.alt='';this.plate.append(img);globeURL().then(src=>{if(!this.dead&&token===this.token)img.src=src;}).catch(()=>{});ship.scale.setScalar(.79);ship.position.set(0,0,0);}
  else if(index===1){let img=document.createElement('img');img.className='blackhole-plate';img.alt='';this.plate.append(img);import('../assets/cinematics/blackhole.mjs').then(m=>{if(!this.dead&&token===this.token)img.src=m.default;}).catch(()=>{});ship.scale.setScalar(.62);ship.position.set(0,-1,0);}
  else{terrain(this.scene);this.scene.fog=new T.FogExp2(0x6c6860,.023);ship.position.set(-2,terrainY(-2,0)+2.4,-2);ship.rotation.set(.17,.22,.17);let astronaut=makeAstronaut();astronaut.position.set(4,terrainY(4,4),4);astronaut.rotation.y=-.5;this.scene.add(astronaut);this.astronaut=astronaut;let rover=makeRover();rover.position.set(-6,terrainY(-6,2),2);this.scene.add(rover);}
  if(index!==2)this.scene.fog=null;const shot=SHOTS[index],start=performance.now();let lastText='';
  const update=(now)=>{if(this.dead||token!==this.token)return;let t=now-start,progress=Math.min(1,t/shot.duration),u=this.reduced?.45:progress;this.animate(index,u,t);this.stage.draw(this.scene,this.camera,now);let sub=shot.subtitles.filter(([when])=>t>=when).at(-1)?.[1]||'';if(sub!==lastText){lastText=sub;this.onProgress?.(progress,sub,shot.location);}else this.onProgress?.(progress,null,shot.location);
   if(progress>=1){this.onAdvance?.();return;}this.raf=requestAnimationFrame(update);};
  this.raf=requestAnimationFrame(update);
 }
 animate(i,u,t){if(i===0){this.camera.position.set(12-4*u,6.2-1.2*u,19+4*u);this.camera.lookAt(0,0,0);this.ship.rotation.y=-.40+.32*u;this.ship.rotation.z=.06;this.ship.position.set(-2+3.5*u,-.4+.8*u,0);this.plate.style.setProperty('--shot-progress',String(u));}
  else if(i===1){this.camera.position.set(8+2*u,3-2*u,18-4*u);this.camera.lookAt(0,-.7,0);this.ship.position.set(-4+7*u,-1.3+.3*Math.sin(t*.005),0);this.ship.rotation.set(.10*Math.sin(t*.009),-.6+.4*u,.05+.18*u);this.plate.style.setProperty('--shot-progress',String(u));}
  else{this.camera.position.set(9-3*u,5.0-2.9*u,14-4*u);this.camera.lookAt(0,1.4,-1);this.plate.style.setProperty('--shot-progress',String(u));}}
 destroy(){this.dead=true;++this.token;cancelAnimationFrame(this.raf);clearScene(this.scene);this.stage.destroy();this.plate.replaceChildren();}
}

