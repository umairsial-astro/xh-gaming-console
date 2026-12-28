import {initializeAstraGroundChapter} from './astra-ground-chapter-v226.mjs';
// Fresh sandbox bridge start only. Saved missions and the optional narrated
// Mars story still use their existing state. No automatic pilot activation.
import {ensureSurface,terrainHeight,ENV} from './surface-physics-machinery-mars-v124.mjs';
import {beginManualSpace,MANUAL} from './manual-space-state-v127.mjs';
import {astraApproach,isAstraPilot} from './astra-pilot-state-v127.mjs';
import {beginCarrierDock,canWalkCarrier} from './carrier-state-v124-dock.mjs';
import {authorizeVehicleDock,bridgePilotAt,syncVehicleOwner} from './vehicle-control-owner-v127.mjs';

export function initializeAstraStart(m){
 if(m?.pendingAstraStart!==true)return m;
 // Build on a separate object. A failed preparation never leaves a partially
 // initialized mission or inadvertently changes existing save metadata.
 const fresh=structuredClone(m);ensureSurface(fresh);
 fresh.vehicle.conditionPercent=100;
 Object.assign(fresh.surface.flight,{piloting:true,preparing:false,landing:false,altitudeM:MANUAL.sceneHandoffM,x:0,z:0,heading:0,energyPercent:100,vx:0,vz:0,climbMps:0});
 // The synthetic local departure anchor is an occupied Surveyor pilot seat,
 // not the default standing astronaut. Match the normal pilot acquisition
 // convention (heading + PI) before capturing the return view. Otherwise an
 // explicit return faces aft through the seat and cabin bulkhead.
 fresh.player.yawRad=fresh.player.bodyYawRad=-Math.PI;fresh.player.pitchRad=0;
 if(!beginManualSpace(fresh,{terrainHeight,extentM:ENV.extentM,ceilingM:MANUAL.sceneHandoffM,accessStowed:true}).ok)throw Error('Could not establish initial dock reference');
 fresh.manualSpace.positionM=astraApproach(fresh);fresh.spaceTravel.phase='orbit';fresh.spaceTravel.altitudeM=fresh.manualSpace.positionM[1];
 if(!beginCarrierDock(fresh).ok)throw Error('Could not initialize native carrier dock');
 // Actual bridge walkable coordinates validated by the native ship layout and
 // pilot-seat reach check. Both craft remain docked, accesses stowed.
 Object.assign(fresh.carrierVisit,{mode:'carrier',t:0,x:11.2,z:-1.73,yaw:-Math.PI/2,pitch:0,seated:false});
 if(!canWalkCarrier(fresh.carrierVisit,11.2,-1.73)||!authorizeVehicleDock(fresh)||!bridgePilotAt(fresh)||syncVehicleOwner(fresh).owner!=='astra-walk'||isAstraPilot(fresh))throw Error('Initial bridge or dock failed validation');
 fresh.player.yawRad=fresh.player.bodyYawRad=fresh.carrierVisit.yaw;fresh.player.pitchRad=fresh.carrierVisit.pitch;
 delete fresh.pendingAstraStart;fresh.startMode='astra-bridge';fresh.phase='space';if(fresh.pendingAstraGroundStart===true&&!initializeAstraGroundChapter(fresh))throw Error('Mars inspection initial carrier state unavailable');Object.assign(m,fresh);delete m.pendingAstraStart;if(!fresh.pendingAstraGroundStart)delete m.pendingAstraGroundStart;return m;
}
