// Versioned cache coverage metadata only: menu/save creation need not fetch
// the full scientific snapshot catalogue. Runtime verifies this against data.
export const DATED_SNAPSHOT='horizons-snapshot-v176',APPROX_SNAPSHOT='approximate-snapshot-v177';
export const SNAPSHOT_COVERAGE=Object.freeze({startMs:1798243200000,endMs:1798848000000});
export function newGameCelestialReference(createdAt){
 const epochMs=typeof createdAt==='number'?createdAt:Date.parse(createdAt);
 if(!Number.isFinite(epochMs))return null;
 const within=epochMs>=SNAPSHOT_COVERAGE.startMs&&epochMs<=SNAPSHOT_COVERAGE.endMs;
 return {mode:within?DATED_SNAPSHOT:APPROX_SNAPSHOT,epochMs};
}
