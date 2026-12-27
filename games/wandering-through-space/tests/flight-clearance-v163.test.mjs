import test from 'node:test';
import assert from 'node:assert/strict';
import {firstEncounter} from '../src/flight-clearance-v163.mjs';

// Synthetic spheres in km. The 4 km moon has a 5 km game clearance radius.
const moon={id:'moon',radiusKm:4};
const origin=()=>[0,0,0];
function near(actual,want,tolerance=1e-10){
 assert.ok(Math.abs(actual-want)<=tolerance,actual+' differs from '+want);
}
function check(hit,id,t,normal,normalTolerance=1e-10){
 assert.ok(hit);
 assert.equal(hit.body.id,id);
 assert.ok(hit.t>=0&&hit.t<=1);
 near(hit.t,t);
 near(Math.hypot(...hit.normal),1,1e-8);
 normal.forEach((v,i)=>near(hit.normal[i],v,normalTolerance));
}

test('a swept chord finds the near face in either direction even with both endpoints clear',()=>{
 const a=[-10,3,0],b=[10,3,0];
 check(firstEncounter(a,b,[moon],origin),'moon',.3,[-.8,.6,0]);
 check(firstEncounter(b,a,[moon],origin),'moon',.3,[.8,.6,0]);
 // The chord only enters the clearance margin, outside the physical moon.
 check(firstEncounter([-10,0,4.8],[10,0,4.8],[moon],origin),'moon',.43,[-.28,0,.96]);
});

test('near misses and intersections beyond either endpoint leave the segment clear',()=>{
 for(const [a,b] of [
  [[-30,0,5.001],[30,0,5.001]], [[-30,0,0],[-5.01,0,0]],
  [[5.01,0,0],[30,0,0]], [[0,6,0],[0,6,0]]
 ])assert.equal(firstEncounter(a,b,[moon],origin),null);
});

test('earliest entry uses surface range across unsorted targets and skips belt samples',()=>{
 const belt={id:'belt',radiusKm:8,region:true},planet={id:'planet',radiusKm:14};
 const centers={moon:[0,0,21],planet:[0,0,29],belt:[0,0,10]};
 const get=id=>centers[id],a=[0,0,0],b=[0,0,50];
 // Moon entry at 16 km, planet at 14 km, belt excluded.
 check(firstEncounter(a,b,[belt,moon,planet],get),'planet',.28,[0,0,-1]);
 assert.equal(firstEncounter(a,b,[belt],get),null);
});

test('moving centers can cross a stationary ship or miss one that coasts alongside',()=>{
 const prev=()=>[0,-20,0],next=()=>[0,20,0];
 check(firstEncounter(origin(),origin(),[moon],next,prev),'moon',.375,[0,1,0]);
 assert.equal(firstEncounter([0,-10,0],[0,30,0],[moon],next,prev),null);
 // Both travel laterally while converging vertically.
 check(firstEncounter([2,10,0],[82,-10,0],[moon],()=>[82,10,0],()=>[2,-10,0]),
       'moon',.375,[0,1,0]);
});

test('sub-metre relative closure still catches entry during rapid shared motion',()=>{
 // Binary fractions keep the relative displacement exact after translation.
 const d=1/4096;
 const a=[5+d,0,0],b=[100005-d,0,0];
 check(firstEncounter(a,b,[moon],()=>[100000,0,0],origin),'moon',.5,[1,0,0]);
});

test('a tiny moon along an interstellar segment retains a distinct near face and miss',()=>{
 const span=4e13;
 const hit=firstEncounter([-span,3,0],[span,3,0],[moon],origin);
 check(hit,'moon',.5-2/span,[-.8,.6,0],.005);
 near((.5-hit.t)*2*span,4,.02);
 assert.equal(firstEncounter([-span,5.5,0],[span,5.5,0],[moon],origin),null);
});
