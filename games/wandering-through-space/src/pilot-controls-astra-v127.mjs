import {hideLegacyCockpit} from './astra-cockpit-art-v127.mjs';
import * as legacy from './pilot-controls-v124.mjs';
import {ensureNativeCockpit,updateNativeCockpit,poseNativePilot} from './astra-cockpit-pilot-v127.mjs';
export const PILOT_SEAT=legacy.PILOT_SEAT;
export function installPilotControls(cabin){
 if(cabin?.userData?.interior?.kind!=='ship')return null;
 if(typeof Image==='undefined'){const old=legacy.installPilotControls(cabin);if(!cabin.userData.nativeAstraCockpit)ensureNativeCockpit(cabin,cabin.userData.nativeCockpitOptions||{software:true,quality:'low'});return cabin.userData.nativeAstraCockpit||old;}
 if(cabin.userData.nativeAstraCockpit)return cabin.userData.nativeAstraCockpit;
 if(!cabin.userData.nativeLegacyHidden){hideLegacyCockpit(cabin,{});cabin.userData.nativeLegacyHidden=true;}
 ensureNativeCockpit(cabin,cabin.userData.nativeCockpitOptions||{software:true,quality:'low'});
 return null;
}
export function updatePilotControls(cabin,input={},travel=false,active=false,dt=.033,occupied=active){const rec=cabin?.userData.nativeAstraCockpit;if(rec){updateNativeCockpit(rec,input,{travel,active,dt,occupied});return rec;}return typeof Image==='undefined'?legacy.updatePilotControls(cabin,input,travel,active,dt,occupied):null;}
export function posePilotActor(actor,cabin,input={},options={}){installPilotControls(cabin);const rec=cabin?.userData.nativeAstraCockpit;return rec?poseNativePilot(actor,cabin,rec,input,options):typeof Image==='undefined'?legacy.posePilotActor(actor,cabin,input,options):false;}
