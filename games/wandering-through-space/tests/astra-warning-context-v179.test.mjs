import test from 'node:test';import assert from 'node:assert/strict';
import {gameAtmosphereWarning,localMarsGuardContext} from '../src/astra-game-warning-v157.mjs';
import {BODIES} from '../src/cosmos-data-v160.mjs';
import {gameBodyCenter,createGameNavigation} from '../src/game-celestial-reference-v177.mjs';
import {startFlight,engage} from '../src/navigation-flight-v160.mjs';
import {newGameCelestialReference} from '../src/game-celestial-reference-mode-v177.mjs';
const now=Date.parse('2026-12-27T12:00:00Z'),body=id=>BODIES.find(b=>b.id===id);
function mission(id='mars'){
 const m={celestialReference:newGameCelestialReference(now),astraFlight:{active:true,positionM:[0,120300,2000],atmosphereWarning:true},vehicleControl:{owner:'astra-pilot'}};
 m.astraNavigation=createGameNavigation(m,body(id),startFlight,now);return m;
}
test('legacy and fresh same Mars local guard preserved, actual route/non-Mars and remote manual Mars suppressed without mutation',()=>{
 const m=mission();const original=JSON.stringify(m);assert(gameAtmosphereWarning(m,now)?.active);assert.equal(JSON.stringify(m),original);
 const legacy=structuredClone(m);delete legacy.astraNavigation;assert(gameAtmosphereWarning(legacy,now)?.active);
 const route=mission();assert(engage(route.astraNavigation,body('saturn'),gameBodyCenter(route.astraNavigation,'saturn',now),{pace:'scale',speed:300}));const r=JSON.stringify(route);assert.equal(gameAtmosphereWarning(route,now),null);assert.equal(JSON.stringify(route),r);
 const sat=mission('saturn');assert.equal(localMarsGuardContext(sat,now),false);assert.equal(gameAtmosphereWarning(sat,now),null);
 const near=mission();near.astraNavigation.lock=null;near.astraNavigation.phase='Manual station flight';near.astraNavigation.position[0]+=30;assert(gameAtmosphereWarning(near,now)?.active);
 const remote=mission('saturn');remote.astraNavigation.lock=null;remote.astraNavigation.target='mars';remote.astraNavigation.phase='Manual';assert.equal(gameAtmosphereWarning(remote,now),null);
 const high=mission();high.astraFlight.positionM[1]=127000;assert.equal(gameAtmosphereWarning(high,now),null);
 const inactive=mission();inactive.vehicleControl.owner='crew';assert.equal(gameAtmosphereWarning(inactive,now),null);
});

import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {authorizeBridgePilot,syncVehicleOwner} from '../src/vehicle-control-owner-v127.mjs';
import {beginAstraPilot} from '../src/astra-pilot-state-v127.mjs';
import {astraLightingState} from '../src/astra-station-lighting-v225.mjs';
import {stationFlight} from '../src/station-world-v168.mjs';
test('actual optional Gale ground chapter never displays legacy orbital warning or clearance, but real resource emergency and recovery still apply',()=>{
 const m=initializeAstraStart({...makeMission(),pendingAstraStart:true,pendingAstraGroundStart:true});
 assert(authorizeBridgePilot(m));assert(beginAstraPilot(m));assert.equal(syncVehicleOwner(m).owner,'astra-pilot');assert.equal(m.startMode,'astra-ground-inspection');const f=stationFlight(m);
 assert(m.astraFlight.atmosphereWarning,'legacy old staging pose deliberately retained');assert.equal(m.astraGroundChapter.liftM,0);
 const before=JSON.stringify(m);assert.equal(localMarsGuardContext(m,now),false);assert.equal(gameAtmosphereWarning(m,now),null);assert.equal(astraLightingState(m,{now}).mode,'normal');assert.equal(JSON.stringify(m),before);
 f.phase='Clearance hold';f.clearanceBody='mars';const stale=JSON.stringify(m);assert.equal(astraLightingState(m,{now}).mode,'normal');assert.equal(JSON.stringify(m),stale);
 m.astraFlight.energyPercent=0;assert.equal(astraLightingState(m,{now,reducedMotion:true}).mode,'emergency');m.astraFlight.energyPercent=100;m.player.oxygenPercent=0;assert.equal(astraLightingState(m,{now}).mode,'emergency');m.player.oxygenPercent=100;assert.equal(astraLightingState(m,{now}).mode,'normal');
 const old=structuredClone(m);delete old.astraGroundChapter;assert.equal(astraLightingState(old,{now}).mode,'danger');f.phase='Manual station flight';delete f.clearanceBody;
 const previous=structuredClone(m);delete previous.astraGroundChapter;delete previous.astraNavigation;assert(gameAtmosphereWarning(previous,now)?.active);assert.equal(astraLightingState(previous,{now}).mode,'caution');
});
