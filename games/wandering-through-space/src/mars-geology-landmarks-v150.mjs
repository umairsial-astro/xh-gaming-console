import {fmtDistance} from './mars-map-observables-v138.mjs';
import {MARS_CTX_GROUND_SITES,NOCTIS_HIRISE_CLOSEUP} from './mars-ctx-ground-sites-v289.mjs';
// IAU-approved nomenclature via USGS Gazetteer: named feature centres,
// approximate geographic reference points, not landing sites or waypoints.
import {activeGroundFrame,groundOffset,groundFrameRevision} from './mars-ground-frame-v134.mjs';
import {mapSpec,projectRadar} from './radar-mars-v119.mjs';
import {activeMola16RawElevation,activeMola16Coverage,MOLA16} from './mars-mola16-v144.mjs';
const wrap=lon=>((lon+180)%360+360)%360-180;
const site=(id,name,kind,lat,lonEast,featureId,note)=>Object.freeze({id,name,kind,lat,lonEast,lon:wrap(lonEast),featureId,source:'https://planetarynames.wr.usgs.gov/Feature/'+featureId,note});
export const MARS_GEOLOGY=Object.freeze([
 site('olympus','Olympus Mons','Volcanic mountain',18.65,226.20,4453,'Gazetteer reference centre of the broad volcanic edifice, not its summit.'),
 site('ascraeus','Ascraeus Mons','Volcanic mountain',11.92,255.92,417,'One of the large Tharsis volcanic mountains; reference centre, not summit.'),
 site('valles','Valles Marineris','Canyon system',-14.01,301.41,6288,'Polygon/control-network reference centre of a very extensive canyon system, not a specific canyon floor or wall.'),
 site('hellas','Hellas Planitia','Impact-basin plain',-42.43,70.50,2432,'Broad impact-basin plain; reference centre, not the lowest point.'),
 site('argyre','Argyre Planitia','Impact-basin plain',-49.84,316.69,371,'Broad impact-basin plain; reference centre, not its rim or deepest point.'),
 site('utopia','Utopia Planitia','Impact-basin plain',46.74,117.52,6260,'Extensive northern lowland impact-basin plain; reference centre.'),
 site('gale','Gale crater','Impact crater',-5.37,137.81,2071,'Crater centre, distinct from Curiosity’s historic landing point and fictional home.'),
 site('jezero','Jezero crater','Impact crater',18.41,77.69,14300,'Gazetteer crater reference centre, distinct from Perseverance’s historic touchdown or current rover.')
]);
export const MARS_CTX_REFERENCES=Object.freeze(MARS_CTX_GROUND_SITES.map(s=>Object.freeze({...s,id:s.siteId,sourceCrop:true})));
export const MARS_HIRISE_REFERENCES=Object.freeze([Object.freeze({...NOCTIS_HIRISE_CLOSEUP,id:NOCTIS_HIRISE_CLOSEUP.siteId,sourceCrop:true,sourceKind:'hirise'})]);
export const MARS_MAP_REFERENCES=Object.freeze([...MARS_GEOLOGY,...MARS_CTX_REFERENCES,...MARS_HIRISE_REFERENCES]);
export const geologyRecord=id=>MARS_MAP_REFERENCES.find(s=>s.id===id)||null;
export function projectGeologyRecord(record,frame=activeGroundFrame()){if(!record||!Number.isFinite(record.lat+record.lon)||Math.abs(record.lat)>90)return null;const xy=groundOffset(frame,record.lat,record.lon);return xy?.every(Number.isFinite)?{...record,x:xy[0],z:xy[1]}:null;}
export const geologyCoordinates=record=>Math.abs(record.lat).toFixed(record.sourceCrop?4:2)+'° '+(record.lat<0?'S':'N')+' · '+record.lonEast.toFixed(record.sourceCrop?4:2)+'° E (planetocentric)';
export function geologySourceSample(record,{raw=activeMola16RawElevation,coverage=activeMola16Coverage}={}){
 if(!record)return null;const h=raw(record.lat,record.lon);if(!Number.isFinite(h))return null;
 // Exact 3×3 nearby native cell centres, not a feature-wide min/max; no requests.
 const row=Math.max(0,Math.min(2879,Math.floor((90-record.lat)*16))),col=Math.floor((wrap(record.lon)+180)*16),samples=[];
 for(let dr=-1;dr<=1;dr++){if(row+dr<0||row+dr>=2880)continue;for(let dc=-1;dc<=1;dc++){const lat=90-(row+dr+.5)/16,lon=wrap((col+dc+.5)/16-180),v=raw(lat,lon);if(Number.isFinite(v))samples.push(v);}}
 return {centerM:h,rangeM:samples.length===9?[Math.min(...samples),Math.max(...samples)]:null,sampleCount:samples.length,postingM:MOLA16.sourcePostingM,coverage:coverage(record.lat,record.lon)};
}
export function chartGeologyMarkers(m,mode,W,H,{frame=activeGroundFrame()}={}){
 const {half,cx,cz,yaw}=mapSpec(m,true,mode),scale=Math.min(W,H)/(2*half),limit=Math.min(W,H)/2-8;
 const result=[];for(const record of MARS_MAP_REFERENCES){const site=projectGeologyRecord(record,frame);if(!site)continue;const [px,py]=projectRadar(site.x,site.z,cx,cz,yaw,scale,W,H);if(Math.abs(px-W/2)>limit||Math.abs(py-H/2)>limit)continue;result.push({...site,px,py});}return result;
}
export function drawGeologyChart(canvas,m,mode,selectedId){
 const ctx=canvas?.getContext?.('2d');if(!ctx?.beginPath||!ctx?.save)return;const W=canvas.width,H=canvas.height;ctx.save();for(const s of chartGeologyMarkers(m,mode,W,H)){
  const selected=s.id===selectedId,r=selected?7:4.5;ctx.strokeStyle=s.sourceCrop?'#d6b5ff':selected?'#e2fbff':'#8edbe8';ctx.lineWidth=selected?2:1.5;ctx.fillStyle='rgba(13,27,33,.75)';ctx.beginPath();ctx.moveTo(s.px,s.py-r);if(s.sourceCrop){ctx.lineTo(s.px-r,s.py);ctx.lineTo(s.px,s.py+r);ctx.lineTo(s.px+r,s.py);}else{ctx.lineTo(s.px-r,s.py+r);ctx.lineTo(s.px+r,s.py+r);}ctx.closePath?.();ctx.fill?.();ctx.stroke();
  if(selected&&ctx.fillText){ctx.font='600 11px system-ui';ctx.textAlign=s.px>W*.65?'right':'left';const tx=s.px+(s.px>W*.65?-9:9);ctx.lineWidth=3;ctx.strokeStyle='#101418';const ty=Math.max(12,s.py-8);ctx.strokeText?.(s.name,tx,ty);ctx.fillStyle='#e2fbff';ctx.fillText(s.name,tx,ty);}
 }ctx.restore();}
const element=(doc,name,text)=>{const n=doc.createElement(name);if(text!==undefined)n.textContent=text;return n;};
const meter=v=>(v>=0?'+':'−')+Math.round(Math.abs(v)).toLocaleString('en-US')+' m';
// Session-only UI, not mission/saved state; selection never moves, marks or requests tiles.
export function installGeologyReferencePanel({host,before=null,doc=globalThis.document,onChange=()=>{},waypointStatus=null,onSetWaypoint=null,onClearWaypoint=null}={}){
 if(!host||!doc?.createElement)return null;const panel=element(doc,'details');panel.id='mars-geology-reference';panel.style.cssText='margin:8px 0;padding:8px;background:#12191c;border:1px solid #45616a;border-radius:7px;color:#d8eef0;overflow-wrap:anywhere';
 const title=element(doc,'summary','Geology overlay • 8 landmarks + '+(MARS_CTX_REFERENCES.length+MARS_HIRISE_REFERENCES.length)+' registered source crops');title.style.cssText='font-weight:650;min-height:42px;cursor:pointer;display:list-item;align-content:center';panel.append(title);
 const caption=element(doc,'p','Open for cyan IAU reference triangles and pale violet registered source-crop diamonds. Select a record for its actual geographic centre. Only the explicit survey-reference button saves a game waypoint; no automatic travel or asset loading.');caption.style.cssText='font-size:12px;line-height:1.45;margin:5px 0 8px';panel.append(caption);
 const label=element(doc,'label','Landmark reference');label.htmlFor='mars-geology-select';label.style.cssText='display:block;font-size:12px;color:#bcd8dd';const select=element(doc,'select');select.id='mars-geology-select';select.style.cssText='width:100%;max-width:100%;box-sizing:border-box;min-height:42px;padding:6px;border:1px solid #68929b;border-radius:6px;background:#1b2428;color:#edf5f5';select.setAttribute('aria-label','Select geology reference, not waypoint');
 const blank=element(doc,'option','All landmarks / choose for details');blank.value='';select.append(blank);for(const s of MARS_MAP_REFERENCES){const opt=element(doc,'option',s.name);opt.value=s.id;select.append(opt);}panel.append(label,select);
 const info=element(doc,'div');info.style.cssText='padding:8px 0;font-size:12px;line-height:1.45';info.setAttribute('aria-live','polite');const description=element(doc,'p');description.style.margin='5px 0';const elevation=element(doc,'p');elevation.style.margin='5px 0';const source=element(doc,'a','IAU / USGS Gazetteer record ↗');source.target='_blank';source.rel='noopener noreferrer';source.style.cssText='color:#a8e3ef;display:block;margin:5px 0';source.hidden=true;const molaLink=element(doc,'a','NASA PDS MOLA16 source ↗');molaLink.href=MOLA16.label;molaLink.target='_blank';molaLink.rel='noopener noreferrer';molaLink.style.cssText='color:#a8e3ef;display:block;margin:5px 0';molaLink.hidden=true;info.append(description,elevation,source,molaLink);
 const wpInfo=element(doc,'p');wpInfo.id='mars-survey-waypoint-status';wpInfo.style.cssText='margin:8px 0;color:#e9cc91;line-height:1.45';wpInfo.hidden=true;
 const setPin=element(doc,'button','Set survey reference waypoint');setPin.id='mars-survey-waypoint-set';setPin.type='button';setPin.style.cssText='width:100%;box-sizing:border-box;min-height:44px;margin:6px 0;padding:8px;white-space:normal';setPin.hidden=true;
 const clearPin=element(doc,'button','Clear survey reference waypoint');clearPin.id='mars-survey-waypoint-clear';clearPin.type='button';clearPin.style.cssText=setPin.style.cssText;clearPin.hidden=true;
 info.append(wpInfo,setPin,clearPin);panel.append(info);if(before&&host.insertBefore)host.insertBefore(panel,before);else host.append(panel);
 let selected='',revision=-1,disposed=false,lastText='';
 function updatePin(s){
  const state=!panel.hidden&&s?.sourceCrop&&waypointStatus?.(s.id);
  wpInfo.hidden=setPin.hidden=!state;clearPin.hidden=!state?.chosen;
  if(!state){setPin.disabled=true;clearPin.disabled=true;return;}
  setPin.disabled=!!state.chosen;clearPin.disabled=!state.chosen;
  const message='Target '+state.site.lat.toFixed(6)+'° planetocentric, '+state.site.lonEast.toFixed(6)+'° E (registered crop centre, not landing precision). Game reference range ≈ '+fmtDistance(state.rangeM)+' along the source reference sphere. '+(state.chosen?'Selected survey reference saved.':state.replaces?'Setting this will replace your current saved waypoint.':'No waypoint set for this crop.')+' Travel remains manual; this is not a landing target. Long expeditions can be one-way: no automatic remote refill. Only a finite cargo cassette loaded at the original HAB storage bench can refill Surveyor cabin air and power at its emergency locker while parked; no flight energy refill. A single cassette does not guarantee a round trip; actual distance, cabin reserves and remaining flight energy matter. '+(state.reserve?'Current Surveyor reserves: cabin air '+Math.floor(state.reserve.airSeconds/60)+' game min, cabin power '+Math.floor(state.reserve.powerPercent)+'%, flight energy '+Math.floor(state.reserve.energyPercent)+'%. Suit oxygen refill does not restore vehicle reserves.':'')+(state.cargo?' Expedition cargo: '+state.cargo.stage+' · '+Math.floor(state.cargo.airSeconds/60)+' game min cabin air, '+Math.floor(state.cargo.powerPoints)+' cabin power points.':'');
  if(wpInfo.textContent!==message)wpInfo.textContent=message;
 }
 const update=()=>{if(disposed||!panel.open)return;const s=geologyRecord(selected),rev=groundFrameRevision();updatePin(s);if(rev===revision&&lastText)return;revision=rev;if(!s){description.textContent='Select a landmark to inspect its source centre and available MOLA16 elevation.';elevation.textContent='';source.hidden=molaLink.hidden=true;lastText='blank';return;}
  description.textContent=s.kind+' · '+geologyCoordinates(s)+'. '+s.note+(s.sourceCrop?(s.sourceKind==='hirise'?' Historical 1.013m HiRISE elevation posting / 0.253m RED optical posting; effective resolution coarser, no FOM and possible archive artifacts. Separate source; coarse global MOLA map does not match valley elevation.':' Historical 20m-class CTX source posting, effective relief coarser.'):' Published catalogue centre; boundaries/control-network positions approximate.');
  source.href=s.source;source.textContent=s.sourceCrop?(s.sourceKind==='hirise'?'NASA/USGS historical HiRISE DTM collection ↗':'NASA/USGS controlled CTX source collection ↗'):'IAU / USGS Gazetteer record ↗';source.hidden=false;molaLink.hidden=false;
  const v=geologySourceSample(s);
  lastText=v?'Loaded NASA MOLA16 centre sample ≈ '+meter(v.centerM)+' relative to Mars areoid. '+(v.rangeM?'Nearby 3×3 native-cell range '+meter(v.rangeM[0])+' to '+meter(v.rangeM[1])+'. ':'Nearby full 3×3 range unavailable. ')+'3.705 km nominal native equatorial posting; source interpolation and local grid only, not game collision elevation, feature extrema or landing-height precision.':'MOLA16 source tile not loaded at this reference centre. No elevation estimate displayed; opening this record does not fetch terrain.';elevation.textContent=lastText;
 };
 setPin.addEventListener('click',()=>{const s=geologyRecord(selected),state=s?.sourceCrop&&!panel.hidden&&panel.open&&waypointStatus?.(s.id);if(state&&!state.chosen&&onSetWaypoint?.(s.id))update();});
 clearPin.addEventListener('click',()=>{const s=geologyRecord(selected),state=s?.sourceCrop&&!panel.hidden&&panel.open&&waypointStatus?.(s.id);if(state?.chosen&&onClearWaypoint?.(s.id))update();});
 const changed=()=>{revision=-1;lastText='';update();onChange();};select.addEventListener('change',()=>{selected=geologyRecord(select.value)?.id||'';changed();});panel.addEventListener('toggle',changed);
 return {element:panel,get state(){return {enabled:!disposed&&panel.open&&!panel.hidden,selectedId:selected};},refresh:()=>update(),show(v){panel.hidden=!v;},destroy(){disposed=true;panel.remove();}};
}
