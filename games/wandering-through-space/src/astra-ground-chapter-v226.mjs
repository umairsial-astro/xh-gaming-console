// Local fictional game inspection motion only, no real aerospace model.
export const GROUND_CHAPTER=Object.freeze({version:1,site:'gale',maxLiftM:40,liftStepMps:4,padSeconds:1.2,clearanceForPadsM:3,moveAboveM:10,maxOffsetM:250,cruiseMps:6,strafeMps:3,yawRps:.7,alignRadiusM:1,alignHeadingRad:.18});
export const GROUND_CREW_EXTENT_M=400;
const finite=Number.isFinite,unit=n=>Math.max(0,Math.min(1,n)),clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),wrap=n=>Math.atan2(Math.sin(n),Math.cos(n)),vec2=v=>Array.isArray(v)&&v.length===2&&v.every(finite);
export function normalizeGroundMapMark(p,kind){if(!vec2(p))return null;const [x,z]=p;if(kind==='pilot')return Math.hypot(x,z)<=GROUND_CHAPTER.maxOffsetM?p.slice():null;if(kind!=='crew'||Math.max(Math.abs(x),Math.abs(z))>GROUND_CREW_EXTENT_M)return null;const ramp=x>=-52&&x< -34.70&&Math.abs(z+4.5)<=.63+1e-8;return x<=-52||Math.hypot(x,z)>=65||ramp?p.slice():null;}
export const normalizeGroundMapMarks=q=>({crew:normalizeGroundMapMark(q?.crew,'crew'),pilot:normalizeGroundMapMark(q?.pilot,'pilot')});
export const groundPadAligned=q=>!!q&&q.offsetXZ?.[0]===0&&q.offsetXZ?.[1]===0&&q.heading===0;
export function normalizeAstraGroundChapter(q){
 if(!q||q.version!==1||q.site!=='gale'||!['landed','lifted'].includes(q.mode)||!finite(q.liftM)||q.liftM<0||q.liftM>40||!finite(q.pads)||q.pads<0||q.pads>1||typeof q.outside!=='boolean'||!q.groundPose||!finite(q.groundPose.x)||!finite(q.groundPose.z)||Math.hypot(q.groundPose.x,q.groundPose.z)>GROUND_CHAPTER.maxOffsetM+1e-8||q.groundPose.yaw!==0)return null;
 const offset=q.offsetXZ===undefined?[0,0]:q.offsetXZ,heading=q.heading===undefined?0:q.heading,hatchOpen=q.hatchOpen===undefined?false:q.hatchOpen,ramp=q.ramp===undefined?0:q.ramp,crewXZ=q.crewXZ===undefined?null:q.crewXZ;
 if(!vec2(offset)||Math.hypot(...offset)>GROUND_CHAPTER.maxOffsetM+1e-8||Math.hypot(offset[0]+q.groundPose.x,offset[1]+q.groundPose.z)>GROUND_CHAPTER.maxOffsetM+1e-8||!finite(heading)||Math.abs(heading)>Math.PI+1e-8||typeof hatchOpen!=='boolean'||!finite(ramp)||ramp<0||ramp>1||crewXZ!==null&&(!vec2(crewXZ)||Math.abs(crewXZ[0])>GROUND_CREW_EXTENT_M||Math.abs(crewXZ[1])>GROUND_CREW_EXTENT_M||crewXZ[0]>=-34.70&&Math.hypot(...crewXZ)<65))return null;
 const aligned=offset[0]===0&&offset[1]===0&&heading===0,landed=q.liftM===0&&q.pads===1&&aligned;
 if((q.mode==='landed')!==landed||q.liftM===0&&!landed||!aligned&&(q.liftM<10||q.pads!==0)||q.outside!==(crewXZ!==null)||crewXZ&&(!landed||!hatchOpen||ramp!==1)||!landed&&(hatchOpen||ramp!==0||crewXZ))return null;
 return {version:1,site:'gale',mode:q.mode,liftM:q.liftM,pads:q.pads,outside:q.outside,hatchOpen,ramp,crewXZ:crewXZ?.slice()??null,mapMarks:normalizeGroundMapMarks(q.mapMarks),offsetXZ:offset.slice(),heading,aligning:false,groundPose:{x:q.groundPose.x,z:q.groundPose.z,yaw:0}};
}
export const astraGroundChapter=m=>m?.astraGroundChapter?.version===1?m.astraGroundChapter:null;
export function initializeAstraGroundChapter(m){if(m?.pendingAstraGroundStart!==true||m.startMode!=='astra-bridge'||!m.carrierVisit||m.carrierVisit.mode!=='carrier'||m.vehicleControl?.owner!=='astra-walk')return false;delete m.pendingAstraGroundStart;m.startMode='astra-ground-inspection';m.astraGroundChapter={version:1,site:'gale',mode:'landed',liftM:0,pads:1,outside:false,hatchOpen:false,ramp:0,crewXZ:null,mapMarks:{crew:null,pilot:null},offsetXZ:[0,0],heading:0,aligning:false,groundPose:{x:0,z:0,yaw:0}};return true;}
export const groundLanded=m=>{const q=astraGroundChapter(m);return !!q&&q.liftM===0&&q.pads===1&&q.mode==='landed'&&groundPadAligned(q);};
export const groundCanLift=m=>{const q=astraGroundChapter(m);return !!q&&!q.outside&&!q.crewXZ&&!q.hatchOpen&&q.ramp===0&&(m.carrierVisit?.outerDoorProgress?.dock||0)<=.00001;};
// Read-only bearing of the current verified game pad, in the fictitious
// local game coordinate frame. Inside the existing 1m align radius, show
// the remaining heading correction rather than an unstable bearing to zero.
export function groundPadReturnCue(q){
 if(!q||!vec2(q.offsetXZ)||!finite(q.heading))return null;
 const [x,z]=q.offsetXZ,rangeM=Math.hypot(x,z),headingOnly=rangeM<=GROUND_CHAPTER.alignRadiusM+1e-8;
 const target=headingOnly?0:Math.atan2(z,-x),relative=wrap(target-q.heading),degrees=Math.min(180,Math.round(Math.abs(relative)*180/Math.PI+1e-9));
 const side=degrees<=2?'ahead':degrees===180?'either':relative>0?'left':'right';
 const label=side==='ahead'?(headingOnly?'Heading aligned':'Pad ahead'):side==='either'?(headingOnly?'Heading turn either '+degrees+'°':'Pad behind '+degrees+'°'):(headingOnly?'Heading ':'Pad ')+side+' '+degrees+'°';
 return{rangeM,headingOnly,relative,degrees,side,label};
}
// Both existing game movement limits remain authoritative after a new park.
// The HUD/map read the same local and original-centred distances; no motion.
export function groundFlightLimits(q){
 if(!vec2(q?.offsetXZ)||!finite(q.groundPose?.x)||!finite(q.groundPose?.z))return null;
 const [x,z]=q.offsetXZ,currentM=Math.hypot(x,z),originalM=Math.hypot(x+q.groundPose.x,z+q.groundPose.z);
 const rebased=!!(q.groundPose.x||q.groundPose.z),remainingM=Math.max(0,GROUND_CHAPTER.maxOffsetM-Math.max(currentM,originalM));
 return {currentM,originalM,rebased,remainingM,limiting:Math.abs(currentM-originalM)<1e-8?'both':currentM>originalM?'current':'original'};
}
export const groundCanAlign=m=>{const q=astraGroundChapter(m);return !!q&&groundCanLift(m)&&q.liftM>=10&&q.pads===0&&!groundPadAligned(q)&&Math.hypot(...q.offsetXZ)<=1+1e-8&&Math.abs(q.heading)<=.18+1e-8;};
export function beginGroundPadAlign(m,{authorized=false}={}){const q=astraGroundChapter(m);if(!authorized||!groundCanAlign(m))return false;q.aligning=true;return true;}
export function cancelGroundPadAlign(m){const q=astraGroundChapter(m);if(q)q.aligning=false;}
// Session-only game steering envelope. Integrate the average turn command
// over each fixed step so onset, reversal and release are smooth without
// changing the established maximum yaw rate or accumulating a saved bias.
// Explicit landing, pad alignment, pause and loss of authority reset it.
export function groundTurnCommand(state,wanted,dt){
 if(!state)return wanted; // pure authored chapter steps remain reproducible
 const target=clamp(wanted,-1,1),old=finite(state.rate)?clamp(state.rate,-1,1):0,tau=.045;
 const filtered=target+(old-target)*Math.exp(-dt/tau),next=target===0&&Math.abs(filtered)<.0001?0:filtered;
 state.rate=next;
 // Integrate the linear envelope, including the tiny final settle. Equal
 // opposite taps cancel after settling instead of leaving a steering bias.
 return clamp(target+tau*(old-next)/dt,-1,1);
}
export function stepAstraGroundChapter(m,input,dt,{authorized=false,paceFactor=1,resolveLanding=null,turnState=null}={}){
 const q=astraGroundChapter(m);if(!q||!authorized||!groundCanLift(m)||!finite(dt)||dt<=0||dt>.1||m.player?.healthPercent<=0){if(turnState)turnState.rate=0;return false;}
 const command=finite(input?.forward)?clamp(input.forward,-1,1):0,turn=finite(input?.right)?clamp(input.right,-1,1):0,strafe=finite(input?.strafe)?clamp(input.strafe,-1,1):0,forward=input?.jump===true?1:0,before=q.liftM,[bx,bz]=q.offsetXZ;
 const manual=!!(command||turn||strafe||forward||input?.sprint);if(manual)q.aligning=false;
 const pace=paceFactor>=10?10:1;
 // Explicit held descent over an off-pad location is a landing request.
 // Keep the previous pad/approach untouched until native contact and ramp
 // validation succeeds. Return-to-pad E alignment still takes priority.
 let rebased=false,landingStatus=null;
 if(command<0&&!turn&&!strafe&&!forward&&!q.aligning&&!groundPadAligned(q)&&!groundCanAlign(m)&&before<=10+1e-8&&q.pads===0&&typeof resolveLanding==='function'){
  // Recover the original marked coordinate exactly when descending within
  // its familiar 1m alignment radius, even after another park moved the
  // local chapter frame. Move continuously; never snap world position.
  const absolute=[q.groundPose.x+q.offsetXZ[0],q.groundPose.z+q.offsetXZ[1]],distance=Math.hypot(...absolute);
  if((q.groundPose.x!==0||q.groundPose.z!==0)&&distance>0&&distance<=GROUND_CHAPTER.alignRadiusM+1e-8){
   const k=Math.max(0,1-.6*dt/distance);q.offsetXZ=[absolute[0]*k-q.groundPose.x,absolute[1]*k-q.groundPose.z];landingStatus='align-heading';
  }else if(Math.abs(q.heading)>.001){
   q.heading=wrap(q.heading-Math.sign(q.heading)*Math.min(Math.abs(q.heading),.4*dt));landingStatus='align-heading';
  }else{
   const [ox,oz]=q.offsetXZ,pose={x:q.groundPose.x+ox,z:q.groundPose.z+oz,yaw:0};
   const plan=resolveLanding(pose,before);
   if(plan&&finite(plan.liftM)&&plan.liftM>=4&&plan.liftM<=GROUND_CHAPTER.maxLiftM&&typeof plan.commit==='function'){
    plan.commit();q.groundPose=pose;q.offsetXZ=[0,0];q.heading=0;q.liftM=plan.liftM;q.aligning=false;
    const marks=q.mapMarks||{};q.mapMarks=normalizeGroundMapMarks({pilot:marks.pilot?.map((n,i)=>n-[ox,oz][i]),crew:marks.crew?.map((n,i)=>n-[ox,oz][i])});rebased=true;landingStatus='approved';
   }else landingStatus='blocked';
  }
 }
 const stepStart=q.liftM;let target=q.aligning?before:clamp(q.liftM+command*GROUND_CHAPTER.liftStepMps*(command>0&&before>=10?pace:1)*dt,0,GROUND_CHAPTER.maxLiftM);if(!groundPadAligned(q))target=Math.max(10,target);let boundary=false;
 if(turnState&&(q.aligning||rebased||landingStatus==='align-heading'||before<10||target<10||q.pads!==0||command<0&&!turn))turnState.rate=0;
 if(q.aligning){const d=Math.hypot(...q.offsetXZ),step=.6*dt,angleStep=.3*dt;q.offsetXZ=d<=step?[0,0]:q.offsetXZ.map(x=>x*(1-step/d));q.heading=Math.abs(q.heading)<=angleStep?0:q.heading-Math.sign(q.heading)*angleStep;if(groundPadAligned(q))q.aligning=false;}
 else if(!rebased&&landingStatus!=='align-heading'&&before>=10&&target>=10&&q.pads===0){const eased=command<0&&!turn?0:groundTurnCommand(turnState,turn,dt);q.heading=wrap(q.heading-eased*GROUND_CHAPTER.yawRps*dt);const c=Math.cos(q.heading),s=Math.sin(q.heading),norm=Math.max(1,Math.hypot(forward,strafe)),x=bx+(c*forward*6+s*strafe*3)*pace*dt/norm,z=bz+(-s*forward*6+c*strafe*3)*pace*dt/norm;if(Math.hypot(x,z)<=GROUND_CHAPTER.maxOffsetM&&Math.hypot(x+q.groundPose.x,z+q.groundPose.z)<=GROUND_CHAPTER.maxOffsetM)q.offsetXZ=[x,z];else boundary=true;}
 if(!groundPadAligned(q))target=Math.max(10,target);const wantPads=groundPadAligned(q)&&(target<=GROUND_CHAPTER.clearanceForPadsM||command<0&&target<=GROUND_CHAPTER.clearanceForPadsM+4);
 q.pads=unit(q.pads+(wantPads?1:-1)*dt/GROUND_CHAPTER.padSeconds);if(command<0&&q.pads<1&&groundPadAligned(q))target=Math.max(target,Math.min(before,GROUND_CHAPTER.clearanceForPadsM));
 q.liftM=target;q.mode=q.liftM===0&&q.pads===1&&groundPadAligned(q)?'landed':'lifted';return {deltaM:q.liftM-stepStart,speedGameMps:(q.liftM-stepStart)/dt,horizontalMps:rebased?0:Math.hypot(q.offsetXZ[0]-bx,q.offsetXZ[1]-bz)/dt,landingStatus,landed:groundLanded(m),pads:q.pads,boundary,aligning:q.aligning,returnRequired:!groundPadAligned(q)&&command<0&&target===10};}
