import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {canWalkCarrier} from '../src/carrier-state-v124-dock.mjs';
import {atNavDesk,bindTerminal} from '../src/astra-terminal-v160.mjs';
import {beginAstraPilot} from '../src/astra-pilot-state-v127.mjs';
import {watchSnapshot} from '../src/course-watch-v161.mjs';
import {BODIES,positionKm} from '../src/cosmos-data-v160.mjs';
import {startFlight,engage,step} from '../src/navigation-flight-v160.mjs';

test('walking to the navigation desk requires a loaded deck and reach from the console side',()=>{
 const m=initializeAstraStart({...makeMission(),pendingAstraStart:true});
 const w={m,_carrierView:{deck:{}}},v=m.carrierVisit;
 assert.equal(atNavDesk(w),false);
 for(let i=0;i<=60;i++){
  v.z=-1.73+i*2.83/60;
  assert.ok(canWalkCarrier(v,v.x,v.z));
 }
 v.x=12;
 assert.ok(canWalkCarrier(v,v.x,v.z));
 assert.ok(atNavDesk(w));
 assert.ok(!atNavDesk({...w,crewDeck:{active:true}}),'saved bridge pose cannot operate a remote desk from the crew hall');
 assert.ok(!atNavDesk({m}));
 v.z=2.8;
 assert.ok(!atNavDesk(w));
 v.z=1;v.mode='hover-flight';
 assert.ok(!atNavDesk(w));
});

test('the crew watch distinguishes an extended speed-limited passage from automatic burns',()=>{
 const ms=Date.UTC(2026,11,27),get=id=>positionKm(id,ms);
 const body=id=>BODIES.find(b=>b.id===id),f=startFlight(body('mars'),get('mars'));
 engage(f,body('earth'),get('earth'),{speed:10,warp:1});
 step(f,.1,get,new Set());
 assert.match(watchSnapshot(f,ms).phase,/Cruise · .*d/);
});

test('N reaches only a live physical desk or seated pilot and ignores text entry',async()=>{
 const previous={document:globalThis.document,window:globalThis.window};
 globalThis.document={hidden:false};globalThis.window={};
 try{
  const makeWorld=()=>{
   const listeners=[],m=initializeAstraStart({...makeMission(),pendingAstraStart:true});
   const w={m,root:{hidden:false},stage:{host:{}},_carrierView:{deck:{}},
    activeAstra:()=>m.astraFlight?.active===true,release(){this.releases=(this.releases||0)+1;},
    updateHUD(){},listen(target,type,fn){listeners.push({target,type,fn});}};
   bindTerminal(w);
   const key=listeners.find(l=>l.target===window&&l.type==='keydown').fn;
   const press=overrides=>key({code:'KeyN',target:{matches:()=>false},preventDefault(){},stopImmediatePropagation(){},...overrides});
   return {w,press};
  };
  const {w,press}=makeWorld();
  press();assert.equal(w.releases,undefined,'remote walking position cannot open the desk');
  Object.assign(w.m.carrierVisit,{x:12,z:1.1});
  for(const e of [{repeat:true},{ctrlKey:true},{metaKey:true},{altKey:true},{target:{matches:()=>true}},{target:{isContentEditable:true}}]){
   press(e);assert.equal(w.releases,undefined,'typing and modified shortcuts remain untouched');
  }
  for(const state of ['overlay','disposed','hidden','background','unloaded','crew']){
   w.overlay=state==='overlay'?'inventory':null;w.disposed=state==='disposed';w.crewDeck={active:state==='crew'};
   w.root.hidden=state==='hidden';document.hidden=state==='background';
   w._carrierView.deck=state==='unloaded'?null:{};
   press();assert.equal(w.releases,undefined,state+' cannot open a terminal');
  }
  w.overlay=null;w.disposed=false;w.root.hidden=false;document.hidden=false;w._carrierView.deck={};w.crewDeck.active=false;
  let prevented=false,stopped=false;
  const opening=press({preventDefault(){prevented=true;},stopImmediatePropagation(){stopped=true;}});
  assert.equal(w.overlay,'navigation');assert.equal(w.releases,1);assert.ok(prevented&&stopped);
  // Dispose during the asynchronous import, as when leaving the mission.
  // This also verifies that a late import cannot create an orphaned terminal.
  w.disposed=true;await opening;
  const seated=makeWorld();beginAstraPilot(seated.w.m);
  const pilotOpening=seated.press();
  assert.equal(seated.w.overlay,'navigation');assert.equal(seated.w.releases,1);
  seated.w.disposed=true;await pilotOpening;
 }finally{
  for(const [key,value] of Object.entries(previous))if(value===undefined)delete globalThis[key];else globalThis[key]=value;
 }
});
