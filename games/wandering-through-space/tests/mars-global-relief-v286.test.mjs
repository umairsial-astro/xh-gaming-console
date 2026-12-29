import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {makeMission} from '../src/state-mars-v119.mjs';
import {setWaypoint} from '../src/radar-mars-v119.mjs';
import {drawMarsContextMap,releaseMarsReliefMap,marsReliefMapStatus,MARS_RELIEF_MAP} from '../src/mars-context-map-v138.mjs';
const meta=JSON.parse(readFileSync(new URL('../assets/mars-global-16ppd/relief/manifest.json',import.meta.url)));
const sha=b=>createHash('sha256').update(b).digest('hex');
test('whole MOLA16 registered source elevation chart exact in-game asset, full source cells not fabricated',()=>{
 assert.equal(meta.tileCount,288);assert.deepEqual(meta.nativeGrid,[5760,2880]);assert.deepEqual(meta.displayGrid,[2880,1440]);assert.deepEqual(meta.rangeM,[-8177,21171]);assert.equal(meta.sourceReindexedSHA256,'d1cb5b51cdd356c30f7aab224d3f6fc3c98d1bb6b3d7f03b6d283aeb771d21b4');assert.equal(meta.displayPostingMEquatorial,7410);
 const bytes=readFileSync(new URL('../assets/mars-global-16ppd/relief/mars-mola16-relief.webp',import.meta.url));assert.equal(sha(bytes),meta.webpSHA256);assert.equal(bytes.length,meta.bytes);assert.match(meta.meaning,/not photograph/);assert.match(meta.meaning,/no collision or movement/i);
});
test('global relief layer only demands when selected, actual named geographic markers and mission preserved, late release ignored',()=>{
 const previous=globalThis.Image,requests=[],draws=[],labels=[];
 globalThis.Image=class {set src(u){this.url=u;requests.push(this);}};
 const ctx={fillRect(){},beginPath(){},moveTo(){},lineTo(){},arc(){},stroke(){},fill(){},closePath(){},save(){},restore(){},rect(){},clip(){},fillText(s){labels.push(s);},drawImage(image,...bounds){draws.push({url:image.url,bounds});}};
 const canvas={width:720,height:360,getContext:()=>ctx},m=makeMission();setWaypoint(m,18,-24);const before=JSON.stringify(m);let ready=0;
 try{
  releaseMarsReliefMap();drawMarsContextMap(canvas,m);assert.equal(requests.length,1);assert.match(requests[0].url,/MDIM/);assert.equal(marsReliefMapStatus(),'idle');
  requests[0].onload();drawMarsContextMap(canvas,m);assert.match(draws.at(-1).url,/MDIM/);
  drawMarsContextMap(canvas,m,{layer:'relief',onReady:()=>ready++});assert.equal(requests.length,2);assert.equal(requests[1].url,MARS_RELIEF_MAP.url);assert.equal(marsReliefMapStatus(),'loading');
  const initial=requests[1].onload;initial();assert.equal(ready,1);labels.length=0;drawMarsContextMap(canvas,m,{layer:'relief'});assert.equal(draws.at(-1).url,MARS_RELIEF_MAP.url);assert.deepEqual(draws.at(-1).bounds,[0,0,720,360]);assert(labels.includes('Olympus Mons'));assert(labels.includes('Valles Marineris'));assert(labels.includes('Hellas Planitia'));assert.equal(JSON.stringify(m),before);
  releaseMarsReliefMap();assert.equal(marsReliefMapStatus(),'idle');initial();assert.equal(ready,1);drawMarsContextMap(canvas,m,{layer:'relief'});assert.equal(requests.length,3);requests[2].onerror();assert.equal(marsReliefMapStatus(),'unavailable');drawMarsContextMap(canvas,m,{layer:'relief'});assert.equal(requests.length,3);assert.equal(JSON.stringify(m),before);
 }finally{releaseMarsReliefMap();globalThis.Image=previous;}
});
