import {test} from 'node:test';import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {makeMission,DEFAULT_SETTINGS} from '../src/state-mars-v119.mjs';import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {beginAstraPilot} from '../src/astra-pilot-state-v127.mjs';import {stationFlight} from '../src/station-world-v168.mjs';
import {faceStationTarget,frameNearbyStationBody} from '../src/astra-target-view-v190.mjs';
import {frameCeresReference,readCeresReference} from '../src/ceres-contact-v199.mjs';
test('all direct exterior camera actions require real deferred hover source without changing camera/mission; explicit retry works',async()=>{
 const epoch=Date.parse('2026-12-27T16:51:20.878Z');
 const m=makeMission(new Date(epoch).toISOString());m.pendingAstraStart=true;initializeAstraStart(m);assert(beginAstraPilot(m));const f=stationFlight(m),root=new T.Group(),scene=new T.Scene();let ready=false,demands=0;
 const w={m,settings:{...DEFAULT_SETTINGS,camera:'first-person'},activeAstra:()=>true,_carrierView:{deck:{}},_astraPilotVisual:{root},overlay:null,activeScene:()=>scene,_stationSkyViews:new Map([[scene,{samples:[{id:'mars',angularRadiusRad:.25,visualInside:false}]}]]),requireDeferredHoverSource(action){assert.equal(action,'navigation camera view');demands++;return ready;}};
 const reference=await readCeresReference(f);assert(reference);const actions=[()=>faceStationTarget(w,epoch,'mars'),()=>frameNearbyStationBody(w,epoch),()=>frameCeresReference(w,reference)];
 const before=JSON.stringify(m);for(const action of actions){assert(!action());assert.equal(w.settings.camera,'first-person');assert.equal(JSON.stringify(m),before);assert(!w._stationExteriorMode);}
 assert.equal(demands,3);ready=true;const state=JSON.stringify(f);for(const action of actions){w.settings.camera='first-person';assert(action());assert.equal(w.settings.camera,'third-person');assert.equal(JSON.stringify(f),state);}
 assert.equal(demands,6);
});
