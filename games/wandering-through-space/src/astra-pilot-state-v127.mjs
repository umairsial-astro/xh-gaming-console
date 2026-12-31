import {release as releaseCourse} from "./navigation-flight-v160.mjs";
import {marsSolarAt,marsSolarContext} from './mars-solar-context-v147.mjs';
import {updateAstraGameWarning} from './astra-game-warning-v157.mjs';
import {SOLAR_DAY_SECONDS} from './planet-solar-time-v147.mjs';
// Fictional browser-game carrier controls only. No real propulsion, trajectory or spacecraft operation model.
export const ASTRA=Object.freeze({initial:[0,120300,2000],approachOffsetM:70,extentM:78000,minAltitudeM:120200,maxAltitudeM:179800,cruiseGameMps:200,boostGameMps:800,precisionGameMps:18,verticalGameMps:140,exitSpeedGameMps:12});
const finite=(x,d=0)=>Number.isFinite(x)?x:d,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),wrap=x=>((x+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;
const speedFactor=v=>Math.round(clamp(finite(v,1),1,10));
const vec=(v,d)=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)?v.slice():d.slice(),anchor=m=>[finite(m.spaceTravel?.anchor?.x),finite(m.spaceTravel?.anchor?.z)];
export function astraPosition(m){const q=m?.astraFlight,a=anchor(m);if(q?.version!==1)return ASTRA.initial.slice();const p=vec(q.positionM,ASTRA.initial),origin=Array.isArray(q.anchorXZ)&&q.anchorXZ.length===2&&q.anchorXZ.every(Number.isFinite)?q.anchorXZ:a;return[p[0]+origin[0]-a[0],p[1],p[2]+origin[1]-a[1]];}
export function astraApproach(m){const p=astraPosition(m),yaw=finite(m.astraFlight?.yaw);return[p[0]-ASTRA.approachOffsetM*Math.cos(yaw),p[1],p[2]+ASTRA.approachOffsetM*Math.sin(yaw)];}
export function restoreAstraFlight(m,{park=false}={}){const old=m?.astraFlight;if(!old||old.version!==1){if(old)delete m.astraFlight;return null;}const p=vec(old.positionM,ASTRA.initial),a=Array.isArray(old.anchorXZ)&&old.anchorXZ.length===2&&old.anchorXZ.every(Number.isFinite)?old.anchorXZ.slice():anchor(m),v=vec(old.velocityGameMps,[0,0,0]),factor=speedFactor(old.speedScale);return m.astraFlight={version:1,active:!park&&old.active===true,anchorXZ:a,positionM:Array.isArray(m.astraNavigation?.position)&&m.astraNavigation.position.every(Number.isFinite)?p:[clamp(p[0],-ASTRA.extentM,ASTRA.extentM),clamp(p[1],ASTRA.minAltitudeM,ASTRA.maxAltitudeM),clamp(p[2],-ASTRA.extentM,ASTRA.extentM)],velocityGameMps:park?[0,0,0]:v.map((n,i)=>clamp(n,i===1?-ASTRA.verticalGameMps:-ASTRA.boostGameMps*factor,i===1?ASTRA.verticalGameMps:ASTRA.boostGameMps*factor)),yaw:wrap(finite(old.yaw)),yawRate:park?0:clamp(finite(old.yawRate),-.5,.5),pitch:clamp(finite(old.pitch),-.24,.24),bank:clamp(finite(old.bank),-.25,.25),cameraYaw:wrap(finite(old.cameraYaw,-Math.PI/2)),cameraElevation:clamp(finite(old.cameraElevation,.35),-1.45,1.45),lookYaw:clamp(finite(old.lookYaw),-2.3,2.3),lookPitch:clamp(finite(old.lookPitch),-1.1,1.1),energyPercent:clamp(finite(old.energyPercent,100),0,100),precision:old.precision===true,boost:false,speedScale:factor,cruiseHold:false,atmosphereWarning:false};}
export function beginAstraPilot(m){let q=restoreAstraFlight(m);if(!q)q=m.astraFlight={version:1,active:false,anchorXZ:anchor(m),positionM:ASTRA.initial.slice(),velocityGameMps:[0,0,0],yaw:0,yawRate:0,pitch:0,bank:0,cameraYaw:-Math.PI/2,cameraElevation:.35,lookYaw:0,lookPitch:-.34,energyPercent:100,precision:false,boost:false,speedScale:1,cruiseHold:false,atmosphereWarning:false};if(q.active)return false;q.active=true;q.velocityGameMps=[0,0,0];q.yawRate=0;q.cruiseHold=false;updateAstraGameWarning(q);return true;}
export const isAstraPilot=m=>m?.astraFlight?.version===1&&m.astraFlight.active===true;
export function stopAstraPilot(m){if(!isAstraPilot(m)||Math.hypot(...m.astraFlight.velocityGameMps)*astraDriveGear(m)>ASTRA.exitSpeedGameMps)return false;m.astraFlight.active=false;driveGears.delete(m.astraFlight);m.astraFlight.velocityGameMps=[0,0,0];m.astraFlight.yawRate=0;m.astraFlight.boost=false;m.astraFlight.cruiseHold=false;return true;}
export function astraStatus(m){const q=m?.astraFlight;if(!q)return null;return{positionM:astraPosition(m),approachM:astraApproach(m),speedGameMps:Math.hypot(...q.velocityGameMps),yaw:q.yaw,pitch:q.pitch,bank:q.bank,energyPercent:q.energyPercent,precision:q.precision,boost:q.boost,active:q.active,speedScale:speedFactor(q.speedScale),cruiseHold:q.cruiseHold===true};}
export function lookAstra(m,dx,dy,exterior){if(!isAstraPilot(m))return false;const q=m.astraFlight;if(exterior){q.cameraYaw=wrap(q.cameraYaw+dx);q.cameraElevation=clamp(q.cameraElevation+dy,-1.45,1.45);}else{q.lookYaw=clamp(q.lookYaw+dx,-2.3,2.3);q.lookPitch=clamp(q.lookPitch+dy,-1.1,1.1);}return true;}
export function toggleAstraPrecision(m){if(!isAstraPilot(m))return false;m.astraFlight.precision=!m.astraFlight.precision;if(m.astraFlight.precision&&(travelFactors.has(astraManualPace(m))||astraDriveGear(m)>1)){clearAstraManualTravel(m);m.astraFlight.velocityGameMps=[0,0,0];m.astraFlight.cruiseHold=false;m.astraFlight.boost=false;}return m.astraFlight.precision;}
// Optional, explicitly selected fictional game distance compression. Never
// serialized or treated as a spacecraft speed. Local model motion stays normal.
const manualTravelPaces=new WeakMap(),travelFactors=new Map([['travel1000',1000],['travel100000',100000]]);
// Separate game-only omnidirectional drive gear: exact tenfold steps, no
// physical speed claim or save-schema change. The original throttle and
// horizontal-only travel compression remain available, never compounded.
const driveGears=new WeakMap();
export const ASTRA_DRIVE_MAX=100000;
export const astraDriveGear=m=>m?.astraFlight?(driveGears.get(m.astraFlight)||1):1;
export function changeAstraDriveGear(m,direction,{ground=false}={}){
 if(!isAstraPilot(m)||![-1,1].includes(direction)||!ground&&m.astraNavigation?.route)return false;
 const q=m.astraFlight,old=astraDriveGear(m),max=ground?10:ASTRA_DRIVE_MAX,next=clamp(old*(direction>0?10:.1),1,max);
 if(next===old)return false;
 if(travelFactors.has(astraManualPace(m))){manualTravelPaces.delete(q);q.velocityGameMps=[0,0,0];q.cruiseHold=false;q.boost=false;}
 else if(!ground){q.velocityGameMps=q.velocityGameMps.map(v=>v*old/next);}
 // Changing gear is not translation; continuously integrated velocity
 // ramps toward the selected rate using the existing fixed-step easing.
 q.precision=false;if(next===1)driveGears.delete(q);else driveGears.set(q,next);return next;
}

export function astraManualPace(m){const q=m?.astraFlight;return q?(manualTravelPaces.get(q)||String(speedFactor(q.speedScale))):'1';}
export function astraManualTravelFactor(m){return m?.astraFlight?.precision?1:travelFactors.get(astraManualPace(m))||1;}
export function clearAstraManualTravel(m){if(m?.astraFlight){manualTravelPaces.delete(m.astraFlight);driveGears.delete(m.astraFlight);}}
export function selectAstraManualPace(m,value){
 if(!isAstraPilot(m)||m.astraNavigation?.route)return false;
 const q=m.astraFlight,key=String(value);
 if(!travelFactors.has(key)&&!/^([1-9]|10)$/.test(key))return false;
 const old=astraManualPace(m),gear=astraDriveGear(m);if(old===key&&gear===1)return true;if(gear>1){driveGears.delete(q);q.velocityGameMps=[0,0,0];q.cruiseHold=false;q.boost=false;}
 if(travelFactors.has(key)){q.precision=false;manualTravelPaces.set(q,key);}else{clearAstraManualTravel(m);setAstraSpeedScale(m,Number(key));}
 // No spontaneous displacement or residual compressed movement on mode change.
 if(travelFactors.has(old)||travelFactors.has(key)){q.velocityGameMps=[0,0,0];q.cruiseHold=false;q.boost=false;}
 return true;
}
export function setAstraSpeedScale(m,value){if(!isAstraPilot(m))return false;m.astraFlight.speedScale=speedFactor(value);return true;}
export function setAstraCruiseHold(m,enabled){const q=m?.astraFlight;if(!q)return false;if(!enabled){q.cruiseHold=false;return true;}if(!isAstraPilot(m)||q.energyPercent<=0)return false;if(m.astraNavigation?.lock||m.astraNavigation?.route)releaseCourse(m.astraNavigation);q.cruiseHold=true;return true;}
export function stepAstraPilot(m,input={},dt){if(!isAstraPilot(m)||!(dt>0&&dt<=.1)||m.player.healthPercent<=0)return false;const q=m.astraFlight,active=q.energyPercent>0,turn=active?clamp(finite(input.right),-1,1):0,vertical=active?clamp(finite(input.forward),-1,1):0,boost=active&&!!input.sprint,factor=speedFactor(q.speedScale);if(!active||Math.abs(turn)+Math.abs(vertical)>.001||input.jump||input.sprint)q.cruiseHold=false;const thrust=active&&(input.jump||boost||q.cruiseHold===true),speed=thrust?(boost?ASTRA.boostGameMps*factor:q.precision?ASTRA.precisionGameMps:ASTRA.cruiseGameMps*factor):0;
 q.boost=boost;q.yawRate+=(-turn*.5-q.yawRate)*(1-Math.exp(-dt*2.6));if(active)q.yaw=wrap(q.yaw+q.yawRate*dt);q.bank+=(clamp(-q.yawRate*.4,-.25,.25)-q.bank)*(1-Math.exp(-dt*2.8));q.pitch+=(vertical*.22-q.pitch)*(1-Math.exp(-dt*2.8));const target=[Math.cos(q.yaw)*speed,vertical*(q.precision?ASTRA.precisionGameMps:ASTRA.verticalGameMps),-Math.sin(q.yaw)*speed],old=q.positionM.slice(),k=active?1-Math.exp(-dt*3):0;for(let i=0;i<3;i++){q.velocityGameMps[i]+=(target[i]-q.velocityGameMps[i])*k;q.positionM[i]+=q.velocityGameMps[i]*dt;}
 // Fictional game-region guard. Carrier cannot descend into the local Surveyor terrain-only scene.
 const currentAnchor=anchor(m),ox=q.anchorXZ[0]-currentAnchor[0],oz=q.anchorXZ[1]-currentAnchor[1],requestedX=q.positionM[0],requestedZ=q.positionM[2];if(!Array.isArray(m.astraNavigation?.position)){q.positionM[0]=clamp(q.positionM[0],-ASTRA.extentM-ox,ASTRA.extentM-ox);q.positionM[1]=clamp(q.positionM[1],ASTRA.minAltitudeM,ASTRA.maxAltitudeM);q.positionM[2]=clamp(q.positionM[2],-ASTRA.extentM-oz,ASTRA.extentM-oz);}for(let i=0;i<3;i++)q.velocityGameMps[i]=(q.positionM[i]-old[i])/dt;q.solarRate=.032*Math.max(0,marsSolarAt(m.elapsedSimulationSeconds,marsSolarContext(m)).direction.y);q.energyPercent=clamp(q.energyPercent+q.solarRate*dt-dt*(.008+(thrust?.035*(q.precision&&!boost?1:factor):0)+(boost?.06*factor:0)+Math.abs(vertical)*.025),0,100);if(q.energyPercent<=0||q.cruiseHold&&(Math.abs(requestedX-q.positionM[0])>1e-9||Math.abs(requestedZ-q.positionM[2])>1e-9))q.cruiseHold=false;updateAstraGameWarning(q);
 // Docked Surveyor stays attached in the same game frame; original surface return anchor unchanged.
 if(m.manualSpace){m.manualSpace.positionM=astraApproach(m);m.manualSpace.velocityGameMps=[0,0,0];m.spaceTravel.altitudeM=m.manualSpace.positionM[1];}m.elapsedSimulationSeconds+=dt*30;m.solIndex=1+Math.floor(m.elapsedSimulationSeconds/SOLAR_DAY_SECONDS.mars);return true;}
