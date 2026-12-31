import test from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {writeFile} from 'node:fs/promises';
import * as T from '../vendor/three/three.module.min.js';
import {fetchLocal} from '../tests/node-gltf-shim.mjs';
import {loadAstraCarrierDeck,disposeAstraCarrierDeck} from '../src/astra-original-carrier-v116.mjs';
import {createAstraPilotVisual,frameAstraPilotVisual,releaseAstraPilotVisual} from '../src/astra-pilot-art-v127.mjs';
import {makeMission,DEFAULT_SETTINGS} from '../src/state-mars-v119.mjs';import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {authorizeBridgePilot,syncVehicleOwner} from '../src/vehicle-control-owner-v127.mjs';import {beginAstraPilot,stepAstraPilot} from '../src/astra-pilot-state-v127.mjs';
import {frameStationWorld,stationFlight,stationStepSnapshot,finishStationStep,releaseStationWorld} from '../src/station-world-v168.mjs';
import {astraLightDriveStatus,clearAstraLightDrive} from '../src/astra-light-drive-v327.mjs';
import {astraLightStreakPerspective,astraLightStreakSegments,drawAstraLightStreaks,syncAstraLightStreaks,resetAstraLightStreaks} from '../src/astra-light-streak-v327.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {release} from '../src/navigation-flight-v160.mjs';
const {createCanvas,ImageData}=createRequire(import.meta.url)('@napi-rs/canvas');
const W=600,H=360,opaque=(d,k)=>[d[k],d[k+1],d[k+2],d[k+3]];
function near(a,b,e=1e-7){assert(Math.abs(a-b)<=e,`${a} != ${b}`);}
test('fast straight tapered perspective trails, stationary and reduced areas clear at native raster size',()=>{
 const canvas=createCanvas(W,H),ctx=canvas.getContext('2d'),focus={x:.16,y:-.06,protect:[-.68,-.32,.68,.32],bodyProtect:[[-1,-1,-.74,.10]]},t=1.234;
 const a=astraLightStreakSegments(W,H,.98,t,focus),b=astraLightStreakSegments(W,H,.98,t+.033,focus);
 assert(a.length>=20&&a.length<=72);assert(b.length>=20&&b.length<=72);
 // Every true segment centreline meets the camera projection focus exactly.
 const fx=(focus.x+1)*W/2,fy=(focus.y+1)*H/2;
 for(const s of a){near((s.x0-fx)*(s.y1-fy)-(s.y0-fy)*(s.x1-fx),0,1e-6);assert(s.cycles>2.8);assert(Math.hypot(s.nx,s.ny)<1.2);}
 // Track a deterministic lane across two actual 33 ms frames; it races
 // along the ray instead of lingering on a tangent or crawling around arcs.
 let moving=0;for(const p of a){const q=b.find(q=>Math.abs((p.x1-fx)*(q.y1-fy)-(p.y1-fy)*(q.x1-fx))<1e-6&&((q.x1-fx)*(p.x1-fx)+(q.y1-fy)*(p.y1-fy))>0);if(!q||q.life<p.life)continue;const delta=Math.hypot(q.x1-p.x1,q.y1-p.y1);if(delta>7)moving++;assert(Math.hypot(q.x1-fx,q.y1-fy)>Math.hypot(p.x1-fx,p.y1-fy));}
 assert(moving>=10);
 assert(drawAstraLightStreaks(ctx,W,H,.98,t,focus)>=20);const first=ctx.getImageData(0,0,W,H).data;let changed=0,center=0,protectedPixels=0;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const alpha=first[(y*W+x)*4+3];if(!alpha)continue;changed++;const u=2*(x+.5)/W-1,v=2*(y+.5)/H-1;if(Math.hypot(u,v)<.55)center++;if(u>=-.67&&u<=.67&&v>=-.31&&v<=.31||u>=-.99&&u<=-.75&&v>=-.99&&v<=.09)protectedPixels++;}
 assert(changed>700);assert.equal(center,0);assert.equal(protectedPixels,0);
 assert(drawAstraLightStreaks(ctx,W,H,.98,t+.033,focus)>=20);assert.notDeepEqual(ctx.getImageData(0,0,W,H).data,first);
 assert.equal(drawAstraLightStreaks(ctx,W,H,0,t+.066,focus),0);assert(ctx.getImageData(0,0,W,H).data.every(x=>x===0));
 const reverse=astraLightStreakSegments(W,H,1,t,{...focus,reverse:true});assert(reverse.length>10);for(const s of reverse)assert(Math.hypot(s.x1-fx,s.y1-fy)<Math.hypot(s.x0-fx,s.y0-fy));
 console.log({firstSegments:a.length,frame2Segments:b.length,moving,changed});
});
test('actual native Astra source default boost overlay: real accepted motion, projected source hull protected and reduced-motion gate',async()=>{
 const oldDocument=globalThis.document,oldWindow=globalThis.window,oldLoad=T.TextureLoader.prototype.load,oldFetch=globalThis.fetch;
 globalThis.fetch=fetchLocal;
 // The source loader's regular URLs use the genuine repository image bytes.
 T.TextureLoader.prototype.load=function(url,onLoad,_progress,onError){const t=new T.Texture();fetchLocal(url).then(r=>{if(!r.ok)throw Error('source fetch '+r.status);return r.blob();}).then(createImageBitmap).then(im=>{t.image=im;t.needsUpdate=true;onLoad?.(t);},e=>onError?.(e));return t;};
 const makeOverlay=()=>{const c=createCanvas(1,1);c.style={};c.attrs={};c.setAttribute=(k,v)=>c.attrs[k]=v;c.remove=()=>c.removed=true;return c;};
 const source=createCanvas(W,H),sourceCtx=source.getContext('2d'),overlays=[];
 const deck=await loadAstraCarrierDeck({software:true,replacementShell:true,sections:['shell','control','garage','dock','transit','crew','Garage_Hatch','Hatch_3'],deferCrewRooms:true});const m=makeMission('2026-12-31T12:00:00.000Z');m.pendingAstraStart=true;initializeAstraStart(m);assert(authorizeBridgePilot(m));assert(beginAstraPilot(m));
 const camera=new T.PerspectiveCamera(62,W/H,.00005,18000),world={m,settings:{...DEFAULT_SETTINGS,quality:'balanced',camera:'third-person',motionBlur:true,reducedMotion:false},software:true,camera,player:new T.Group(),hand:new T.Group(),dash:new T.Group(),flightDash:new T.Group(),_carrierView:{deck},stage:{host:{dataset:{},append(c){overlays.push(c);}},canvas:source,width:1363,height:818,lastDrawAt:1234},activeAstra(){return this.m.astraFlight.active&&syncVehicleOwner(this.m).owner==='astra-pilot';},activeScene(){return this._astraPilotVisual.space.scene;},frameDt:1/60,disposed:false,root:{hidden:false},onNotice(){}};
 const pilot=createAstraPilotVisual(world);world._astraPilotVisual=pilot;assert(pilot);
 function render(input={}){assert(frameAstraPilotVisual(pilot,world,world.stage.lastDrawAt,input));frameStationWorld(world);pilot.space.scene.updateMatrixWorld(true);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);}
 function tick(input,n){for(let i=0;i<n;i++){const prior=stationStepSnapshot(world);assert(stepAstraPilot(m,input,1/60));finishStationStep(world,prior,1/60,input,{lightDrive:true});}}
 function raster(){const data=new Uint8ClampedArray(W*H*4);for(let k=3;k<data.length;k+=4)data[k]=255;new SoftwareRaster().draw(pilot.space.scene,camera,{data,width:W,height:H},W,H);sourceCtx.putImageData(new ImageData(data,W,H),0,0);return data;}
 try{
  globalThis.document={hidden:false,createElement:makeOverlay};globalThis.window={matchMedia:()=>({matches:false})};
  render();
  // Give actual repository texture promises time to resolve before capturing
  // the source planetary background. The visual effect itself does not load it.
  const sourceView=world._stationSkyViews.get(pilot.space.scene);
  for(let i=0;i<120&&!sourceView.visualSource('mars')?.ready;i++){await new Promise(r=>setTimeout(r,8));render();}
  assert(sourceView.visualSource('mars')?.ready,'real Mars source raster resident before screenshot');
  assert.equal(syncAstraLightStreaks(world,1200),0);assert.equal(overlays.length,0);
  // Default native orbital launch, normal Shift input and actual bounded
  // accepted motion near Mars, not seeded fake status or camera.
  tick({sprint:true},60);world.stage.lastDrawAt=1450;render({sprint:true});const status=astraLightDriveStatus(m);assert(status?.strength>.025);const perspective=astraLightStreakPerspective(world);assert(perspective&&!perspective.hidden);
  const first=syncAstraLightStreaks(world,1400);assert(first>=8,'visible default exterior boost, not all masked');
  const overlay=overlays[0];assert(overlay&&overlay.style.opacity==='1');assert(overlay.width<=600&&overlay.height<=360);assert(!overlay.style.cssText.includes('filter'));
  console.log('default source boost',{strength:status.strength,segments:first,perspective,w:overlay.width,h:overlay.height});
  assert.equal(syncAstraLightStreaks(world,1450),0);const a=overlay.getContext('2d').getImageData(0,0,overlay.width,overlay.height).data;
  world.stage.lastDrawAt=1483;assert(syncAstraLightStreaks(world,1450)>0);const b=overlay.getContext('2d').getImageData(0,0,overlay.width,overlay.height).data;assert.notDeepEqual(a,b);
  world.settings.reducedMotion=true;world.stage.lastDrawAt=1516;assert.equal(syncAstraLightStreaks(world,1483),0);assert.equal(overlay.style.opacity,'0');world.settings.reducedMotion=false;
  globalThis.window.matchMedia=()=>({matches:true});assert.equal(syncAstraLightStreaks(world,1483),0);assert.equal(overlay.style.opacity,'0');globalThis.window.matchMedia=()=>({matches:false});
  // Ordinary boost center/hull unaffected by the overlay. Native software frame
  // and combined screenshot below use the loaded original hull and source sky.
  world.stage.lastDrawAt=1560;render({sprint:true});const visible=syncAstraLightStreaks(world,1516);assert(visible>=8);
  const real=raster(),composite=createCanvas(W,H),cc=composite.getContext('2d');cc.drawImage(source,0,0);cc.drawImage(overlay,0,0,W,H);const combined=cc.getImageData(0,0,W,H).data;
  const area=astraLightStreakPerspective(world).protect;let changed=0,hullChanged=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=(y*W+x)*4;if(real[k]!==combined[k]||real[k+1]!==combined[k+1]||real[k+2]!==combined[k+2]){changed++;const u=2*(x+.5)/W-1,v=2*(y+.5)/H-1;if(u>area[0]+.018&&u<area[2]-.018&&v>area[1]+.018&&v<area[3]-.018)hullChanged++;}}
  assert(changed>80);assert.equal(hullChanged,0);
  if(process.env.WTS_QA){await writeFile(process.env.WTS_QA+'/default-native-before.png',source.toBuffer('image/png'));await writeFile(process.env.WTS_QA+'/default-native-streak.png',composite.toBuffer('image/png'));}
  console.log({actualCompositePixels:changed,protectedHullChanged:hullChanged});
  // High accepted boost far from bodies retains the actual chase camera,
  // native source plume and far sky, still without overlay invasion of hull.
  const f=stationFlight(m);release(f);f.position=[1e10,1e10,1e10];f.yaw=0;f.pitch=0;clearAstraLightDrive(m);tick({sprint:true},180);assert(astraLightDriveStatus(m).strength>.99);world.stage.lastDrawAt=1800;render({sprint:true});const count=syncAstraLightStreaks(world,1560);assert(count>=12);
  raster();cc.clearRect(0,0,W,H);cc.drawImage(source,0,0);cc.drawImage(overlay,0,0,W,H);if(process.env.WTS_QA){await writeFile(process.env.WTS_QA+'/deep-native-before.png',source.toBuffer('image/png'));await writeFile(process.env.WTS_QA+'/deep-native-streak.png',composite.toBuffer('image/png'));}
  world.overlay='pause';assert.equal(syncAstraLightStreaks(world,1760),0);assert.equal(overlay.style.opacity,'0');world.overlay=null;clearAstraLightDrive(m);assert.equal(syncAstraLightStreaks(world,1760),0);assert.equal(overlay.style.opacity,'0');
 }finally{resetAstraLightStreaks(world,{dispose:true});releaseStationWorld(world);releaseAstraPilotVisual(pilot);disposeAstraCarrierDeck(deck);globalThis.document=oldDocument;globalThis.window=oldWindow;T.TextureLoader.prototype.load=oldLoad;globalThis.fetch=oldFetch;}
});
