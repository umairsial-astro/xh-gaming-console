import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
const root=resolve(process.env.WTS_GAME_ROOT||new URL('../',import.meta.url).pathname);
const expected=process.env.WTS_EXPECT_MENU||'menu-v133.mjs';
const read=p=>readFile(resolve(root,p),'utf8');
const exists=async p=>assert((await stat(resolve(root,p))).isFile(),`${p} missing`);
const imported=(s,name)=>s.includes(name);
test(`index selects ${expected} with active gameplay and equipment guide`,async()=>{
 const html=await read('index.html');
 const scripts=[...html.matchAll(/<script\b[^>]*\btype=["']module["'][^>]*\bsrc=["']([^"']+)["'][^>]*>/g)].map(m=>m[1].split('?')[0]);
 assert.deepEqual(scripts,[`src/${expected}`],'entrypoint stale, absent or ambiguous');
 const active=await read(scripts[0]);
 const version=expected.match(/v(\d+)/)[1];
 const world=['132','133'].includes(version)?'surface-world-dock-slab-v131.mjs':['130','131','132','133'].includes(version)?'surface-world-dock-view-v130.mjs':['128','129'].includes(version)?'surface-world-astra-pilot-v127.mjs':['126','127'].includes(version)?'surface-world-ownership-v126.mjs':version==='125'?'surface-world-hab-repair-v125.mjs':version==='121'?'surface-world-controls-v124.mjs':version==='120'?'surface-world-pickup-v120.mjs':version==='119'?'surface-world-space-pilot-v119.mjs':version==='118'?'surface-world-fpp-v118.mjs':version==='117'?'surface-world-manual-v117-dock.mjs':version==='116'?'surface-world-manual-v116.mjs':version==='115'?'surface-world-motion-v115.mjs':`surface-world-v${version}.mjs`;
 assert(imported(active,`./${world}`),'entrypoint does not load current world');
 assert(imported(active,['125','126','127','128','129','130','131','132','133'].includes(version)?'./field-guide-immersive-hab-v125.mjs':['119','120','121'].includes(version)?'./field-guide-immersive-v119.mjs':['117','118'].includes(version)?'./field-guide-machinery-v117.mjs':'./field-guide-v110.mjs'),'equipment guide not selected');
 assert(imported(active,version==='133'?'./cinematic-v131.mjs':'./cinematic-v103.mjs'));
 let w=`src/${world}`;
 const visited=new Set();
 while(!visited.has(w)){
  visited.add(w);const s=await read(w);
  const base=s.match(/import\s*\{\s*SurfaceWorld\s+as\s+(?:Base|PilotBase)\s*\}\s*from\s*['"]([^'"]+)['"]/);
  if(!base)break;w=resolve(root,dirname(w),base[1]).slice(root.length+1);
 }
 const core=['125','126','127','128','129','130','131','132','133'].includes(version)?'src/surface-world-core-mars-v125.mjs':version==='121'?'src/surface-world-core-mars-v121.mjs':['119','120'].includes(version)?'src/surface-world-core-mars-v119.mjs':['117','118'].includes(version)?'src/surface-world-core-motion-v117.mjs':['115','116'].includes(version)?'src/surface-world-core-motion-v115.mjs':version==='113'?'src/surface-world-core-v113.mjs':'src/surface-world-v111.mjs';for(const x of [core])assert(visited.has(x),`missing inheritance layer ${x}`);
 const v111=await read(core);assert(imported(v111,'./astra-equipment-material-v117.mjs')||imported(v111,'./astra-equipment-v110.mjs')||imported(v111,'./equipment-props-v110.mjs'),'equipment import absent');
 assert(imported(v111,'./travel-mode-v110.mjs'),'travel mode absent');assert(imported(v111,'./map-atlas-bridge-v109.mjs'),'atlas bridge absent');
 if(['112','113','115','116'].includes(version)){const v112=await read(version==='116'?'src/surface-world-motion-carrier-v116.mjs':`src/${world}`);assert(imported(v112,version==='116'?'./carrier-state-v116.mjs':'./carrier-state-v110.mjs'),'carrier state absent');assert(imported(v112,version==='116'?'./carrier-art-v116.mjs':'./carrier-art-v110.mjs'),'carrier art absent');}
 if(['113','115','116'].includes(version)){assert(imported(v111,'./surface-physics-v113.mjs'));assert(imported(await read('src/surface-physics-v113.mjs'),'./flight-v113.mjs'));}
 if(['126','127','128','129','130','131','132','133'].includes(version)){assert(visited.has('src/surface-world-hab-repair-v126.mjs'));assert(visited.has('src/surface-world-controls-v126.mjs'));assert(visited.has('src/surface-world-pickup-rover-v126.mjs'));assert(visited.has('src/surface-world-rover-v125.mjs'));assert(visited.has('src/surface-world-manual-continuity-v124.mjs'));} if(version==='125'){assert(visited.has('src/surface-world-controls-v125.mjs'));assert(visited.has('src/surface-world-instruments-v125.mjs'));assert(visited.has('src/surface-world-expedition-v125.mjs'));assert(visited.has('src/surface-world-rover-v125.mjs'));assert(visited.has('src/surface-world-manual-continuity-v124.mjs'));assert(imported(v111,'./render-stage-continuity-v124.mjs'));assert(imported(v111,'./surface-art-mars-rigid-v122.mjs'));} if(version==='121'){assert(visited.has('src/surface-world-instruments-v124.mjs'));assert(visited.has('src/surface-world-expedition-v122.mjs'));assert(visited.has('src/surface-world-pickup-rover-v121.mjs'));assert(visited.has('src/surface-world-rover-v121.mjs'));assert(visited.has('src/surface-world-space-pilot-upgrade-v121.mjs'));assert(visited.has('src/surface-world-manual-upgrade-v121.mjs'));assert(imported(v111,'./render-stage-orbit-v123.mjs'));assert(imported(v111,'./surface-audio-astra-v120.mjs'));} if(version==='120'){assert(visited.has('src/surface-world-space-pilot-v120.mjs'));assert(visited.has('src/surface-world-pilot-v120.mjs'));assert(visited.has('src/surface-world-manual-v120.mjs'));assert(visited.has('src/surface-world-machinery-mars-v119.mjs'));} if(version==='119'){assert(visited.has('src/surface-world-pilot-v119.mjs'));assert(visited.has('src/surface-world-manual-v119.mjs'));assert(visited.has('src/surface-world-machinery-mars-v119.mjs'));assert(imported(v111,'./surface-art-mars-v118.mjs'));assert(imported(v111,'./surface-physics-machinery-mars-v118.mjs'));assert(imported(v111,'./weather-art-mars-v119.mjs'));} if(version==='118'){assert(visited.has('src/surface-world-pilot-v117.mjs')); assert(visited.has('src/surface-world-manual-v117-dock.mjs'));} if(['117','118'].includes(version)){assert(visited.has('src/surface-world-motion-carrier-v117-dock.mjs'));assert(visited.has('src/surface-world-machinery-v117.mjs'));assert(imported(v111,'./render-stage-material-v117.mjs'));assert(imported(v111,'./surface-art-geology-v117.mjs'));assert(imported(v111,'./surface-physics-machinery-v117.mjs'));} if(version==='116'){assert(visited.has('src/surface-world-motion-carrier-v116.mjs'));const manual=await read('src/surface-world-manual-v116.mjs');assert(imported(manual,'./manual-space-state-v116.mjs'));assert(imported(manual,'./manual-space-art-v116.mjs'));}
 for(const file of ['src/field-guide-v110.mjs','src/cinematic-v103.mjs','src/travel-mode-v110.mjs','src/map-atlas-bridge-v109.mjs'])await exists(file);
});
