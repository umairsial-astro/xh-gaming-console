import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {spawnSync} from 'node:child_process';
import {readFileSync,realpathSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
const own=new URL('../',import.meta.url),path=fileURLToPath(import.meta.url),fixture=pathToFileURL(realpathSync(fileURLToPath(new URL('tests/astra-game-cruise-mobile-world-v157.test.mjs',own)))),actualRoot=new URL('../',fixture),hash=x=>createHash('sha256').update(x).digest('hex'),digest=x=>hash(JSON.stringify(x));
const html=readFileSync(new URL('index.html',own),'utf8'),mapped=JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
for(const name of ['mars-global-mola4-v132.mjs','mars-global-source-v129.mjs'])assert.equal(mapped['./src/'+name],'./src/'+name+'?rev=0.10.55.84');
assert.equal(mapped['./src/field-guide-controls-v137.mjs'],'./src/field-guide-controls-v137.mjs?rev=0.10.55.169');

if(process.argv[2]==='--child'){
 const eager=process.argv[3]==='eager',stats={};
 globalThis.__decodeStart=name=>{const q=stats[name]??={count:0};q.count++;q.start=performance.now();};
 globalThis.__decodeEnd=name=>{const q=stats[name];q.ms=performance.now()-q.start;};
 globalThis.__decodeStats=()=>structuredClone(stats);
 globalThis.__digest=digest;
 registerHooks({load(url,ctx,next){
  const r=next(url,ctx),name=url.endsWith('/mars-global-mola4-v132.mjs')?'mola4':url.endsWith('/mars-global-source-v129.mjs')?'mola32':null;
  if(name){
   const local=name==='mola4'?'mars-global-mola4-v132.mjs':'mars-global-source-v129.mjs';
   let s=readFileSync(new URL('src/'+local,own),'utf8');
   const lead='const decodeHeights=()=>sourceHeights??=(()=>{';assert(s.includes(lead));s=s.replace(lead,lead+'globalThis.__decodeStart("'+name+'");').replace('return heights;})();','globalThis.__decodeEnd("'+name+'");return heights;})();');
   // Identical code/data; only eager cache warming models the original
   // startup evaluation. Compare independently across cold processes.
   if(eager)s+='\ndecodeHeights();'+(name==='mola4'?'poles();':'');
   return {...r,source:s};
  }
  if(!url.endsWith('/astra-game-cruise-mobile-world-v157.test.mjs'))return r;
  let s=Buffer.from(r.source).toString().replace('const a=makeMission();','Date.now=()=>Date.parse("2026-12-28T15:00:00Z");const a=makeMission(new Date(Date.now()).toISOString());');
  const anchor='a.astraFlight.positionM[1]=126001;';assert(s.includes(anchor));
  s=s.replace(anchor,`
  const checkpoints=[],uiIds=['sol','sol-clock','coordinates','weather-reading','flight-tag','flight-alt','flight-speed','flight-mode','objective','objective-distance','world-controls','interaction-text','world-interact','radar-caption','map-title','map-subtitle','waypoint-label','astra-speed-control','astra-speed-select','astra-cruise-hold'];
  const snapshot=()=>({mission:globalThis.__digest(a),hud:globalThis.__digest(uiIds.map(id=>{const el=$(id);return [id,el?.textContent,el?.hidden,el?.disabled,el?.value,el?.getAttribute('aria-label'),el?.getAttribute('title')]})),owner:a.vehicleControl.owner,position:a.manualSpace.positionM.slice()});
  const firstGame=globalThis.__decodeStats();click('astra-cruise-hold');
  for(let j=0;j<8;j++){step(300);assert.equal(a.vehicleControl.owner,'astra-pilot');checkpoints.push(snapshot());}
  w.toggle('map');w.updateHUD();checkpoints.push(snapshot());w.toggle(null);w.updateHUD();checkpoints.push(snapshot());
  const beforeRecovery=globalThis.__decodeStats();
  // Existing fixture's deliberately inconsistent warning height tests
  // legacy owner recovery, not normal player-controlled launch.
  `+anchor);
  s=s.replace("w.destroy();console.log('PASS actual native Astra mobile",`const recovery={owner:a.vehicleControl.owner,carrier:!!a.carrierVisit,manualPreview:!!w.spaceView?.manualPreview,geometry:globalThis.__digest(Array.from(w.spaceView?.world?.geometry?.attributes?.position?.array||[])),anchor:globalThis.__digest(a.spaceTravel?.anchor),decodes:globalThis.__decodeStats()};console.log('MOLA_GAME '+JSON.stringify({checkpoints,firstGame,beforeRecovery,recovery}));w.destroy();console.log('PASS actual native Astra mobile`);
  return {...r,source:s};
 }});
 const t=performance.now();await import(new URL('src/surface-world-mobile-controls-v149.mjs',actualRoot));const importMs=performance.now()-t,initial=globalThis.__decodeStats();
 const g=await import(new URL('src/mars-global-mola4-v132.mjs',actualRoot)),r=await import(new URL('src/mars-global-source-v129.mjs',actualRoot));
 // Invalid API results remain null, and don't cause accidental decode.
 for(const x of [g.globalMolaElevation(91,0),g.globalMolaElevation(NaN,0),g.globalNativeSample(-1,0),r.continentalNativeSample(704,0),r.continentalElevationAt(7,137),r.continentalElevationAt(0,150)])assert.equal(x,null);
 assert.deepEqual(globalThis.__decodeStats(),initial);
 await import(fixture);
 const n4=new Int16Array(1440*720),n32=new Int16Array(704*704);for(let y=0;y<720;y++)for(let x=0;x<1440;x++)n4[y*1440+x]=g.globalNativeSample(y,x);for(let y=0;y<704;y++)for(let x=0;x<704;x++)n32[y*704+x]=r.continentalNativeSample(y,x);
 const q=[];let seed=123;const rand=()=>{seed=(seed*48271)%2147483647;return seed/2147483647;};
 for(let i=0;i<10000;i++){const a=rand()*180-90,b=rand()*720-360;q.push([g.globalMolaElevation(a,b),r.continentalElevationAt(-15.59375+rand()*22,126.375+rand()*22)]);}
 for(const a of [-90,-89.999,-89.875,0,89.875,89.999,90])for(const b of [-540,-180,-179.99,0,179.99,180,540])q.push([a,b,g.globalMolaElevation(a,b)]);
 for(const a of [-15.59375,-15.594,6.40625,6.40626])for(const b of [126.375,126.374,148.375,148.376])q.push([a,b,r.continentalElevationAt(a,b)]);
 console.log('MOLA_SOURCES '+JSON.stringify({initial,importMs,after:globalThis.__decodeStats(),hashes:[hash(Buffer.from(n4.buffer)),hash(Buffer.from(n32.buffer)),digest(q)]}));
}else{
 test('synchronous source-grid cache defers decode only, with exact full native source parity and valid carrier/recovery gameplay',()=>{
  function run(variant){const p=spawnSync(process.execPath,[path,'--child',variant],{encoding:'utf8',maxBuffer:8e6,timeout:120000});assert.equal(p.status,0,p.stdout+'\n'+p.stderr);const parse=prefix=>{const line=p.stdout.split('\n').find(l=>l.startsWith(prefix));assert(line,p.stdout);return JSON.parse(line.slice(prefix.length));};return {game:parse('MOLA_GAME '),data:parse('MOLA_SOURCES ')};}
  const eager=run('eager'),lazy=run('lazy'),expected=['dc13be36a6e08181b9db3abdfa5eaea962772c2da3bff0e8563f00bf14babd24','1bd1f401eb40698c0dc53745dd9db134e2f8430654a4af2b3013aefaf802f3a9','b465ec8a77c9a8151426c4b518040c6c6611468f895a9bdd150589a897d6a097'];
  assert.deepEqual(eager.data.hashes,expected);assert.deepEqual(lazy.data.hashes,expected);
  assert.deepEqual(lazy.data.initial,{});assert.deepEqual(lazy.game.firstGame,{});assert.deepEqual(lazy.game.beforeRecovery,{});
  assert.deepEqual(eager.game.checkpoints,lazy.game.checkpoints);
  for(const k of ['owner','carrier','manualPreview','geometry','anchor'])assert.deepEqual(eager.game.recovery[k],lazy.game.recovery[k]);
  assert.equal(lazy.game.recovery.owner,'surveyor');assert.equal(lazy.game.recovery.manualPreview,true);
  for(const name of ['mola4','mola32']){assert.equal(eager.data.initial[name].count,1);assert.equal(eager.data.after[name].count,1);assert.equal(lazy.game.recovery.decodes[name].count,1);assert.equal(lazy.data.after[name].count,1);}
  console.log('native graph import ms, elapsed decode shifted (not transfer):',eager.data.importMs,lazy.data.importMs,'eager decode ms',eager.data.initial.mola4.ms,eager.data.initial.mola32.ms,'first genuine Surveyor recovery decode',lazy.game.recovery.decodes.mola4.ms,lazy.game.recovery.decodes.mola32.ms,'cache reused; exact grids and 10k interpolation pairs',lazy.data.hashes);
 });
}
