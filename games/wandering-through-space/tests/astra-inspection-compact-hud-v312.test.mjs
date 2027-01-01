import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const mobile=readFileSync(new URL('../styles-mobile-controls-v149.css',import.meta.url),'utf8');
const hud=readFileSync(new URL('../styles-hud-v136.css',import.meta.url),'utf8');

test('desktop exterior tracking, chase and orbit compact existing telemetry, preserve controls and move only inspection non-spatial label',()=>{
 // Scope to the two consecutive top-level inspection media blocks. Other UI
 // styles (such as the source survey map) must not enter these assertions.
 const compact=html.match(/\/\* Exterior pilot HUD:[\s\S]*?\*\/\s*(@media[^\n]*\{\n[\s\S]*?^\}\s*@media[^\n]*\{\n[\s\S]*?^\})/m)?.[1];
 assert.ok(compact, 'both inspection media blocks must remain present');
 assert.match(compact,/@media \(min-width:901px\) and \(min-height:541px\) and \(hover:hover\) and \(pointer:fine\)/);
 assert.match(compact,/@media \(min-width:901px\) and \(min-height:850px\) and \(hover:hover\) and \(pointer:fine\)/);
 assert.match(compact,/#crash\[data-bridge-view="pilot"\]\[data-astra-exterior-telemetry="true"\] #flight-telemetry:not\(\[hidden\]\)\{\s*display:grid!important;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(compact,/#crash\[data-bridge-view="pilot"\]\[data-astra-exterior-telemetry="true"\] \.world-top-left\{\s*width:min\(252px,30vw\);max-width:min\(252px,30vw\)/);
 assert.match(compact,/grid-auto-rows:min-content;align-items:center;align-content:start/);
 assert.match(compact,/max-height:max\(180px,calc\(44vh - 72px\)\);overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;overscroll-behavior:contain;pointer-events:auto/);
 assert.match(compact,/#flight-telemetry :is\(#flight-tag,#flight-alt,#flight-mode,#astra-speed-control\)\{grid-column:1\/-1/);
 // Do not hide a control or spatial locator or change safety instruments.
 assert.doesNotMatch(compact,/display:none|visibility:hidden|pointer-events:none|data-locator-mode="reticle"|\.vitals|#weather-reading/);
 assert.equal((compact.match(/#body-reference-marker\[data-locator-mode="bearing"\]/g)||[]).length,2);
 assert.match(compact,/#body-reference-marker\[data-locator-mode="bearing"\]\{top:max\(22px,env\(safe-area-inset-top\)\)!important/);
 assert.match(compact,/#world-interact:not\(\[hidden\]\)\{top:max\(54px,calc\(env\(safe-area-inset-top\) \+ 32px\)\);bottom:auto;transform:translateX\(-50%\)/);
 assert.match(compact,/#astra-speed-select\{max-width:68%;min-width:44px/);
 assert.match(mobile,/#astra-speed-select\{[^}]*min-height:44px;min-width:44px/);
 assert.match(mobile,/#mobile-command-rail #astra-speed-select\{min-height:44px;min-width:44px/);
 for(const id of ['flight-telemetry','flight-tag','flight-alt','flight-mode','flight-speed','flight-energy','astra-speed-control','astra-speed-select','astra-cruise-hold','astra-inspection-open','astra-frame-sky','astra-optical-view','astra-sky-select','mobile-view-control','mobile-command-actions','world-interact','world-pause'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
 assert.match(html,/<select id="astra-speed-select" aria-label="Astra manual game pace">/);
 assert.match(html,/<button id="astra-inspection-open" type="button" aria-label="Open Astra exterior inspection camera controls" hidden>INSPECT HULL<\/button>/);
 assert.match(html,/astra-exterior-readout-v194\.mjs\?rev=0\.10\.55\.207/);
 // Estimate from the actual CSS geometry and original labels rather
 // than claiming small-device browser measurements. .225 live showed
 // stationary INSPECT HULL at x153/y265.19 and boost x33/y309.38 when
 // the optical control became hidden; speed wrapped from 1 to 3 lines,
 // and scrollbar appearance reduced column width by 5px.
 // Preserve one blank optical slot during movement, with genuinely hidden
 // stationary-only action. Existing mobile rail ownership is unchanged.
 const cw=(252-2-16-10-6)/2,inner=cw-12-2,ctx=createCanvas(1,1).getContext('2d');ctx.font='600 10px system-ui';
 const lines=(s,width=inner)=>{let n=1,row='';for(const w of s.split(' ')){const next=row?row+' '+w:w;if(row&&ctx.measureText(next).width>width){n++;row=w;}else row=next;}return n;};
 const row=h=>Math.max(36,...h.map(s=>lines(s)*12.5+10));
 const labels=['COCKPIT VIEW · X','CRUISE HOLD · OFF · V','SKY · AUTO','FRAME SKY CONTACT','INSPECT HULL','Cruise → Precision · C'];
 const metrics=14+8*2+13+35+39+30+36;
 const moving=metrics+row(labels.slice(0,2))+row(labels.slice(2,4))+row(['','INSPECT HULL'])+36;
 const stationary=metrics+row(labels.slice(0,2))+row(labels.slice(2,4))+row(['OPTICAL INSPECT','INSPECT HULL'])+36;
 assert.equal(moving,stationary,'movement must not remove the optics row');assert(moving<350,'estimated chase card height '+moving);assert(labels.every(s=>lines(s)<=2));
 assert.match(compact,/#astra-inspection-open:not\(\[hidden\]\)\{grid-column:2\}/);
 assert.match(compact,/scrollbar-gutter:stable/);
 assert.match(compact,/#flight-alt\{font-size:14px;line-height:1.25;min-block-size:2.5em\}/);
 assert.match(compact,/#flight-speed\{font-size:10px;line-height:1.3;min-block-size:2.6em;font-variant-numeric:tabular-nums\}/);
 assert.match(compact,/#flight-mode\{font-size:10px;line-height:1.25;min-block-size:calc\(2.5em \+ 5px\);box-sizing:border-box\}/);
 ctx.font='700 10px system-ui';for(const text of ['0 km/s','299,791.458 game km/s · boost','29,071.3676 game km/s · boost','1.234e+10 game km/s · fictional demo','100,000 game km/s · drive'])assert(lines(text,cw)<=2,text);
 ctx.font='700 14px system-ui';for(const text of ['Mars centre 12,880.1 km','Saturn centre 1,527,359,662.957 km','Ganymede centre 528,636,121.932 km'])assert(lines(text,cw*2+6)<=2,text);
 ctx.font='400 10px system-ui';for(const text of ['MANUAL · 2,053,399.618 km flown','SHIFT · NEAR-LIGHT BOOST · MANUAL BOOST · 2,778,697.629 km flown','BOOST COAST · MANUAL · 3,960,056.351 km flown'])assert(lines(text,cw*2+6)<=2,text);
 assert.match(compact,/#astra-sky-select:not\(\[hidden\]\)\{height:36px;text-overflow:ellipsis\}/);
 assert.match(compact,/#astra-frame-sky:not\(\[hidden\]\)\{min-height:36px\}/);
 for(const H of [936,768,600,541]){
   const cap=Math.max(180,.44*H-72),chase=Math.min(moving,cap),gearEnd=20+chase+4+48;
   assert(gearEnd<.5*H,'estimated gear bottom after compact card '+gearEnd+' at '+H);
   assert(cap>=180);console.log('CSS cap',H,cap,'estimated moving card',chase,'gear bottom',gearEnd,'not a browser measurement');
 }
 assert.match(hud,/#world-hud \.rover-telemetry small b\{display:block/);
});
