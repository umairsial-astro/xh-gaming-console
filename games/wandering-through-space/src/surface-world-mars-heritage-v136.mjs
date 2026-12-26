import {SurfaceWorld as Base} from './surface-world-dock-slab-v131.mjs';
import {HERITAGE_SITES,projectHeritage,heritageSites,nearestHeritage,exhibitActive} from './mars-heritage-state-v136.mjs';
import {chartHistoricalRecords} from './mars-map-observables-v138.mjs';
import {updateHeritage,releaseHeritage} from './mars-heritage-art-v136.mjs';
import {ENV,terrainHeight,currentTarget} from './surface-physics-machinery-mars-v124.mjs';
import {mapSpec,projectRadar,setWaypoint} from './radar-mars-v119.mjs';
import {isLocalSpace} from './local-space-state-v105.mjs';
const $=id=>document.getElementById(id);
function el(name,text){const n=document.createElement(name);if(text!==undefined)n.textContent=text;return n;}
function surfaceMap(m){return !isLocalSpace(m)&&!m.surface?.interior;}
export function drawHeritagePins(canvas,m,large,mode){if(!surfaceMap(m))return;const ctx=canvas?.getContext('2d');if(!ctx?.arc||!ctx?.save||!ctx?.strokeText)return;const W=canvas.width,H=canvas.height,{half,cx,cz,yaw,regional}=mapSpec(m,large,mode),scale=Math.min(W,H)/(2*half),side=Math.min(W,H)/2-8;ctx.save();for(const site of chartHistoricalRecords({includeRounded:!!regional})){
 const [x,y]=projectRadar(site.x,site.z,cx,cz,yaw,scale,W,H);
 if(large?Math.abs(x-W/2)>side||Math.abs(y-H/2)>side:Math.hypot(x-W/2,y-H/2)>side)continue;
 ctx.beginPath();ctx.arc(x,y,large?5:3,0,Math.PI*2);ctx.fillStyle='#e5b677';ctx.lineWidth=site.approximate?1.8:1.4;if(!site.approximate)ctx.fill();ctx.strokeStyle=site.approximate?'#e5b677':'#101010';ctx.stroke();
 if(large){const label=site.approximate?'~ '+site.name:site.short||site.name;ctx.font='600 11px system-ui';ctx.textAlign=x>W*.65?'right':'left';const tx=x+(x>W*.65?-8:8);ctx.lineWidth=3;ctx.strokeStyle='#151617';ctx.strokeText(label,tx,y-6);ctx.fillStyle='#f5dfbd';ctx.fillText(label,tx,y-6);}
 }ctx.restore();}
export class SurfaceWorld extends Base{
 historicalTarget(){const m=this.m,s=m.surface;if(!surfaceMap(m)||s.rover?.driving||s.flight?.piloting||s.flight?.preparing||currentTarget(m))return null;return nearestHeritage(m.player.positionM,8);}
 cameraFrame(t=0,input=this.input()){super.cameraFrame(t,input);if(!this.disposed)updateHeritage(this,terrainHeight);}
 map(c,large){super.map(c,large);if(this.atlasBridge?.active)return;drawHeritagePins(c,this.m,large,this.mapMode);}
 updateWaypoint(){super.updateWaypoint();this.updateHeritageList();}
 updateHeritageList(){const m=this.m,label=$('waypoint-label');if(!label?.parentElement)return;let section=this._heritageList;if(!section){section=el('details');section.id='mars-history-sites';section.style.cssText='margin:8px 0;padding:8px;background:#151719;border:1px solid #353a3e;border-radius:7px';section.append(el('summary','Historical NASA landing sites'));const caption=el('p','Source-specific historical records below. Regional charts also show rounded NASA GISS locations (~ hollow markers), not local objects or live rover positions. Mark a source record to explore in the game; published coordinate precision does not guarantee absolute accuracy.');caption.style.cssText='font-size:12px;color:#c8d0d2;margin:6px 0';section.append(caption);
  for(const site of HERITAGE_SITES){const row=el('div');row.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:7px 0';const text=el('span',site.name+' · '+site.date+(site.model?' · educational display':' · historical location only'));text.style.cssText='flex:1;min-width:150px;font-size:12px';const b=el('button','Set waypoint');b.type='button';b.className='map-clear';b.style.minHeight='40px';b.setAttribute('aria-label','Set waypoint to '+site.name);b.addEventListener('click',()=>this.markHeritage(site));row.append(text,b);section.append(row);}
  label.parentElement.append(section);this._heritageList=section;
 }section.hidden=!surfaceMap(m)||!!this.atlasBridge?.active;}
 markHeritage(site){if(!surfaceMap(this.m))return false;const p=projectHeritage(site);if(Math.hypot(p.x,p.z)>ENV.extentM){this.onNotice('Historical position outside the current mapped surface.');return false;}
 setWaypoint(this.m,p.x,p.z);const v=this.m.player.positionM,d=Math.hypot(v[0]-p.x,v[2]-p.z);this.mapMode=d<11000?'region':d<450000?'continent':'broad';this.updateWaypoint();this.atlasBridge?.refreshContext?.();this.map($('large-map'),true);this.onNotice(site.name+' historical waypoint set. Travel remains manual.');return true;
 }
 use(){if(this.overlay==='heritage'){this.closeHeritageInfo();return;}const site=!this.overlay?this.historicalTarget():null;if(!site)return super.use();this.openHeritageInfo(site);}
 updateHUD(){super.updateHUD();const site=this.historicalTarget();if(site&&!this.overlay){const b=$('world-interact');if(b){b.hidden=false;b.disabled=false;}const tx=$('interaction-text');if(tx)tx.textContent='E · Inspect historical landing site';}}
 openHeritageInfo(site){if(!site||this.overlay)return false;this.release();this.overlay='heritage';const bg=el('div');bg.className='world-overlay';bg.style.cssText='display:grid;place-items:center;z-index:120';const dialog=el('section');dialog.className='world-dialog';dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-label',site.name);dialog.style.cssText='max-width:min(540px,93vw);max-height:85vh;overflow:auto';
 const title=el('h2',site.name),tag=el('p',site.date+' · HISTORICAL RECORD'),location=el('p',Math.abs(site.lat).toFixed(site.family==='viking'?3:site.family==='insight'?6:5)+'° '+(site.lat<0?'S':'N')+' / '+Math.abs(site.lon).toFixed(site.family==='viking'?3:site.family==='insight'?6:5)+'° '+(site.lon<0?'W':'E')),time=el('p',site.eventUTC?'Touchdown: '+site.eventUTC+'; confirmation: '+site.receivedUTC+'.':'Historical lander site · '+site.date+' · source-specific position, not real-time tracking.'),desc=el('p',site.summary),credit=el('p',site.model?'Model credit: '+site.modelCredit+'. '+(exhibitActive(this.m,site.id)?'Educational display is loaded.':'Source exhibit unavailable or clear of your vehicles.'):'Location reference: NASA mission documentation.');
 const links=el('div');for(const [label,url]of [['Coordinates source',site.locationSource],...(site.timeSource?[['Historical time',site.timeSource]]:[]),['Mission',site.missionSource],...(site.model?[['Source 3D model',site.modelSource]]:[])]){const a=el('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.style.cssText='display:inline-block;margin:6px 12px 6px 0;color:#d9c7a2';links.append(a);}
 const b=el('button','Return to exploration');b.type='button';b.className='action';b.addEventListener('click',()=>this.closeHeritageInfo());dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();this.closeHeritageInfo();}});dialog.append(title,tag,location,time,desc,credit,links,b);bg.append(dialog);this.root.append(bg);this._heritageInfo=bg;b.focus();return true;
 }
 closeHeritageInfo(){this._heritageInfo?.remove();this._heritageInfo=null;if(this.overlay==='heritage')this.overlay=null;this.release();$('world-host')?.focus?.({preventScroll:true});this.updateHUD();}
 toggle(wanted){if(this.overlay==='heritage'){this.closeHeritageInfo();if(!wanted)return;}return super.toggle(wanted);}
 destroy(){this._heritageInfo?.remove();this._heritageList?.remove();releaseHeritage(this);return super.destroy();}
}
