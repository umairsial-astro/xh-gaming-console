// Local display-only camera clearance on the actual measured Gale surface.
// Ship, flight controls, stored orbit request and all collision state are untouched.
const KM=.001,MIN_CLEARANCE_M=1.5,RETRY_CLEARANCE_M=3;
export function galeOrbitClearanceM(camera,record,chapter){
 const p=camera?.position,k=record?.park,o=chapter?.offsetXZ;
 if(!p||!k||!o||!record.field?.measuredSourceValidated)return NaN;
 const x=k.x+o[0]+p.x/KM,z=k.z+o[1]+p.z/KM,ground=record.field.heightAt(x,z);
 return k.y+chapter.liftM+p.y/KM-ground;
}
export function frameGaleSafeOrbit({root,camera,azimuth,elevation,quality,record,chapter,frame}){
 let el=elevation,d=frame(root,camera,azimuth,el,quality),clearance=galeOrbitClearanceM(camera,record,chapter),passes=1;
 // Exactly preserve every original valid orbit; only correct a requested
 // camera entering terrain, not a low angle that is already above ground.
 if(Number.isFinite(clearance)&&clearance<MIN_CLEARANCE_M){
  for(let i=0;i<2&&Number.isFinite(clearance)&&clearance<MIN_CLEARANCE_M;i++){
   const centerY=camera.position.y-d*Math.sin(el);
   const raised=Math.atan2(camera.position.y+(RETRY_CLEARANCE_M-clearance)*KM-centerY,d*Math.cos(el));
   el=Math.max(el,raised);d=frame(root,camera,azimuth,el,quality);passes++;
   clearance=galeOrbitClearanceM(camera,record,chapter);
  }
  if(!Number.isFinite(clearance)||clearance<MIN_CLEARANCE_M){
   // Native framing distance can change when elevated. A conservative
   // above-horizontal retry is bounded and has the same original aim.
   el=Math.max(.10,el);d=frame(root,camera,azimuth,el,quality);passes++;
   clearance=galeOrbitClearanceM(camera,record,chapter);
  }
 }
 return {distance:d,elevation:el,clearanceM:clearance,passes};
}
