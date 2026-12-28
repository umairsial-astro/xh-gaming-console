import '../qa/node-gltf-shim.mjs';import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import * as T from '../vendor/three/three.module.min.js';import {loadAstraOriginalCarrier,disposeAstraCarrierDeck,astraCollisionBoxes} from '../src/astra-original-carrier-v116.mjs';import {decodeMarsTile} from '../src/mars-source-terrain-v119.mjs';import {createGaleSurvey} from '../src/mars-gale-survey-v175.mjs';import {COMPACT_BODY} from '../src/station-compact-body-v222.mjs';import {ASTRA_LANDING_ART,ASTRA_LANDING_CONTACTS,ASTRA_LANDING_PAD_RADIUS,installAstraLandingArt,setAstraLandingArt,releaseAstraLandingArt} from '../src/astra-landing-art-v226.mjs';
globalThis.fetch=async u=>new Response(await readFile(new URL(u)));
const tileDir=new URL('../assets/mars-gale-local/',import.meta.url),meta=JSON.parse(await readFile(new URL('manifest.json',tileDir))),tile=decodeMarsTile(meta,await readFile(new URL('height.bin',tileDir)));tile.texture=new T.Texture();
function fit(field,{x,z},rootY){const f=field.heightAt,y=f(x,z),n=new T.Vector3(-(f(x+.4,z)-f(x-.4,z))/.8,1,-(f(x,z+.4)-f(x,z-.4))/.8).normalize();let max=0;for(let j=0;j<=4;j++)for(let i=0;i<64;i++){const r=ASTRA_LANDING_PAD_RADIUS*j/4,a=i*Math.PI/32,dx=r*Math.cos(a),dz=r*Math.sin(a);max=Math.max(max,f(x+dx,z+dz)-y+(n.x*dx+n.z*dz)/n.y);}return {y:y-rootY+max,normal:n.toArray(),residual:max};}
for(const software of [true,false])test((software?'low':'high')+' source-fit four supports touch actual Gale terrain and retract; unchanged room/door collision and source ownership',async()=>{
 const d=await loadAstraOriginalCarrier({software,sections:['shell','dock','garage'],replacementShell:true,deferCrewRooms:true}),original=astraCollisionBoxes(d),{root,field}=createGaleSurvey(tile,{software});try{
  d.updateMatrixWorld(true);let art=d.getObjectByName(COMPACT_BODY);const ray=new T.Raycaster(),contact=ASTRA_LANDING_CONTACTS.map(q=>fit(field,q,9.25));
  for(const spec of ASTRA_LANDING_CONTACTS){ray.set(new T.Vector3(spec.x,-20,spec.mountZ),new T.Vector3(0,1,0));const hit=ray.intersectObject(art,true)[0];assert(hit&&Math.abs(hit.point.y-spec.mountY)<1e-5);}
  const installed=installAstraLandingArt(d);assert(installed&&!installed.visible);assert.equal(installAstraLandingArt(d),installed);
  const before=d.getObjectByName(COMPACT_BODY).children[0].material;let geomCount=0,triangles=0,disposeCount=0,sourceDispose=0;before.addEventListener('dispose',()=>sourceDispose++);
  installed.traverse(m=>{if(m.isMesh){geomCount++;triangles+=(m.geometry.index?.count||m.geometry.attributes.position.count)/3;m.geometry.addEventListener('dispose',()=>disposeCount++);}});assert(triangles<6500);
  // Mount path/source collision unchanged even as decorative art animates.
  d.position.y=9.25;let min=Infinity,max=-Infinity,groundContacts=0;
  for(const progress of [0,.1,.25,.5,.75,1]){d.position.y=9.25+Math.max(0,1-progress)*8;
   assert(setAstraLandingArt(d,{progress,contacts:contact}));assert.equal(installed.visible,progress>0);if(progress===0)continue;d.updateMatrixWorld(true);assert.deepEqual(astraCollisionBoxes(d),original);
   for(const spec of ASTRA_LANDING_CONTACTS){const group=installed.getObjectByName('Astra landing '+spec.id+' / assembly'),foot=group.getObjectByName('Astra landing '+spec.id+' / foot'),tread=foot.getObjectByName('Astra landing '+spec.id+' / ground contact tread');assert(foot&&tread);
    if(progress===1){assert(Math.abs(foot.position.x-spec.x)<1e-8&&Math.abs(foot.position.z-spec.z)<1e-8);}
    const a=tread.geometry.attributes.position,v=new T.Vector3();for(let k=0;k<a.count;k++){v.fromBufferAttribute(a,k).applyMatrix4(tread.matrixWorld);const floor=field.heightAt(v.x,v.z);assert(Number.isFinite(floor));assert(v.y-floor>=-.035,'contact foot penetrates actual measured triangles');if(progress===1&&a.getY(k)<-.06){const residual=v.y-floor;min=Math.min(min,residual);max=Math.max(max,residual);if(residual<.06)groundContacts++;}}
   }
  }
  assert(groundContacts&&min>=-.035&&max<.10);
  // Rear source aperture rays aren't obstructed by deployed gear at any
  // pose. Mounts are aft of garage and dock travel along local X.
  d.position.set(0,0,0);d.updateMatrixWorld(true);let access=0;for(let y=.15;y<6.9;y+=.31)for(let z=-5.7;z<5.8;z+=.47){ray.set(new T.Vector3(-60,y,z),new T.Vector3(1,0,0));assert(!ray.intersectObject(installed,true).length);access++;}
  assert(!setAstraLandingArt(d,{progress:1,contacts:[NaN,0,0,0]}));assert(!installed.visible);assert(setAstraLandingArt(d,{progress:0,contacts:[]}));assert(!installed.visible);
  assert(releaseAstraLandingArt(d));assert(!d.getObjectByName(ASTRA_LANDING_ART));assert.equal(disposeCount,geomCount);assert.equal(sourceDispose,0);
  console.log(software?'low':'high','native mount rays',4,'source measured foot residual range',min,max,'contact vertex samples',groundContacts,'aperture rays',access,'new art triangles',triangles);
 }finally{disposeAstraCarrierDeck(d);root.traverse(o=>o.geometry?.dispose());}
});
