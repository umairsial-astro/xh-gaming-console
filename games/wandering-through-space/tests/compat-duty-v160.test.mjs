import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';import {RenderStage,compatibilityRestMs,compatibilityBudget} from '../src/render-stage-continuity-v124.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
test('heavy interior compatibility draws yield bounded wall-clock rest; resize/exterior/GPU remain eligible',async()=>{
 const ctx={getImageData(){},putImageData(){}};
 globalThis.document={createElement:()=>({width:0,height:0,getContext:k=>k==='2d'?ctx:null})};globalThis.ResizeObserver=class{observe(){} disconnect(){}};globalThis.devicePixelRatio=1;
 const host={w:800,h:500,dataset:{},getBoundingClientRect(){return {width:this.w,height:this.h};},replaceChildren(){}};
 const stage=new RenderStage(host,'balanced'),camera=new T.PerspectiveCamera(60,1,.05,100),scene=new T.Scene();scene.userData.interiorActive=true;
 let draws=0,observed=[];stage.cpuDraw=()=>{draws++;const begin=performance.now();while(performance.now()-begin<86){}observed.push(performance.now()-begin);};
 assert.deepEqual(compatibilityRestMs(0,95),{slow:1,rest:0});assert.deepEqual(compatibilityRestMs(2,95),{slow:3,rest:24});assert.deepEqual(compatibilityRestMs(3,400),{slow:3,rest:48});assert.deepEqual(compatibilityRestMs(3,30),{slow:2,rest:0});
 await sleep(35);for(let i=0;i<3;i++){stage.draw(scene,camera,performance.now());}
 assert.equal(draws,3);assert(observed.every(v=>v>=86));assert.equal(stage.host.dataset.cpuDuty,'rest');const rest=Number(stage.host.dataset.cpuRestMs);assert(rest>=18&&rest<=48);
 const before=[stage.canvas.width,stage.canvas.height],count=draws;let eventRan=false;setTimeout(()=>eventRan=true,0);
 await sleep(1);stage.draw(scene,camera,performance.now());assert(eventRan);assert.equal(draws,count);assert.deepEqual([stage.canvas.width,stage.canvas.height],before);assert.equal(Number(stage.host.dataset.cpuDutySkips),1);
 await sleep(rest+4);stage.draw(scene,camera,performance.now());assert.equal(draws,count+1);
 // A real layout change during a rest window is rendered rather than blanked.
 host.w=900;stage.draw(scene,camera,performance.now());assert.equal(draws,count+2);assert.equal(stage.width,900);assert.equal(camera.aspect,900/500);
 scene.userData.interiorActive=false;stage.draw(scene,camera,performance.now());assert.equal(draws,count+3);assert.equal(stage.cpuDutyState,null);assert.equal(stage.host.dataset.cpuDuty,undefined);
 // Existing GPU path performs every requested draw (no compatibility rest).
 let gpu=0;stage.renderer={render(){gpu++;},setPixelRatio(){},setSize(){}};scene.userData.interiorActive=true;stage.draw(scene,camera,performance.now());stage.draw(scene,camera,performance.now());assert.equal(gpu,2);assert.equal(stage.cpuDutyState,null);
 assert.equal(compatibilityBudget(760,'balanced',90),669);
 console.log('measured slow draws:',observed.map(v=>v.toFixed(1)),'ms; rest:',rest,'ms; intervening event executed; no buffer clear');
});
