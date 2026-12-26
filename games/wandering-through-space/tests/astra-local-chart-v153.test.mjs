import {createRequire} from 'node:module';
import {test} from 'node:test';import assert from 'node:assert/strict';
import {chartLayout,chartRelative,drawAstraLocalChart,astraChartDescription} from '../src/astra-local-chart-v153.mjs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const target=(p,yaw)=>[{id:'departure',pos:[0,170,0],label:'Departure reference',color:'#aab4b5'},{id:'approach',pos:[p[0]-70*Math.cos(yaw),p[1],p[2]+70*Math.sin(yaw)],label:'Aft approach ref.',color:'#8bd3cf'}];
test('marker locations use exact X/Z, leader labels fit at maximum travel and overlap with centre',()=>{
 for(const [w,h] of [[540,360],[320,240]])for(const p of [[-7800,179800,0],[7800,120200,7800],[0,120300,0],[0,120300,-7800],[0,120300,7800]])for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  const c=createCanvas(w,h),t=target(p,yaw),f=drawAstraLocalChart(c,p,t,yaw,[0,0,0],true);
  assert.equal(f.labels.length,2,JSON.stringify({w,h,p,yaw,labels:f.labels}));
  for(const m of f.markers){assert.ok(Math.abs(m.x-(f.x+(m.t.pos[0]-p[0])*f.scale))<1e-10);assert.ok(Math.abs(m.y-(f.y+(m.t.pos[2]-p[2])*f.scale))<1e-10);}
  for(const {box} of f.labels)assert.ok(box[0]>=4&&box[2]<=w-4&&box[1]>=0&&box[3]<=h);
  const [a,b]=f.labels.map(l=>l.box);assert.ok(a[2]+3<=b[0]||b[2]+3<=a[0]||a[3]+3<=b[1]||b[3]+3<=a[1]);
  assert.equal(f.course,null);assert.ok(f.bar*f.scale<=f.r);
 }
});
test('facing is separate from actual game velocity and chart-only vertical range',()=>{
 const p=[-7800,120300,0],t=target(p,Math.PI/2);
 let f=chartLayout(540,360,p,t,Math.PI/2,[20,-10,12],true);
 assert.ok(f.facing[1]<f.y&&Math.abs(f.facing[0]-f.x)<1e-10);
 assert.ok(f.course[0]>f.x&&f.course[1]>f.y);
 const vertical=chartLayout(540,360,p,t,0,[0,20,0],true);assert.equal(vertical.course,null);
 assert.deepEqual(chartRelative(p,[0,170,0]).delta,[7800,-120130,0]);
 const s=astraChartDescription(p,t[1].pos,t[0].pos,[20,-10,12]);assert.match(s,/7.80 km horizontal, ΔY -120.13 km/);assert.match(s,/vertical -10 m\/s/);assert.match(s,/not Surveyor position/);assert.match(s,/84 km\/h/);
});
