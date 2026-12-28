// Exercise the real native fixed-tick source transition, not a timer jump.
// The shutter may deliberately hold translational progress until clear.
import assert from 'node:assert/strict';
import {CARRIER_TRAVEL,HOVER_GAME,hoverReturnSeconds} from '../src/carrier-state-v124-dock.mjs';
import {OUTER_HATCH,outerDoorTransitClear} from '../src/astra-outer-door-state-v158.mjs';
export function stepHoverTransit(world,c,target){
 const launching=target==='hover-flight';
 assert.equal(c.mode,launching?'hover-launch':'hover-return');
 const duration=launching?CARRIER_TRAVEL.hoverLaunchSeconds:hoverReturnSeconds(c.hover);
 const maxTicks=Math.ceil((duration+OUTER_HATCH.openSeconds)*60)+2;
 let stepped=0,held=0;
 for(;stepped<maxTicks&&c.mode!==target;stepped++){
  const before=c.hover.x,prior=c.t;
  world.stepSimulation({},1/60);
  if(c.mode!==target&&c.t===prior){held++;assert.equal(c.hover.x,before,'shutter hold cannot move source craft');}
  assert(outerDoorTransitClear(c,'garage',c.hover.x),'actual source craft cannot occupy a partially closed shutter');
  if(launching)assert(c.hover.x<=before+1e-8,'source launch monotonic along garage lane');
 }
 assert.equal(c.mode,target,'native transition must complete within measured game duration + shutter allowance');
 if(launching){assert.equal(c.hover.x,CARRIER_TRAVEL.hoverGateX);assert(c.hover.x<=HOVER_GAME.maxX);}
 else assert.deepEqual([c.hover.x,c.hover.y,c.hover.z],[CARRIER_TRAVEL.garageX,0,CARRIER_TRAVEL.garageZ]);
 world.cameraFrame();world.updateHUD();
 console.log('actual',target,'native ticks',stepped,'shutter-held ticks',held);
}
