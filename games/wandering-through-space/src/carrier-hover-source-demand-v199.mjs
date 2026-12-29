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
