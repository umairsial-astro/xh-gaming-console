// A presentation warning at the existing fictional Astra scene guard. This is
// not an atmosphere prediction, real altitude limit, spacecraft hazard model,
// or guidance for real flight. The warning never alters vehicle controls.
import {BODIES} from './cosmos-data-v160.mjs';
import {gameBodyCenter} from './game-celestial-reference-v177.mjs';
import {astraGroundChapter} from './astra-ground-chapter-v226.mjs';
export const ASTRA_GAME_EDGE=Object.freeze({enterGameM:125000,clearGameM:126000});
export function updateAstraGameWarning(q){if(!q||!Number.isFinite(q.positionM?.[1]))return false;const altitude=q.positionM[1];q.atmosphereWarning=q.atmosphereWarning===true?altitude<ASTRA_GAME_EDGE.clearGameM:altitude<=ASTRA_GAME_EDGE.enterGameM;return q.atmosphereWarning;}
// This display warning belongs only to the original fictional local Mars
// staging scene. The shared celestial game world can be elsewhere even while
// the old carrier-local pose still stores its original altitude. Never apply
// that local guard to an engaged route or another destination. The 200 km
// buffer is solely a UI scene-neighborhood test around the game start pose;
// it does not model Mars's atmosphere or any real vehicle constraint.
const mars=BODIES.find(b=>b.id==='mars');
export function localMarsGuardContext(m,now=Date.now()){
 // The optional measured ground chapter is an independent local game
 // inspection, not the older orbital staging scene. Its legacy pilot
 // pose retains an orbital altitude that must not light an active warning.
 if(astraGroundChapter(m))return false;
 const f=m?.astraNavigation;
 if(!f)return true; // legacy local-only mission
 if(f.route||f.target!=='mars'||(f.lock&&f.lock!=='mars'))return false;
 if(!Array.isArray(f.position)||f.position.length!==3||!f.position.every(Number.isFinite))return false;
 const c=gameBodyCenter(f,'mars',now),range=Math.hypot(...f.position.map((v,i)=>v-c[i]));
 return Math.abs(range-3.8*mars.radiusKm)<=200;
}
export function gameAtmosphereWarning(m,now=Date.now()){const q=m?.astraFlight;if(!q?.active||m?.vehicleControl?.owner!=='astra-pilot'||m?.planetExpedition||!Number.isFinite(q.positionM?.[1])||!localMarsGuardContext(m,now))return null;const active=q.atmosphereWarning===true?q.positionM[1]<ASTRA_GAME_EDGE.clearGameM:q.positionM[1]<=ASTRA_GAME_EDGE.enterGameM;if(!active)return null;return {kind:'astra-atmosphere-edge',active:true,label:'GAME ATMOSPHERE EDGE',altitudeGameM:q.positionM[1],enterGameM:ASTRA_GAME_EDGE.enterGameM,clearGameM:ASTRA_GAME_EDGE.clearGameM,message:'Astra is close to the original Mars game scene manual control floor. This is a fictional scene guard, not a real atmosphere or re-entry prediction.'};}
