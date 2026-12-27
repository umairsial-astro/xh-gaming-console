// Fictional view-only clearance for the exact low/high original Astra corridor.
// Source side details protrude into the wider authored collision aisle. The
// first-person eye is kept on the inside of those details; actor feet, capsule,
// doors, navigation and look direction stay unchanged. No geometry is hidden.
// Measured in original low/high transit meshes at all three posture eye bands:
// nearest solid center-out side hit >= .856m, with a conservative .72m eye lane.
export function carrierTransitEyeZ(x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>7.4||Math.abs(z)>1.35)return z;
 return Math.max(-.72,Math.min(.72,z));
}

// The later original Antropik FPP helmet stage repositions the camera at its
// true animated eye. Reapply the source-only aisle limit after that stage and
// move its render rig by the same lateral delta, keeping the real visor and
// eye mutually aligned. This does not write the astronaut controller position.
export function alignCarrierTransitSourceEye(root,camera,visit){
 if(visit?.mode!=='carrier'||!Number.isFinite(visit.x)||!Number.isFinite(visit.z)||Math.abs(visit.x)>7.4||Math.abs(visit.z)>1.35||!root?.parent||root.parent!==camera?.parent||!Number.isFinite(camera.position.z))return 0;
 const z=Math.max(-.72,Math.min(.72,camera.position.z)),dz=z-camera.position.z;
 if(Math.abs(dz)<1e-8)return 0;
 root.position.z+=dz;camera.position.z=z;root.updateMatrixWorld(true);camera.updateMatrixWorld(true);return dz;
}
