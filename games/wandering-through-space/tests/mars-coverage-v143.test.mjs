import {test} from 'node:test';import assert from 'node:assert/strict';
import {galeCoordinates} from '../src/gale-measured-terrain-v118.mjs';
import {MARS_SOURCE_TIER,elevationTierAtGeo,opticalAtCurrentTile,globalMapPixelM,ctxCoverageStatus,equiMatrix,planReferenceTiles} from '../src/mars-coverage-v143.mjs';
const g=(latitudeDeg,longitudeDeg)=>({latitudeDeg,longitudeDeg});
test('actual source elevation bands follow source chart and blends, not mesh lattice',()=>{
 const fixtures=[[0,0,'gale-local',2],[125,0,'gale-inner-seam',12],[300,0,'gale-context',12],[680,0,'gale-context-seam',463],[2000,0,'mola128',463],[12000,0,'mola128-32-seam',1852],[200000,0,'mola32',1852]];
 for(const [x,z,id,spacing] of fixtures){const c=elevationTierAtGeo(galeCoordinates(x,z));assert.equal(c.id,id,JSON.stringify(c));assert.equal(Math.round(c.spacingM),spacing);}
 const remote=elevationTierAtGeo(g(18.44463,77.45088));assert.equal(remote.id,'mola4');assert.equal(Math.round(remote.spacingM),14819);assert.equal(elevationTierAtGeo(g(150,30)),null);
});
function fixture(mapped,texture,streamKey){return {tiles:new Map([['a',{ix:0,iz:0,size:38,mapped,streamKey,root:{material:{terrainCliffMap:texture}}}]])};}
function tex(w,ctxSource){return {image:{width:w},userData:{orbitalBilinear:true,ctxSource}};}
test('report actual loaded texture or pending; independent from DEM accuracy',()=>{
 const geo=g(-4.6,137.4);
 assert.equal(opticalAtCurrentTile(fixture('global',null),10,10,geo).id,'pending');
 const high=opticalAtCurrentTile(fixture('global',tex(2048)),10,10,geo);assert.equal(high.spacingM,globalMapPixelM());assert.equal(Math.round(high.spacingM),10419);
 const low=opticalAtCurrentTile(fixture('global',tex(512)),10,10,geo);assert.equal(low.spacingM/high.spacingM,4);
 assert.equal(opticalAtCurrentTile(fixture('global',tex(1536,MARS_SOURCE_TIER.ctx.id),'tile'),10,10,geo).id,'ctx-stream');
 const atlas=opticalAtCurrentTile(fixture('atlas',tex(2048)),10,10,geo);assert.equal(atlas.id,'viking-atlas');assert.equal(Math.round(atlas.spacingM),434);
 assert.equal(Math.round(opticalAtCurrentTile(fixture('ctx',tex(1280)),10,10,geo).spacingM),20);
 assert.equal(opticalAtCurrentTile(fixture(false,tex(2048)),10,10,geo).id,'local-art');
 assert.equal(opticalAtCurrentTile(fixture('global',tex(2048)),100,100,geo).id,'not-loaded');
 assert.match(ctxCoverageStatus(g(89,0),true),/Outside/);assert.match(ctxCoverageStatus(geo,false),/off/);
});
test('view-dependent planner is bounded, seam-safe and only selects verified source levels',()=>{
 const a=equiMatrix(11,512);assert.equal(a.columns,4096);assert.equal(a.rows,2048);assert.equal(Math.round(a.spacingM*100)/100,10.18); // 360° / 4096 / 512 at explicit game source radius
 const wide=planReferenceTiles([-180,-90,180,90],{targetM:10,tilePx:512,maxLevel:11,maxTiles:9});assert(wide.tiles.length<=9);assert(wide.budgetLimited);
 const local=planReferenceTiles([179.98,-.03,-179.98,.03],{targetM:11,tilePx:512,maxLevel:11,maxTiles:9});assert.equal(local.level,11);assert(local.tiles.some(t=>t.column===0));assert(local.tiles.some(t=>t.column===4095));assert(local.tiles.length<=9);assert.equal(new Set(local.tiles.map(t=>t.row+':'+t.column)).size,local.tiles.length);
 const poles=planReferenceTiles([0,88,15,90],{latitudeLimit:88});assert.equal(poles,null);assert.equal(planReferenceTiles([0,30,50,-30]),null);
});
test('actual map cue method displays distinct elevation/optical sources, pending status and online setting; no mission changes',async()=>{
 const {SurfaceWorld}=await import('../src/surface-world-map-observables-v138.mjs'),cue={style:{},hidden:false,textContent:''},label={parentElement:{insertBefore(el){assert.equal(el,cue);}},nextSibling:null};
 const docBefore=globalThis.document;globalThis.document={getElementById:id=>id==='waypoint-label'?label:null,createElement:()=>cue};
 const m={player:{positionM:[10,0,10],yawRad:0},surface:{flight:{piloting:false}},markers:[]};
 const before=JSON.stringify(m),w={m,mapMode:'local',settings:{onlineCTX:false},landscape:fixture('global',tex(512))};SurfaceWorld.prototype.updateMapSourceCue.call(w,false,true);
 assert.match(cue.textContent,/Elevation source.*USGS Gale local DEM.*2 m/);assert.match(cue.textContent,/Optical layer.*Viking MDIM2.1 global optical.*41.68 km/);assert.match(cue.textContent,/online CTX imagery off/);
 w.landscape=fixture('global',null);SurfaceWorld.prototype.updateMapSourceCue.call(w,false,true);assert.match(cue.textContent,/Mapped optical image not confirmed loaded/);SurfaceWorld.prototype.updateMapSourceCue.call(w,true,false);assert.match(cue.textContent,/2048×1024.*10.42 km.*232m/);
 assert.equal(JSON.stringify(m),before);globalThis.document=docBefore;
});
