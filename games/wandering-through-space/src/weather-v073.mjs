// Hypothetical weather for the unknown world, deterministic from simulation time.
// This is a fictional thin rocky-world atmosphere, not observed Mars or exoplanet data.
import {ENV} from './surface-physics-v07.mjs';
import {solarAt} from './environment-v05.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function conditionsAt(seconds){
 const t=Number.isFinite(seconds)?Math.max(0,seconds):0,sol=t/ENV.solarDaySeconds,sun=solarAt(t);
 const dust=clamp(.11+.18*Math.sin(sol*2*Math.PI*1.34-.7)+.61*Math.max(0,Math.sin(sol*2*Math.PI*.44-.9))**4,0,.94);
 const wind=2.2+9.8*dust+1.6*(.5+.5*Math.sin(sol*9.1+.5)),bearing=(Math.round(128+70*Math.sin(sol*3.2)+24*Math.sin(sol*11.3))+360)%360;
 const temperatureK=ENV.temperatureK-15+24*sun.day-9*dust,pressurePa=ENV.pressurePa*(1+.022*Math.sin(sol*2*Math.PI-.6));
 // Visibility is an illustrative extinction range in the game scene: no fabricated observations.
 const fogDensity=.0045+.025*dust*dust+.003*(1-sun.day);
 return {temperatureK,pressurePa,windMps:wind,bearing,dust,fogDensity,visibilityM:Math.round(Math.sqrt(-Math.log(.02))/fogDensity),weather:dust>.58?'Dust storm':dust>.25?'Blowing dust':'Clear / thin haze',solarDaySeconds:ENV.solarDaySeconds,gravityMps2:ENV.gravityMps2,radiusM:ENV.radiusM};
}
export function applyWeather(scene,conditions){
 if(!scene?.fog||!conditions)return;
 scene.fog.density=conditions.fogDensity;
 const rig=scene.userData.solarRig,sky=scene.userData.sky;
 if(rig&&sky){const dust=conditions.dust;rig.key.intensity=3.15*sky.day*(1-.54*dust);rig.hemi.intensity=.13+1.07*sky.day*(1-.23*dust);}
}
