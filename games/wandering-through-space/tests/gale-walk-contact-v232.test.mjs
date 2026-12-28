import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';import {fetchLocal} from './node-gltf-shim.mjs';import {makeMission,DEFAULT_SETTINGS} from '../src/state-mars-v119.mjs';import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';import {loadAstraGaleGround,frameAstraGaleGround,releaseAstraGaleGround} from '../src/astra-gale-ground-v226.mjs';import {makeAstraLandingRampSpec,installAstraLandingRamp,setAstraLandingRamp} from '../src/astra-landing-ramp-v226.mjs';import {installAstraLandingArt,setAstraLandingArt} from '../src/astra-landing-art-v226.mjs';import {loadJazooneShip} from '../src/jazoone-surveyor-v124.mjs';import {makeCarrierView,frameCarrierView,releaseCarrierView} from '../src/carrier-art-dock-clearance-v141.mjs';import {loadUserAstronaut,poseUserAstronaut} from '../src/antropik-motion-v113.mjs';import {enrichAstraMotionInput} from '../src/astra-motion-input-v113.mjs';import {groundCrewPose,groundCrewFloor,groundCrewSurface,groundCrewMotion} from '../src/astra-ground-crew-v226.mjs';import {stepCarrierVisit,carrierFootY} from '../src/carrier-state-v124-dock.mjs';
const previous=process.env.WTS_PREVIOUS?new URL(process.env.WTS_PREVIOUS,import.meta.url):null;
const oldFrame=previous?(await import(new URL('src/carrier-art-dock-clearance-v141.mjs',previous))).frameCarrierView:frameCarrierView,oldEnrich=previous?(await import(new URL('src/astra-motion-input-v113.mjs',previous))).enrichAstraMotionInput:enrichAstraMotionInput,oldPose=previous?(await import(new URL('src/astra-ground-crew-v226.mjs',previous))).groundCrewPose:groundCrewPose;
globalThis.fetch=fetchLocal;const textureLoader=async url=>{const r=await fetchLocal(url);assert(r.ok);const t=new T.Texture(await createImageBitmap(await r.blob()));t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;};
const ground=await loadAstraGaleGround({software:true,quality:'low',fetchImpl:fetchLocal,textureLoader}),spec=makeAstraLandingRampSpec(ground.field,ground.park),source=await loadJazooneShip(true),view=await makeCarrierView({source,software:true,quality:'low',deferHovercar:true});assert(spec);assert(source.userData.sourceTriangles>0);installAstraLandingArt(view.deck);setAstraLandingArt(view.deck,{progress:1,contacts:ground.park.contacts});installAstraLandingRamp(view.deck,spec);setAstraLandingRamp(view.deck,1);
const m=makeMission();m.pendingAstraStart=m.pendingAstraGroundStart=true;initializeAstraStart(m);const s=m.carrierVisit,q=m.astraGroundChapter;s.x=-34.7;s.z=-4.5;s.yaw=Math.PI/2;s.pitch=0;s.groundAftOpen=true;s.outerDoorProgress.dock=1;q.hatchOpen=true;q.ramp=1;
const dt=1/60;
const f=async old=>{const player=await loadUserAstronaut({software:true});assert.equal(player.userData.userRig.meta.jointNames.length,71);assert(player.userData.userRig.astraMotion);const camera=new T.PerspectiveCamera(69,1.455,.045,700),w={m,player,camera,settings:{...DEFAULT_SETTINGS,quality:'low',camera:'third-person'},software:true,stage:{host:{dataset:{}},lastDrawAt:0},hand:new T.Group(),dash:new T.Group(),flightDash:new T.Group(),frameDt:dt,_carrierSpeed:0,_carrierDistance:0,poseBodyYaw(y){player.rotation.y=y+Math.PI;},poseView(){},groundCrewPose(){return (old?oldPose:groundCrewPose)(m,ground,spec);},groundCrewFloor(x,z){return groundCrewFloor(m,ground,spec,x,z);},gaitInput(){return {dt,stance:m.player.stance,speed:this._carrierSpeed,strideDistance:this._carrierDistance,grounded:true};},poseCarrierCrew(g){this.g=(old?oldEnrich:enrichAstraMotionInput)(this,g);poseUserAstronaut(player,this.g);this.diag=player.userData.userRig.motionDiagnostics;}};return w;};
const a=await f(true),b=await f(false);
function frame(w,old){return (old?oldFrame:frameCarrierView)(view,w,0,{});}
function sample(x,z,speed,expected,kind){
 q.crewXZ=[x,z];q.outside=true;s.yaw=Math.PI/2;
 const pose=groundCrewPose(m,ground,spec);assert.equal(pose.kind,kind);const before=JSON.stringify(m);
 for(const w of [a,b]){w._carrierSpeed=speed;w._carrierDistance=speed*dt;w._groundCrewDeltaX=kind==='ramp'?speed*dt:0;w.settings.camera='third-person';}
 frame(a,true);frame(b,false);assert.equal(JSON.stringify(m),before);assert.equal(b.g.climbing,kind==='ramp');assert.equal(b.diag.clip,expected);assert(Math.abs(b.g.footGroundAt(0,0))<1e-8);if(previous)assert(Math.abs(a.g.footGroundAt(0,0))>1);else assert(Math.abs(a.g.footGroundAt(0,0))<1e-8);return {old:a.diag.clip,new:b.diag.clip,baselineFoot:a.g.footGroundAt(0,0),fixedFoot:b.g.footGroundAt(0,0),kind,pose};
}
const result=[];for(let i=0;i<12;i++)result.push(sample(-56-i*.02,-4.5,1.45,'walk','terrain'));assert(result.every(x=>previous?/^stairs/.test(x.old):x.old==='walk'));const stop=sample(-56,-4.5,0,'idle','terrain');assert.equal(stop.old,'idle');
const ramp=sample(-44,-4.5,1.45,'stairs_up','ramp');assert(/^stairs/.test(ramp.old));
// Actual accepted input (no position mutation after portal start) follows
// the same source-fit ramp out to measured terrain, then returns to dock.
q.crewXZ=null;q.outside=false;s.x=-34.7;s.z=-4.5;s.yaw=Math.PI/2;
let nextGround=0,rampFrames=0,returnRampFrames=0,terrainFrames=0,walkDistance=0,minimumTerrainCamera=Infinity,maxFootTargetError=0;const counts={};let lastKind;
const runStep=(forward)=>{
 const before=JSON.stringify(m);const motion=groundCrewMotion(m,{forward,right:0},dt,ground,spec);assert(motion.distance>0&&motion.distance<=.02500001);
 const pose=groundCrewPose(m,ground,spec);if(!pose)return false;
 b._carrierSpeed=motion.distance/dt;b._carrierDistance=motion.distance;b._groundCrewDeltaX=motion.rampDeltaX;b.settings.camera='third-person';
 frame(b,false);walkDistance+=motion.distance;const k=pose.kind;lastKind=k;if(!b.player.visible){b.g=enrichAstraMotionInput(b,{...b.gaitInput(),climbing:k==='ramp'});poseUserAstronaut(b.player,b.g);b.diag=b.player.userData.userRig.motionDiagnostics;}
 if(k==='ramp'){if(forward>0)rampFrames++;else returnRampFrames++;assert(b.g.climbing);assert.equal(b.diag.clip,forward>0?'stairs_down':'stairs_up');}
 else{terrainFrames++;assert(!b.g.climbing);assert.equal(b.diag.clip,'walk');}
 counts[b.diag.clip]=(counts[b.diag.clip]||0)+1;
 assert(Number.isFinite(b.g.footGroundAt(0,0)));assert(Math.abs(b.g.footGroundAt(0,0))<1e-8);
 for(const [lx,lz] of [[.1,.1],[-.1,.1],[.1,-.1],[-.1,-.1]]){const v=new T.Vector3(lx,0,lz).applyQuaternion(b.player.quaternion).add(b.player.position),expected=groundCrewFloor(m,ground,spec,v.x,v.z)-b.player.position.y,actual=b.g.footGroundAt(lx,lz);if(Number.isFinite(expected)){assert(Number.isFinite(actual));maxFootTargetError=Math.max(maxFootTargetError,Math.abs(expected-actual));}else assert(Number.isNaN(actual));}
 const cp=b.camera.position,y=ground.field.heightAt(cp.x,cp.z)-ground.park.y;assert(Number.isFinite(y));minimumTerrainCamera=Math.min(minimumTerrainCamera,cp.y-y);assert(cp.y-y>.04);
 return true;
};
for(let n=0;n<1200&&((q.crewXZ||[s.x])[0]>-57);n++)assert(runStep(1));assert(q.outside&&q.crewXZ[0]<=-57);for(let n=0;n<1200&&q.outside;n++)runStep(-1);assert(!q.outside&&q.crewXZ===null);
assert(rampFrames>500&&terrainFrames>100&&returnRampFrames>500);assert(maxFootTargetError<1e-8);
console.log('accepted native route',{counts,rampFrames,returnRampFrames,terrainFrames,walkDistance,minimumTerrainCamera,maxFootTargetError});
q.crewXZ=[-44,-4.5];q.outside=true;s.yaw=Math.PI/2;
const applyMotion=(forward,right)=>{const r=groundCrewMotion(m,{forward,right},dt,ground,spec);b._carrierSpeed=r.distance/dt;b._carrierDistance=r.distance;b._groundCrewDeltaX=r.rampDeltaX??0;frame(b,false);if(!b.player.visible){b.g=enrichAstraMotionInput(b,{...b.gaitInput(),climbing:Math.abs(b._groundCrewDeltaX)>1e-6});poseUserAstronaut(b.player,b.g);b.diag=b.player.userData.userRig.motionDiagnostics;}return r;};
assert(applyMotion(1,0).rampDeltaX<0);assert.equal(b.diag.clip,'stairs_down');assert(applyMotion(-1,0).rampDeltaX>0);assert.equal(b.diag.clip,'stairs_up');
const lateral=applyMotion(0,1);assert(lateral.distance>0&&Math.abs(lateral.rampDeltaX)<1e-6);assert.equal(b.g.stairsDirection,undefined);assert(!b.g.climbing);assert.equal(b.diag.clip,'walk');
const paused=applyMotion(0,0);assert.equal(paused.distance,0);assert.equal(b.g.stairsDirection,undefined);assert.equal(b.diag.clip,'idle');
// Actual returned source floor, origin and camera remain independent.
const before=JSON.stringify(m);for(const w of [a,b])w.settings.camera='first-person';frame(a,true);frame(b,false);assert.equal(JSON.stringify(m),before);assert.deepEqual(a.camera.position.toArray(),b.camera.position.toArray());assert.deepEqual(a.camera.quaternion.toArray(),b.camera.quaternion.toArray());
// Returning to ordinary carrier deck (and the unchanged orbital carrier branch).
q.crewXZ=null;q.outside=false;s.x=-31;s.z=-4.5;s.yaw=Math.PI/2;for(const w of [a,b]){w.settings.camera='third-person';w._carrierSpeed=1.45;w._carrierDistance=1.45*dt;}frame(a,true);frame(b,false);assert.equal(a.diag.clip,'walk');assert.equal(b.diag.clip,'walk');assert.deepEqual(a.camera.position.toArray(),b.camera.position.toArray());assert.equal(a.g.footGroundAt(0,0),b.g.footGroundAt(0,0));
delete m.astraGroundChapter;frame(a,true);frame(b,false);assert.equal(a.diag.clip,'walk');assert.equal(b.diag.clip,'walk');assert.equal(a.g.footGroundAt(0,0),b.g.footGroundAt(0,0));
console.log({terrain:result[0],terrainFrames:result.length,stop,ramp,deck:b.diag.clip,sourceJoints:b.player.userData.userRig.meta.jointNames.length});
releaseAstraGaleGround(ground);releaseCarrierView(view,b.camera,b.player);
