import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGameNavigation,gameBodyCenter} from '../src/game-celestial-reference-v177.mjs';
import {startFlight} from '../src/navigation-flight-v160.mjs';
import {BODIES} from '../src/cosmos-data-v160.mjs';
import {stationMapContext,stationMapLayout} from '../src/astra-context-map-v189.mjs';
import {updateCompactStationChart,drawCompactStationChart,clearCompactStationChart} from '../src/astra-compact-chart-v235.mjs';
const AU=149597870.7,t=Date.parse('2026-12-28T20:00:00Z'),mars=BODIES.find(b=>b.id==='mars');
const m={astraNavigation:createGameNavigation({},mars,startFlight,t),vehicleControl:{owner:'astra',bridgeAuthorized:true}};
const w={m,activeAstra:()=>true,root:{dataset:{}},settings:{camera:'third-person'},_carrierView:{deck:{}}},doc={documentElement:{dataset:{}}};
const calls=[];let path=[];
const ctx=new Proxy({beginPath(){path=[];},moveTo:(...p)=>path.push(p),lineTo:(...p)=>path.push(p),arc:(...p)=>path.push(p),fill(){calls.push(['fill',ctx.fillStyle,path.slice()]);},strokeRect:(...r)=>calls.push(['rect',...r]),fillText:(...r)=>calls.push(['text',...r]),clearRect:(...r)=>calls.push(['clear',...r])},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
const canvas={width:256,height:256,getContext:()=>ctx},f=m.astraNavigation;
function verify(kind,label,time){
 const before=JSON.stringify(m),model=stationMapContext(w,time),layout=stationMapLayout(model,canvas.width,canvas.height);
 assert.equal(model.kind,kind);calls.length=0;assert(updateCompactStationChart(w,canvas,doc,time));assert.equal(w.root.dataset.astraCompactChart,'true');
 const own=layout.points.find(p=>p.id==='ownship');const dir=[Math.sin(f.yaw),-Math.cos(f.yaw)];assert.equal(model.attitudeYaw,f.yaw);const expected=[[15,0],[-9,8],[-4,0],[-9,-8]].map(([fwd,side])=>[own.x+dir[0]*fwd-dir[1]*side,own.y+dir[1]*fwd+dir[0]*side]);assert.deepEqual(calls.find(x=>x[0]==='fill'&&x[1]==='#fff')[2],expected);
 assert.deepEqual(calls.filter(x=>x[0]==='rect').map(x=>x.slice(1)),layout.points.filter(p=>p.referenceOnly).map(p=>[p.x-3,p.y-3,6,6]));
 assert(calls.some(x=>x[0]==='text'&&x[1]===label));assert(calls.some(x=>x[0]==='text'&&x[1].includes('COMPRESSED')));
 assert.equal(JSON.stringify(m),before);
 const count=calls.length;assert(updateCompactStationChart(w,canvas,doc,time+249));assert.equal(calls.length,count);
 assert(updateCompactStationChart(w,canvas,doc,time+250));assert.equal(calls.filter(x=>x[0]==='clear').length,2);
}
verify('solar','SOLAR SYSTEM',t);
f.yaw=Math.PI/2;f.position=[2e5*AU,0,0];verify('galaxy','NEARBY SYSTEMS',t+1000);
f.yaw=Math.PI;f.position=gameBodyCenter(f,'proxima',t).map((n,i)=>n+(i===0?.05*AU:0));verify('stellar','PROXIMA CENTAURI',t+2000);
f.yaw=-Math.PI/2;f.pitch=Math.PI/2;f.position=gameBodyCenter(f,'teegarden',t).map((n,i)=>n+(i===0?.05*AU:0));verify('stellar','TEEGARDEN’S STAR',t+3000);
// Existing 250 ms body refresh stays fixed, but a live navigation turn
// rotates the actual ship within that interval without moving its pivot.
clearCompactStationChart(w);calls.length=0;const when=t+3500;
assert(updateCompactStationChart(w,canvas,doc,when));const first=calls.findLast(x=>x[0]==='fill'&&x[1]==='#fff')[2];
const pivot=stationMapLayout(stationMapContext(w,when),canvas.width,canvas.height).points.find(p=>p.id==='ownship');
const coords=f.position.slice(),target=f.target;m.astraFlight={cameraYaw:0};const countBefore=calls.length;
m.astraFlight.cameraYaw=2;assert(updateCompactStationChart(w,canvas,doc,when+10));assert.equal(calls.length,countBefore);
f.yaw=0;assert(updateCompactStationChart(w,canvas,doc,when+20));const second=calls.findLast(x=>x[0]==='fill'&&x[1]==='#fff')[2];
assert(Math.abs(first[0][0]-(pivot.x-15))<1e-9);assert(Math.abs(first[0][1]-pivot.y)<1e-9);
assert.deepEqual(second[0],[pivot.x,pivot.y-15]);assert.deepEqual(f.position,coords);assert.equal(f.target,target);
const afterTurn=calls.length;f.yaw=.001;assert(updateCompactStationChart(w,canvas,doc,when+30));assert.equal(calls.length,afterTurn);
f.yaw=Math.PI/2;assert(updateCompactStationChart(w,canvas,doc,when+40));assert.deepEqual(calls.findLast(x=>x[0]==='fill'&&x[1]==='#fff')[2][0],[pivot.x+15,pivot.y]);assert.deepEqual(f.position,coords);
delete m.astraFlight;
for(const [setup,undo]of [[()=>w.settings.camera='first-person',()=>w.settings.camera='third-person'],[()=>doc.documentElement.dataset.mobileLandscape='true',()=>delete doc.documentElement.dataset.mobileLandscape],[()=>w.overlay='map',()=>delete w.overlay],[()=>w.crewDeck={active:true},()=>delete w.crewDeck],[()=>w.planetSurface={active:true},()=>delete w.planetSurface],[()=>w.atlasBridge={active:true},()=>delete w.atlasBridge],[()=>doc.hidden=true,()=>delete doc.hidden],[()=>doc.defaultView={matchMedia:()=>({matches:false})},()=>delete doc.defaultView],[()=>w.activeAstra=()=>false,()=>w.activeAstra=()=>true]]){
 setup();const count=calls.length;assert.equal(updateCompactStationChart(w,canvas,doc,t+4000),false);assert.equal(w.root.dataset.astraCompactChart,undefined);assert.equal(count,calls.length);undo();
 assert(updateCompactStationChart(w,canvas,doc,t+4000));
}
clearCompactStationChart(w);assert.equal(w.root.dataset.astraCompactChart,undefined);assert.equal(drawCompactStationChart({width:30,height:30,getContext:()=>ctx},stationMapContext(w,t)),false);
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
assert.match(html,/#crash\[data-astra-exterior-telemetry="true"\] \.world-map-box \.radar-ring\{display:none!important\}/);
assert.match(html,/@media \(min-width:901px\) and \(min-height:481px\) and \(hover:hover\) and \(pointer:fine\)\{#crash\[data-astra-exterior-telemetry="true"\]\[data-astra-compact-chart="true"\] \.world-map-box \.radar-ring\{display:block!important\}\}/);
console.log('PASS actual compact source X/Z projections, Solar/nearby/stellar context, exact ownship & hollow markers, 250ms body refresh with live 1-degree heading updates, mission unchanged, desktop exterior gate and inherited mobile/FPP/surface map modes.');
