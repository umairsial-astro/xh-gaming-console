// Existing exterior-only radar slot; same actual game's contextual chart.
// Nothing in this module changes mission, game controls, routes or source data.
import {stationMapContext,stationMapLayout} from './astra-context-map-v189.mjs';
const cache=new WeakMap(),mediaCache=new WeakMap(),period=250;
const desktopMedia='(min-width:901px) and (min-height:481px) and (hover:hover) and (pointer:fine)';
function desktopEligible(doc){const view=doc?.defaultView;if(!view?.matchMedia)return true;let query=mediaCache.get(view);if(!query){query=view.matchMedia(desktopMedia);mediaCache.set(view,query);}return query.matches!==false;}
export function clearCompactStationChart(w){if(w.root?.dataset)delete w.root.dataset.astraCompactChart;cache.delete(w);}
export function drawCompactStationChart(canvas,model){
 const ctx=canvas?.getContext?.('2d'),W=canvas?.width,H=canvas?.height;
 if(!ctx||!model||Math.min(W,H)<80)return false;
 const l=stationMapLayout(model,W,H),{cx,cy,r}=l;
 ctx.clearRect(0,0,W,H);ctx.fillStyle='#101619';ctx.fillRect(0,0,W,H);
 ctx.strokeStyle='#657178';ctx.lineWidth=1;
 for(const frac of [.25,.5,.75,1]){ctx.beginPath();ctx.arc(cx,cy,r*frac,0,Math.PI*2);ctx.stroke();}
 ctx.beginPath();ctx.moveTo(cx-r,cy);ctx.lineTo(cx+r,cy);ctx.moveTo(cx,cy-r);ctx.lineTo(cx,cy+r);ctx.stroke();
 for(const p of l.points){if(p.id==='ownship')continue;ctx.beginPath();
  if(p.referenceOnly){ctx.strokeStyle='#9fbfc9';ctx.strokeRect(p.x-3,p.y-3,6,6);}
  else{ctx.fillStyle=p.source==='dated-horizons'?'#72c7d8':'#d4b078';ctx.arc(p.x,p.y,3.3,0,Math.PI*2);ctx.fill();}
 }
 const own=l.points.find(p=>p.id==='ownship');if(!own)return false;
 ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(own.x,own.y-6);ctx.lineTo(own.x+6,own.y);ctx.lineTo(own.x,own.y+6);ctx.lineTo(own.x-6,own.y);ctx.closePath();ctx.fill();
 const label=model.kind==='galaxy'?'NEARBY SYSTEMS':model.kind==='solar'?'SOLAR SYSTEM':model.label.toUpperCase();
 // Keep both captions within the circular clip of the existing radar housing.
 ctx.font='600 14px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f1f4f5';ctx.fillText(label,cx,cy-r-7,r*1.0);
 ctx.font='11px system-ui';ctx.fillStyle='#c7d4db';ctx.fillText('X/Z · COMPRESSED · '+model.unitLabel.toUpperCase(),cx,cy+r+7,r*1.0);
 return true;
}
export function updateCompactStationChart(w,canvas,doc=globalThis.document,now=Date.now()){
 // The desktop exterior slot can show the actual source chart. Keep mobile
 // touch layout and FPP physical panels unchanged; use the existing map button.
 if(!w.root?.dataset||!canvas||w.settings?.camera!=='third-person'||doc?.hidden||!desktopEligible(doc)||doc?.documentElement?.dataset?.mobileLandscape==='true'||w.overlay||w.disposed||w.root.hidden||!w.activeAstra?.()||!w._carrierView?.deck||w.planetSurface?.active||w.crewDeck?.active||w.atlasBridge?.active){clearCompactStationChart(w);return false;}
 const prev=cache.get(w);
 if(prev?.canvas===canvas&&prev.W===canvas.width&&prev.H===canvas.height&&now>=prev.time&&now-prev.time<period){w.root.dataset.astraCompactChart='true';return true;}
 const model=stationMapContext(w,now);if(!model||!drawCompactStationChart(canvas,model)){clearCompactStationChart(w);return false;}
 cache.set(w,{canvas,W:canvas.width,H:canvas.height,time:now});w.root.dataset.astraCompactChart='true';return true;
}
