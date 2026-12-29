// Historical NASA/DLR map display, not a new geographical map engine.
const CANCEL='Historical Ceres map cancelled';
export const CERES_DAWN_MAP=Object.freeze({
 id:'PIA19625',source:'https://science.nasa.gov/photojournal/ceres-map-with-crater-names-august-2015/',
 credit:'NASA/JPL-Caltech/UCLA/MPS/DLR/IDA',basemapCredit:'ESA/DLR (Thomas Roatsch)',
 published:'17 August 2015',nomenclature:'14 August 2015',width:3168,height:1686,bytes:707336,
 sha256:'1b1ba036882b38cb6d8785d2aed66b693e2f041291e038c17f1ad3bdaa6a9831',
 projection:'Simple cylindrical · positive east · central meridian 0° · 470 km reference sphere · scale bar at equator',
 referenceOnly:true,measuredTerrain:false,live:false
});
export const ceresDawnAssetURL=()=>new URL('../assets/astronomy/ceres-dawn/pia19625.jpg',import.meta.url).href;
export const ceresDawnManifestURL=()=>new URL('../assets/astronomy/ceres-dawn/manifest.json',import.meta.url).href;
const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
export async function loadCeresDawnMap({signal,fetchImpl=fetch}={}){
 if(signal?.aborted)throw Error(CANCEL);
 const res=await fetchImpl(ceresDawnAssetURL(),{signal});
 if(!res.ok)throw Error('Historical Ceres map unavailable');
 const bytes=await res.arrayBuffer();
 if(signal?.aborted)throw Error(CANCEL);
 if(bytes.byteLength!==CERES_DAWN_MAP.bytes||await hash(bytes)!==CERES_DAWN_MAP.sha256)throw Error('Historical Ceres map integrity mismatch');
 if(signal?.aborted)throw Error(CANCEL);
 const url=URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}));let released=false;
 return {url,release(){if(!released){released=true;URL.revokeObjectURL(url);}}};
}
const el=tag=>document.createElement(tag);
function sourceLink(text,url){const a=el('a');a.textContent=text;a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
// A single selection-owned view. Source bytes requested only after explicit
// open, no automatic download or chart/mission mutation.
export function mountCeresDawnMapDisclosure(host,{load=loadCeresDawnMap,makeImage=()=>el('img')}={}){
 const area=el('section'),note=el('p'),button=el('button'),content=el('div'),status=el('p'),tools=el('div'),viewport=el('div');
 area.setAttribute('aria-label','Historical Dawn map of Ceres');
 Object.assign(area.style,{display:'grid',gap:'6px',minWidth:'0',maxWidth:'100%'});
 note.textContent='Historical Dawn Framing Camera nomenclature map, published 17 August 2015; names as of 14 August 2015. '+CERES_DAWN_MAP.projection+'. Original source grid and dark areas retained. Not a DTM, current catalogue or navigable terrain. ';
 note.append(sourceLink('NASA original map ↗',CERES_DAWN_MAP.source),' · ',sourceLink('Source and credits ↗',ceresDawnManifestURL()));
 button.type='button';button.textContent='Open historical Dawn crater map';button.style.minHeight='44px';button.setAttribute('aria-expanded','false');
 content.hidden=true;content.style.minWidth='0';status.setAttribute('role','status');status.hidden=true;
 Object.assign(tools.style,{display:'flex',flexWrap:'wrap',gap:'6px'});tools.hidden=true;
 Object.assign(viewport.style,{overflow:'auto',width:'100%',maxWidth:'100%',minWidth:'0',maxHeight:'min(58vh,520px)',background:'#111',touchAction:'pan-x pan-y'});
 viewport.tabIndex=0;viewport.setAttribute('role','region');viewport.setAttribute('aria-label','Historical crater map; scroll horizontally and vertically when enlarged');viewport.hidden=true;
 content.append(status,tools,viewport);area.append(note,button,content);host.append(area);
 let dead=false,open=false,seq=0,controller=null,lease=null,img=null,ready=false,mode='fit';
 const zoomButtons=[];
 function zoom(value){if(!ready||!img)return;mode=value;img.style.width=value==='fit'?'100%':value==='native'?CERES_DAWN_MAP.width+'px':value;for(const [b,v] of zoomButtons)b.setAttribute('aria-pressed',String(v===value));if(value==='fit'){viewport.scrollLeft=0;viewport.scrollTop=0;}}
 for(const [label,value] of [['Fit map','fit'],['2×','200%'],['4×','400%'],['Original pixels','native']]){
  const b=el('button');b.type='button';b.textContent=label;b.style.minHeight='44px';b.disabled=true;b.setAttribute('aria-pressed',String(value==='fit'));b.addEventListener('click',()=>zoom(value));tools.append(b);zoomButtons.push([b,value]);
 }
 function clear(){ready=false;controller?.abort();controller=null;lease?.release();lease=null;if(img){img.removeAttribute('src');img=null;}viewport.replaceChildren();viewport.hidden=true;tools.hidden=true;status.hidden=true;status.textContent='';for(const [b,v] of zoomButtons){b.disabled=true;b.setAttribute('aria-pressed',String(v==='fit'));}mode='fit';}
 function close(){open=false;++seq;clear();button.textContent='Open historical Dawn crater map';button.setAttribute('aria-expanded','false');content.hidden=true;}
 async function toggle(){
  if(dead)return;if(open){close();return;}
  open=true;const token=++seq,run=new AbortController();controller=run;content.hidden=false;status.hidden=false;status.textContent='Loading verified historical map…';button.textContent='Close historical Dawn crater map';button.setAttribute('aria-expanded','true');
  const current=()=>!dead&&open&&token===seq&&!run.signal.aborted;
  try{
   const q=await load({signal:run.signal});if(!current()){q.release();return;}lease=q;
   const picture=makeImage();img=picture;picture.alt='Ceres Dawn historical grayscale crater-name map, 2015. Simple cylindrical map with latitude and longitude grid, crater labels, equatorial scale bar and source credits.';
   Object.assign(picture.style,{display:'block',width:'100%',maxWidth:'none',maxHeight:'none',height:'auto',objectFit:'unset',border:'0',borderRadius:'0'});picture.src=q.url;
   await picture.decode();if(!current())return;
   if(picture.naturalWidth!==CERES_DAWN_MAP.width||picture.naturalHeight!==CERES_DAWN_MAP.height)throw Error('Map dimensions mismatch');
   viewport.append(picture);viewport.hidden=false;tools.hidden=false;ready=true;for(const [b] of zoomButtons)b.disabled=false;zoom(mode);status.textContent=CERES_DAWN_MAP.credit+' · '+CERES_DAWN_MAP.basemapCredit+' · original published JPEG';status.hidden=false;
  }catch(e){if(current()){clear();status.hidden=false;status.textContent='Historical map unavailable. No substitute shown. Close and reopen to retry.';}}
 }
 button.addEventListener('click',toggle);return ()=>{if(dead)return;dead=true;close();button.removeEventListener('click',toggle);area.remove();};
}
