import {gameFlightMeasurements} from './game-flight-measurements-v193.mjs';
import {gameBodyCenter,gameSourceShortLabel} from './game-celestial-reference-v177.mjs';
import {flightPlan,drawTrajectory,etaLabel,courseDisplayPaceLabel} from './flight-plan-v166.mjs';
import {BODIES} from './cosmos-data-v160.mjs';
import {validFlight} from './navigation-flight-v160.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three-loader/GLTFLoader.js';
import {astraPosition,astraStatus,astraManualTravelFactor,astraDriveGear} from './astra-pilot-state-v127.mjs';
import {astraLightDriveStatus} from './astra-light-drive-v327.mjs';
import {astraGroundChapter,groundLanded,groundPadAligned,groundCanAlign,groundCanLift,groundPadReturnCue} from './astra-ground-chapter-v226.mjs';
const url=new URL('../assets/astra-bridge/astra-status-console.glb',import.meta.url),ROOT_NAME='Astra native bridge status console',SIGN_NAME='Astra bridge source availability';let bytesPromise;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),finite=(n,d=0)=>Number.isFinite(n)?n:d;
function panel(parent,name,w,h,{horizontal=false}={}){if(typeof document==='undefined')return null;const c=document.createElement('canvas');c.width=512;c.height=256;const ctx=c.getContext('2d');if(!ctx)return null;const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;const material=new T.MeshBasicMaterial({name:'Live bridge display / '+name,map,color:0xffffff,side:T.FrontSide,toneMapped:false});const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material);mesh.name=name;mesh.position.z=.002;if(horizontal){mesh.rotation.x=-Math.PI/2;mesh.position.z=0;mesh.position.y=.002;}parent.add(mesh);return{mesh,ctx,map,key:''};}
export async function loadAstraBridgeConsole({fetchImpl=globalThis.fetch}={}){if(!bytesPromise)bytesPromise=fetchImpl(url.href).then(r=>{if(!r.ok)throw Error('Native bridge console unavailable');return r.arrayBuffer();}).catch(e=>{bytesPromise=null;throw e;});const gltf=await new GLTFLoader().parseAsync(await bytesPromise,''),root=gltf.scene.getObjectByName('ASTRA_BRIDGE_CONSOLE');if(!root)throw Error('Missing original bridge console');root.name=ROOT_NAME;let tris=0;root.traverse(o=>{if(o.isMesh){tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;o.castShadow=o.receiveShadow=true;}});
 const specs=[['MAIN',.91,.405],['DOCK',.52,.312],['CREW',.52,.312]],screens={};for(const [id,w,h] of specs){const a=root.getObjectByName('DISPLAY_'+id);if(!a)throw Error('Missing bridge display anchor '+id);screens[id]=panel(a,'Bridge live '+id,w,h);}
 const plaque=root.getObjectByName('LABEL_STATUS');if(plaque){const d=panel(plaque,'Navigation desk identification',.53,.045,{horizontal:true});if(d){d.ctx.fillStyle='#182426';d.ctx.fillRect(0,0,512,256);d.ctx.fillStyle='#e8efe8';d.ctx.font='bold 44px system-ui';d.ctx.textAlign='center';d.ctx.fillText('NAV 01   /   FLIGHT COMPUTER   ·   E',256,151,500);d.map.needsUpdate=true;}}
 const lamps={};for(const id of ['DOCK','AUTH','ACTIVE']){const a=root.getObjectByName('LAMP_'+id);if(!a)throw Error('Missing source annunciator '+id);let lens;a.traverse(o=>{if(o.isMesh&&/status trim teal|signal amber/i.test(o.material?.name))lens=o;});if(lens){lens.material=lens.material.clone();lamps[id]=lens;}}
 return {root,screens,lamps,tris,last:''};}
function statusSign(control,failed=false){let rec=control.userData.bridgeSign;if(!rec){if(typeof document==='undefined')return;const g=new T.Group();g.name=SIGN_NAME;g.position.set(12,1.38,2.86);g.rotation.y=Math.PI;control.add(g);const d=panel(g,'Native source availability only',.80,.25);if(!d){g.removeFromParent();return;}rec={group:g,...d};control.userData.bridgeSign=rec;}
 const g=rec.ctx;g.fillStyle='#122025';g.fillRect(0,0,512,256);g.fillStyle=failed?'#ebb67c':'#b3d7d1';g.font='bold 33px system-ui';g.fillText('ASTRA BRIDGE STATUS',15,56);g.font='bold 25px system-ui';g.fillText(failed?'SOURCE MODEL UNAVAILABLE':'SOURCE MODEL LOADING',15,115);g.fillStyle='#d8e4e0';g.font='23px system-ui';g.fillText(failed?'Retrying · actual pilot seat unchanged':'Actual pilot seat remains available',15,183,480);rec.map.needsUpdate=true;}
function disposeSign(control){const d=control.userData.bridgeSign;if(d){d.group.removeFromParent();d.mesh.geometry.dispose();d.mesh.material.dispose();d.map.dispose();control.userData.bridgeSign=null;}}
function disposeModel(rec){rec.root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}});}
export function attachAstraBridgeConsole(deck,rec){const s=deck?.userData.astra,control=s?.loaded.get('control');if(!s||s.disposed||!control||s.legacyBridgeDeskRemoved!==276)return false;control.add(rec.root);rec.root.position.set(12,0,2.3);rec.root.rotation.y=Math.PI;rec.root.updateMatrixWorld(true);deck.userData.bridgeConsole=rec;deck.userData.bridgeSourceState='ready';deck.userData.bridgeSourceError=null;disposeSign(control);return true;}
function draw(d,header,main,lines,{accent='#e6e6e8'}={}){if(!d?.ctx)return;const key=[header,main,...lines,accent].join('|');if(d.key===key)return;d.key=key;const g=d.ctx;g.fillStyle='#17191b';g.fillRect(0,0,512,256);g.strokeStyle='#686c70';g.lineWidth=3;g.strokeRect(6,6,500,244);g.fillStyle=accent;g.font='bold 29px system-ui';g.fillText(header,16,39,480);g.fillStyle='#f2f2f3';g.font='bold 45px monospace';g.fillText(main,16,101,480);g.font='bold 26px monospace';for(let i=0;i<Math.min(3,lines.length);i++){g.fillStyle=i===2?'#b7b9bc':'#dadbde';g.fillText(lines[i],16,144+i*41,480);}d.map.needsUpdate=true;}
function lamp(o,active,tint){if(!o)return;o.material.color.set(active?tint:0x34464a);o.material.emissive.set(active?tint:0);o.material.emissiveIntensity=active?.70:0;}
export function updateAstraBridgeConsole(deck,m){const rec=deck?.userData.bridgeConsole;if(!rec||!m)return false;const q=astraStatus(m),pos=astraPosition(m),v=m.carrierVisit,auth=m.vehicleControl?.bridgeAuthorized===true,docked=m.vehicleControl?.docked===true,active=q?.active===true,speed=q?Math.round(q.speedGameMps*3.6):0,mode=active?(q.boost?'BOOST':q.precision?'PRECISION':'CRUISE'):auth?'AUTHORIZED':'CREW MODE',energy=q?Math.round(q.energyPercent):null;
 // The optional Gale game chapter has its own local authoritative coordinates.
 // Never present the dormant orbital anchor, orbital pace or N shortcut here.
 const ground=astraGroundChapter(m);
 if(ground){
  const [x,z]=ground.offsetXZ,range=Math.hypot(x,z),heading=ground.heading*180/Math.PI,landed=groundLanded(m),aligned=groundPadAligned(ground),safe=groundCanLift(m),canAlign=groundCanAlign(m),ramp=Math.round(ground.ramp*100),pads=Math.round(ground.pads*100);
  const num=n=>Number(n.toFixed(1)).toFixed(1),signed=n=>(n<-.05?'':'+' )+num(Math.abs(n)<.05?0:n);
  const phase=landed?'LANDED':ground.aligning?'ALIGNING':aligned?'PAD ALIGNED':canAlign?'ALIGN AVAILABLE':'RETURN TO PAD';
  const action=!safe?'RAMP / HATCH INTERLOCK':landed?'W LIFT / E EXIT':ground.aligning?'INPUT CANCELS ALIGN':aligned?'S TO LAND':canAlign?'E TO ALIGN':(groundPadReturnCue(ground)?.label||'PAD X0 Z0').toUpperCase();
  const mainLines=['X '+signed(x)+' / Z '+signed(z)+' M','PAD '+num(range)+' M / HDG '+signed(heading)+'°',phase+' / PADS '+pads+'%'];
  const dockLines=['RAMP '+ramp+'% / '+(ground.hatchOpen?'HATCH OPEN':'HATCH CLOSED'),safe?'LIFT INTERLOCK CLEAR':'LIFT INTERLOCK ACTIVE',ground.outside?'CREW OUTSIDE':'SURVEYOR '+(docked?'DOCKED':'NOT DOCKED')];
  const crewLines=['CREW '+Math.round(m.player?.healthPercent||0)+'%  O2 '+Math.round(m.player?.oxygenPercent||0)+'%',active?'W/S LIFT · A/D TURN':'E · PILOT STATION',active?action:'LOCAL GALE CHAPTER'];
  const key=['GALE',ground.liftM.toFixed(2),...mainLines,...dockLines,...crewLines,auth,active,docked].join('|');if(rec.last===key)return true;rec.last=key;
  draw(rec.screens.MAIN,'GALE / LOCAL GAME FRAME','LIFT '+ground.liftM.toFixed(2)+' M',mainLines,{accent:'#e6e6e8'});
  draw(rec.screens.DOCK,'GALE / REAR ACCESS',ground.hatchOpen?'HATCH OPEN':safe?'SECURED':'INTERLOCK',dockLines,{accent:safe?'#e6e6e8':'#ffca8c'});
  draw(rec.screens.CREW,'GALE / AUTHORITY',active?'MANUAL':auth?'AUTHORIZED':'STANDBY',crewLines,{accent:auth?'#dddddf':'#bdbfc1'});
  lamp(rec.lamps.DOCK,docked,0xf1f1f1);lamp(rec.lamps.AUTH,auth,0xc8c8ca);lamp(rec.lamps.ACTIVE,active,0xffffff);
  deck.userData.bridgeTelemetry={context:'gale-local-game',offsetXZ:ground.offsetXZ.slice(),liftM:ground.liftM,headingDeg:heading,rangeM:range,pads,ramp,phase,interlockClear:safe,docked,authorized:auth,active};
  return true;
 }
 const f=m.astraNavigation;
 // Keep the completed course on the physical display while station keeping.
 // Phase and distance also invalidate a frozen route clock on arrival or restore.
 const valid=validFlight(f,id=>BODIES.find(b=>b.id===id)),nav=!!(f?.route||f?.lock)&&valid;
 const measured=valid?gameFlightMeasurements(f):null,worldSpeed=measured?.speed??null,travel=active&&!f?.route?astraManualTravelFactor(m):1,gear=active&&!f?.route?astraDriveGear(m):1,light=active&&!f?.route?astraLightDriveStatus(m):null;
 const fmtKm=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:3});
 const navKey=nav?[f.target,f.lock||'',f.phase,Math.floor((f.route?.t||0)*4),Math.round(f.coveredKm||0),f.speed||0,f.warp||1].join('/') : '';
 const key=[navKey,travel,gear,light?.requested,light?.limited,light?.accepted,measured?.xyz?.map(n=>n.toFixed(3)).join('/'),worldSpeed?.toFixed(6),pos.map(Math.round).join('/'),speed,mode,energy,auth,docked,Math.round((v?.hatch||0)*100),Math.round((v?.stairs||0)*100),Math.round(m.player?.healthPercent||0),Math.round(m.player?.oxygenPercent||0)].join('|');if(rec.last===key)return true;rec.last=key;
 if(light?.accepted>0&&measured?.xyz)draw(rec.screens.MAIN,light.requested?(light.limited?'BOOST · CLEARANCE LIMITED':'FICTIONAL NEAR-LIGHT BOOST'):'BOOST · DECELERATING',fmtKm(worldSpeed)+' GAME KM/S',['FLOWN '+fmtKm(measured.covered)+' KM','SHIFT · HOLD TO BOOST','RELEASE SHIFT · SLOW']);
 else if(gear>1&&measured?.xyz)draw(rec.screens.MAIN,'FICTIONAL DRIVE ×'+gear.toLocaleString('en-US'),fmtKm(worldSpeed)+' GAME KM/S',['FLOWN '+fmtKm(measured.covered)+' KM','ARROWS / SPACE · MOVE','+ / − · DRIVE GEAR']);
 else if(travel>1&&measured?.xyz)draw(rec.screens.MAIN,'FICTIONAL GAME TRAVEL ×'+travel.toLocaleString('en-US'),fmtKm(worldSpeed)+' KM/S',['FLOWN '+fmtKm(measured.covered)+' KM','SPACE / SHIFT / V · MOVE','C · LOCAL PRECISION']);
 else if(nav&&rec.screens.MAIN?.ctx?.drawImage){
  const body=BODIES.find(b=>b.id===f.target),plan=flightPlan(f,body,gameBodyCenter(f,body.id));
  if(!rec.plot){
   const c=document.createElement('canvas');c.width=480;c.height=90;
   rec.plot=c.getContext('2d');
  }
  const d=rec.screens.MAIN,g=d.ctx;
  d.key='';g.fillStyle='#151719';g.fillRect(0,0,512,256);
  g.fillStyle='#e6e6e8';g.font='bold 22px monospace';
  g.fillText((active?'NAV 01 · N':'NAV 01 · E')+' / '+gameSourceShortLabel(f,body.id),14,26,480);
  g.fillStyle='#ffffff';g.font='bold 27px monospace';
  g.fillText(body.name.toUpperCase()+'   ETA '+etaLabel(plan.etaSeconds),14,58,480);
  if(rec.plot?.canvas){drawTrajectory(rec.plot,plan,{physicalDisplay:true});g.drawImage(rec.plot.canvas,16,70);}
  g.fillStyle='#e4e6e8';g.font='bold 27px monospace';
  g.fillText('FLOWN '+fmtKm(plan.coveredKm)+' KM · '+fmtKm(worldSpeed)+(measured.compressedCourse?' GAME KM/S':' KM/S'),14,196,480);
  g.fillText(measured.compressedCourse?'FICTIONAL COMPRESSED / '+courseDisplayPaceLabel(f,body.id,plan):String(f.phase||(f.lock?'Station keeping':'Course')).toUpperCase()+'  /  '+courseDisplayPaceLabel(f,body.id,plan),14,235,480);
  d.map.needsUpdate=true;
 }else if(measured?.xyz)draw(rec.screens.MAIN,active?'NAV 01 · GAME FRAME KM / N':'NAV 01 · GAME FRAME KM / E',fmtKm(worldSpeed)+' KM/S',measured.xyz.map((n,i)=>'XYZ'[i]+' '+fmtKm(n)+' KM'));
 else draw(rec.screens.MAIN,active?'OPEN NAV 01  ·  TAP / N':'NAV 01  ·  USE DESK / E',speed+' KM/H',['X '+Math.round(pos[0])+' m  Y '+Math.round(pos[1])+' m','Z '+Math.round(pos[2])+' m  '+mode,energy===null?'ENERGY — / PILOT NOT ACTIVE':'ENERGY '+energy+'%']);
 draw(rec.screens.DOCK,'SURVEYOR / DOCK',docked?'DOCKED':'NOT DOCKED',['HATCH '+Math.round((v?.hatch||0)*100)+'%','STEPS '+Math.round((v?.stairs||0)*100)+'%','RETURN ANCHOR PRESERVED']);
 draw(rec.screens.CREW,'BRIDGE / AUTHORITY',active?'MANUAL':auth?'AUTHORIZED':'STANDBY',['CREW '+Math.round(m.player?.healthPercent||0)+'%  O2 '+Math.round(m.player?.oxygenPercent||0)+'%',active?'W/S · A/D · SPACE/SHIFT':auth?'PILOT STATION ACTIVE':'PILOT SEAT OPPOSITE',active?'N · FLIGHT COMPUTER':'E · OPEN NAVIGATION'],{accent:auth?'#dddddf':'#bdbfc1'});
 lamp(rec.lamps.DOCK,docked,0xf1f1f1);lamp(rec.lamps.AUTH,auth,0xc8c8ca);lamp(rec.lamps.ACTIVE,active,0xffffff);
 deck.userData.bridgeTelemetry={positionM:pos.map(Math.round),speedGameKmh:speed,energyPercent:energy,mode,docked,authorized:auth,active};return true;}
export function syncAstraBridgeConsole(deck,m,{near=false,fetchImpl=globalThis.fetch,clock=performance.now(),isDisposed=()=>false}={}){const s=deck?.userData.astra,control=s?.loaded.get('control');if(!control||s.disposed||isDisposed())return null;if(deck.userData.bridgeConsole){updateAstraBridgeConsole(deck,m);return deck.userData.bridgeConsole;}if(!near||deck.userData.bridgePending||clock<(deck.userData.bridgeRetryAt||0))return null;
 const failed=!!deck.userData.bridgeSourceError;statusSign(control,failed);deck.userData.bridgeSourceState=failed?'retrying':'loading';const p=loadAstraBridgeConsole({fetchImpl}).then(rec=>{if(isDisposed()||!attachAstraBridgeConsole(deck,rec)){disposeModel(rec);return false;}updateAstraBridgeConsole(deck,m);return true;}).catch(e=>{bytesPromise=null;if(!s.disposed&&!isDisposed()){deck.userData.bridgeSourceError=String(e?.message||e);deck.userData.bridgeSourceState='unavailable';deck.userData.bridgeRetryAt=performance.now()+12000;statusSign(control,true);}return false;}).finally(()=>{deck.userData.bridgePending=null;});deck.userData.bridgePending=p;return p;}
export const BRIDGE_CONSOLE_NAME=ROOT_NAME,BRIDGE_SIGN_NAME=SIGN_NAME;
