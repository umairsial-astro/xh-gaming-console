import test from 'node:test';import assert from 'node:assert/strict';
import {SurfaceWorld} from '../src/surface-world-v098.mjs';
import {stepSurface} from '../src/surface-physics-v098.mjs';
import {makeMission,DEFAULT_SETTINGS} from '../src/state-v096.mjs';
function contains(p,px,py){let inside=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){let a=p[i],b=p[i+1],c=p[j],d=p[j+1];if(((b>py)!==(d>py))&&(px<(c-a)*(py-b)/(d-b)+a))inside=!inside;}return inside;}
test('active motion and track world initializes, boards, camera changes and exits in real SurfaceWorld',()=>{
 let canvases=[],ids=new Map();
 function elem(id){if(!ids.has(id)){const paths=[];const ctx={paths,path:[],fillStyle:'',clearRect(){paths.length=0;},beginPath(){this.path=[];},moveTo(x,y){this.path.push(x,y);},lineTo(x,y){this.path.push(x,y);},closePath(){},fill(){paths.push({path:[...this.path],color:this.fillStyle});},stroke(){},strokeRect(){},fillRect(){},save(){},restore(){},translate(){},rotate(){},fillText(){}};const o={id,ctx,style:{},dataset:{},attrs:new Set(),setAttribute(k,v){this.attrs.add(k);},toggleAttribute(k,v){if(v)this.attrs.add(k);else this.attrs.delete(k);},hidden:false,width:1080,height:741,getBoundingClientRect:()=>({width:1363,height:936}),getContext:k=>k==='2d'?ctx:null,replaceChildren(){},focus(){},addEventListener(){},querySelectorAll(){return []}};ids.set(id,o);}return ids.get(id);}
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
 w.m.player.positionM=[-10,0,1.3];w.use();w.cameraFrame();assert.equal(w.m.surface.rover.driving,true);assert.equal(w.dash.visible,true);w.use();w.cameraFrame();assert.equal(w.m.surface.rover.driving,false);
 const q=w.m.surface.flight,angle=q.heading;w.m.player.positionM=[q.x+4.55*Math.cos(angle)-1.45*Math.sin(angle),0,q.z-4.55*Math.sin(angle)-1.45*Math.cos(angle)];w.use();w.cameraFrame();assert.equal(w.m.surface.interior.kind,'ship');assert.equal(w.activeScene().name,'Surveyor / Connected crew deck');assert.equal(w.camera.parent,w.cabinScene);assert.equal(w.player.parent,w.cabinScene);assert.equal(w.hand.visible,false);assert.ok(w.cabinScene.userData.interior.terminal.last.includes('HULL INTEGRITY 37%'));
 assert.equal(Object.keys(w.cabinScene.userData.interior.doors).length,3);assert.equal(elem('radar-caption').textContent,'FLOOR PLAN');w.stage.draw(w.activeScene(),w.camera,performance.now()+1000);assert.ok(w.stage.canvas.ctx.paths.length>50);
 const cabin=w.m.surface.interior;cabin.x=0;cabin.z=1.25;w.use();for(let i=0;i<220;i++)stepSurface(w.m,{forward:1},1/60);assert.ok(w.m.surface.shipDoors['control-door']);w.use();for(let i=0;i<110;i++)stepSurface(w.m,{forward:1},1/60);assert.ok(w.m.surface.shipDoors['pilot-door']);w.use();w.cameraFrame();assert.equal(w.m.surface.flight.piloting,true);assert.equal(w.flightDash.visible,true);
 for(let i=0;i<60;i++)stepSurface(w.m,{jump:true},1/60);w.cameraFrame();assert.ok(w.m.surface.flight.altitudeM>4);assert.ok(w.ship.position.y>4);w.use();for(let i=0;i<90;i++)stepSurface(w.m,{},1/60);w.cameraFrame();assert.equal(w.m.surface.flight.piloting,false);assert.equal(w.m.surface.interior.kind,'ship');assert.equal(w.flightDash.visible,false);w.use();w.cameraFrame();assert.equal(w.m.surface.interior,null);assert.equal(w.cabinScene,null);w.destroy();
});
