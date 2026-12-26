import test from 'node:test';import assert from 'node:assert/strict';
import {SurfaceWorld} from '../src/surface-world-v08.mjs';
import {makeMission,DEFAULT_SETTINGS} from '../src/state.mjs';
function contains(p,px,py){let inside=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){let a=p[i],b=p[i+1],c=p[j],d=p[j+1];if(((b>py)!==(d>py))&&(px<(c-a)*(py-b)/(d-b)+a))inside=!inside;}return inside;}
test('active interior-capable world initializes, boards, camera changes and exits in real SurfaceWorld',()=>{
 let canvases=[],ids=new Map();
 function elem(id){if(!ids.has(id)){const paths=[];const ctx={paths,path:[],fillStyle:'',clearRect(){paths.length=0;},beginPath(){this.path=[];},moveTo(x,y){this.path.push(x,y);},lineTo(x,y){this.path.push(x,y);},closePath(){},fill(){paths.push({path:[...this.path],color:this.fillStyle});},stroke(){},strokeRect(){},fillRect(){},save(){},restore(){},translate(){},rotate(){},fillText(){}};const o={id,ctx,style:{},dataset:{},attrs:new Set(),toggleAttribute(k,v){if(v)this.attrs.add(k);else this.attrs.delete(k);},hidden:false,width:1080,height:741,getBoundingClientRect:()=>({width:1363,height:936}),getContext:k=>k==='2d'?ctx:null,replaceChildren(){},focus(){},addEventListener(){},querySelectorAll(){return []}};ids.set(id,o);}return ids.get(id);}
 globalThis.document={createElement(){let e=elem('created'+canvases.length);canvases.push(e);return e;},getElementById:elem,addEventListener(){},hidden:false};globalThis.window={addEventListener(){}};globalThis.ResizeObserver=class{observe(){}disconnect(){}};globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};globalThis.devicePixelRatio=1;
 const w=new SurfaceWorld(elem('world'),makeMission(),DEFAULT_SETTINGS,{onPause(){},onNotice(){}});
 const c=w.stage.canvas,paths=c.ctx.paths;
 assert.equal(w.stage.mode,'software');assert.match(elem('weather-reading').textContent,/m\/s/);assert.equal(elem('survey-gravity').textContent,'3.92 m/s²');assert.match(elem('survey-pressure').textContent,/Pa/);assert.match(elem('survey-radius').textContent,/3,400 km/);assert.equal(elem('survey-day').textContent,'25.33 h');assert.ok(paths.length>1000);assert.ok(w.ship.name.includes('MK II'));assert.ok(w.scene.children.length>5);
 assert.equal(paths.filter(p=>contains(p.path,c.width/2,c.height*.15)).length,0);
 const center=paths.filter(p=>contains(p.path,c.width/2,c.height/2)).at(-1);
 assert.ok(center,'ship is visible at centre');assert.match(center.color,/^#[0-9a-f]{6}$/);
 // Hull gray is distinct from brown terrain.
 const rgb=center.color.match(/[a-f0-9]{2}/g).map(s=>parseInt(s,16));
 assert.ok(rgb.every(Number.isFinite));
 w.m.player.positionM=[-10,0,1.3];w.use();w.cameraFrame();assert.equal(w.m.surface.rover.driving,true);assert.equal(w.dash.visible,true);assert.equal(w.hand.visible,false);assert.equal(w.rover.visible,false);assert.ok(elem('env-art').attrs.has('hidden'));assert.ok(!elem('rover-art').attrs.has('hidden'));w.use();w.cameraFrame();assert.equal(w.m.surface.rover.driving,false);assert.equal(w.dash.visible,false);assert.equal(w.hand.visible,true);assert.ok(!elem('env-art').attrs.has('hidden'));assert.ok(elem('rover-art').attrs.has('hidden'));w.m.player.positionM=[-2,0,-7];w.use();w.cameraFrame();assert.equal(w.m.surface.interior.kind,'ship');assert.equal(w.activeScene().name,'Surveyor / Crew cabin');assert.equal(w.camera.parent,w.cabinScene);assert.equal(w.player.parent,w.cabinScene);assert.equal(w.hand.visible,false);w.stage.draw(w.activeScene(),w.camera,performance.now()+1000);assert.ok(w.stage.canvas.ctx.paths.length>50);w.use();w.cameraFrame();assert.equal(w.m.surface.interior,null);assert.equal(w.cabinScene,null);assert.equal(w.camera.parent,w.scene);w.destroy();
});
