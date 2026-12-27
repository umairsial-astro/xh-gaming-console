import test from 'node:test';
import assert from 'node:assert/strict';
import {deckMetric,portals,doorway,poseToShip,poseFromShip,liftLayout,createLiftState,advanceLift,liftHeight,validLiftState,canStep,recoverCrewPose,rememberCrewLocation,readCrewLocation,cabins} from '../src/decks-state-v160.mjs';
import {makeMission,saveSlot,loadSlot} from '../src/state-mars-v119.mjs';
import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
const fresh=()=>initializeAstraStart({...makeMission(),pendingAstraStart:true});
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
function connection(a,ad,b,bd){
 const p=doorway(ad,a),q=doorway(bd,b);for(const axis of ['x','y','z'])near(p[axis],q[axis]);
 near(p.halfWidth,q.halfWidth);near(p.normal[0],-q.normal[0]);near(p.normal[1],-q.normal[1]);
 for(const direction of [-1,1]){
  const world={x:p.x+p.normal[0]*direction*.03,y:p.y,z:p.z+p.normal[1]*direction*.03,yaw:1.37,pitch:-.31};
  const mapped=poseToShip(direction>0?b:a,poseFromShip(direction>0?b:a,world));
  for(const axis of ['x','y','z','yaw','pitch'])near(mapped[axis],world[axis]);
 }
}
test('all 100 suite doors and all five lift landings share exact planes, widths and headings',()=>{
 for(let i=0;i<4;i++)for(const c of cabins(i))connection(deckMetric('corridor',i),portals('corridor',i).find(d=>d.room===c.room),deckMetric('suite',i,c.room),portals('suite',i)[0]);
 for(let i=0;i<5;i++)for(const end of ['lower','upper']){
  const l=liftLayout(i),other=l.ends[end],state=createLiftState(end),kind=i===4?(end==='lower'?'bridge-lift':'bridge'):(end==='lower'?'hall':'lift');
  const p=portals(other.area,other.index).find(d=>d.kind===kind&&(end==='lower'||d.index===i));
  connection(deckMetric(other.area,other.index),p,deckMetric('lift',i,0,state),portals('lift',i).find(d=>d.end===end));
 }
 assert.equal(portals('hall').some(d=>d.kind==='garage'),false);
});
test('each moving cabin changes only elevation, with no endpoint or heading jump',()=>{
 for(let i=0;i<5;i++)for(const from of ['lower','upper']){
  const s=createLiftState(from),l=liftLayout(i),x=0,z=0,points=[];
  for(let step=0;step<3000&&s.phase!=='landed';step++){
   advanceLift(i,s,x,z,1/60);const p=poseToShip(deckMetric('lift',i,0,s),{x,z,yaw:.72,pitch:.19});points.push(p);
   near(p.x,l.x);near(p.z,l.z);near(p.yaw,.72);near(p.pitch,.19);
   if(points.length>1)assert.ok(Math.abs(p.y-points.at(-2).y)<.035);
  }
  assert.equal(s.phase,'landed');near(liftHeight(i,s),l[from==='upper'?'lower':'upper']);
 }
});
test('saved moving lifts restore progress and pose while older cabin coordinates stay in their compartment',()=>{
 const m=fresh(),data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 for(let index=0;index<5;index++){
  const lift=createLiftState('lower');while(lift.progress<.4)advanceLift(index,lift,0,0,1/60);
  const pose={area:'lift',index,room:0,x:0,z:0,yaw:.43,pitch:-.13,lift};rememberCrewLocation(m,pose);
  assert.ok(saveSlot(storage,1,m,{overwrite:true}).ok);assert.deepEqual(readCrewLocation(loadSlot(storage,1).mission),pose);
 }
 for(const pose of [{area:'corridor',index:2,room:0,x:1.9,z:0,yaw:1,pitch:.2},{area:'suite',index:3,room:100,x:-3,z:2,yaw:1,pitch:.2},{area:'hall',index:0,room:0,x:12.59,z:0,yaw:1,pitch:.2}]){
  const q=recoverCrewPose(pose);assert.ok(q);assert.equal(q.area,pose.area);assert.equal(q.room,pose.room);assert.equal(q.yaw,pose.yaw);assert.ok(canStep(q.area,q.x,q.z,q.index,q.room));
  const a=poseToShip(deckMetric(pose.area,pose.index,pose.room),pose),b=poseToShip(deckMetric(q.area,q.index,q.room),q);assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<=.951);
 }
});

test('unreachable sealed landed or boarding lift states cannot trap a saved passenger',()=>{
 for(const phase of ['boarding','landed'])assert.equal(validLiftState({version:1,from:'upper',phase,progress:phase==='landed'?1:0,door:0}),false);
});
