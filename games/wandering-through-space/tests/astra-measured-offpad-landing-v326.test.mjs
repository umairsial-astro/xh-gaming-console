import test from 'node:test';import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';import * as T from '../vendor/three/three.module.min.js';
import {decodeMarsTile} from '../src/mars-source-terrain-v119.mjs';import {createGaleSurvey} from '../src/mars-gale-survey-v175.mjs';
import * as ground from '../src/astra-gale-ground-v226.mjs';import {makeAstraLandingRampSpec,astraLandingRampFloor} from '../src/astra-landing-ramp-v226.mjs';
import {makeMission,normalizeMission} from '../src/state-mars-v119.mjs';import {initializeAstraStart} from '../src/new-astra-mission-v151.mjs';import {stepAstraGroundChapter,groundLanded,beginGroundPadAlign,groundCanAlign} from '../src/astra-ground-chapter-v226.mjs';
import {surfaceGroundLandingPlan} from '../src/astra-ground-landing-site-v326.mjs';
import {groundCrewMotion,groundCrewPose,groundCrewSurface,groundHatchReady,groundPilotSafe,toggleGroundHatch,updateGroundHatch} from '../src/astra-ground-crew-v226.mjs';
import {carrierLook,stepCarrierVisit} from '../src/carrier-state-v124-dock.mjs';import{wrapYaw}from '../src/stance-v096.mjs';import {galeReferenceProfile} from '../src/gale-reference-profile-v322.mjs';
const DT=1/60,near=(a,b,e=1e-7)=>assert(Math.abs(a-b)<=e,`${a} != ${b}`);
async function load(k){const u=new URL('../assets/mars-gale-'+k+'/',import.meta.url),t=decodeMarsTile(JSON.parse(await readFile(new URL('manifest.json',u))),await readFile(new URL('height.bin',u)));t.texture=new T.Texture();return t;}
function fresh(){const m=makeMission('2026-12-31T12:00:00.000Z');m.pendingAstraStart=true;m.pendingAstraGroundStart=true;initializeAstraStart(m);return m;}
for(const software of [true,false])test((software?'compatibility':'native high')+' measured off-pad landing, actual four pads, source ramp walk, save and return',async()=>{
 const rec=createGaleSurvey(await load('local'),{software,context:await load('context')});rec.park=ground.sampleAstraGalePark(rec.field,rec.root.children[0]);assert(rec.park);
 const m=fresh(),q=m.astraGroundChapter,w={_astraGround:rec,_astraGroundModule:ground,_astraGroundRamp:makeAstraLandingRampSpec(rec.field,rec.park)},oldPark=rec.park,turnState={rate:0};
 const tick=(input,n=1,pace=1)=>{for(let i=0;i<n;i++)assert(stepAstraGroundChapter(m,input,DT,{authorized:true,turnState,paceFactor:pace,resolveLanding:(pose,lift)=>surfaceGroundLandingPlan(w,pose,lift)}));};
 assert(!surfaceGroundLandingPlan(w,{x:250,z:0,yaw:0},10));assert(!surfaceGroundLandingPlan(w,{x:251,z:0,yaw:0},10));assert(!surfaceGroundLandingPlan(w,{x:25,z:0,yaw:.3},10));assert.equal(rec.park,oldPark);
 tick({forward:1},180);near(q.liftM,12);tick({jump:true},25,10);near(q.offsetXZ[0],25);near(q.offsetXZ[1],0);
 // A turned hover cannot instantaneously land. Held descent aligns slowly,
 // then commits only the measured site and preserves absolute elevation.
 tick({right:1},25);assert(Math.abs(q.heading)>.2);tick({forward:-1},40);assert(!groundLanded(m));assert(Math.abs(q.heading)>.1);
 let approved=null;for(let i=0;i<420;i++){const y=rec.park.y+q.liftM,x=rec.park.x+q.offsetXZ[0];const d=stepAstraGroundChapter(m,{forward:-1},DT,{authorized:true,turnState,resolveLanding:(p,l)=>surfaceGroundLandingPlan(w,p,l)});if(d.landingStatus==='approved'){approved=d;near(rec.park.y+q.liftM,y+d.deltaM);near(rec.park.x+q.offsetXZ[0],x);}if(groundLanded(m))break;}
 assert(approved);assert(groundLanded(m));near(q.groundPose.x,25);near(q.groundPose.z,0);assert.equal(q.heading,0);assert.equal(q.pads,1);assert.equal(q.liftM,0);assert.equal(rec.park.contacts.length,4);
 for(const c of rec.park.contacts){const actual=rec.field.heightAt(rec.park.x+c.x,rec.park.z+c.z);near(c.y+rec.park.y,actual+c.maxPositiveResidualM);assert(c.maxResidualM<=.05);}
 const saved=normalizeMission(m);assert(saved);near(saved.astraGroundChapter.groundPose.x,25);const decoded=ground.sampleAstraGalePark(rec.field,rec.root.children[0],{...saved.astraGroundChapter.groundPose,contextMesh:rec.root.children[1]});assert.deepEqual(decoded,rec.park);
 assert(galeReferenceProfile(rec,[25,0]));const profile=galeReferenceProfile(rec,[25,0]);near(profile.relativeM,rec.field.heightAt(rec.park.x+25,rec.park.z)-rec.field.heightAt(rec.park.x,rec.park.z));
 const s=m.carrierVisit;rampCheck();
 function rampCheck(){const spec=w._astraGroundRamp;for(const z of spec.z)near(astraLandingRampFloor(spec,spec.lowerX,z)+rec.park.y,rec.field.heightAt(rec.park.x+spec.lowerX,rec.park.z+z));}
 s.x=-34.7;s.z=-4.5;assert(toggleGroundHatch(m));for(let i=0;i<180;i++){updateGroundHatch(m,DT);stepCarrierVisit(m,{},DT);}assert(groundHatchReady(m));
 const position=()=>q.crewXZ??[s.x,s.z],walkTo=(tx,tz)=>{for(let i=0;i<3000;i++){const [x,z]=position(),dx=tx-x,dz=tz-z,d=Math.hypot(dx,dz);if(d<.022)return;const yaw=Math.atan2(-dx,-dz);carrierLook(m,-wrapYaw(yaw-s.yaw)/.0024,0,{sensitivity:1});updateGroundHatch(m,DT);stepCarrierVisit(m,{forward:0,right:0},DT);const motion=groundCrewMotion(m,{forward:Math.min(1,d/(1.45*DT)),right:0},DT,rec,w._astraGroundRamp);assert(motion.distance<=.02500001);}assert.fail('no measured continuous ramp route');};
 walkTo(-65,-4.5);const crew=groundCrewPose(m,rec,w._astraGroundRamp);assert(crew&&crew.kind==='terrain');near(crew.y+rec.park.y,rec.field.heightAt(rec.park.x+crew.x,rec.park.z+crew.z));assert(!groundPilotSafe(m));
 walkTo(-34.64,-4.5);assert(!q.outside);assert(toggleGroundHatch(m));for(let i=0;i<180;i++){updateGroundHatch(m,DT);stepCarrierVisit(m,{},DT);}assert(groundPilotSafe(m));
 // The prior original pad remains reachable in the same absolute range.
 tick({forward:1},180);tick({right:1},269);tick({jump:true},250);tick({right:-1},269);assert(Math.hypot(rec.park.x+q.offsetXZ[0],rec.park.z+q.offsetXZ[1])<.3);
 assert(q.liftM>=10);tick({forward:-1},360);assert(groundLanded(m));assert.equal(q.groundPose.x,0);assert.equal(q.groundPose.z,0);
 console.log({software,site:saved.astraGroundChapter.groundPose,sourceFloor:decoded.y,return:q.groundPose});
});
