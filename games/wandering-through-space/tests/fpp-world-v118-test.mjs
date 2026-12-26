import assert from 'node:assert/strict';
import {SurfaceWorld} from '../src/surface-world-fpp-v118.mjs';
import {loadUserAstronaut} from '../src/antropik-motion-v113.mjs';
import {makeMission,DEFAULT_SETTINGS} from '../src/state-v096.mjs';
let canvases=[],ids=new Map();
function elem(id){if(!ids.has(id)){const ctx={paths:[],path:[],fillStyle:'',clearRect(){},beginPath(){this.path=[];},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},strokeRect(){},fillRect(){},save(){},restore(){},translate(){},rotate(){},fillText(){},arc(){}};const o={id,ctx,style:{},dataset:{},attrs:new Map(),setAttribute(k,v){this.attrs.set(k,v);},toggleAttribute(){},hidden:false,width:1080,height:741,getBoundingClientRect:()=>({width:1280,height:720}),getContext:k=>k==='2d'?ctx:null,replaceChildren(){},focus(){},addEventListener(){},querySelectorAll(){return []}};ids.set(id,o);}return ids.get(id)}
globalThis.document={createElement(){let e=elem('created'+canvases.length);canvases.push(e);return e;},getElementById:elem,addEventListener(){},hidden:false};globalThis.window={addEventListener(){}};globalThis.ResizeObserver=class{observe(){}disconnect(){}};globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};globalThis.devicePixelRatio=1;
const w=new SurfaceWorld(elem('world'),makeMission(),{...DEFAULT_SETTINGS,camera:'first-person'},{onPause(){},onNotice(){}});
const a=await loadUserAstronaut({software:true});w.player.removeFromParent();w.player=a;w.scene.add(a);w.cameraFrame();assert(a.userData.astraFPP.active);assert(a.visible);assert.equal(w.camera.near,.016);assert(!w.hand.visible);
w.m.player.pitchRad=-1.2;for(let i=0;i<45;i++)w.cameraFrame();assert(a.userData.astraFPP.active);assert(a.userData.astraFPP.headAligned);
w.settings={...w.settings,camera:'third-person'};w.cameraFrame();assert(!a.userData.astraFPP.active);assert(a.userData.userRig.parts.find(p=>p.mesh.name==='_').mesh.material.transparent===false);assert.notEqual(w.camera.near,.016);
w.settings={...w.settings,camera:'first-person'};w.cameraFrame();assert(a.userData.astraFPP.active);
w.destroy();console.log('actual avatar source FPP view / down-look / TPP restored / destroy passed');
