import test from 'node:test';
import assert from 'node:assert/strict';
import '../qa/node-gltf-shim.mjs';
import {fetchLocal} from '../qa/node-gltf-shim.mjs';
globalThis.fetch=fetchLocal;
const textureLoader=async url=>{const r=await fetchLocal(url);assert(r.ok);const t=new T.Texture(await createImageBitmap(await r.blob()));t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;};
import * as T from '../vendor/three/three.module.min.js';
import {loadAstraCarrierDeck,disposeAstraCarrierDeck,astraCollisionBoxes} from '../src/astra-original-carrier-v116.mjs';
import {loadAstraGaleGround,frameAstraGaleGround,releaseAstraGaleGround} from '../src/astra-gale-ground-v226.mjs';
import {makeAstraLandingRampSpec,installAstraLandingRamp,setAstraLandingRamp} from '../src/astra-landing-ramp-v226.mjs';
import {installAstraLandingArt,setAstraLandingArt} from '../src/astra-landing-art-v226.mjs';
import {createAstraPilotVisual,showPilotSections,releaseAstraPilotVisual} from '../src/astra-pilot-art-v127.mjs';
import {frameAstraExteriorCamera} from '../src/astra-stern-visual-v154.mjs';
import {frameGaleSafeOrbit} from '../src/astra-gale-safe-orbit-v231.mjs';
import {updateAstraGaleVisualShadow,releaseAstraGaleVisualShadow} from '../src/astra-gale-shadow-v273.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';

for(const software of [true,false])test((software?'low':'high')+' native source Gale projected visual silhouette follows actual terrain and origin without changing gameplay',async()=>{
 const quality=software?'low':'high';const ground=await loadAstraGaleGround({software,quality,fetchImpl:fetchLocal,textureLoader}),deck=await loadAstraCarrierDeck({software,replacementShell:true,sections:['shell','control','garage','transit','dock','crew']});
 const cam=new T.PerspectiveCamera(62,560/360,.00005,18000),pilot=createAstraPilotVisual({_carrierView:{deck},software,camera:cam}),root=pilot.root;
 try{
  showPilotSections(pilot,true);installAstraLandingArt(root);assert(setAstraLandingArt(root,{progress:1,contacts:ground.park.contacts}));
  const collision=JSON.stringify(astraCollisionBoxes(deck)),origin=[ground.park.x,ground.park.y,ground.park.z],chapter={liftM:0,offsetXZ:[0,0]};
  frameGaleSafeOrbit({root,camera:cam,azimuth:-Math.PI/2,elevation:.28,quality,record:ground,chapter,frame:frameAstraExteriorCamera});
  assert(frameAstraGaleGround(ground,{view:pilot.space,camera:cam,scale:.001,originM:origin,elapsedSeconds:0}));
  const args={originM:origin,scale:.001,sun:ground.presentation.clock.direction,day:ground.presentation.clock.day,dust:0,pads:1,now:0};
  assert(updateAstraGaleVisualShadow(ground,root,args));
  const sh=ground.visualShadow,mesh=sh.mesh,map=sh.map,sourceData=map.image.data.slice();assert(mesh.visible&&mesh.parent===ground.root);assert.equal(map.image.width,128);assert.equal(map.image.height,128);assert(sh.coverage>1000&&sh.coverage<12000);assert(sh.triangleCount>1000&&sh.triangleCount<40000);assert(mesh.geometry.index.count/3<10000);
  assert.equal(mesh.material.depthWrite,false);assert.equal(mesh.material.transparent,true);assert.equal(mesh.castShadow,false);assert.equal(map.userData.sourceTopUV,true);
  const pa=mesh.geometry.attributes.position;for(let i=0;i<pa.count;i++){const y=ground.field.heightAt(pa.getX(i),pa.getZ(i));assert(Number.isFinite(y));assert(Math.abs(pa.getY(i)-y-.008)<.002,'exact measured drape');}
  const g=mesh.geometry;assert(updateAstraGaleVisualShadow(ground,root,{...args,now:1000}));assert.equal(sh.mesh.geometry,g);assert.equal(sh.updates,1);
  const draw=()=>{const W=560,H=360,scene=pilot.space.scene;scene.updateMatrixWorld(true);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);const a=new Uint8ClampedArray(W*H*4),r=new SoftwareRaster();r.draw(scene,cam,{data:a,width:W,height:H},W,H);return {a,depth:r.buffer.depth.slice(),receiver:r.buffer.receivers.slice()};};
  const a=draw();mesh.visible=false;const b=draw();mesh.visible=true;assert.deepEqual(a.depth,b.depth);assert.deepEqual(a.receiver,b.receiver);assert.deepEqual(a.a,draw().a);
  let changed=0,other=0;for(let i=0,j=0;i<a.a.length;i+=4,j++)if(a.a[i]!==b.a[i]||a.a[i+1]!==b.a[i+1]||a.a[i+2]!==b.a[i+2]){changed++;if(!b.receiver[j])other++;}
  assert(changed>1000);assert(other<changed*.002+1);
  // Shadow art refreshed when the actual game display origin/pose changes;
  // source terrain and game collision boxes remain intact. No saved state.
  assert(updateAstraGaleVisualShadow(ground,root,{...args,originM:[origin[0]+12,origin[1]+10,origin[2]],now:1200,pads:0}));assert.notDeepEqual(map.image.data,sourceData);assert.notEqual(mesh.geometry,g);assert.equal(sh.updates,2);assert.equal(sh.map,map);
  const lifted=map.image.data.slice(),liftGeom=mesh.geometry;
  assert(updateAstraGaleVisualShadow(ground,root,{...args,originM:[origin[0]+14,origin[1]+10,origin[2]],now:1250,pads:0}));assert.equal(mesh.geometry,liftGeom);assert.deepEqual(map.image.data,lifted);
  assert(!updateAstraGaleVisualShadow(ground,root,{...args,sun:new T.Vector3(1,0,0),day:0,now:1500}));assert(!mesh.visible);
  assert(updateAstraGaleVisualShadow(ground,root,{...args,now:1600}));assert(mesh.visible);assert.deepEqual(map.image.data,sourceData);assert.equal(JSON.stringify(astraCollisionBoxes(deck)),collision);
  const spec=makeAstraLandingRampSpec(ground.field,ground.park);assert(spec);assert(installAstraLandingRamp(root,spec));setAstraLandingRamp(root,1);
  const beforeRamp=sh.updates;assert(updateAstraGaleVisualShadow(ground,root,{...args,ramp:1,now:1900}));assert.equal(sh.updates,beforeRamp+1);assert.notDeepEqual(map.image.data,sourceData);
  setAstraLandingRamp(root,0);assert(updateAstraGaleVisualShadow(ground,root,{...args,ramp:0,now:2200}));assert.deepEqual(map.image.data,sourceData);
  // Once the optional flight travels beyond the local 256 m patch,
  // drape only the authenticated measured context triangles, not a
  // hidden plane or an invented horizon footprint.
  assert(ground.field.contextCollision);
  const farOrigin=[origin[0]+250,origin[1]+10,origin[2]];assert(updateAstraGaleVisualShadow(ground,root,{...args,originM:farOrigin,pads:0,ramp:0,now:2500}));assert(mesh.visible);assert(sh.bounds[0]>ground.field.localBounds.max.x);
  const far=mesh.geometry.attributes.position;for(let i=0;i<far.count;i++){const y=ground.field.heightAt(far.getX(i),far.getZ(i));assert(Number.isFinite(y));assert(Math.abs(far.getY(i)-y-.008)<.003,'exact measured contextual drape');}
  // A changed silhouette need not rebuild the identical measured drape.
  // Exercise real local and context terrain, actual pilot transforms and
  // quantized bounds, and enforce source-version invalidation/disposal.
  for(const base of [0,250]){
   let reuseCount=0,changeCount=0;
   for(let i=0;i<16;i++){
    const originM=[origin[0]+base+i*.8,origin[1]+i*.15,origin[2]],prev=sh.mesh.geometry,bounds=sh.bounds.slice(),mask=map.image.data.slice(),before=sh.updates,priorVersions=sh.drape.sources.map(q=>q.world.clone());let disposed=0;const onDispose=()=>disposed++;prev.addEventListener('dispose',onDispose);
    assert(frameAstraGaleGround(ground,{view:pilot.space,camera:cam,scale:.001,originM,elapsedSeconds:0}));
    assert(updateAstraGaleVisualShadow(ground,root,{...args,originM,pads:0,now:3000+(base+i)*250}));
    prev.removeEventListener('dispose',onDispose);assert.equal(sh.updates,before+1);
    if(mesh.geometry===prev){reuseCount++;assert.deepEqual(sh.bounds,bounds);assert.equal(disposed,0);assert(sh.drape.sources.every((q,i)=>q.world.equals(priorVersions[i])));assert.notDeepEqual(map.image.data,mask);}
    else{changeCount++;assert.equal(disposed,1);}
   }
   assert(reuseCount>0&&changeCount>0,'same-bounds reuse and changed-bounds rebuild on both measured domains');
   const originM=[origin[0]+base+15*.8,origin[1]+15*.15,origin[2]],last=mesh.geometry,previousBounds=sh.bounds.slice(),positions=last.attributes.position.array.slice(),uv=last.attributes.uv.array.slice(),index=last.index.array.slice();
   // Renderer-visible position version change, even with identical values:
   // old geometry must be released and rebuilt rather than trusted.
   sh.drape.sources[0].a.needsUpdate=true;let disposed=0;last.addEventListener('dispose',()=>disposed++);
   assert(updateAstraGaleVisualShadow(ground,root,{...args,originM,pads:.1,now:3000+(base+16)*250}));assert.notEqual(mesh.geometry,last);assert.equal(disposed,1);assert.deepEqual(sh.bounds,previousBounds);assert.deepEqual(mesh.geometry.attributes.position.array,positions);assert.deepEqual(mesh.geometry.attributes.uv.array,uv);assert.deepEqual(mesh.geometry.index.array,index);
  }
  const dispose={g:0,m:0,t:0};mesh.geometry.addEventListener('dispose',()=>dispose.g++);mesh.material.addEventListener('dispose',()=>dispose.m++);map.addEventListener('dispose',()=>dispose.t++);releaseAstraGaleVisualShadow(ground);releaseAstraGaleVisualShadow(ground);assert.deepEqual(dispose,{g:1,m:1,t:1});assert(!mesh.parent);
  console.log(software?'low':'high','shadow changed native RGB',changed,'nonterrain contact-edge pixels',other,'source triangles',sh.triangleCount,'overlay source triangles',sh.mesh.geometry.index.count/3);
 }finally{releaseAstraPilotVisual(pilot);disposeAstraCarrierDeck(deck);releaseAstraGaleGround(ground);}
});

// Exact duplicate projection across the real original source hull, not a
// generated mesh. Versioned positions explicitly exercise the generic path.
test('actual Astra source position seams reuse only exact projection; versioned source stays byte-identical',async()=>{
 const software=true,quality='balanced',ground=await loadAstraGaleGround({software,quality,fetchImpl:fetchLocal,textureLoader}),deck=await loadAstraCarrierDeck({software,replacementShell:true,sections:['shell','control','garage','dock','Garage_Hatch','Hatch_3']});
 const cam=new T.PerspectiveCamera(62,504/346,.00005,18000),pilot=createAstraPilotVisual({_carrierView:{deck},software,camera:cam}),root=pilot.root;
 const sourceAttrs=new Set(),sourceHeight=ground.field.heightAt;let calls=0;ground.field.heightAt=(...a)=>{calls++;return sourceHeight(...a);};
 try{
  showPilotSections(pilot,true);installAstraLandingArt(root);
  root.traverseVisible(o=>{if(o.isMesh&&o.geometry?.attributes.position)sourceAttrs.add(o.geometry.attributes.position);});
  const collision=JSON.stringify(astraCollisionBoxes(deck)),check=(o,heading,pads,snapshot=null)=>{
   root.rotation.y=heading;root.updateMatrixWorld(true);
   assert(setAstraLandingArt(root,{progress:pads,contacts:ground.park.contacts}));
   const chapter={liftM:o[1]-ground.park.y,offsetXZ:[o[0],o[2]]};
   frameGaleSafeOrbit({root,camera:cam,azimuth:-Math.PI/2,elevation:.28,quality,record:ground,chapter,frame:frameAstraExteriorCamera});
   assert(frameAstraGaleGround(ground,{view:pilot.space,camera:cam,scale:.001,originM:o,elapsedSeconds:180}));
   releaseAstraGaleVisualShadow(ground);calls=0;
   assert(updateAstraGaleVisualShadow(ground,root,{originM:o,scale:.001,sun:ground.presentation.clock.direction,day:ground.presentation.clock.day,dust:0,pads,now:1000}));
   const r=ground.visualShadow,result={map:r.map.image.data.slice(),bounds:r.bounds.slice(),vertices:r.vertexCount,triangles:r.triangleCount,coverage:r.coverage,position:r.mesh.geometry.attributes.position.array.slice(),uv:r.mesh.geometry.attributes.uv.array.slice(),index:r.mesh.geometry.index.array.slice()};
   assert(result.coverage>1000);
   if(snapshot)assert.deepEqual(result,snapshot);
   return {result,calls};
  };
  const scenarios=[[[0,ground.park.y,0],0,1],[[45,ground.park.y+19,-12],.6,0],[[250,ground.park.y+15,0],-.3,0]];
  const cached=scenarios.map(a=>check(...a));
  for(const p of sourceAttrs)p.needsUpdate=true;
  let saved=0,total=0;
  for(let i=0;i<scenarios.length;i++){const generic=check(...scenarios[i],cached[i].result);assert(cached[i].calls<generic.calls);saved+=generic.calls-cached[i].calls;total+=generic.calls;}
  assert(saved/total>.25,'remove duplicate exact height lookups on authored source');
  assert.equal(JSON.stringify(astraCollisionBoxes(deck)),collision);
  console.log({sourceProjectionHeightCalls:total,reusedExactCalls:saved,ratio:saved/total});
 }finally{releaseAstraPilotVisual(pilot);disposeAstraCarrierDeck(deck);releaseAstraGaleGround(ground);}
});

// Reproduce the exact previous .203 drape representation independently:
// one position/UV per submitted triangle corner, ordered terrain traversal.
function expandedLegacyDrape({bounds:[l,t,r,b],sources}){
 const p=[],uv=[],idx=[],v=new T.Vector3();
 for(const {a,ix,world} of sources){
  const pts=new Float64Array(a.count*3);for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(world);const k=i*3;pts[k]=v.x;pts[k+1]=v.y;pts[k+2]=v.z;}
  for(let i=0;i<(ix?.count??a.count);i+=3){
   const ii=[(ix?ix.getX(i):i)*3,(ix?ix.getX(i+1):i+1)*3,(ix?ix.getX(i+2):i+2)*3];
   if(Math.min(...ii.map(k=>pts[k]))>r||Math.max(...ii.map(k=>pts[k]))<l||Math.min(...ii.map(k=>pts[k+2]))>b||Math.max(...ii.map(k=>pts[k+2]))<t)continue;
   for(const k of ii){idx.push(p.length/3);p.push(pts[k],pts[k+1]+.008,pts[k+2]);uv.push((pts[k]-l)/(r-l),(pts[k+2]-t)/(b-t));}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeBoundingSphere();return g;
}
test('exact measured local and context shadow drape shares source vertices, preserves every native triangle and rendered pixel',async()=>{
 const software=true,quality='balanced',ground=await loadAstraGaleGround({software,quality,fetchImpl:fetchLocal,textureLoader}),deck=await loadAstraCarrierDeck({software,replacementShell:true,sections:['shell','control','garage','dock','Garage_Hatch','Hatch_3']});
 const W=504,H=346,cam=new T.PerspectiveCamera(62,W/H,.00005,18000),pilot=createAstraPilotVisual({_carrierView:{deck},software,camera:cam}),root=pilot.root,scene=pilot.space.scene;
 try{
  showPilotSections(pilot,true);installAstraLandingArt(root);
  const scenarios=[{offset:[0,0],lift:0,heading:0,pads:1},{offset:[48,-12],lift:19,heading:.6,pads:0},{offset:[250,0],lift:15,heading:-.3,pads:0}];
  const med=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)];
  let totalVertices=0,reusedVertices=0;
  for(const s of scenarios){
   const chapter={liftM:s.lift,offsetXZ:s.offset},origin=[ground.park.x+s.offset[0],ground.park.y+s.lift,ground.park.z+s.offset[1]];
   root.rotation.y=s.heading;root.updateMatrixWorld(true);assert(setAstraLandingArt(root,{progress:s.pads,contacts:ground.park.contacts}));
   const aim=(az,el)=>{frameGaleSafeOrbit({root,camera:cam,azimuth:az,elevation:el,quality,record:ground,chapter,frame:frameAstraExteriorCamera});cam.updateProjectionMatrix();cam.updateMatrixWorld(true);};
   aim(-Math.PI/2,.28);assert(frameAstraGaleGround(ground,{view:pilot.space,camera:cam,scale:.001,originM:origin,elapsedSeconds:180}));
   releaseAstraGaleVisualShadow(ground);assert(updateAstraGaleVisualShadow(ground,root,{originM:origin,scale:.001,sun:ground.presentation.clock.direction,day:ground.presentation.clock.day,dust:0,pads:s.pads,now:1000}));
   const sh=ground.visualShadow,mesh=sh.mesh,shared=mesh.geometry,legacy=expandedLegacyDrape(sh.drape);
   try{
    assert.equal(shared.index.count,legacy.index.count);const expanded=shared.toNonIndexed();
    try{assert.deepEqual(expanded.attributes.position.array,legacy.attributes.position.array);assert.deepEqual(expanded.attributes.uv.array,legacy.attributes.uv.array);}finally{expanded.dispose();}
    const oldN=legacy.attributes.position.count,newN=shared.attributes.position.count;assert(newN<oldN*.6);totalVertices+=oldN;reusedVertices+=oldN-newN;
    // Independent retained software raster buffers; same actual source scene
    // and measured mask, identical changing native camera in each A/B draw.
    const ra=new SoftwareRaster(),rb=new SoftwareRaster(),aTimes=[],bTimes=[];
    const render=(g,r)=>{mesh.geometry=g;scene.updateMatrixWorld(true);const bytes=new Uint8ClampedArray(W*H*4),start=performance.now();r.draw(scene,cam,{data:bytes,width:W,height:H},W,H);return {bytes,ms:performance.now()-start,depth:r.buffer.depth.slice(),receivers:r.buffer.receivers.slice()};};
    for(let i=0;i<10;i++){
     aim(-Math.PI/2+i*.32,.16+.055*(i%4));
     let a,b;if(i%2){b=render(shared,rb);a=render(legacy,ra);}else{a=render(legacy,ra);b=render(shared,rb);}
     assert.deepEqual(a.bytes,b.bytes);assert.deepEqual(a.depth,b.depth);assert.deepEqual(a.receivers,b.receivers);
     if(i>1){aTimes.push(a.ms);bTimes.push(b.ms);}
    }
    const bytes=g=>g.attributes.position.array.byteLength+g.attributes.uv.array.byteLength+g.index.array.byteLength;
    console.log({scenario:s.offset,triangles:legacy.index.count/3,oldN,newN,legacyBytes:bytes(legacy),sharedBytes:bytes(shared),oldMedianMs:med(aTimes),newMedianMs:med(bTimes)});
   }finally{mesh.geometry=shared;legacy.dispose();}
  }
  assert(reusedVertices/totalVertices>.55);
 }finally{releaseAstraPilotVisual(pilot);disposeAstraCarrierDeck(deck);releaseAstraGaleGround(ground);}
});
