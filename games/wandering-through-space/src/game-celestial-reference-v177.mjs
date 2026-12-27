// A fictional game scene may use a fixed scientific reference snapshot. It
// never requests live ephemerides, extrapolates a measured source, or migrates
// an existing ship/route. Legacy saves remain in their previous game catalogue.
import {BODIES,positionKm} from './cosmos-data-v160.mjs';
import {HORIZONS_REFERENCE,isHorizonsDate,horizonsGameCenterKm} from './solar-ephemeris-v176.mjs';
import {marsMoonRelativeGameKm,MARS_MOON_REFERENCE} from './mars-moon-ephemeris-v180.mjs';
import {galileanRelativeGameKm,GALILEAN_REFERENCE} from './galilean-ephemeris-v181.mjs';
import {outerMoonRelativeGameKm,outerMoonParent,OUTER_MOON_REFERENCE} from './outer-moon-ephemeris-v182.mjs';
import {uranianRelativeGameKm,URANIAN_REFERENCE} from './uranian-ephemeris-v184.mjs';
import {DATED_URANIAN_SNAPSHOT as URANIAN,DATED_OUTER_MOONS_SNAPSHOT as OUTER_MOONS,DATED_MARS_MOONS_SNAPSHOT as MARS_MOONS,DATED_GALILEAN_SNAPSHOT as GALILEAN,APPROX_SNAPSHOT as APPROX,SNAPSHOT_COVERAGE,isDatedGameSnapshotMode} from './game-celestial-reference-mode-v177.mjs';
if(HORIZONS_REFERENCE.startMs!==SNAPSHOT_COVERAGE.startMs||HORIZONS_REFERENCE.endMs!==SNAPSHOT_COVERAGE.endMs)throw Error('Dated game snapshot coverage mismatch');
const withMarsMoons=mode=>mode===MARS_MOONS||mode===GALILEAN||mode===OUTER_MOONS||mode===URANIAN;
const withGalilean=mode=>mode===GALILEAN||mode===OUTER_MOONS||mode===URANIAN;
const withOuter=mode=>mode===OUTER_MOONS||mode===URANIAN;
const bodies=new Map(BODIES.map(b=>[b.id,b])),cache=new WeakMap;
function reference(owner){
 const r=owner?.celestialReference;
 if(!r||!Number.isFinite(r.epochMs))return null;
 if(isDatedGameSnapshotMode(r.mode)&&isHorizonsDate(r.epochMs)||r.mode===APPROX)return r;
 return null;
}
function clampedRequest(r){
 const request=r?.requestedEpochMs;
 if(!isDatedGameSnapshotMode(r?.mode)||r.coverageClamped!==true||!Number.isFinite(request)||Math.abs(request)>8640000000000000||isHorizonsDate(request))return null;
 const nearest=Math.max(SNAPSHOT_COVERAGE.startMs,Math.min(SNAPSHOT_COVERAGE.endMs,request));
 return r.epochMs===nearest?request:null;
}
// Existing valid navigation objects are never passed through this initializer.
export function createGameNavigation(mission,body,startFlight,now=Date.now()){
 const ref=reference(mission),f=startFlight(body,gameBodyCenter(mission,body.id,now));
 if(ref){const request=clampedRequest(ref);f.celestialReference={mode:ref.mode,epochMs:ref.epochMs,...(request!==null?{requestedEpochMs:request,coverageClamped:true}:{})};}
 return f;
}
function snapshotCenter(r,id){
 let record=cache.get(r);
 if(!record||record.epochMs!==r.epochMs||record.mode!==r.mode){record={epochMs:r.epochMs,mode:r.mode,centers:new Map};cache.set(r,record);}
 if(!record.centers.has(id)){
  let measured=isDatedGameSnapshotMode(r.mode)?horizonsGameCenterKm(id,r.epochMs):null;
  // Only the new version interprets Phobos/Deimos using the second dataset.
  // v176-era saves retain the old approximate moon offset exactly.
  if(!measured&&withMarsMoons(r.mode)&&MARS_MOON_REFERENCE.ids.includes(id)){const moon=marsMoonRelativeGameKm(id,r.epochMs),mars=snapshotCenter(r,'mars');if(!moon)throw Error('Mars moon dated reference missing');measured=moon.map((x,i)=>x+mars[i]);}
  // A v181 fresh reference adds the Galilean source without reinterpreting
  // the earlier v180, v176 or approximate snapshots.
  if(!measured&&withGalilean(r.mode)&&GALILEAN_REFERENCE.ids.includes(id)){const moon=galileanRelativeGameKm(id,r.epochMs),jupiter=snapshotCenter(r,'jupiter');if(!moon)throw Error('Galilean dated reference missing');measured=moon.map((x,i)=>x+jupiter[i]);}
  // Only v182 fresh references add the verified outer moon centres.
  if(!measured&&withOuter(r.mode)&&OUTER_MOON_REFERENCE.ids.includes(id)){const relative=outerMoonRelativeGameKm(id,r.epochMs),parent=outerMoonParent(id);if(!relative||!parent)throw Error('Outer moon dated reference missing');const centre=snapshotCenter(r,parent);measured=relative.map((x,i)=>x+centre[i]);}
  if(!measured&&r.mode===URANIAN&&URANIAN_REFERENCE.ids.includes(id)){const relative=uranianRelativeGameKm(id,r.epochMs),centre=snapshotCenter(r,'uranus');if(!relative)throw Error('Uranian dated reference missing');measured=relative.map((x,i)=>x+centre[i]);}
  let result=measured||positionKm(id,r.epochMs);
  // For an unmeasured satellite preserve its old illustrative parent-relative
  // placement at the selected epoch, not the displaced old parent position.
  const b=bodies.get(id);
  if(!measured&&isDatedGameSnapshotMode(r.mode)&&b?.parent){
   const oldParent=positionKm(b.parent,r.epochMs),chosenParent=snapshotCenter(r,b.parent);
   result=result.map((x,i)=>x-oldParent[i]+chosenParent[i]);
  }
  record.centers.set(id,result);
 }
 return record.centers.get(id).slice();
}
export function gameBodyCenter(owner,id,now=Date.now()){
 const ref=reference(owner);return ref?snapshotCenter(ref,id):positionKm(id,now);
}
export function gameCelestialSource(owner,id=null){
 const r=reference(owner);
 if(!r)return {mode:'legacy-approximate',epochUTC:null,bodySource:'approximate',label:'Legacy approximate catalogue'};
 const day=new Date(r.epochMs).toISOString();
 const moonSource=withMarsMoons(r.mode)&&MARS_MOON_REFERENCE.ids.includes(id);
 const galileanSource=withGalilean(r.mode)&&GALILEAN_REFERENCE.ids.includes(id);
 const outerMoonSource=withOuter(r.mode)&&OUTER_MOON_REFERENCE.ids.includes(id);
 const uranianSource=r.mode===URANIAN&&URANIAN_REFERENCE.ids.includes(id);
 const measured=isDatedGameSnapshotMode(r.mode)&&(id==null||HORIZONS_REFERENCE.ids.includes(id)||moonSource||galileanSource||outerMoonSource||uranianSource);
 const request=clampedRequest(r),clamped=request!==null,requestedUTC=clamped?new Date(request).toISOString():null;
 const label=isDatedGameSnapshotMode(r.mode)?(id==null?(clamped?'Historical NASA/JPL snapshot; other catalogue bodies approximate':'Dated NASA/JPL snapshot; other catalogue bodies approximate'):measured?(clamped?'Historical NASA/JPL snapshot centre':'Dated NASA/JPL snapshot centre'):(clamped?'Approximate catalogue body at nearest NASA/JPL reference date':'Approximate catalogue body at snapshot epoch')):'Approximate catalogue snapshot (outside dated coverage)';
 const moonLabel=uranianSource?' · NASA/JPL Horizons ura184_merged Uranus-relative centre':id==null&&r.mode===URANIAN?' · Phobos/Deimos, Galilean moons, Titan/Enceladus/Triton, Ariel/Umbriel/Titania/Oberon/Miranda source included':moonSource?' · NASA/JPL Horizons mar099 Mars-relative centre':galileanSource?' · NASA/JPL Horizons jup365_merged Jupiter-relative centre':outerMoonSource?(id==='triton'?' · NASA/JPL Horizons nep098_merged Neptune-relative centre':' · NASA/JPL Horizons sat441l Saturn-relative centre'):id==null&&r.mode===OUTER_MOONS?' · Phobos/Deimos, Galilean moons, Titan/Enceladus/Triton source included':id==null&&r.mode===GALILEAN?' · Phobos/Deimos + Galilean moons source included':r.mode===MARS_MOONS&&id==null?' · Phobos/Deimos source included':'';
 const note=clamped?' · nearest supported epoch; requested date '+requestedUTC+' outside source coverage':'';
 return {mode:r.mode,epochUTC:day,bodySource:measured?'dated-horizons':'approximate',label:label+moonLabel+' · '+day+note,referenceOnly:true,...(uranianSource?{provenanceAsset:'horizons-uranian-20261226-provenance.json'}:moonSource?{provenanceAsset:'horizons-mars-moons-20261226-provenance.json'}:galileanSource?{provenanceAsset:'horizons-galilean-20261226-provenance.json'}:outerMoonSource?{provenanceAsset:'horizons-outer-moons-20261226-provenance.json'}:{}),...(clamped?{coverageClamped:true,requestedEpochUTC:requestedUTC}:{})};
}
export function gameSourceShortLabel(owner,id){
 const source=gameCelestialSource(owner,id);
 return source.bodySource==='dated-horizons'?(source.coverageClamped?'JPL HISTORICAL':'JPL SNAPSHOT'):source.epochUTC?(source.coverageClamped?'APPROX AT JPL DATE':'APPROX SNAPSHOT'):'LEGACY APPROX';
}

export function gameHasDatedMarsMoons(owner){return withMarsMoons(reference(owner)?.mode);}
export function gameHasDatedGalileanMoons(owner){return withGalilean(reference(owner)?.mode);}
export function gameHasDatedOuterMoons(owner){return withOuter(reference(owner)?.mode);}
export function gameHasDatedUranianMoons(owner){return reference(owner)?.mode===URANIAN;}
