import test from 'node:test';import assert from 'node:assert/strict';
import {activateGroundFrame,makeGroundFrame,activeGroundCoordinates,groundCoordinates} from '../src/mars-ground-frame-v134.mjs';
import {beginGeodesic,GLOBAL_FLIGHT} from '../src/mars-geodesic-flight-v133.mjs';
import {galeLocalOffset} from '../src/gale-measured-terrain-v118.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';import {setWaypoint,currentWaypoint} from '../src/radar-mars-v119.mjs';
import {MARS_HISTORICAL_SITES,fitGlobalViewport,mapProject,mapGeoForMission,markerGeo,referenceArcM,sourceCoverageForGeo,waypointObservables,coordinateLabel} from '../src/mars-map-observables-v138.mjs';import {drawMarsContextMap} from '../src/mars-context-map-v138.mjs';import {smallestScopeForPoint} from '../src/surface-world-map-observables-v138.mjs';
const near=(a,b)=>assert(Math.abs(a-b)<1e-7, a+' != '+b);
test('canonical site markers and reference-sphere arcs survive longitude seam, polar positions, and ground frame rebase',()=>{
 assert.deepEqual(fitGlobalViewport(200,200),{x:0,y:50,width:200,height:100});assert.deepEqual(fitGlobalViewport(540,270),{x:0,y:0,width:540,height:270});
 assert.deepEqual(mapProject(90,-180,540,270),[0,0]);assert.deepEqual(mapProject(-90,180,540,270),[0,270]);assert.equal(MARS_HISTORICAL_SITES.length,9);assert.equal(MARS_HISTORICAL_SITES[0].lat,-4.5895);assert.equal(MARS_HISTORICAL_SITES[1].lon,77.45088);
 const a={latitudeDeg:0,longitudeDeg:179.9},b={latitudeDeg:0,longitudeDeg:-179.9},p={latitudeDeg:90,longitudeDeg:0};near(referenceArcM(a,b),GLOBAL_FLIGHT.referenceRadiusM*.2*Math.PI/180);near(referenceArcM(a,p),GLOBAL_FLIGHT.referenceRadiusM*Math.PI/2);near(referenceArcM(p,p),0);near(referenceArcM(p,{latitudeDeg:-90,longitudeDeg:120}),GLOBAL_FLIGHT.referenceRadiusM*Math.PI);
 const m=makeMission();m.surface={};m.player.positionM=[0,0,0];activateGroundFrame(null);setWaypoint(m,2471.7548867,-622.384324);const old=JSON.stringify(m.markers),g=markerGeo(m.markers[0]);
 const [x,z]=galeLocalOffset(-1.7,-155);const frame=makeGroundFrame(beginGeodesic(x,z));activateGroundFrame(frame);const live=mapGeoForMission(m);near(live.latitudeDeg,-1.7);near(live.longitudeDeg,-155);assert.equal(JSON.stringify(m.markers),old);const reprojected=currentWaypoint(m);assert(reprojected);const source=activeGroundCoordinates(reprojected.x,reprojected.z);near(source.latitudeDeg,g.latitudeDeg);near(source.longitudeDeg,g.longitudeDeg);let obs=waypointObservables(m);assert(obs.arcM>0&&Number.isFinite(obs.gridM));near(obs.arcM,referenceArcM(live,g));assert(sourceCoverageForGeo(live).nominalSpacingM>10000);
 setWaypoint(m,12,-9);const canonical=markerGeo(m.markers[0]);assert(m.markers[0].canonical.length===3);activateGroundFrame(null);const canonicalAfter=markerGeo(m.markers[0]);near(canonical.latitudeDeg,canonicalAfter.latitudeDeg);near(canonical.longitudeDeg,canonicalAfter.longitudeDeg);
 m.manualSpace={geodesic:beginGeodesic(x,z)};m.spaceTravel={anchor:{x:54,z:23,groundFrame:frame}};const inFlight=mapGeoForMission(m);near(inFlight.latitudeDeg,-1.7);near(inFlight.longitudeDeg,-155);
 delete m.manualSpace;delete m.spaceTravel;m.player.positionM=[5500,0,0];assert.equal(smallestScopeForPoint(m,{x:-5500,z:0}),'continent');activateGroundFrame(null);
});
test('global plot uses an aspect-correct source viewport, saved canonical pin and game marker even at seam; no mission mutation',()=>{
 const x=galeLocalOffset(0,179.999),m=makeMission();m.surface={};m.manualSpace={geodesic:beginGeodesic(...x)};m.spaceTravel={anchor:{x:0,z:0}};setWaypoint(m,0,0);const before=JSON.stringify(m),arcs=[],labels=[];const ctx={fillRect(){},beginPath(){},moveTo(){},lineTo(){},arc(x,y,r){arcs.push([x,y,r]);},stroke(){},fill(){},closePath(){},save(){},restore(){},rect(){},clip(){},fillText(s){labels.push(s);}};drawMarsContextMap({width:540,height:360,getContext:()=>ctx},m);
 assert(arcs.some(([x,y,r])=>x>538&&r>4)&&arcs.some(([x,y,r])=>x<2&&r>4),'game position marker mirrors across seam');assert(labels.includes('Saved waypoint'));assert(labels.includes('Curiosity / Bradbury'));assert.equal(JSON.stringify(m),before);
});
