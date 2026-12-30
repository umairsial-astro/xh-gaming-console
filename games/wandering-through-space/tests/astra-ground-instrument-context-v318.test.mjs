import '../qa/node-gltf-shim.mjs';
import {fetchLocal} from '../qa/node-gltf-shim.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {loadAstraBridgeConsole,updateAstraBridgeConsole} from '../src/astra-bridge-console-v143.mjs';
import {makeMission,saveSlot,loadSlot} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {authorizeBridgePilot,syncVehicleOwner} from '../src/vehicle-control-owner-v127.mjs';
import {beginAstraPilot,stopAstraPilot} from '../src/astra-pilot-state-v127.mjs';
import {groundLanded,groundCanAlign,beginGroundPadAlign,stepAstraGroundChapter} from '../src/astra-ground-chapter-v226.mjs';
import {toggleGroundHatch,updateGroundHatch} from '../src/astra-ground-crew-v226.mjs';
import {stepCarrierVisit} from '../src/carrier-state-v124-dock.mjs';
import {stationFlight} from '../src/station-world-v168.mjs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const make=ground=>initializeAstraStart({...makeMission('2026-12-28T15:00:00.000Z'),pendingAstraStart:true,...(ground?{pendingAstraGroundStart:true}:{})});

test('actual source displays follow local landed lift, return, interlock, alignment and restored mission; orbital charts remain separate',async()=>{
 const prior=globalThis.document;
 globalThis.document={createElement:()=>{const c=createCanvas(1,1);Object.defineProperty(c,'data',{value:undefined});return c;}};
 try{
  const rec=await loadAstraBridgeConsole({fetchImpl:fetchLocal}),deck={userData:{bridgeConsole:rec}},texts={};
  for(const [name,d] of Object.entries(rec.screens)){
   assert.equal(d.ctx.canvas.width,512);assert.equal(d.ctx.canvas.height,256);assert(d.mesh.parent.name==='DISPLAY_'+name);
   const oldText=d.ctx.fillText.bind(d.ctx),oldRect=d.ctx.fillRect.bind(d.ctx);
   texts[name]=[];
   d.ctx.fillRect=(...args)=>{texts[name].length=0;return oldRect(...args);};
   d.ctx.fillText=(text,...args)=>{texts[name].push(String(text));return oldText(text,...args);};
  }
  const all=()=>Object.values(texts).flat().join('\n'),m=make(true),q=m.astraGroundChapter;
  const update=(state=m)=>{const json=JSON.stringify(state);assert(updateAstraBridgeConsole(deck,state));assert.equal(JSON.stringify(state),json,'display is observational only');};
  update();assert.match(all(),/LIFT 0.00 M/);assert.match(all(),/LANDED \/ PADS 100%/);assert.match(all(),/LIFT INTERLOCK CLEAR/);assert.match(all(),/STANDBY/);assert.doesNotMatch(all(),/120300|KM\/H|FLIGHT COMPUTER|OPEN NAV|SHIFT/);
  assert(authorizeBridgePilot(m));assert(beginAstraPilot(m));assert.equal(syncVehicleOwner(m).owner,'astra-pilot');
  const DT=1/60,tick=(input,n)=>{for(let i=0;i<n;i++)assert(stepAstraGroundChapter(m,input,DT,{authorized:true}));};
  update();assert.match(all(),/W LIFT \/ E EXIT/);
  tick({forward:1},219);tick({jump:true},151);tick({right:1},66);update();
  assert.match(all(),/LIFT 14.60 M/);assert.match(all(),/X \+15.1 \/ Z \+0.0 M/);assert.match(all(),/PAD 15.1 M \/ HDG -44.1°/);assert.match(all(),/RETURN TO PAD \/ PADS 0%/);assert.match(all(),/PAD X0 Z0 \/ HDG 0°/);assert.doesNotMatch(all(),/KM\/H|120300|SHIFT|FLIGHT COMPUTER/);
  assert.deepEqual(deck.userData.bridgeTelemetry.offsetXZ,q.offsetXZ);assert.equal(deck.userData.bridgeTelemetry.liftM,q.liftM);
  if(process.env.WTS_GALE_QA_DIR)for(const [name,d] of Object.entries(rec.screens))writeFileSync(process.env.WTS_GALE_QA_DIR+'/gale-console-'+name+'.png',d.ctx.canvas.toBuffer('image/png'));
  const key=rec.last,versions=Object.values(rec.screens).map(d=>d.map.version);tick({},30);update();assert.equal(rec.last,key);assert.deepEqual(Object.values(rec.screens).map(d=>d.map.version),versions,'unchanged hold does not redraw textures');
  const mem=new Map(),storage={getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v)};
  assert(saveSlot(storage,1,m).ok);const restored=loadSlot(storage,1).mission;update(restored);assert.match(all(),/LIFT 14.60 M/);assert.match(all(),/RETURN TO PAD/);assert.deepEqual(restored.astraGroundChapter.offsetXZ,q.offsetXZ);
  // Actual game motion only, using the native commands, no assignment to position.
  tick({right:-1},66);tick({right:1},269);tick({jump:true},151);tick({right:-1},269);assert(groundCanAlign(m));
  update();assert.match(all(),/ALIGN AVAILABLE/);assert.match(all(),/E TO ALIGN/);assert(beginGroundPadAlign(m,{authorized:true}));update();assert.match(all(),/ALIGNING/);tick({},180);update();assert.match(all(),/PAD ALIGNED/);assert.match(all(),/S TO LAND/);tick({forward:-1},300);assert(groundLanded(m));update();assert.match(all(),/LANDED \/ PADS 100%/);
  assert(stopAstraPilot(m));m.vehicleControl.bridgeAuthorized=false;assert.equal(syncVehicleOwner(m).owner,'astra-walk');
  // Start the rear ramp fixture at its reachable native aisle, then use the actual hatch interaction.
  m.carrierVisit.x=-34.7;m.carrierVisit.z=-4.5;assert(toggleGroundHatch(m));for(let i=0;i<180;i++){updateGroundHatch(m,DT);stepCarrierVisit(m,{},DT);}
  update();assert.match(all(),/HATCH OPEN/);assert.match(all(),/RAMP 100%/);assert.match(all(),/LIFT INTERLOCK ACTIVE/);assert(toggleGroundHatch(m));for(let i=0;i<180;i++){updateGroundHatch(m,DT);stepCarrierVisit(m,{},DT);}update();assert.match(all(),/SECURED/);assert.match(all(),/RAMP 0%/);assert.match(all(),/LIFT INTERLOCK CLEAR/);
  const orbital=make(false);stationFlight(orbital);update(orbital);
  assert.match(texts.MAIN.join('\n'),/MARS.*ETA 0s/);assert.match(texts.MAIN.join('\n'),/NO ACTIVE COURSE/);assert.match(texts.DOCK.join('\n'),/SURVEYOR \/ DOCK/);assert.doesNotMatch(all(),/GALE \/|LIFT INTERLOCK/);
  update(m);assert.match(all(),/GALE \/ LOCAL GAME FRAME/);assert.match(all(),/LIFT 0.00 M/);
 }finally{globalThis.document=prior;}
});
