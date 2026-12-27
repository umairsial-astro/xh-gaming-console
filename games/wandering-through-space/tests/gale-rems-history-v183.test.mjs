import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GALE_REMS_URL,validateGaleREMS,formatREMSBin,mountGaleREMSReference,clearGaleREMSReference} from '../src/gale-rems-history-v183.mjs';
import {applyPlanetSurfaceMapUI} from '../src/planet-surface-map-ui-v169.mjs';
const source=JSON.parse(await readFile(new URL(GALE_REMS_URL),'utf8')),data=validateGaleREMS(source);
assert.equal(data.bins[10].ambientK.median,238.67);assert.equal(data.bins[10].ambientK.count,1118);assert.equal(data.bins[10].pressurePa.median,743);assert.equal(data.bins[10].pressurePa.count,3189);
assert.equal(data.bins[13].ambientK.count,0);assert.equal(data.bins[13].ambientK.median,null);assert.equal(data.bins[13].pressurePa.median,711.02);assert.equal(data.bins[13].pressurePa.count,2626);
assert.equal(data.bins[18].ambientK.median,227.77);assert.equal(data.bins[18].ambientK.count,2168);assert.equal(data.bins[18].pressurePa.median,725.815);assert.equal(data.bins[18].pressurePa.count,3194);
assert.equal(data.bins[17].ambientK.count,3);assert.equal(formatREMSBin(data.bins[17]).air.value,'—');assert.match(formatREMSBin(data.bins[17]).air.note,/n=3.*sparse/);assert.match(formatREMSBin(data.bins[13]).air.note,/n=0.*no qualifying data/);
assert.equal(formatREMSBin(data.bins[10]).air.value,'238.7 K');assert.equal(formatREMSBin(data.bins[10]).pressure.value,'743.0 Pa');
assert.throws(()=>validateGaleREMS({...source,live:true}));const altered=structuredClone(source);altered.bins[6].ambientK.median=0;assert.throws(()=>validateGaleREMS(altered));assert.throws(()=>validateGaleREMS({...source,bins:source.bins.slice(0,23)}));
class El{
 constructor(tag){this.tag=tag;this.children=[];this.textContent='';this.style={};this.attrs={};this.hidden=false;this.open=false;this.listeners={};}
 setAttribute(k,v){this.attrs[k]=String(v);}getAttribute(k){return this.attrs[k];}
 append(...items){for(const n of items){n.parentElement=this;this.children.push(n);}}replaceChildren(...items){this.children=[];this.append(...items);}
 insertAdjacentElement(where,n){assert.equal(where,'afterend');const p=this.parentElement,i=p.children.indexOf(this);p.children.splice(i+1,0,n);n.parentElement=p;}
 addEventListener(k,fn){this.listeners[k]=fn;}removeEventListener(k,fn){if(this.listeners[k]===fn)delete this.listeners[k];}
 dispatch(k){return this.listeners[k]?.();}
 remove(){if(this.parentElement){const p=this.parentElement;p.children=p.children.filter(x=>x!==this);this.parentElement=null;}}
}
function all(root,tag){return [...(root.tag===tag?[root]:[]),...root.children.flatMap(n=>all(n,tag))];}
function text(root){return root.textContent+root.children.map(text).join(' ');}
const local=new El('div'),ids=new Map(),get=id=>{if(!ids.has(id)){const n=new El('div');ids.set(id,n);n.id=id;local.append(n);}return ids.get(id);};const doc={createElement:t=>new El(t),getElementById:get};
const mission={owner:'astra',clock:9,anchor:{x:12,y:2,z:4}},v={id:'mars',profile:{name:'Mars'},active:true,measured:true,field:{siteName:'Gale Crater representative site',measuredSourceValidated:true,size:{x:1519,z:1524}},position:{x:0,z:1},anchor:{x:0,z:0},weather:{temperatureK:240,pressurePa:601,windMps:4}},w={m:mission,planetSurface:v};
const unchanged=JSON.stringify(w),wait=()=>new Promise(r=>setTimeout(r,0));let requests=0,fail=false,waiting=null;
const native=globalThis.fetch;globalThis.fetch=async(url,{signal}={})=>{assert.equal(url,GALE_REMS_URL);requests++;if(fail)return {ok:false};if(waiting)return new Promise(resolve=>{waiting.resolve=()=>resolve({ok:true,json:async()=>source});signal?.addEventListener('abort',()=>{waiting.aborted=true;resolve({ok:false});});});return {ok:true,json:async()=>source};};
try{
 assert(applyPlanetSurfaceMapUI(w,{local:false,doc}));assert.equal(all(local,'details').length,0);w.atlasBridge={active:true};assert(applyPlanetSurfaceMapUI(w,{local:true,doc}));assert.equal(all(local,'details').length,0);w.atlasBridge.active=false;
 assert(applyPlanetSurfaceMapUI(w,{local:true,doc}));assert(applyPlanetSurfaceMapUI(w,{local:true,doc}));assert.equal(all(local,'details').length,1);assert.equal(requests,0);const details=all(local,'details')[0];assert.match(text(details),/Historical Curiosity weather/);
 details.open=true;details.dispatch('toggle');await wait();assert.equal(requests,1);const table=all(details,'table')[0];assert.match(text(table),/Observed sample medians.*Ambient air \(K\).*Pressure \(Pa\)/);assert.equal(all(table,'tr').length,25);assert.match(text(all(table,'tr')[11]),/238.7 K.*n=1118.*743.0 Pa.*n=3189/);assert.match(text(all(table,'tr')[14]),/n=0.*711.0 Pa.*n=2626/);assert.match(text(details),/no live forecast|No live forecast/);assert.match(text(details),/43.86 m south.*67.20 m east.*1.74 m below/);assert.match(text(details),/2.70 Pa absolute accuracy/);assert.match(text(details),/wind speed\/direction X|X = unknown wind/);
 details.open=false;details.dispatch('toggle');details.open=true;details.dispatch('toggle');await wait();assert.equal(requests,1);assert.equal(JSON.stringify({m:w.m,planetSurface:w.planetSurface}),unchanged); // Atlas is UI-only test fixture.
 assert(clearGaleREMSReference(w));assert.equal(all(local,'details').length,0);
 // No attachment on an illustrative crop, any other planet, or a celestial map.
 v.measured=false;assert(!mountGaleREMSReference(w,doc));v.measured=true;v.id='earth';assert(!mountGaleREMSReference(w,doc));v.id='mars';
 // Source failure retry is explicit; repeated map updates do not fetch or duplicate.
 fail=true;assert(mountGaleREMSReference(w,doc));const f=all(local,'details')[0];f.open=true;f.dispatch('toggle');await wait();assert.equal(requests,2);assert.match(text(f),/No substitute or live value shown/);assert.equal(all(f,'table').length,0);
 fail=false;await all(f,'button')[0].dispatch('click');assert.equal(requests,3);assert.equal(all(f,'table').length,1);assert(clearGaleREMSReference(w));
 // Leaving the survey while the request is pending aborts and never inserts stale output.
 waiting={};assert(mountGaleREMSReference(w,doc));const oldDetails=all(local,'details')[0];oldDetails.open=true;oldDetails.dispatch('toggle');await wait();assert.equal(requests,4);assert(clearGaleREMSReference(w));await wait();assert(waiting.aborted);assert.equal(all(local,'details').length,0);assert.equal(all(oldDetails,'table').length,0);
 assert.equal(JSON.stringify({m:w.m,planetSurface:w.planetSurface}),unchanged);
 console.log('PASS actual PDS summary exact bins/quality/gaps, opt-in local Gale map only, 24 accessible rows, units and source distinction, no duplicate loads, failure/retry/abort and unchanged simulation/mission.');
}finally{globalThis.fetch=native;}
