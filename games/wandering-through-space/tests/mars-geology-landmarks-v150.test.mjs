import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {MARS_GEOLOGY,MARS_CTX_REFERENCES,geologyRecord,geologyCoordinates,projectGeologyRecord,geologySourceSample,chartGeologyMarkers,drawGeologyChart,installGeologyReferencePanel} from '../src/mars-geology-landmarks-v150.mjs';
import {makeGroundFrame,activateGroundFrame,groundCoordinates} from '../src/mars-ground-frame-v134.mjs';
import {beginGeodesic} from '../src/mars-geodesic-flight-v133.mjs';import {galeLocalOffset} from '../src/gale-measured-terrain-v118.mjs';
import {createMola16Store} from '../src/mars-mola16-v144.mjs';
import {drawMarsContextMap} from '../src/mars-context-map-v138.mjs';
const frame=(lat,lon)=>makeGroundFrame(beginGeodesic(...galeLocalOffset(lat,lon))),lonDelta=(a,b)=>Math.abs(((a-b+180)%360+360)%360-180);
test('eight official records round-trip through legacy, remote, dateline and polar frames; fixed centres never mutate',()=>{
 assert.equal(MARS_GEOLOGY.length,8);const raw=JSON.stringify(MARS_GEOLOGY);assert.equal(new Set(MARS_GEOLOGY.map(x=>x.featureId)).size,8);for(const f of [null,frame(5,179.98),frame(84,140),frame(-40,70)])for(const s of MARS_GEOLOGY){const p=projectGeologyRecord(s,f);assert(p);const geo=groundCoordinates(f,p.x,p.z);assert(Math.abs(geo.latitudeDeg-s.lat)<1e-7);assert(lonDelta(geo.longitudeDeg,s.lon)<1e-7);assert.match(s.source,/planetarynames.wr.usgs.gov\/Feature\//);}
 const dateline={lat:0,lon:-179.99},f=frame(0,179.99),p=projectGeologyRecord(dateline,f);assert(Math.hypot(p.x,p.z)<2000);assert(lonDelta(groundCoordinates(f,p.x,p.z).longitudeDeg,dateline.lon)<1e-7);assert.equal(JSON.stringify(MARS_GEOLOGY),raw);
});
test('actual MOLA16 tile source only: centre and nearby native range available without any new fetch',async()=>{
 const site=geologyRecord('olympus');assert.equal(geologySourceSample(site),null);let hits=0;const store=createMola16Store({fetchImpl:async u=>{hits++;return new Response(await readFile(new URL(u)));}});
 const t=await store.prepareAround(site.lat,site.lon,0);assert(t.ok);assert(store.commit(t,{terrainInactive:true}).ok);const before=hits,a=geologySourceSample(site);assert(a);assert(Math.abs(a.centerM-20037.84)<.000001);assert.equal(a.sampleCount,9);assert(a.rangeM[0]<=a.centerM&&a.rangeM[1]>=a.centerM);assert.equal(a.postingM,3705);assert.equal(geologySourceSample(geologyRecord('jezero')),null);assert.equal(hits,before);console.log('Olympus loaded original source centre/nearby bins',a.centerM,a.rangeM);store.dispose({terrainInactive:true});assert.equal(geologySourceSample(site),null);
 // Incomplete 3×3 coverage never reports false range.
 let i=0;const partial=geologySourceSample(site,{raw:()=>++i===1?100:i<7?200:null,coverage:()=>({active:true})});assert.equal(partial.centerM,100);assert.equal(partial.rangeM,null);
});
function mapFixture(){const labels=[],points=[];const ctx={beginPath(){},closePath(){},moveTo(x,y){points.push([x,y]);},lineTo(){},arc(){},stroke(){},fill(){},save(){},restore(){},rect(){},clip(){},fillRect(){},strokeText(){},fillText(s){labels.push(s);},measureText:s=>({width:s.length*5}),drawImage(){}};return {labels,points,canvas:{width:540,height:360,getContext:()=>ctx}};}
test('large projected map scopes and global marker layer use distinct geometry without waypoint mutation',()=>{
 const site=geologyRecord('olympus');activateGroundFrame(frame(site.lat,site.lon));const p=projectGeologyRecord(site),m={player:{positionM:[p.x,0,p.z],yawRad:0},surface:{},markers:[{id:'local-waypoint',worldId:'mars',x:44,z:77}],worldId:'mars'};const before=JSON.stringify(m);
 for(const scope of ['local','region','continent','broad']){const rec=chartGeologyMarkers(m,scope,540,360).find(x=>x.id===site.id);assert(rec);assert(Math.abs(rec.px-270)<.002);assert(Math.abs(rec.py-180)<.002);}
 const local=mapFixture();drawGeologyChart(local.canvas,m,'local','olympus');assert(local.labels.includes(site.name));const blank=mapFixture();drawMarsContextMap(blank.canvas,m);assert(!blank.labels.includes(site.name));const full=mapFixture();drawMarsContextMap(full.canvas,m,{geology:{enabled:true,selectedId:site.id}});assert(full.labels.includes(site.name));assert(!full.labels.includes('Ascraeus Mons'));assert.equal(JSON.stringify(m),before);activateGroundFrame(null);
});
class Element{constructor(tag){this.tagName=tag;this.children=[];this.events={};this.style={};this.attrs={};this.hidden=false;this.open=false;this.textContent='';this.value='';}append(...a){this.children.push(...a);}setAttribute(k,v){this.attrs[k]=v;}addEventListener(k,v){this.events[k]=v;}remove(){this.removed=true;}find(id){if(this.id===id)return this;for(const x of this.children){const r=x.find(id);if(r)return r;}return null;}}
test('actual reference panel native details and accessible select keep map display state separate',()=>{
 const host=new Element('host'),doc={createElement:t=>new Element(t)};let changes=0;const panel=installGeologyReferencePanel({host,doc,onChange:()=>changes++});assert.equal(panel.state.enabled,false);assert.equal(panel.element.tagName,'details');const select=panel.element.find('mars-geology-select');assert.equal(select.children.length,19);assert.deepEqual(select.children.slice(1,9).map(x=>x.value),MARS_GEOLOGY.map(x=>x.id));assert.deepEqual(select.children.slice(9).map(x=>x.value),MARS_CTX_REFERENCES.map(x=>x.id));assert.equal(select.attrs['aria-label'],'Select geology reference, not waypoint');assert.match(select.style.cssText,/width:100%;max-width:100%/);
 panel.element.open=true;panel.element.events.toggle();assert(panel.state.enabled);select.value='olympus';select.events.change();assert.equal(panel.state.selectedId,'olympus');const info=panel.element.children.at(-1);assert.match(info.children[0].textContent,/18.65° N.*226.20° E/);assert.match(info.children[1].textContent,/not loaded/);assert.match(info.children[2].href,/4453/);assert(!info.children[2].hidden);select.value='mars-melas-ctx';select.events.change();assert.equal(panel.state.selectedId,'mars-melas-ctx');assert.match(info.children[0].textContent,/11.9999° S.*289.0202° E/);assert.match(info.children[0].textContent,/Source crop centre/);assert.match(info.children[2].href,/10.5066\/P9JKVWR3/);select.value='mars-hellas-ctx';select.events.change();assert.equal(panel.state.selectedId,'mars-hellas-ctx');assert.match(info.children[0].textContent,/29.2000° S.*69.8801° E/);assert.match(info.children[0].textContent,/Source crop centre/);select.value='mars-aeolis-ctx';select.events.change();assert.equal(panel.state.selectedId,'mars-aeolis-ctx');assert.match(info.children[0].textContent,/5.2001° S.*137.7999° E/);assert.match(info.children[0].textContent,/Source crop centre/);select.value='mars-gusev-ctx';select.events.change();assert.match(info.children[0].textContent,/14.6000° S.*175.4999° E/);assert.match(info.children[0].textContent,/Source crop centre/);select.value='mars-elysium-mons-ctx';select.events.change();assert.match(info.children[0].textContent,/25.0000° N.*146.8500° E/);assert.match(info.children[0].textContent,/Source crop centre/);select.value='mars-jezero-ctx';select.events.change();assert.match(info.children[0].textContent,/18.4401° N.*77.4001° E/);assert.match(info.children[0].textContent,/Source crop centre/);select.value='mars-argyre-ctx';select.events.change();assert.match(info.children[0].textContent,/44.9001° S.*312.3001° E/);assert.match(info.children[0].textContent,/Source crop centre/);select.value='mars-utopia-ctx';select.events.change();assert.match(info.children[0].textContent,/46.6401° N.*89.0998° E/);assert.match(info.children[0].textContent,/Source crop centre/);select.value='mars-eberswalde-ctx';select.events.change();assert.equal(panel.state.selectedId,'mars-eberswalde-ctx');assert.match(info.children[0].textContent,/23.8352° S.*326.3810° E/);assert.match(info.children[0].textContent,/Source crop centre/);panel.show(false);assert.equal(panel.state.enabled,false);assert.equal(changes,11);panel.destroy();assert(panel.element.removed);
});
test('all eight catalogue centres reproduce independently sampled original PDS raster values when their exact source tile is prepared',async()=>{
 const expected=[20037.84,17940.59,-4710.116,-6041.13,-2695.5844,-4929.4004,-451.8052,-2645.7172];const s=createMola16Store({fetchImpl:async u=>new Response(await readFile(new URL(u)))});
 for(let i=0;i<MARS_GEOLOGY.length;i++){const site=MARS_GEOLOGY[i],ready=await s.prepareAround(site.lat,site.lon,0);assert(ready.ok);assert(s.commit(ready,{terrainInactive:true}).ok);const sample=geologySourceSample(site);assert(sample);assert(Math.abs(sample.centerM-expected[i])<1e-6,site.name+': '+sample.centerM);console.log(site.name,Math.round(sample.centerM),'m source centre');}
 s.dispose({terrainInactive:true});
});
test('active world panel hook redraws large map only; no mission mutation and scope hides overlay',async()=>{
 const {SurfaceWorld}=await import('../src/surface-world-map-observables-v138.mjs');
 const host=new Element('host'),label={parentElement:host},canvas={width:540,height:360},oldDoc=globalThis.document;
 globalThis.document={createElement:t=>new Element(t),getElementById:id=>id==='waypoint-label'?label:id==='large-map'?canvas:null};
 const m={markers:[{x:3,z:4}],manualSpace:{positionM:[1,2,3]}};const before=JSON.stringify(m),calls=[],world={m,atlasBridge:{active:false},map:(c,large)=>calls.push([c,large])};
 SurfaceWorld.prototype.updateGeologyPanel.call(world,true);const p=world._geologyPanel;assert(!p.state.enabled);p.element.open=true;p.element.events.toggle();const sel=p.element.find('mars-geology-select');sel.value='valles';sel.events.change();assert.equal(calls.length,2);assert(calls.every(c=>c[0]===canvas&&c[1]));assert.equal(JSON.stringify(m),before);
 SurfaceWorld.prototype.updateGeologyPanel.call(world,false);assert(!p.state.enabled);p.destroy();globalThis.document=oldDoc;
});

test('registered CTX source crop markers are actual projected centres, distinct from IAU landmarks, and never mutate saved waypoint',()=>{
 for(const rec of MARS_CTX_REFERENCES){
  activateGroundFrame(frame(rec.lat,rec.lon));const p=projectGeologyRecord(rec),m={player:{positionM:[p.x,0,p.z],yawRad:0},surface:{},markers:[{id:'local-waypoint',worldId:'mars',x:44,z:77}],worldId:'mars'};
  const before=JSON.stringify(m),site=chartGeologyMarkers(m,'local',540,360).find(x=>x.id===rec.id);assert(site?.sourceCrop);assert(Math.abs(site.px-270)<.002);assert(Math.abs(site.py-180)<.002);
  const global=mapFixture();drawMarsContextMap(global.canvas,m,{geology:{enabled:true,selectedId:rec.id}});assert(global.labels.includes(rec.name));assert.equal(JSON.stringify(m),before);
 }
 assert(Math.abs(geologyRecord('mars-melas-ctx').lat+11.99992264596742)<1e-12);assert(Math.abs(geologyRecord('mars-melas-ctx').lon+70.97983651688145)<1e-12);assert(Math.abs(geologyRecord('mars-hellas-ctx').lat+29.199991754261966)<1e-12);assert(Math.abs(geologyRecord('mars-hellas-ctx').lon-69.88007949770939)<1e-12);assert(Math.abs(geologyRecord('mars-aeolis-ctx').lat+5.200140323933415)<1e-12);assert(Math.abs(geologyRecord('mars-aeolis-ctx').lon-137.79992084368465)<1e-12);activateGroundFrame(null);
});

test('Gusev historical source crop marker is distinct from rounded Spirit historical landing reference',async()=>{
 const {MARS_HISTORICAL_SITES,projectHistoricalRecord}=await import('../src/mars-map-observables-v138.mjs');
 const rec=geologyRecord('mars-gusev-ctx'),spirit=MARS_HISTORICAL_SITES.find(x=>x.id==='spirit');
 assert(rec.sourceCrop);assert(spirit.approximate);assert.equal(spirit.year,2004);assert.deepEqual([spirit.lat,spirit.lon],[-14.57,175.48]);
 const f=frame(rec.lat,rec.lon),a=projectGeologyRecord(rec,f),b=projectHistoricalRecord(spirit,f);assert(Math.hypot(a.x-b.x,a.z-b.z)>2000);
 assert.match(rec.note,/not a waypoint, a real landing location/);assert.notEqual(rec.id,spirit.id);
});

test('Jezero registered western delta source crop is distinct from named IAU depression and Perseverance 2021 touchdown',async()=>{
 const {MARS_HISTORICAL_SITES,projectHistoricalRecord}=await import('../src/mars-map-observables-v138.mjs');
 const rec=geologyRecord('mars-jezero-ctx'),iau=geologyRecord('jezero'),perseverance=MARS_HISTORICAL_SITES.find(x=>x.id==='jezero-landing');assert(rec.sourceCrop);assert.equal(iau.featureId,14300);assert.deepEqual([iau.lat,iau.lonEast],[18.41,77.69]);assert.equal(perseverance.year,2021);assert.deepEqual([perseverance.lat,perseverance.lon],[18.44463,77.45088]);
 const fr=frame(rec.lat,rec.lon),a=projectGeologyRecord(rec,fr),b=projectHistoricalRecord(perseverance,fr),c=projectGeologyRecord(iau,fr);assert(Math.hypot(a.x-b.x,a.z-b.z)>2800);assert(Math.hypot(a.x-c.x,a.z-c.z)>15000);assert.match(rec.note,/not a waypoint, a real landing location/);
});


test('Argyre and Utopia registered source footprints remain distinct from broad IAU reference centres',()=>{
 for(const [id,lat,lon,minimum] of [['argyre',-44.90006491651195,312.30005046402783,250000],['utopia',46.64009509796535,89.09981297866783,1000000]]){const source=geologyRecord('mars-'+id+'-ctx'),broad=geologyRecord(id);assert(source.sourceCrop&&!broad.sourceCrop);assert.equal(source.lat,lat);assert.equal(source.lonEast,lon);const f=frame(lat,source.lon),a=projectGeologyRecord(source,f),b=projectGeologyRecord(broad,f);assert(Math.hypot(a.x-b.x,a.z-b.z)>minimum);assert.match(source.note,/not a waypoint, a real landing location/);assert.notEqual(source.id,broad.id);}
});
