// Run with Node --test or --experimental-vm-modules --test. Exact current top + survey
// + atlas bridge source, mock only unrelated modules and lightweight DOM.
import {test} from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import vm from 'node:vm';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve,basename} from 'node:path';
const source=resolve(process.env.MAPQA_SOURCE||new URL('..',import.meta.url).pathname);
const stage=resolve(new URL('..',import.meta.url).pathname);
const load=(path)=>readFileSync(path,'utf8');
class Element{
 constructor(tag='div'){this.tag=tag;this.children=[];this.attrs=new Map;this.hidden=false;this.textContent='';this.dataset={};}
 setAttribute(k,v){this.attrs.set(k,String(v));}getAttribute(k){return this.attrs.get(k)||null;}removeAttribute(k){this.attrs.delete(k);}append(...nodes){for(const n of nodes){if(n.parentElement)n.parentElement.children=n.parentElement.children.filter(x=>x!==n);this.children.push(n);n.parentElement=this;}}
 querySelector(q){for(const n of this.children){if(q.startsWith('#')&&n.id===q.slice(1)||q==='section.map-dialog'&&n.tag==='section'||q==='header'&&n.tag==='header')return n;const f=n.querySelector(q);if(f)return f;}return null;}
 replaceChildren(...nodes){this.children=[];this.append(...nodes);}addEventListener(){}removeEventListener(){}focus(){}remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(x=>x!==this);}
}
const ids=['radar-caption','world-map','map-title','map-subtitle','waypoint-label','planet-survey','waypoint-form','clear-waypoint','map-legend','map-scale','mars-context-reference','world-interact','world-host','world-hud','flight-telemetry','cabin-telemetry','rover-telemetry','precision-mode-button','equipped-card','sol','expedition-open','interaction-text','world-controls','flight-alt','flight-speed'];
const nodes=Object.fromEntries(ids.map(id=>{const e=new Element();e.id=id;return[id,e];}));
const overlay=new Element(),dialog=new Element('section'),header=new Element('header');overlay.append(dialog);dialog.append(header,nodes['waypoint-label']);header.append(nodes['map-title'],nodes['map-subtitle']);
const doc={createElement:t=>new Element(t),getElementById:id=>nodes[id],addEventListener(){},removeEventListener(){}};
const writes=[];
class Base{
 activeAstra(){return true;}
 updateHUD(){nodes['radar-caption'].textContent='CARRIER PLAN';nodes['world-map'].setAttribute('aria-label','Expand Astra carrier floor plan');nodes['flight-telemetry'].hidden=false;nodes['cabin-telemetry'].hidden=false;nodes['world-hud'].dataset.flight='true';nodes['sol'].textContent='SOL 01';}
 specialAtlasContext(){return null;}
 updateWaypoint(){writes.push('base waypoint');nodes['map-title'].textContent='Astra carrier plan';nodes['waypoint-label'].textContent='Garage route';}
 map(){writes.push('base map');}
}
const ctx=vm.createContext({document:doc,console});
const modules=new Map;
const actual=new Set(['gale-walk-experiment-v325.mjs','gale-survey-source-v218.mjs','planet-survey-authorization-v171.mjs','survey-solar-clock-v175.mjs','planet-solar-time-v147.mjs','astra-pilot-hud-v152.mjs','planet-survey-map-raster-v172.mjs','planet-surface-map-ui-v169.mjs','survey-log-map-v314.mjs','survey-observation-state-v306.mjs','planet-surface-v168.mjs','mars-olympus-ground-entry-v287.mjs','mars-ctx-ground-sites-v289.mjs','europa-fom-map-v212.mjs','surface-world-mobile-controls-v149.mjs','map-atlas-bridge-v135.mjs']);
function module(name,importer=null){
 if(modules.has(name))return modules.get(name);
 let m;if(actual.has(name)){const text=load(resolve(name==='map-atlas-bridge-v135.mjs'?source:stage,'src',name));m=new vm.SourceTextModule(text,{context:ctx,identifier:name});}
 else {const code=importer?.source||'';const re=/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g;const found=[...code.matchAll(re)].find(x=>basename(x[2])===name);let exports=(found?.[1]||'').split(',').map(s=>s.trim().split(/\s+as\s+/)[0]).filter(Boolean);if(name==='venus-venera-history-v186.mjs')exports=['mountVenusVeneraReference','clearVenusVeneraReference'];if(name==='gale-rems-history-v183.mjs')exports=['mountGaleREMSReference','clearGaleREMSReference'];if(name==='venus-ovda-observation-v173.mjs')exports=['isRegionalObservation','isOvdaObservation','openOvdaObservation','stepOvdaObservation','lookOvdaObservation','frameOvdaObservation','ovdaInstrument','drawOvdaMap','clearOvdaObservation'];if(name==='carrier-state-v124-dock.mjs')exports=[...new Set([...exports,'carrierTarget','isCarrierVisit','stepCarrierVisit'])];if(name==='astra-pilot-state-v127.mjs')exports=[...new Set([...exports,'ASTRA','astraStatus'])];m=new vm.SyntheticModule(exports,function(){for(const x of exports)this.setExport(x,x==='SurfaceWorld'?Base:x==='isCarrierVisit'||x==='bridgePilotAt'?()=>true:x==='ASTRA'?{exitSpeedGameMps:12}:x==='astraStatus'?()=>({speedGameMps:0}):()=>{});},{context:ctx,identifier:name});}
 modules.set(name,m);return m;
}
async function boot(){const top=module('surface-world-mobile-controls-v149.mjs');const bridge=module('map-atlas-bridge-v135.mjs');
 const link=(dep,ref)=>module(basename(dep),{source:load(resolve(ref.identifier==='map-atlas-bridge-v135.mjs'?source:stage,'src',ref.identifier))});
 await top.link(link);await top.evaluate();await bridge.link(link);await bridge.evaluate();return [top.namespace.SurfaceWorld,bridge.namespace.installMapAtlasBridge];}
const canvas={width:320,height:320,getContext(){return this.ctx;},ctx:{marks:[],fillRect(){},beginPath(){},arc(x,z,r){this.marks.push([this.fillStyle,x,z,r]);},fill(){}}};
if(typeof vm.SourceTextModule!=='function'){test('run exact survey map VM regression with Node VM modules enabled',()=>{const r=spawnSync(process.execPath,['--experimental-vm-modules','--test',fileURLToPath(import.meta.url)],{encoding:'utf8'});assert.equal(r.status,0,r.stdout+'\n'+r.stderr);});}else test('exact active survey map and current atlas bridge: Earth, Moon, inactive carrier; atlas header stable while minimap paints',async()=>{
 const html=load(resolve(source,'index.html'));
 assert.match(html,/<script type="module" src="src\/menu-v142\.mjs(?:\?rev=0\.10\.55\.\d+)?"/);assert.match(html,/"\.\/src\/surface-world-mobile-controls-v149.mjs": "\.\/src\/surface-world-mobile-controls-v149.mjs\?rev=0\.10\.55\.231"/);assert.match(html,/"\.\/src\/map-atlas-bridge-v135.mjs":/);
 const [World,install]=await boot();const w=new World();w.m={carrierVisit:{mode:'carrier'},anchor:[1,2,3]};w.root={dataset:{}};w._carrierView={deck:true,scene:{add(){}}};w.settings={camera:'first-person'};w.syncAstraGameControls=()=>{};w.syncMobileCommands=()=>{};w.updateHUD();assert.equal(w.root.dataset.bridgeView,'pilot');assert.match(nodes['world-host'].getAttribute('aria-label'),/Astra manual pilot/);assert.equal(nodes['flight-telemetry'].hidden,false);
 const before=JSON.stringify(w.m);
 w.planetSurface={active:true,profile:{name:'Earth'},field:{size:{x:100,z:100},bounds:{min:{x:-50,z:-50}},resolution:2,grid:[1,2,3,4]},position:{x:8,z:0},anchor:{x:0,z:0},measured:true};
 const radar=nodes['world-map'],title=nodes['map-title'],label=nodes['waypoint-label'];
 w.atlasBridge=install({mission:w.m,overlay,doc,context:()=>w.specialAtlasContext()||{localLabel:'Carrier plan'},canScope:()=>false,canGlobal:()=>false,chooseScope:()=>false,refreshLocal:()=>{w.updateWaypoint();w.map(canvas,true);},importAtlas:async()=>({mountAstronomyAtlas:()=>({destroy(){}})})});
 // Exercise actual surface HUD update, not only the expanded-map method.
 const surface=modules.get('planet-surface-v168.mjs').namespace;
 Object.assign(w.planetSurface,{weather:{temperatureK:290,pressurePa:101325,windMps:0},clock:{localSolarHours24:12},elapsed:0});
 w.root.dataset.bridgeDisplay='stale-pilot-focus';w.updateHUD();surface.surfaceInstrument(w);
 assert.equal(nodes['radar-caption'].textContent,'EARTH TERRAIN');assert.equal(w.root.dataset.bridgeView,'');assert.equal(w.root.dataset.bridgeDisplay,'');assert.equal(nodes['flight-telemetry'].hidden,true);assert.equal(nodes['cabin-telemetry'].hidden,true);assert.equal(nodes['world-hud'].dataset.flight,'false');assert.equal(nodes['sol'].textContent,'LOCAL SURVEY');assert.equal(nodes['equipped-card'].hidden,true);assert.match(nodes['world-host'].getAttribute('aria-label'),/Earth local surface survey/);assert.equal(nodes['world-host'].getAttribute('aria-description'),null);assert.equal(w._astraHudManaged,false);
 w.updateWaypoint();w.map(canvas,true);
 const nav=dialog.children[0].children[1],localButton=nav.children[0];
 assert.equal(localButton.textContent,'Earth terrain');assert.equal(radar.getAttribute('aria-label'),'Expand Earth local terrain map');assert.equal(nodes['radar-caption'].textContent,'EARTH TERRAIN');
 assert.equal(title.textContent,'Earth / local terrain');assert.match(label.textContent,/Silver: return beacon · 8\.0 m/);assert.match(label.textContent,/Walk within 5 m/);assert.equal(nodes['waypoint-form'].hidden,true);
 assert.deepEqual(canvas.ctx.marks.slice(-2),[['#aab2ba',160,160,5],['#ffffff',185.6,160,3]]);
 await w.atlasBridge.open();assert.equal(title.textContent,'Celestial reference atlas');w.updateWaypoint();w.map(canvas,false);w.map(canvas,true);assert.equal(title.textContent,'Celestial reference atlas');assert.match(nodes['map-subtitle'].textContent,/SOLAR SYSTEM/);
 w.atlasBridge.back();assert.equal(title.textContent,'Earth / local terrain');assert.equal(localButton.textContent,'Earth terrain');
 w.planetSurface.position.x=4.6;w.updateWaypoint();assert.match(label.textContent,/4\.6 m away.*Close map and use E/);
 w.planetSurface.profile.name='Moon';w.planetSurface.measured=false;w.updateWaypoint();assert.equal(localButton.textContent,'Moon terrain');assert.match(nodes['map-subtitle'].textContent,/source reconstruction/);
 // Exact close routine, mocked out rendering/HUD base side-effects only.
 w.scene={add(){}};w.release=()=>{};w.cameraFrame=()=>{};w.onNotice=()=>{};w.overlay=null;
 assert.equal(surface.closePlanetSurface(w),true);assert.equal(w.planetSurface,null);assert.equal(w.root.dataset.bridgeView,'pilot');assert.equal(nodes['flight-telemetry'].hidden,false);assert.equal(nodes['equipped-card'].hidden,false);assert.match(nodes['world-host'].getAttribute('aria-label'),/Astra manual pilot/);assert.match(nodes['world-host'].getAttribute('aria-description'),/carrier control/);w.updateWaypoint();assert.equal(nodes['radar-caption'].textContent,'CARRIER PLAN');assert.equal(radar.getAttribute('aria-label'),'Expand Astra carrier floor plan');w.map(canvas,true);assert.equal(localButton.textContent,'Carrier plan');assert.equal(title.textContent,'Astra carrier plan');assert.equal(label.textContent,'Garage route');assert.equal(writes.at(-1),'base map');assert.equal(JSON.stringify(w.m),before);
});
