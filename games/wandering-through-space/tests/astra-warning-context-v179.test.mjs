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
