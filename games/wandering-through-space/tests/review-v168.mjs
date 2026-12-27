const lowDetail=new URLSearchParams(location.search).get('quality')==='low';
import * as T from '../vendor/three/three.module.min.js';
import {loadAstraCarrierDeck,disposeAstraCarrierDeck,setAstraDoor} from '../src/astra-original-carrier-v116.mjs';
import {loadLionsharpHovercar,poseLionsharpHovercar} from '../src/lionsharp-hovercar-v102.mjs';
import {deckScene,clearDeck} from '../src/decks-art-v160.mjs';
import {poseToShip} from '../src/decks-state-v160.mjs';
import {createSpaceView} from '../src/space-view-v168.mjs';
import {PLANET_ASSET_IDS,loadPlanetModule,loadModel,releaseModel} from '../src/planetary-assets-v168.mjs';
import {terrainHeightfield} from '../src/planet-heightfield-v168.mjs';
import {canSurveySurface} from '../src/planet-surface-v168.mjs';
import {BODIES,positionKm} from '../src/cosmos-data-v160.mjs';

const $=id=>document.getElementById(id),canvas=$('review-canvas'),viewport=$('viewport');
const errors=[],keys=new Set(),camera=new T.PerspectiveCamera(60,1,.06,2000);
const control={mode:'orbit',target:new T.Vector3(),spherical:new T.Spherical(),yaw:0,pitch:0};
let renderer,current=null,contextLost=false,elapsed=0,last=performance.now(),frameCount=0,fpsTime=last;
const body=id=>BODIES.find(b=>b.id===id),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const shortURL=url=>String(url).startsWith('data:')?'embedded image':String(url).slice(0,220);
function report(message){
 const text=String(message?.stack||message?.message||message).slice(0,2600);
 errors.push(new Date().toLocaleTimeString()+' · '+text);if(errors.length>25)errors.shift();
 $('error-count').textContent=String(errors.length);$('error-log').dataset.empty='false';$('error-log').textContent=errors.join('\n\n');
}
window.addEventListener('error',event=>report(event.error||event.message));
window.addEventListener('unhandledrejection',event=>report(event.reason));
T.DefaultLoadingManager.onError=url=>report('Resource failed: '+shortURL(url));
$('clear-errors').addEventListener('click',()=>{errors.length=0;$('error-count').textContent='0';$('error-log').dataset.empty='true';$('error-log').textContent='No errors reported.';});
function status(session,message,state='loading'){if(current!==session)return;$('asset-status').textContent=message;$('asset-status').dataset.state=state;}
function resource(session,label,url){
 if(current!==session)return;const row=document.createElement('li'),link=document.createElement('a');link.textContent=label;link.href=url;link.target='_blank';link.rel='noopener';row.append(link);$('asset-list').append(row);
}
function own(session,dispose){if(session.disposed){dispose();return false;}session.disposers.push(dispose);return true;}
function dispose(session){if(!session||session.disposed)return;session.disposed=true;for(const cleanup of session.disposers.reverse())try{cleanup();}catch(error){report(error);}session.scene.clear();}
function lighting(scene,interior=false){
 scene.add(new T.HemisphereLight(0xffffff,0x777b80,interior?1.6:.8));
 const key=new T.DirectionalLight(0xffffff,interior?1.5:2.5);key.position.set(7,10,6);scene.add(key);
 if(interior)for(const [x,y,z]of [[-30,2.8,8.6],[-24,6,0],[-12,2.7,0],[2,2.8,0],[12,2.7,0]]){const light=new T.PointLight(0xffffff,32,14,2);light.position.set(x,y,z);scene.add(light);}
}
function neutralReflections(session){
 const width=64,height=32,pixels=new Uint8Array(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const u=x/width,v=y/height,panel=v>.13&&v<.32&&u%.25>.035&&u%.25<.20?.72:0;
  const grey=Math.min(255,Math.round((.16+.25*Math.max(0,Math.cos((v-.25)*Math.PI))**4+panel)*255));
  pixels.set([grey,grey,grey,255],(y*width+x)*4);
 }
 const map=new T.DataTexture(pixels,width,height);map.mapping=T.EquirectangularReflectionMapping;map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;
 session.scene.environment=map;own(session,()=>map.dispose());
}
function setPose(session,position,target,mode='orbit',speed=2.2){
 if(current!==session)return;camera.position.copy(position);control.target.copy(target);camera.lookAt(target);setMode(mode);$('move-speed').value=String(speed);
 session.home={position:position.clone(),target:target.clone(),mode,speed};
}
function setMode(mode){
 if(mode==='ground'&&!current?.field)mode='fly';control.mode=mode;$('camera-mode').value=mode;
 control.spherical.setFromVector3(camera.position.clone().sub(control.target));
 const euler=new T.Euler().setFromQuaternion(camera.quaternion,'YXZ');control.yaw=euler.y;control.pitch=euler.x;
 if(mode==='ground'){
  const field=current.field,y=field.heightAt(camera.position.x,camera.position.z);
  if(Number.isFinite(y))camera.position.y=y+1.68;else camera.position.set(field.start.x,field.start.y+1.68,field.start.z);
 }
}
function applyWireframe(){current?.scene.traverse(o=>{if(o.isMesh)for(const material of Array.isArray(o.material)?o.material:[o.material])if(material&&!material.isShaderMaterial)material.wireframe=$('wireframe').checked;});}
function orbitPose(){control.spherical.phi=clamp(control.spherical.phi,.025,Math.PI-.025);camera.position.copy(control.target).add(new T.Vector3().setFromSpherical(control.spherical));camera.lookAt(control.target);}
function updateControls(dt){
 if(!current)return;
 const h=k=>keys.has(k)?1:0,forward=h('KeyW')+h('ArrowUp')-h('KeyS')-h('ArrowDown'),right=h('KeyD')+h('ArrowRight')-h('KeyA')-h('ArrowLeft'),up=h('KeyE')-h('KeyQ');
 const speed=clamp(Number($('move-speed').value)||2.2,.05,1000000)*(keys.has('ShiftLeft')||keys.has('ShiftRight')?4:1);
 if(control.mode==='orbit'){
  control.spherical.theta-=right*dt;control.spherical.phi-=up*dt*.7;
  control.spherical.radius=clamp(control.spherical.radius*Math.exp(-forward*dt),.15,1e9);orbitPose();return;
 }
 camera.rotation.set(control.pitch,control.yaw,0,'YXZ');
 const fwd=camera.getWorldDirection(new T.Vector3()),side=new T.Vector3(1,0,0).applyQuaternion(camera.quaternion);
 if(control.mode==='ground'){fwd.y=0;fwd.normalize();side.y=0;side.normalize();}
 const motion=fwd.multiplyScalar(forward).addScaledVector(side,right);if(control.mode==='fly')motion.y+=up;
 if(motion.lengthSq()>1)motion.normalize();motion.multiplyScalar(speed*dt);
 if(control.mode==='fly')camera.position.add(motion);
 else if(motion.lengthSq()){
  const field=current.field,old=field.heightAt(camera.position.x,camera.position.z);
  const move=(x,z)=>{const floor=field.heightAt(x,z);if(Number.isFinite(floor)&&floor-old<Math.max(.32,motion.length()*1.5)){camera.position.set(x,floor+1.68,z);return true;}return false;};
  if(!move(camera.position.x+motion.x,camera.position.z+motion.z)){move(camera.position.x+motion.x,camera.position.z);move(camera.position.x,camera.position.z+motion.z);}
 }
}
let drag=null;
canvas.addEventListener('pointerdown',event=>{if(event.button!==0)return;canvas.focus({preventScroll:true});canvas.setPointerCapture(event.pointerId);drag={id:event.pointerId,x:event.clientX,y:event.clientY};});
canvas.addEventListener('pointermove',event=>{if(!drag||drag.id!==event.pointerId)return;const dx=event.clientX-drag.x,dy=event.clientY-drag.y;drag.x=event.clientX;drag.y=event.clientY;if(control.mode==='orbit'){control.spherical.theta-=dx*.006;control.spherical.phi-=dy*.006;}else{control.yaw-=dx*.003;control.pitch=clamp(control.pitch-dy*.003,-1.5,1.5);}});
for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,()=>{drag=null;});
canvas.addEventListener('wheel',event=>{if(control.mode!=='orbit')return;event.preventDefault();control.spherical.radius=clamp(control.spherical.radius*Math.exp(event.deltaY*.001),.15,1e9);},{passive:false});
canvas.addEventListener('keydown',event=>{if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(event.code)){event.preventDefault();keys.add(event.code);}});
window.addEventListener('keyup',event=>keys.delete(event.code));canvas.addEventListener('blur',()=>keys.clear());window.addEventListener('blur',()=>keys.clear());
document.addEventListener('visibilitychange',()=>{keys.clear();last=performance.now();});
$('camera-mode').addEventListener('change',event=>setMode(event.target.value));
$('home-view').addEventListener('click',()=>{if(current?.home){const h=current.home;setPose(current,h.position,h.target,h.mode,h.speed);}});
$('exposure').addEventListener('input',()=>{renderer.toneMappingExposure=Number($('exposure').value);$('exposure-value').textContent=renderer.toneMappingExposure.toFixed(2);});
$('wireframe').addEventListener('change',applyWireframe);
$('doors').addEventListener('change',()=>current?.doors?.($('doors').checked));

async function station(session,garage){
 lighting(session.scene,true);neutralReflections(session);status(session,'Loading production station, shell and interior…');
 const deck=await loadAstraCarrierDeck({software:lowDetail,dockedCraft:null});
 if(!own(session,()=>{releaseModel(deck.userData.stationV168?.hull);releaseModel(deck.userData.stationV168?.detail);disposeAstraCarrierDeck(deck);deck.removeFromParent();}))return;
 if(!deck.userData.stationV168)throw Error('Station loaded without the v168 Blender shell.');
 session.scene.add(deck);session.doors=open=>{for(const id of ['Hatch_1','Hatch_2','Hatch_3','Garage_Hatch'])setAstraDoor(deck,id,open?1:0);};
 resource(session,'Blender exterior shell',new URL(lowDetail?'../assets/station-v168/station-shell-low.glb':'../assets/station-v168/station-shell.glb',import.meta.url));resource(session,'Blender interior and garage detail',new URL('../assets/station-v168/station-interior-detail.glb',import.meta.url));
 if(garage){
  status(session,'Station ready; loading neutral hovercar…');
  const car=await loadLionsharpHovercar({software:lowDetail,neutralPalette:true});
  if(!own(session,()=>releaseModel(car)))return;
  poseLionsharpHovercar(car,{x:-30.2,y:0,z:9.2,yaw:-Math.PI/2});deck.add(car);
  resource(session,'Hovercar source and license',new URL('../licenses/lionsharp-hovercar-CC-BY-SA-4.0.txt',import.meta.url));
  setPose(session,new T.Vector3(-33.8,1.65,7.1),new T.Vector3(-28.5,1.1,9.2),'fly',2.2);
 }else{
  deck.updateMatrixWorld(true);const box=new T.Box3().setFromObject(deck.userData.stationV168.hull),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()),r=size.length()*.9;
  setPose(session,center.clone().add(new T.Vector3(.7,.55,1).normalize().multiplyScalar(r)),center,'orbit',12);
 }
 session.description=(garage?'Garage with parked native hovercar':'Blender exterior with black X HORIZON branding')+'\nPalette: '+deck.userData.stationV168.palette+'\n'+deck.userData.astra.triangles.toLocaleString()+' station triangles';
 $('doors').checked=garage;session.doors(garage);
}
async function corridor(session){
 const room=deckScene('corridor',0,0,true);if(!own(session,()=>clearDeck(room)))return;
 session.scene=room;const q=room.userData.metric,a=poseToShip(q,{x:0,z:-34}),b=poseToShip(q,{x:0,z:20});
 setPose(session,new T.Vector3(a.x,a.y+1.65,a.z),new T.Vector3(b.x,b.y+1.65,b.z),'fly',2.2);
 session.doors=open=>{for(const door of room.userData.doors)room.userData.open(door,open?1:0);};$('doors').checked=false;
 session.description='Production crew corridor A\nNeutral silver walls and white light strips\nCamera coordinates are physical ship metres';
 resource(session,'Production corridor scene module',new URL('../src/decks-art-v160.mjs',import.meta.url));
}
async function space(session,id){
 const target=body(id),sky=createSpaceView({scene:session.scene,camera,software:lowDetail,loadDefaults:false});own(session,()=>sky.dispose());
 camera.far=2000;camera.updateProjectionMatrix();session.space=true;
 const p=new T.Vector3(...positionKm(id)),sun=p.clone().multiplyScalar(-1).normalize(),offset=sun.multiplyScalar(target.radiusKm*(id==='saturn'?4.5:3.8));offset.y+=target.radiusKm*.65;
 setPose(session,offset,new T.Vector3(),'orbit',Math.max(25,target.radiusKm*.2));
 session.tick=(dt,t)=>{
  const epoch=session.epoch+($('animate').checked?t*1000:0),center=positionKm(id,epoch),observer=center.map((n,i)=>n+camera.position.getComponent(i));
  const sample=sky.update({observerKm:observer,unixMs:epoch,starVisibility:.82}).find(s=>s.id===id);
  session.dynamic=target.name+' · altitude '+sample.altitudeKm.toLocaleString('en',{maximumFractionDigits:1})+' km · angular radius '+(sample.angularRadiusRad*180/Math.PI).toFixed(3)+'°\n'+new Date(epoch).toISOString();
  if(sky.error&&sky.error!==session.skyError){session.skyError=sky.error;report(sky.error);}
  const error=session.scene.userData.catalogueSky?.error;if(error&&error!==session.starError){session.starError=error;report(error);}
 };
 status(session,'Loading 10 profile maps and celestial shaders…');
 for(const planet of PLANET_ASSET_IDS){
  const {profile:p}=await loadPlanetModule(planet);if(session.disposed)return;
  await sky.setPlanetAssets({[planet]:{map:p.globeTextureUrl,cloudMap:planet==='venus'?undefined:p.cloudTextureUrl,ringMap:p.ringTextureUrl,profile:p,cloudOpacity:.65,cloudWindMps:planet==='earth'?12:planet==='mars'?20:0,source:p.provenance||p.sources}});
  resource(session,p.name+' orbital map',p.globeTextureUrl);
  if(sky.error&&!session.skyError){session.skyError=sky.error;report(sky.error);}
 }
 session.description='Production space-view shader / '+target.name+'\n10 shared profile maps; physical directions and angular size\nApproximate orbital positions; fixed catalogue stars';
 if(sky.error)throw Error(sky.error);
}
async function planet(session,id,terrain){
 const module=await loadPlanetModule(id),p=module.profile,url=terrain?p.terrainUrl:p.globeUrl;
 if(!url)throw Error(p.name+' has no solid local terrain. Choose its globe or space view.');
 status(session,'Loading '+p.name+(terrain?' terrain':' globe')+' GLB…');
 const root=await loadModel(url);if(!own(session,()=>releaseModel(root)))return;
 resource(session,p.name+(terrain?' terrain GLB':' globe GLB'),url);resource(session,'Shared profile module',new URL('../src/planetary/'+id+'.mjs',import.meta.url));
 if(!terrain&&p.globeTextureUrl)resource(session,'Orbital texture',p.globeTextureUrl);
 if(terrain){
  root.updateMatrixWorld(true);const box=new T.Box3().setFromObject(root),c=box.getCenter(new T.Vector3());root.position.sub(new T.Vector3(c.x,box.min.y,c.z));root.updateMatrixWorld(true);
  session.field=terrainHeightfield(root,176);session.scene.add(root);
  const colors={mercury:0,moon:0,pluto:0x030508,mars:0x91735e,venus:0x9a824d,earth:0x7fadc5},sky=new T.Color(colors[id]);session.scene.background=sky;
  const sun=new T.DirectionalLight(id==='venus'?0xffe5b5:0xfff5e5,id==='venus'?.65:2.6);sun.position.set(-.55,.7,.35).normalize().multiplyScalar(500);session.scene.add(sun,new T.HemisphereLight(id==='earth'?0xc0d9ec:0xe7d8ca,0x17191c,['moon','mercury'].includes(id)?.1:id==='venus'?.8:.45));
  const field=session.field,a=new T.Vector3(field.start.x,field.start.y+1.68,field.start.z),look=a.clone().add(new T.Vector3(0,-.2,-12));
  setPose(session,a,look,'ground',2.2);camera.far=Math.max(1000,field.size.length()*3);camera.updateProjectionMatrix();
  let finite=0;for(const y of field.grid)if(Number.isFinite(y))finite++;
  session.description=p.name+' terrain · '+field.size.toArray().map(n=>n.toFixed(1)).join(' × ')+' m\nWalkable height samples '+(100*finite/field.grid.length).toFixed(1)+'%\nWater/non-collision geometry excluded from walking floor';
 }else{
  lighting(session.scene);const axis=new T.Group();axis.rotation.z=(body(id).tiltDeg||0)*Math.PI/180;axis.add(root);session.scene.add(axis);axis.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(axis),c=box.getCenter(new T.Vector3()),r=box.getSize(new T.Vector3()).length()*.85;
  setPose(session,c.clone().add(new T.Vector3(.2,.3,1).normalize().multiplyScalar(r)),c,'orbit',1);
  session.tick=(dt,t)=>{if($('animate').checked){root.rotation.y=t*.12*Math.sign(body(id).siderealHours||1);module.updateVisual?.(root,t);}};
  session.description=p.name+' production GLB\n'+p.radiusKm.toLocaleString()+' km mean radius / normalized model\nNeutral inspection lighting';
 }
}
async function show(kind,id){
 const old=current,session={scene:new T.Scene(),disposers:[],disposed:false,epoch:Date.now(),description:'Loading…',dynamic:'',started:elapsed};current=session;dispose(old);keys.clear();
 session.scene.background=new T.Color(0x06080b);camera.near=.06;camera.far=2000;camera.fov=60;camera.updateProjectionMatrix();
 $('asset-list').replaceChildren();$('view-info').textContent='';$('caption').textContent='Loading '+(id||kind)+'…';$('doors').disabled=true;$('camera-mode').querySelector('[value=ground]').disabled=true;
 for(const button of document.querySelectorAll('[data-view]'))button.setAttribute('aria-pressed',String(button.dataset.view===kind&&(button.dataset.body||'')===(id||'')));
 status(session,'Loading '+(id||kind)+'…');
 try{
  if(kind==='station'||kind==='garage')await station(session,kind==='garage');
  else if(kind==='corridor')await corridor(session);
  else if(kind==='space')await space(session,id);
  else await planet(session,id,kind==='terrain');
  if(session.disposed)return;
  $('doors').disabled=!session.doors;$('speed-unit').textContent=session.space?'km/s':'m/s';$('camera-mode').querySelector('[value=ground]').disabled=!session.field;
  applyWireframe();renderer.compile(session.scene,camera);status(session,session.shaderError?'Loaded assets · shader compilation failed':'Ready · '+(id?body(id).name+' / '+kind:kind),session.shaderError?'error':'ready');$('view-info').textContent=session.description;
 }catch(error){if(!session.disposed){report(error);status(session,'Failed · '+error.message,'error');session.description='View could not finish loading. See diagnostics.';}}
}
for(const button of document.querySelectorAll('[data-view]'))button.addEventListener('click',()=>show(button.dataset.view,button.dataset.body));
for(const id of PLANET_ASSET_IDS){const option=document.createElement('option');option.value=id;option.textContent=body(id).name;if(id===PLANET_ASSET_IDS[0])$('body-select').replaceChildren();$('body-select').append(option);}
function syncSelection(){const solid=canSurveySurface($('body-select').value);$('asset-mode').querySelector('[value=terrain]').disabled=!solid;if(!solid)$('asset-mode').value='globe';$('surface-note').textContent=solid?'Solid world: local survey available.':'Atmosphere only: no solid landing surface.';}
$('body-select').addEventListener('change',syncSelection);syncSelection();
$('load-asset').addEventListener('click',()=>show($('asset-mode').value,$('body-select').value));
function resize(){const w=Math.max(1,viewport.clientWidth),h=Math.max(1,viewport.clientHeight);renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
function frame(now){
 requestAnimationFrame(frame);const dt=Math.min(.06,Math.max(0,(now-last)/1000));last=now;if(contextLost||document.hidden||current?.renderError)return;elapsed+=dt;
 try{updateControls(dt);current?.tick?.(dt,elapsed-current.started);if(current)renderer.render(current.scene,camera);}catch(error){report(error);if(current){current.renderError=true;status(current,'Render error · see diagnostics','error');}}
 frameCount++;
 if(now-fpsTime>650){const fps=frameCount*1000/(now-fpsTime),info=renderer.info;frameCount=0;fpsTime=now;
  $('render-stats').textContent=fps.toFixed(1)+' FPS\n'+info.render.calls+' draw calls · '+info.render.triangles.toLocaleString()+' triangles\n'+info.memory.geometries+' geometries · '+info.memory.textures+' textures\n'+(info.programs?.length||0)+' shader programs\n'+canvas.width+' × '+canvas.height+' render pixels\nCamera '+camera.position.toArray().map(n=>n.toFixed(2)).join(', ');
  if(current)$('caption').textContent=(current.dynamic||current.description)+'\n'+control.mode.toUpperCase()+' · Drag view; click canvas for keyboard control';
 }
}
try{
 renderer=new T.WebGLRenderer({canvas,antialias:!lowDetail,alpha:false,powerPreference:'high-performance'});renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
 renderer.debug.checkShaderErrors=true;renderer.debug.onShaderError=(gl,program,vertex,fragment)=>{report('Shader link/compile error\n'+[gl.getProgramInfoLog(program),gl.getShaderInfoLog(vertex),gl.getShaderInfoLog(fragment)].filter(Boolean).join('\n'));if(current){current.shaderError=true;status(current,'Shader compilation failed · see diagnostics','error');}};
 const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
 $('renderer-info').textContent=gl.getParameter(gl.VERSION)+'\n'+(debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER))+'\nThree r'+T.REVISION+' · real WebGL renderer\nMaximum texture '+renderer.capabilities.maxTextureSize+' px';
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();contextLost=true;report('WebGL context lost.');status(current,'WebGL context lost','error');});
 canvas.addEventListener('webglcontextrestored',()=>{contextLost=false;report('WebGL context restored; select a scene again to repeat the inspection.');});
 new ResizeObserver(resize).observe(viewport);resize();requestAnimationFrame(frame);show('station');
}catch(error){report(error);$('asset-status').textContent='WebGL initialization failed';$('asset-status').dataset.state='error';$('caption').textContent='A real WebGL context is required. See diagnostics.';}
window.addEventListener('pagehide',()=>{dispose(current);renderer?.dispose();});
