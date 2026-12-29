// Original Astra authored contact cadence: full two-step clip cycle distance.
// A shared game-animation scale, not a real human physiology claim.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const standWalkStrideM=speed=>clamp(.84+.32*Math.max(0,Number(speed)||0),.90,1.34);
export function sourceMotionCycleM({stance='stand',speed=0,sprint=false,climbing=false}={}){
 return climbing?.5067:stance==='prone'?.62:stance==='crouch'?.51:sprint?1.76:standWalkStrideM(speed);
}
// Audio source step uses accepted simulated movement, not a previous visible
// skeleton sample. First-person and graphics/visibility modes can skip skinning
// entirely without changing cadence. Existing crawl has no ankle contacts;
// leave legacy crawl acoustics and non-avatar routes outside this adaptation.
export function acceptedSourceCadence(m,opts={},sourceReady=false,climbing=false){
 const p=m?.player,s=m?.surface,c=m?.carrierVisit,stance=p?.stance,speed=Number(opts.speed);
 if(!sourceReady||opts.paused||m?.planetExpedition||!(p?.healthPercent>0)||!Number.isFinite(speed)||speed<=.15||!['stand','crouch'].includes(stance)||!s)return {};
 let sprint=false;
 if(c){
  if(c.seated||!['carrier','ship-cabin'].includes(c.mode)||!(opts.deckTravelM>0))return {};
  // Same accepted carrier pace even with Shift held. This keeps the
  // actual source foot cues aligned with the visual walk contact cycle.
  sprint=false;
 }else{
  if(m.spaceTravel||s.flight?.piloting||s.flight?.preparing||s.rover?.driving||opts.flying||opts.driving)return {};
  if(s.interior){if(!['hab','ship'].includes(s.interior.kind)||!(opts.deckTravelM>0))return {};}
  else{if(!opts.grounded)return {};sprint=stance==='stand'&&opts.sprint===true;}
 }
 const cycle=sourceMotionCycleM({stance,speed,sprint,climbing});
 return {sourceCadence:true,sourceStepM:cycle*.5,sourceSprint:!climbing&&sprint};
}
