import '../qa/node-gltf-shim.mjs';import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import * as T from '../vendor/three/three.module.min.js';import {loadAstraOriginalCarrier,disposeAstraCarrierDeck,astraCollisionBoxes} from '../src/astra-original-carrier-v116.mjs';import {NOSE_ART,RETAINED_BOW} from '../src/station-compact-body-v222.mjs';import {WING_ART} from '../src/station-wing-art-v218.mjs';globalThis.fetch=async url=>new Response(await readFile(new URL(url)));
for(const software of [true,false])test((software?'low':'high')+' symmetric forward silhouette, horizontal wing sweep and native pilot window rays',async()=>{
 const opts={software,sections:['shell','control','garage','dock'],replacementShell:true,deferCrewRooms:true},d=await loadAstraOriginalCarrier(opts),old=await loadAstraOriginalCarrier({...opts,replacementShell:false});try{d.updateMatrixWorld(true);
 const nose=d.getObjectByName(NOSE_ART),wing=d.getObjectByName(WING_ART),bow=d.getObjectByName(RETAINED_BOW),box=new T.Box3().setFromObject(nose),bb=new T.Box3().setFromObject(bow);
 assert(box.max.x>bb.max.x+9&&Math.abs(box.min.z+box.max.z)<1e-5);assert.deepEqual(astraCollisionBoxes(d),astraCollisionBoxes(old));
 const pair=wing.children;for(let n=0;n<pair[0].children.length;n++){const a=pair[0].children[n],b=pair[1].children[n];const ba=new T.Box3().setFromObject(a),bc=new T.Box3().setFromObject(b);assert(Math.abs(ba.min.y-bc.min.y)<1e-5&&Math.abs(ba.max.y-bc.max.y)<1e-5);assert(Math.abs(ba.min.z+bc.max.z)<1e-4);}
 const shell=pair[1].children.find(o=>o.name.startsWith('Swept metallic panel shell')),p=shell.geometry.attributes.position,sections=[];for(let i=0;i<p.count;i+=8){const v=new T.Vector3().fromBufferAttribute(p,i+0);sections.push([v.z,v.x,v.y]);}assert(sections[2][1]>sections[0][1]&&sections.at(-1)[1]<sections[2][1]-7);assert(Math.max(...sections.map(v=>v[2]))-Math.min(...sections.map(v=>v[2]))<.8,'no vertical curve');
 // Native physical facing direction is +Z; verify the new nose does not
 // intercept the seated forward window ray or a practical direct look cone.
 const ray=new T.Raycaster(),eye=new T.Vector3(12.779660529,1.459897807,-1.72999887);let tested=0;
 const shellRoot=d.userData.stationV168.hull;
 for(let yaw=-.20;yaw<=.201;yaw+=.025)for(let pitch=-.025;pitch<=.201;pitch+=.025){
  ray.set(eye,new T.Vector3(Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch),Math.sin(yaw)*Math.cos(pitch)));
  const native=d.userData.astra.loaded.get('control'),glass=ray.intersectObject(native,true).find(q=>q.object.name.includes('Viewport')&&q.point.x>15.8&&q.point.x<16.2);assert(glass,'actual native front glass absent');
  const h=ray.intersectObjects([nose,bow,shellRoot.getObjectByName('Astra compact central lower visual enclosure'),shellRoot.getObjectByName('Astra continuous crew enclosure visual')],true).find(q=>q.distance>.01);assert(!h,'opaque/new art intersects actual front sightline '+[yaw,pitch,h?.point.toArray(),h?.object.name]);tested++;
 }
 // Looking down is allowed to reveal the actual low prow, not an artificial
 // transparent shell. Native default/comparable down pitch should pass glass.
 ray.set(eye,new T.Vector3(Math.cos(-.1),Math.sin(-.1),0));const hit=ray.intersectObject(nose,true)[0];assert(hit&&hit.point.x>16);

 console.log(software?'low':'high','nose',box.min.toArray(),box.max.toArray(),'actual source +X seat gaze',tested);
 }finally{disposeAstraCarrierDeck(d);disposeAstraCarrierDeck(old);}
});
