// Optional geographic context for registered surveyed game crop only.
// Source mosaics already used by Mars global chart / Moon horizon and atlas.
// Does not extrapolate local terrain beyond crop, change coordinates, or create
// new surface marks/travel; player and beacon are projections of the existing
// field.geoAt() values only. Image request begins on explicit expansion.
const sources=Object.freeze({
 mars:Object.freeze({name:'Mars',kind:'NASA Viking MDIM 2.1 colorized optical mosaic',credit:'NASA/JPL/USGS Astrogeology, Viking MDIM 2.1 · processed map, not live imagery',url:new URL('../assets/mars-globe/Mars-MDIM21-high.webp',import.meta.url).href,source:'https://astrogeology.usgs.gov/search/map/mars_viking_colorized_global_mosaic_232m',uncertainty:'Gale source absolute registration ~100 m; global image is a coarse visual context, not metre-scale positioning.'}),
 moon:Object.freeze({name:'Moon',kind:'NASA LROC WAC natural-color mosaic',credit:'NASA/GSFC/ASU, LROC WAC · NASA GSFC SVS / Ernie Wright (USRA)',url:new URL('../assets/planets/Moon-low.webp',import.meta.url).href,source:'https://science.nasa.gov/svs/cgi-moon-kit/',uncertainty:'Apollo NAC relative vertical LE 0.77 m and LOLA RMS 1.81 m are source terrain diagnostics, not absolute horizontal location accuracy. Global image is coarse visual context.'})
});
const registered=v=>v?.active&&v.measured===true&&typeof v.field?.geoAt==='function'&&(
 v.id==='mars'&&v.field.measuredSourceValidated===true||v.id==='moon'&&v.field.geographicSourceValidated===true);
const valid=p=>p&&Number.isFinite(p.latitudeDeg)&&Math.abs(p.latitudeDeg)<=90&&Number.isFinite(p.longitudeDeg);
export function overviewPoint(g){if(!valid(g))return null;const lon=((g.longitudeDeg+180)%360+360)%360-180;return {x:(lon+180)/360*100,y:(90-g.latitudeDeg)/180*100,latitudeDeg:g.latitudeDeg,longitudeDeg:lon};}
export function surveyBodyOverview(v){
 if(!registered(v)||!sources[v.id])return null;
 const a=v.anchor,p=v.position,beacon=overviewPoint(v.field.geoAt(a.x,a.z)),player=overviewPoint(v.field.geoAt(p.x,p.z));
 if(!player||!beacon)return null;return {source:v.field.registeredUncertainty?{...sources[v.id],uncertainty:v.field.registeredUncertainty+' Global image is coarse visual context.'}:sources[v.id],player,beacon};
}
const records=new WeakMap();
const el=(doc,tag,text)=>{const n=doc.createElement(tag);if(text)n.textContent=text;return n;};
function fmt(p){return Math.abs(p.latitudeDeg).toFixed(4)+(p.latitudeDeg<0?'°S':'°N')+' / '+Math.abs(p.longitudeDeg).toFixed(4)+(p.longitudeDeg<0?'°W':'°E');}
export function clearSurveyBodyOverview(w){const r=records.get(w);if(!r)return;records.delete(w);r.details.removeEventListener('toggle',r.toggle);r.image?.removeAttribute('src');r.details.remove();}
function refresh(r,m){const {player:p,beacon:b}=m;
 for(const [node,point] of [[r.player,p],[r.beacon,b]]){node.style.left=point.x+'%';node.style.top=point.y+'%';}
 r.caption.textContent='Game survey position '+fmt(p)+' · return beacon '+fmt(b)+' (display precision, not accuracy). The local crop is too small to distinguish both markers at planetary scale; use the detailed local map for walking.';
}
export function mountSurveyBodyOverview(w,doc=globalThis.document){
 const v=w?.planetSurface,m=surveyBodyOverview(v);
 if(!m){if(w)clearSurveyBodyOverview(w);return false;}
 const current=records.get(w);if(current?.v===v){refresh(current,m);return true;}if(current)clearSurveyBodyOverview(w);
 const anchor=doc?.getElementById?.('waypoint-label');if(!doc?.createElement||!anchor?.insertAdjacentElement)return false;
 const details=el(doc,'details'),summary=el(doc,'summary',m.source.name+' geographic overview · reference image');
 details.id='survey-body-overview';details.style.cssText='background:#191919;color:#dedede;border:1px solid #4a4a4a;border-radius:7px;margin:9px 0;max-width:100%;padding:6px 9px';summary.style.cssText='min-height:44px;display:list-item;cursor:pointer;padding:10px 0;font-size:13px;font-weight:600;overflow-wrap:anywhere';
 const box=el(doc,'div');box.style.cssText='position:relative;overflow:hidden;aspect-ratio:2/1;width:100%;background:#101315;border:1px solid #555';box.hidden=true;
 const image=el(doc,'img');image.alt=m.source.kind+' · equirectangular geographic reference (not live imagery)';image.style.cssText='display:block;position:absolute;inset:0;width:100%;height:100%;object-fit:fill';
 const marker=(color,ring)=>{const x=el(doc,'span');x.setAttribute('aria-hidden','true');x.style.cssText='position:absolute;transform:translate(-50%,-50%);pointer-events:none;width:'+(ring?15:7)+'px;height:'+(ring?15:7)+'px;border-radius:50%;'+(ring?'border:2px solid '+color:'background:'+color+';border:1px solid #000')+';box-shadow:0 0 3px #000;';return x;};
 const beacon=marker('#bfc7ce',true),player=marker('#fff',false);box.append(image,beacon,player);
 const status=el(doc,'p','Expand to load the existing source mosaic.'),caption=el(doc,'p');status.setAttribute('role','status');caption.style.cssText='font-size:12px;overflow-wrap:anywhere';
 const limits=el(doc,'p','White point: survey position; silver ring: return beacon. North up, longitude west to east. '+m.source.uncertainty+' No new terrain or landing area is created. '+m.source.credit);limits.style.cssText='font-size:12px;line-height:1.45;overflow-wrap:anywhere';
 const link=el(doc,'a','Original map source ↗');link.href=m.source.source;link.target='_blank';link.rel='noopener noreferrer';link.style.cssText='display:inline-block;min-height:44px;padding-top:8px;font-size:12px';
 details.append(summary,status,box,caption,limits,link);anchor.insertAdjacentElement('afterend',details);
 const r={v,details,image,player,beacon,caption,pending:false,done:false,toggle:null};records.set(w,r);refresh(r,m);
 const live=()=>records.get(w)===r&&w.planetSurface===v&&registered(v);
 function load(){if(!live()||r.pending||r.done||!details.open)return;r.pending=true;status.textContent='Loading '+m.source.kind+'…';box.hidden=true;
 image.onload=()=>{if(!live())return;r.pending=false;if(!image.naturalWidth||Math.abs(image.naturalWidth/image.naturalHeight-2)>.015){failure();return;}r.done=true;status.textContent=m.source.kind;box.hidden=false;};image.onerror=()=>{if(live())failure();};image.src=m.source.url;}
 function failure(){r.pending=false;r.done=false;box.hidden=true;status.replaceChildren(doc.createTextNode('Source image unavailable. No substitute map or fake marker shown. '));const retry=el(doc,'button','Retry source map');retry.type='button';retry.className='map-clear';retry.addEventListener('click',load,{once:true});status.append(retry);image.removeAttribute('src');}
 r.toggle=()=>{if(details.open)load();};details.addEventListener('toggle',r.toggle);return true;
}
