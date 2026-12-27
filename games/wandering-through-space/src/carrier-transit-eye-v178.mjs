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
