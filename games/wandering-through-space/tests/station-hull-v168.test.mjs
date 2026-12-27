import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {Raycaster,Vector3,Box3} from '../vendor/three/three.module.min.js';
import {loadAstraCarrierDeck,canWalkAstra,setAstraDoor} from '../src/astra-original-carrier-v116.mjs';
import {installStationDesign} from '../src/station-design-v168.mjs';
import {deckScene,clearDeck} from '../src/decks-art-v160.mjs';
import {cabins} from '../src/decks-state-v160.mjs';
test('new Blender station encloses all crew compartments and retains reachable native garage doorway',async t=>{
 const originalFetch=globalThis.fetch;globalThis.fetch=async(url,...rest)=>String(url).startsWith('file:')?new Response(await fs.readFile(new URL(url))):originalFetch(url,...rest);globalThis.ProgressEvent??=class{constructor(type,props){Object.assign(this,{type},props)}};
 const oldDocument=globalThis.document;let deck;
 try{delete globalThis.document;deck=await loadAstraCarrierDeck({software:true});await installStationDesign(deck);deck.updateMatrixWorld(true);assert.equal(deck.userData.stationV168.palette,'white / silver / charcoal / white lights');
  const hull=deck.userData.stationV168.hull,top=new Raycaster(new Vector3(),new Vector3(0,-1,0));globalThis.document={createElement:()=>({getContext:()=>({fillText(){},fillRect(){}})})};
  const rooms=[['hall',0,0]];for(let i=0;i<4;i++){rooms.push(['corridor',i,0]);for(const c of cabins(i))rooms.push(['suite',i,c.room]);}
  let samples=0,minGap=Infinity;for(const [area,index,room]of rooms){const scene=deckScene(area,index,room,true);scene.updateMatrixWorld(true);const box=new Box3().setFromObject(scene);for(const x of [box.min.x,(box.min.x+box.max.x)/2,box.max.x])for(const z of [box.min.z,(box.min.z+box.max.z)/2,box.max.z]){top.ray.origin.set(x,50,z);const roof=top.intersectObject(hull,true).filter(h=>h.point.y>box.max.y);assert.ok(roof.length,`${area} ${index}/${room} exposed at ${x}, ${z}`);minGap=Math.min(minGap,...roof.map(h=>h.point.y-box.max.y));samples++;}clearDeck(scene);}
  for(const x of [-3.7,-2.6,-1.5])for(const z of [-3.97,-2.92,-1.87]){top.ray.origin.set(x,50,z);assert.ok(top.intersectObject(hull,true).some(h=>h.point.y>14.55),'bridge lift roof');}
  setAstraDoor(deck,'Garage_Hatch',1);for(const z of [5.5,5.8,6,6.2,6.5])assert.ok(canWalkAstra(deck,-29.3,z,{dockedCraft:null}),`garage passage ${z}`);
  t.diagnostic(`${rooms.length} compartments, ${samples} roof samples; minimum gap ${minGap.toFixed(3)} m`);
 }finally{globalThis.fetch=originalFetch;if(oldDocument)globalThis.document=oldDocument;else delete globalThis.document;if(deck)clearDeck(deck);}
});
