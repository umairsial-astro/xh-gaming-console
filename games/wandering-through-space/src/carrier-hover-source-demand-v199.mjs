// Presentation-source scheduling only. No movement, collision, save,
// battery, doors or ownership is changed by this strict fresh-bridge test.
export function deferFreshBridgeHovercar(m,settings,{resumeInMemory=false}={}){
 const s=m?.carrierVisit,v=m?.vehicleControl,h=s?.hover;
 if(resumeInMemory||m?.startMode!=='astra-bridge'||m.savedAt!==null||settings?.camera!=='first-person'||m.spaceTravel?.phase!=='orbit'||s?.version!==1||s.mode!=='carrier'||v?.owner!=='astra-walk'||v.docked!==true||v.bridgeAuthorized===true||m.astraFlight?.active||m.planetExpedition)return false;
 if(!Number.isFinite(s.x+s.z)||s.x<=7.4||s.x>16||Math.abs(s.z)>3)return false;
 for(const id of ['Hatch_1','Hatch_2','Hatch_3','Garage_Hatch'])if(s.doors?.[id]!==false||s.doorProgress?.[id]!==0)return false;
 if(s.outerDoorProgress?.dock!==0||s.outerDoorProgress?.garage!==0)return false;
 return h?.x===-30.2&&h.y===0&&h.z===9.2&&Number.isFinite(h.charge);
}

// Software presentation only: a fully parked source Hovercar is provably
// occluded from the closed, fresh Astra bridge. Never retire its assets or
// move it. All opened doors, other rooms, exterior/pilot and hardware paths
// stay visible; the original clone is still available for the pilot view.
export function parkedHovercarOccludedFromBridge(m,software=false){
 const s=m?.carrierVisit,v=m?.vehicleControl,h=s?.hover;
 if(software!==true||m?.startMode!=='astra-bridge'||m.savedAt!==null||m.spaceTravel?.phase!=='orbit'||s?.version!==1||s.mode!=='carrier'||v?.owner!=='astra-walk'||v.docked!==true||v.bridgeAuthorized===true||m.astraFlight?.active||m.planetExpedition||m.astraGroundChapter||m.crewLocation)return false;
 if(!Number.isFinite(s.x+s.z)||s.x<=7.4||s.x>16||Math.abs(s.z)>3)return false;
 for(const id of ['Hatch_1','Hatch_2','Hatch_3','Garage_Hatch'])if(s.doors?.[id]!==false||s.doorProgress?.[id]!==0)return false;
 if(s.outerDoorProgress?.dock!==0||s.outerDoorProgress?.garage!==0)return false;
 return h?.x===-30.2&&h.y===0&&h.z===9.2&&h.yaw===-Math.PI/2&&Number.isFinite(h.charge)&&h.boost===false;
}

// Same proved closed bridge envelope, but independent from the Hovercar.
// Carrier mode has the fixed original dock pose (-26,0,0), gear deployed.
// Never hide the Surveyor while its access is moving, in the cabin, on a
// restored mission or in any pilot/exterior, ground or hardware path.
export function dockedSurveyorOccludedFromBridge(m,pose,software=false){
 const s=m?.carrierVisit,v=m?.vehicleControl;
 if(software!==true||m?.startMode!=='astra-bridge'||m.savedAt!==null||m.spaceTravel?.phase!=='orbit'||s?.version!==1||s.mode!=='carrier'||v?.owner!=='astra-walk'||v.docked!==true||v.bridgeAuthorized===true||m.astraFlight?.active||m.planetExpedition||m.astraGroundChapter||m.crewLocation)return false;
 if(!Number.isFinite(s.x+s.z)||s.x<=7.4||s.x>16||Math.abs(s.z)>3)return false;
 for(const id of ['Hatch_1','Hatch_2','Hatch_3','Garage_Hatch'])if(s.doors?.[id]!==false||s.doorProgress?.[id]!==0)return false;
 if(s.outerDoorProgress?.dock!==0||s.outerDoorProgress?.garage!==0||s.hatchTarget!==false||s.hatch!==0||s.stairs!==0)return false;
 return pose?.x===-26&&pose.y===0&&pose.z===0&&pose.yaw===-Math.PI/2&&pose.gear===1&&(pose.pitch===undefined||pose.pitch===0)&&(pose.bank===undefined||pose.bank===0);
}
