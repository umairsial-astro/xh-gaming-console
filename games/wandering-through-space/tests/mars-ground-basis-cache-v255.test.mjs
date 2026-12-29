import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {spawnSync} from 'node:child_process';
import {readFileSync,realpathSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
const own=new URL('../',import.meta.url),path=fileURLToPath(import.meta.url),fixture=pathToFileURL(realpathSync(fileURLToPath(new URL('tests/mars-remote-source-globe-v206.test.mjs',own))));
if(process.argv[2]==='--child'){
 const baseline=process.argv[3]==='baseline',benchmark=process.argv[3]==='benchmark';let radials=0,bases=0,capture=benchmark,frame=null;const snapshots=[],captured=[];
 globalThis.__baseline=baseline;
 globalThis.__rad=(f,x,z)=>{radials++;if(capture&&f&&captured.length<40000&&Number.isFinite(x+z)){if(!frame)frame=f;if(f===frame)captured.push([x,z]);}};
 globalThis.__benchmarkInputs=()=>{capture=false;return {captured,frame};};globalThis.__basis=()=>bases++;globalThis.__capture=x=>snapshots.push(x);
 process.on('exit',()=>console.log('BASIS_AUDIT '+JSON.stringify({radials,bases,snapshots})));
 registerHooks({load(url,ctx,next){const r=next(url,ctx);
  if(url.endsWith('/mars-ground-frame-v134.mjs')){
   let s=readFileSync(new URL('src/mars-ground-frame-v134.mjs',own),'utf8');
   const basis='const t=radialBasis(frame),d=Math.hypot(x,z);if(d===0)return frame===active?t.radial.clone():t.radial;';
   assert.equal(s.split(basis).length-1,1);
   if(baseline)s=s.replace(basis,'const t=frameBasis(frame),d=Math.hypot(x,z);if(d===0)return t.radial;');
   if(!benchmark)s=s.replace('export function frameBasis(frame){','export function frameBasis(frame){globalThis.__basis();');
   s=s.replace('export function groundRadial(frame,x,z){','export function groundRadial(frame,x,z){globalThis.__rad(frame===active?frame:null,x,z);');
   s+='\nexport const __cachedFrame=()=>radialCache?.frame??null;';
   if(benchmark)s+='\nexport function __oldGroundRadial(frame,x,z){globalThis.__rad(frame===active?frame:null,x,z);if(!frame){let g=galeCoordinates(x,z);return radialFromGeo(g.latitudeDeg,g.longitudeDeg);}const t=frameBasis(frame),d=Math.hypot(x,z);if(d===0)return t.radial;return t.radial.clone().multiplyScalar(Math.cos(d/radius)).addScaledVector(t.east,x/d*Math.sin(d/radius)).addScaledVector(t.south,z/d*Math.sin(d/radius)).normalize();}';
   return {...r,source:s};
  }
  if(!url.endsWith('/mars-remote-source-globe-v206.test.mjs'))return r;
  let s=Buffer.from(r.source).toString();
  s=s.replace("import test from 'node:test';","import test from 'node:test';import {createHash} from 'node:crypto';");
  s=s.replace('activateGroundFrame,activeGroundCoordinates,groundTangent','activateGroundFrame,activeGroundCoordinates,groundTangent,groundRadial,frameBasis,groundFrameRevision,__cachedFrame');
  if(benchmark)s=s.replace('groundFrameRevision,__cachedFrame','groundFrameRevision,__cachedFrame,__oldGroundRadial');
  s=s.replace('const m=makeMission();','const m=makeMission("2026-12-28T15:00:00Z");');
  s=s.replace('pixels:Uint8ClampedArray.from(im.data),png:', 'pixels:Uint8ClampedArray.from(im.data),depth:Float32Array.from(raster.buffer.depth),png:');
  const marker="test('actual remote Olympus-region";
  assert(s.includes(marker));
  s=s.replace(marker,`
 const sha=x=>createHash('sha256').update(x).digest('hex'),digest=x=>sha(JSON.stringify(x));
 function geometryHash(g){const h=createHash('sha256');for(const key of Object.keys(g.attributes).sort()){h.update(key);h.update(Buffer.from(g.attributes[key].array.buffer));}if(g.index)h.update(Buffer.from(g.index.array.buffer));return h.digest('hex');}
 function snap(m,f,label){const r=renderScene(f.view.scene,f.camera);const rows=[];f.land?.ground.traverse(o=>{if(o.isMesh)rows.push([o.name,o.position.toArray(),geometryHash(o.geometry),o.material?.map?.image?.width??0,o.material?.terrainCliffMap?.image?.width??0]);});
  globalThis.__capture({label,pixels:sha(r.pixels),depth:sha(Buffer.from(r.depth.buffer)),geometry:geometryHash(f.view.world.geometry),terrain:digest(rows),mission:digest(m),owner:syncVehicleOwner(m).owner,landCount:f.land?.tiles.size??0});
 }
 `+marker);
  s=s.replace("const im=renderScene(f.view.scene,f.camera);","snap(m,f,'Olympus high');const im=renderScene(f.view.scene,f.camera);");
  s=s.replace('streamed=true;assert(Math.abs(radialClearance', "if(!streamed){await f.settle();last=f.frame();snap(m,f,'Olympus near source');}streamed=true;if(last.groundClearanceM<650&&!globalThis.__nearBorrowed){globalThis.__nearBorrowed=true;assert(f.view.manualPreview.handoff);snap(m,f,'Olympus borrowed terrain');}assert(Math.abs(radialClearance");
  s=s.replace("console.log('actual remote manual source descent'", "f.land.updateLOD(pos.x,pos.z,pos.altitudeM);globalThis.__capture({label:'ground handoff',mission:digest(m),height:terrainHeight(pos.x,pos.z),geometry:digest([...f.land.tiles.values()].map(t=>geometryHash(t.root.geometry))),owner:syncVehicleOwner(m).owner});console.log('actual remote manual source descent'");
  s=s.replace("console.log('actual date-line movement'", "snap(m,f,'date-line');console.log('actual date-line movement'");
  s+=`
 test('cached private source basis never escapes and tracks exact chart component edits and reactivation',()=>{
  const origin=radialFromGeo(89.999,179.95),east=radialFromGeo(0,179.951).sub(radialFromGeo(0,179.949));east.addScaledVector(origin,-east.dot(origin)).normalize();
  const f=activateGroundFrame({version:1,origin:origin.toArray(),east:east.toArray()});
  function expected(frame,x,z){const t=frameBasis(frame),d=Math.hypot(x,z);if(d===0)return t.radial;return t.radial.clone().multiplyScalar(Math.cos(d/3396190)).addScaledVector(t.east,x/d*Math.sin(d/3396190)).addScaledVector(t.south,z/d*Math.sin(d/3396190)).normalize();}
  for(let i=0;i<1000;i++){const x=(i-500)*2.375,z=Math.sin(i)*8367.25;assert.deepEqual(groundRadial(f,x,z).toArray(),expected(f,x,z).toArray());}
  if(!globalThis.__baseline)assert.equal(__cachedFrame(),f);const q=groundRadial(f,0,0);q.set(9,9,9);assert.deepEqual(groundRadial(f,0,0).toArray(),expected(f,0,0).toArray());const publicBasis=frameBasis(f);publicBasis.east.set(1,0,0);assert.deepEqual(groundRadial(f,36,15).toArray(),expected(f,36,15).toArray());
  f.east[0]+=1e-7;assert.deepEqual(groundRadial(f,36,15).toArray(),expected(f,36,15).toArray());f.east[1]-=1e-8;assert.deepEqual(groundRadial(f,36,15).toArray(),expected(f,36,15).toArray());
  const prior=groundFrameRevision(),n=activateGroundFrame({version:1,origin:radialFromGeo(-40,-45).toArray(),east:radialFromGeo(0,-44.999).sub(radialFromGeo(0,-45.001)).normalize().toArray()});assert(groundFrameRevision()>prior);assert.equal(__cachedFrame(),null);assert.deepEqual(groundRadial(n,36,15).toArray(),expected(n,36,15).toArray());assert.deepEqual(groundRadial(f,1,2).toArray(),expected(f,1,2).toArray());activateGroundFrame(null);assert.equal(__cachedFrame(),null);
 });
 `;
  if(benchmark)s+=`test('warm alternating replay of actual native remote-coordinate samples (timings informational)',()=>{const {captured,frame}=globalThis.__benchmarkInputs(),f=activateGroundFrame(frame);assert(captured.length===40000);let sink=0;const run=func=>{const start=performance.now();for(let j=0;j<10;j++)for(const [x,z]of captured){const v=func(f,x,z);sink+=v.x+v.y+v.z;}return performance.now()-start;};for(let i=0;i<4;i++){run(__oldGroundRadial);run(groundRadial);}const old=[],next=[];for(let i=0;i<9;i++){if(i%2){next.push(run(groundRadial));old.push(run(__oldGroundRadial));}else{old.push(run(__oldGroundRadial));next.push(run(groundRadial));}}console.log('400k actual sample calls/run, baseline/candidate ms',old,next,'sink',sink);activateGroundFrame(null);});`;
  return {...r,source:s};
 }});
 await import(fixture);
}else{
 test('actual native remote source lookup reuses only the private active chart basis, exact accepted motion, optical pixels/depth and all source geometry',()=>{
  const run=variant=>{const t=performance.now();const env={...process.env};delete env.NODE_TEST_CONTEXT;const r=spawnSync(process.execPath,[path,'--child',variant],{encoding:'utf8',maxBuffer:8e6,timeout:180000,env});assert.equal(r.status,0,r.stdout+'\n'+r.stderr);const line=r.stdout.match(/BASIS_AUDIT (\{[^\r\n]+\})/);assert(line,r.stdout);return {...JSON.parse(line[1]),ms:performance.now()-t};};
  const a=run('baseline'),b=run('candidate');assert.deepEqual(a.snapshots,b.snapshots);assert.equal(a.radials,b.radials);assert(a.snapshots.some(x=>x.label==='Olympus near source'&&x.landCount>0));assert(a.snapshots.some(x=>x.label==='Olympus borrowed terrain'&&x.landCount>0));assert(b.bases<a.bases*.35);
  console.log('actual remote full fixture basis allocations baseline/new',a.bases,b.bases,'radial calls',a.radials,'native child ms',a.ms,b.ms,'exact optical/depth/geometry/mission/owner snapshots',a.snapshots.map(x=>[x.label,x.landCount]));
 });
}
