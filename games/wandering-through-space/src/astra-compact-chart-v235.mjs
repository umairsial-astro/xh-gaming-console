// Existing exterior-only radar slot; same actual game's contextual chart.
// Nothing in this module changes mission, game controls, routes or source data.
import {stationMapContext,stationMapLayout} from './astra-context-map-v189.mjs';
const cache=new WeakMap(),mediaCache=new WeakMap(),period=250,bearingStep=Math.PI/180;
const currentYaw=w=>Number.isFinite(w.m?.astraNavigation?.yaw)?w.m.astraNavigation.yaw:null;
const changedBearing=(a,b)=>a===null||b===null?a!==b:Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))>=bearingStep;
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
 // Navigation yaw shares this chart's actual +X-right/+Z-down world
 // basis: yaw 0 faces -Z (up), positive pi/2 faces +X. It is the heading
 // bearing of the craft, independent of free-look camera and velocity.
 // Pitch is deliberately not a radial displacement or a second axis here.
 ctx.fillStyle='#fff';ctx.beginPath();
 if(Number.isFinite(model.attitudeYaw)){
  const dx=Math.sin(model.attitudeYaw),dy=-Math.cos(model.attitudeYaw),sx=-dy,sy=dx;
  const at=(forward,side)=>[own.x+dx*forward+sx*side,own.y+dy*forward+sy*side];
  ctx.moveTo(...at(15,0));ctx.lineTo(...at(-9,8));ctx.lineTo(...at(-4,0));ctx.lineTo(...at(-9,-8));ctx.closePath();
  // A dark outline keeps the white ship's nose readable where a body marker
  // or ring is immediately behind the actual ownship position.
  ctx.strokeStyle='#101619';ctx.lineWidth=2;ctx.stroke();
 }else{
  // An invalid/no attitude is a position only, not an invented heading.
  ctx.moveTo(own.x,own.y-6);ctx.lineTo(own.x+6,own.y);ctx.lineTo(own.x,own.y+6);ctx.lineTo(own.x-6,own.y);ctx.closePath();
 }
 ctx.fill();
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
 if(prev?.canvas===canvas&&prev.W===canvas.width&&prev.H===canvas.height&&now>=prev.time&&now-prev.time<period){
  // Reuse the already-computed body locations and scope during the existing
  // 250 ms cadence. A meaningful attitude change gets a new arrow on this
  // actual cached chart without resampling ephemerides for every turn.
  const yaw=currentYaw(w);
  if(changedBearing(yaw,prev.yaw)){
   const model={...prev.model,attitudeYaw:yaw};
   if(!drawCompactStationChart(canvas,model)){clearCompactStationChart(w);return false;}
   prev.model=model;prev.yaw=yaw;
  }
  w.root.dataset.astraCompactChart='true';return true;
 }
 const model=stationMapContext(w,now);if(!model||!drawCompactStationChart(canvas,model)){clearCompactStationChart(w);return false;}
 cache.set(w,{canvas,W:canvas.width,H:canvas.height,time:now,model,yaw:model.attitudeYaw});w.root.dataset.astraCompactChart='true';return true;
}
