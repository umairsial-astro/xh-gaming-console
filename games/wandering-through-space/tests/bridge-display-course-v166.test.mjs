import test from 'node:test';
import assert from 'node:assert/strict';
import {makeMission,saveSlot,loadSlot} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {updateAstraBridgeConsole} from '../src/astra-bridge-console-v143.mjs';
import {BODIES,positionKm} from '../src/cosmos-data-v160.mjs';
import {startFlight,engage,step,release} from '../src/navigation-flight-v160.mjs';

function canvas(){
 const c={width:512,height:256},ctx={canvas:c,text:[],images:0,
  fillRect(){this.text=[];},fillText(text){this.text.push(text);},drawImage(){this.images++;}};
 for(const name of ['clearRect','strokeRect','beginPath','save','restore','moveTo','lineTo','stroke','arc','fill','setLineDash'])ctx[name]=()=>{};
 c.getContext=()=>ctx;return c;
}
function deck(){
 const screens=Object.fromEntries(['MAIN','DOCK','CREW'].map(id=>[id,{ctx:canvas().getContext(),map:{},key:''}]));
 return {userData:{bridgeConsole:{screens,lamps:{},last:''}}};
}

test('physical MAIN retains destination, track, flown distance and zero ETA through arrival and save restore',()=>{
 const priorDocument=globalThis.document;
 globalThis.document={createElement:()=>canvas()};
 try{
  const lookup=id=>BODIES.find(b=>b.id===id),get=id=>positionKm(id,Date.UTC(2026,11,27));
  const m=initializeAstraStart({...makeMission(),pendingAstraStart:true});
  const f=m.astraNavigation=startFlight(lookup('mars'),get('mars'));
  const d=deck(),main=d.userData.bridgeConsole.screens.MAIN.ctx;
  const fresh=JSON.stringify(m);
  updateAstraBridgeConsole(d,m);
  assert.match(main.text.join('\n'),/MARS.*ETA 0s/);
  assert.match(main.text.join('\n'),/STATION KEEPING.*NO ACTIVE COURSE/);
  assert.doesNotMatch(main.text.join('\n'),/DEMO AUTO/);assert.equal(JSON.stringify(m),fresh);
  engage(f,lookup('earth'),get('earth'),{speed:10000,warp:100});
  updateAstraBridgeConsole(d,m);
  assert.match(main.text.join('\n'),/NAV 01 · E \/ LEGACY APPROX/);
  assert.match(main.text.join('\n'),/EARTH.*ETA/);
  for(let i=0;i<600&&f.route;i++)step(f,1,get,new Set());
  assert.equal(f.lock,'earth');assert.ok(f.coveredKm>0);
  updateAstraBridgeConsole(d,m);
  const arrival=main.text.join('\n'),flown='FLOWN '+Number(f.coveredKm).toLocaleString('en-US',{maximumFractionDigits:3})+' KM';
  assert.match(arrival,/EARTH.*ETA 0s/);assert.ok(arrival.includes(flown));
  assert.match(arrival,/STATION KEEPING.*STORED DEMO 10,000 KM\/S ×100/);assert.ok(main.images>=2,'arrival retains the plotted track');
  const rendered=main.images;
  updateAstraBridgeConsole(d,m);assert.equal(main.images,rendered,'identical hold does not redraw');
  const saved=new Map(),storage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)};
  assert.ok(saveSlot(storage,1,m).ok);
  const resumed=loadSlot(storage,1).mission,restoredDeck=deck();
  updateAstraBridgeConsole(restoredDeck,resumed);
  const restored=restoredDeck.userData.bridgeConsole.screens.MAIN.ctx;
  assert.match(restored.text.join('\n'),/EARTH.*ETA 0s/);
  assert.match(restored.text.join('\n'),/STATION KEEPING.*STORED DEMO 10,000 KM\/S ×100/);
  assert.ok(restored.text.some(line=>line.includes(flown)));assert.equal(restored.images,1);
  assert.deepEqual(resumed.astraNavigation.track,f.track);
  resumed.astraNavigation.phase='Clearance hold';resumed.astraNavigation.coveredKm+=7;
  updateAstraBridgeConsole(restoredDeck,resumed);
  assert.match(restored.text.join('\n'),/CLEARANCE HOLD/);assert.equal(restored.images,2);
  release(resumed.astraNavigation);updateAstraBridgeConsole(restoredDeck,resumed);
  assert.match(restored.text.join('\n'),/KM\/S/);
  assert.doesNotMatch(restored.text.join('\n'),/EARTH.*ETA/);
 }finally{
  if(priorDocument===undefined)delete globalThis.document;else globalThis.document=priorDocument;
 }
});
