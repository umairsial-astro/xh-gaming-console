// Dated scientific reference only. No runtime Horizons request, no flight
// solver, no implicit conversion of mission pose or route. The source's
// position/velocity nodes interpolate *celestial bodies*, never spacecraft.
import data from '../assets/astronomy/horizons-centers-20261226-v176.mjs';
const ids=Object.freeze(['sol',...Object.keys(data.bodies)]);
export const HORIZONS_REFERENCE=Object.freeze({schema:data.schema,source:data.source,sourceURL:data.sourceDocs,startMs:data.startMs,endMs:data.endMs,startUTC:new Date(data.startMs).toISOString(),endUTC:new Date(data.endMs).toISOString(),frame:data.frame,utcToTdbApproxSec:data.utcToTdbApproxSec,nodeSeconds:data.nodeSeconds,ids,maximumTestedMidpointDeviationKm:Math.max(...Object.values(data.holdoutMetrics).map(q=>q.max3dKm)),license:data.license});
const dt=data.nodeSeconds,expected=29;
if(data.count!==expected||dt!==21600||data.endMs-data.startMs!==(expected-1)*dt*1000||Object.values(data.bodies).some(b=>b.nodes.length!==expected||b.nodes.some(r=>r.length!==6||r.some(x=>!Number.isFinite(x)))))throw Error('Incomplete dated Horizons source cache');
export const isHorizonsDate=ms=>Number.isFinite(ms)&&ms>=data.startMs&&ms<=data.endMs;
export function horizonsEclipticCenterKm(id,ms){
 if(!isHorizonsDate(ms)||!ids.includes(id))return null;
 if(id==='sol')return [0,0,0];
 const rows=data.bodies[id].nodes,q=(ms-data.startMs)/(dt*1000),i=Math.min(rows.length-2,Math.floor(q)),u=q-i,u2=u*u,u3=u2*u;
 // Exact source endpoint values on nodes; cubic Hermite between retained nodes.
 if(u===0)return rows[i].slice(0,3);
 if(u===1)return rows[i+1].slice(0,3);
 const a=rows[i],b=rows[i+1],h00=2*u3-3*u2+1,h10=u3-2*u2+u,h01=-2*u3+3*u2,h11=u3-u2;
 return [0,1,2].map(k=>h00*a[k]+h10*dt*a[k+3]+h01*b[k]+h11*dt*b[k+3]);
}
// Existing game axes [JPL X,JPL Z,−JPL Y]; reference only.
export function horizonsGameCenterKm(id,ms){const v=horizonsEclipticCenterKm(id,ms);return v?[v[0],v[2],-v[1]]:null;}
export function horizonsReferenceInfo(id,ms){const p=horizonsEclipticCenterKm(id,ms);if(!p)return null;const row=data.bodies[id];return {id,positionKm:p,epochUTC:new Date(ms).toISOString(),referenceOnly:true,source:'NASA/JPL Horizons geometric centre ephemeris',frame:data.frame,retrievedKernel:row?.kernel||'Sun origin',maxTestedMidpointDeviationKm:data.holdoutMetrics[id]?.max3dKm??0,validFrom:HORIZONS_REFERENCE.startUTC,validUntil:HORIZONS_REFERENCE.endUTC,live:false,accuracyStatement:'Midpoint deviation against held-out Horizons values, not all-time or physical uncertainty.'};}
