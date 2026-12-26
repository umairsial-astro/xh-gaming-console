import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import{makeRoverDash,fitRoverDash}from '../src/rover-dash-v072.mjs';
test('cockpit display raises and narrows for phone portrait and widescreen then resets on desktop',()=>{
 const dash=makeRoverDash(),console=dash.userData.console;
 for(const [aspect,scale,y] of [[390/844,[.72,.65,1],.16],[844/390,[.8,.75,1],.13],[1363/936,[1,1,1],0]]){
  fitRoverDash(dash,aspect);assert.deepEqual(console.scale.toArray(),scale);assert.equal(console.position.y,y);
  const cam=new T.PerspectiveCamera(69,aspect,.08,190);cam.add(dash);cam.updateMatrixWorld(true);
  const screen=console.children.find(s=>s.geometry?.type==='PlaneGeometry');
  const corners=[[-.32,-.0875,0],[.32,.0875,0]].map(p=>screen.localToWorld(new T.Vector3(...p)).project(cam));
  for(const q of corners){assert.ok(Math.abs(q.x)<1 && Math.abs(q.y)<1,'display entirely in viewport');}
  if(aspect<.8||aspect>1.9)assert.ok(corners[0].y>-.65,'mobile display above bottom controls');
 }
});
