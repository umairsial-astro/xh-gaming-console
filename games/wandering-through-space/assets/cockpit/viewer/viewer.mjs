import * as THREE from 'three';
import { GLTFLoader } from './vendor/GLTFLoader.js';

// Asset review only. No imports from game state, input handlers or persistence.
const $ = id => document.getElementById(id);
const ui = Object.fromEntries(['viewport','canvas','loading','load-title','load-detail','retry','lod','lod-badge','isolation','canopy','shell','lights','anchors','anchor','anchor-count','anchor-name','anchor-position','anchor-purpose','focus-anchor','anchor-tag','clip','clip-count','play','rest','scrub','clip-time','review-view','pilot-view','frame-view','view-label','interaction-hint','fullscreen','triangles','meshes','drawcalls','filesize','status'].map(id=>[id,$(id)]));
const fmt = value => new Intl.NumberFormat('en').format(value);
const clamp = THREE.MathUtils.clamp;
// Balance authored photometric cabin lights against this review's studio exposure.
// The source GLBs and their light intensities remain unchanged.
const REVIEW_CABIN_LIGHT_SCALE = .01;

if (location.protocol !== 'file:') boot();

function boot() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({canvas:ui.canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  } catch (error) {
    showError('WebGL could not start', 'A WebGL-capable browser is needed to review the GLB. The asset files and documentation remain available.');
    ui.retry.hidden=true;
    return;
  }
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.18;
  renderer.setClearColor(0x10151b,0);
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(46,1,.01,100);
  const hemi=new THREE.HemisphereLight(0xdce6ed,0x303842,1.5);scene.add(hemi);
  const key=new THREE.DirectionalLight(0xf8f9f6,2.7);key.position.set(3,7,1);scene.add(key);
  const fill=new THREE.DirectionalLight(0xadc9e0,.95);fill.position.set(-4,4,5);scene.add(fill);
  const rim=new THREE.DirectionalLight(0xf7eddd,1.5);rim.position.set(1,5,7);scene.add(rim);
  // Small original procedural light-card environment. No HDR download needed.
  const envScene=new THREE.Scene();envScene.background=new THREE.Color(0x323c46);
  const cards=[];
  for (const [p,s,r,c] of [ [[0,4,0],[5,3],[-Math.PI/2,0,0],0xf4f7fa], [[-4,0,0],[2,5],[0,Math.PI/2,0],0xa8c6d8], [[3,1,-4],[3,3],[0,0,0],0xf5ede1] ]) {
    const g=new THREE.PlaneGeometry(...s),m=new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide}),o=new THREE.Mesh(g,m);
    o.position.set(...p);o.rotation.set(...r);envScene.add(o);cards.push(o);
  }
  const pmrem=new THREE.PMREMGenerator(renderer);const envTarget=pmrem.fromScene(envScene,.04);scene.environment=envTarget.texture;pmrem.dispose();
  for(const o of cards){o.geometry.dispose();o.material.dispose();}
  const grid=new THREE.GridHelper(6,24,0x4c5b68,0x26323e);grid.position.set(-.65,1.88,3.25);grid.material.transparent=true;grid.material.opacity=.36;scene.add(grid);
  const markers=new THREE.Group();markers.visible=false;scene.add(markers);
  const markerGeometry=new THREE.SphereGeometry(.013,10,8);
  const markerMaterial=new THREE.MeshBasicMaterial({color:0xd0ecf4,depthTest:false,transparent:true,opacity:.9});
  const selectedMarkerMaterial=new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false});
  const loader=new GLTFLoader();
  let current=null,model=null,mixer=null,clips=[],action=null,playing=false,loadToken=0,request=null,dirty=true,disposed=false;
  let meshes=[],anchors=[],markerObjects=[],embeddedLights=[],fixtureMaterials=new Map(),selectedAnchor=null;
  let orbitTarget=new THREE.Vector3(-.65,2.7,3.35),radius=3.15,theta=Math.PI-.4,phi=1.12;
  let cameraMode='orbit',pilotPosition=new THREE.Vector3(-.65,3.22,3.24),pilotYaw=0,pilotPitch=-.08;
  let firstLoad=true,lastFrame=performance.now(),loadingLOD=0;
  const dimensions=new THREE.Vector2(1,1),raycaster=new THREE.Raycaster();
  const pointers=new Map();let pointerTravel=0,pointerStart=null;

  function applyCamera(){
    if(cameraMode==='pilot'){
      camera.position.copy(pilotPosition);camera.lookAt(pilotPosition.clone().add(new THREE.Vector3(Math.sin(pilotYaw)*Math.cos(pilotPitch),Math.sin(pilotPitch),Math.cos(pilotYaw)*Math.cos(pilotPitch))));
    } else {
      camera.position.copy(orbitTarget).add(new THREE.Vector3(radius*Math.sin(phi)*Math.sin(theta),radius*Math.cos(phi),radius*Math.sin(phi)*Math.cos(theta)));
      camera.lookAt(orbitTarget);
    }
    camera.updateMatrixWorld();dirty=true;
  }
  function setCameraMode(mode){
    cameraMode=mode;camera.fov=mode==='pilot'?64:46;camera.updateProjectionMatrix();
    ui['pilot-view'].classList.toggle('active',mode==='pilot');ui['review-view'].classList.toggle('active',mode!=='pilot');
    ui['view-label'].textContent=mode==='pilot'?'PILOT EYE / FORWARD +Z':'ASSEMBLY REVIEW';
    ui['interaction-hint'].textContent=mode==='pilot'?'Drag to look · Scroll to adjust field of view':'Drag to orbit · Shift/right-drag to pan · Scroll to zoom';
    grid.visible=mode!=='pilot';applyCamera();
  }
  function frameAll(){
    if(model){const box=new THREE.Box3().setFromObject(model);box.getCenter(orbitTarget);const size=box.getSize(new THREE.Vector3());radius=Math.max(size.length()*.99,2.1);}
    theta=Math.PI-.4;phi=1.1;setCameraMode('orbit');
  }
  function resize(){
    const rect=ui.viewport.getBoundingClientRect();dimensions.set(Math.max(1,rect.width),Math.max(1,rect.height));
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,matchMedia('(max-width:780px)').matches?1.5:2));
    renderer.setSize(dimensions.x,dimensions.y,false);camera.aspect=dimensions.x/dimensions.y;camera.updateProjectionMatrix();dirty=true;
  }
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(ui.viewport);resize();applyCamera();

  function hierarchyName(o){let text=o.name||'',p=o.parent;for(let i=0;p&&i<4;i++,p=p.parent)text+=' '+(p.name||'');return text;}
  function classify(o){
    const name=hierarchyName(o);const materialNames=(Array.isArray(o.material)?o.material:[o.material]).map(m=>m?.name||'').join(' ');
    const category=o.userData.preview_category;
    const canopy=category?category==='canopy':/canopy|glaz|window|glass/i.test(name+' '+materialNames);
    const seating=category?category==='seating':/seat|harness|cushion|headrest|backrest/i.test(name);
    const control=category?category==='controls'||category==='dashboard':/control|switch|knob|grip|trigger|lever|button|pedal|display|screen|monitor|instrument/i.test(name);
    const shell=category?category==='structure':/liner|ceiling|bulkhead|sidewall|floor|deck.?panel|shell|structure|frame|rail/i.test(name)&&!seating&&!control;
    return {canopy,seating,control,shell,originalVisible:o.visible};
  }
  function applyVisibility(){
    const isolate=ui.isolation.value;
    for(const o of meshes){const c=o.userData.previewClass;let visible=c.originalVisible;
      if(!ui.canopy.checked&&c.canopy)visible=false;
      if(!ui.shell.checked&&c.shell)visible=false;
      if(isolate==='controls'&&!c.control)visible=false;
      if(isolate==='seating'&&!c.seating)visible=false;
      if(isolate==='structure'&&(c.control||c.seating))visible=false;
      o.visible=visible;
    }
    markers.visible=ui.anchors.checked;dirty=true;
  }
  function applyLights(){
    for(const l of embeddedLights)l.intensity=ui.lights.checked?l.userData.previewIntensity:0;
    for(const [m,intensity] of fixtureMaterials)m.emissiveIntensity=ui.lights.checked?intensity:0;
    dirty=true;
  }
  function refreshAnchor(){
    selectedAnchor=anchors[Number(ui.anchor.value)]||null;
    if(!selectedAnchor){ui['anchor-name'].textContent='No anchor selected';ui['anchor-position'].textContent='X —   Y —   Z —';return;}
    const p=selectedAnchor.getWorldPosition(new THREE.Vector3());
    ui['anchor-name'].textContent=selectedAnchor.name;
    ui['anchor-position'].textContent=`X ${p.x.toFixed(3)}   Y ${p.y.toFixed(3)}   Z ${p.z.toFixed(3)} m`;
    const u=selectedAnchor.userData||{};
    ui['anchor-purpose'].textContent=String(u.purpose||u.role||u.description||u.anchor_kind||u.interaction||u.anchor_type||'Named asset attachment. Position is in hull-root metres.');
    for(const marker of markerObjects)marker.material=marker.userData.anchorNode===selectedAnchor?selectedMarkerMaterial:markerMaterial;
    dirty=true;
  }
  function updateMarkers(){
    // Coordinates stay accurate after scrubbing/restoring a clip, even when the
    // attachment markers are hidden. World matrices are current before this call.
    if(selectedAnchor)refreshAnchor();
    for(const marker of markerObjects){marker.position.copy(marker.userData.anchorNode.getWorldPosition(new THREE.Vector3()));}
    if(!ui.anchors.checked||!selectedAnchor){ui['anchor-tag'].hidden=true;return;}
    const world=selectedAnchor.getWorldPosition(new THREE.Vector3());const p=world.clone().project(camera);
    const inFront=world.clone().sub(camera.position).dot(camera.getWorldDirection(new THREE.Vector3()))>0;
    ui['anchor-tag'].hidden=!inFront||Math.abs(p.x)>1||Math.abs(p.y)>1||p.z>1;
    ui['anchor-tag'].style.left=`${(p.x*.5+.5)*dimensions.x}px`;ui['anchor-tag'].style.top=`${(-p.y*.5+.5)*dimensions.y}px`;
    ui['anchor-tag'].textContent=selectedAnchor.name;
  }
  function updateMotionUI(){const duration=action?.getClip().duration||0,time=action?.time||0;ui['clip-time'].textContent=`${time.toFixed(2)} / ${duration.toFixed(2)} s`;ui.scrub.value=String(duration?Math.round(time/duration*1000):0);ui.play.textContent=playing?'Pause':'Play once';}
  function selectClip(){
    playing=false;mixer?.stopAllAction();action=null;
    const clip=clips[Number(ui.clip.value)];
    if(mixer&&clip){action=mixer.clipAction(clip);action.reset();action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.play();action.paused=true;mixer.update(0);}
    updateMotionUI();dirty=true;
  }
  function clearModel(){
    playing=false;action=null;clips=[];mixer?.stopAllAction();if(model)mixer?.uncacheRoot(model);mixer=null;
    if(model)scene.remove(model);if(current)disposeGLTF(current);current=null;model=null;meshes=[];anchors=[];embeddedLights=[];fixtureMaterials.clear();selectedAnchor=null;
    markers.clear();markerObjects=[];
    for(const id of ['clip','anchor']){ui[id].replaceChildren(new Option('Loading…',''));ui[id].disabled=true;}
    for(const id of ['play','rest','scrub','focus-anchor'])ui[id].disabled=true;
    for(const id of ['clip-count','anchor-count'])ui[id].textContent='0';
    ui['anchor-tag'].hidden=true;ui['anchor-name'].textContent='No anchor selected';ui['anchor-position'].textContent='X —   Y —   Z —';updateMotionUI();dirty=true;
  }
  async function loadLOD(value){
    const token=++loadToken;request?.abort();request=new AbortController();const signal=request.signal;loadingLOD=Number(value);
    clearModel();ui.loading.hidden=false;ui.loading.classList.remove('error');ui.retry.hidden=true;ui['load-title'].textContent=`Loading LOD ${loadingLOD}`;ui['load-detail'].textContent='Reading local GLB geometry, textures and motion…';ui['lod-badge'].textContent=`LOD ${loadingLOD}`;
    const url=new URL(`../models/surveyor-cockpit-lod${loadingLOD}.glb`,import.meta.url);
    try{
      const response=await fetch(url,{signal,cache:'force-cache'});if(!response.ok)throw new Error(`GLB request returned HTTP ${response.status}.`);
      const buffer=await response.arrayBuffer();if(signal.aborted||token!==loadToken||disposed)return;
      ui['load-detail'].textContent='Decoding the selected LOD…';
      const gltf=await loader.parseAsync(buffer,new URL('../models/',import.meta.url).href);
      if(signal.aborted||token!==loadToken||disposed){disposeGLTF(gltf);return;}
      current=gltf;model=gltf.scene;scene.add(model);model.updateMatrixWorld(true);clips=gltf.animations||[];mixer=new THREE.AnimationMixer(model);
      let triangleCount=0;
      model.traverse(o=>{
        if(o.isMesh){o.userData.previewClass=classify(o);meshes.push(o);triangleCount+=(o.geometry.index?.count||o.geometry.attributes.position?.count||0)/3*(o.isInstancedMesh?o.count:1);
          const materials=Array.isArray(o.material)?o.material:[o.material];for(const m of materials){if(/emissive.white|interior.?light|lamp.?emission/i.test(m?.name||'')&&!fixtureMaterials.has(m))fixtureMaterials.set(m,m.emissiveIntensity??1);}
        }
        if(o.isLight){o.userData.previewSourceIntensity=o.intensity;o.userData.previewIntensity=o.intensity*REVIEW_CABIN_LIGHT_SCALE;embeddedLights.push(o);}
        if(/^ANCHOR[_\s.-]/i.test(o.name)||o.userData?.asset_role==='anchor'||o.userData?.is_anchor||o.userData?.anchor===true)anchors.push(o);
      });
      anchors.sort((a,b)=>a.name.localeCompare(b.name));
      const eye=model.getObjectByName('ANCHOR_PilotEye')||anchors.find(o=>/pilot.*eye|eye.*pilot/i.test(o.name));
      pilotPosition=eye?eye.getWorldPosition(new THREE.Vector3()):new THREE.Vector3(-.65,3.22,3.24);
      ui.clip.replaceChildren(...(clips.length?clips.map((c,i)=>new Option(c.name||`Clip ${i+1}`,String(i))):[new Option('No animation clips','')]));
      ui.clip.disabled=!clips.length;ui['clip-count'].textContent=String(clips.length);for(const id of ['play','rest','scrub'])ui[id].disabled=!clips.length;
      ui.anchor.replaceChildren(...(anchors.length?anchors.map((a,i)=>new Option(a.name,String(i))):[new Option('No named anchors','')]));
      ui.anchor.disabled=!anchors.length;ui['anchor-count'].textContent=String(anchors.length);ui['focus-anchor'].disabled=!anchors.length;
      for(const node of anchors){const marker=new THREE.Mesh(markerGeometry,markerMaterial);marker.userData.anchorNode=node;marker.renderOrder=20;markers.add(marker);markerObjects.push(marker);}
      ui.triangles.textContent=fmt(Math.round(triangleCount));ui.meshes.textContent=fmt(meshes.length);ui.filesize.textContent=`${(buffer.byteLength/1048576).toFixed(2)} MiB`;
      ui.status.textContent=`LOD ${loadingLOD} loaded · ${clips.length} clips · ${anchors.length} named anchors · Preview only`;
      if(firstLoad){frameAll();firstLoad=false;}else applyCamera();
      applyVisibility();applyLights();refreshAnchor();selectClip();ui.loading.hidden=true;dirty=true;
    }catch(error){if(signal.aborted||token!==loadToken||disposed)return;showError('The cockpit could not load',`${error.message} Serve the repository root over HTTP and confirm this branch's models folder is present.`);ui.status.textContent='Asset load failed; retry is available.';}
  }

  // Minimal bounded review-camera controls; independent from game controls.
  function pan(dx,dy){if(cameraMode==='pilot')return;camera.updateMatrixWorld();const scale=radius*2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/dimensions.y;orbitTarget.addScaledVector(new THREE.Vector3().setFromMatrixColumn(camera.matrix,0),-dx*scale).addScaledVector(new THREE.Vector3().setFromMatrixColumn(camera.matrix,1),dy*scale);}
  function rotate(dx,dy){if(cameraMode==='pilot'){pilotYaw-=dx*.004;pilotPitch=clamp(pilotPitch+dy*.004,-1.15,1.15);}else{theta-=dx*.006;phi=clamp(phi-dy*.006,.08,Math.PI-.08);}}
  function zoom(delta){if(cameraMode==='pilot'){camera.fov=clamp(camera.fov+delta*.035,35,85);camera.updateProjectionMatrix();}else radius=clamp(radius*Math.exp(delta*.001),.2,18);}
  ui.canvas.addEventListener('pointerdown',e=>{ui.canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,button:e.button});pointerStart={x:e.clientX,y:e.clientY};pointerTravel=0;});
  ui.canvas.addEventListener('pointermove',e=>{const old=pointers.get(e.pointerId);if(!old)return;
    const dx=e.clientX-old.x,dy=e.clientY-old.y;pointerTravel+=Math.hypot(dx,dy);
    if(pointers.size===2){const other=[...pointers.entries()].find(([id])=>id!==e.pointerId)?.[1];if(other){const before=Math.hypot(old.x-other.x,old.y-other.y),after=Math.hypot(e.clientX-other.x,e.clientY-other.y);zoom((before-after)*4);pan(dx*.5,dy*.5);}}
    else if(old.button===2||old.button===1||e.shiftKey)pan(dx,dy);else rotate(dx,dy);
    pointers.set(e.pointerId,{...old,x:e.clientX,y:e.clientY});applyCamera();
  });
  const endPointer=e=>{if(pointers.has(e.pointerId)&&pointerTravel<5&&pointerStart&&ui.anchors.checked){const rect=ui.canvas.getBoundingClientRect();raycaster.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);const hit=raycaster.intersectObjects(markerObjects,false)[0];if(hit){ui.anchor.value=String(anchors.indexOf(hit.object.userData.anchorNode));refreshAnchor();}}
    pointers.delete(e.pointerId);if(ui.canvas.hasPointerCapture(e.pointerId))ui.canvas.releasePointerCapture(e.pointerId);};
  ui.canvas.addEventListener('pointerup',endPointer);ui.canvas.addEventListener('pointercancel',e=>pointers.delete(e.pointerId));
  ui.canvas.addEventListener('contextmenu',e=>e.preventDefault());ui.canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY);applyCamera();},{passive:false});
  ui.canvas.addEventListener('keydown',e=>{const d={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key];if(d){e.preventDefault();rotate(...d);applyCamera();}if(e.key==='+'||e.key==='='){zoom(-80);applyCamera();}if(e.key==='-'){zoom(80);applyCamera();}});
  ui.lod.addEventListener('change',()=>loadLOD(ui.lod.value));ui.retry.addEventListener('click',()=>loadLOD(ui.lod.value));
  for(const id of ['isolation','canopy','shell','anchors'])ui[id].addEventListener('change',applyVisibility);
  ui.lights.addEventListener('change',applyLights);ui.anchor.addEventListener('change',refreshAnchor);
  ui['focus-anchor'].addEventListener('click',()=>{if(selectedAnchor){selectedAnchor.getWorldPosition(orbitTarget);radius=1.15;setCameraMode('orbit');}});
  ui['pilot-view'].addEventListener('click',()=>{pilotYaw=0;pilotPitch=-.08;setCameraMode('pilot');});ui['review-view'].addEventListener('click',frameAll);ui['frame-view'].addEventListener('click',frameAll);
  ui.clip.addEventListener('change',selectClip);
  ui.play.addEventListener('click',()=>{if(!action)selectClip();if(!action)return;if(playing){action.paused=true;playing=false;}else{action.reset().setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.play();action.paused=false;playing=true;}updateMotionUI();dirty=true;});
  ui.rest.addEventListener('click',()=>{playing=false;mixer?.stopAllAction();action=null;updateMotionUI();dirty=true;});
  ui.scrub.addEventListener('input',()=>{const progress=Number(ui.scrub.value)/1000;if(!action)selectClip();if(!action)return;playing=false;action.paused=true;action.enabled=true;action.time=progress*action.getClip().duration;mixer.update(0);updateMotionUI();dirty=true;});
  ui.fullscreen.addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await ui.viewport.requestFullscreen();}catch{ui.status.textContent='Fullscreen is unavailable in this browser context.';}});
  document.addEventListener('fullscreenchange',()=>{ui.fullscreen.textContent=document.fullscreenElement?'Exit fullscreen ↙':'Fullscreen ↗';resize();});
  document.addEventListener('visibilitychange',()=>{lastFrame=performance.now();dirty=true;});
  ui.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();showError('Graphics context interrupted','Reload the preview to restore the renderer. The GLB files are unaffected.');ui.retry.hidden=true;});
  ui.canvas.addEventListener('webglcontextrestored',()=>location.reload());
  function frame(now){if(disposed)return;const dt=Math.min((now-lastFrame)/1000,.05);lastFrame=now;if(!document.hidden&&(dirty||playing)){if(playing&&action){mixer.update(dt);if(action.time>=action.getClip().duration-.0001){playing=false;action.paused=true;}updateMotionUI();}model?.updateMatrixWorld(true);updateMarkers();renderer.render(scene,camera);ui.drawcalls.textContent=fmt(renderer.info.render.calls);dirty=false;}requestAnimationFrame(frame);}
  requestAnimationFrame(frame);loadLOD(0);
  window.addEventListener('pagehide',()=>{disposed=true;++loadToken;request?.abort();resizeObserver.disconnect();clearModel();markerGeometry.dispose();markerMaterial.dispose();selectedMarkerMaterial.dispose();grid.geometry.dispose();grid.material.dispose();envTarget.dispose();renderer.dispose();},{once:true});
  window.addEventListener('pageshow',event=>{if(event.persisted&&disposed)location.reload();});
}

function showError(title,detail){ui.loading.hidden=false;ui.loading.classList.add('error');ui['load-title'].textContent=title;ui['load-detail'].textContent=detail;ui.retry.hidden=false;}
function disposeGLTF(gltf){
  const geometries=new Set(),materials=new Set(),textures=new Set(),images=new Set();
  for(const root of gltf.scenes||[gltf.scene])root?.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)materials.add(m);});
  for(const m of materials)for(const value of Object.values(m))if(value?.isTexture)textures.add(value);
  for(const t of textures){if(t.image)images.add(t.image);t.dispose();}
  for(const im of images)if(typeof im.close==='function')im.close();
  for(const g of geometries)g.dispose();for(const m of materials)m.dispose();
}
