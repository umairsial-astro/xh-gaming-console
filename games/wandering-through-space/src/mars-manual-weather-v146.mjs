import {conditionsAt} from './atmosphere-survival-mars-v119.mjs';
// Existing simulated local Mars weather, not live atmosphere observations.
// Distances in game metres; use the actual weather visibility coefficient,
// never the initial scene's .0055 placeholder. The gradual 3.2km visual
// aerosol path falloff is a game rendering approximation, not a measured profile.
export function manualWeatherFog(elapsed,position,clearanceM,cameraMode='third-person',geo=null){
 const agl=Math.max(0,Number(clearanceM)||0),p=Array.isArray(position)?position:[0,0,0],wx=conditionsAt(elapsed,p,agl,geo);
 const density=Math.max(0,wx.fogDensity)*Math.exp(-Math.max(0,agl-170)/3200);
 return {weather:wx,densityPerM:density,densityRender:density*(cameraMode==='first-person'?1:1000),visibilityM:density>0?Math.sqrt(-Math.log(.02))/density:Infinity};
}
export function manualFogTransmittance(densityPerM,pathM){return Math.exp(-Math.pow(Math.max(0,densityPerM)*Math.max(0,pathM),2));}
