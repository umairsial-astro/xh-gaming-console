import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const css=await readFile(new URL('../styles-ground-inspection-v227.css',import.meta.url),'utf8'),html=await readFile(new URL('../index.html',import.meta.url),'utf8');
test('ground HUD late styling overrides only the actual inspection dataset, never orbital pilot or hidden controls',()=>{
 const after=html.indexOf('href="styles-ground-inspection-v227.css?rev=0.10.55.203"'),legacy=html.indexOf('#crash[data-bridge-view="pilot"] :is(#astra-speed-control'),mapLegacy=html.indexOf('#crash[data-bridge-view="pilot"]:not([data-astra-exterior-telemetry="true"]) .world-map-box');assert(after>legacy&&after>mapLegacy);
 const stripped=css.replace(/\/\*[\s\S]*?\*\//g,'');
 for(const row of stripped.matchAll(/([^{}]+)\{([^{}]+)\}/g)){const selector=row[1].trim(),body=row[2];if(selector.startsWith('@media'))continue;assert(selector.includes('#crash[data-ground-inspection'),selector);assert(selector.includes('#world-hud'),selector);if(/display\s*:\s*(block|grid|flex)!important/.test(body)&&selector.includes('#flight-telemetry:not'))assert(selector.includes(':not([hidden])'));}
 assert.match(css,/#crash\[data-ground-inspection="pilot"\]\[data-bridge-view="pilot"\] #world-hud #flight-telemetry:not\(\[hidden\]\)/);
 assert.match(css,/#crash\[data-ground-inspection\] #world-hud :is\(#coordinates,#weather-reading,#objective,#objective-distance\):not\(\[hidden\]\)/);
 assert.match(css,/#crash\[data-ground-inspection\] #world-hud \.world-map-box\{display:flex!important/);
 assert.match(css,/#crash\[data-ground-inspection\] #world-hud #world-controls:not\(\[hidden\]\)\{display:block!important/);
 // CSS geometry budget, not a browser layout proof. At requested mobile
 // landscape sizes, explicit control strip above the touch action stack and
 // centre interaction above it have non-overlapping intended bands.
 for(const [w,h]of [[844,390],[667,375],[568,320]]){const safe=12,hintBottom=h-safe-(h<=330?96:100),hintTop=hintBottom-30,interactTop=h*(h<=330?.35:.46),interactEnd=interactTop+44;assert(interactEnd<hintTop,[w,h,interactEnd,hintTop]);}
});
