import './node-gltf-shim.mjs';
import assert from 'node:assert/strict';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {readFile} from 'node:fs/promises';
import * as T from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three-loader/GLTFLoader.js';
import {loadAstraCarrierDeck} from '../src/astra-original-carrier-v116.mjs';
import {loadLionsharpHovercar,poseLionsharpHovercar} from '../src/lionsharp-hovercar-v102.mjs';
import {STANCES} from '../src/stance-v096.mjs';
import {canWalkCarrier} from '../src/carrier-state-v124-dock.mjs';
const deck=await loadAstraCarrierDeck({software:true,sections:['control','transit','Hatch_3']});
const scene=new T.Scene();scene.add(deck);
for(const f of ['station-shell-low.glb','station-interior-detail.glb']){const b=await readFile(new URL('../assets/station-v168/'+f,import.meta.url));scene.add((await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene);}
const hover=await loadLionsharpHovercar({software:true});poseLionsharpHovercar(hover,{x:-30.2,y:0,z:9.2,yaw:-Math.PI/2});scene.add(hover);scene.updateMatrixWorld(true);
const bounds=new T.Box3().setFromObject(hover),opaque=[];scene.traverseVisible(o=>{if(o.isMesh&&o.parent!==hover&&o.material&&!o.material.transparent&&o.material.opacity===1)opaque.push(o);});
const s={doors:{Hatch_1:false,Hatch_2:false,Hatch_3:false,Garage_Hatch:false},doorProgress:{Hatch_1:0,Hatch_2:0,Hatch_3:0,Garage_Hatch:0},mode:'carrier',stairs:0};
const pts=[],eyes=[];
for(const x of [bounds.min.x,bounds.getCenter(new T.Vector3()).x,bounds.max.x])for(const y of [bounds.min.y+.02,bounds.getCenter(new T.Vector3()).y,bounds.max.y-.02])for(const z of [bounds.min.z,bounds.getCenter(new T.Vector3()).z,bounds.max.z])pts.push(new T.Vector3(x,y,z));
for(const x of [8,9.5,11.2,13,15.6])for(const z of [-2.6,-1.73,0,1.73,2.6])if(canWalkCarrier(s,x,z))for(const stance of ['stand','crouch','prone'])eyes.push(new T.Vector3(x,STANCES[stance].eyeM,z));
const ray=new T.Raycaster(),d=new T.Vector3();let hits=0,miss=[];for(const eye of eyes)for(const p of pts){d.subVectors(p,eye);const dist=d.length();ray.set(eye,d.normalize());ray.far=dist-.05;const hit=ray.intersectObjects(opaque,false)[0];if(hit)hits++;else miss.push([eye.toArray(),p.toArray()]);}
console.log({triangles:deck.userData.astra.triangles,opaque:opaque.length,eyes:eyes.length,rays:eyes.length*pts.length,hits,miss:miss.length,samples:miss.slice(0,5),bounds:[bounds.min.toArray(),bounds.max.toArray()]});

assert(eyes.length>=50);assert.equal(miss.length,0,'actual source bridge rays must not see parked Hovercar');
scene.userData.interiorActive=true;scene.userData.sunDirection=new T.Vector3(-.2,1,.4).normalize();
const W=480,H=330,cam=new T.PerspectiveCamera(69,W/H,.045,700),a={data:new Uint8ClampedArray(W*H*4)},b={data:new Uint8ClampedArray(W*H*4)},raster=new SoftwareRaster(),raster2=new SoftwareRaster();
let frameCount=0;
for(const stance of ['stand','crouch','prone'])for(const target of [new T.Vector3(18,1.65,-1.73),new T.Vector3(-15,1.65,0),bounds.getCenter(new T.Vector3()),new T.Vector3(11.2,1.65,6)]){
 cam.position.set(11.2,STANCES[stance].eyeM,-1.73);cam.lookAt(target);cam.updateMatrixWorld(true);
 hover.visible=true;scene.updateMatrixWorld(true);a.data.fill(0);const A=raster.draw(scene,cam,a,W,H);
 hover.visible=false;scene.updateMatrixWorld(true);b.data.fill(0);const B=raster2.draw(scene,cam,b,W,H);
 assert.deepEqual(a.data,b.data,'initial closed bridge source pixels');assert.deepEqual(raster.buffer.depth,raster2.buffer.depth,'initial closed bridge depth');assert(A.visible>0&&B.visible>0);frameCount++;
}
console.log('native actual closed bridge rendered byte/depth equality',frameCount,'FPP direction/stance frames with/without parked hovercar');
