import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {MOLA16,createMola16Store,activeMola16Keys} from '../src/mars-mola16-v144.mjs';
import {expandedGaleHeight} from '../src/gale-wide-height-v126.mjs';
import {galeLocalOffset,GALE_SITE} from '../src/gale-measured-terrain-v118.mjs';
import {beginGeodesic,geodesicClearance} from '../src/mars-geodesic-flight-v133.mjs';
import {activateGroundFrame,makeGroundFrame,groundFrameRevision,remoteSourceHeight} from '../src/mars-ground-frame-v134.mjs';
import {rawTerrain,terrainHeight,ensureSurface} from '../src/surface-physics-core-mars-v118.mjs';
import {makeMission,saveSlot,loadSlot} from '../src/state-mars-v119.mjs';
import {prepareMola16Mission,tickMola16Mission,releaseMola16Mission,mola16ViewKeys} from '../src/mars-mola16-mission-v144.mjs';
import {elevationTierAtGeo} from '../src/mars-coverage-v143.mjs';
import {manualMappedLocation} from '../src/manual-space-state-v124.mjs';
const ff=async url=>new Response(await readFile(new URL(url)),{status:200});
const target={latitudeDeg:18.65,longitudeDeg:-133.8},frame=()=>makeGroundFrame(beginGeodesic(...galeLocalOffset(target.latitudeDeg,target.longitudeDeg)));
const near=(a,b,e=.00001)=>assert(Math.abs(a-b)<e,JSON.stringify({a,b}));
test('MOLA16 active source changes true remote terrain and cache revision while all higher-priority Gale samples stay identical',async()=>{
 activateGroundFrame(null);const site=galeLocalOffset(target.latitudeDeg,target.longitudeDeg),old=expandedGaleHeight(...site),refs=[[0,0],[300,0],[2000,0],[20000,0],[200000,0]],before=refs.map(p=>expandedGaleHeight(...p));
 const store=createMola16Store({fetchImpl:ff});let next=await store.prepareAround(-4.6,137.4);assert(next.ok);const rev=groundFrameRevision();assert(store.commit(next,{terrainInactive:true}).ok);assert(groundFrameRevision()>rev);assert.deepEqual(refs.map(p=>expandedGaleHeight(...p)),before,'2m/12m/128/32 source hierarchy unchanged');
 next=await store.prepareAround(target.latitudeDeg,target.longitudeDeg);assert(next.ok);assert(store.commit(next,{terrainInactive:true}).ok);const expected=20037.84-GALE_SITE.datumElevationM;near(expandedGaleHeight(...site),expected);assert.equal(elevationTierAtGeo(target).id,'mola16');assert.equal(elevationTierAtGeo({latitudeDeg:-4.6,longitudeDeg:137.4}).id,'gale-local');assert(Math.abs(old-expected)>1);
 const f=frame();activateGroundFrame(f);near(remoteSourceHeight(f,0,0,expandedGaleHeight),expected);near(rawTerrain(0,0),expected);near(terrainHeight(0,0),expected,.01);
 const geo=beginGeodesic(...site),h=geodesicClearance(geo,0,30000);near(h.terrainM,expected);near(h.clearanceM,30000-expected);
 store.dispose({terrainInactive:true});activateGroundFrame(null);
});
test('actual mission preload/commit before ground handoff, source keys save and exact terrain restored; failed restore cannot silently fallback',async()=>{
 const m=ensureSurface(makeMission()),f=m.surface.flight||=( {} );Object.assign(f,{piloting:true,altitudeM:170,x:0,z:0,heading:0});
 m.spaceTravel={anchor:{x:0,z:0,sourceGroundM:terrainHeight(0,0)},phase:'orbit'};m.manualSpace={positionM:[0,120000,0],geodesic:beginGeodesic(...galeLocalOffset(target.latitudeDeg,target.longitudeDeg))};m.vehicleControl={owner:'surveyor'};
 assert((await prepareMola16Mission(m,{fetchImpl:ff})).ok);const world={m,stage:{host:{dataset:{}}},disposed:false};const p0=JSON.stringify(m.player),q0=JSON.stringify(m.manualSpace),anchor=JSON.stringify(m.spaceTravel.anchor);tickMola16Mission(world,0);
 for(let i=0;i<100&&!m.mola16Source;i++)await new Promise(r=>setTimeout(r,10));assert(m.mola16Source);assert(m.mola16Source.keys.length<=9);assert.equal(JSON.stringify(m.player),p0);assert.equal(JSON.stringify(m.manualSpace),q0);assert.equal(JSON.stringify(m.spaceTravel.anchor),anchor);
 const h=manualMappedLocation(m);near(h.terrainM,20037.84-GALE_SITE.datumElevationM);near(h.clearanceM,m.spaceTravel.anchor.sourceGroundM+120000-h.terrainM);
 m.groundFrame=frame();activateGroundFrame(m.groundFrame);m.phase='surface';delete m.manualSpace;delete m.spaceTravel;m.player.positionM=[0,terrainHeight(0,0),0];const y=m.player.positionM[1],savedKeys=m.mola16Source.keys.slice();
 const map=new Map(),storage={getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)};assert(saveSlot(storage,1,m).ok);releaseMola16Mission(m);assert.equal(activeMola16Keys().length,0);
 const restored=loadSlot(storage,1).mission;assert.deepEqual(restored.mola16Source.keys,savedKeys);let restoredResult=await prepareMola16Mission(restored,{fetchImpl:async()=>{throw Error('source offline');}});assert(!restoredResult.ok);assert.equal(restored.player.positionM[1],y);assert.equal(activeMola16Keys().length,0);
 restoredResult=await prepareMola16Mission(restored,{fetchImpl:ff});assert(restoredResult.ok);activateGroundFrame(restored.groundFrame);near(terrainHeight(0,0),y,.01);assert.deepEqual(activeMola16Keys(),savedKeys);
 releaseMola16Mission(restored);activateGroundFrame(null);
});

test('view-driven source region requests only needed 15-degree tiles, including dateline and bounded polar fallback',()=>{assert.equal(mola16ViewKeys({latitudeDeg:7.5,longitudeDeg:7.5}).length,1);const across=mola16ViewKeys({latitudeDeg:0,longitudeDeg:179.99});assert(across.length<=9&&across.some(k=>k.endsWith(':0'))&&across.some(k=>k.endsWith(':23')));assert(mola16ViewKeys({latitudeDeg:89.99,longitudeDeg:179.99}).length<=9);});
