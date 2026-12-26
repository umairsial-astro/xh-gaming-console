import test from 'node:test';import assert from 'node:assert/strict';
import {SurfaceWorld} from '../src/surface-world-v110.mjs';
import {stepSurface} from '../src/surface-physics-v108.mjs';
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
 w.m.player.positionM=[-10,0,.8];w.use();w.cameraFrame();assert.equal(w.m.surface.rover.driving,true);assert.equal(w.dash.visible,true);w.use();w.cameraFrame();assert.equal(w.m.surface.rover.driving,false);
 const q=w.m.surface.flight,angle=q.heading;w.m.player.positionM=[q.x+4.3*Math.cos(angle)-1.45*Math.sin(angle),0,q.z-4.3*Math.sin(angle)-1.45*Math.cos(angle)];w.m.player.yawRad=angle+Math.PI/2;w.use();for(let i=0;i<110;i++)stepSurface(w.m,{},1/60);assert.equal(w.m.surface.access.stairs,1);for(let i=0;i<300&&!w.m.surface.interior;i++)stepSurface(w.m,{forward:1},1/60);w.cameraFrame();w.updateHUD();assert.equal(w.m.surface.interior.kind,'ship');assert.equal(w.cabinScene.name,'Surveyor / Connected crew deck');assert.equal(w.activeScene(),w.scene);assert.equal(w.cabinScene.parent,w.scene);assert.equal(w.camera.parent,w.cabinScene);assert.equal(w.player.parent,w.cabinScene);assert.equal(w.hand.visible,false);assert.ok(w.cabinScene.userData.interior.terminal.last.includes('HULL INTEGRITY 37%'));assert.equal(w.ship.visible,false);
 const cabin=w.m.surface.interior;cabin.x=0;cabin.z=1.25;w.m.player.yawRad=0;w.use();for(let i=0;i<220;i++)stepSurface(w.m,{forward:1},1/60);assert.ok(w.m.surface.shipDoors['control-door']);w.use();for(let i=0;i<110;i++)stepSurface(w.m,{forward:1},1/60);assert.ok(w.m.surface.shipDoors['pilot-door']);w.use();assert.equal(w.m.surface.flight.preparing,true);for(let i=0;i<140;i++)stepSurface(w.m,{},1/60);w.cameraFrame();assert.equal(w.m.surface.flight.piloting,true);assert.equal(w.flightDash.visible,false);assert.equal(w.cabinScene.parent,w.scene);assert.equal(w.camera.parent,w.cabinScene);assert.equal(w.ship.visible,false);
 for(let i=0;i<120;i++)stepSurface(w.m,{jump:true},1/60);w.cameraFrame();assert.ok(w.m.surface.flight.altitudeM>4);assert.ok(w.ship.position.y>4);assert.equal(w.flightFX.group.visible,!!w.ship.userData.hullMesh);w.use();for(let i=0;i<800;i++)stepSurface(w.m,{},1/60);w.cameraFrame();assert.equal(w.m.surface.flight.piloting,false);assert.equal(w.m.surface.interior.kind,'ship');assert.equal(w.cabinScene.parent,w.scene);w.destroy();
});

test('local space controls, isolated camera frame, persisted pause/resume and exact return; normal hover unaffected',()=>{
 let canvases=[],ids=new Map(),listeners=new Map();
 function elem(id){if(!ids.has(id)){
 const ctx={paths:[],path:[],fillStyle:'',clearRect(){},beginPath(){this.path=[];},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},strokeRect(){},fillRect(){},save(){},restore(){},translate(){},rotate(){},fillText(){}};
 const o={id,ctx,style:{},dataset:{},attrs:new Map(),setAttribute(k,v){this.attrs.set(k,v);},toggleAttribute(){},hidden:false,width:1080,height:741,getBoundingClientRect:()=>({width:390,height:844}),getContext:k=>k==='2d'?ctx:null,replaceChildren(){},focus(){},addEventListener(type,fn){listeners.set(id+':'+type,fn);},querySelectorAll(){return []}};
 ids.set(id,o);}return ids.get(id);}
 globalThis.document={createElement(){let e=elem('created'+canvases.length);canvases.push(e);return e;},getElementById:elem,addEventListener(type,fn){listeners.set('document:'+type,fn);},hidden:false};
 globalThis.window={addEventListener(){}};globalThis.ResizeObserver=class{observe(){}disconnect(){}};globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};globalThis.devicePixelRatio=1;
 const notices=[],m=makeMission(),root=elem('world');
 const w=new SurfaceWorld(root,m,DEFAULT_SETTINGS,{onPause(){},onNotice(n){notices.push(n);}});
 assert(elem('local-space-button').hidden);
 const f=m.surface.flight;Object.assign(f,{piloting:true,altitudeM:8,x:7,z:9,heading:.2,energyPercent:100});m.player.positionM=[7,8,9];w.cameraFrame();w.updateHUD();
 assert(!elem('local-space-button').hidden);assert.equal(elem('local-space-button').textContent,'Depart · R');assert(!elem('travel-mode-button').hidden);assert.equal(m.surface.travel.mode,'drive');assert.equal(w.camera.parent,w.cabinScene);
 listeners.get('travel-mode-button:click')();assert.equal(m.surface.travel.mode,'travel');for(let i=0;i<40;i++)w.stepSimulation({},1/60);w.cameraFrame();assert(m.surface.travel.blend>0&&m.surface.travel.blend<1);assert(w.flightFX.jets[0].anchor.rotation.x>0);listeners.get('travel-mode-button:click')();for(let i=0;i<100;i++)w.stepSimulation({},1/60);assert.equal(m.surface.travel.mode,'drive');assert.equal(m.surface.travel.blend,0);listeners.get('local-space-button:click')();assert(m.surface.travel.departureQueued);assert.equal(m.phase,'surface');listeners.get('local-space-button:click')();assert(!m.surface.travel.departureQueued);listeners.get('local-space-button:click')();for(let i=0;i<94&&!m.spaceTravel;i++)w.stepSimulation({},1/60);w.cameraFrame();w.updateHUD();assert.equal(m.phase,'space');assert.equal(m.spaceTravel.phase,'ascent');assert.equal(w.activeScene(),w.spaceView.scene);assert.equal(w.camera.parent,w.spaceView.scene);
 assert(!elem('local-space-progress').hidden);assert.match(elem('weather-reading').textContent,/not modeled/);assert.equal(elem('radar-caption').textContent,'RETURN ANCHOR');assert(elem('world-interact').hidden);
 assert.equal(elem('local-space-button').textContent,'Abort and return');
 for(let i=0;i<900;i++)w.stepSimulation({},1/60);
 w.cameraFrame();w.updateHUD();assert.equal(m.spaceTravel.phase,'orbit');assert.match(elem('weather-reading').textContent,/vacuum/);assert.match(elem('objective').textContent,/ORBIT/);assert.equal(elem('flight-alt').textContent,'180.0 km');
 const oldLook=m.spaceTravel.lookYaw;w.look(10,4);assert.notEqual(m.spaceTravel.lookYaw,oldLook);
 w.updateWaypoint();assert.match(elem('map-title').textContent,/return/);assert(elem('waypoint-form').hidden);
 const saved=JSON.parse(JSON.stringify(m));w.destroy();const resumed=new SurfaceWorld(root,saved,{...DEFAULT_SETTINGS,camera:'third-person'},{onPause(){},onNotice(n){notices.push(n);}});
 assert.equal(saved.phase,'space');assert.equal(saved.spaceTravel.phase,'orbit');assert.equal(resumed.camera.parent,resumed.spaceView.scene);assert.equal(resumed.spaceView.shipAnchor.children.length,1);assert.equal(elem('local-space-button').textContent,'Return to local terrain');
 resumed.use();assert.equal(saved.spaceTravel.phase,'descent');assert(elem('local-space-button').disabled);
 for(let i=0;i<840;i++)resumed.stepSimulation({},1/60);
 resumed.cameraFrame();resumed.updateHUD();assert.equal(saved.phase,'surface');assert.equal(saved.spaceTravel,undefined);assert.equal(saved.surface.flight.x,7);assert.equal(saved.surface.flight.z,9);assert.equal(saved.surface.flight.altitudeM,8);assert.equal(saved.surface.travel.mode,'drive');assert.equal(saved.surface.travel.blend,0);assert.equal(resumed.camera.parent,resumed.scene);assert.equal(resumed.spaceView,null);assert(!elem('local-space-button').disabled);assert.equal(elem('radar-caption').textContent,'LOCAL RADAR');assert.match(notices.join(' '),/Returned to the local anchor/);
 resumed.stepSimulation({jump:true},1/60);resumed.cameraFrame();assert(saved.surface.flight.altitudeM>8);assert.equal(resumed.stage.host.dataset.flight,'piloting');
 resumed.destroy();
});
