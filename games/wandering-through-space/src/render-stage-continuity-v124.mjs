import {syncServiceFurnitureVisibility} from './astra-crew-services-v196.mjs';
import {withCabinExposure} from './cabin-exposure-v144.mjs';
import {RenderStage as Base,clearScene} from './render-stage-v051.mjs';
import {paintMarsSky as paintSky} from './mars-sky-raster-v135.mjs';
import {SoftwareRaster} from './software-raster-source-occlusion-v149.mjs';
export {clearScene};
// When no hardware WebGL is available, adapt the CPU pixel budget to the
// actual frame time, preserving full geometry/materials and the GPU path.
// Existing base compatibility raster resolution bounds are unchanged. Prior 105ms
// downshift threshold accepted ~9.5 rendered frames/sec. Early adaptation is
// explicit in Options; source geometry, PBR maps and simulation are untouched.
const compatibilityBounds=quality=>({min:quality==='high'?600:quality==='low'?360:480,max:quality==='high'?1000:quality==='low'?560:760});
export function compatibilityBudget(width,quality,drawMs){const {min,max}=compatibilityBounds(quality);if(drawMs>55)return Math.max(min,Math.round(width*.88));if(drawMs<27)return Math.min(max,width+24);return width;}
// A cold CPU source-ready interior uses its existing preset's minimum as
// the first sampling resolution, not the maximum before any device timing.
// At most eight completed frames; two consecutive fast measured samples
// permit a bounded width increase. A slow sample backs off immediately.
// Thereafter the unchanged normal 750ms adaptation uses its full preset range.
export function compatibilityWarmupBudget(width,quality,elapsedMs,previous){
 const {min,max}=compatibilityBounds(quality),frames=(previous?.frames||0)+1;
 const fast=elapsedMs<27?(previous?.fast||0)+1:0;
 const next=elapsedMs>55?Math.max(min,Math.round(width*.88)):fast>=2?Math.min(max,width+Math.min(160,Math.ceil(width*.25))):width;
 return {width:next,frames,fast:next===width?fast:0,done:frames>=8||next===max};
}
// A sustained slow software interior can otherwise occupy essentially
// every animation callback. Rest only between completed heavy raster
// frames; simulation, input, audio and HUD still run at their existing
// cadence. Yield at least one subsequent render opportunity even if scene
// updates have already consumed the short wall-clock rest interval. This
// intentionally trades some render cadence for CPU headroom,
// never changes the source meshes, textures or resolution policy.
export function compatibilityRestMs(slowFrames,durationMs){
 const slow=durationMs>80?Math.min(3,slowFrames+1):Math.max(0,slowFrames-1);
 return {slow,rest:slow===3?Math.max(18,Math.min(48,Math.ceil(durationMs*.25))):0};
}
// A separate, bounded detail allowance for the actual stationary orbital Astra
// exterior on desktop Balanced compatibility only. No quality setting or
// source LOD is changed. Never spend the extra pixel budget while moving.
const exteriorDetailWidth=880,exteriorDetailHeight=610,exteriorBaseWidth=760;
// One further stationary tier only after sustained measured headroom at 880px.
// Larger desktop viewports only; the ordinary moving and existing detail
// ceilings stay exact. Fine-tier failures cool down separately.
const exteriorFineWidth=1040,exteriorFineHeight=720;
const fineViewport=(w,h)=>w>=1200&&h>=800&&w*exteriorFineHeight>=h*exteriorFineWidth;
const exteriorPose=c=>[c.position.x,c.position.y,c.position.z,c.quaternion.x,c.quaternion.y,c.quaternion.z,c.quaternion.w,c.fov,c.near,c.far];
const exteriorPoseStable=(a,b)=>!!a&&a.length===10&&a.every((v,i)=>Number.isFinite(v)&&Number.isFinite(b[i])&&(i<3?Math.abs(v-b[i])<=.000005:i<7?Math.abs(v-b[i])<=.00005:v===b[i]));
export function stationaryExteriorSample(detail,elapsed,now){
 if(!detail||!Number.isFinite(elapsed)||elapsed<0)return;
 if(detail.active){
  if(detail.fine){
   detail.fineSlow=elapsed>27?(detail.fineSlow||0)+1:0;
   if(elapsed>38||detail.fineSlow>=3){detail.fine=false;detail.fineFast=0;detail.fineSlow=0;detail.fineBlockedUntil=now+12000;}
   return;
  }
  detail.slow=elapsed>30?(detail.slow||0)+1:0;
  if(elapsed>42||detail.slow>=3){detail.active=false;detail.fast=0;detail.slow=0;detail.fineFast=0;detail.blockedUntil=now+5000;return;}
  if(!detail.fineEligible||now<(detail.fineBlockedUntil||0)){detail.fineFast=0;return;}
  detail.fineFast=elapsed<18.5?Math.min(24,(detail.fineFast||0)+1):0;
  if(detail.fineFast>=24&&now>=detail.fineReadyAfter){detail.fine=true;detail.fineSlow=0;}
  return;
 }
 if(now<detail.blockedUntil){detail.fast=0;return;}
 detail.fast=elapsed<22?Math.min(12,detail.fast+1):0;if(detail.fast>=12&&now>=detail.readyAfter){detail.active=true;detail.slow=0;detail.fineFast=0;detail.fineReadyAfter=now+1500;}
}
// Real four-quarter-pixel samples of the existing source geometry, only
// while an explicit software exterior hull-inspection or small Saturn optical camera is settled.
// No added geometry, brightness, bloom, resizing or moving-camera history.
// Local source state and exact material/texture ownership are checked before
// history carries over. Tiny dated celestial motion is below this lens's
// stationary four-frame sampling interval; any source map change resets it.
const inspectionJitter=Object.freeze([{x:-.25,y:-.25},{x:.25,y:-.25},{x:-.25,y:.25},{x:.25,y:.25}]);
function inspectionSignature(scene,ground=false){
 const keys=[];
 scene.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes.position)return;const g=o.geometry,m=Array.isArray(o.material)?o.material[0]:o.material;if(!m?.visible||m.isShaderMaterial)return;
  const celestial=Number.isFinite(o.userData.cpuCelestialRangeKm);
  keys.push(o.uuid,g.uuid,g.attributes.position.version,g.index?.version,m.uuid,m.version,m.color?.r,m.color?.g,m.color?.b,m.emissive?.r,m.emissive?.g,m.emissive?.b,m.emissiveIntensity,ground&&o.name==='Astra source-projected Gale visual shadow'?null:m.opacity,m.roughness,m.metalness,m.side,m.depthWrite,m.transparent,m.userData?.stationBodyVertexSource);
  for(const t of [m.map,m.normalMap,m.roughnessMap,m.metalnessMap])keys.push(t?.uuid,t?.version);
  if(ground){for(const t of [m.userData?.secondaryTerrainMap,m.terrainCliffMap])keys.push(t?.uuid,t?.version);keys.push(m.userData?.galeDirectionalHaze,m.userData?.receiverTerrain,m.userData?.astraGroundMetresPerUnit);}
  if(!celestial){keys.push(...o.matrixWorld.elements,g.attributes.normal?.version,g.attributes.color?.version,g.attributes.stationBodyRoughMetal?.version);}
 });
 return keys;
}
const equalKeys=(a,b)=>a?.length===b.length&&a.every((v,i)=>v===b[i]);
export class InspectionSourceAA{
 constructor(){this.clear();}
 clear(){this.scene=null;this.pose=null;this.signature=null;this.W=this.H=0;this.phase=0;this.sum=null;this.completed=null;this.ready=false;this.count=0;}
 allocate(W,H){this.sum=new Uint16Array(W*H*3);this.completed=new Uint8ClampedArray(W*H*4);}
 begin(scene,camera,W,H,eligible,drawMs,now){
  if(!eligible||!Number.isFinite(drawMs)||drawMs<=0){this.clear();return null;}
  if(drawMs>32){this.clear();this.blockedUntil=now+5000;return null;}
  if(now<(this.blockedUntil||0)||drawMs>=25&&!this.sum){this.clear();return null;}
  const pose=exteriorPose(camera),signature=inspectionSignature(scene,this.ground===true);
  if(this.scene!==scene||this.W!==W||this.H!==H||!exteriorPoseStable(this.pose,pose)||!equalKeys(this.signature,signature)){this.clear();this.scene=scene;this.W=W;this.H=H;this.pose=pose;this.signature=signature;return null;}
  if(!this.sum)this.allocate(W,H);
  return inspectionJitter[this.phase];
 }
 resolve(image,sample){
  if(!sample||!this.sum)return 0;const a=image.data,s=this.sum,p=this.phase;
  // Do not present a fresh single jittered sample after a full cycle.
  // At steady state the preceding complete four-sample image remains
  // visible until the next exact four-sample image is ready.
  for(let i=0,j=0;i<a.length;i+=4,j+=3){if(p===0){s[j]=a[i];s[j+1]=a[i+1];s[j+2]=a[i+2];}else{s[j]+=a[i];s[j+1]+=a[i+1];s[j+2]+=a[i+2];}}
  if(p===3){for(let i=0,j=0;i<a.length;i+=4,j+=3){this.completed[i]=s[j]/4;this.completed[i+1]=s[j+1]/4;this.completed[i+2]=s[j+2]/4;this.completed[i+3]=a[i+3];}this.ready=true;}
  if(this.ready)a.set(this.completed);
  else if(p>0)for(let i=0,j=0;i<a.length;i+=4,j+=3){a[i]=s[j]/(p+1);a[i+1]=s[j+1]/(p+1);a[i+2]=s[j+2]/(p+1);}
  this.phase=(p+1)%4;this.count=this.ready?4:p+1;return this.count;
 }
}
// The real Gale clock runs at 30×, so a stopped hull camera is not a
// frozen sky. Bound a separate history to a few real frames and a few game
// seconds. Any material/source/geometry/pose change from the base signature
// or actual lighting/fog/shadow drift beyond these small limits drops it.
// Ground does not share an orbital or optical history.
function galeInspectionEnvironment(scene){
 const sky=scene.userData.sky,o=sky?.marsOptics,shadow=scene.getObjectByName?.('Astra source-projected Gale visual shadow');
 if(!sky||sky.vacuum||!sky.galeHaze||!o||!(sky.day>=.95)||!scene.fog||!shadow?.visible||!shadow.material?.map||!sky.direction||!sky.zenith||!sky.horizon||!sky.ground||!scene.fog.color)return null;
 const values=[sky.hour,sky.day,sky.direction.x,sky.direction.y,sky.direction.z,sky.zenith.r,sky.zenith.g,sky.zenith.b,sky.horizon.r,sky.horizon.g,sky.horizon.b,sky.ground.r,sky.ground.g,sky.ground.b,o.dust,o.pressureVisual,o.twilight,scene.fog.density,scene.fog.color.r,scene.fog.color.g,scene.fog.color.b,shadow.material.opacity];
 return values.every(Number.isFinite)?values:null;
}
const galeEnvironmentStable=(a,b)=>!!a&&!!b&&a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<=(i===0?.0025:i>=2&&i<=4?.0008:i===17?Math.max(1,Math.abs(v))*.0005:i===21?.0002:.0005));
export class GaleInspectionSourceAA extends InspectionSourceAA{
 constructor(){super();this.ground=true;}
 // Keep one bounded, exact-size scratch pair. Allocation is prepared
 // alongside an accepted center image, not on the first cold quarter. A
 // cleared attempt retains no active sum/phase/eligibility: phase zero
 // overwrites all RGB channels, and phase three overwrites every output byte.
 reserve(W,H){
  if(this.scratchSum?.length!==W*H*3){this.scratchSum=new Uint16Array(W*H*3);this.scratchCompleted=new Uint8ClampedArray(W*H*4);}
 }
 allocate(W,H){this.reserve(W,H);this.sum=this.scratchSum;this.completed=this.scratchCompleted;}
 clear(){super.clear();this.environment=null;this.currentEnvironment=null;this.cycleAt=null;this.lastAt=null;this.center=null;}
 begin(scene,camera,W,H,eligible,drawMs,now){
  if(!eligible||!Number.isFinite(drawMs)||drawMs<=0){this.clear();return null;}
  if(drawMs>32||now<(this.blockedUntil||0)||drawMs>=25&&!this.sum)return super.begin(scene,camera,W,H,true,drawMs,now);
  const current=galeInspectionEnvironment(scene);
  if(!current){this.clear();return null;}
  if(this.environment&&!galeEnvironmentStable(this.environment,current)||this.lastAt!==null&&now-this.lastAt>90||this.cycleAt!==null&&now-this.cycleAt>220)this.clear();
  const sample=super.begin(scene,camera,W,H,true,drawMs,now);
  if(this.scene===scene){this.environment??=current;this.currentEnvironment=current;this.lastAt=now;if(this.cycleAt===null||sample&&this.phase===0)this.cycleAt=now;}
  return sample;
 }
 resolve(image,sample){
  // Start from the real center frame on a newly settled camera. Do not
  // display individual jitter phases over the measured ground on startup.
  if(!sample){if(this.scene&&this.environment){if(this.centerScratch?.length!==image.data.length)this.centerScratch=new Uint8ClampedArray(image.data.length);this.centerScratch.set(image.data);this.center=this.centerScratch;this.reserve(this.W,this.H);}return 0;}
  const phase=this.phase,count=super.resolve(image,sample);
  if(count<4&&this.center)image.data.set(this.center);
  if(phase===3&&count===4){this.environment=this.currentEnvironment;this.center=null;}
  return count;
 }
}
// The ordinary compatibility upshift threshold (27ms) otherwise spends
// a just-earned <25ms landed inspection budget before its independent
// sampling cooldown can finish. Reserve the current measured width,
// never force a downscale, and give one bounded attempt per actual
// camera/viewport/width. Slow frames or an unsuccessful attempt restore
// the original budget. Active four-sample inspection can retain its
// already-qualified width until the user moves or the cost rises.
export function galeInspectionBudgetSample(state,drawMs,samples,now){
 if(!state||!Number.isFinite(drawMs)||drawMs<=0||!Number.isFinite(now))return false;
 if(drawMs>32){if(state.held){state.held=false;state.tried=true;}state.fast=0;return false;}
 if(samples===4){state.held=true;state.tried=true;state.until=now+6500;return true;}
 if(state.held){if(now<state.until)return true;state.held=false;state.tried=true;}
 if(state.tried)return false;
 state.fast=drawMs<25?Math.min(2,state.fast+1):0;
 if(state.fast>=2){state.held=true;state.tried=true;state.until=now+6500;return true;}
 return false;
}
export class RenderStage extends Base{
 // In-memory continuation hint only from a completed Balanced software
 // frame; never retain renderer/scene/context, adaptive timing, or settings.
 captureCompatibilityResume(){
  if(this.disposed||this.renderer||this.quality!=='balanced'||!this.ctx?.getImageData||!this.ctx?.putImageData||!(this.lastDrawAt>0)||!(this.drawMs>0)||!Number.isFinite(this.lastAdapt)||this.cpuWarmup&&!this.cpuWarmup.done)return null;
  const {min,max}=compatibilityBounds(this.quality),width=Math.max(min,Math.min(max,this.canvas.width));
  if(!Number.isFinite(width)||!Number.isFinite(this.width)||!Number.isFinite(this.height)||width>=max||this.width<1||this.height<1)return null;
  const scale=Math.min(1,width/this.width,530/this.height);
  if(this.canvas.width!==Math.max(1,Math.round(this.width*scale))||this.canvas.height!==Math.max(1,Math.round(this.height*scale)))return null;
  return {width,viewportW:this.width,viewportH:this.height};
 }
 prepareCompatibilityResume(hint){this.resumeCompatibilityHint=hint||null;}
 destroy(){delete this.host.dataset.cpuResumeBudget;delete this.host.dataset.cpuExteriorDetail;delete this.host.dataset.cpuInspectionSamples;delete this.host.dataset.cpuOpticalSamples;delete this.host.dataset.cpuGroundInspectionSamples;delete this.host.dataset.cpuGroundInspectionBudget;delete this.host.dataset.cpuGroundInspectionEligible;this.galeInspectionBudget=null;this.inspectionAA?.clear();this.inspectionAA=null;this.galeInspectionAA?.clear();this.galeInspectionAA=null;this.resumeCompatibilityHint=null;this.cpuExteriorDetail=null;this.cpuExteriorDetailBlockedUntil=0;this.cpuExteriorFineBlockedUntil=0;super.destroy();}
 syncGaleInspectionBudget(scene,camera,now){
  const previous=this.galeInspectionBudget;
  const eligible=!this.renderer&&scene?.userData?.stationaryAstraGaleInspectionAA===true&&!scene.userData.interiorActive&&!scene.userData.groundOccluders?.length&&this.canvas.width*this.canvas.height<=760*522&&!!galeInspectionEnvironment(scene);
  if(!eligible){this.galeInspectionBudget=null;delete this.host.dataset.cpuGroundInspectionBudget;delete this.host.dataset.cpuGroundInspectionEligible;return false;}
  this.host.dataset.cpuGroundInspectionEligible='true';
  const pose=exteriorPose(camera),quality=this.quality,width=this.cpuWidth,viewportW=this.width,viewportH=this.height,W=this.canvas.width,H=this.canvas.height;
  if(!pose.every(Number.isFinite))return false;
  if(!previous||previous.scene!==scene||previous.quality!==quality||previous.width!==width||previous.viewportW!==viewportW||previous.viewportH!==viewportH||previous.W!==W||previous.H!==H||!exteriorPoseStable(previous.pose,pose))this.galeInspectionBudget={scene,pose,quality,width,viewportW,viewportH,W,H,fast:0,held:false,tried:false,until:0};
  const held=galeInspectionBudgetSample(this.galeInspectionBudget,this.drawMs,this.galeInspectionAA?.count||0,now);
  if(held)this.host.dataset.cpuGroundInspectionBudget='retained '+W+'x'+H;else delete this.host.dataset.cpuGroundInspectionBudget;
  return held;
 }
 syncStationaryExterior(scene,camera,now){
  const prev=this.cpuExteriorDetail;
  const clear=()=>{if(prev?.active)this.lastAdapt=now;this.cpuExteriorDetail=null;if(prev)delete this.host.dataset.cpuExteriorDetail;return null;};
  if(this.renderer||this.quality!=='balanced'||!this.ctx?.getImageData||!this.ctx?.putImageData||scene?.userData?.stationaryAstraExterior!==true||scene.userData.sky?.vacuum!==true||scene.userData.interiorActive||this.cpuWidth<exteriorBaseWidth)return clear();
  const rect=this.host.getBoundingClientRect(),viewportW=Math.max(1,Math.floor(rect.width)),viewportH=Math.max(1,Math.floor(rect.height));
  if(viewportW<1000||viewportH<640||viewportW*530<viewportH*exteriorBaseWidth)return clear();
  const pose=exteriorPose(camera);
  if(!pose.every(Number.isFinite))return clear();
  if(!prev||prev.scene!==scene||prev.viewportW!==viewportW||prev.viewportH!==viewportH||!exteriorPoseStable(prev.pose,pose)){
   if(prev?.active)this.lastAdapt=now;delete this.host.dataset.cpuExteriorDetail;
   this.cpuExteriorDetail={scene,pose,viewportW,viewportH,fast:0,slow:0,active:false,readyAfter:now+1000,blockedUntil:this.cpuExteriorDetailBlockedUntil||0,fineEligible:fineViewport(viewportW,viewportH),fine:false,fineFast:0,fineSlow:0,fineBlockedUntil:this.cpuExteriorFineBlockedUntil||0};
  }
  return this.cpuExteriorDetail;
 }
 useCompatibilityResume(heavyEligible,now){
  const hint=this.resumeCompatibilityHint;this.resumeCompatibilityHint=null;
  if(!hint||this.renderer||this.quality!=='balanced'||!this.ctx?.getImageData||!this.ctx?.putImageData||this.lastDrawAt)return false;
  const {width,viewportW,viewportH}=hint,{min,max}=compatibilityBounds(this.quality),r=this.host.getBoundingClientRect();
  if(!Number.isInteger(width)||width<min||width>=max||viewportW!==Math.max(1,Math.floor(r.width))||viewportH!==Math.max(1,Math.floor(r.height)))return false;
  this.cpuWidth=width;this.lastAdapt=now;
  if(heavyEligible)this.cpuWarmup={width,frames:0,fast:0,done:true};
  this.host.dataset.cpuResumeBudget='retained '+width;
  return true;
 }
 resize(){
  super.resize();if(this.renderer||!this.ctx)return;
  const high=this.quality==='high',low=this.quality==='low',maxW=high?1000:low?560:760,minW=high?600:low?360:480;
  this.cpuWidth??=maxW;const detail=this.quality==='balanced'&&this.cpuExteriorDetail?.active&&this.width>=1000&&this.height>=640&&this.width*530>=this.height*exteriorBaseWidth;
  const fine=detail&&this.cpuExteriorDetail.fine&&fineViewport(this.width,this.height);
  const wBudget=detail?(fine?exteriorFineWidth:exteriorDetailWidth):Math.min(maxW,Math.max(minW,this.cpuWidth));
  const scale=Math.min(1,wBudget/this.width,(detail?(fine?exteriorFineHeight:exteriorDetailHeight):high?620:low?460:530)/this.height);
  const w=Math.max(1,Math.round(this.width*scale)),h=Math.max(1,Math.round(this.height*scale));if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}
  this.host.dataset.cpuResolution=w+'x'+h;
 }
 draw(scene,camera,now=performance.now()){
  // Final camera after source helmet/TPP pose. Only software carrier interior uses proven closed-room furniture occlusion.
  const furniture=scene?.userData?.astraCrewFurnitureVisibility;if(furniture)syncServiceFurnitureVisibility(furniture.root,furniture.progress,camera,{mode:furniture.mode,firstPerson:!this.renderer&&furniture.firstPerson,scene});
  if(this.disposed)return;
  const heavyEligible=!this.renderer&&!!this.ctx?.getImageData&&!!this.ctx?.putImageData&&scene?.userData?.interiorActive===true;
  let duty=this.cpuDutyState;
  if(!heavyEligible){
   if(duty){this.cpuDutyState=null;delete this.host.dataset.cpuDuty;delete this.host.dataset.cpuRestMs;delete this.host.dataset.cpuDutySkips;}
   duty=null;if(this.cpuWarmup&&!this.cpuWarmup.done)this.cpuWarmup.done=true;
  }else{
   if(!duty||duty.scene!==scene)duty=this.cpuDutyState={scene,slow:0,until:0,skips:0,pendingYield:false};
   if(duty.pendingYield||performance.now()<duty.until){
    const r=this.host.getBoundingClientRect(),w=Math.max(1,Math.floor(r.width)),h=Math.max(1,Math.floor(r.height));
    // Keep the last completed frame on the canvas; do not call resize
    // between draws (it may clear the backing pixels). A real viewport or
    // backing-store change immediately permits the next normal render.
    if(w===duty.width&&h===duty.height&&this.canvas.width===duty.canvasW&&this.canvas.height===duty.canvasH){
     duty.pendingYield=false;this.host.dataset.cpuDuty='rest';this.host.dataset.cpuDutySkips=String(++duty.skips);return;
    }
    duty.until=0;duty.pendingYield=false;
   }
  }
  // No terrain view update or adaptive decision for a frame that the existing
  // software throttle would not draw. Resize still runs in base so CSS/touch
  // layout remains exact; camera orientation is sampled on the next real draw.
  if(!this.renderer&&(!this.ctx||now-this.last<30)){return super.draw(scene,camera,now);}
  if(!this.lastDrawAt&&this.resumeCompatibilityHint)this.useCompatibilityResume(heavyEligible,now);
  if(heavyEligible&&!this.lastDrawAt&&!this.cpuWarmup){this.cpuWidth=compatibilityBounds(this.quality).min;this.cpuWarmup={frames:0,fast:0,done:false};}
  if(scene?.userData?.stationaryAstraGaleInspectionAA!==true&&this.galeInspectionBudget){this.galeInspectionBudget=null;delete this.host.dataset.cpuGroundInspectionBudget;delete this.host.dataset.cpuGroundInspectionEligible;}
  const detail=this.syncStationaryExterior(scene,camera,now),detailWasActive=!!detail?.active,fineWasActive=!!detail?.fine;
  const started=duty||detail?performance.now():0,priorDraw=this.lastDrawAt;
  scene?.userData?.terrainViewUpdate?.(camera);
  const shadows=this.renderer?.shadowMap,moon=!!scene?.userData?.moonDirectionalShadows,previous=shadows?.enabled,previousAuto=shadows?.autoUpdate;if(shadows&&moon){shadows.enabled=true;shadows.autoUpdate=true;}try{if(this.renderer)withCabinExposure(scene,camera,()=>super.draw(scene,camera,now));else super.draw(scene,camera,now);}finally{if(shadows&&moon){shadows.enabled=previous;shadows.autoUpdate=previousAuto;}}if(duty&&this.lastDrawAt!==priorDraw){
   const finished=performance.now(),budget=compatibilityRestMs(duty.slow,finished-started);
   duty.slow=budget.slow;duty.until=finished+budget.rest;duty.pendingYield=budget.rest>0;duty.width=this.width;duty.height=this.height;duty.canvasW=this.canvas.width;duty.canvasH=this.canvas.height;
   this.host.dataset.cpuDuty=budget.rest?'rest':'normal';this.host.dataset.cpuRestMs=String(budget.rest);this.host.dataset.cpuDutySkips=String(duty.skips);
   if(this.cpuWarmup&&!this.cpuWarmup.done){
    const next=compatibilityWarmupBudget(this.cpuWidth,this.quality,finished-started,this.cpuWarmup);this.cpuWarmup=next;this.cpuWidth=next.width;this.lastAdapt=now;return;
   }
  }
  if(detail&&this.lastDrawAt!==priorDraw){
   const measured=performance.now()-started;
   stationaryExteriorSample(detail,measured,now);
   if(detailWasActive&&!detail.active)this.cpuExteriorDetailBlockedUntil=detail.blockedUntil;
   if(fineWasActive&&!detail.fine)this.cpuExteriorFineBlockedUntil=detail.fineBlockedUntil;
   if(detailWasActive||detail.active){
    this.lastAdapt=now;
    if(detailWasActive&&this.canvas.width>exteriorBaseWidth)this.host.dataset.cpuExteriorDetail='stationary · '+this.canvas.width+'x'+this.canvas.height;
    else delete this.host.dataset.cpuExteriorDetail;
    return;
   }
   delete this.host.dataset.cpuExteriorDetail;
  }
  if(this.renderer||!this.ctx||typeof this.ctx.getImageData!=='function'||this.drawMs<=0)return;
  if(this.lastDrawAt!==priorDraw&&this.syncGaleInspectionBudget(scene,camera,now)){this.lastAdapt=now;return;}
  this.lastAdapt??=now;if(now-this.lastAdapt<750)return;this.lastAdapt=now;
  this.cpuWidth=compatibilityBudget(this.cpuWidth,this.quality,this.drawMs);
 }
 cpuDraw(scene,camera){
  const ctx=this.ctx,W=this.canvas.width,H=this.canvas.height;
  if(!ctx?.getImageData||!ctx?.putImageData){super.cpuDraw(scene,camera);return;}
  let image;
  try{
   if(!this.skyCanvas){this.skyCanvas=document.createElement('canvas');this.skyCtx=this.skyCanvas.getContext('2d',{alpha:true,willReadFrequently:true});}
   if(!this.skyCtx?.getImageData||!ctx.createImageData)throw Error('no reusable image surface');
   if(this.skyCanvas.width!==W||this.skyCanvas.height!==H||!this.cpuImage){this.skyCanvas.width=W;this.skyCanvas.height=H;this.cpuImage=ctx.createImageData(W,H);this.skyKey=null;}
   const sky=scene.userData.sky,e=camera.matrixWorld.elements,p=camera.projectionMatrix.elements;
   // Existing exact sky painter reused. Translation cancels in its distant-sun
   // direction projection; include orientation and every visible color/day value.
   const key=sky?[W,H,e[0],e[1],e[2],e[4],e[5],e[6],e[8],e[9],e[10],p[0],p[5],sky.day,sky.zenith?.r,sky.zenith?.g,sky.zenith?.b,sky.horizon?.r,sky.horizon?.g,sky.horizon?.b,sky.ground?.r,sky.ground?.g,sky.ground?.b,sky.direction?.x,sky.direction?.y,sky.direction?.z,sky.marsOptics?.pressureVisual,sky.marsOptics?.twilight,!!sky.galeHaze,sky.plutoHaze?.alpha,sky.plutoHaze?.color.r,sky.plutoHaze?.color.g,sky.plutoHaze?.color.b,sky.vacuum].join(','):'transparent:'+W+'x'+H;
   if(key!==this.skyKey){this.skyWithoutSun=null;this.skyCtx.clearRect(0,0,W,H);if(sky?.vacuum){this.skyCtx.fillStyle='#000';this.skyCtx.fillRect(0,0,W,H);}else if(sky)this.skyWithoutSun=paintSky(this.skyCtx,W,H,camera,sky);this.skyPixels=this.skyCtx.getImageData(0,0,W,H).data;this.skyKey=key;}
   this.cpuImage.data.set(this.skyPixels);image=this.cpuImage;image.skyWithoutSun=this.skyWithoutSun;
  }catch{this.skyWithoutSun=null;ctx.clearRect(0,0,W,H);if(scene.userData.sky?.vacuum){ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);}else if(scene.userData.sky)this.skyWithoutSun=paintSky(ctx,W,H,camera,scene.userData.sky);image=ctx.getImageData(0,0,W,H);image.skyWithoutSun=this.skyWithoutSun;}
  this.raster??=new SoftwareRaster();
  const hullAA=scene.userData.stationaryAstraInspectionAA===true,opticalAA=scene.userData.stationaryAstraSaturnOpticsAA===true;
  const eligible=(hullAA||opticalAA)&&scene.userData.sky?.vacuum===true&&!scene.userData.interiorActive&&!scene.userData.groundOccluders?.length&&!scene.fog?.density&&W*H<=1040*720;
  const galeEligible=scene.userData.stationaryAstraGaleInspectionAA===true&&!scene.userData.sky?.vacuum&&!scene.userData.interiorActive&&!scene.userData.groundOccluders?.length&&W*H<=760*522;
  if(eligible)this.inspectionAA??=new InspectionSourceAA();
  if(galeEligible)this.galeInspectionAA??=new GaleInspectionSourceAA();
  const now=performance.now(),orbitalSample=this.inspectionAA?.begin(scene,camera,W,H,eligible,this.drawMs,now)||null,galeSample=this.galeInspectionAA?.begin(scene,camera,W,H,galeEligible,this.drawMs,now)||null;
  const stats=this.raster.draw(scene,camera,image,W,H,orbitalSample||galeSample),samples=this.inspectionAA?.resolve(image,orbitalSample)||0,galeSamples=this.galeInspectionAA?.resolve(image,galeSample)||0;
  if(samples&&hullAA)this.host.dataset.cpuInspectionSamples=String(samples);else delete this.host.dataset.cpuInspectionSamples;
  if(samples&&opticalAA)this.host.dataset.cpuOpticalSamples=String(samples);else delete this.host.dataset.cpuOpticalSamples;
  if(galeSamples)this.host.dataset.cpuGroundInspectionSamples=String(galeSamples);else delete this.host.dataset.cpuGroundInspectionSamples;
  ctx.putImageData(image,0,0);
  this.host.dataset.visibleTriangles=String(stats.visible);this.host.dataset.scannedTriangles=String(stats.scanned);this.host.dataset.rasterFragments=String(stats.fragments);this.host.dataset.shadowedPixels=String(stats.shadowed);this.host.dataset.raster='depth-buffer / exact lazy shading / static mesh frustum / cached sky';
 }
}
