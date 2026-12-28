// Lightweight source seat anchor shared with the actual authored cabin. No
// mesh, texture or source array is loaded until the rover model gate asks.
export const ROVER_DRIVER_ROOT=Object.freeze([-.24,.62,1.19]);
export const loadRoverCabinArt=()=>import('./rover-cabin-art-v118.mjs');
