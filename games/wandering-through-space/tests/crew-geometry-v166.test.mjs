import test from 'node:test';
import assert from 'node:assert/strict';
import {Raycaster,Vector3,Box3} from '../vendor/three/three.module.min.js';
import {loadAstraCarrierDeck} from '../src/astra-original-carrier-v116.mjs';
import {bindPassage} from '../src/bridge-passage-v166.mjs';
import {deckScene,clearDeck} from '../src/decks-art-v160.mjs';
import {cabins} from '../src/decks-state-v160.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';

test('native doorway opens into the passage; all 105 crew compartments and the new shaft pass sampled central-hull roof containment',async t=>{
 const deck=await loadAstraCarrierDeck({sections:['transit','shell'],software:true});deck.updateMatrixWorld(true);
 const ray=new Raycaster(new Vector3(3.2,1.61,0),new Vector3(0,0,-1)),transit=deck.getObjectByName('Astra transit');
 assert.ok(ray.intersectObject(transit,true)[0].distance<2);
 const previous=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>({fillText(){},fillRect(){}})})};
 try{
  const m=initializeAstraStart({...makeMission(),pendingAstraStart:true});Object.assign(m.carrierVisit,{x:3.2,z:0});
  const w={m,_carrierView:{deck},enterCrewDeck(){}};bindPassage(w);for(let i=0;i<100;i++)w.stepPassage(1/60);deck.updateMatrixWorld(true);
  assert.ok(ray.intersectObject(deck,true)[0].distance>3.5,'open doorway looks into the actual passage');
  ray.ray.origin.x=6;assert.ok(ray.intersectObject(transit,true)[0].distance<2,'adjacent original pressure wall remains');
  const top=new Raycaster(new Vector3(),new Vector3(0,-1,0)),shell=deck.getObjectByName('shell / hull');
  for(const [xs,zs,y] of [[[2.34,4.06],[-3.78,-.85],2.5],[[-1.5,4.06],[-3.78,-2.06],2.5],[[-3.7,-1.5],[-3.97,-1.87],14.55]])
   for(const x of xs)for(const z of zs){top.ray.origin.set(x,30,z);assert.ok(top.intersectObject(shell).some(h=>h.point.y>y),`roof above ${x},${y},${z}`);}
  // Actual rendered AABBs include wall/ceiling thickness and furniture.
  // Sample corners, edge midpoints and centre against the original central
  // hull roof only. Wings/retrofits cannot count as enclosure. This is a
  // sampled footprint/roof check, not a watertight solid-volume proof.
  const rooms=[['hall',0,0]];
  for(let i=0;i<4;i++){rooms.push(['corridor',i,0]);for(const c of cabins(i))rooms.push(['suite',i,c.room]);}
  let samples=0,minGap=Infinity;const combined=new Box3();
  for(const [area,index,room] of rooms){
   const scene=deckScene(area,index,room,true);
   try{
    scene.updateMatrixWorld(true);const box=new Box3().setFromObject(scene);combined.union(box);
    for(const x of [box.min.x,(box.min.x+box.max.x)/2,box.max.x])
     for(const z of [box.min.z,(box.min.z+box.max.z)/2,box.max.z]){
      top.ray.origin.set(x,30,z);
      const gaps=top.intersectObject(shell).filter(h=>h.point.y>box.max.y).map(h=>h.point.y-box.max.y);
      samples++;assert.ok(gaps.length,`${area} ${index}/${room}: central-hull roof above ${x},${box.max.y},${z}`);
      minGap=Math.min(minGap,...gaps);
     }
   }finally{clearDeck(scene);}
  }
  assert.equal(rooms.length,105);assert.equal(samples,945);assert.ok(minGap>0);
  t.diagnostic(`Sampled roof containment: ${rooms.length} compartments, ${samples} points; minimum ceiling clearance ${minGap.toFixed(5)} m; bounds ${JSON.stringify({min:combined.min.toArray(),max:combined.max.toArray()})}`);
 }finally{clearDeck(deck);if(previous)globalThis.document=previous;else delete globalThis.document;}
});
