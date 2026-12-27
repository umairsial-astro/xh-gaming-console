// A dated source-only comparison. Never modifies the simulated environment,
// clock, flight/terrain state, inventory, coordinates, or saved mission.
export const GALE_REMS_URL=new URL('../assets/planetary/mars/rems/sol30-summary.json',import.meta.url).href;
const archive='https://atmos.nmsu.edu/PDS/data/PDS4/msl_rems_bundle/data_calibrated/SOL_00001_00089/SOL00030/';
const pds='https://doi.org/10.17189/vwva-ms24',minSamples=30,records=new WeakMap();
const viable=v=>v?.active===true&&v.id==='mars'&&v.measured===true&&v.field?.measuredSourceValidated===true&&v.field.siteName==='Gale Crater representative site';
function statOK(s,n){return Number.isInteger(s?.count)&&s.count>=0&&s.count<=n&&(s.count===0?s.median===null&&s.min===null&&s.max===null:[s.median,s.min,s.max].every(v=>Number.isFinite(v)&&v>0)&&s.min<=s.median&&s.median<=s.max);}
export function validateGaleREMS(d){
 if(d?.schema!=='xh-gale-rems-sol30-v1'||d.sol!==30||d.historical!==true||d.live!==false||d.doi!==pds||d.directory!==archive||d.utcStart!=='2012-09-05T09:38:20.961Z'||d.utcStop!=='2012-09-06T10:17:10.784Z'||d.position?.matchedGeometryRows!==25393||d.position.stationary!==true||d.position.xNorthM!==-43.86||d.position.yWestM!==-67.2||d.position.zUpM!==-1.74||d.position.roverVelocityMPerHour!==0||d.selection?.ambientCode!=='111XX1111'||d.selection.ambientField!=='AMBIENT_TEMP'||d.selection.ambientUnit!=='K'||d.selection.pressureUnit!=='Pa'||d.selection.pressureCode!=='11'||d.selection.pressureConfig!=='2H'||d.selection.pressureReportedAbsoluteAccuracyPa!==2.7||d.selection.displayMinValidSamples!==minSamples||d.sourceProducts?.['PA.TAB']?.file!=='RME_400109702RMD00300000000_______PA.TAB'||d.sourceProducts?.['ADR.TAB']?.file!=='RME_400109702ADR00300000000_______P9.TAB'||!Array.isArray(d.bins)||d.bins.length!==24)throw Error('Unexpected REMS source metadata');
 let n=0,t=0,p=0,tBins=0,pBins=0;
 for(const [i,b] of d.bins.entries()){if(b.hourLMST!==i||!Number.isInteger(b.records)||b.records<0||!statOK(b.ambientK,b.records)||!statOK(b.pressurePa,b.records))throw Error('Invalid REMS source sample bin');n+=b.records;t+=b.ambientK.count;p+=b.pressurePa.count;tBins+=b.ambientK.count>=minSamples;pBins+=b.pressurePa.count>=minSamples;}
 if(n!==25393||t!==7545||p!==24133||tBins!==16||pBins!==24||d.counts?.totalRecords!==n||d.counts.ambientAccepted!==t||d.counts.pressureAccepted!==p||d.counts.ambientDisplayedBins!==tBins||d.counts.pressureDisplayedBins!==pBins)throw Error('REMS source sample count mismatch');
 return d;
}
const hh=n=>String(n).padStart(2,'0');
export function formatREMSBin(b){
 const cell=(s,u)=>s.count===0?{value:'—',note:'n=0 · no qualifying data',label:'No qualifying '+u+' samples'}:s.count<minSamples?{value:'—',note:'n='+s.count+' · sparse',label:'Only '+s.count+' qualifying samples; median withheld'}:{value:s.median.toFixed(1)+' '+u,note:'n='+s.count,label:'Median '+s.median+' '+u+'; qualifying samples '+s.count+'; observed retained sample range '+s.min+'–'+s.max+' '+u};
 return {time:hh(b.hourLMST)+':00–'+hh(b.hourLMST+1)+':00',air:cell(b.ambientK,'K'),pressure:cell(b.pressurePa,'Pa')};
}
function node(doc,tag,text){const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;return e;}
function paragraph(doc,text,style={}){const p=node(doc,'p',text);Object.assign(p.style,{fontSize:'12px',lineHeight:'1.48',margin:'7px 0',overflowWrap:'anywhere'},style);return p;}
function emphasize(doc,text){const e=node(doc,'b',text);e.style.color='#f2f2f2';return e;}
function link(doc,text,url){const a=node(doc,'a',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.style.cssText='display:inline-block;overflow-wrap:anywhere;color:#e8e8e8;min-height:28px;padding-block:5px';return a;}
export function renderGaleREMS(doc,content,data){
 const d=validateGaleREMS(data),c=d.counts;
 const title=node(doc,'h4','Curiosity rover observations · Sol 30');title.style.cssText='font-size:14px;margin:8px 0;color:#eee';
 const period=paragraph(doc,'5–6 September 2012 UTC · 24-hour local mean solar time (LMST) on Mars. Source UTC: '+d.utcStart+' to '+d.utcStop+'.');
 const loc=paragraph(doc,'Same crater, different location: ADR places the stationary rover 43.86 m south, 67.20 m east and 1.74 m below its landing reference (MSL_TOPO; all 25,393 times matched). Not the player or this map crop.');
 const limits=paragraph(doc,'The game HUD remains a separate illustrative simulation. No live forecast, wind inference, ground-temperature substitution or entry effects. REMS sampled up to 1 Hz in short observing windows; these are medians of qualifying records, not continuous hourly averages.');
 const stats=paragraph(doc,'Retained: '+c.ambientAccepted.toLocaleString('en-US')+' ambient air estimates (16/24 displayed hours) · '+c.pressureAccepted.toLocaleString('en-US')+' pressures (24/24 hours) from '+c.totalRecords.toLocaleString('en-US')+' records. “—” means no estimate shown; counts under 30 are sparse, not zero temperature.');
 const table=node(doc,'table');table.setAttribute('aria-label','Historical Curiosity REMS hourly sample medians and counts');table.style.cssText='width:100%;max-width:100%;table-layout:fixed;border-collapse:collapse;font-size:12px;line-height:1.35;overflow-wrap:anywhere';
 const cap=node(doc,'caption','Observed sample medians · not live');cap.style.cssText='text-align:left;font-weight:600;margin:5px 0';table.append(cap);
 const header=node(doc,'thead'),hr=node(doc,'tr');for(const [text,width] of [['LMST','34%'],['Ambient air (K)','33%'],['Pressure (Pa)','33%']]){const th=node(doc,'th',text);th.scope='col';th.style.cssText='width:'+width+';text-align:left;vertical-align:top;padding:5px 3px;border-bottom:1px solid #666';hr.append(th);}header.append(hr);table.append(header);
 const body=node(doc,'tbody');
 for(const b of d.bins){const row=node(doc,'tr'),f=formatREMSBin(b),label=node(doc,'th',f.time);label.scope='row';label.style.cssText='text-align:left;font-weight:normal;vertical-align:top;padding:6px 3px;border-bottom:1px solid #393939';row.append(label);for(const s of [f.air,f.pressure]){const td=node(doc,'td');td.style.cssText='text-align:left;padding:6px 3px;vertical-align:top;border-bottom:1px solid #393939';td.setAttribute('aria-label',s.label);td.title=s.label;const text=emphasize(doc,s.value),mini=node(doc,'small',s.note);mini.style.cssText='display:block;color:#c6c6c6;font-size:11px;margin-top:2px';td.append(text,mini);row.append(td);}body.append(row);}table.append(body);
 const confidence=paragraph(doc,'Ambient estimate: strict flag 111XX1111, all reported known conditions favorable, operational-range flag <5 K and reliable; X = unknown wind speed/direction. That flag is not a measured per-row uncertainty. Pressure: 2H, flag 11 (oscillator 2, no shadow effect), reported 2.70 Pa absolute accuracy per accepted record; this is not the uncertainty of the median.');
 const credit=paragraph(doc,d.credit+'. Product IDs: RME_400109702RMD00300000000_______PA (MODRDR) and RME_400109702ADR00300000000_______P9 (ADR).');
 const refs=node(doc,'div');refs.style.cssText='display:flex;gap:8px;flex-wrap:wrap;overflow-wrap:anywhere';refs.append(link(doc,'NASA PDS source DOI ↗',pds),link(doc,'Original Sol 30 data and XML ↗',archive));
 content.replaceChildren(title,period,loc,limits,stats,table,confidence,credit,refs);
 return table;
}
export function clearGaleREMSReference(world){const r=records.get(world);if(!r)return false;records.delete(world);r.controller?.abort();r.details.removeEventListener?.('toggle',r.toggle);r.details.remove();return true;}
export function mountGaleREMSReference(world,doc=globalThis.document,{fetchImpl=globalThis.fetch}={}){
 const v=world?.planetSurface;if(!viable(v)){if(world)clearGaleREMSReference(world);return false;}
 const old=records.get(world);if(old?.survey===v)return true;if(old)clearGaleREMSReference(world);
 const anchor=doc?.getElementById?.('waypoint-label');if(!anchor?.insertAdjacentElement||!doc?.createElement)return false;
 const details=node(doc,'details');details.id='gale-rems-history';details.style.cssText='background:#191919;color:#dedede;border:1px solid #4a4a4a;border-radius:7px;margin:9px 0;max-width:100%;padding:5px 8px';
 const summary=node(doc,'summary','Historical Curiosity weather · Sol 30');summary.style.cssText='min-height:44px;display:list-item;cursor:pointer;line-height:1.45;padding-block:10px;font-size:13px;font-weight:600;overflow-wrap:anywhere';
 const content=node(doc,'div');content.setAttribute('aria-live','polite');content.style.cssText='min-width:0;max-width:100%;overflow-wrap:anywhere';details.append(summary,content);anchor.insertAdjacentElement('afterend',details);
 const r={survey:v,details,content,pending:false,done:false,controller:null,toggle:null};records.set(world,r);
 const current=()=>records.get(world)===r&&world.planetSurface===v&&viable(v);
 async function load(){
  if(!current()||r.pending||r.done||!details.open)return false;r.pending=true;r.controller=new AbortController();content.replaceChildren(paragraph(doc,'Loading dated NASA REMS sample summary…'));
  try{const response=await fetchImpl(GALE_REMS_URL,{signal:r.controller.signal});if(!response.ok)throw Error('Historical source unavailable');const d=validateGaleREMS(await response.json());if(!current())return false;renderGaleREMS(doc,content,d);r.done=true;return true;}
  catch(error){if(current()){const retry=node(doc,'button','Retry historical source');retry.type='button';retry.className='map-clear';retry.addEventListener('click',load);content.replaceChildren(paragraph(doc,'Historical data could not load. No substitute or live value shown.'),retry);}return false;}
  finally{r.pending=false;r.controller=null;}
 }
 r.toggle=()=>{if(details.open)void load();};details.addEventListener('toggle',r.toggle);return true;
}
