// Explicit fictional game-world boost. A displayable target one km/s below
// the speed of light is a gameplay setting, not a real spacecraft model.
// The existing swept game boundary owns accepted motion; no terrain flight,
// route, saved state, local hull geometry or source navigation is rewritten.
export const ASTRA_LIGHT_BOOST_KMS=299791.458;
const session=new WeakMap(),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function clearAstraLightDrive(m){if(m?.astraNavigation)session.delete(m.astraNavigation);}
export function astraLightDriveStatus(m){return m?.astraNavigation?session.get(m.astraNavigation)||null:null;}
export function scaleAstraLightDrive(m,delta,dt,{requested=false,enabled=false,translation=false,limit=ASTRA_LIGHT_BOOST_KMS}={}){
 const f=m?.astraNavigation,q=m?.astraFlight;if(!f||!q||!enabled||!Number.isFinite(dt)||dt<=0||dt>.1||f.route||m.astraGroundChapter){clearAstraLightDrive(m);return 1;}
 const old=session.get(f),base=delta.length()/dt;
 if(!requested&&!old)return 1;
 if(!(base>1e-12)||!Number.isFinite(base)||!(q.energyPercent>0)){clearAstraLightDrive(m);return 1;}
 const ceiling=clamp(limit,0,ASTRA_LIGHT_BOOST_KMS),current=clamp(old?.rate??Math.hypot(...f.velocity),0,ASTRA_LIGHT_BOOST_KMS),target=requested?ceiling:translation?Math.min(ceiling,base):0,k=1-Math.exp(-dt*(requested?4.5:14));
 let rate=Math.min(ceiling,current+(target-current)*k);
 if(requested&&target-rate<1)rate=target;
 if(!requested&&Math.abs(rate-target)<=Math.max(.01,target*.0001)&&(translation?base<=ceiling+.01:base<.01)){clearAstraLightDrive(m);return 1;}
 const factor=rate/base;delta.multiplyScalar(factor);
 session.set(f,{rate,requested,limited:ceiling<ASTRA_LIGHT_BOOST_KMS-1,accepted:0,strength:0});return factor;
}
export function acceptAstraLightDrive(m,speedKms,{blocked=false}={}){
 const f=m?.astraNavigation,rec=f&&session.get(f);if(!rec)return;
 if(blocked||!Number.isFinite(speedKms)||speedKms<=0||f.lock||f.route){clearAstraLightDrive(m);return;}
 rec.accepted=speedKms;rec.strength=Math.sqrt(clamp(speedKms/ASTRA_LIGHT_BOOST_KMS,0,1));
}
