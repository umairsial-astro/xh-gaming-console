import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';
import {readFileSync} from 'node:fs';
import {loadUserAstronaut,poseUserAstronaut} from '../src/antropik-motion-v113.mjs';
import {makeMission} from '../src/state-mars-v119.mjs';import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';
import {stepCarrierVisit,canWalkCarrier,carrierFootY,carrierPosition,isCarrierVisit,carrierStairY,CARRIER_TRAVEL} from '../src/carrier-state-v124-dock.mjs';
import {enrichAstraMotionInput} from '../src/astra-motion-input-v113.mjs';
// Execute the exact active carrier world's actual stepSimulation method.
 // Unrelated rendering/asset classes are not imported by this native rig fixture.
const source=readFileSync(new URL('../src/surface-world-motion-carrier-mars-v125.mjs',import.meta.url),'utf8'),method=source.slice(source.indexOf(' stepSimulation(input,dt){'),source.indexOf(' activeScene(){'));assert(method.includes('stepCarrierVisit(this.m,input,dt)'));
const World=new Function('Base','isCarrierVisit','carrierPosition','stepCarrierVisit','notices','requestCarrierHovercar','return class extends Base{'+method+'}')(class{},isCarrierVisit,carrierPosition,stepCarrierVisit,{},()=>{throw Error('Not part of carrier walking fixture');});
const dt=1/60;
async function fixture({up=false,flat=false,stance='stand',start=null}={}){
 const m=makeMission();m.pendingAstraStart=true;initializeAstraStart(m);const s=m.carrierVisit;
 Object.assign(s,{mode:'carrier',x:flat?-12:CARRIER_TRAVEL.stairX,z:start??(flat?0:up?3.75:1.55),yaw:flat?-Math.PI/2:up?0:Math.PI,hatchTarget:!flat,hatch:flat?0:1,stairs:flat?0:1,seated:false});m.player.stance=stance;assert(canWalkCarrier(s,s.x,s.z));
 const root=await loadUserAstronaut({software:true}),rig=root.userData.userRig;assert(rig.astraMotion);assert.equal(rig.meta.jointNames.length,71);root.rotation.y=s.yaw+Math.PI;root.position.set(s.x,carrierFootY(s,s.x,s.z),s.z);
 const w={m,player:root,_carrierView:{},initCarrier(){},release(){},onNotice(){}},control=structuredClone(m);
 for(let i=0;i<(stance==='stand'?30:180);i++)poseUserAstronaut(root,enrichAstraMotionInput(w,{stance,dt,speed:0,strideDistance:0,grounded:true}));
 return {m,s,root,rig,w,control};
}
function frame(f,input,legacy=false,updateYaw=false){
 const {m,s,root,rig,w,control}=f,before=carrierPosition(s);World.prototype.stepSimulation.call(w,input,dt);stepCarrierVisit(control,input,dt);assert.deepEqual(m,control,'accepted gameplay, owner/anchor/state unchanged by visual instrumentation');
 const after=carrierPosition(s),d=Math.hypot(after[0]-before[0],after[2]-before[2]);assert(Math.abs(w._carrierStairDeltaZ-(after[2]-before[2]))<1e-10);
 if(updateYaw){const target=m.player.bodyYawRad+Math.PI,delta=((target-root.rotation.y+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;root.rotation.y+=delta*Math.min(1,dt*9);}
 root.position.set(...after);
 const g=enrichAstraMotionInput(w,{stance:m.player.stance,dt,speed:d/dt,strideDistance:d,grounded:true,climbing:root.position.y>.15});
 if(legacy)delete g.stairsDirection;
 poseUserAstronaut(root,g);
 return {g,D:rig.motionDiagnostics,d,after,ank:[8,13].map(j=>new T.Vector3().setFromMatrixPosition(rig.correction.clone().multiply(rig.global[j])).applyQuaternion(root.quaternion).add(root.position))};
}
function metrics(){return {clips:{},travel:0,errors:[],maxSlip:0,prev:null,maxLegError:0};}
function collect(f,x,m){const {D,g,d,ank}=x;const {root}=f;m.clips[D.clip]=(m.clips[D.clip]||0)+1;m.travel+=d;m.maxLegError=Math.max(m.maxLegError,D.legLengthErrorM);if(!D.clip.startsWith('stairs')){m.prev=null;return;}
 for(let j=0;j<2;j++)if(D.support[j]){const p=D.sole[j],q=new T.Vector3(p.x,0,p.z).applyQuaternion(root.quaternion).add(root.position);if(carrierStairY(q.x,q.z)===null)continue;const error=p.y-g.footGroundAt(p.x,p.z);m.errors.push(error);
 if(m.prev?.support[j])m.maxSlip=Math.max(m.maxSlip,Math.hypot(ank[j].x-m.prev.ank[j].x,ank[j].z-m.prev.ank[j].z));}
 m.prev={support:D.support.slice(),ank};
}
test('actual accepted stair descent selects down immediately, ascent unchanged and actual source contact continuity improves',async()=>{
 for(const up of [true,false]){
  const old=await fixture({up}),fixed=await fixture({up}),a=metrics(),b=metrics();
  for(let i=0;i<95;i++){const x=frame(old,{forward:1},true),y=frame(fixed,{forward:1});collect(old,x,a);collect(fixed,y,b);assert.deepEqual(x.after,y.after);assert.equal(x.d,y.d);}
  assert.equal(a.travel,b.travel);assert(b.errors.every(e=>e>-.03));assert(Math.max(...b.errors.map(Math.abs))<.06);assert(b.maxLegError<1e-7);
  if(up){assert.deepEqual(a.clips,b.clips);assert.equal(a.maxSlip,b.maxSlip);assert.deepEqual(a.errors,b.errors);}else{assert(a.clips.stairs_up>=1);assert.equal(b.clips.stairs_up,undefined);assert.equal(b.clips.stairs_down,93);assert(a.maxSlip>.1);assert(b.maxSlip<.013);}
  console.log(JSON.stringify({up,legacy:a.clips,fixed:b.clips,travel:b.travel,legacySlip:a.maxSlip,fixedSlip:b.maxSlip,legacyTreadMax:Math.max(...a.errors.map(Math.abs)),fixedTreadMax:Math.max(...b.errors.map(Math.abs))}));
 }
});
test('accepted mid-tread reversal immediate; stationary, turn/look and blocked attempts cannot force direction',async()=>{
 const f=await fixture({start:2.2}),first=frame(f,{forward:1},false,true);assert.equal(first.g.stairsDirection,-1);assert.equal(first.D.clip,'stairs_down');const y=first.after[1];
 const reverse=frame(f,{forward:-1},false,true);assert.equal(reverse.after[1],y,'same physical tread before height changes');assert.equal(reverse.g.stairsDirection,1);assert.equal(reverse.D.clip,'stairs_up');
 const stationary=frame(f,{},false,true);assert.equal(stationary.g.stairsDirection,undefined);assert.equal(stationary.d,0);assert.equal(f.w._carrierStairDeltaZ,0);assert(!stationary.D.clip.startsWith('stairs'));
 f.root.rotation.y+=.1;const turn=frame(f,{},false,false);assert.equal(turn.g.stairsDirection,undefined);assert.equal(turn.d,0);assert(!turn.D.clip.startsWith('stairs'));
 const blocked=await fixture({up:true,start:1.478});const b=frame(blocked,{forward:1});assert.equal(b.d,0);assert.equal(b.g.stairsDirection,undefined);assert(!b.D.clip.startsWith('stairs'));
});
test('actual flat carrier stand/crouch gait remains exact and direction cannot leak outside stairs',async()=>{
 for(const stance of ['stand','crouch']){
  const a=await fixture({flat:true,stance}),b=await fixture({flat:true,stance});
  for(let i=0;i<90;i++){const x=frame(a,{forward:1},true),y=frame(b,{forward:1});assert.equal(y.g.stairsDirection,undefined);assert.deepEqual(x.after,y.after);assert.deepEqual(x.D,y.D);assert.equal(x.D.clip,stance==='stand'?'walk':'crouch_idle');}
 }
});
