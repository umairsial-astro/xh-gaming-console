import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
if(typeof vm.SourceTextModule!=='function')test('exact manual atmospheric HUD VM test',()=>{const p=spawnSync(process.execPath,['--experimental-vm-modules','--test',fileURLToPath(import.meta.url)],{encoding:'utf8'});assert.equal(p.status,0,p.stdout+'\n'+p.stderr);});
else test('actual two active HUD layers report neutral atmospheric flight and both vertical controls without changing game state',async()=>{
 const ids=['coordinates','flight-alt','flight-speed','flight-mode','weather-reading','objective','objective-distance','local-space-button','local-space-phase','local-space-progress','radar-caption','world-map','world-host','world-controls','travel-mode-button','world-interact','interaction-text','mini-map','large-map'];
 const elements=Object.fromEntries(ids.map(id=>[id,{textContent:'',hidden:false,attrs:{},setAttribute(k,v){this.attrs[k]=v;}}]));
 const doc={getElementById:id=>elements[id]||null};
 class Base{updateHUD(){elements.objective.textContent='Legacy climb';elements['flight-mode'].textContent='Legacy climb';}map(){}}
 const ctx=vm.createContext({document:doc,console});
 const source=async(file,BaseClass)=>{
  const src=readFileSync(process.env.WTS_PREVIOUS?process.env.WTS_PREVIOUS+'/src/'+file:new URL('../src/'+file,import.meta.url),'utf8');
  const mod=new vm.SourceTextModule(src,{context:ctx,identifier:file});
  await mod.link(dep=>{
   const names=([...src.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g)].find(x=>x[2]===dep)?.[1]||'').split(',').map(x=>x.trim().split(/\s+as\s+/)[0]).filter(Boolean);
   return new vm.SyntheticModule(names,function(){for(const x of names)this.setExport(x,x==='SurfaceWorld'?BaseClass:x==='ENV'?{extentM:1e6}:x==='MANUAL'?{boundaryM:120000}:x==='manualStatus'?m=>m.fixtureManual||null:x==='isManualSpace'?m=>!!m.fixtureManual:x==='isLocalSpace'?()=>false:x==='isCarrierVisit'?m=>!!m.carrierVisit:x==='coordinateLabel'?()=> 'GAME 4.63374° S, 137.38204° E':()=>false);},{context:ctx,identifier:dep});
  });await mod.evaluate();return mod.namespace.SurfaceWorld;
 };
 const Continuity=await source('surface-world-manual-continuity-v124.mjs',Base);
 const Controls=await source('surface-world-controls-v126.mjs',Continuity);
 const w=new Controls();w.root={querySelector(){return null}};w.stage={host:{dataset:{}}};w.ensurePrecisionButton=()=>null;
 w.m={surface:{flight:{piloting:true,altitudeM:245,landing:false},travel:{mode:'travel'}},fixtureManual:{positionM:[-1064,272,2000],groundClearanceM:245,altitudeM:272,speedGameMps:15/3.6,velocityGameMps:[0,-15/3.6,0],relativeM:[994,120028,0],distanceM:120032,aboveBoundary:false,globalFlight:false,lowReserve:false,noFuel:false},manualSpace:{emergency:false},owner:'surveyor',anchor:[-1064,27,2000]};
 for(const dy of [-15/3.6,0,15/3.6]){
  w.m.fixtureManual.velocityGameMps[1]=dy;const before=JSON.stringify(w.m);w.updateHUD();
  assert.match(elements.objective.textContent,/^Manual atmospheric flight · .* below space boundary$/);
  assert.match(elements['objective-distance'].textContent,/W climb · S descend · Shift\+W\/S vertical boost/);
  assert.match(elements['flight-mode'].textContent,/Manual atmospheric flight/);
  assert.match(elements['world-controls'].textContent,/W\/S climb \/ descend · Shift\+W\/S vertical boost/);
  assert.match(elements['flight-alt'].textContent,/245 m/);
  assert.equal(JSON.stringify(w.m),before,'HUD must not mutate owner, coordinates, speed, direction or mission');
 }
 w.m.fixtureManual.lowReserve=true;w.updateHUD();assert.match(elements['flight-mode'].textContent,/LOW RESERVE/);
 w.m.fixtureManual.lowReserve=false;w.m.fixtureManual.noFuel=true;w.updateHUD();assert.match(elements['flight-mode'].textContent,/NO FUEL · COASTING/);
 w.m.fixtureManual.noFuel=false;w.m.fixtureManual.aboveBoundary=true;w.m.fixtureManual.altitudeM=120300;w.updateHUD();assert.match(elements.objective.textContent,/Astra approach/);assert.match(elements['flight-mode'].textContent,/Manual free flight/);
 w.m.fixtureManual=null;w.updateHUD();assert.match(elements.objective.textContent,/W\/S vertical/);assert.match(elements['objective-distance'].textContent,/W climbs · S descends/);
 w.m.surface.flight.landing=true;w.updateHUD();assert.equal(elements.objective.textContent,'Surveyor landing');
});
