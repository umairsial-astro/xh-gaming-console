import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url),path=fileURLToPath(import.meta.url),digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const html=readFileSync(new URL('index.html',root),'utf8'),mapped=JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
assert.equal(mapped['./src/surface-world-manual-continuity-v124.mjs'],'./src/surface-world-manual-continuity-v124.mjs?rev=0.10.55.122');
const corePin=mapped['./src/surface-world-core-mars-v125.mjs']?.match(/^\.\/src\/surface-world-core-mars-v125\.mjs\?rev=0\.10\.55\.(\d+)$/);assert(corePin&&Number(corePin[1])>=104,'core must retain the post-map-correction source pin');
assert.equal(mapped['./src/astra-compact-chart-v235.mjs'],'./src/astra-compact-chart-v235.mjs?rev=0.10.55.207');

const replacements=[
 ['super.updateHUD();const f=this.m.surface.flight,q=manualStatus(this.m),button=', 'super.updateHUD();if(isCarrierVisit(this.m))return;const f=this.m.surface.flight,q=manualStatus(this.m),button='],
 ['if(isCarrierVisit(this.m)||q.emergency)return;', 'if(q.emergency)return;'],
 ["$('mars-context-coordinates').textContent=coordinateLabel(geo);const q=manualStatus(this.m);if(!q||q.emergency||isCarrierVisit(this.m))return;", "$('mars-context-coordinates').textContent=coordinateLabel(geo);if(isCarrierVisit(this.m))return;const q=manualStatus(this.m);if(!q||q.emergency)return;"],
 ['map(c,large){const q=manualStatus(this.m);if(q&&!q.emergency&&!isCarrierVisit(this.m)){', 'map(c,large){if(isCarrierVisit(this.m)){super.map(c,large);return;}const q=manualStatus(this.m);if(q&&!q.emergency){']
];
if(process.argv[2]==='--child'){
 const baseline=process.argv[3]==='baseline',counts={mola4:0,mola32:0};
 globalThis.__molaCount=name=>counts[name]++;
 globalThis.__molaCounts=()=>({...counts});
 globalThis.__digest=digest;
 const sourceURL=new URL('src/surface-world-manual-continuity-v124.mjs',root);
 let target=readFileSync(sourceURL,'utf8');
 for(const [a,b] of replacements){assert.equal(target.split(b).length-1,1,b);if(baseline)target=target.replace(b,a);}
 registerHooks({load(url,context,next){
  const result=next(url,context),name=url.endsWith('/mars-global-mola4-v132.mjs')?'mola4':url.endsWith('/mars-global-source-v129.mjs')?'mola32':null;
  if(name){const lead=name==='mola4'?'export function globalMolaElevation(lat,lon){':'export function continentalElevationAt(lat,lon){';const s=Buffer.from(result.source).toString();assert(s.includes(lead));return {...result,source:s.replace(lead,lead+'globalThis.__molaCount("'+name+'");')};}
  if(url.endsWith('/surface-world-manual-continuity-v124.mjs'))return {...result,source:target};
  if(!url.endsWith('/astra-game-cruise-mobile-world-v157.test.mjs'))return result;
  let s=Buffer.from(result.source).toString().replace('const a=makeMission();','Date.now=()=>Date.parse("2026-12-28T15:00:00Z");const a=makeMission(new Date(Date.now()).toISOString());');
  const anchor='a.astraFlight.positionM[1]=126001;';assert(s.includes(anchor));
  const probe=`
  const checkpoints=[],uiIds=['sol','sol-clock','coordinates','weather-reading','flight-tag','flight-alt','flight-speed','flight-mode','objective','objective-distance','world-controls','interaction-text','world-interact','radar-caption','map-title','map-subtitle','waypoint-label','astra-speed-control','astra-speed-select','astra-cruise-hold'];
  const snapshot=()=>({mission:globalThis.__digest(a),hud:globalThis.__digest(uiIds.map(id=>{const el=$(id);return [id,el?.textContent,el?.hidden,el?.disabled,el?.value,el?.getAttribute('aria-label'),el?.getAttribute('title')]})),owner:a.vehicleControl.owner,position:a.manualSpace.positionM.slice()});
  const initial=globalThis.__molaCounts();assert.equal(a.vehicleControl.owner,'astra-pilot');
  click('astra-cruise-hold');for(let j=0;j<8;j++){step(300);assert.equal(a.vehicleControl.owner,'astra-pilot');checkpoints.push(snapshot());}
  const draw=[];for(const name of ['clearRect','beginPath','moveTo','lineTo','closePath','fill','stroke','strokeRect','fillRect','save','restore','translate','rotate','fillText','arc','drawImage','setTransform','strokeText']){const prior=ctx[name];ctx[name]=function(...args){draw.push([name,this.fillStyle,this.strokeStyle,this.lineWidth,this.font,this.textAlign,...args.map(x=>x&&typeof x==='object'?(x.id||x.constructor.name):x)]);return prior?.apply(this,args);};}
  w.toggle('map');w.updateHUD();draw.length=0;const mapResult=w.map($('large-map'),true);assert(draw.length>10);const map={commands:draw.length,hash:globalThis.__digest(draw),snapshot:snapshot(),returnValue:mapResult};w.toggle(null);w.updateHUD();
  const carrier={initial,after:globalThis.__molaCounts(),checkpoints,map,closed:snapshot()};
  const beforeRef=globalThis.__molaCounts(),heights=[terrainHeight(0,0),terrainHeight(15000,0),terrainHeight(500000,0),terrainHeight(-3500000,1000000)];assert(heights.every(Number.isFinite));const afterRef=globalThis.__molaCounts();assert(afterRef.mola4>beforeRef.mola4&&afterRef.mola32>beforeRef.mola32);
  // The existing fixture's direct invalid warning-height seam is intentionally
  // retained solely as legacy owner-recovery coverage, not ordinary flight.
  // Releasing its inconsistent carrier record must keep the true Surveyor
  // globe and real source samples.
  const beforeRecovery=globalThis.__molaCounts();
  `;
  s=s.replace(anchor,probe+anchor);
  s=s.replace("w.destroy();console.log('PASS actual native Astra mobile",`const recovery={owner:a.vehicleControl.owner,carrier:!!a.carrierVisit,source:globalThis.__molaCounts(),before:beforeRecovery,manualPreview:!!w.spaceView?.manualPreview,geometry:globalThis.__digest(Array.from(w.spaceView?.world?.geometry?.attributes?.position?.array||[])),anchor:globalThis.__digest(a.spaceTravel?.anchor)};console.log('MOLA_AUDIT '+JSON.stringify({carrier,heights,recovery}));w.destroy();console.log('PASS actual native Astra mobile`);
  return {...result,source:s};
 }});
 await import(new URL('tests/astra-game-cruise-mobile-world-v157.test.mjs',root));
}else{
 test('valid native Astra long cruise and map skip only discarded terrain queries with exact gameplay, HUD and map commands',()=>{
  function run(variant){const p=spawnSync(process.execPath,[path,'--child',variant],{encoding:'utf8',maxBuffer:8e6,timeout:120000});assert.equal(p.status,0,p.stdout+'\n'+p.stderr);const line=p.stdout.split('\n').find(l=>l.startsWith('MOLA_AUDIT '));assert(line,p.stdout);return JSON.parse(line.slice(11));}
  const before=run('baseline'),after=run('candidate');
  assert.equal(before.carrier.initial.mola4,0);assert.equal(before.carrier.initial.mola32,0);
  assert(before.carrier.after.mola4>=32&&before.carrier.after.mola32>=32);
  assert.deepEqual(after.carrier.after,{mola4:0,mola32:0});
  assert.deepEqual(before.carrier.checkpoints,after.carrier.checkpoints);
  assert.deepEqual(before.carrier.map,after.carrier.map);
  assert.deepEqual(before.carrier.closed,after.carrier.closed);
  assert.deepEqual(before.heights,after.heights);
  assert.equal(before.recovery.owner,'surveyor');assert.equal(before.recovery.owner,after.recovery.owner);
  assert.equal(before.recovery.carrier,after.recovery.carrier);
  assert.equal(before.recovery.manualPreview,true);assert.equal(before.recovery.manualPreview,after.recovery.manualPreview);assert.equal(before.recovery.geometry,after.recovery.geometry);
  assert.equal(before.recovery.anchor,after.recovery.anchor);
  // The existing recovery path includes asynchronous globe source preparation;
  // its sample count can vary across processes. Both must still sample
  // complete relief, with exact source geometry and direct height parity.
  for(const key of ['mola4','mola32']){const a=before.recovery.source[key]-before.recovery.before[key],b=after.recovery.source[key]-after.recovery.before[key];assert(a>30000&&b>30000);console.log('Actual recovery',key,'before/after',a,b);}
  console.log('Actual native carrier queries before/after',before.carrier.after,after.carrier.after,'map commands/hash',before.carrier.map.commands,before.carrier.map.hash,'terrain heights',after.heights,'fallback',after.recovery.owner,after.recovery.manualPreview);
 });
}
