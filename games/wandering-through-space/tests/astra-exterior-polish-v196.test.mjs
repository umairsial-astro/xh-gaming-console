import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {gameFlightMeasurements,gameMeasurementLines} from '../src/game-flight-measurements-v193.mjs';
import {etaLabel} from '../src/flight-plan-v166.mjs';
const f={position:[0,0,0],velocity:[1,0,0],coveredKm:.433},body={id:'mars',name:'Mars',radiusKm:3389.5},centre=[12879.667,0,0];
function check(distance,rate){const m=gameFlightMeasurements(f,body,centre,{valid:true,limitKms:rate,remainingKm:distance});return gameMeasurementLines(m,{etaLabel}).join('\n');}
assert.match(check(.433,300),/0\.433 km ÷ 300 km\/s = 0\.001443 s/);assert.match(check(0,300),/0 km ÷ 300 km\/s = 0 s/);assert.match(check(.0000001,300),/= 3\.3333e-10 s/);assert.match(check(141887258.725,300),/= 472,957\.529083 s \(≈ 5d 11h\)/);assert.match(check(.433,300),/Selected centre range: 12,879\.667 km/);assert.match(check(.433,300),/Mean-radius reference offset: 9,490\.167 km/);
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
// :is takes maximum specificity even when matching the class. The old rule
// included an ID, hiding chart ancestor with higher specificity. Verify no
// mixed ID/class hide selector remains, and chart suppression excludes TPP.
assert(!html.includes(':is(#world-pack,.world-map-box,.posture-actions)'));assert.match(html,/#crash\[data-bridge-view="pilot"\]:not\(\[data-astra-exterior-telemetry="true"\]\) \.world-map-box\{display:none!important\}/);assert.match(html,/#crash\[data-bridge-view="pilot"\]\[data-astra-exterior-telemetry="true"\] \.world-map-box\{display:block!important\}/);assert.match(html,/#crash\[data-astra-exterior-telemetry="true"\] #flight-telemetry :is\(#local-space-phase,#local-space-progress\)\{display:none!important\}/);assert.match(html,/#crash\[data-astra-exterior-telemetry="true"\] \.world-map-box \.radar-ring\{display:none!important\}/);
console.log('PASS exact scientific game readout range, arithmetic fractional/submicrosecond/zero/long seconds vs route ETA, CSS ancestor selector conflict removed, local-space phase/progress hidden only TPP; static CSS contract, no live layout claim.');
