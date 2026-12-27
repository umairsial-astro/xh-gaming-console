// Isolated dated scientific reference. Existing saved game modes never read
// this module; opt-in future versioning must preserve prior source choices.
import packed from '../assets/astronomy/horizons-uranian-20261226-v184.mjs';
import {horizonsEclipticCenterKm,HORIZONS_REFERENCE} from './solar-ephemeris-v176.mjs';
const ids=Object.freeze(['ariel','umbriel','titania','oberon','miranda']);
export const URANIAN_REFERENCE=Object.freeze({schema:packed.schema,source:packed.source,sourceURL:packed.sourceDocs,frame:packed.frame,license:packed.license,startMs:packed.startMs,endMs:packed.endMs,startUTC:new Date(packed.startMs).toISOString(),endUTC:new Date(packed.endMs).toISOString(),utcToTdbApproxSec:packed.utcToTdbApproxSec,postingSeconds:Object.freeze(Object.fromEntries(ids.map(id=>[id,packed.bodies[id].nodeSeconds]))),ids,maxTestedRelativeMidpointDeviationKm:Math.max(...ids.map(id=>packed.holdoutMetrics[id].max3dKm)),radiusMeanKm:Object.freeze({ariel:578.9,umbriel:584.7,titania:788.9,oberon:761.4,miranda:235.8})});
if(ids.some(id=>{const m=packed.bodies[id];return !m||packed.endMs-packed.startMs!==(m.count-1)*m.nodeSeconds*1000;})||packed.startMs!==HORIZONS_REFERENCE.startMs||packed.endMs!==HORIZONS_REFERENCE.endMs)throw Error('Uranian moon source coverage mismatch');
const arrays=new Map();
function nodes(id){
 if(arrays.has(id))return arrays.get(id);
 const meta=packed.bodies[id],N=meta.count,s=atob(meta.nodesB64),b=new Uint8Array(s.length);
 for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);
 if(b.length!==N*6*8||b.length!==meta.bytes)throw Error('Uranian moon source length mismatch');
 const dv=new DataView(b.buffer),a=new Float64Array(N*6);
 for(let i=0;i<a.length;i++){a[i]=dv.getFloat64(i*8,true);if(!Number.isFinite(a[i]))throw Error('Uranian moon source invalid sample');}
 arrays.set(id,a);return a;
}
export function uranianParent(id){return ids.includes(id)?packed.bodies[id].parent:null;}
export function isUranianDate(ms){return Number.isFinite(ms)&&ms>=packed.startMs&&ms<=packed.endMs;}
export function uranianRelativeEclipticKm(id,ms){
 if(!ids.includes(id)||!isUranianDate(ms))return null;
 const {nodeSeconds:dt,count:N}=packed.bodies[id],a=nodes(id),q=(ms-packed.startMs)/(dt*1000),i=Math.min(N-2,Math.floor(q)),u=q-i,u2=u*u,u3=u2*u,k=i*6,j=k+6;
 if(u===0)return [a[k],a[k+1],a[k+2]];
 if(u===1)return [a[j],a[j+1],a[j+2]];
 const h00=2*u3-3*u2+1,h10=u3-2*u2+u,h01=-2*u3+3*u2,h11=u3-u2;
 return [0,1,2].map(n=>h00*a[k+n]+h10*dt*a[k+n+3]+h01*a[j+n]+h11*dt*a[j+n+3]);
}
export function uranianRelativeGameKm(id,ms){const p=uranianRelativeEclipticKm(id,ms);return p?[p[0],p[2],-p[1]]:null;}
// A source reference, not an existing game-save center selection. Relative
// moon vector is added to the *same dated* independent source parent center.
export function uranianHeliocentricEclipticKm(id,ms){const moon=uranianRelativeEclipticKm(id,ms),parent=uranianParent(id),center=parent?horizonsEclipticCenterKm(parent,ms):null;return moon&&center?moon.map((x,i)=>x+center[i]):null;}
export function uranianHeliocentricGameKm(id,ms){const p=uranianHeliocentricEclipticKm(id,ms);return p?[p[0],p[2],-p[1]]:null;}
export function uranianReferenceInfo(id,ms){const relativeKm=uranianRelativeEclipticKm(id,ms);if(!relativeKm)return null;const t=packed.bodies[id];return {id,parent:uranianParent(id),epochUTC:new Date(ms).toISOString(),frame:packed.frame,source:URANIAN_REFERENCE.source,relativeKm,sourceParentRangeKm:Math.hypot(...relativeKm),heliocentricKm:uranianHeliocentricEclipticKm(id,ms),validFrom:URANIAN_REFERENCE.startUTC,validUntil:URANIAN_REFERENCE.endUTC,kernel:t.kernel,referenceOnly:true,live:false,sourcePostingSeconds:t.nodeSeconds,meanRadiusKm:URANIAN_REFERENCE.radiusMeanKm[id],maxTestedRelativeMidpointDeviationKm:packed.holdoutMetrics[id].max3dKm,accuracyStatement:'Relative Parent-centred midpoint interpolation discrepancy against held-out Horizons values; not absolute orbital, all-times, or combined heliocentric uncertainty. Parent source centre independently interpolated.'};}
