import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {spawnSync} from 'node:child_process';
import {readFileSync,realpathSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
const own=new URL('../',import.meta.url),path=fileURLToPath(import.meta.url),fixture=pathToFileURL(realpathSync(fileURLToPath(new URL('tests/gale-manual-source-handoff-v205.test.mjs',own))));
if(process.argv[2]==='--child'){
 const baseline=process.argv[3]==='baseline',measure=[];let inCopy=false,serializations=0;
 globalThis.__sourceSerialized=()=>{if(inCopy)serializations++;};
 globalThis.__beginHandoff=()=>{inCopy=true;serializations=0;return performance.now();};
 globalThis.__endHandoff=t=>{measure.push({ms:performance.now()-t,serializations});inCopy=false;};
 globalThis.__handoffMeasure=()=>structuredClone(measure);
 registerHooks({load(url,ctx,next){
  const r=next(url,ctx);
  if(url.endsWith('/mars-local-handoff-v124.mjs')){
   let s=readFileSync(new URL('src/mars-local-handoff-v124.mjs',own),'utf8');
   const clone='m.clone.call(Object.create(m,{userData:{value:{}}}))';assert.equal(s.split(clone).length-1,1);
   if(baseline)s=s.replace(clone,'m.clone()');
   s=s.replace('export function frameLocalGroundHandoff(','function frameLocalGroundHandoffImpl(');
   s+='\nexport function frameLocalGroundHandoff(...args){const t=globalThis.__beginHandoff();try{return frameLocalGroundHandoffImpl(...args)}finally{globalThis.__endHandoff(t)}}';
   return {...r,source:s};
  }
  if(!url.endsWith('/gale-manual-source-handoff-v205.test.mjs'))return r;
  let s=Buffer.from(r.source).toString(),end=s.indexOf("test('actual original Surveyor");assert(end>0);
  s=s.slice(0,end).replace('const m=makeMission();','const m=makeMission("2026-12-28T15:00:00Z");').replace('x:-110,z:-190','x:-110,z:515');
  s+=`
 const sha=x=>createHash('sha256').update(x).digest('hex'),digest=x=>sha(JSON.stringify(x));
 const origJSON=T.Texture.prototype.toJSON;T.Texture.prototype.toJSON=function(...args){if(this.image?.data)globalThis.__sourceSerialized();return origJSON.apply(this,args);};
 const f=await fixture();try{
  let n=0;while(manualStatus(f.m).groundClearanceM<430&&n++<3000)ticks(f.m,{forward:1},1);assert(n<3000);ticks(f.m,{},90);
  f.frame();await f.settle();assert(f.held.length>=1);
  let q=f.frame(),mapped=[...f.land.tiles.values()].find(t=>t.mapped==='ctx')?.root;assert(mapped);
  const pendingMaterial=cloneFor(f.view,mapped).material,sourceMaterial=mapped.material,sourceUserData=sourceMaterial.userData;
  let pendingDisposals=0,sourceDisposals=0;pendingMaterial.addEventListener('dispose',()=>pendingDisposals++);sourceMaterial.addEventListener('dispose',()=>sourceDisposals++);
  const snapshots=[],geometryHashes=new WeakMap();
  const ghash=g=>{let value=geometryHashes.get(g);if(value)return value;const h=createHash('sha256');for(const name of Object.keys(g.attributes).sort()){h.update(name);h.update(Buffer.from(g.attributes[name].array.buffer));}if(g.index)h.update(Buffer.from(g.index.array.buffer));value=h.digest('hex');geometryHashes.set(g,value);return value;};
  const state=()=>{const hand=f.view.manualPreview.handoff,rows=[];for(const {source,copy} of hand.terrainPairs){
   assert.equal(copy.name,source===f.land.ground?'Original existing Mars terrain handoff':source.name);
   if(!source.isMesh)continue;assert.equal(copy.geometry,source.geometry);
   const originals=Array.isArray(source.material)?source.material:[source.material],clones=Array.isArray(copy.material)?copy.material:[copy.material];assert.equal(clones.length,originals.length);
   for(let i=0;i<originals.length;i++){const a=originals[i],b=clones[i];assert.equal(b.constructor,a.constructor);assert.equal(b.userData.secondaryTerrainMap,a.userData.secondaryTerrainMap);assert.equal(b.terrainCliffMap,a.terrainCliffMap);assert.equal(b.map,a.map);assert.equal(b.normalMap,a.normalMap);assert.equal(b.roughnessMap,a.roughnessMap);assert.equal(b.depthWrite,a.depthWrite);assert.equal(b.visible,a.visible);assert.equal(b.color?.getHex(),a.color?.getHex());}
   rows.push([source.name,source.position.toArray(),source.visible,ghash(source.geometry),clones.map(b=>[b.type,b.opacity,b.transparent,b.depthWrite,b.color?.getHex(),b.userData.marsHandoffClipMode,b.userData.secondaryTerrainMap?.image?.width])]);
  }return {rows:digest(rows),pose:digest(f.m),pairs:hand.terrainPairs.length};};
  const snapshot=()=>{const rendered=render(f.view.scene,f.camera);return {...state(),pixels:sha(rendered.pixels),depth:sha(Buffer.from(rendered.depth.buffer))};};
  snapshots.push(snapshot());
  f.releaseCTX();await f.settle();q=f.frame();
  const actual=cloneFor(f.view,mapped).material;assert.notEqual(actual,pendingMaterial);assert.equal(pendingDisposals,1);assert.equal(sourceDisposals,0);assert.equal(sourceMaterial.userData,sourceUserData);assert.equal(actual.userData.secondaryTerrainMap,sourceMaterial.userData.secondaryTerrainMap);assert(actual.terrainCliffMap?.image?.data?.length>10000);
  const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};actual.onBeforeCompile(shader,{});assert(shader.uniforms.terrainCliffMap);assert(shader.uniforms.marsHandoffDepthM);
  const shaderHash=digest([shader.vertexShader,shader.fragmentShader,Object.keys(shader.uniforms).sort()]);
  snapshots.push(snapshot());let previous=f.view.manualPreview.handoff;
  const flight=[];
  for(let i=0;i<5;i++){
   ticks(f.m,{jump:true},24);const t=performance.now();q=f.frame();const elapsed=performance.now()-t,next=f.view.manualPreview.handoff;assert(next);
   const oldMap=new Map(previous.terrainPairs.map(p=>[p.source,p.copy])),common=next.terrainPairs.filter(p=>oldMap.has(p.source));
   assert.notEqual(next.root,previous.root,'same existing root replacement lifecycle');assert.equal(previous.root.parent,null);assert(common.length>100);
   assert.equal(JSON.stringify(f.m.spaceTravel.anchor),f.orig);assert.equal(syncVehicleOwner(f.m).owner,'surveyor');
   const measurement=globalThis.__handoffMeasure().at(-1);
   flight.push({z:q.mappedLocation.z,coverage:playableCoverageAt(q.mappedLocation.x,q.mappedLocation.z).source,elapsed,measurement,common:common.length,pairs:next.terrainPairs.length});
   if(i===0||i===2||i===4)snapshots.push(snapshot());else snapshots.push(state());previous=next;
  }
  assert(flight.some(x=>/USGS Gale context/.test(x.coverage)));assert(flight.some(x=>/MOLA 128ppd/.test(x.coverage)));
  // Keep the existing nested-source replacement behavior. Actual removed
  // source ring geometry must never survive in a copied scene.
  const old=f.view.manualPreview.handoff,oldRings=[...f.land.horizon.group.children],oldGeometry=oldRings.map(r=>r.geometry);
  const sf={x:q.mappedLocation.x,y:q.mappedLocation.anchorGroundM+q.positionM[1],z:q.mappedLocation.z,rotationY:0};
  assert(f.land.horizon.update(sf.x+304,sf.z,q.groundClearanceM,true));
  frameLocalGroundHandoff(f.view,f.view.manualPreview,f.land.ground,new T.Vector3(),q.groundClearanceM,sf,[]);
  assert.notEqual(f.view.manualPreview.handoff.root,old.root);
  for(const ring of f.land.horizon.group.children){const copy=cloneFor(f.view,ring);assert.equal(copy.geometry,ring.geometry);assert(!oldGeometry.includes(copy.geometry));}
  snapshots.push(state());const finished=f.view.manualPreview.handoff,owned=[...finished.materials.values()];let released=0;
  for(const mat of owned)mat.addEventListener('dispose',()=>released++);
  const srcGeometry=f.land.ground.children.find(o=>o.isMesh)?.geometry;let sourceGeometryDisposed=0;srcGeometry?.addEventListener('dispose',()=>sourceGeometryDisposed++);
  releaseLocalGroundHandoff(f.view.manualPreview);assert.equal(finished.root.parent,null);assert.equal(released,owned.length);assert.equal(sourceGeometryDisposed,0);assert.equal(sourceDisposals,0);
  console.log('HANDOFF_AUDIT '+JSON.stringify({snapshots,flight,shaderHash,sourceDisposals,released,sourceGeometryDisposed}));
 }finally{f.dispose();T.Texture.prototype.toJSON=origJSON;}
 `;
  return {...r,source:s};
 }});
 await import(fixture);
}else{
 test('actual native mapped flight avoids only discarded optical userData serialization with exact measured source render and disposal parity',()=>{
  const run=variant=>{const r=spawnSync(process.execPath,[path,'--child',variant],{encoding:'utf8',maxBuffer:8e6,timeout:180000});assert.equal(r.status,0,r.stdout+'\n'+r.stderr);const line=r.stdout.split('\n').find(s=>s.startsWith('HANDOFF_AUDIT '));assert(line,r.stdout);return JSON.parse(line.slice('HANDOFF_AUDIT '.length));};
  const old=run('baseline'),next=run('candidate');assert.deepEqual(old.snapshots,next.snapshots);assert.equal(old.shaderHash,next.shaderHash);
  assert.equal(old.sourceDisposals,next.sourceDisposals);assert.equal(old.released,next.released);assert.equal(old.sourceGeometryDisposed,next.sourceGeometryDisposed);
  assert.deepEqual(old.flight.map(x=>[x.z,x.coverage,x.common,x.pairs]),next.flight.map(x=>[x.z,x.coverage,x.common,x.pairs]));
  const serial=x=>x.flight.reduce((a,b)=>a+b.measurement.serializations,0);assert(serial(old)>0);assert.equal(serial(next),0);
  const median=x=>x.flight.map(a=>a.measurement.ms).sort((a,b)=>a-b)[2];
  console.log('actual same 5 source boundary updates native handoff median ms baseline/new',median(old),median(next),'discarded texture serializations',serial(old),serial(next),'source+handoff frame durations',old.flight.map(x=>x.elapsed),next.flight.map(x=>x.elapsed),'exact native pixel/depth/source/mission parity');
 });
}
