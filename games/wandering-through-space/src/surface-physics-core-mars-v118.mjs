import {heritageBlocked} from './mars-heritage-state-v136.mjs';
import {activeGroundFrame,remoteSourceHeight,homeLocationInActive} from './mars-ground-frame-v134.mjs';
import {GALE_SITE,measuredGaleHeight} from './gale-measured-terrain-v118.mjs';
import {ATMOSPHERE} from './atmosphere-survival-mars-v119.mjs';
import {geologyBlocked,configureGeologyField} from './astra-geology-layout-v127.mjs';
import {habExternalBlocked,habExteriorExit,habTerrainGrade,habAccessLane,habOuterOpen} from './astra-habitat-v110.mjs';
import {recordImpact} from './atmosphere-survival-mars-v119.mjs';
import {initAccess,accessReady,stairLane,stairHeight,accessLocal,accessWorld,ACCESS} from './ship-access-v100.mjs';
import {REGION_PLAYABLE as REGION,expandedGaleHeight} from './gale-wide-height-v126.mjs';
// Local Mars source geometry, rounded Gale representative site; survival remains game simulation.
export const ENV=Object.freeze({id:'mars',legacyWorldId:'unknown-world-01',gravityMps2:ATMOSPHERE.gravityMps2,temperatureK:ATMOSPHERE.referenceTemperatureK,pressurePa:ATMOSPHERE.referencePressurePa,solarDaySeconds:ATMOSPHERE.solarDaySeconds,radiusM:ATMOSPHERE.radiusM,playClockRate:ATMOSPHERE.playClockRate,oxygenEVASeconds:6*3600,extentM:REGION.extentM,terrainSegments:REGION.segments,terrainSource:'USGS Gale local 2/12m + NASA MOLA 128ppd Gale and 32ppd continental',site:GALE_SITE});
const homeSite=(x,z,r,name)=>Object.freeze({get x(){return homeLocationInActive(x,z).x;},get z(){return homeLocationInActive(x,z).z;},r,name});
const HOME_HAB=Object.freeze({x:13,z:-12});
export const GALE_HOME_HAB_APPROACH=Object.freeze(habExteriorExit(HOME_HAB));
export const SITES=Object.freeze({ship:homeSite(-2,-12,6.8,'Surveyor'),rover:homeSite(-10,-3,3.24,'Rover'),kit:homeSite(4,-6,.7,'Supply crate'),hab:homeSite(HOME_HAB.x,HOME_HAB.z,3.8,'Habitat deployment site')});
export const ROVER=Object.freeze({radiusM:3.24,visualWidthM:3.520,visualLengthM:4.846,visualHeightM:2.998,maxSpeedMps:2.70,reverseMps:1.2,cabinReserveSeconds:6*3600});
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const f=(v,d)=>typeof v==='number'&&Number.isFinite(v)?v:d;
const wrap=a=>((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
export function shipSite(m){const f=m.surface?.flight;return {...SITES.ship,x:Number.isFinite(f?.x)?f.x:SITES.ship.x,z:Number.isFinite(f?.z)?f.z:SITES.ship.z,yaw:Number.isFinite(f?.heading)?f.heading:.14};}
export function shipLocal(site,x,z){const dx=x-site.x,dz=z-site.z,c=Math.cos(site.yaw),a=Math.sin(site.yaw);return [dx*c-dz*a,dx*a+dz*c];}
export function shipBlocked(site,x,z,pad=.28){const [lx,lz]=shipLocal(site,x,z);return (lx/(3.16+pad))**2+(lz/(6.67+pad))**2<1;}
export function roverSite(m){const r=m.surface?.rover;if(activeGroundFrame()){const p=homeLocationInActive(r?.x??-10,r?.z??-3);return {...SITES.rover,x:p.x,z:p.z};}return {...SITES.rover,x:r?.x??SITES.rover.x,z:r?.z??SITES.rover.z};}
export function roverState(m){return m.surface.rover;}
function canRoverMove(m,x,z){
 if(heritageBlocked(m,x,z,ROVER.radiusM+.3,m.surface.rover?.x,m.surface.rover?.z))return false;
 if(geologyBlocked(x,z,ROVER.radiusM+.3,m.surface.rover?.x,m.surface.rover?.z))return false;
 if(Math.abs(x)>L-ROVER.radiusM-.5||Math.abs(z)>L-ROVER.radiusM-.5)return false;
 for(const [id,base] of Object.entries(SITES)){const o=id==='ship'?shipSite(m):base;if(id==='rover'||id==='ship'&&m.surface?.flight?.altitudeM>8||id==='kit'&&m.surface.kitRecovered||id==='hab'&&!m.surface.habDeployed)continue;if(id==='hab'?habExternalBlocked(o,x,z,ROVER.radiusM+.30):Math.hypot(x-o.x,z-o.z)<ROVER.radiusM+o.r+.30)return false;}
 return true;
}
function normalizeRover(m){
 const s=m.surface,value=s.rover&&typeof s.rover==='object'?s.rover:{};
 const r={x:f(value.x,SITES.rover.x),z:f(value.z,SITES.rover.z),yawRad:wrap(f(value.yawRad,.45)),speedMps:0,chargePercent:clamp(f(value.chargePercent,100),0,100),cabinReserveSeconds:clamp(f(value.cabinReserveSeconds,ROVER.cabinReserveSeconds),0,ROVER.cabinReserveSeconds),driving:value.driving===true,wheelTravelM:f(value.wheelTravelM,0),steerRad:clamp(f(value.steerRad,0),-.48,.48),tracks:Array.isArray(value.tracks)?value.tracks.filter(t=>t&&Number.isFinite(t.x)&&Number.isFinite(t.z)&&Number.isFinite(t.yawRad)&&Math.abs(t.x)<=L&&Math.abs(t.z)<=L).slice(-180).map(t=>({x:t.x,z:t.z,yawRad:wrap(t.yawRad)})):[]};
 if(activeGroundFrame())r.driving=false;else if(!canRoverMove(m,r.x,r.z)){r.x=SITES.rover.x;r.z=SITES.rover.z;r.yawRad=.45;}
 s.rover=r;return r;
}
export function rawTerrain(x,z){
 // Existing physical playfield remains inside complete USGS context coverage.
 // The only local grading is the explicitly game-built level habitat foundation.
 const frame=activeGroundFrame();if(frame)return remoteSourceHeight(frame,x,z,expandedGaleHeight);const y=expandedGaleHeight(x,z);if(y===null)return NaN;
 return habTerrainGrade(SITES.hab,x,z,y);
}
const L=ENV.extentM,N=ENV.terrainSegments,DX=2*L/N;
export function terrainHeight(x,z){return terrainHeightFromSource(x,z,rawTerrain);}
export function terrainHeightFromSource(x,z,sample){
 // Exact linear interpolation matching THREE.PlaneGeometry triangle topology.
 const gx=clamp((x+L)/DX,0,N-1e-9),gz=clamp((z+L)/DX,0,N-1e-9),ix=Math.floor(gx),iz=Math.floor(gz),u=gx-ix,v=gz-iz;
 const X=-L+ix*DX,Z=-L+iz*DX,a=sample(X,Z),b=sample(X+DX,Z),c=sample(X,Z+DX),d=sample(X+DX,Z+DX);
 return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
}
configureGeologyField(terrainHeight,ENV.extentM);
export function ensureSurface(m){
 const p=m.player;
 m.phase='surface';m.simulationReady=true;
 if(!m.surface||m.surface.schema!==1){m.surface={schema:1,kitRecovered:false,habDeployed:false,oxygenReserveSeconds:8*3600,velocityY:0,grounded:true};p.positionM=[0,terrainHeight(0,0),0];p.yawRad=0;p.pitchRad=0;}
 const s=m.surface;s.terrainRevision='mars-broad-mola-v132';initAccess(m);s.oxygenReserveSeconds=clamp(f(s.oxygenReserveSeconds,8*3600),0,8*3600);s.kitRecovered=s.kitRecovered===true;s.habDeployed=s.habDeployed===true;s.velocityY=0;s.grounded=true;const rover=normalizeRover(m);
 p.positionM[0]=clamp(f(p.positionM[0],0),-L+2,L-2);p.positionM[2]=clamp(f(p.positionM[2],0),-L+2,L-2);if(rover.driving){p.positionM[0]=rover.x;p.positionM[2]=rover.z;p.yawRad=rover.yawRad;p.pitchRad=0;}else{for(const site of [shipSite(m),roverSite(m)]){const dist=Math.hypot(p.positionM[0]-site.x,p.positionM[2]-site.z);if(site.name==='Surveyor'?shipBlocked(site,p.positionM[0],p.positionM[2],.3)&&!(accessReady(s)&&stairLane(site,p.positionM[0],p.positionM[2],.10)):dist<site.r+.3){const dx=dist>.001?(p.positionM[0]-site.x)/dist:0,dz=dist>.001?(p.positionM[2]-site.z)/dist:1;p.positionM[0]=site.x+dx*(site.r+.4);p.positionM[2]=site.z+dz*(site.r+.4);}}}if(s.habDeployed&&!s.interior&&habExternalBlocked(SITES.hab,p.positionM[0],p.positionM[2],.3)&&!habAccessLane(SITES.hab,p.positionM[0],p.positionM[2])){const [x,z]=habExteriorExit(SITES.hab);p.positionM[0]=x;p.positionM[2]=z;}p.positionM[1]=walkingHeight(m,p.positionM[0],p.positionM[2]);p.pitchRad=clamp(f(p.pitchRad,0),-1.38,1.38);p.yawRad=f(p.yawRad,0);
 m.hab={...m.hab,deployed:s.habDeployed};
 if(!Array.isArray(m.inventory))m.inventory=[];
 return m;
}
export const distance=(p,site)=>Math.hypot(p[0]-site.x,p[2]-site.z);
export function currentTarget(m){
 const p=m.player.positionM,s=m.surface;if(s.rover?.driving)return 'rover-exit';
 if(!s.kitRecovered&&distance(p,SITES.kit)<2.6)return 'recover';
 if(s.kitRecovered&&!s.habDeployed&&distance(p,SITES.hab)<4.9)return 'deploy';
 if(s.habDeployed&&distance(p,SITES.hab)<5.0)return 'refill';
 if(distance(p,roverSite(m))<ROVER.radiusM+1.4)return 'rover';
 if(distance(p,shipSite(m))<7.4)return 'inspect';
 return null;
}
export function interact(m){
 const s=m.surface;switch(currentTarget(m)){
 case 'recover':s.kitRecovered=true;m.inventory.push({id:'hab-kit',name:'Habitat kit',conditionPercent:100});return 'Habitat kit recovered';
 case 'deploy':{
 const rs=roverSite(m);if(habExternalBlocked(SITES.hab,rs.x,rs.z,ROVER.radiusM+.35))return 'Move rover clear of the habitat site before deploying';
 const ship=shipSite(m);if(habExternalBlocked(SITES.hab,ship.x,ship.z,ship.r+.35))return 'Move Surveyor clear of the habitat site before deploying';s.habDeployed=true;m.hab.deployed=true;m.inventory=m.inventory.filter(x=>x.id!=='hab-kit');
 // Prevent the deployed solid model from trapping a player standing on its footprint.
 const p=m.player.positionM,o=SITES.hab,d=distance(p,o);
 if(habExternalBlocked(o,p[0],p[2],.4)){const [x,z]=habExteriorExit(o);p[0]=x;p[2]=z;p[1]=terrainHeight(x,z);}
 return 'Habitat deployed';
}
 case 'refill':{const needed=(100-m.player.oxygenPercent)*ENV.oxygenEVASeconds/100,take=Math.min(needed,s.oxygenReserveSeconds);s.oxygenReserveSeconds-=take;m.player.oxygenPercent=clamp(m.player.oxygenPercent+take/ENV.oxygenEVASeconds*100,0,100);return take>.001?'Oxygen replenished':'No refill needed or reserve empty';}
 case 'inspect':return 'Surveyor hull integrity '+Math.round(m.vehicle.conditionPercent)+'%';
 case 'rover':{const r=s.rover;r.driving=true;r.speedMps=0;m.player.positionM=[r.x,terrainHeight(r.x,r.z),r.z];m.player.yawRad=r.yawRad;m.player.pitchRad=0;s.velocityY=0;s.grounded=true;return 'Rover boarded · W/S accelerate/reverse · A/D steer · Space brake';}
 case 'rover-exit':{const r=s.rover;if(Math.abs(r.speedMps)>.22)return 'Brake to a stop before exiting';const rad=ROVER.radiusM+.65;for(const a of [r.yawRad+Math.PI/2,r.yawRad-Math.PI/2,r.yawRad+Math.PI,r.yawRad,0,Math.PI]){const x=r.x+Math.sin(a)*rad,z=r.z+Math.cos(a)*rad;if(canMove(m,x,z)){r.driving=false;r.speedMps=0;m.player.positionM=[x,terrainHeight(x,z),z];m.player.yawRad=r.yawRad;m.player.pitchRad=0;return 'Rover parked';}}return 'Exit blocked · reposition rover';}
 default:return '';
 }
}
export function canMove(m,x,z){
 if(heritageBlocked(m,x,z,.3,m.player.positionM[0],m.player.positionM[2]))return false;
 if(geologyBlocked(x,z,.3,m.player.positionM[0],m.player.positionM[2]))return false;
 if(Math.abs(x)>L-2||Math.abs(z)>L-2)return false;
 for(const [id,base] of Object.entries(SITES)){const o=id==='rover'?roverSite(m):id==='ship'?shipSite(m):base;
  if(id==='kit'&&m.surface.kitRecovered||id==='hab'&&!m.surface.habDeployed)continue;
  if(id==='ship'){if(accessReady(m.surface)&&stairLane(o,x,z,.12))continue;if(shipBlocked(o,x,z,.24)||accessReady(m.surface)&&stairLane(o,x,z,0))return false;}
  else if(id==='hab'){if(habOuterOpen(m.surface)&&habAccessLane(o,x,z))continue;if(habExternalBlocked(o,x,z,.3))return false;}else if(Math.hypot(x-o.x,z-o.z)<o.r+.30)return false;
 }return true;
}
export function onStairs(m,x,z){return accessReady(m.surface)&&stairLane(shipSite(m),x,z,.12);}
export function walkingHeight(m,x,z){if(!onStairs(m,x,z))return terrainHeight(x,z);const q=shipSite(m);return terrainHeight(q.x,q.z)+stairHeight(q,x,z);}
export function stepSurface(m,input,dt){
 if(!Number.isFinite(dt)||dt<=0||dt>.1||m.player.healthPercent<=0)return;
 const p=m.player,s=m.surface;const v=p.positionM;if(s.rover?.driving){driveStep(m,input,dt);return;}
 let F=clamp(f(input.forward,0),-1,1),R=clamp(f(input.right,0),-1,1),n=Math.hypot(F,R);
 if(n>1){F/=n;R/=n;}
 const stair=onStairs(m,v[0],v[2]),speed=stair?.80:input.sprint?3.6:1.55;
 let dx=(R*Math.cos(p.yawRad)-F*Math.sin(p.yawRad))*speed*dt,dz=(-F*Math.cos(p.yawRad)-R*Math.sin(p.yawRad))*speed*dt;
 // Gentle continuous alignment while walking IN toward the deployed stair foot,
 // only near the entrance; never teleport or climb through the handrails.
 if(accessReady(s)&&n>.01){const q=shipSite(m),[lx,lz]=accessLocal(q,v[0],v[2]),[tx,tz]=accessLocal(q,v[0]+dx,v[2]+dz);let mx=tx-lx,mz=tz-lz,err=lz-ACCESS.centerZ;
 if(lx>ACCESS.thresholdX-.08&&lx<ACCESS.approachMax&&Math.abs(err)<1.05&&mx<-.001){
 const centerStep=Math.max(-speed*dt*.78,Math.min(speed*dt*.78,-err));mz=centerStep;
 if(Math.abs(err)>.33&&lx>ACCESS.bottomX+.06&&lx+mx<ACCESS.bottomX+.28)mx=Math.max(mx,ACCESS.bottomX+.12-lx);
 if(Math.abs(err)>.39&&lx<ACCESS.bottomX+.15)mx=0;
 const d=Math.hypot(mx,mz),cap=speed*dt;if(d>cap){mx*=cap/d;mz*=cap/d;}
 const [wx,wz]=accessWorld(q,lx+mx,lz+mz);dx=wx-v[0];dz=wz-v[2];
 }}

 if((!stair||onStairs(m,v[0]+dx,v[2])||stairHeight(shipSite(m),v[0],v[2])<.25)&&canMove(m,v[0]+dx,v[2])&&(stair||onStairs(m,v[0]+dx,v[2])||Math.abs(terrainHeight(v[0]+dx,v[2])-terrainHeight(v[0],v[2]))<=Math.abs(dx)*1.25+.0001))v[0]+=dx;
 if((!stair||onStairs(m,v[0],v[2]+dz)||stairHeight(shipSite(m),v[0],v[2])<.25)&&canMove(m,v[0],v[2]+dz)&&(stair||onStairs(m,v[0],v[2]+dz)||Math.abs(terrainHeight(v[0],v[2]+dz)-terrainHeight(v[0],v[2]))<=Math.abs(dz)*1.25+.0001))v[2]+=dz;
 let ground=walkingHeight(m,v[0],v[2]);
 if(s.grounded){v[1]=ground;if(input.jump&&!onStairs(m,v[0],v[2])){s.grounded=false;s.velocityY=2.8;}}
 if(!s.grounded){s.velocityY-=ENV.gravityMps2*dt;v[1]+=s.velocityY*dt;if(v[1]<=ground&&s.velocityY<0){recordImpact(m,Math.abs(s.velocityY),'fall');v[1]=ground;s.velocityY=0;s.grounded=true;}}
 const gameDt=ENV.playClockRate*dt;
 m.elapsedSimulationSeconds+=gameDt;
 m.solIndex=1+Math.floor(m.elapsedSimulationSeconds/ENV.solarDaySeconds);
 const rate=(!n?1:input.sprint?1.8:1.25)*(1+(100-p.suitPercent)/60+(100-p.helmetPercent)/45);
 p.oxygenPercent=clamp(p.oxygenPercent-gameDt/ENV.oxygenEVASeconds*100*rate,0,100);
 if(p.oxygenPercent<=0)p.healthPercent=clamp(p.healthPercent-gameDt/180*100,0,100);
}
function driveStep(m,input,dt){
 const r=m.surface.rover,p=m.player,throttle=clamp(f(input.forward,0),-1,1),steer=clamp(f(input.right,0),-1,1),brake=!!input.jump||r.chargePercent<=0;
 const target=brake?0:throttle>=0?throttle*ROVER.maxSpeedMps:throttle*ROVER.reverseMps;
 const accel=brake?4.5:Math.abs(throttle)>.02?1.8:1.2,delta=clamp(target-r.speedMps,-accel*dt,accel*dt);r.speedMps+=delta;
 r.steerRad+=(steer*.43-r.steerRad)*Math.min(1,dt*9);const turn=Math.abs(r.speedMps)>.08?-r.speedMps*Math.tan(r.steerRad)/3.458*dt:0;
 r.yawRad=wrap(r.yawRad+turn);p.yawRad=wrap(p.yawRad+turn);
 const dx=-Math.sin(r.yawRad)*r.speedMps*dt,dz=-Math.cos(r.yawRad)*r.speedMps*dt,nx=r.x+dx,nz=r.z+dz;
 if(canRoverMove(m,nx,nz)&&Math.abs(terrainHeight(nx,nz)-terrainHeight(r.x,r.z))<=Math.hypot(dx,dz)*.8+.0001){const moved=Math.hypot(dx,dz);if(moved>.0001&&!r.tracks.length)r.tracks.push({x:r.x,z:r.z,yawRad:r.yawRad});r.x=nx;r.z=nz;r.wheelTravelM+=Math.sign(r.speedMps)*moved;const last=r.tracks.at(-1);if(moved>.0001&&last&&Math.hypot(r.x-last.x,r.z-last.z)>.43){r.tracks.push({x:r.x,z:r.z,yawRad:r.yawRad});if(r.tracks.length>180)r.tracks.shift();}}else{recordImpact(m,Math.abs(r.speedMps),'rover');r.speedMps=0;}
 p.positionM=[r.x,terrainHeight(r.x,r.z),r.z];m.surface.grounded=true;
 const gameDt=ENV.playClockRate*dt;m.elapsedSimulationSeconds+=gameDt;m.solIndex=1+Math.floor(m.elapsedSimulationSeconds/ENV.solarDaySeconds);
 r.chargePercent=clamp(r.chargePercent-gameDt*(.00010+.00058*Math.abs(r.speedMps)/ROVER.maxSpeedMps),0,100);
 const cabinTake=Math.min(r.cabinReserveSeconds,gameDt);r.cabinReserveSeconds-=cabinTake;
 const eva=gameDt-cabinTake;if(eva>0)p.oxygenPercent=clamp(p.oxygenPercent-eva/ENV.oxygenEVASeconds*100,0,100);
 if(p.oxygenPercent<=0&&r.cabinReserveSeconds<=0)p.healthPercent=clamp(p.healthPercent-gameDt/180*100,0,100);
}
export function rotateLook(m,dx,dy,settings){const p=m.player,k=.0025*settings.sensitivity;
 p.yawRad=((p.yawRad-dx*k+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
 p.pitchRad=clamp(p.pitchRad+dy*k*(settings.invertY?1:-1),-1.38,1.38);if(m.surface?.rover?.driving){const r=m.surface.rover;p.yawRad=wrap(r.yawRad+clamp(wrap(p.yawRad-r.yawRad),-1.22,1.22));p.pitchRad=clamp(p.pitchRad,-.45,.45);}
}
