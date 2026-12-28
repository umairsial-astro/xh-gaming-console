import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {fetchLocal} from './node-gltf-shim.mjs';
import {loadAstraGaleGround,frameAstraGaleGround,releaseAstraGaleGround} from '../src/astra-gale-ground-v226.mjs';
import {makeStationOrbitScene} from '../src/station-orbit-scene-v191.mjs';
import {updateCatalogueSky,releaseCatalogueSky,catalogueOrientation,SKY_CATALOGUE} from '../src/catalogue-night-sky-v148.mjs';
import {SOLAR_DAY_SECONDS} from '../src/planet-solar-time-v147.mjs';
import {SoftwareRaster} from '../src/software-raster-source-occlusion-v149.mjs';
import {renderMarsSkyPixels} from '../src/mars-sky-raster-v135.mjs';
const DAY=SOLAR_DAY_SECONDS.mars,NIGHT=(22-10.5)*DAY/24,STORM=NIGHT+5*DAY,textureLoader=async url=>{const r=await fetchLocal(url);assert(r.ok);const t=new T.Texture(await createImageBitmap(await r.blob()));t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;};
const W=600,H=400,visiblePixels=(a,b)=>{let n=0;for(let i=0;i<W*H;i++){const k=i*4;if(a[k]!==b[k]||a[k+1]!==b[k+1]||a[k+2]!==b[k+2])n++;}return n;};
const setupView=(scale=1)=>{const view=makeStationOrbitScene(),camera=new T.PerspectiveCamera(65,W/H,.045*scale,700*scale);view.scene.add(camera);camera.position.set(0,3*scale,0);camera.lookAt(0,100*scale,-30*scale);camera.updateMatrixWorld(true);return {view,camera,scale};};
test('actual registered Gale night uses the authenticated upper-sky HYG layer only after dark, same fictional clock and exact scene ownership',async()=>{
 const requests=[];let entered,unblock;const gate=new Promise(r=>unblock=r),started=new Promise(r=>entered=r);let hold=true;
 const fetchImpl=async url=>{const u=String(url);if(u.includes('/sky-catalog/hyg-v41-bright-5p5.json')){requests.push(u);if(hold){entered();await gate;}}return fetchLocal(url);};
 const first=await loadAstraGaleGround({software:true,quality:'low',fetchImpl,textureLoader}),a=setupView();
 // Default existing source daylight must not allocate or request any star.
 assert(frameAstraGaleGround(first,{...a,elapsedSeconds:0}));assert.equal(first.presentation.clock.day,1);assert.equal(first.presentation.starVisibility,0);assert.equal(requests.length,0);assert(!a.view.scene.userData.catalogueSky);
 // Actual cold source request only when local darkness permits stars. Release
 // while fetching real catalogue: old scene must not receive late geometry.
 assert(frameAstraGaleGround(first,{...a,elapsedSeconds:NIGHT}));assert(first.presentation.starVisibility>.5);await started;assert.equal(requests.length,1);const pending=a.view.scene.userData.catalogueSky.pending;releaseAstraGaleGround(first);hold=false;unblock();await pending;assert(!a.view.scene.userData.catalogueSky);assert(!a.view.scene.children.some(o=>o.name.includes('HYG')));
 // Actual verified source data is now cached by existing loader; the new
 // local scene still creates no daytime mesh, and builds only at dark.
 const rec=await loadAstraGaleGround({software:true,quality:'low',fetchImpl,textureLoader}),b=setupView(),oldSky=b.view.scene.userData.sky;
 try{
  assert(frameAstraGaleGround(rec,{...b,elapsedSeconds:0}));assert(!b.view.scene.userData.catalogueSky);assert.equal(requests.length,1);
  const baseDay=b.view.scene.userData.sky;assert(baseDay.day>.99);assert(b.view.sun.intensity>0);
  assert(frameAstraGaleGround(rec,{...b,elapsedSeconds:NIGHT}));let catalog=b.view.scene.userData.catalogueSky;assert(catalog);await catalog.pending;assert(catalog.asset?.mesh.visible);const mesh=catalog.asset.mesh;assert.equal(mesh.userData.catalogue.credit,SKY_CATALOGUE.credit);assert.match(mesh.userData.catalogue.credit,/J2000.*fictional orientation/);assert.equal(catalog.asset.directions.length,SKY_CATALOGUE.mobileCount);
  assert.equal(rec.presentation.clock.day,0);assert.equal(b.view.sun.intensity,0);assert(rec.presentation.weather.dust<.55);assert.equal(rec.presentation.live,false);assert(Math.abs(mesh.material.opacity-rec.presentation.starVisibility)<1e-9);
  const expected=catalogueOrientation('mars',NIGHT,rec.presentation.geo);assert(1-Math.abs(mesh.quaternion.dot(expected))<1e-12);assert(mesh.position.equals(b.camera.getWorldPosition(new T.Vector3())));
  const pos=catalog.asset.directions,index=mesh.geometry.index;assert(index.count>0&&index.count<pos.length*3);for(let i=0;i<index.count;i+=3){assert(pos[index.array[i]/3].clone().applyQuaternion(mesh.quaternion).y>=.002-1e-8);}
  const raster=new SoftwareRaster();function render(){b.view.scene.updateMatrixWorld(true);const data=renderMarsSkyPixels(b.camera,b.view.scene.userData.sky,W,H);raster.draw(b.view.scene,b.camera,{data,width:W,height:H},W,H);return {data,depth:raster.buffer.depth.slice()};}
  const active=render();mesh.visible=false;const without=render();mesh.visible=true;const changed=visiblePixels(active.data,without.data);assert(changed>0&&changed<1000,'actual selected catalogue stars, not decorative screen fill');assert.deepEqual(active.depth,without.depth);console.log('actual native dark catalogue pixels',changed,'upper source stars',index.count/3,'visibility',mesh.material.opacity);
  // Same elapsed time yields same exact source orientation/conditions after
  // a no-RAF wall wait. No live weather or actual current UTC claim.
  const clock0=rec.presentation.clock.hour,wx0=JSON.stringify(rec.presentation.weather),rot=mesh.quaternion.clone();await new Promise(r=>setTimeout(r,10));frameAstraGaleGround(rec,{...b,elapsedSeconds:NIGHT});assert.equal(rec.presentation.clock.hour,clock0);assert.equal(JSON.stringify(rec.presentation.weather),wx0);assert(mesh.quaternion.equals(rot));
  frameAstraGaleGround(rec,{...b,elapsedSeconds:0});assert(!mesh.visible);assert.equal(rec.presentation.starVisibility,0);assert.equal(requests.length,1);frameAstraGaleGround(rec,{...b,elapsedSeconds:STORM});assert.equal(rec.presentation.clock.day,0);assert(rec.presentation.weather.dust>.55);assert.equal(rec.presentation.starVisibility,0);assert(!mesh.visible);console.log('representative dark dust storm source hidden',rec.presentation.weather.dust);
  frameAstraGaleGround(rec,{...b,elapsedSeconds:NIGHT});assert(mesh.visible);
  // Ground scene transfer from metres to pilot km: release our original
  // local source record, preserve an existing independent orbital record.
  let oldOwned=0;mesh.geometry.addEventListener('dispose',()=>oldOwned++);
  const c=setupView(.001),prior=updateCatalogueSky(c.view.scene,c.camera,{visibility:1,upperOnly:false,mobile:true,fetchImpl});await prior.pending;const priorMesh=prior.asset.mesh,priorLabel=c.view.scene.userData.nightSkySource;let priorDisposals=0;priorMesh.geometry.addEventListener('dispose',()=>priorDisposals++);
  assert(frameAstraGaleGround(rec,{...c,elapsedSeconds:NIGHT}));assert.equal(oldOwned,1);assert.equal(b.view.scene.userData.sky,oldSky);assert(!b.view.scene.userData.catalogueSky);assert(!priorMesh.visible);const current=c.view.scene.userData.catalogueSky;assert.notEqual(current,prior);await current.pending;assert(current.asset.mesh.visible);assert.equal(current.asset.mesh.scale.x,c.camera.far*.96);assert(1-Math.abs(current.asset.mesh.quaternion.dot(expected))<1e-12);assert.equal(requests.length,1);
  let currentDisposals=0;current.asset.mesh.geometry.addEventListener('dispose',()=>currentDisposals++);releaseAstraGaleGround(rec);assert.equal(currentDisposals,1);assert.equal(priorDisposals,0);assert.equal(c.view.scene.userData.catalogueSky,prior);assert.equal(c.view.scene.userData.nightSkySource,priorLabel);assert(priorMesh.visible);releaseCatalogueSky(c.view.scene);assert.equal(priorDisposals,1);
 }finally{releaseAstraGaleGround(rec);}
});
