import test from 'node:test';import assert from 'node:assert/strict';
import {SurfaceWorld} from '../src/surface-world-manual-v117-dock.mjs';
import {stepSurface} from '../src/surface-physics-machinery-v117.mjs';
import {makeMission,DEFAULT_SETTINGS} from '../src/state-v096.mjs';
function contains(p,px,py){let inside=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){let a=p[i],b=p[i+1],c=p[j],d=p[j+1];if(((b>py)!==(d>py))&&(px<(c-a)*(py-b)/(d-b)+a))inside=!inside;}return inside;}
test('native machinery shell and useful readings in actual world',async()=>{
 let canvases=[],ids=new Map();
 function elem(id){if(!ids.has(id)){const paths=[];const ctx={paths,path:[],fillStyle:'',clearRect(){paths.length=0;},beginPath(){this.path=[];},moveTo(x,y){this.path.push(x,y);},lineTo(x,y){this.path.push(x,y);},closePath(){},fill(){paths.push({path:[...this.path],color:this.fillStyle});},stroke(){},strokeRect(){},fillRect(){},save(){},restore(){},translate(){},rotate(){},fillText(){},rect(){},clip(){},arc(){},textAlign:'',font:''};const o={id,ctx,style:{},dataset:{},attrs:new Set(),setAttribute(k,v){this.attrs.add(k);},toggleAttribute(k,v){if(v)this.attrs.add(k);else this.attrs.delete(k);},hidden:false,width:1080,height:741,getBoundingClientRect:()=>({width:1363,height:936}),getContext:k=>k==='2d'?ctx:null,replaceChildren(...x){this.children=x},append(...x){(this.children??=[]).push(...x)},focus(){},addEventListener(){},querySelectorAll(){return []}};ids.set(id,o);}return ids.get(id);}
 globalThis.document={createElement(){let e=elem('created'+canvases.length);canvases.push(e);return e;},getElementById:elem,addEventListener(){},hidden:false};globalThis.window={addEventListener(){}};globalThis.ResizeObserver=class{observe(){}disconnect(){}};globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};globalThis.devicePixelRatio=1;

 const w=new SurfaceWorld(elem('world'),makeMission(),DEFAULT_SETTINGS,{onPause(){},onNotice(){}});
 const m=w.m,s=m.surface,p=m.player;
 p.positionM=[4,0,-4];w.use();p.positionM=[13,0,-12];w.use();
 for(let i=0;i<100&&!w.hab.userData.asset;i++)await new Promise(r=>setTimeout(r,25));
 assert(w.hab.userData.asset,'native loaded');assert.equal(w.hab.parent,w.scene);assert.equal(w.hab.position.x,47);
 const same=w.hab,asset=same.userData.asset;assert.equal(asset.parent,same);assert.equal(asset.userData.astraHabitat.triangles,61881);
 w.use();for(let i=0;i<64;i++)stepSurface(m,{},1/60);p.yawRad=-Math.PI/2;
 for(let i=0;i<120&&!s.interior;i++)stepSurface(m,{forward:1},1/60);w.cameraFrame();w.updateHUD();
 assert.equal(s.interior.kind,'hab');assert.equal(w.cabinScene,same);assert.equal(w.camera.parent,same);assert.equal(w.player.parent,same);assert.equal(asset.parent,same);assert.equal(w.activeScene(),w.scene);
 assert.match(elem('coordinates').textContent,/Airlock/);
 for(let i=0;i<120&&!w.hab.userData.machineRoom;i++)await new Promise(r=>setTimeout(r,25));assert.equal(w.hab.userData.machineRoom.children.length,8);assert.equal(w.hab.userData.machineRoom.parent,w.hab);w.cameraFrame();assert(w.hab.userData.machineRoom.children.find(c=>c.userData.machine.id==='life_support').userData.lines[1].endsWith(' h'));
 const old={...s.interior};s.interior.x=-11.12;s.interior.z=-1.443998;w.cameraFrame();w.updateHUD();assert.match(elem('interaction-text').textContent,/Environmental station/);w.use();assert.equal(w.overlay,'inventory');assert(elem('inventory-items').children.some(c=>c.className?.includes('machine-controls')));w.toggle(null);Object.assign(s.interior,old);
w.map(elem('large-map'),true);w.stage.draw(w.activeScene(),w.camera,performance.now()+1000);
 p.yawRad=Math.PI/2;for(let i=0;i<120&&s.interior;i++)stepSurface(m,{forward:1},1/60);w.cameraFrame();
 assert.equal(s.interior,null);assert.equal(w.cabinScene,null);assert.equal(w.camera.parent,w.scene);assert.equal(w.hab,same);assert.equal(asset.parent,same);w.destroy();
});
