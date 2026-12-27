import {extensionDate,extendedSmallPosition,extendedSmallInfo,prepareExtensionSmallBody} from './horizons-extension-cache-v207.mjs';
export const prepareSmallBodySource=prepareExtensionSmallBody;
// Educative on-demand catalogue only. No flight BODIES membership or route
// selection; this module is loaded via the existing dynamic atlas import.
import pack from '../assets/astronomy/horizons-small-bodies-20261226-v183.mjs';
import {AU_M} from './astro-catalog-v105.mjs';
const ids=Object.freeze(['ceres','vesta','pallas','haumea','makemake','eris']),N=pack.count,dt=pack.nodeSeconds;
export const SMALL_BODY_SOURCE=Object.freeze({schema:pack.schema,ids,startMs:pack.startMs,endMs:pack.endMs,startUTC:new Date(pack.startMs).toISOString(),endUTC:new Date(pack.endMs).toISOString(),source:pack.source,sourceURL:pack.sourceDocs,license:pack.license,frame:pack.frame,nodeSeconds:dt,maxTestedMidpointDeviationKm:Math.max(...ids.map(id=>pack.holdoutMetrics[id].max3dKm))});
if(N!==29||dt!==21600||pack.endMs-pack.startMs!==(N-1)*dt*1000)throw Error('Small body reference coverage mismatch');
const decoded=new Map();
function nodes(id){if(decoded.has(id))return decoded.get(id);const meta=pack.bodies[id],s=atob(meta.nodesB64),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);if(b.length!==N*6*8||b.length!==meta.bytes)throw Error('Small body source length mismatch');const view=new DataView(b.buffer),a=new Float64Array(N*6);for(let i=0;i<a.length;i++){a[i]=view.getFloat64(i*8,true);if(!Number.isFinite(a[i]))throw Error('Small body source invalid value');}decoded.set(id,a);return a;}
export const hasSmallBodyReference=id=>ids.includes(id);
export const isSmallBodyDate=ms=>Number.isFinite(ms)&&(ms>=pack.startMs&&ms<=pack.endMs||extensionDate(ms));
export function smallBodyCenterKm(id,ms){if(!hasSmallBodyReference(id)||!isSmallBodyDate(ms))return null;if(ms>pack.endMs)return extendedSmallPosition(id,ms);const a=nodes(id),q=(ms-pack.startMs)/(dt*1000),i=Math.min(N-2,Math.floor(q)),u=q-i,u2=u*u,u3=u2*u,k=i*6,j=k+6;if(u===0)return [a[k],a[k+1],a[k+2]];if(u===1)return [a[j],a[j+1],a[j+2]];const h00=2*u3-3*u2+1,h10=u3-2*u2+u,h01=-2*u3+3*u2,h11=u3-u2;return [0,1,2].map(n=>h00*a[k+n]+h10*dt*a[k+n+3]+h01*a[j+n]+h11*dt*a[j+n+3]);}
export function smallBodyCenterAU(id,ms){const v=smallBodyCenterKm(id,ms);return v?v.map(x=>x*1000/AU_M):null;}
const appearance={ceres:['Ceres','dwarf planet','Main asteroid belt','#c0b5a2'],vesta:['Vesta','asteroid','Main asteroid belt','#d2b59b'],pallas:['Pallas','asteroid','Main asteroid belt','#a6b9c1'],haumea:['Haumea','dwarf planet','Kuiper Belt','#dae0e3'],makemake:['Makemake','dwarf planet','Kuiper Belt','#ddac8e'],eris:['Eris','dwarf planet','Trans-Neptunian region','#d7dde2']};
const numeric=x=>x!==null&&x!==''&&Number.isFinite(Number(x))?Number(x):null;
function facts(id){
 const [name,kind,region,color]=appearance[id],p=pack.physical[id],d=p.diameter,occ=p.occultation;
 // SBDB effective body diameter and selected scientific occultation size source
 // are distinct from the orbit solution. Do not infer a mean size from
 // Haumea/Makemake's instantaneous projected axes.
 const diameterKm=d?numeric(d.value):occ?.diameterKm??null,diameterSigmaKm=d?numeric(d.sigma):occ?.diameterSigmaKm??null;
 const sizeRef=d?.ref||occ?.sourceRef||'Not provided',sizeURL=d?p.sourceURL:occ?.sourceURL||p.sourceURL;
 return Object.freeze({id,name,kind,region,color,smallBodyReference:true,diameterKm,diameterSigmaKm,sizeRef,sizeURL,sizeDescription:d?.desc||occ?.type||'Not provided',extent:p.extent?Object.freeze({value:p.extent.value,sigma:p.extent.sigma,ref:p.extent.ref,units:p.extent.units}):null,projectedAxesKm:occ?.projectedAxesKm||null,projectedAxesSigmaKm:occ?.projectedAxesSigmaKm||null,rotationHours:numeric(p.rotation?.value),rotationSigmaHours:numeric(p.rotation?.sigma),rotationRef:p.rotation?.ref||null,orbitId:p.orbit.orbit_id,orbitCondition:p.orbit.condition_code,dataArcDays:numeric(p.orbit.data_arc),source:p.sourceURL,physicalSourceURL:p.sourceURL,
 provenance:'Named '+kind+'; source positions computed for the actual catalogue body, not a synthetic belt survey volume. Shape/size source is separate. No surface model, course, or contact implied.'});
}
export const SMALL_BODY_REFERENCES=Object.freeze(ids.map(facts));const byId=new Map(SMALL_BODY_REFERENCES.map(o=>[o.id,o]));
export const smallBodyObject=id=>byId.get(id)||null;
export function smallBodySourceSelection(id,ms){const object=smallBodyObject(id);if(!object||!Number.isFinite(ms)||Math.abs(ms)>8640000000000000)return null;const v=smallBodyCenterKm(id,ms),source=pack.bodies[id],xyz=v?v.map(x=>x*1000):null,oldInfo=v?{source:pack.source,retrievedKernel:source.kernel,maxTestedMidpointDeviationKm:pack.holdoutMetrics[id].max3dKm,validFrom:SMALL_BODY_SOURCE.startUTC,validUntil:SMALL_BODY_SOURCE.endUTC,referenceOnly:true,live:false,provenanceAsset:'horizons-small-bodies-20261226-provenance.json',accuracyStatement:'Tested numerical midpoint interpolation deviation; absolute position uncertainty not supplied by this vector table.'}:null;
 const info=v&&ms>pack.endMs?extendedSmallInfo(id,ms):oldInfo;
 return {id,object,layer:'solar',xyz,distanceM:xyz?Math.hypot(...xyz):null,unit:'AU',frame:pack.frame,epoch:new Date(ms).toISOString(),referenceOnly:true,ephemerisSource:v?'horizons-dated':'unavailable-dated',sourceInfo:info};
}
