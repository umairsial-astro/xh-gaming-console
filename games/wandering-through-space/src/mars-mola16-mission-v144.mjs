// Optional mission lifecycle for the staged NASA source DEM. The saved source
// region must be restored BEFORE the SurfaceWorld constructor if it was used.
import {MOLA16,createMola16Store,mola16KeysAround,mola16KeysForBounds} from './mars-mola16-v144.mjs';
import {validGeodesic,geodesicCoordinates} from './mars-geodesic-flight-v133.mjs';
import {groundCoordinates,activeGroundCoordinates} from './mars-ground-frame-v134.mjs';
import {manualMappedLocation} from './manual-space-state-v124.mjs';
const sessions=new WeakMap();
export async function prepareMola16Mission(m,{fetchImpl=globalThis.fetch,stillCurrent=()=>true}={}){
 if(!stillCurrent()||!m||typeof m!=='object')return {ok:false,reason:'No saved mission'};
 if(sessions.has(m))return {ok:true,store:sessions.get(m).store};
 const store=createMola16Store({fetchImpl}),saved=m.mola16Source;
 if(saved!==undefined&&saved!==null){if(saved.version!==1||saved.source!==MOLA16.id||!Array.isArray(saved.keys)||!saved.keys.length||saved.keys.length>9){store.dispose({terrainInactive:true});return {ok:false,reason:'Saved source region metadata could not be validated'};}
  const next=await store.prepareKeys(saved.keys);if(!next.ok){store.dispose({terrainInactive:true});return {ok:false,reason:'Saved NASA source region unavailable; retry without changing mission elevation'};}
  if(!stillCurrent()){store.dispose({terrainInactive:true});return {ok:false,reason:'Source preparation canceled'};}const committed=store.commit(next,{terrainInactive:true});if(!committed.ok){store.dispose({terrainInactive:true});return committed;}
 }
 if(!stillCurrent()){store.dispose({terrainInactive:true});return {ok:false,reason:'Source preparation canceled'};}sessions.set(m,{store,pending:false,lastAttempt:-Infinity,wanted:null});return {ok:true,store};
}
export function releaseMola16Mission(m,{expectedStore}={}){const s=sessions.get(m);if(!s||expectedStore&&s.store!==expectedStore)return;sessions.delete(m);s.store.dispose({terrainInactive:true});}
function currentLocation(m){
 if(m.carrierVisit||m.planetExpedition||m.surface?.interior)return null;
 const q=m.manualSpace,a=m.spaceTravel?.anchor;
 if(q&&a){if(q.emergency||m.vehicleControl?.owner!=='surveyor')return null;const geo=validGeodesic(q.geodesic)?geodesicCoordinates(q.geodesic):groundCoordinates(a.groundFrame||null,a.x+q.positionM[0],a.z+q.positionM[2]);const loc=manualMappedLocation(m);return {geo,inactive:!m.pendingGroundReady&&Number.isFinite(loc?.clearanceM)&&loc.clearanceM>25000};}
 if(m.spaceTravel)return null;const f=m.surface?.flight,p=m.player?.positionM;if(!p)return null;return {geo:activeGroundCoordinates(f?.piloting?f.x:p[0],f?.piloting?f.z:p[2]),inactive:false};
}
const marginFor=lat=>1.1/Math.max(.01,Math.cos(lat*Math.PI/180));
export function mola16ViewKeys(geo){if(!geo||!Number.isFinite(geo.latitudeDeg+geo.longitudeDeg)||Math.abs(geo.latitudeDeg)>90)return [];const lat=geo.latitudeDeg,lon=geo.longitudeDeg,latPad=2.2,lonPad=Math.min(180,2.2/Math.max(.01,Math.cos(lat*Math.PI/180))),keys=mola16KeysForBounds(lon-lonPad,Math.max(-90,lat-latPad),lon+lonPad,Math.min(90,lat+latPad));return keys.length<=9&&keys.length?keys:mola16KeysAround(lat,lon);}
const candidateCovers=(next,geo,guard)=>mola16KeysForBounds(geo.longitudeDeg-guard,Math.max(-90,geo.latitudeDeg-guard),geo.longitudeDeg+guard,Math.min(90,geo.latitudeDeg+guard)).every(k=>next.tiles.has(k));
export function tickMola16Mission(world,now=performance.now()){
 const m=world?.m,s=m&&sessions.get(m);if(!s||world.disposed)return;
 const l=currentLocation(m);if(!l)return;const {geo,inactive}=l;if(!geo||!Number.isFinite(geo.latitudeDeg+geo.longitudeDeg))return;
 const current=s.store.keys();if(!inactive&&!current.length)return; // never swap source under legacy/active MOLA4 surface
 const keys=mola16ViewKeys(geo);if(!keys.length||keys.every(k=>current.includes(k))||s.pending||now-s.lastAttempt<8000)return;
 s.lastAttempt=now;s.pending=true;
 const host=world.stage?.host; if(host)host.dataset.mola16Source='loading source region · previous terrain retained';
 s.store.prepareKeys(keys).then(next=>{
  if(world.disposed||sessions.get(m)!==s)return;
  const latest=currentLocation(m);if(!next.ok||!latest){if(host)host.dataset.mola16Source='source unavailable · previous terrain retained';return;}
  const guard=marginFor(latest.geo.latitudeDeg);
  const currentKeys=s.store.keys(),inactiveSafe=latest.inactive&&candidateCovers(next,latest.geo,.5);
  // On active ground protect a true ~65km visual/collision guard. Near poles a
  // narrow longitude window cannot guarantee this; wait for an inactive view.
  if(!inactiveSafe&&(!currentKeys.length||guard>14)){if(host)host.dataset.mola16Source='region ready · deferred until safe terrain handoff';return;}
  const commit=s.store.commit(next,{terrainInactive:inactiveSafe,protectedGeo:latest.geo,guardLatDegrees:1.1,guardLonDegrees:guard});
  if(commit.ok){m.mola16Source={version:1,source:MOLA16.id,keys:s.store.keys()};if(host)host.dataset.mola16Source='NASA PDS MOLA16 3.705km posting · higher-priority Gale sources retained';}
  else if(host)host.dataset.mola16Source='region ready · previous terrain retained';
 }).finally(()=>{s.pending=false;});
}
// Root can wrap whichever final SurfaceWorld subclass is current. This mixin
// never changes camera, control owner, player position, or flight inputs.
export const withMola16SurfaceWorld=Base=>class extends Base{
 cameraFrame(t=0,input=this.input()){const out=super.cameraFrame(t,input);tickMola16Mission(this);return out;}
 destroy(){const result=super.destroy();releaseMola16Mission(this.m);return result;}
};
