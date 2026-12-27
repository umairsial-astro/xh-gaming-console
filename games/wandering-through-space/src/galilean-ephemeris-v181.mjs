// Isolated dated scientific reference. Existing saved game modes never read
// this module; opt-in future versioning must preserve prior source choices.
import packed from '../assets/astronomy/horizons-galilean-20261226-v181.mjs';
import {horizonsEclipticCenterKm,HORIZONS_REFERENCE} from './solar-ephemeris-v176.mjs';
const ids=Object.freeze(['io','europa','ganymede','callisto']),dt=packed.nodeSeconds,N=packed.count;
export const GALILEAN_REFERENCE=Object.freeze({schema:packed.schema,source:packed.source,sourceURL:packed.sourceDocs,frame:packed.frame,license:packed.license,startMs:packed.startMs,endMs:packed.endMs,startUTC:new Date(packed.startMs).toISOString(),endUTC:new Date(packed.endMs).toISOString(),utcToTdbApproxSec:packed.utcToTdbApproxSec,nodeSeconds:dt,count:N,ids,maxTestedRelativeMidpointDeviationKm:Math.max(...ids.map(id=>packed.holdoutMetrics[id].max3dKm)),radiusMeanKm:Object.freeze({io:1821.49,europa:1560.8,ganymede:2631.2,callisto:2410.3})});
if(dt!==1200||N!==505||packed.endMs-packed.startMs!==(N-1)*dt*1000||packed.startMs!==HORIZONS_REFERENCE.startMs||packed.endMs!==HORIZONS_REFERENCE.endMs)throw Error('Galilean moon source coverage mismatch');
const arrays=new Map();
function nodes(id){
 if(arrays.has(id))return arrays.get(id);
 const meta=packed.bodies[id],s=atob(meta.nodesB64),b=new Uint8Array(s.length);
 for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);
 if(b.length!==N*6*8||b.length!==meta.bytes)throw Error('Galilean moon source length mismatch');
 const dv=new DataView(b.buffer),a=new Float64Array(N*6);
 for(let i=0;i<a.length;i++){a[i]=dv.getFloat64(i*8,true);if(!Number.isFinite(a[i]))throw Error('Galilean moon source invalid sample');}
 arrays.set(id,a);return a;
}
export function isGalileanDate(ms){return Number.isFinite(ms)&&ms>=packed.startMs&&ms<=packed.endMs;}
export function galileanRelativeEclipticKm(id,ms){
 if(!ids.includes(id)||!isGalileanDate(ms))return null;
 const a=nodes(id),q=(ms-packed.startMs)/(dt*1000),i=Math.min(N-2,Math.floor(q)),u=q-i,u2=u*u,u3=u2*u,k=i*6,j=k+6;
 if(u===0)return [a[k],a[k+1],a[k+2]];
 if(u===1)return [a[j],a[j+1],a[j+2]];
 const h00=2*u3-3*u2+1,h10=u3-2*u2+u,h01=-2*u3+3*u2,h11=u3-u2;
 return [0,1,2].map(n=>h00*a[k+n]+h10*dt*a[k+n+3]+h01*a[j+n]+h11*dt*a[j+n+3]);
}
export function galileanRelativeGameKm(id,ms){const p=galileanRelativeEclipticKm(id,ms);return p?[p[0],p[2],-p[1]]:null;}
// A source reference, not an existing game-save center selection. Relative
// moon vector is added to the *same dated* independent source Jupiter center.
export function galileanHeliocentricEclipticKm(id,ms){const moon=galileanRelativeEclipticKm(id,ms),jupiter=horizonsEclipticCenterKm('jupiter',ms);return moon&&jupiter?moon.map((x,i)=>x+jupiter[i]):null;}
export function galileanHeliocentricGameKm(id,ms){const p=galileanHeliocentricEclipticKm(id,ms);return p?[p[0],p[2],-p[1]]:null;}
export function galileanReferenceInfo(id,ms){const relativeKm=galileanRelativeEclipticKm(id,ms);if(!relativeKm)return null;const t=packed.bodies[id];return {id,epochUTC:new Date(ms).toISOString(),frame:packed.frame,source:GALILEAN_REFERENCE.source,relativeKm,sourceJupiterRangeKm:Math.hypot(...relativeKm),heliocentricKm:galileanHeliocentricEclipticKm(id,ms),validFrom:GALILEAN_REFERENCE.startUTC,validUntil:GALILEAN_REFERENCE.endUTC,kernel:t.kernel,referenceOnly:true,live:false,sourcePostingSeconds:dt,meanRadiusKm:GALILEAN_REFERENCE.radiusMeanKm[id],maxTestedRelativeMidpointDeviationKm:packed.holdoutMetrics[id].max3dKm,accuracyStatement:'Relative Jupiter-centered midpoint interpolation discrepancy against held-out Horizons values; not absolute orbital, all-times, or combined heliocentric uncertainty. Jupiter source centre independently interpolated.'};}
