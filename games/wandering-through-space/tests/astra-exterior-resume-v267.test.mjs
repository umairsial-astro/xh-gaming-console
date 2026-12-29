import test from 'node:test';
import assert from 'node:assert/strict';
import {SurfaceWorld} from '../src/surface-world-core-mars-v125.mjs';
const {captureStationExteriorResume:capture,restoreStationExteriorResume:restore}=SurfaceWorld.prototype;
const mission=()=>({astraFlight:{active:true,cameraYaw:.7,cameraElevation:.4},vehicleControl:{owner:'astra-pilot',bridgeAuthorized:true},astraNavigation:{target:'earth'}});
const make=(mode='orbit')=>{const tracking=mode==='target';return {m:mission(),_resumeInMemory:true,activeAstra:()=>true,_astraPilotVisual:{root:{}},_stationExteriorMode:mode,_stationExteriorTracking:tracking,_stationCameraRelative:!tracking,_stationViewTarget:tracking?'mars':null,_stationLocalViewId:tracking?'mars':null};};

test('same-mission transient preset restores orbit, chase and explicit camera-only reference without mutating mission',()=>{
 for(const mode of ['orbit','chase','target']){
  const before=make(mode),bytes=JSON.stringify(before.m),hint=capture.call(before);assert(hint);assert.equal(JSON.stringify(before.m),bytes);
  const w={m:before.m,_resumeInMemory:true};assert.equal(restore.call(w,hint),true);
  for(const key of ['_stationExteriorMode','_stationExteriorTracking','_stationCameraRelative','_stationViewTarget','_stationLocalViewId'])assert.equal(w[key],before[key],key);
  assert.equal(JSON.stringify(w.m),bytes);assert(!JSON.stringify(w.m).includes('_stationExterior'));
 }
});
test('cold Continue, no authorization, local ground and invalid presentation hints do not restore',()=>{
 const hint=capture.call(make('target'));
 for(const w of [{m:mission(),_resumeInMemory:false},{m:{...mission(),astraGroundChapter:{}},_resumeInMemory:true},{m:{...mission(),vehicleControl:{owner:'astra-walk',bridgeAuthorized:false}},_resumeInMemory:true}]){
  const bytes=JSON.stringify(w);assert.equal(restore.call(w,hint),false);assert.equal(JSON.stringify(w),bytes);
 }
 const w={m:mission(),_resumeInMemory:true};assert.equal(restore.call(w,{mode:'orbit',tracking:true,relative:false}),false);assert.equal(w._stationExteriorMode,undefined);
 assert.equal(capture.call({...make(),m:{...mission(),astraGroundChapter:{}}}),null);
});

test('same-mission manual inspection radius is transient, validated, and never stored for other cameras',()=>{
 const a=make('orbit');a._stationInspectionFrame={distance:.085};const bytes=JSON.stringify(a.m),hint=capture.call(a);assert.equal(hint.inspectionDistance,.085);
 const b={m:a.m,_resumeInMemory:true};assert(restore.call(b,hint));assert.deepEqual(b._stationInspectionFrame,{distance:.085,resume:true});assert.equal(JSON.stringify(a.m),bytes);
 for(const radius of [null,-1,Infinity,NaN,2]){const c={m:mission(),_resumeInMemory:true};assert(restore.call(c,{...hint,inspectionDistance:radius}));assert.equal(c._stationInspectionFrame,undefined);}
 for(const mode of ['target','chase']){const q=make(mode);q._stationInspectionFrame={distance:.085};assert.equal(capture.call(q).inspectionDistance,undefined);}
});
