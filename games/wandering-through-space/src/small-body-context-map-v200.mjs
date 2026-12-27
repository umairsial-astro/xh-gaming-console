// Optional measured-epoch references in the game's existing Solar System map.
// No flight routes, destinations, object mesh, saved markers or collision.
import {gameCelestialSource} from './game-celestial-reference-v177.mjs';
const state=new WeakMap(),valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
export const SMALL_BODY_MAP_IDS=Object.freeze(['ceres','vesta','pallas','haumea','makemake','eris']);
const AU=149597870.7,fmt=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:4});
export function smallBodyMapEpoch(f){const source=gameCelestialSource(f,'mars');return source.bodySource==='dated-horizons'&&source.epochUTC?Date.parse(source.epochUTC):null;}
function snapshot(w){let s=state.get(w);if(!s){s={enabled:false,epoch:null,points:null,token:0,loading:false,error:false};state.set(w,s);}const epoch=smallBodyMapEpoch(w.m?.astraNavigation);if(s.epoch!==epoch){s.enabled=false;s.points=null;s.loading=false;s.error=false;s.epoch=epoch;s.token++;}return s;}
export function smallBodyMapLayer(w,kind){if(kind!=='solar')return null;const s=snapshot(w);return s.enabled&&s.points&&!s.loading?{epochMs:s.epoch,points:s.points}:null;}
export async function setSmallBodyMapLayer(w,enabled,{load=()=>import('./small-body-atlas-v183.mjs'),refresh=()=>{}}={}){
 const s=snapshot(w),token=++s.token;s.enabled=enabled===true;s.error=false;s.loading=false;
 if(!s.enabled){refresh();return false;}if(!Number.isFinite(s.epoch)){s.enabled=false;refresh();return false;}
 if(s.points){refresh();return true;}
 s.loading=true;refresh();
 try{const api=await load();if(w.disposed||token!==s.token||s.epoch!==smallBodyMapEpoch(w.m?.astraNavigation))return false;
  if(!api.isSmallBodyDate(s.epoch))throw Error('Dated small body coverage unavailable');
  await api.prepareSmallBodySource?.(s.epoch,{stillCurrent:()=>!w.disposed&&token===s.token&&s.epoch===smallBodyMapEpoch(w.m?.astraNavigation)});if(w.disposed||token!==s.token||s.epoch!==smallBodyMapEpoch(w.m?.astraNavigation))return false;
  const points=SMALL_BODY_MAP_IDS.map(id=>{const o=api.smallBodyObject(id),p=api.smallBodyCenterKm(id,s.epoch);if(!o||!valid(p))throw Error('Missing '+id);return Object.freeze({id,label:o.name,position:Object.freeze(p.slice()),source:'dated-horizons',referenceOnly:true,diameterKm:o.diameterKm});});
  s.points=Object.freeze(points);s.loading=false;refresh();return true;
 }catch{if(token===s.token&&!w.disposed){s.enabled=false;s.loading=false;s.error=true;refresh();}return false;}
}
export function smallBodyMapDetail(layer){return layer?' Hollow squares: six dated JPL small-body catalogue centres at '+new Date(layer.epochMs).toISOString()+'; symbols mark positions, not body sizes. Reference only, not course destinations.':'';}
export function smallBodyMapList(layer,observer,origin){if(!layer||!valid(observer)||!valid(origin))return '';return layer.points.map(p=>{const dist=Math.hypot(...p.position.map((v,i)=>v-observer[i])),solar=Math.hypot(...p.position.map((v,i)=>v-origin[i]));return p.label+' — Sun '+fmt(solar/AU)+' AU · Astra '+fmt(dist/AU)+' AU';}).join('\n');}
export function syncSmallBodyMapUI(w,model,doc=document){
 const panel=doc.getElementById('station-small-body-layer');if(!panel)return false;
 if(model?.kind!=='solar'||w.atlasBridge?.active){panel.hidden=true;return false;}
 const get=id=>doc.getElementById(id),toggle=get('station-small-body-toggle'),status=get('station-small-body-status'),list=get('station-small-body-list');if(!toggle||!status||!list)return false;
 const s=snapshot(w),layer=smallBodyMapLayer(w,'solar');panel.hidden=false;toggle.checked=s.enabled;toggle.disabled=!Number.isFinite(s.epoch);
 const set=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
 set(status,!Number.isFinite(s.epoch)?'This game save has no supported dated source epoch; no small-body markers are shown.':s.loading?'Loading existing JPL dated source…':s.error?'Source unavailable. Toggle again to retry.':layer?'JPL Horizons · '+new Date(layer.epochMs).toISOString()+' · hollow squares are catalogue positions, not body sizes or destinations.':'Optional six dated catalogue centres. No additional flight routes.');
 list.hidden=!layer;set(list,layer?smallBodyMapList(layer,model.position,model.origin):'');
 toggle.onchange=()=>{const refresh=()=>{if(!w.disposed&&w.overlay==='map'&&!w.atlasBridge?.active&&w.activeAstra?.())w.map?.(get('large-map'),true);};return setSmallBodyMapLayer(w,toggle.checked,{refresh});};
 return true;
}
export function hideSmallBodyMapUI(doc=document){const panel=doc.getElementById('station-small-body-layer');if(panel)panel.hidden=true;}
