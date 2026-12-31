import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {authorizeBridgePilot,syncVehicleOwner} from '../src/vehicle-control-owner-v127.mjs';
import {beginAstraPilot,stepAstraPilot} from '../src/astra-pilot-state-v127.mjs';
import {stationFlight,stationStepSnapshot,finishStationStep} from '../src/station-world-v168.mjs';
import {stationMapContext,stationMapLayout} from '../src/astra-context-map-v189.mjs';
import {updateCompactStationChart} from '../src/astra-compact-chart-v235.mjs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
test('actual game A/D station-keeping turn rotates native raster mini-chart arrow, not camera or world position',()=>{
 const now=Date.parse('2026-12-31T12:00:00.000Z'),m=makeMission(new Date(now).toISOString());
 m.pendingAstraStart=true;initializeAstraStart(m);assert(authorizeBridgePilot(m));assert(beginAstraPilot(m));
 const w={m,activeAstra(){return this.m.astraFlight.active&&syncVehicleOwner(this.m).owner==='astra-pilot';},root:{dataset:{}},settings:{camera:'third-person'},_carrierView:{deck:{}}};
 const f=stationFlight(m),pos=f.position.slice(),phase=f.phase,track=JSON.stringify(f.track),doc={documentElement:{dataset:{}}},canvas=createCanvas(256,256),ctx=canvas.getContext('2d');
 const model=stationMapContext(w,now),pivot=stationMapLayout(model,256,256).points.find(p=>p.id==='ownship'),read=()=>ctx.getImageData(0,0,256,256).data;
 const nose=(image,yaw)=>{const x=Math.round(pivot.x+10*Math.sin(yaw)),y=Math.round(pivot.y-10*Math.cos(yaw)),k=(y*256+x)*4;return Array.from(image.slice(k,k+4));};
 assert(updateCompactStationChart(w,canvas,doc,now));const a=read(),yaw=f.yaw;assert(nose(a,yaw).slice(0,3).every(n=>n>220));
 // Actual accepted gameplay steering; the arrival lock stays parked.
 for(let i=0;i<120;i++){const prior=stationStepSnapshot(w);assert(stepAstraPilot(m,{right:1},1/60));finishStationStep(w,prior,1/60,{right:1});}
 assert(Math.abs(f.yaw-yaw)>.5);assert.deepEqual(f.position,pos);assert.equal(f.phase,phase);assert.equal(JSON.stringify(f.track),track);
 assert(updateCompactStationChart(w,canvas,doc,now+100));const b=read();assert(nose(b,f.yaw).slice(0,3).every(n=>n>220));assert.notDeepEqual(a,b);
 let changed=0;for(let y=0;y<256;y++)for(let x=0;x<256;x++){const k=(y*256+x)*4;if(a[k]!==b[k]||a[k+1]!==b[k+1]||a[k+2]!==b[k+2]){changed++;assert(Math.hypot(x+.5-pivot.x,y+.5-pivot.y)<=18,'only ownship artwork may change during body cache interval');}}
 assert(changed>60);
 m.astraFlight.cameraYaw+=1.2;assert(updateCompactStationChart(w,canvas,doc,now+110));assert.deepEqual(read(),b);assert.deepEqual(f.position,pos);
 console.log({yawBefore:yaw,yawAfter:f.yaw,changedArrowPixels:changed});
});
