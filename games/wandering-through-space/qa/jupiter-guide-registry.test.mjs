import {TITAN_CASSINI_GUIDE} from '../src/field-guide-titan-v274.mjs';
import {TRITON_GUIDE} from '../src/field-guide-triton-v268.mjs';
import {CALLISTO_GUIDE} from '../src/field-guide-callisto-v263.mjs';
import {IO_GUIDE} from '../src/field-guide-io-v262.mjs';
import {DEIMOS_GUIDE} from '../src/field-guide-deimos-v260.mjs';
import {PHOBOS_GUIDE} from '../src/field-guide-phobos-v256.mjs';
import {CRAB_FERMI_GUIDE} from '../src/crab-fermi-guide-v242.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import crypto from 'node:crypto';import {OBJECTS,modelGroup,filterObjects} from '../src/field-guide-controls-v137.mjs';import {JUPITER_GUIDE} from '../src/field-guide-jupiter-v174.mjs';import {WEBB_GUIDE_OBJECTS,SGRA_EHT_GUIDE} from '../src/ice-giant-webb-v179.mjs';import {NEPTUNE_OPAL_GUIDE} from '../src/field-guide-neptune-opal-v181.mjs';import {ENCELADUS_CASSINI_GUIDE} from '../src/field-guide-enceladus-v185.mjs';import {GANYMEDE_GUIDE} from '../src/field-guide-ganymede-v189.mjs';
const source=fs.readFileSync(new URL('../src/field-guide-controls-v137.mjs',import.meta.url),'utf8');
const digest=x=>crypto.createHash('sha256').update(x).digest('hex');const registry=source.match(/export const OBJECTS=Object\.freeze\([\s\S]*?\nexport const modelGroup/)[0];
test('Historical 37-entry model registry, grouping and search unchanged; fourteen authentic source-backed astronomy entries appended',()=>{
 // Original pre-Jupiter registry fingerprint is exactly preserved, not
 // recomputed from a changed current registry. Strip only the explicitly
 // authorized source-module suffix, then compare to the original digest.
 const suffix='rocks,JUPITER_GUIDE,WEBB_GUIDE_OBJECTS,NEPTUNE_OPAL_GUIDE,ENCELADUS_CASSINI_GUIDE,GANYMEDE_GUIDE,PHOBOS_GUIDE,DEIMOS_GUIDE,SGRA_EHT_GUIDE,CRAB_FERMI_GUIDE,IO_GUIDE,CALLISTO_GUIDE,TRITON_GUIDE,TITAN_CASSINI_GUIDE';
 assert.equal(registry.split(suffix).length,2);assert.equal(digest(registry.replace(suffix,'rocks')),'61da6d65ccb9cd537c9572cf02ca7a11a908208c14d7ce7ff289b0561897d0ad');
 const grouping=source.match(/const grouping=o=>[^\n]+/)[0],filter=source.match(/export function filterObjects\([^\n]+\}/)[0].replace('export ','');
 assert.equal(digest(grouping),'1117800e4edabc3a3a060e9a5885fed62a6531407cd5b25302799ecd09fab30c');
 assert.equal(digest(filter.replace('function filterObjects','export function filterObjects')),'6db5f7393f68b7801a6e34e706414312b4b874de1dd5a68a2cbe118834898ff1');
 const fixture=[{id:'astronaut',name:'Antropik astronaut',category:'Life support',text:'Suit',source:'Antropik'},JUPITER_GUIDE],api=new Function('OBJECTS',grouping+';'+filter+';return {grouping,filterObjects}')(fixture);
 assert.equal(api.grouping(JUPITER_GUIDE),'Astronomy');assert.deepEqual(api.filterObjects('jupiter cassini','Astronomy'),[JUPITER_GUIDE]);assert.deepEqual(api.filterObjects('jupiter','Vehicles & crew'),[]);assert.deepEqual(api.filterObjects('','Vehicles & crew'),[fixture[0]]);
 const additions=[JUPITER_GUIDE,...WEBB_GUIDE_OBJECTS,NEPTUNE_OPAL_GUIDE,ENCELADUS_CASSINI_GUIDE,GANYMEDE_GUIDE,PHOBOS_GUIDE,DEIMOS_GUIDE,SGRA_EHT_GUIDE,CRAB_FERMI_GUIDE,IO_GUIDE,CALLISTO_GUIDE,TRITON_GUIDE,TITAN_CASSINI_GUIDE],ids=['jupiter-cassini','uranus-webb','neptune-webb','neptune-opal-2018c','enceladus-cassini','ganymede-galileo-voyager','phobos-willner-shape','deimos-thomas-shape','sgra-eht','crab-fermi-profile','io-galileo-voyager','callisto-galileo-voyager','triton-voyager','titan-cassini'];
 assert.equal(OBJECTS.length,51);assert.equal(new Set(OBJECTS.map(o=>o.id)).size,51);assert(Object.isFrozen(OBJECTS));assert.deepEqual(additions.map(o=>o.id),ids);
 for(let i=0;i<additions.length;i++){const o=additions[i];assert.equal(OBJECTS[37+i],o,'same authored source spec identity');assert.equal(modelGroup(o),'Astronomy');assert(o.text&&o.source&&o.fact&&o.links.length>0);}
 const queries=['jupiter cassini','uranus webb','neptune webb','neptune opal','enceladus cassini','ganymede galileo voyager','phobos willner','deimos thomas','sagittarius eht','crab fermi','io pele','callisto valhalla','triton voyager','titan cassini'];for(let i=0;i<queries.length;i++){assert.deepEqual(filterObjects(queries[i],'Astronomy'),[additions[i]]);assert.deepEqual(filterObjects(queries[i],'Vehicles & crew'),[]);}
 assert.deepEqual(filterObjects('','Vehicles & crew').map(o=>o.id),['astronaut','ship','hab','rover','carrier','hovercar']);
 // Keep the original native render/disposal/ring controls and async guard;
 // verify each later authentic entry also has its own route and cleanup.
 for(const exact of ['if(spec.id===TRITON_GUIDE.id)return loadTritonGuideGlobe(', 'disposeTritonGuideGlobe(model)','if(spec.id===JUPITER_GUIDE.id)return loadJupiterGuideGlobe()','disposeGuideNativeGlobe(model)','Show full faint ring system','if(this.dead||token!==this.token)','if(spec.fixedPlate)return loadWebbIceGiantPlate(spec)','if(spec.id===SGRA_EHT_GUIDE.id)return loadSgrAEHTPlate(spec)','if(spec.profileOnly){const controller=new AbortController()','if(spec.id===NEPTUNE_OPAL_GUIDE.id)return loadNeptuneOpalGuideGlobe(','if(spec.id===ENCELADUS_CASSINI_GUIDE.id)return loadEnceladusCassiniGuideGlobe(','if(spec.id===GANYMEDE_GUIDE.id)return loadGanymedeGuideGlobe(','disposeWebbIceGiantPlate(model)','disposeNeptuneOpalGuideGlobe(model)','disposeEnceladusCassiniGuideGlobe(model)','disposeGanymedeGuideGlobe(model)','if(spec.id===PHOBOS_GUIDE.id)return loadPhobosGuideShape(','disposePhobosGuideShape(model)','if(spec.id===DEIMOS_GUIDE.id)return loadDeimosGuideShape(','disposeDeimosGuideShape(model)','if(spec.id===IO_GUIDE.id)return loadIoGuideGlobe(','disposeIoGuideGlobe(model)','if(spec.id===CALLISTO_GUIDE.id)return loadCallistoGuideGlobe(','disposeCallistoGuideGlobe(model)'])assert(source.includes(exact),exact);
});
