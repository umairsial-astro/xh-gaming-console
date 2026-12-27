// Versioned cache coverage metadata only: menu/save creation need not fetch
// the full scientific snapshot catalogue. Runtime verifies this against data.
export const DATED_SNAPSHOT='horizons-snapshot-v176',APPROX_SNAPSHOT='approximate-snapshot-v177';
export const DATED_MARS_MOONS_SNAPSHOT='horizons-snapshot-v180-mars-moons';
export const DATED_GALILEAN_SNAPSHOT='horizons-snapshot-v181-galilean';
export const DATED_OUTER_MOONS_SNAPSHOT='horizons-snapshot-v182-outer-moons';
export const DATED_URANIAN_SNAPSHOT='horizons-snapshot-v184-uranian';
export const isDatedGameSnapshotMode=mode=>mode===DATED_SNAPSHOT||mode===DATED_MARS_MOONS_SNAPSHOT||mode===DATED_GALILEAN_SNAPSHOT||mode===DATED_OUTER_MOONS_SNAPSHOT||mode===DATED_URANIAN_SNAPSHOT;
export const SNAPSHOT_COVERAGE=Object.freeze({startMs:1798243200000,endMs:1798848000000});
export function newGameCelestialReference(createdAt){
 const requestedEpochMs=typeof createdAt==='number'?createdAt:Date.parse(createdAt);
 if(!Number.isFinite(requestedEpochMs)||Math.abs(requestedEpochMs)>8640000000000000)return null;
 const epochMs=Math.max(SNAPSHOT_COVERAGE.startMs,Math.min(SNAPSHOT_COVERAGE.endMs,requestedEpochMs));
 // Fresh missions use the nearest verified dated reference. Preserve the
 // actual requested/creation time separately. Already-saved approximate and
 // dated references are not reselected or migrated through this initializer.
 return epochMs===requestedEpochMs?{mode:DATED_URANIAN_SNAPSHOT,epochMs}:{mode:DATED_URANIAN_SNAPSHOT,epochMs,requestedEpochMs,coverageClamped:true};
}
