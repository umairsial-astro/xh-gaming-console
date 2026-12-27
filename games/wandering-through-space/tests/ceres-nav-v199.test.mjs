import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {gameBodyCenter,gameCelestialSource,createGameNavigation} from '../src/game-celestial-reference-v177.mjs';
import {DATED_URANIAN_SNAPSHOT,DATED_OUTER_MOONS_SNAPSHOT,APPROX_SNAPSHOT} from '../src/game-celestial-reference-mode-v177.mjs';
import {rangeLabel} from '../src/course-watch-v161.mjs';
const require=createRequire(import.meta.url),{createCanvas}=require('@napi-rs/canvas');
import {openNavigation} from '../src/navigation-v160.mjs';
import {BODIES,positionKm} from '../src/cosmos-data-v160.mjs';
import {startFlight} from '../src/navigation-flight-v160.mjs';
let shadow=null;
class El{
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.style={};this.dataset={};this.hidden=false;this.disabled=false;this.value='';this.textContent='';this.validity={badInput:false};this.attrs=new Map();}
 setAttribute(k,v){this.attrs.set(k,String(v));}
 appendChild(e){this.children.push(e);return e;}append(...elements){for(const e of elements)this.appendChild(e);}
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
 set innerHTML(s){for(const found of s.matchAll(/<(\w+)[^>]*\bid="([^"]+)"[^>]*>/g)){const e=new El(found[1]);e.id=found[2];e.hidden=found[0].includes(' hidden');e.disabled=found[0].includes(' disabled');this.ids.set(e.id,e);}}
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
 const target=shadow.getElementById('target'),info=shadow.getElementById('info'),range=shadow.getElementById('range'),label=shadow.getElementById('source-reference'),credits=shadow.getElementById('centre-credits'),observed=[];
 const select=id=>{target.value=id;target.onchange();const callback=nextFrame;assert(callback);callback(performance.now()+20);};
 for(const id of names){
  select(id);const source=gameCelestialSource(f,id),p=gameBodyCenter(f,id),exact=Math.hypot(...p.map((x,i)=>x-f.position[i]));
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

// Actual NAV disclosure only; no route destination membership, source import
// on explicit open, camera callback only after deliberate button press.
const mission={astraFlight:{version:1,active:true,precision:false,speedScale:1},celestialReference:{mode:DATED_URANIAN_SNAPSHOT,epochMs:epoch}};const f=mission.astraNavigation=createGameNavigation(mission,body('mars'),startFlight,epoch);let marker,cleared=0,closed=0;const before=JSON.stringify(mission);const close=await openNavigation({mission,worldOwned:true,pilot:{scale(){},precision(){},cruise(){},expedition(){}},onClose:()=>closed++,onCeresFrame:r=>marker=r,onCeresClear:()=>cleared++});const details=shadow.getElementById('ceres-reference'),info=shadow.getElementById('ceres-reference-info'),frame=shadow.getElementById('ceres-reference-frame');assert(!details.hidden);assert(frame.disabled===true||frame.attrs.has('disabled')||!marker);assert(!marker);details.open=true;await details.ontoggle();assert.match(info.textContent,/JPL Horizons/);assert.match(info.textContent,/Mean angular diameter:/);assert.match(info.textContent,/not the apparent disk/);assert(!frame.disabled);assert.equal(JSON.stringify(mission),before);shadow.getElementById('ceres-reference-clear').onclick();assert.equal(cleared,1);frame.onclick();assert.equal(marker.id,'ceres');assert.equal(closed,1);assert.equal(JSON.stringify(mission),before);console.log('PASS actual NAV Ceres disclosure lazy load, read only source facts, explicit camera callback, clear, no route/mission mutation.');
