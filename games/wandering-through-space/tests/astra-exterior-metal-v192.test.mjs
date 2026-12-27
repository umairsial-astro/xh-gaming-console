import test from 'node:test';import assert from 'node:assert/strict';import '../qa/node-gltf-shim.mjs';import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three/three.module.min.js';import {GLTFLoader} from '../vendor/three-loader/GLTFLoader.js';import {SoftwareRaster,cpuStationExteriorMetal,cpuMaterialLight} from '../src/software-raster-source-occlusion-v149.mjs';
import {markStationExteriorMetal} from '../src/station-design-v168.mjs';import {frameAstraExteriorCamera} from '../src/astra-stern-visual-v154.mjs';import {makeMission} from '../src/state-mars-v119.mjs';import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';import {stationFlight} from '../src/station-world-v168.mjs';import {gameBodyCenter} from '../src/game-celestial-reference-v177.mjs';import {heading} from '../src/navigation-flight-v160.mjs';
const ids={XH_Pearl_White_Metal:0xff0000,XH_Brushed_Silver:0x00ff00,XH_Charcoal_Deck:0x0000ff,XH_Black_Logo:0xffff00,XH_White_Light:0xff00ff};
const epoch=Date.parse('2026-12-27T15:18:58.084Z'),m=makeMission(new Date(epoch).toISOString());m.pendingAstraStart=true;initializeAstraStart(m);const f=stationFlight(m),rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),new T.Vector3(...heading(f)).normalize()).invert(),sun=gameBodyCenter(f,'sol',epoch),direction=new T.Vector3(sun[0]-f.position[0],sun[1]-f.position[1],sun[2]-f.position[2]).normalize().applyQuaternion(rotation);
test('actual native source white/silver-only response: all charcoal/logo/lights pixels, source depth and geometry remain exact',async()=>{
 const bytes=await readFile(new URL('../assets/station-v168/station-shell-low.glb',import.meta.url)),hull=(await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene,scene=new T.Scene(),root=new T.Group();root.scale.setScalar(.001);root.add(hull);scene.add(root);scene.userData.sky={day:1};scene.userData.sunDirection=direction;
 const source=[];hull.traverse(o=>{if(!o.isMesh)return;assert(ids[o.material.name],o.material.name);source.push({o,g:o.geometry,m:o.material,color:o.material.color.toArray(),metal:o.material.metalness,rough:o.material.roughness,map:o.material.map,n:o.geometry.attributes.normal,p:o.geometry.attributes.position,i:o.geometry.index});});
 const maskMaterials=new Map(Object.entries(ids).map(([name,c])=>[name,new T.MeshBasicMaterial({color:c,side:T.DoubleSide})]));const W=480,H=330,cam=new T.PerspectiveCamera(62,W/H,.00005,18000);
 function draw(){scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);const raster=new SoftwareRaster(),data=new Uint8ClampedArray(W*H*4);for(let i=3;i<data.length;i+=4)data[i]=255;const stats=raster.draw(scene,cam,{data},W,H);return{data,stats,depth:raster.buffer.depth.slice()};}
 let nNonmetal=0,nMetal=0,changedMetal=0;
 for(const [name,az,el]of [['rear',-1.9,.4],['oblique',-.8,.45],['front',2.1,.32],['shadow',-2.6,.55],['under',1.8,-.35],['top',.8,.83]]){
  frameAstraExteriorCamera(root,cam,az,el,'balanced');cam.updateProjectionMatrix();
  for(const {o,m}of source)o.material=maskMaterials.get(m.name);const mask=draw();for(const {o,m}of source){o.material=m;delete m.userData.stationExteriorMetal;}const before=draw();markStationExteriorMetal(hull);const after=draw();
  assert.deepEqual(before.depth,after.depth);assert.deepEqual(mask.depth,before.depth);assert.deepEqual(before.stats,after.stats);
  const material={};for(let i=0;i<after.data.length;i+=4){if(!mask.depth[i/4])continue;const id=(mask.data[i]<<16)|(mask.data[i+1]<<8)|mask.data[i+2],name=Object.keys(ids).find(n=>ids[n]===id);assert(name,id.toString(16));const changed=before.data[i]!==after.data[i]||before.data[i+1]!==after.data[i+1]||before.data[i+2]!==after.data[i+2]||before.data[i+3]!==after.data[i+3];
   if(name==='XH_Pearl_White_Metal'||name==='XH_Brushed_Silver'){nMetal++;if(changed)changedMetal++;}else{nNonmetal++;assert.equal(changed,false,name+' must stay exact');}
   const x=material[name]??={count:0,light:0};x.count++;x.light+=(after.data[i]+after.data[i+1]+after.data[i+2])/3;
  }console.log(name,Object.fromEntries(Object.entries(material).map(([n,x])=>[n,[x.count,Math.round(x.light/x.count*10)/10]])));
 }
 assert(nNonmetal>500);assert(nMetal>10000&&changedMetal>5000);console.log({exactNonmetalPixels:nNonmetal,changedOnlyNativeMetal:changedMetal});
 for(const q of source){assert.equal(q.o.geometry,q.g);assert.equal(q.o.material,q.m);assert.equal(q.g.attributes.normal,q.n);assert.equal(q.g.attributes.position,q.p);assert.equal(q.g.index,q.i);assert.deepEqual(q.m.color.toArray(),q.color);assert.equal(q.m.metalness,q.metal);assert.equal(q.m.roughness,q.rough);assert.equal(q.m.map,q.map);assert.equal(q.m.userData.stationExteriorMetal===true,q.m.name==='XH_Pearl_White_Metal'||q.m.name==='XH_Brushed_Silver');}
 for(const v of maskMaterials.values())v.dispose();
});
test('microfacet and exposure finite, night exactly old response, actual authored white/silver distinct',()=>{
 const base=new T.Color(),normal=new T.Vector3(),view=new T.Vector3(),sun=new T.Vector3(),half=new T.Vector3(),vcv=new T.Color(0xffffff);
 let seed=5;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);for(let i=0;i<500;i++){
  for(const v of [normal,view,sun])v.set(rnd()*2-1,rnd()*2-1,rnd()*2-1).normalize();if(normal.dot(view)<0)normal.negate();base.setRGB(.003+rnd()*.8,.003+rnd()*.8,.003+rnd()*.8);const rough=.1+rnd()*.9,metal=rnd(),old=[0,0,0],now=[0,0,0];cpuMaterialLight(old,base,normal,view,sun,rough,metal,0,false,false,half,vcv);cpuStationExteriorMetal(now,base,normal,view,sun,rough,metal,0,half,vcv);assert.deepEqual(old,now);cpuStationExteriorMetal(now,base,normal,view,sun,rough,metal,1,half,vcv);assert(now.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
 }
 normal.set(0,1,0);view.set(0,1,0);sun.set(0,.8,.6).normalize();const coated=[0,0,0],silver=[0,0,0];cpuStationExteriorMetal(coated,new T.Color(.76,.78,.80),normal,view,sun,.31,.55,1,half,vcv);cpuStationExteriorMetal(silver,new T.Color(.39,.41,.43),normal,view,sun,.32,.82,1,half,vcv);assert(coated.every((x,i)=>x>silver[i]*1.5));
});
