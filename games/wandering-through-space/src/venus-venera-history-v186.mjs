// Historical published summaries only: never feed these to weather, physics,
// terrain, mission clock, inventory or save. No raw telemetry was available.
export const VENERA_HISTORY_URL=new URL('../assets/planetary/venus/history/venera-published.json',import.meta.url).href;
const records=new WeakMap();
const eligible=v=>v?.active===true&&v.id==='venus'&&v.measured===false&&v.kind!=='venus-ovda-regional-observation'&&v.profile?.terrain?.georeferenced===false;
export function validateVeneraHistory(d){
 const expected=[
 ['Venera 8','1972-07-22',741,7,'K',93,1.5,'kgf/cm²',null],
 ['Venera 9','1975-10-22',455,5,'°C',85,3,'atm',[.4,.7,2940]],
 ['Venera 10','1975-10-25',464,5,'°C',91,3,'atm',[.8,1.3,90]]];
 if(d?.schema!=='xh-venus-venera-published-v1'||d.historical!==true||d.live!==false||d.rawSeries!==false||d.units?.kelvinOffsetC!==273.15||d.units?.paPerKgfCm2!==98066.5||d.units?.paPerAtm!==101325||!Array.isArray(d.records)||d.records.length!==expected.length||
 d.windSource?.url!=='https://ntrs.nasa.gov/citations/20220005717'||d.windSource.durationURL!=='https://doi.org/10.1029/2025JE009133'||d.locationSource?.url!=='https://ntrs.nasa.gov/api/citations/19930005100/downloads/19930005100.pdf#page=25'||d.archiveURL!=='https://pds-atmospheres.nmsu.edu/Venus/venus.html')throw Error('Unexpected Venera source metadata');
 for(const [i,e] of d.records.entries()){
  const [mission,date,t,tu,tunit,p,pu,punit,w]=expected[i],urls=['https://doi.org/10.1016/0019-1035(73)90014-6','https://ntrs.nasa.gov/citations/20240000076'];
  const dateURL=['https://atmos.nmsu.edu/data_and_services/atmospheres_data/VENUS_VENERA/venus.html','https://nssdc.gsfc.nasa.gov/imgcat/html/object_page/v09_lander.html','https://nssdc.gsfc.nasa.gov/imgcat/html/object_page/v10_lander.html'][i];
  if(e.mission!==mission||e.landingDate!==date||e.temperature?.value!==t||e.temperature.uncertainty!==tu||e.temperature.unit!==tunit||e.pressure?.value!==p||e.pressure.uncertainty!==pu||e.pressure.unit!==punit||e.ptURL!==urls[i===0?0:1]||
  e.dateURL!==dateURL||typeof e.ptSource!=='string'||typeof e.location!=='string'||(w===null?e.wind!==null:e.wind?.minMps!==w[0]||e.wind.maxMps!==w[1]||e.wind.durationSeconds!==w[2]||e.wind.method!=='Direct cup anemometer'||e.wind.direction!==null))throw Error('Unexpected Venera published record');
 }
 return d;
}
export function formatVeneraRecord(e){
 const t=e.temperature,p=e.pressure,k=t.value+(t.unit==='°C'?273.15:0),factor=p.unit==='atm'?101325:98066.5;
 return {temperatureOriginal:t.value+' ± '+t.uncertainty+' '+t.unit,temperatureK:k.toFixed(0)+' ± '+t.uncertainty+' K',
 pressureOriginal:p.value+' ± '+p.uncertainty+' '+p.unit,pressureMPa:(p.value*factor/1e6).toFixed(2)+' ± '+(p.uncertainty*factor/1e6).toFixed(2)+' MPa',
 wind:e.wind?e.wind.minMps.toFixed(1)+'–'+e.wind.maxMps.toFixed(1)+' m/s · '+(e.wind.durationSeconds>=60&&e.wind.durationSeconds%60===0?e.wind.durationSeconds/60+' min':e.wind.durationSeconds+' s')+' record':'Not included: no verified direct landed wind record in this source.'};
}
const node=(doc,tag,text)=>{const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
function para(doc,text){const p=node(doc,'p',text);p.style.cssText='font-size:12px;line-height:1.48;margin:6px 0;overflow-wrap:anywhere';return p;}
function link(doc,title,url){const a=node(doc,'a',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.style.cssText='display:inline-block;min-height:28px;padding-block:5px;color:#e8e8e8;overflow-wrap:anywhere';return a;}
function refs(doc,...items){const e=node(doc,'div');e.style.cssText='display:flex;gap:8px;flex-wrap:wrap';e.append(...items);return e;}
export function renderVeneraHistory(doc,content,data){
 const d=validateVeneraHistory(data),title=node(doc,'h4','Historical landed observations · Venera 8, 9 and 10');title.style.cssText='font-size:14px;margin:8px 0;color:#eee';
 const note=para(doc,'These are published mission-summary measurements, not calibrated raw time series or simultaneous samples. The local Venus map is an unregistered terrain reconstruction. Historical sites are not the player’s position. The game HUD remains a separate simulation, not a live forecast.');
 const list=node(doc,'div');list.style.cssText='display:grid;gap:8px;min-width:0';
 for(const e of d.records){const f=formatVeneraRecord(e),card=node(doc,'article');card.style.cssText='padding:8px;border:1px solid #444;border-radius:5px;min-width:0;overflow-wrap:anywhere';const h=node(doc,'h5',e.mission+' · '+e.landingDate+' (landing)');h.style.cssText='font-size:13px;margin:0 0 5px';
  card.append(h,para(doc,e.location),para(doc,'Ambient temperature: '+f.temperatureOriginal+(e.temperature.unit==='K'?'':' (≈ '+f.temperatureK+')')+'.'),para(doc,'Surface pressure: '+f.pressureOriginal+' (≈ '+f.pressureMPa+').'),para(doc,'Surface wind: '+f.wind+(e.wind?'. Direct cup anemometer, direction not reported here.':'')),para(doc,e.ptSource),refs(doc,link(doc,'P/T publication ↗',e.ptURL),link(doc,'Landing date record ↗',e.dateURL)));list.append(card);
 }
 content.replaceChildren(title,note,list,para(doc,'Pressure units are retained as printed: historical kgf/cm² is not bar, and atm is not bar. Converted SI values are rounded. ± values are published source uncertainties, not newly estimated error bars.'),para(doc,'The Venera 9 and 10 cup-anemometer speed ranges are historical short records. NASA’s review reports large wind measurement uncertainty (up to ±50%); not a separately established error bar for each endpoint. No wind direction, Venera 8 wind estimate, Venera 13/14 indirect wind retrieval or present conditions inferred.'),
 para(doc,'Credit: '+d.credit),refs(doc,link(doc,'NASA wind report ↗',d.windSource.url),link(doc,'Record-duration reference ↗',d.windSource.durationURL),link(doc,'Estimated site circles ↗',d.locationSource.url),link(doc,'NASA PDS Venus archive ↗',d.archiveURL)));
 return list;
}
export function clearVenusVeneraReference(world){const r=records.get(world);if(!r)return false;records.delete(world);r.controller?.abort();r.details.removeEventListener?.('toggle',r.toggle);r.details.remove();return true;}
export function mountVenusVeneraReference(world,doc=globalThis.document,{fetchImpl=globalThis.fetch}={}){
 const v=world?.planetSurface;if(!eligible(v)){if(world)clearVenusVeneraReference(world);return false;}
 if(world.atlasBridge?.active)return false;
 const old=records.get(world);if(old?.survey===v)return true;if(old)clearVenusVeneraReference(world);
 const anchor=doc?.getElementById?.('waypoint-label');if(!anchor?.insertAdjacentElement||!doc?.createElement)return false;
 const details=node(doc,'details');details.id='venus-venera-history';details.style.cssText='background:#191919;color:#dedede;border:1px solid #4a4a4a;border-radius:7px;margin:9px 0;max-width:100%;padding:5px 8px';
 const summary=node(doc,'summary','Historical Venus weather · Venera landers');summary.style.cssText='min-height:44px;display:list-item;cursor:pointer;line-height:1.45;padding-block:10px;font-size:13px;font-weight:600;overflow-wrap:anywhere';
 const content=node(doc,'div');content.setAttribute('aria-live','polite');content.style.cssText='min-width:0;max-width:100%;overflow-wrap:anywhere';details.append(summary,content);anchor.insertAdjacentElement('afterend',details);
 const r={survey:v,details,content,pending:false,done:false,controller:null,toggle:null};records.set(world,r);
 const current=()=>records.get(world)===r&&world.planetSurface===v&&eligible(v);
 async function load(){
  if(!current()||r.pending||r.done||!details.open||world.atlasBridge?.active)return false;
  r.pending=true;r.controller=new AbortController();content.replaceChildren(para(doc,'Loading historical Venera published measurements…'));
  try{const response=await fetchImpl(VENERA_HISTORY_URL,{signal:r.controller.signal});if(!response.ok)throw Error('Historical source unavailable');const d=validateVeneraHistory(await response.json());if(!current())return false;renderVeneraHistory(doc,content,d);r.done=true;return true;}
  catch(error){if(current()){const retry=node(doc,'button','Retry historical source');retry.type='button';retry.className='map-clear';retry.addEventListener('click',load);content.replaceChildren(para(doc,'Historical source could not load. No substitute or live value shown.'),retry);}return false;}
  finally{r.pending=false;r.controller=null;}
 }
 r.toggle=()=>{if(details.open)void load();};details.addEventListener('toggle',r.toggle);return true;
}
