// A fictional game scene may use a fixed scientific reference snapshot. It
// never requests live ephemerides, extrapolates a measured source, or migrates
// an existing ship/route. Legacy saves remain in their previous game catalogue.
import {extensionDate,extendedMajorGame,extendedMajorInfo,extendedMoonRelativeGame,extendedMoonInfo} from './horizons-extension-cache-v207.mjs';
import {BODIES,positionKm} from './cosmos-data-v160.mjs';
import {HORIZONS_REFERENCE,isHorizonsDate,horizonsGameCenterKm} from './solar-ephemeris-v176.mjs';
import {marsMoonRelativeGameKm,MARS_MOON_REFERENCE} from './mars-moon-ephemeris-v180.mjs';
import {galileanRelativeGameKm,GALILEAN_REFERENCE} from './galilean-ephemeris-v181.mjs';
import {outerMoonRelativeGameKm,outerMoonParent,OUTER_MOON_REFERENCE} from './outer-moon-ephemeris-v182.mjs';
import {uranianRelativeGameKm,URANIAN_REFERENCE} from './uranian-ephemeris-v184.mjs';
import {DATED_URANIAN_SNAPSHOT as URANIAN,DATED_OUTER_MOONS_SNAPSHOT as OUTER_MOONS,DATED_MARS_MOONS_SNAPSHOT as MARS_MOONS,DATED_GALILEAN_SNAPSHOT as GALILEAN,APPROX_SNAPSHOT as APPROX,SNAPSHOT_COVERAGE,isDatedGameSnapshotMode,DATED_EXTENSION_SNAPSHOT as EXT,snapshotCoverageForMode,EXTENSION_COVERAGE} from './game-celestial-reference-mode-v177.mjs';
if(!extensionDate(EXTENSION_COVERAGE.startMs)||!extensionDate(EXTENSION_COVERAGE.endMs))throw Error('Extension coverage mismatch');
if(HORIZONS_REFERENCE.startMs!==SNAPSHOT_COVERAGE.startMs||HORIZONS_REFERENCE.endMs!==SNAPSHOT_COVERAGE.endMs)throw Error('Dated game snapshot coverage mismatch');
const withMarsMoons=mode=>mode===MARS_MOONS||mode===GALILEAN||mode===OUTER_MOONS||mode===URANIAN||mode===EXT;
const withGalilean=mode=>mode===GALILEAN||mode===OUTER_MOONS||mode===URANIAN||mode===EXT;
const withOuter=mode=>mode===OUTER_MOONS||mode===URANIAN||mode===EXT;
const withUranian=mode=>mode===URANIAN||mode===EXT;
const datedForMode=(mode,ms)=>{const c=snapshotCoverageForMode(mode);return isDatedGameSnapshotMode(mode)&&Number.isFinite(ms)&&ms>=c.startMs&&ms<=c.endMs;};
const bodies=new Map(BODIES.map(b=>[b.id,b])),cache=new WeakMap;
function reference(owner){
 const r=owner?.celestialReference;
 if(r?.mode===EXT&&!extensionDate(r.epochMs))throw Error('Saved January source epoch outside verified segment');
 if(!r||!Number.isFinite(r.epochMs))return null;
 if(datedForMode(r.mode,r.epochMs)||r.mode===APPROX)return r;
 return null;
}
function clampedRequest(r){
 const request=r?.requestedEpochMs;
 if(!isDatedGameSnapshotMode(r?.mode)||r.coverageClamped!==true||!Number.isFinite(request)||Math.abs(request)>8640000000000000||datedForMode(r.mode,request))return null;
 const coverage=snapshotCoverageForMode(r.mode);const nearest=Math.max(coverage.startMs,Math.min(coverage.endMs,request));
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
  let measured=r.mode===EXT?extendedMajorGame(id,r.epochMs):isDatedGameSnapshotMode(r.mode)?horizonsGameCenterKm(id,r.epochMs):null;
  // Only the new version interprets Phobos/Deimos using the second dataset.
  // v176-era saves retain the old approximate moon offset exactly.
  if(!measured&&withMarsMoons(r.mode)&&MARS_MOON_REFERENCE.ids.includes(id)){const moon=(r.mode===EXT?extendedMoonRelativeGame(id,r.epochMs):marsMoonRelativeGameKm(id,r.epochMs)),mars=snapshotCenter(r,'mars');if(!moon)throw Error('Mars moon dated reference missing');measured=moon.map((x,i)=>x+mars[i]);}
  // A v181 fresh reference adds the Galilean source without reinterpreting
  // the earlier v180, v176 or approximate snapshots.
  if(!measured&&withGalilean(r.mode)&&GALILEAN_REFERENCE.ids.includes(id)){const moon=(r.mode===EXT?extendedMoonRelativeGame(id,r.epochMs):galileanRelativeGameKm(id,r.epochMs)),jupiter=snapshotCenter(r,'jupiter');if(!moon)throw Error('Galilean dated reference missing');measured=moon.map((x,i)=>x+jupiter[i]);}
  // Only v182 fresh references add the verified outer moon centres.
  if(!measured&&withOuter(r.mode)&&OUTER_MOON_REFERENCE.ids.includes(id)){const relative=(r.mode===EXT?extendedMoonRelativeGame(id,r.epochMs):outerMoonRelativeGameKm(id,r.epochMs)),parent=outerMoonParent(id);if(!relative||!parent)throw Error('Outer moon dated reference missing');const centre=snapshotCenter(r,parent);measured=relative.map((x,i)=>x+centre[i]);}
  if(!measured&&withUranian(r.mode)&&URANIAN_REFERENCE.ids.includes(id)){const relative=(r.mode===EXT?extendedMoonRelativeGame(id,r.epochMs):uranianRelativeGameKm(id,r.epochMs)),centre=snapshotCenter(r,'uranus');if(!relative)throw Error('Uranian dated reference missing');measured=relative.map((x,i)=>x+centre[i]);}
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
 const uranianSource=withUranian(r.mode)&&URANIAN_REFERENCE.ids.includes(id);
 const measured=isDatedGameSnapshotMode(r.mode)&&(id==null||HORIZONS_REFERENCE.ids.includes(id)||moonSource||galileanSource||outerMoonSource||uranianSource);
 const request=clampedRequest(r),clamped=request!==null,requestedUTC=clamped?new Date(request).toISOString():null;
 const label=isDatedGameSnapshotMode(r.mode)?(id==null?(clamped?'Historical NASA/JPL snapshot; other catalogue bodies approximate':'Dated NASA/JPL snapshot; other catalogue bodies approximate'):measured?(clamped?'Historical NASA/JPL snapshot centre':'Dated NASA/JPL snapshot centre'):(clamped?'Approximate catalogue body at nearest NASA/JPL reference date':'Approximate catalogue body at snapshot epoch')):'Approximate catalogue snapshot (outside dated coverage)';
 const moonLabel=uranianSource?' · NASA/JPL Horizons ura184_merged Uranus-relative centre':id==null&&withUranian(r.mode)?' · Phobos/Deimos, Galilean moons, Titan/Enceladus/Triton, Ariel/Umbriel/Titania/Oberon/Miranda source included':moonSource?' · NASA/JPL Horizons mar099 Mars-relative centre':galileanSource?' · NASA/JPL Horizons jup365_merged Jupiter-relative centre':outerMoonSource?(id==='triton'?' · NASA/JPL Horizons nep098_merged Neptune-relative centre':' · NASA/JPL Horizons sat441l Saturn-relative centre'):id==null&&r.mode===OUTER_MOONS?' · Phobos/Deimos, Galilean moons, Titan/Enceladus/Triton source included':id==null&&r.mode===GALILEAN?' · Phobos/Deimos + Galilean moons source included':r.mode===MARS_MOONS&&id==null?' · Phobos/Deimos source included':'';
 const extensionInfo=r.mode===EXT&&id?(extendedMajorInfo(id,r.epochMs)||extendedMoonInfo(id,r.epochMs)):null;
 const note=clamped?' · nearest supported epoch; requested date '+requestedUTC+' outside source coverage':'';
 return {mode:r.mode,epochUTC:day,bodySource:measured?'dated-horizons':'approximate',label:label+moonLabel+' · '+day+note,referenceOnly:true,...(uranianSource?{provenanceAsset:'horizons-uranian-20261226-provenance.json'}:moonSource?{provenanceAsset:'horizons-mars-moons-20261226-provenance.json'}:galileanSource?{provenanceAsset:'horizons-galilean-20261226-provenance.json'}:outerMoonSource?{provenanceAsset:'horizons-outer-moons-20261226-provenance.json'}:{}),...(extensionInfo?{provenanceAsset:extensionInfo.provenanceAsset}:{}),...(clamped?{coverageClamped:true,requestedEpochUTC:requestedUTC}:{})};
}
export function gameSourceShortLabel(owner,id){
 const source=gameCelestialSource(owner,id);
 return source.bodySource==='dated-horizons'?(source.coverageClamped?'JPL HISTORICAL':'JPL SNAPSHOT'):source.epochUTC?(source.coverageClamped?'APPROX AT JPL DATE':'APPROX SNAPSHOT'):'LEGACY APPROX';
}

export function gameHasDatedMarsMoons(owner){return withMarsMoons(reference(owner)?.mode);}
export function gameHasDatedGalileanMoons(owner){return withGalilean(reference(owner)?.mode);}
export function gameHasDatedOuterMoons(owner){return withOuter(reference(owner)?.mode);}
export function gameHasDatedUranianMoons(owner){return withUranian(reference(owner)?.mode);}
