// Versioned cache coverage metadata only: menu/save creation need not fetch
// the full scientific snapshot catalogue. Runtime verifies this against data.
export const DATED_SNAPSHOT='horizons-snapshot-v176',APPROX_SNAPSHOT='approximate-snapshot-v177';
export const DATED_MARS_MOONS_SNAPSHOT='horizons-snapshot-v180-mars-moons';
export const DATED_GALILEAN_SNAPSHOT='horizons-snapshot-v181-galilean';
export const DATED_OUTER_MOONS_SNAPSHOT='horizons-snapshot-v182-outer-moons';
export const DATED_URANIAN_SNAPSHOT='horizons-snapshot-v184-uranian';
export const DATED_EXTENSION_SNAPSHOT='horizons-snapshot-v207-jan-extension';
export const isDatedGameSnapshotMode=mode=>mode===DATED_SNAPSHOT||mode===DATED_MARS_MOONS_SNAPSHOT||mode===DATED_GALILEAN_SNAPSHOT||mode===DATED_OUTER_MOONS_SNAPSHOT||mode===DATED_URANIAN_SNAPSHOT||mode===DATED_EXTENSION_SNAPSHOT;
export const SNAPSHOT_COVERAGE=Object.freeze({startMs:1798243200000,endMs:1798848000000});
export const EXTENSION_COVERAGE=Object.freeze({startMs:1798848000000,endMs:1800057600000});
export function snapshotCoverageForMode(mode){return mode===DATED_EXTENSION_SNAPSHOT?EXTENSION_COVERAGE:SNAPSHOT_COVERAGE;}
export function newGameCelestialReference(createdAt){
 const requestedEpochMs=typeof createdAt==='number'?createdAt:Date.parse(createdAt);
 if(!Number.isFinite(requestedEpochMs)||Math.abs(requestedEpochMs)>8640000000000000)return null;
 const mode=requestedEpochMs>SNAPSHOT_COVERAGE.endMs?DATED_EXTENSION_SNAPSHOT:DATED_URANIAN_SNAPSHOT,coverage=snapshotCoverageForMode(mode),epochMs=Math.max(coverage.startMs,Math.min(coverage.endMs,requestedEpochMs));
 // Fresh missions use the nearest verified dated reference. Preserve the
 // actual requested/creation time separately. Already-saved approximate and
 // dated references are not reselected or migrated through this initializer.
 return epochMs===requestedEpochMs?{mode,epochMs}:{mode,epochMs,requestedEpochMs,coverageClamped:true};
}
