import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const mobile=readFileSync(new URL('../styles-mobile-controls-v149.css',import.meta.url),'utf8');
const hud=readFileSync(new URL('../styles-hud-v136.css',import.meta.url),'utf8');

test('explicit desktop source orbit compacts existing telemetry and moves only non-spatial bearing label; real controls and touch rail unchanged',()=>{
 // Scope to the two consecutive top-level inspection media blocks. Other UI
 // styles (such as the source survey map) must not enter these assertions.
 const compact=html.match(/\/\* Free-orbit hull inspection:[\s\S]*?\*\/\s*(@media[^\n]*\{\n[\s\S]*?^\}\s*@media[^\n]*\{\n[\s\S]*?^\})/m)?.[1];
 assert.ok(compact, 'both inspection media blocks must remain present');
 assert.match(compact,/@media \(min-width:901px\) and \(min-height:541px\) and \(hover:hover\) and \(pointer:fine\)/);
 assert.match(compact,/@media \(min-width:901px\) and \(min-height:850px\) and \(hover:hover\) and \(pointer:fine\)/);
 assert.match(compact,/#crash\[data-bridge-view="pilot"\]\[data-astra-exterior-telemetry="true"\]\[data-astra-inspection-compact="true"\] #flight-telemetry:not\(\[hidden\]\)\{\s*display:grid!important;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(compact,/#flight-telemetry :is\(#flight-tag,#flight-alt,#flight-mode,#astra-speed-control\)\{grid-column:1\/-1/);
 // Do not hide a control or spatial locator or change safety instruments.
 assert.doesNotMatch(compact,/display:none|visibility:hidden|pointer-events:none|data-locator-mode="reticle"|\.vitals|#weather-reading/);
 assert.equal((compact.match(/#body-reference-marker\[data-locator-mode="bearing"\]/g)||[]).length,2);
 assert.match(compact,/#body-reference-marker\[data-locator-mode="bearing"\]\{top:max\(22px,env\(safe-area-inset-top\)\)!important/);
 assert.match(compact,/#world-interact:not\(\[hidden\]\)\{top:max\(54px,calc\(env\(safe-area-inset-top\) \+ 32px\)\);bottom:auto;transform:translateX\(-50%\)/);
 assert.match(compact,/#astra-speed-select\{max-width:68%;min-width:44px/);
 assert.match(mobile,/#astra-speed-select\{[^}]*min-height:44px;min-width:44px/);
 assert.match(mobile,/#mobile-command-rail #astra-speed-select\{min-height:44px;min-width:44px/);
 for(const id of ['flight-telemetry','flight-tag','flight-alt','flight-mode','flight-speed','flight-energy','astra-speed-control','astra-speed-select','astra-cruise-hold','astra-inspection-open','astra-frame-sky','astra-optical-view','mobile-view-control','mobile-command-actions','world-interact','world-pause'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
 assert.match(html,/<select id="astra-speed-select" aria-label="Astra manual game pace">/);
 assert.match(html,/<button id="astra-inspection-open" type="button" aria-label="Open Astra exterior inspection camera controls" hidden>INSPECT HULL<\/button>/);
 assert.match(html,/astra-exterior-readout-v194\.mjs\?rev=0\.10\.55\.207/);
 // Static layout estimate, not a physical-browser measurement. Match the real
 // CSS card width, two 114px columns, text wrap, full-width metrics, controls.
 const cw=(252-2-16-6)/2,inner=cw-12-2,ctx=createCanvas(1,1).getContext('2d');ctx.font='600 10px system-ui';
 const lines=s=>{let n=1,row='';for(const w of s.split(' ')){const next=row?row+' '+w:w;if(row&&ctx.measureText(next).width>inner){n++;row=w;}else row=next;}return n;};
 for(const labels of [['COCKPIT VIEW · X','CRUISE HOLD · OFF · V','INSPECT HULL','Cruise → Precision · C'],['COCKPIT VIEW · X','CRUISE HOLD · ON · V','INSPECT HULL','Precision → Cruise · C']]){
  const row=h=>Math.max(36,...h.map(s=>lines(s)*12.5+10));const height=2+12+6*3+13+21+28+26+44+row(labels.slice(0,2))+row(labels.slice(2));
  assert(height<255, 'prior compact controls estimated height '+height);const extended=height+28+3;assert(extended<280,'compact card plus explicit sky action estimated height '+extended);const opticHeight=height+row(['FRAME SKY CONTACT','OPTICAL INSPECT'])+3;assert(opticHeight<285,'compact card with both real view actions estimated height '+opticHeight);assert.match(compact,/#astra-frame-sky:not\(\[hidden\]\)\{grid-column:1\/-1;min-height:28px\}/);assert(lines(labels[1])<=2);assert(lines(labels[3])<=2);console.log('estimated two-column panel',cw,'px controls,',height,'px at 1363×936; layout model only');
 }
 assert.match(hud,/#world-hud \.rover-telemetry small b\{display:block/);
});
