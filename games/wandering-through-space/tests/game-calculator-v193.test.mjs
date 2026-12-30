import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {gameBodyCenter,gameCelestialSource,createGameNavigation} from '../src/game-celestial-reference-v177.mjs';
import {DATED_URANIAN_SNAPSHOT,DATED_OUTER_MOONS_SNAPSHOT,APPROX_SNAPSHOT} from '../src/game-celestial-reference-mode-v177.mjs';
import {rangeLabel} from '../src/course-watch-v161.mjs';
const require=createRequire(import.meta.url),{createCanvas}=require('@napi-rs/canvas');
import {openNavigation} from '../src/navigation-v160.mjs';
import {stationFlight,stationStepSnapshot,finishStationStep} from '../src/station-world-v168.mjs';
import {beginAstraPilot,stepAstraPilot} from '../src/astra-pilot-state-v127.mjs';
import {BODIES,positionKm} from '../src/cosmos-data-v160.mjs';
import {gameFlightMeasurements,gameMeasurementLines} from '../src/game-flight-measurements-v193.mjs';
import {startFlight,engage,step,release} from '../src/navigation-flight-v160.mjs';
let shadow=null;
class El{
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.style={};this.dataset={};this.hidden=false;this.disabled=false;this.value='';this.textContent='';this.validity={badInput:false};this.attrs=new Map();}
 setAttribute(k,v){this.attrs.set(k,String(v));}
 appendChild(e){this.children.push(e);return e;}append(e){return this.appendChild(e);}
 attachShadow(){shadow=new Shadow;return shadow;}
 showModal(){this.open=true;}close(){this.open=false;}remove(){this.removed=true;}
 getContext(k){if(k!=='2d')return null;this.width=this.id==='view'?720:400;this.height=this.id==='course'?140:300;return (this.canvas??=createCanvas(this.id==='view'?720:400,this.id==='course'?140:300)).getContext('2d');}
 replaceChildren(){this.children=[];this.value='';}
 add(e){this.children.push(e);if(!this.value)this.value=e.value;}
 blur(){} after(...nodes){for(const n of nodes){if(n.id)shadow.ids.set(n.id,n);if(n.tagName==='LABEL'&&n._html?.includes('id="altitude"')){const e=new El('input');e.id='altitude';shadow.ids.set(e.id,e);}}}
 set innerHTML(v){this._html=v;}get innerHTML(){return this._html;}
}
class Shadow extends El{
 constructor(){super();this.ids=new Map();this.progress=new El('progress');this.activeElement=null;}
 set innerHTML(s){for(const found of s.matchAll(/<(\w+)[^>]*\bid="([^"]+)"[^>]*>/g)){const e=new El(found[1]);e.id=found[2];e.hidden=found[0].includes(' hidden');this.ids.set(e.id,e);}}
 getElementById(id){return this.ids.get(id)||null;}querySelector(sel){return sel==='progress'?this.progress:null;}querySelectorAll(){return [];}
}
globalThis.document={createElement:t=>new El(t),body:new El('body'),addEventListener(){},hidden:false};globalThis.window={addEventListener(){}};globalThis.Option=class{constructor(text,value){this.text=text;this.value=value;}};let nextFrame;globalThis.requestAnimationFrame=fn=>{nextFrame=fn;return 1;};globalThis.cancelAnimationFrame=()=>{nextFrame=null;};

const epoch=Date.parse('2026-12-27T14:35:36.848Z'),body=id=>BODIES.find(x=>x.id===id),names=['ariel','umbriel','titania','oberon','miranda'];
Date.now=()=>epoch;
function run(mode){
 const mission=mode?{celestialReference:{mode,epochMs:epoch}}:{};
 const f=createGameNavigation(mission,body('mars'),startFlight,epoch);mission.astraNavigation=f;
 const state=JSON.stringify(mission);let engaged=0,closed=0;
 const close=openNavigation({mission,worldOwned:true,onClose:()=>closed++,onCourse:()=>engaged++,getSurfaceVisualSource:id=>id==='enceladus'?{label:'Fixture Enceladus source status'}:null});
 shadow.getElementById('calculator').open=true;
 const target=shadow.getElementById('target'),info=shadow.getElementById('info'),range=shadow.getElementById('range'),label=shadow.getElementById('source-reference'),credits=shadow.getElementById('centre-credits'),observed=[];
 const select=id=>{target.value=id;target.onchange();const callback=nextFrame;assert(callback);callback(performance.now()+20);};
 for(const id of names){
  select(id);const source=gameCelestialSource(f,id),p=gameBodyCenter(f,id),exact=Math.hypot(...p.map((x,i)=>x-f.position[i]));
  const calc=shadow.getElementById('measurements').textContent;assert(calc.includes('Selected centre range: '+exact.toLocaleString('en-US',{maximumFractionDigits:3})+' km'));assert(calc.includes('Mean-radius reference offset:'));assert(calc.includes('Current game speed: 0 km/s'));assert(calc.includes('This session · manual: 0 km / 0 s'));
  assert.match(range.textContent,/Range .* AU \(/);assert(range.textContent.includes(Math.round(exact).toLocaleString('en-US')+' km · rounded game range'));assert(range.textContent.includes(rangeLabel(body(id).radiusKm)));assert.equal(label.textContent,source.label);assert.match(shadow.getElementById('plotTitle').textContent,/Preview/);assert.match(shadow.getElementById('summary').textContent,/Preview not engaged/);
  if(mode===DATED_URANIAN_SNAPSHOT){assert.match(info.textContent,/Dated geometric centre · fixed snapshot/);assert.match(info.textContent,/not live orbital motion/);assert.match(info.textContent,/physical source accuracy/);assert(!/approximate orbit/i.test(info.textContent));assert.match(credits.href,/horizons-uranian-20261226-provenance.json/);assert(!credits.hidden);}
  else{assert.equal(info.textContent,body(id).description);assert.match(info.textContent,/approximate orbit/);assert(credits.hidden);}
  observed.push(range.textContent);
 }
 assert.equal(new Set(observed.map(x=>x.split(' · Radius ')[0])).size,5);
 select('nereid');assert.match(info.textContent,/approximate orbit/);assert(credits.hidden);
 select('enceladus');assert.match(label.textContent,/Outer view: Fixture Enceladus source status/);if(mode===DATED_URANIAN_SNAPSHOT||mode===DATED_OUTER_MOONS_SNAPSHOT)assert.match(info.textContent,/Dated geometric centre/);
 select('mars');assert(!/rounded game range/.test(range.textContent));assert.equal(JSON.stringify(mission),state);close();assert.equal(closed,1);assert.equal(engaged,0);console.log(mode||'legacy',observed);
}
for(const mode of [DATED_URANIAN_SNAPSHOT,DATED_OUTER_MOONS_SNAPSHOT,APPROX_SNAPSHOT,null])run(mode);
console.log('PASS actual selected NAV change and frame callbacks for 20 Uranian previews, retained prior/unsupported descriptions, exact rounded game ranges, Enceladus status, no course/save mutation.');

// Actual direct-preview vs engaged route vs cancelled same-target UI. No mutation by presentation.
{
 const mission={celestialReference:{mode:DATED_OUTER_MOONS_SNAPSHOT,epochMs:epoch}},f=createGameNavigation(mission,body('mars'),startFlight,epoch);mission.astraNavigation=f;
 const close=openNavigation({mission,worldOwned:true,onClose(){}});shadow.getElementById('calculator').open=true;
 const before=JSON.stringify(f),sel=shadow.getElementById('target');
 assert.match(shadow.getElementById('summary').textContent,/NO ACTIVE COURSE/);
 assert.doesNotMatch(shadow.getElementById('summary').textContent,/DEMO AUTO/);
 assert.equal(JSON.stringify(f),before);sel.value='phobos';sel.onchange();shadow.getElementById('speed').value='100';nextFrame(performance.now()+20);
 const summary=()=>shadow.getElementById('summary').textContent,calc=()=>shadow.getElementById('measurements').textContent,aria=()=>shadow.getElementById('course').attrs.get('aria-label');
 assert.match(summary(),/^Direct ETA estimate/);assert.match(summary(),/DRAFT GAME-SCALE 100 KM\/S/);assert.match(summary(),/Direct to go/);assert.match(summary(),/Game obstacle detours not included/);assert.match(calc(),/direct estimate excludes game obstacle detours/);assert.match(aria(),/Direct proposed leg/);assert.equal(JSON.stringify(f),before);
 assert(engage(f,body('phobos'),gameBodyCenter(f,'phobos'),{pace:'scale',speed:100}));for(let i=0;i<10;i++)step(f,.1,id=>gameBodyCenter(f,id),new Set());assert(f.coveredKm>0);
 const active=JSON.stringify(f);nextFrame(performance.now()+20);assert.equal(JSON.stringify(f),active);assert.match(summary(),/^ETA /);assert.match(summary(),/GAME-SCALE 100 KM\/S/);assert.doesNotMatch(summary(),/DRAFT/);assert.doesNotMatch(summary(),/Game obstacle detours not included/);assert.match(calc(),/planned route ETA shown separately/);assert.match(aria(),/projected path/);
 const covered=f.coveredKm,track=JSON.stringify(f.track);release(f);const cancelled=JSON.stringify(f);nextFrame(performance.now()+20);assert.equal(JSON.stringify(f),cancelled);assert.equal(f.coveredKm,covered);assert.equal(JSON.stringify(f.track),track);
 assert.match(summary(),/^Direct ETA estimate/);assert.match(summary(),/Game obstacle detours not included/);assert.match(summary(),/Flown/);assert.match(aria(),/Recorded path in cyan and direct proposed leg/);assert.match(calc(),/direct estimate excludes game obstacle detours/);close();
 console.log('PASS actual Phobos direct-preview, engaged route, same-target cancellation and previous flown history without state mutation.');
}

// Actual accepted station displacement in current shared game frame (not local XYZ).
const m={id:'measure',surface:{flight:{},rover:{}},player:{healthPercent:100},spaceTravel:{anchor:{x:0,z:0,altitudeM:0,heading:0}},elapsedSimulationSeconds:0};const f=m.astraNavigation=startFlight(body('mars'),[1e10,1e10,1e10]);release(f);f.position=[1e10,1e10,1e10];beginAstraPilot(m);const w={m,activeAstra:()=>true};const old=f.position.slice();for(let i=0;i<60;i++){const before=stationStepSnapshot(w);stepAstraPilot(m,{sprint:true},1/60);finishStationStep(w,before,1/60,{sprint:true});}
let r=gameFlightMeasurements(f,body('mars'),gameBodyCenter(f,'mars'));assert(Math.abs(r.manual.seconds-1)<1e-9);assert(Math.abs(r.manual.km-f.coveredKm)<1e-9);assert(Math.abs(r.manual.km-Math.hypot(...f.position.map((v,i)=>v-old[i])))<1e-8);assert(Math.abs(r.accepted-r.speed)<.0002);assert(r.speed>0);const manual=r.manual.km;assert(engage(f,body('earth'),gameBodyCenter(f,'earth'),{pace:'scale',speed:300}));for(let i=0;i<10;i++)step(f,.1,id=>gameBodyCenter(f,id),new Set());r=gameFlightMeasurements(f,body('earth'),gameBodyCenter(f,'earth'));assert(Math.abs(r.autopilot.seconds-1)<1e-9);assert(Math.abs(r.autopilot.km-f.coveredKm)<1e-9);assert(Math.abs(r.autopilot.km-300)<.001);assert.equal(r.manual.km,manual);assert(Math.abs(r.speed-300)<.001);assert(!JSON.stringify(f).includes('autopilot\"'));const copy=structuredClone(f);assert.equal(gameFlightMeasurements(copy).manual.km,0);assert.equal(gameFlightMeasurements(copy).covered,f.coveredKm);console.log('PASS accepted manual/autopilot movement counters, true game displacement, session-only state, restored course distance.');
