import test from 'node:test';import assert from 'node:assert/strict';
import {SurfaceWorld} from '../src/surface-world-map-observables-v138.mjs';
import {makeMission,saveSlot,loadSlot} from '../src/state-mars-v119.mjs';
import {ensureSurface,GALE_HOME_HAB_APPROACH,SITES} from '../src/surface-physics-core-mars-v118.mjs';
import {habExteriorExit} from '../src/astra-habitat-v110.mjs';
import {galeHomeReferenceStatus,setGaleHomeReference,galeHomeHeadingCue,GALE_HOME_REFERENCE_ID,savedWaypoint,setSurveyReferenceWaypoint,surveyReferenceHeadingCue,referenceArcM} from '../src/mars-map-observables-v138.mjs';
import {activateGroundFrame,makeGroundFrame,groundCoordinates} from '../src/mars-ground-frame-v134.mjs';
import {beginGeodesic,radialFromGeo,basisFor} from '../src/mars-geodesic-flight-v133.mjs';
import {galeLocalOffset} from '../src/gale-measured-terrain-v118.mjs';
const strip=m=>{const {markers,...rest}=m;return JSON.stringify(rest);};
test('native home source exact original outer approach, independent source pin, explicit selection/clear and save, same source across remote chart',()=>{
 activateGroundFrame(null);const m=ensureSurface(makeMission());assert.deepEqual(GALE_HOME_HAB_APPROACH,habExteriorExit(SITES.hab));assert.equal(galeHomeReferenceStatus(m,{selectedOnly:true}),null);const initial=galeHomeReferenceStatus(m);assert(!initial.deployed&&!initial.chosen);assert.equal(referenceArcM(initial.target,groundCoordinates(null,...GALE_HOME_HAB_APPROACH)),0);
 const foreign={id:GALE_HOME_REFERENCE_ID,worldId:'other-world',x:1,z:2};m.markers.push(foreign);assert(setSurveyReferenceWaypoint(m,'mars-argyre-ctx'));const survey=JSON.stringify(savedWaypoint(m)),old=strip(m);assert(setGaleHomeReference(m,true));assert.equal(strip(m),old);assert(!setGaleHomeReference(m,true));assert.equal(JSON.stringify(savedWaypoint(m)),survey);assert(m.markers.includes(foreign));assert(galeHomeReferenceStatus(m).chosen);assert.deepEqual(galeHomeReferenceStatus(m,{selectedOnly:true}),galeHomeReferenceStatus(m));assert(!galeHomeHeadingCue(m));
 const mem=new Map(),store={getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v)};assert(saveSlot(store,1,m).ok);const loaded=loadSlot(store,1).mission;assert.equal(JSON.stringify(savedWaypoint(loaded)),survey);assert(galeHomeReferenceStatus(loaded).chosen);const frame=makeGroundFrame(beginGeodesic(...galeLocalOffset(-44.9,-47.7)));activateGroundFrame(frame);assert(referenceArcM(initial.target,galeHomeReferenceStatus(loaded).target)<1e-8);
 loaded.surface.habDeployed=true;assert(galeHomeReferenceStatus(loaded).deployed);assert(setGaleHomeReference(loaded,false));assert(!galeHomeReferenceStatus(loaded).chosen);assert.equal(JSON.stringify(savedWaypoint(loaded)),survey);assert(loaded.markers.some(x=>x.id===foreign.id&&x.worldId===foreign.worldId));assert(!setGaleHomeReference(loaded,false));activateGroundFrame(null);
});
test('actual map context guards and passive home reference uses accepted game axes; no auto state or copied marker cue',()=>{
 const m=ensureSurface(makeMission()),p=SurfaceWorld.prototype,w={m,mapMode:'global',overlay:'map',atlasBridge:{active:false}};assert(p.homeReferenceState.call(w));
 for(const [field,val]of [['disposed',true],['overlay',null],['atlasBridge',{active:true}],['planetSurface',{active:true}],['m',{...m,surface:{...m.surface,interior:{kind:'ship'}}}],['m',{...m,carrierVisit:{}}],['m',{...m,planetExpedition:{}}]]){const old=w[field];w[field]=val;assert.equal(p.homeReferenceState.call(w),null);assert.equal(p.surveyReferenceState.call(w,'mars-argyre-ctx'),null);w[field]=old;}
 assert(setGaleHomeReference(m,true));const home=galeHomeReferenceStatus(m).target;
 const geodesic=beginGeodesic(...galeLocalOffset(-44.9,-47.7)),frame=makeGroundFrame(geodesic);
 m.phase='space';m.vehicleControl={version:1,owner:'surveyor'};m.surface.interior=null;m.spaceTravel={version:1,phase:'orbit',worldId:m.worldId,anchor:{x:0,z:0,groundFrame:frame},altitudeM:45000};m.manualSpace={version:1,positionM:[0,45000,0],geodesic,heading:0};
 const basis=basisFor(geodesic),target=radialFromGeo(home.latitudeDeg,home.longitudeDeg),heading=Math.atan2(target.dot(basis.east),target.dot(basis.south));
 for(const [delta,kind] of [[0,'ahead'],[Math.PI/2,'right'],[-Math.PI/2,'left']]){m.manualSpace.heading=heading+delta;const before=JSON.stringify(m);assert.equal(galeHomeHeadingCue(m)?.kind,kind);assert.equal(JSON.stringify(m),before);}
 // A copied/malformed home marker cannot select a distinct source direction.
 const h=m.markers.find(x=>x.id===GALE_HOME_REFERENCE_ID);h.canonical=[1,0,0];assert(!galeHomeReferenceStatus(m).chosen);assert(!galeHomeHeadingCue(m));
});
test('exact HOME chart marker draws at original approach in a real native canvas; no unselected glyph',async()=>{
 const {createRequire}=await import('node:module'),{createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
 activateGroundFrame(null);const m=ensureSurface(makeMission()),w={m,mapMode:'local'},canvas=createCanvas(540,360),ctx=canvas.getContext('2d');
 const draw=SurfaceWorld.prototype.drawHomeReferenceChart;draw.call(w,canvas);assert.equal(ctx.getImageData(0,0,540,360).data.some(Boolean),false);
 assert(setGaleHomeReference(m,true));const old=JSON.stringify(m);draw.call(w,canvas);const {mapSpec,projectRadar}=await import('../src/radar-mars-v119.mjs'),{half,cx,cz,yaw}=mapSpec(m,true,'local'),[x,y]=projectRadar(...GALE_HOME_HAB_APPROACH,cx,cz,yaw,Math.min(540,360)/(2*half),540,360);const rgba=ctx.getImageData(Math.floor(x)-7,Math.floor(y)-7,15,15).data;let green=0;for(let i=0;i<rgba.length;i+=4)if(rgba[i+3]>0&&rgba[i+1]>rgba[i]&&rgba[i+1]>rgba[i+2])green++;assert(green>20,green);assert.equal(JSON.stringify(m),old);
});
