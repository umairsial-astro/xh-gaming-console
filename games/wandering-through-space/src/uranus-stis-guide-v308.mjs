// Historical spectral reference only. Native resampled FITS postings, no globe.
export const STIS_ROWS=150,STIS_COLS=75,STIS_PIXELS=11250,STIS_BYTES=371250;
export const STIS_SHA256='d6d7aa69a13801d56a6ce5171ed68a3fd3cee2580bbe65e963f9df2cf21be951';
export const STIS_URL=new URL('../assets/planetary/uranus/stis-2002/uranus-stis-2002-halfdisk-v307.bin',import.meta.url).href;
const FIELDS=['visible','methane','latitudeCentric','latitudeGraphic','longitudeRelativeEast','muObserver','muSun','azimuth'];
export function decodeStis(buffer){
 if(!(buffer instanceof ArrayBuffer)||buffer.byteLength!==STIS_BYTES)throw Error('Unexpected Uranus source byte length');
 const view=new DataView(buffer),fields={};
 for(let j=0;j<FIELDS.length;j++){const data=new Float32Array(STIS_PIXELS);for(let i=0;i<STIS_PIXELS;i++){const v=view.getFloat32((j*STIS_PIXELS+i)*4,true);if(!Number.isFinite(v))throw Error('Invalid STIS source value');data[i]=v;}fields[FIELDS[j]]=data;}
 const mask=new Uint8Array(buffer.slice(STIS_PIXELS*8*4)),south=13*75+74;let count=0;
 for(let i=0;i<STIS_PIXELS;i++){const m=mask[i];if(m!==0&&m!==1)throw Error('Invalid source mask');if(m!==Number(fields.muObserver[i]>0))throw Error('Mask does not match source');if(m){count++;if(Math.abs(fields.latitudeGraphic[i])>90||fields.muSun[i]<=0)throw Error('Invalid observed coordinates');}}
 if(count!==6910||fields.latitudeGraphic[south]!==-89.9588623046875||fields.longitudeRelativeEast[south]!==0)throw Error('Unexpected historical STIS source');
 return Object.freeze({...fields,mask});
}
export async function loadStis({signal,fetcher=fetch}={}){
 const response=await fetcher(STIS_URL,{signal});if(!response.ok)throw Error('STIS observation unavailable');const bytes=await response.arrayBuffer();
 if(signal?.aborted)throw new DOMException('Aborted','AbortError');if(bytes.byteLength!==STIS_BYTES)throw Error('Unexpected source length');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(hash!==STIS_SHA256)throw Error('STIS source checksum mismatch');
 if(signal?.aborted)throw new DOMException('Aborted','AbortError');return decodeStis(bytes);
}
export const STIS_BANDS=Object.freeze({'547.6':Object.freeze({field:'visible',label:'547.6 nm · visible'}),'930':Object.freeze({field:'methane',label:'930.0 nm · near-infrared methane band'})});
// Both bands deliberately share the same linear 0–0.7 calibrated I/F display scale.
// Native source row 0 is south; display row 0 is north. No missing pixels synthesized.
export function stisPixels(data,band){const spec=STIS_BANDS[band];if(!spec)throw Error('Unknown spectral band');const out=new Uint8ClampedArray(STIS_PIXELS*4);for(let row=0;row<STIS_ROWS;row++)for(let col=0;col<STIS_COLS;col++){const i=row*STIS_COLS+col,p=((STIS_ROWS-1-row)*STIS_COLS+col)*4;if(data.mask[i]){const v=Math.round(255*Math.max(0,Math.min(1,data[spec.field][i]/.7)));out[p]=out[p+1]=out[p+2]=v;}else{out[p]=41;out[p+1]=50;out[p+2]=56;}out[p+3]=255;}return out;}
export function stisPoint(data,row,col,band){const i=row*STIS_COLS+col;if(!Number.isInteger(row)||!Number.isInteger(col)||row<0||row>=STIS_ROWS||col<0||col>=STIS_COLS||!STIS_BANDS[band])return null;if(!data.mask[i])return {row,col,observed:false};return {row,col,observed:true,value:data[STIS_BANDS[band].field][i],latitudeGraphic:data.latitudeGraphic[i],latitudeCentric:data.latitudeCentric[i],longitudeRelativeEast:data.longitudeRelativeEast[i],muObserver:data.muObserver[i],muSun:data.muSun[i]};}
const el=(tag,txt)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;return e;};
export function mountStisObservation(host,data){
 const panel=el('div');panel.className='uranus-stis-observation';panel.setAttribute('role','group');panel.setAttribute('aria-label','Uranus historical 2002 spectral half-disk');
 Object.assign(panel.style,{position:'absolute',inset:'0',zIndex:'2',background:'#101214',color:'#e6eaed',padding:'9px',boxSizing:'border-box',display:'flex',flexDirection:'column',gap:'8px',overflow:'auto',font:'12px/1.4 system-ui',touchAction:'pan-y'});
 const title=el('strong','URANUS · HST/STIS · 19 AUG 2002 UTC');panel.append(title,el('div','Calibrated reflectance I/F · observed half-disk only · north up'));
 const row=el('div');Object.assign(row.style,{display:'flex',flexWrap:'wrap',gap:'6px'});
 const buttons={};for(const id of ['547.6','930']){const b=STIS_BANDS[id],x=el('button',b.label);x.type='button';x.className='guide-tool';Object.assign(x.style,{minHeight:'44px',flex:'1 1 116px',whiteSpace:'normal'});row.append(x);buttons[id]=x;}panel.append(row);
 const chart=el('div');Object.assign(chart.style,{display:'flex',alignItems:'center',justifyContent:'center',gap:'10px',flex:'0 0 auto'});
 const canvas=el('canvas');canvas.width=STIS_COLS;canvas.height=STIS_ROWS;canvas.tabIndex=0;canvas.setAttribute('aria-label','Calibrated half-disk source pixels. Tap a point or use the arrow keys to inspect coordinates.');Object.assign(canvas.style,{width:'min(45%, 120px)',height:'auto',aspectRatio:'1 / 2',position:'static',display:'block',imageRendering:'pixelated',touchAction:'pan-y',border:'1px solid #636b70'});
 const scale=el('div');Object.assign(scale.style,{display:'flex',flexDirection:'column',gap:'5px',minWidth:'58px'});scale.append(el('span','N ↑'),el('span','I/F 0.7'));const ramp=el('div');Object.assign(ramp.style,{width:'18px',height:'76px',background:'linear-gradient(white,black)',border:'1px solid #727a7d'});scale.append(ramp,el('span','0.0'),el('span','S ↓'));chart.append(canvas,scale);panel.append(chart);
 panel.append(el('div','← limb · central meridian → · dark slate = no retained observation'));
 const info=el('div');info.setAttribute('role','status');Object.assign(info.style,{minHeight:'46px',fontVariantNumeric:'tabular-nums'});panel.append(info);
 const foot=el('div','Tap a pixel or focus the image and use arrow keys. 75 × 150 source postings; 0.0277 arcsec sampling, not optical resolution. More than 45° rotation during acquisition: longitude is relative to the central meridian, not absolute or simultaneous. Not natural colour, full globe, live weather or a current phase.');panel.append(foot);
 const credit=el('a','NASA/ESA HST STIS · Patrick M. Fry · STScI/MAST · GO 9035 · CC BY 4.0 ↗');credit.href='https://doi.org/10.17909/T9KQ4N';credit.target='_blank';credit.rel='noopener noreferrer';credit.style.color='#e6eaed';panel.append(credit);
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Source observation canvas unavailable');let band='547.6',r=13,c=74,dead=false;
 const updateInfo=()=>{const p=stisPoint(data,r,c,band);info.textContent=p.observed?`Row ${r}, column ${c} · I/F ${p.value.toFixed(5)} · planetographic latitude ${p.latitudeGraphic.toFixed(4)}° · planetocentric ${p.latitudeCentric.toFixed(4)}° · relative east longitude ${p.longitudeRelativeEast.toFixed(4)}°`:`Row ${r}, column ${c} · No retained observation. No coordinates or reflectance inferred.`;};
 const draw=()=>{const image=ctx.createImageData(STIS_COLS,STIS_ROWS);image.data.set(stisPixels(data,band));ctx.putImageData(image,0,0);for(const [id,b]of Object.entries(buttons))b.setAttribute('aria-pressed',String(id===band));updateInfo();};
 const choose=id=>{if(dead)return;band=id;draw();};const handlers=[];const bind=(e,t,fn)=>{e.addEventListener(t,fn);handlers.push([e,t,fn]);};
 for(const [id,b]of Object.entries(buttons))bind(b,'click',()=>choose(id));
 bind(canvas,'click',e=>{const b=canvas.getBoundingClientRect(),left=canvas.clientLeft||0,top=canvas.clientTop||0,w=canvas.clientWidth||b.width,h=canvas.clientHeight||b.height;c=Math.max(0,Math.min(STIS_COLS-1,Math.floor((e.clientX-b.left-left)/w*STIS_COLS)));r=STIS_ROWS-1-Math.max(0,Math.min(STIS_ROWS-1,Math.floor((e.clientY-b.top-top)/h*STIS_ROWS)));updateInfo();});
 bind(canvas,'keydown',e=>{if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();r=Math.max(0,Math.min(STIS_ROWS-1,r+(e.key==='ArrowUp'?1:e.key==='ArrowDown'?-1:0)));c=Math.max(0,Math.min(STIS_COLS-1,c+(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0)));updateInfo();});
 const priorTouch=host.style.touchAction;host.style.touchAction='pan-y';draw();host.append(panel);
 return Object.freeze({panel,reset(){if(dead)return;r=13;c=74;choose('547.6');},get band(){return band;},dispose(){if(dead)return;dead=true;for(const [e,t,fn]of handlers)e.removeEventListener(t,fn);canvas.width=canvas.height=0;panel.remove();host.style.touchAction=priorTouch||'';data=null;}});
}
