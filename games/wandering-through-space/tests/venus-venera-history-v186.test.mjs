import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {VENERA_HISTORY_URL,validateVeneraHistory,formatVeneraRecord,mountVenusVeneraReference,clearVenusVeneraReference} from '../src/venus-venera-history-v186.mjs';
import {applyPlanetSurfaceMapUI} from '../src/planet-surface-map-ui-v169.mjs';
const source=JSON.parse(await readFile(new URL(VENERA_HISTORY_URL),'utf8')),d=validateVeneraHistory(source);
const [a,b,c]=d.records.map(formatVeneraRecord);
assert.equal(a.temperatureK,'741 ± 7 K');assert.equal(a.pressureOriginal,'93 ± 1.5 kgf/cm²');assert.equal(a.pressureMPa,'9.12 ± 0.15 MPa');
assert.equal(b.temperatureOriginal,'455 ± 5 °C');assert.equal(b.temperatureK,'728 ± 5 K');assert.equal(b.pressureMPa,'8.61 ± 0.30 MPa');assert.match(b.wind,/0.4–0.7 m\/s · 49 min/);
assert.equal(c.temperatureK,'737 ± 5 K');assert.equal(c.pressureMPa,'9.22 ± 0.30 MPa');assert.match(c.wind,/0.8–1.3 m\/s · 90 s/);
assert.throws(()=>validateVeneraHistory({...d,live:true}));const altered=structuredClone(d);altered.records[2].wind.direction=180;assert.throws(()=>validateVeneraHistory(altered));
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
const mission={owner:'astra',clock:9,anchor:{x:12,y:2,z:4}},v={id:'venus',profile:{name:'Venus',terrain:{georeferenced:false}},active:true,measured:false,field:{size:{x:240,z:240}},position:{x:0,z:1},anchor:{x:0,z:0},weather:{temperatureK:737,pressurePa:9200000,windMps:.7}},w={m:mission,planetSurface:v};
const unchanged=JSON.stringify(w),wait=()=>new Promise(r=>setTimeout(r,0));let requests=0,fail=false,waiting=null;
const native=globalThis.fetch;globalThis.fetch=async(url,{signal}={})=>{assert.equal(url,VENERA_HISTORY_URL);requests++;if(fail)return {ok:false};if(waiting)return new Promise(resolve=>{waiting.resolve=()=>resolve({ok:true,json:async()=>source});signal?.addEventListener('abort',()=>{waiting.aborted=true;resolve({ok:false});});});return {ok:true,json:async()=>source};};
try{
 assert(applyPlanetSurfaceMapUI(w,{local:false,doc}));assert.equal(all(local,'details').length,0);w.atlasBridge={active:true};assert(applyPlanetSurfaceMapUI(w,{local:true,doc}));assert.equal(all(local,'details').length,0);w.atlasBridge.active=false;
 assert(applyPlanetSurfaceMapUI(w,{local:true,doc}));assert(applyPlanetSurfaceMapUI(w,{local:true,doc}));assert.equal(all(local,'details').length,1);assert.equal(requests,0);const details=all(local,'details')[0];assert.match(text(details),/Historical Venus weather/);
 details.open=true;details.dispatch('toggle');await wait();assert.equal(requests,1);assert.equal(all(details,'article').length,3);
 assert.match(text(details),/Venera 8 · 1972-07-22.*741 ± 7 K.*93 ± 1.5 kgf\/cm².*9.12 ± 0.15 MPa/);
 assert.match(text(details),/Venera 9 · 1975-10-22.*31.01°N.*455 ± 5 °C.*85 ± 3 atm.*0.4–0.7 m\/s · 49 min/);
 assert.match(text(details),/Venera 10 · 1975-10-25.*15.42°N.*464 ± 5 °C.*91 ± 3 atm.*0.8–1.3 m\/s · 90 s/);
 assert.match(text(details),/No wind direction/);assert.match(text(details),/not calibrated raw time series/);assert.match(text(details),/unregistered terrain reconstruction/);assert.match(text(details),/not a live forecast/);assert.match(text(details),/up to ±50%/);
 details.open=false;details.dispatch('toggle');details.open=true;details.dispatch('toggle');await wait();assert.equal(requests,1);assert.equal(JSON.stringify({m:w.m,planetSurface:w.planetSurface}),unchanged);
 assert(clearVenusVeneraReference(w));assert.equal(all(local,'details').length,0);
 v.measured=true;assert(!mountVenusVeneraReference(w,doc));v.measured=false;v.id='earth';assert(!mountVenusVeneraReference(w,doc));v.id='venus';v.kind='venus-ovda-regional-observation';assert(!mountVenusVeneraReference(w,doc));delete v.kind;
 fail=true;assert(mountVenusVeneraReference(w,doc));const f=all(local,'details')[0];f.open=true;f.dispatch('toggle');await wait();assert.equal(requests,2);assert.match(text(f),/No substitute or live value shown/);assert.equal(all(f,'article').length,0);
 fail=false;await all(f,'button')[0].dispatch('click');assert.equal(requests,3);assert.equal(all(f,'article').length,3);assert(clearVenusVeneraReference(w));
 waiting={};assert(mountVenusVeneraReference(w,doc));const old=all(local,'details')[0];old.open=true;old.dispatch('toggle');await wait();assert.equal(requests,4);assert(clearVenusVeneraReference(w));await wait();assert(waiting.aborted);assert.equal(all(local,'details').length,0);assert.equal(all(old,'article').length,0);assert.equal(JSON.stringify({m:w.m,planetSurface:w.planetSurface}),unchanged);
 console.log('PASS Venera published values, original/converted units, direct wind duration, source-only local Venus map, no duplicates, failure/retry/abort, exact unchanged mission and weather.');
}finally{globalThis.fetch=native;}
