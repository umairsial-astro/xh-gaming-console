import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const control=readFileSync(new URL('../src/surface-world-mobile-controls-v149.mjs',import.meta.url),'utf8');
const factory=readFileSync(new URL('../src/surface-world-controls-v126.mjs',import.meta.url),'utf8');
const mobile=readFileSync(new URL('../styles-mobile-controls-v149.css',import.meta.url),'utf8');
const left=html.slice(html.indexOf('<div class="world-top-left">'),html.indexOf('<div class="world-top-right">'));
const cue='<small id="astra-optical-caption" hidden></small>';

test('actual source readiness caption is after both action groups, never inside a scrollable action grid or the movable touch rail',()=>{
 // .219 live 1363×936: waiting/loading→ready shifted INSPECT HULL
 // from (147.5,316.484375,96.5,36) to (152.5,287.484375,101.5,36).
 // The stale hit centre y334.48 landed in Precision after readiness.
 // Structural guard: move no original controls; put the changing status
 // after the enclosing telemetry and drive-gear divs.
 assert.equal(html.split(cue).length,2);
 const tele=left.indexOf('<div id="flight-telemetry"');
 const gear=left.indexOf('<div id="astra-drive-gear"');
 const caption=left.indexOf(cue);
 assert(tele>=0&&gear>tele&&caption>gear);
 assert.match(left.slice(gear,caption),/<button id="astra-drive-plus"[^>]*>\+<\/button><\/div>$/);
 assert.match(left.slice(caption),/^<small id="astra-optical-caption" hidden><\/small><button id="astra-optical-deep"[^>]* hidden disabled>DEEP OPTICS<\/button><div id="rover-telemetry"/);
 assert.doesNotMatch(left.slice(tele,gear),/astra-optical-caption/);
 assert.doesNotMatch(control.match(/const MOVABLE=\[[^\]]+\]/)?.[0]||'',/astra-optical-caption/);
 assert.match(control,/syncAstraSkySourceCaption\(this,\$\('astra-optical-caption'\)\)/);
 assert.match(control,/syncAstraSkySourceCaption\(null,\$\('astra-optical-caption'\)\)/);
 // On mobile these are all the original rail actions, independent of the
 // left HUD caption. This is source/structure QA, not a device screenshot.
 for(const id of ['astra-speed-control','astra-cruise-hold','astra-sky-select','astra-frame-sky','astra-optical-view','astra-optical-deep','astra-inspection-open','precision-mode-button','astra-drive-gear']){
  assert.match(control.match(/const MOVABLE=\[[^\]]+\]/)[0],new RegExp("'"+id+"'"));
  if(id==='precision-mode-button'){assert.equal((factory.match(/button.id='precision-mode-button'/g)||[]).length,1);assert.match(factory,/ensurePrecisionButton\(\).*?const host=\$\('flight-telemetry'\);.*?host.appendChild\(button\)/);}
  else assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
 }
 assert.match(mobile,/#mobile-command-rail/);
});
test('caption hidden state has no box, visible state wraps without intrinsic widening, retaining the compact grid CSS',()=>{
 const css=html.slice(html.indexOf('/* Source readiness is read-only'),html.indexOf('/* Exterior pilot HUD:'));
 assert.match(css,/#astra-optical-caption\[hidden\]\{display:none!important\}/);
 assert.match(css,/#astra-optical-deep\[hidden\]\{display:none!important\}/);
 assert.match(css,/\.world-top-left>#astra-optical-caption:not\(\[hidden\]\)\{/);
 assert.match(css,/display:block;flex:none;align-self:stretch;width:0;min-width:100%;max-width:100%;box-sizing:border-box/);
 assert.match(css,/overflow-wrap:anywhere;pointer-events:auto/);
 assert.doesNotMatch(html,/#flight-telemetry[^{}\n]*#astra-optical-caption/);
 assert.match(html,/grid-auto-rows:min-content;align-items:center;align-content:start/);
 assert.match(html,/max-height:max\(180px,calc\(44vh - 72px\)\);overflow-y:auto;overflow-x:hidden;scrollbar-width:thin/);
});

test('owner short-screen sky controls are outside the clipped telemetry and retain one real action owner',()=>{
 const toolbar=left.indexOf('<div id="astra-sky-toolbar"');
 const telemetry=left.indexOf('<div id="flight-telemetry"');
 assert(toolbar>=0&&toolbar<telemetry);
 for(const id of ['astra-sky-select','astra-frame-sky']){
  assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
  assert(left.slice(toolbar,telemetry).includes('id="'+id+'"'));
  assert(!left.slice(telemetry).includes('id="'+id+'"'));
 }
 assert.match(html,/@media \(min-width:901px\) and \(max-height:760px\) and \(hover:hover\) and \(pointer:fine\)/);
 assert.match(html,/position:fixed;top:max\(12px,env\(safe-area-inset-top\)\);left:50%;transform:translateX\(-50%\);width:min\(320px,calc\(100vw - 560px\)\)/);
 assert.match(html,/#crash\[data-bridge-view="pilot"\]\[data-astra-exterior-telemetry="true"\] #astra-sky-toolbar:has\(> :not\(\[hidden\]\)\)/);
 assert.match(control,/stationReframeContactName\(this\)/);
});
