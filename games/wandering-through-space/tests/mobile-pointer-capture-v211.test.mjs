// Exact native game handlers, input & release. Controlled DOM, not phone hardware.
import assert from 'node:assert/strict';import {test} from 'node:test';import {readFileSync} from 'node:fs';import {resolve} from 'node:path';
import {LandscapeSession,landscapeViewport,mobileViewport} from '../src/mobile-landscape-v139.mjs';import {makeMission,DEFAULT_SETTINGS} from '../src/state-mars-v119.mjs';import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';import {beginAstraPilot,stepAstraPilot,stopAstraPilot} from '../src/astra-pilot-state-v127.mjs';import {authorizeBridgePilot,syncVehicleOwner} from '../src/vehicle-control-owner-v127.mjs';import {ensureSurface,terrainHeight} from '../src/surface-physics-machinery-mars-v124.mjs';import {beginManualSpace,stepManualSpace,MANUAL} from '../src/manual-space-state-v127.mjs';import {carrierAction,carrierTarget,stepCarrierVisit} from '../src/carrier-state-v124-dock.mjs';import {stationFlight,stationStepSnapshot,finishStationStep} from '../src/station-world-v168.mjs';
const src=readFileSync(resolve(process.env.WTS_SOURCE_ROOT||new URL('..',import.meta.url).pathname,'src/surface-world-core-mars-v125.mjs'),'utf8');
const hostBlock=src.slice(src.indexOf("  this.listen(host,'pointerdown'"),src.indexOf("  this.listen(document,'mousemove'"));
const blocks=hostBlock+src.slice(src.indexOf("  const joystick=$('joystick');"),src.indexOf('\n }\n release(){',src.indexOf("  const joystick=$('joystick');")));
const toggle=src.slice(src.indexOf(' toggle(wanted){'),src.indexOf(' setStance(wanted){'));
const input=src.split('\n').find(l=>l.startsWith(' input(){')),release=src.split('\n').find(l=>l.startsWith(' release(){'));
function fixture(){
 const nodes=new Map();function node(id,dataset={}){const o={id,dataset,style:{},hidden:false,disabled:false,rect:{left:122,top:273,width:94,height:94},events:{},capture:new Set(),classList:{add(k){o.held=k;},remove(k){if(o.held===k)o.held=null;}},focus(){},getBoundingClientRect(){return this.rect;},setPointerCapture(id){if(this.rejectCapture)throw Error('pointer capture denied');this.capture.add(id);},releasePointerCapture(id){this.capture.delete(id);},fire(k,e){for(const fn of this.events[k]||[])fn(e);}};nodes.set(id,o);return o;}
 for(const id of ['surface-inventory','surface-map','inventory-close','map-close','large-map'])node(id);const joy=node('joystick'),stick=node('stick'),host=node('world-host'),holds=Object.fromEntries(['KeyW','KeyS','ShiftLeft','Space','KeyB'].map(k=>[k,node(k,{hold:k})])),bs=Object.values(holds),root={querySelectorAll:q=>q==='.held'?bs.filter(x=>x.held):bs},doc={hidden:false};
 const W=new Function('$','root','document','bound','host',`return class{constructor(){this.keys=new Set;this.keyboardKeys=new Set;this.holdPointers=new Map;this.joystick=null;this.pointer=null;this.touch={forward:0,right:0};this.overlay=null;this.root=root;this.looks=[];this.audio={update(){}};}map(){}updateWaypoint(){}inventory(){}listen(o,event,fn){(o.events[event]??=[]).push(fn);}look(dx,dy){this.looks.push([dx,dy]);}bind(){${blocks}}${input}${release}${toggle}}`)(id=>nodes.get(id),root,doc,(x,a,b)=>Math.min(b,Math.max(a,x)),host);
 const w=new W;w.bind();const e=(pointerId,x=169,y=288)=>({pointerId,clientX:x,clientY:y,pointerType:'touch',button:0,preventDefault(){}});
 return{w,joy,host,holds,e,doc};
}
test('capture rejected: no sticky W/S/Space/Shift/hover boost or false hold; existing independent keyboard remains',()=>{
 const {w,holds,e}=fixture();let id=0;
 for(const [key,b]of Object.entries(holds)){b.rejectCapture=true;b.fire('pointerdown',e(++id));assert(!w.keys.has(key),key+' capture failure must not latch');assert(!b.held);assert(!w.holdPointers.has(id));b.rejectCapture=false;}
 const b=holds.ShiftLeft;w.keyboardKeys.add('ShiftLeft');w.keys.add('ShiftLeft');b.rejectCapture=true;b.fire('pointerdown',e(++id));assert(w.input().sprint);assert(!b.held);assert.equal(w.holdPointers.size,0);
});
test('look pointer retains first contact, lost capture clears look, rejects capture safely; separate joystick/boost continues',()=>{
 const {w,host,holds,joy,e}=fixture();host.fire('pointerdown',e(1));host.fire('pointerdown',e(2,200,300));assert.equal(w.pointer.id,1);host.fire('pointermove',e(2,211,310));assert.equal(w.looks.length,0);host.fire('pointermove',e(1,179,292));assert.deepEqual(w.looks,[[10,4]]);
 joy.fire('pointerdown',e(3));holds.ShiftLeft.fire('pointerdown',e(4));host.fire('lostpointercapture',e(1));assert.equal(w.pointer,null);host.fire('pointermove',e(1,190,300));assert.equal(w.looks.length,1);assert(w.input().forward>.99&&w.input().sprint);
 host.rejectCapture=true;host.fire('pointerdown',e(5));assert.equal(w.pointer,null);host.rejectCapture=false;host.fire('pointerdown',e(6));assert.equal(w.pointer.id,6);host.fire('pointercancel',e(6));assert.equal(w.pointer,null);
 w.release();assert.equal(w.input().forward,0);assert(!w.input().sprint);
});
test('one finger cannot overwrite another action identity; overlapping holds and pause release preserve source key ownership',()=>{
 const {w,holds,e}=fixture();holds.KeyW.fire('pointerdown',e(1));holds.KeyS.fire('pointerdown',e(1));assert.equal(w.holdPointers.get(1).key,'KeyW');assert.equal(w.input().forward,1);
 holds.Space.fire('pointerdown',e(2));holds.ShiftLeft.fire('pointerdown',e(3));holds.ShiftLeft.fire('pointerdown',e(4));assert(w.input().jump&&w.input().sprint);
 holds.ShiftLeft.fire('pointercancel',e(3));assert(w.input().sprint);holds.Space.fire('lostpointercapture',e(2));assert(!w.input().jump);
 w.release();assert.equal(w.holdPointers.size,0);assert.equal(w.input().forward,0);assert(!w.input().sprint&&!w.input().jump);assert(!holds.ShiftLeft.held);holds.ShiftLeft.fire('pointerup',e(4));assert(!w.input().sprint);holds.ShiftLeft.fire('pointerdown',e(5));assert(w.input().sprint);holds.ShiftLeft.fire('pointerup',e(5));assert(!w.input().sprint);
});
test('landscape resize, portrait pause and opposite landscape Resume: actual manual Astra game state responds only to fresh sustained input; map releases all holds',async()=>{
 let starts=0,pauses=0,active;const hub=()=>({addEventListener(){},removeEventListener(){}});
 const orientation={...hub(),type:'portrait-primary',async lock(){throw Error('unsupported in fixture');}};
 const root={dataset:{},async requestFullscreen(){throw Error('unsupported in fixture');}};
 const doc={...hub(),hidden:false,documentElement:root,fullscreenEnabled:true};
 const win={...hub(),innerWidth:390,innerHeight:844,screen:{orientation,width:390,height:844},visualViewport:hub(),navigator:{maxTouchPoints:5,userAgent:'Android fixture'},matchMedia:q=>({matches:q==='(pointer: coarse)'||q==='(hover: none)'})};
 const m=makeMission('2026-12-27T00:00:00Z');m.pendingAstraStart=true;initializeAstraStart(m);assert(authorizeBridgePilot(m));assert(beginAstraPilot(m));stationFlight(m);
 const session=new LandscapeSession({win,doc,onPortrait:()=>{pauses++;active.w.release();},onLandscape:()=>{}});
 // Physical gate UI intentionally isolated; actual start/sync/leave logic used.
 session.showGate=()=>{session.gateShown=true;};session.hideGate=()=>{session.gateShown=false;};
 const start=()=>{starts++;active=fixture();active.w.m=m;};const orient=(type,w,h)=>{orientation.type=type;win.innerWidth=w;win.innerHeight=h;session.sync();};
 const run=()=>{for(let i=0;i<60;i++){const input=active.w.input(),prev=stationStepSnapshot({m});assert(stepAstraPilot(m,input,1/60));finishStationStep({m},prev,1/60,input);}};
 assert(mobileViewport(win));assert(!landscapeViewport(win));assert(session.start(start));assert.equal(starts,0);assert(session.gateShown);
 orient('landscape-primary',844,390);assert.equal(starts,1);assert(!session.gateShown);
 let {w,holds,e}=active;holds.KeyW.fire('pointerdown',e(1));holds.Space.fire('pointerdown',e(2));holds.ShiftLeft.fire('pointerdown',e(3));const p=m.astraFlight.positionM.slice();run();assert(m.astraFlight.boost);assert(m.astraFlight.positionM[1]>p[1]);assert.notDeepEqual(m.astraFlight.positionM,p);
 orient('landscape-primary',667,375);assert(w.input().sprint&&w.input().jump&&w.input().forward>0);w.toggle('map');assert.equal(w.overlay,'map');assert.equal(w.holdPointers.size,0);assert(!w.input().jump&&!w.input().sprint);w.toggle(null);
 holds.KeyS.fire('pointerdown',e(4));holds.ShiftLeft.fire('pointerdown',e(5));run();assert(m.astraFlight.boost);const frozen=m.astraFlight.positionM.slice();orient('portrait-secondary',390,844);assert.equal(pauses,1);assert.equal(w.holdPointers.size,0);assert(!w.input().sprint&&!w.input().jump);assert.deepEqual(m.astraFlight.positionM,frozen);
 orient('landscape-secondary',844,390);assert.equal(starts,1);assert(session.start(start));assert.equal(starts,2);({w,holds,e}=active);assert(!w.input().sprint&&!w.input().jump);assert.equal(w.holdPointers.size,0);assert.equal(syncVehicleOwner(m).owner,'astra-pilot');
 holds.ShiftLeft.fire('pointerdown',e(6));holds.Space.fire('pointerdown',e(7));holds.KeyS.fire('pointerdown',e(8));holds.ShiftLeft.fire('pointerup',e(5));run();assert(m.astraFlight.boost);assert.notDeepEqual(m.astraFlight.positionM,frozen);
 holds.ShiftLeft.fire('lostpointercapture',e(6));holds.Space.fire('pointercancel',e(7));holds.KeyS.fire('pointerup',e(8));run();assert(!m.astraFlight.boost);assert.equal(m.savedAt,null);session.destroy();
});
test('actual source carrier transition from parked Astra pilot to garage hovercar and return; capture, fresh boost, ascent/descent key mapping',()=>{
 const m=makeMission('2026-12-27T00:00:00Z');m.pendingAstraStart=true;initializeAstraStart(m);assert(authorizeBridgePilot(m));assert(beginAstraPilot(m));const {w,holds,e,doc}=fixture();w.m=m;w._carrierView={hover:{}};assert(stopAstraPilot(m));m.vehicleControl.bridgeAuthorized=false;assert.equal(syncVehicleOwner(m).owner,'astra-walk');
 // Existing physical garage action fixture, no teleport claimed as user route.
 Object.assign(m.carrierVisit,{x:-29.3,z:5.3});assert.equal(carrierTarget(m),'Garage_Hatch');assert(carrierAction(m,'Garage_Hatch').ok);for(let i=0;i<120;i++)stepCarrierVisit(m,{},1/60);m.carrierVisit.z=7.25;assert.equal(carrierTarget(m),'board-hovercar');assert(carrierAction(m,'board-hovercar').ok);
 for(let i=0;i<1000&&m.carrierVisit.mode!=='hover-flight';i++)stepCarrierVisit(m,{},1/60);assert.equal(m.carrierVisit.mode,'hover-flight');assert.equal(syncVehicleOwner(m).owner,'hovercar');
 const source=readFileSync(new URL('../src/surface-world-mobile-controls-v149.mjs',import.meta.url),'utf8'),inputLine=source.split('\n').find(l=>l.startsWith(' input(){')),topInput=new Function('Base','document',`return class extends Base{${inputLine}}`)(w.constructor,doc).prototype.input;
 const h=m.carrierVisit.hover,begin=h.x,startY=h.y;holds.KeyW.fire('pointerdown',e(1));holds.KeyB.fire('pointerdown',e(2));holds.Space.fire('pointerdown',e(3));
 for(let i=0;i<30;i++)stepCarrierVisit(m,topInput.call(w),1/60);assert(h.boost);assert.notEqual(h.x,begin);assert(h.y>startY);
 holds.KeyB.fire('lostpointercapture',e(2));holds.Space.fire('pointercancel',e(3));holds.ShiftLeft.fire('pointerdown',e(4));const raised=h.y;for(let i=0;i<20;i++)stepCarrierVisit(m,topInput.call(w),1/60);assert(!h.boost);assert(h.y<raised);assert(w.input().sprint);
 w.release();assert(!topInput.call(w).hoverBoost);assert(carrierAction(m,'return-hovercar').ok);for(let i=0;i<3000&&m.carrierVisit.mode!=='carrier';i++)stepCarrierVisit(m,{},1/60);assert.equal(m.carrierVisit.mode,'carrier');assert.equal(syncVehicleOwner(m).owner,'astra-walk');assert(!topInput.call(w).hoverBoost);assert.equal(m.savedAt,null);
});
test('actual independent Surveyor manual flight: sustained fresh W/Space/Shift after input release; capture denial cannot start boost',()=>{
 const m=ensureSurface(makeMission('2026-12-27T00:00:00Z'));Object.assign(m.surface.flight,{piloting:true,preparing:false,landing:false,altitudeM:MANUAL.sceneHandoffM,x:0,z:0,heading:0,energyPercent:100,vx:0,vz:0,climbMps:0});const options={terrainHeight,extentM:8e6,ceilingM:MANUAL.sceneHandoffM,accessStowed:true};assert(beginManualSpace(m,options).ok);
 const {w,holds,e}=fixture();w.m=m;const q=m.manualSpace,step=()=>{for(let i=0;i<60;i++)stepManualSpace(m,w.input(),1/60,options);};assert.match(syncVehicleOwner(m).owner,/surveyor/);holds.ShiftLeft.rejectCapture=true;holds.ShiftLeft.fire('pointerdown',e(1));step();assert(!q.boost);holds.ShiftLeft.rejectCapture=false;
 holds.KeyW.fire('pointerdown',e(2));holds.Space.fire('pointerdown',e(3));holds.ShiftLeft.fire('pointerdown',e(4));const initial=q.positionM.slice();step();assert(q.boost);assert(q.positionM[1]>initial[1]&&q.positionM[2]>initial[2]);
 const paused=q.positionM.slice();w.release();assert(!q.boost);assert.equal(q.throttle,0);assert(!w.input().jump&&!w.input().sprint);assert.deepEqual(q.positionM,paused);
 holds.KeyW.fire('pointerdown',e(5));holds.Space.fire('pointerdown',e(6));holds.ShiftLeft.fire('pointerdown',e(7));holds.ShiftLeft.fire('pointerup',e(4));step();assert(q.boost);assert(q.positionM[1]>paused[1]&&q.positionM[2]>paused[2]);holds.ShiftLeft.fire('pointercancel',e(7));holds.KeyW.fire('pointerup',e(5));holds.Space.fire('lostpointercapture',e(6));step();assert(!q.boost);assert.equal(w.holdPointers.size,0);assert.equal(m.savedAt,null);
});
