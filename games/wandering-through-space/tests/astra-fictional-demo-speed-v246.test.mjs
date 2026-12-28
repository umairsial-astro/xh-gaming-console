import {test} from 'node:test';import assert from 'node:assert/strict';
import {gameFlightMeasurements,gameMeasurementLines,isCompressedGameCourse} from '../src/game-flight-measurements-v193.mjs';
import {applyAstraExteriorReadout,clearAstraExteriorReadout} from '../src/astra-exterior-readout-v194.mjs';
import {updateAstraBridgeConsole} from '../src/astra-bridge-console-v143.mjs';
import {BODIES} from '../src/cosmos-data-v160.mjs';import {createGameNavigation,gameBodyCenter} from '../src/game-celestial-reference-v177.mjs';
import {startFlight,engage,step,release} from '../src/navigation-flight-v160.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {beginAstraPilot} from '../src/astra-pilot-state-v127.mjs';import {authorizeBridgePilot,syncVehicleOwner} from '../src/vehicle-control-owner-v127.mjs';
const body=id=>BODIES.find(x=>x.id===id),epoch=Date.parse('2026-12-28T21:46:35.223Z');
function canvas(){const c={width:512,height:256},ctx={canvas:c,text:[],fillRect(){this.text=[];},fillText(t){this.text.push(t);},drawImage(){}};for(const n of ['clearRect','strokeRect','beginPath','save','restore','moveTo','lineTo','stroke','arc','fill','setLineDash'])ctx[n]=()=>{};c.getContext=()=>ctx;return c;}
const elements=new Map(),get=id=>{if(!elements.has(id))elements.set(id,{textContent:'',attrs:new Map(),hidden:false,getAttribute(k){return this.attrs.get(k)??null},setAttribute(k,v){this.attrs.set(k,String(v))},removeAttribute(k){this.attrs.delete(k)},get title(){return this.getAttribute('title')||''},set title(v){this.setAttribute('title',v)}});return elements.get(id)};
const format=n=>n.toLocaleString('en-US',{maximumFractionDigits:4});
test('actual saved route types and exact accepted game speed; HUD, NAV calculator and physical console explicitly label only compression',()=>{
 globalThis.document={hidden:false,getElementById:get,createElement:()=>canvas(),documentElement:{dataset:{mobileLandscape:'false'}}};
 for(const [options,compressed] of [[{pace:'demo',speed:0,warp:1},true],[{pace:'demo',speed:10000,warp:100},true],[{pace:'scale',speed:300},false],[{pace:'demo',speed:300,warp:1},false]]){
  const m=initializeAstraStart({...makeMission(new Date(epoch).toISOString()),pendingAstraStart:true}),f=m.astraNavigation=createGameNavigation(m,body('mars'),startFlight,epoch),center=id=>gameBodyCenter(f,id,epoch);
  assert(authorizeBridgePilot(m));assert(beginAstraPilot(m));assert.equal(syncVehicleOwner(m).owner,'astra-pilot');
  const deck={userData:{bridgeConsole:{screens:Object.fromEntries(['MAIN','DOCK','CREW'].map(id=>[id,{ctx:canvas().getContext(),map:{},key:''}])),lamps:{}}}},w={m,root:{dataset:{}},settings:{camera:'third-person'},activeAstra:()=>true,_carrierView:{deck}};
  assert(engage(f,body('europa'),center('europa'),options));for(let i=0;i<40;i++)step(f,.1,center,new Set());assert(f.route);
  const before=JSON.stringify(m),v=gameFlightMeasurements(f,body('europa'),center('europa'));assert.equal(v.speed,Math.hypot(...f.velocity));assert.equal(v.compressedCourse,compressed);assert.equal(v.acceptedCompressed,compressed);assert.equal(isCompressedGameCourse(JSON.parse(JSON.stringify(f))),compressed);
  for(const mobile of ['false','true']){document.documentElement.dataset.mobileLandscape=mobile;assert(applyAstraExteriorReadout(w,true,get,epoch));assert.equal(get('flight-speed').textContent,format(v.speed)+(compressed?' game km/s · fictional demo':' km/s'));assert.equal(get('flight-speed').title.includes('Not physical craft speed'),compressed);if(compressed)assert.doesNotMatch(get('flight-speed').title,/ m\/s\b/);clearAstraExteriorReadout(w);}
  const lines=gameMeasurementLines(v).join('\n');assert.equal(lines.includes('Current fictional compressed demo rate'),compressed);assert.equal(lines.includes('fictional compressed demo'),compressed);
  assert(updateAstraBridgeConsole(deck,m));const text=deck.userData.bridgeConsole.screens.MAIN.ctx.text;assert(text[2].includes(compressed?' GAME KM/S':' KM/S'));assert.equal(text[3].includes('FICTIONAL COMPRESSED'),compressed);assert.equal(JSON.stringify(m),before);
  console.log(options,'accepted actual game speed',v.speed,'HUD',get('flight-speed').textContent,'physical',text.slice(2));
  if(compressed&&options.speed===0){assert(v.speed>299792);for(let i=0;i<500&&f.route;i++)step(f,.2,center,new Set());assert(f.lock==='europa'&&!f.route);assert(applyAstraExteriorReadout(w,true,get,epoch));assert.equal(get('flight-speed').textContent,'0 km/s');assert.match(get('flight-speed').title,/fictional compressed demo/);clearAstraExteriorReadout(w);}
  release(f);assert(!isCompressedGameCourse(f));
 }
});
