import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../vendor/three/three.module.min.js';
import {GALE_SITE,measuredGaleHeight,galeSourceAt,galeCoordinates} from '../src/gale-measured-terrain-v118.mjs';
import {galeCoverage,galeOrthoSample,galeMacroBrightness} from '../src/gale-ortho-detail-v118.mjs';
import {terrainHeight,ENV,SITES,ensureSurface,canMove} from '../src/surface-physics-machinery-mars-v118.mjs';
import {clearLanding} from '../src/flight-machinery-mars-v118.mjs';
import {regionTile,MARDI_TILE_METRES,buildLandscape} from '../src/surface-art-mars-v118.mjs';
import {makeMission} from '../src/state-v096.mjs';
import {geologyVertexContact} from '../src/software-raster-detail-v118.mjs';
import {restoreLocalSpace} from '../src/local-space-state-v105.mjs';
test('Gale measured source covers full 1.216km; no extrapolation, inner/context blend matches source metadata',()=>{
 assert.equal(ENV.id,'mars');assert.equal(ENV.gravityMps2,3.73);assert.equal(ENV.solarDaySeconds,88775);
 for(let x=-608;x<=608;x+=38)for(let z=-608;z<=608;z+=38){const v=measuredGaleHeight(x,z),s=galeSourceAt(x,z);assert(Number.isFinite(v));assert.equal(s.absoluteM,v+GALE_SITE.datumElevationM);assert(s.absoluteM>=-4508.66&&s.absoluteM<=-4489.43);assert(galeCoverage(x,z)===1);assert(Number.isFinite(galeOrthoSample(x,z)));assert(galeMacroBrightness(x,z)>.7&&galeMacroBrightness(x,z)<1.3);}
 assert.equal(measuredGaleHeight(900,0),null);assert.equal(galeOrthoSample(900,0),null);assert.equal(galeSourceAt(0,0).innerWeight,1);assert(galeSourceAt(124,0).innerWeight<1);assert.equal(galeSourceAt(150,0).innerWeight,0);assert(Math.abs(measuredGaleHeight(127.5,50)-measuredGaleHeight(127.51,50))<.01);
 assert.deepEqual(galeCoordinates(0,0),{latitudeDeg:-4.6,longitudeDeg:137.4});assert(galeCoordinates(100,100).latitudeDeg<-4.6&&galeCoordinates(100,100).longitudeDeg>137.4);assert.equal(MARDI_TILE_METRES,.448);
});
test('Legacy local walking, rover and airborne saves retain X/Z and altitude; only ground Y changes; mission anchor remains compatible until coordinated identity migration',()=>{
 const m=makeMission();ensureSurface(m);m.player.positionM=[20,123,18];m.surface.terrainRevision='unknown';ensureSurface(m);assert.equal(m.player.positionM[0],20);assert.equal(m.player.positionM[2],18);assert.equal(m.player.positionM[1],terrainHeight(20,18));assert.equal(m.surface.terrainRevision,'mars-gale-continental-v129');
 m.surface.rover.driving=true;m.surface.rover.x=22;m.surface.rover.z=38;ensureSurface(m);assert.deepEqual(m.player.positionM,[22,terrainHeight(22,38),38]);
 m.surface.rover.driving=false;Object.assign(m.surface.flight,{piloting:true,x:12,z:17,altitudeM:40,heading:.47});ensureSurface(m);assert.deepEqual(m.player.positionM,[12,terrainHeight(12,17)+40,17]);
 m.worldId='unknown-world-01';m.spaceTravel={version:1,worldId:'unknown-world-01',phase:'orbit',anchor:{x:12,z:17,altitudeM:40,heading:.47,playerYaw:0,playerPitch:0},legRealSeconds:0};const a=restoreLocalSpace(m,{extentM:608,ceilingM:170});assert(a);assert.equal(a.anchor.x,12);assert.equal(a.anchor.z,17);assert.equal(a.anchor.altitudeM,40);
});
test('Ship spawn terrain is safe, rover starts on measured ground, habitat foundation remains flat and physical rock collision preserved',()=>{
 const m=ensureSurface(makeMission());assert(clearLanding(m,SITES.ship.x,SITES.ship.z));assert.equal(m.surface.rover.x,SITES.rover.x);assert.equal(m.surface.rover.z,SITES.rover.z);assert.equal(terrainHeight(SITES.hab.x,SITES.hab.z),-.045);assert.equal(terrainHeight(SITES.hab.x+20,SITES.hab.z),-.045);assert(!canMove(m,-43,19));assert(!clearLanding(m,-43,19));
});
test('Actual Mars mesh geometry exactly matches physical triangles, 16/8/4 edges continuous including optical tint',()=>{
 const edge=(g,x)=>{const a=[];for(let i=0;i<g.attributes.position.count;i++)if(Math.abs(g.attributes.position.getX(i)-x)<1e-6)a.push([g.attributes.position.getZ(i),g.attributes.position.getY(i),g.attributes.normal.getX(i),g.attributes.normal.getY(i),g.attributes.normal.getZ(i),g.attributes.uv.getX(i),g.attributes.color.getX(i),g.attributes.color.getY(i),g.attributes.color.getZ(i)]);return a.sort((a,b)=>a[0]-b[0])};
 for(const seg of [4,8,16])assert.deepEqual(edge(regionTile(-1,-4,16),0),edge(regionTile(0,-4,seg),0));
 const g=regionTile(0,0,16),m=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));m.updateMatrixWorld(true);
 for(const [x,z] of [[.123,2.4],[10.7,15.2],[37.2,8.1],[16,27]]){const ray=new T.Raycaster(new T.Vector3(x,20,z),new T.Vector3(0,-1,0)),p=ray.intersectObject(m)[0];assert(p);assert(Math.abs(p.point.y-terrainHeight(x,z))<2e-5);}
 const sc=new T.Scene(),l=buildLandscape(sc,'balanced',true);assert(l.tiles.size<=121);l.updateLOD(580,-580);assert(l.tiles.size<=121);
});
test('Contact darkening is bounded at rock base and zero at distance (no pixel extra pass)',()=>{
 const o={x:0,z:0,rx:3,rz:1,height:4,opacity:.58},sun=new T.Vector3(-.5,.7,.4).normalize();
 assert(geologyVertexContact([o],0,0,sun,1)<.9);assert(geologyVertexContact([o],0,0,sun,1)>.72);assert.equal(geologyVertexContact([o],100,100,sun,1),1);
});
