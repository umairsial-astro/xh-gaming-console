// Deliberately local fictional game movement on the measured source mesh.
import {STANCES,normalizeStance,wrapYaw} from './stance-v096.mjs';
import {canWalkCarrier} from './carrier-state-v124-dock.mjs';
import {astraLandingRampFloor,astraLandingRampContains} from './astra-landing-ramp-v226.mjs';
import {astraGroundChapter,groundLanded,GROUND_CREW_EXTENT_M} from './astra-ground-chapter-v226.mjs';
export function groundPortalAt(m){const s=m?.carrierVisit,q=astraGroundChapter(m);return !!q&&groundLanded(m)&&!q.crewXZ&&s?.mode==='carrier'&&Math.abs(s.x+34.70)<=.5&&Math.abs(s.z+4.5)<=.60;}
export function groundHatchReady(m){const q=astraGroundChapter(m);return !!q&&groundLanded(m)&&q.hatchOpen&&q.ramp===1&&m.carrierVisit?.outerDoorProgress?.dock>=.99999;}
export function groundPilotSafe(m){const q=astraGroundChapter(m);return !q||(!q.crewXZ&&!q.outside&&!q.hatchOpen&&q.ramp===0&&(m.carrierVisit?.outerDoorProgress?.dock||0)<=.00001);}
export function toggleGroundHatch(m){const q=astraGroundChapter(m);if(!groundPortalAt(m)||m.astraFlight?.active||!q)return false;q.hatchOpen=!q.hatchOpen;return true;}
export function updateGroundHatch(m,dt){const q=astraGroundChapter(m),s=m.carrierVisit;if(!q||!s)return;const want=groundLanded(m)&&(q.hatchOpen||q.ramp>0||!!q.crewXZ);s.groundAftOpen=!!want;if(!groundLanded(m))return;if(q.hatchOpen&&s.outerDoorProgress?.dock>=.99999)q.ramp=Math.min(1,q.ramp+dt/.9);else if(!q.hatchOpen&&!q.crewXZ)q.ramp=Math.max(0,q.ramp-dt/.9);}
export function groundCrewSurface(m,rec,spec,x,z){
 if(!rec||!spec||!Number.isFinite(x+z)||Math.abs(x)>GROUND_CREW_EXTENT_M||Math.abs(z)>GROUND_CREW_EXTENT_M)return null;
 const s=m.carrierVisit,q=astraGroundChapter(m),portal=x>=spec.upperX&&x<=spec.upperX+.55&&Math.abs(z-spec.centerZ)<=spec.halfWidth-.27+1e-8;
 if(x>=spec.upperX&&(!q?.crewXZ||portal)&&canWalkCarrier(s,x,z))return {kind:'interior',y:0};
 if(astraLandingRampContains(spec,x,z,.27))return {kind:'ramp',y:astraLandingRampFloor(spec,x,z)};
 // Actual measured source terrain perimeter outside conservative rendered
 // hull footprint. Rear approach and bounded 65m-radius viewing ring only.
 if(x<=spec.lowerX||Math.hypot(x,z)>=65){const y=rec.field.heightAt(rec.park.x+x,rec.park.z+z);if(Number.isFinite(y))return {kind:'terrain',y:y-rec.park.y};}
 return null;
}
export function groundCrewFloor(m,rec,spec,x,z){return groundCrewSurface(m,rec,spec,x,z)?.y??NaN;}
export function groundCrewPose(m,rec,spec){const q=astraGroundChapter(m),p=q?.crewXZ;if(!p)return null;const surface=groundCrewSurface(m,rec,spec,...p);return surface&&Number.isFinite(surface.y)?{x:p[0],z:p[1],y:surface.y,kind:surface.kind}:null;}
export function groundCrewMotion(m,input,dt,rec,spec){
 const q=astraGroundChapter(m),s=m.carrierVisit;if(!q||!groundHatchReady(m)||!(q.crewXZ||groundPortalAt(m))||!Number.isFinite(dt)||dt<=0||dt>.1)return {distance:0};const from=q.crewXZ||[s.x,s.z],stance=STANCES[normalizeStance(m.player.stance)],clamp=n=>Math.max(-1,Math.min(1,Number.isFinite(n)?n:0)),f=clamp(input.forward),r=clamp(input.right),k=1.45*stance.speed*dt/Math.max(1,Math.hypot(f,r)),dx=(r*Math.cos(s.yaw)-f*Math.sin(s.yaw))*k,dz=(-f*Math.cos(s.yaw)-r*Math.sin(s.yaw))*k,p=from.slice();
 for(const [i,d]of [[0,dx],[1,dz]]){const prev=groundCrewFloor(m,rec,spec,...p),n=p.slice();n[i]+=d;const y=groundCrewFloor(m,rec,spec,...n);if(Number.isFinite(y)&&Number.isFinite(prev)&&Math.abs(y-prev)<.45)p[i]=n[i];}
 const distance=Math.hypot(p[0]-from[0],p[1]-from[1]);if(distance>0)m.player.bodyYawRad=wrapYaw(Math.atan2(from[0]-p[0],from[1]-p[1]));m.player.yawRad=s.yaw;m.player.pitchRad=s.pitch;const location=groundCrewSurface(m,rec,spec,...p);if(location?.kind==='interior'){s.x=p[0];s.z=p[1];q.crewXZ=null;q.outside=false;}else if(location){q.crewXZ=p;q.outside=true;}return {distance,surfaceKind:location?.kind??null,rampDeltaX:location?.kind==='ramp'?p[0]-from[0]:0,pose:[...p,groundCrewFloor(m,rec,spec,...p)]};
}
