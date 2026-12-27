import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {deckMetric,cabins,portals,lifts,approach} from '../src/decks-state-v160.mjs';
import {deckScene,clearDeck,liftCabin} from '../src/decks-art-v160.mjs';

test('100 individual crew cabins fit two pressure levels, preserve the lift wells and meet their own doorways',()=>{
 const occupied=[];
 for(const [i,l] of lifts.entries()){
  const gallery=deckMetric('corridor',i);
  assert.equal(cabins(i).length,25);
  assert.equal(portals('corridor',i).filter(p=>p.kind==='hall').length,1);
  for(const c of cabins(i)){
   const q=deckMetric('suite',i,c.room);
   const hx=4*q.sx,hz=4*q.sz;
   assert.ok(q.x-hx>-30&&q.x+hx<10&&Math.abs(q.z)+hz<7.4);
   assert.ok(q.y>7.3&&q.y+3.4*q.sy<=12.15);
   assert.ok(Math.abs(gallery.x+c.z*gallery.sz-q.x)<1e-6);
   assert.ok(Math.abs(gallery.z-c.x*gallery.sx-(q.z-Math.sin(q.turn)*hz))<.02);
   for(const b of occupied)if(b.y===q.y)
    assert.ok(Math.abs(b.x-q.x)>hx*2||Math.abs(b.z-q.z)>hz*2);
   for(const shaft of lifts){
    assert.ok(Math.abs(q.x-(-10+shaft.station*.5))>hx+1.1||Math.abs(q.z+shaft.side*5.84)>hz+1.1);
   }
   occupied.push(q);
  }
  const d=portals('corridor',i).find(p=>p.kind==='hall');
  assert.deepEqual(approach(d,l.side*2,l.station),{gap:.5,cross:0});
 }
 assert.equal(occupied.length,100);
});
test('sliding leaves must finish opening, reverse smoothly, and release their geometry only once',()=>{
 const prev=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>({fillText(){},fillRect(){}})})};
 try{
  for(const area of ['hall','corridor','suite']){
   const s=deckScene(area,0,1,false),{doors,slide}=s.userData;
   assert.equal(doors.length,{hall:5,corridor:26,suite:1}[area]);
   const door=doors[0],leaf=s.getObjectByName(door.label+' / 1');
   const pos=leaf.position.clone();
   assert.equal(slide(door,.24),false);
   assert.ok(leaf.position.distanceTo(pos)>.5);
   assert.equal(slide(door,.25),true);
   assert.ok(leaf.position.distanceTo(pos)>1);
   slide(null,.5);
   assert.ok(leaf.position.distanceTo(pos)<1e-6);
   let disposed=0;
   leaf.geometry.addEventListener('dispose',()=>disposed++);
   clearDeck(s);assert.equal(disposed,1);
  }
 }finally{if(prev)globalThis.document=prev;else delete globalThis.document;}
});
test('the lift cabin and rider travel together, with stationary endpoints',()=>{
 const camera=new T.PerspectiveCamera();
 for(const l of lifts){
  const y=deckMetric('corridor',lifts.indexOf(l)).y;
  const s=liftCabin(l,12.15,y);
  let previous=14;
  for(let i=0;i<=20;i++){
   s.userData.move(camera,i/20);
   assert.ok(camera.position.y<=previous);
   previous=camera.position.y;
   assert.ok(Math.abs(camera.position.y-s.children[0].position.y-1.62)<1e-6);
  }
  assert.ok(Math.abs(previous-y-1.62)<1e-6);
  clearDeck(s);
 }
});
