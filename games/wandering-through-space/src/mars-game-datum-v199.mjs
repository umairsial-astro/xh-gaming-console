// Persist only an illustrative game map orientation clock, never a physical
// Mars ephemeris or real spacecraft datum. No stored-slot writes here.
const MODEL='game-mdim2.1-rotation-v1',validClock=n=>Number.isFinite(n)&&n>=0;
export function validMarsGameDatum(d){
 return d?.version===1&&d.bodyId==='mars'&&d.model===MODEL&&Number.isFinite(d.referenceEpochMs)&&Math.abs(d.referenceEpochMs)<=8.64e15&&validClock(d.simulationOriginSeconds);
}
export function marsGameMapEpoch(m,now=Date.now()){
 const d=m?.marsGameDatum,t=m?.elapsedSimulationSeconds;
 if(!validMarsGameDatum(d)||!validClock(t))return now;
 const epoch=d.referenceEpochMs+(t-d.simulationOriginSeconds)*1000;
 return Number.isFinite(epoch)&&Math.abs(epoch)<=8.64e15?epoch:now;
}
export function ensureMarsGameDatum(m,now=Date.now()){
 if(!m||!validClock(m.elapsedSimulationSeconds)||!Number.isFinite(now)||Math.abs(now)>8.64e15)return now;
 // First native display retains the exact existing appearance at this instant.
 // A later explicit save carries this optional record via normal mission JSON.
 if(!validMarsGameDatum(m.marsGameDatum))m.marsGameDatum={version:1,bodyId:'mars',model:MODEL,referenceEpochMs:now,simulationOriginSeconds:m.elapsedSimulationSeconds};
 return marsGameMapEpoch(m,now);
}
