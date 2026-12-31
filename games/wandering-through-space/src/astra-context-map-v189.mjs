import {syncCloseBodyMapUI,hideCloseBodyMapUI} from './station-close-body-map-v202.mjs';
import {nearbyStarMapLayer,nearbyStarMapDetail,syncNearbyStarMapUI,hideNearbyStarMapUI} from './nearby-star-map-v255.mjs';
import {marsGameMapEpoch} from './mars-game-datum-v199.mjs';
import {validateAstraPointToLocal,marsLocalValidationText} from './mars-local-link-validation-v199.mjs';
import {smallBodyMapLayer,smallBodyMapDetail,syncSmallBodyMapUI,hideSmallBodyMapUI} from './small-body-context-map-v200.mjs';
import {marsStationMapPoint,marsStationMapText} from './mars-station-map-v198.mjs';
// Display-only game-world context map. No flight planning, automatic control,
// location initialization, or mission mutation. Use the same registered game
// reference positions as the station world and console, not target preview.
import {BODIES} from './cosmos-data-v160.mjs';
import {gameBodyCenter,gameCelestialSource} from './game-celestial-reference-v177.mjs';
const AU=149597870.7,LY=9460730472580.8,SOLAR_BOUNDARY=100000*AU,LOCAL_HOST_BOUNDARY=2*AU;
const hosts=BODIES.filter(b=>b.star),sol=hosts.find(b=>b.id==='sol');
const valid=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const delta=(a,b)=>a.map((v,i)=>v-b[i]);
const distance=(a,b)=>Math.hypot(...delta(a,b));
export function stationMapContext(w,now=Date.now()){
 if(!w.activeAstra?.()||w.planetSurface?.active||w.crewDeck?.active||!valid(w.m?.astraNavigation?.position)){nearbyStarMapLayer(w,'none');return null;}
 const f=w.m.astraNavigation,position=f.position.slice(),centerOf=id=>gameBodyCenter(f,id,now);
 const entries=hosts.map(body=>({body,position:centerOf(body.id)})).filter(e=>valid(e.position));
 const sun=entries.find(e=>e.body===sol);if(!sun)return null;
 const nearby=entries.filter(e=>e.body!==sol&&distance(e.position,position)<=LOCAL_HOST_BOUNDARY).sort((a,b)=>distance(a.position,position)-distance(b.position,position))[0];
 const system=nearby?.body.system||(distance(sun.position,position)<=SOLAR_BOUNDARY?'Solar System':null);
 const origin=(nearby||sun).position.slice(),kind=nearby?'stellar':system?'solar':'galaxy',unit=kind==='galaxy'?LY:AU,label=kind==='solar'?'Solar System':kind==='stellar'?system:'Milky Way · nearby systems';
 const bodies=kind==='galaxy'?hosts:kind==='solar'?BODIES.filter(b=>b.system==='Solar System'&&(b.star||b.planet||b.id==='pluto')):BODIES.filter(b=>b.system===system&&!b.region);
 const points=bodies.map(body=>({id:body.id,label:body.name,position:centerOf(body.id),source:gameCelestialSource(f,body.id).bodySource})).filter(b=>valid(b.position));
 const ross128Reference=kind==='stellar'&&nearby.body.id==='ross128';
 if(ross128Reference){const planet=points.find(p=>p.id==='ross128-b');if(planet){planet.label+='*';planet.referenceOnly=true;}}
 const teegardenReference=kind==='stellar'&&nearby.body.id==='teegarden';
 if(teegardenReference){for(const key of ['b','c','d']){const planet=points.find(p=>p.id==='teegarden-'+key);if(planet){planet.label='Teegarden '+key+'*';planet.referenceOnly=true;}}}
 const proximaReference=kind==='stellar'&&nearby.body.id==='proxima';
 if(proximaReference){for(const key of ['b','d']){const planet=points.find(p=>p.id==='proxima-'+key);if(planet){planet.label='Proxima '+key+'*';planet.referenceOnly=true;}}}
 const smallBodyLayer=smallBodyMapLayer(w,kind);if(smallBodyLayer)points.push(...smallBodyLayer.points);const nearbyStarLayer=nearbyStarMapLayer(w,kind);if(nearbyStarLayer)points.push(...nearbyStarLayer.points);
 const pos=delta(position,origin),range=Math.hypot(...pos)/unit,source=gameCelestialSource(f);
 const unitLabel=kind==='galaxy'?'ly':'AU',sourceText=kind==='stellar'||kind==='galaxy'?'Registered nearby-star catalogue; exoplanet phase positions approximate.':source.label;
 const regionText=kind==='galaxy'?(nearbyStarLayer?'Registered game hosts plus optional archive reference stars; not a mapped full Milky Way.':'Registered nearby systems only; not a mapped full Milky Way.'):kind==='stellar'?'2 AU game display neighborhood, not a measured system boundary.':'100,000 AU outer Oort reference is a game display boundary, not a measured edge.';
 const mars=BODIES.find(b=>b.id==='mars'),marsReference=kind==='solar'?marsStationMapPoint(mars,position,centerOf('mars'),marsGameMapEpoch(w.m,now)):null;
 const description=kind==='galaxy'?'Interstellar game position and registered nearby systems; independent celestial atlas is reference only.':label+' game chart uses actual simulated station position and the scene’s registered source centres; celestial atlas is separate.';
 return {kind,...(nearbyStarLayer?{nearbyStarLayer}:{}),marsReference,marsLinkCheck:marsReference&&w.overlay==='map'?validateAstraPointToLocal(w.m,now):null,smallBodyLayer,ross128Reference,teegardenReference,proximaReference,label,localLabel:label,description,sourceText,regionText,position,origin,pos,points,range,unit,unitLabel,attitudeYaw:Number.isFinite(f.yaw)?f.yaw:null};
}
const fmt=n=>Number(n).toLocaleString('en',{maximumFractionDigits:4});
export function stationMapDetail(model){
 return 'White diamond: actual Astra game position. X/Z projection, radial compression shown; not scale-linear. Simulated 3D distance from '+(model.kind==='stellar'?model.label+' host':'Sun')+' '+fmt(model.range)+' '+model.unitLabel+'. '+model.sourceText+' '+model.regionText+' No course is changed by this map.'+(model.marsReference?' '+marsStationMapText(model.marsReference):'')+(model.marsLinkCheck?' '+marsLocalValidationText(model.marsLinkCheck):'') +smallBodyMapDetail(model.smallBodyLayer)+nearbyStarMapDetail(model.nearbyStarLayer)+(model.ross128Reference?' Ross 128: NASA Exoplanet Archive distance 3.374540 ± 0.000805 pc; archive coordinate epoch unspecified, no proper-motion update. M4 host, radius 0.1967 ± 0.0077 solar, 3192 ± 60 K (Bonfils et al. 2018). Ross 128 b*: confirmed by radial velocity; period 9.8658 ± 0.0070 d, semi-major axis 0.0496 ± 0.0017 AU, minimum mass 1.40 ± 0.21 Earth, eccentricity 0.116 ± 0.097. Hollow square marks an illustrative game phase, not measured position; radius, atmosphere and surface unmeasured.':'')+(model.teegardenReference?' Teegarden’s Star: NASA Exoplanet Archive distance 3.83078 pc (+0.00398/−0.00397), coordinate epoch unspecified; measured proper motion 5.1233 arcsec/yr is not propagated in this game catalogue. Dreizler et al. (2024): stellar radius 0.120 ± 0.012 solar, temperature 3034 ± 45 K. Confirmed radial-velocity planets (fitted minimum masses m sin i): b* period 4.90634 ± 0.00041 d, semi-major axis 0.0259 AU (+0.0008/−0.0009), minimum mass 1.16 Earth (+0.12/−0.11); c* 11.416 ± 0.003 d, 0.0455 AU (+0.0015/−0.0016), 1.05 Earth (+0.14/−0.13); d* 26.13 d (+0.03/−0.04), 0.0791 AU (+0.0025/−0.0027), 0.82 ± 0.17 Earth minimum mass. Hollow squares are illustrative game phases, not measured 3D positions or new destinations. Planet radii, atmospheres and surfaces not established by these radial-velocity solutions.':'')+(model.proximaReference?" Proxima Centauri: NASA Exoplanet Archive distance 1.30119 pc (+0.00034/−0.00035); coordinate epoch unspecified, catalogue proper motion 3.85887 arcsec/yr not propagated. M5.5V host, reference radius 0.141 ± 0.021 solar and 2900 ± 100 K (Suárez Mascareño et al. 2025, Table 2 compilation; legacy game radius differs). Confirmed radial-velocity planets, adopted 2025 circular fit (eccentricity fixed at 0, not measured zero): b* period 11.18465 ± 0.00053 d, semi-major axis 0.04848 ± 0.00029 AU, minimum mass m sin i 1.055 ± 0.055 Earth; d* 5.12338 ± 0.00035 d, 0.02881 ± 0.00017 AU, minimum mass 0.260 ± 0.038 Earth. Proxima c remains a candidate and is not plotted. Hollow squares show illustrative game phases, not measured current 3D positions or new destinations; planet radii, atmosphere and surfaces are not established by these radial-velocity solutions.":'');
}
export function stationMapLayout(model,w,h){
 const cx=w/2,cy=h/2,r=Math.max(1,Math.min(w,h)*.42-8),raw=[...model.points.map(b=>({id:b.id,label:b.label,xyz:delta(b.position,model.origin),source:b.source,referenceOnly:b.referenceOnly===true})),{id:'ownship',label:'ASTRA',xyz:model.pos,source:'simulated game position'}];
 const values=raw.map(b=>Math.hypot(b.xyz[0],b.xyz[2])/model.unit),max=Math.max(model.kind==='solar'?40:model.kind==='stellar'?.1:5,...values)*1.1;
 const core=model.kind==='solar'?.1:model.kind==='stellar'?.001:.1,warp=n=>Math.log1p(n/core)/Math.log1p(max/core);
 const points=raw.map((b,i)=>{const [x,,z]=b.xyz.map(n=>n/model.unit),d=values[i],s=d>0?r*warp(d)/d:0;return {...b,x:cx+x*s,y:cy+z*s};});
 return {cx,cy,r,max,warp,points};
}
export function drawStationMap(canvas,model){
 const ctx=canvas?.getContext?.('2d');if(!ctx)return false;const w=canvas.width,h=canvas.height;if(w<40||h<40)return false;
 const l=stationMapLayout(model,w,h),{cx,cy,r}=l;
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#0a1118';ctx.fillRect(0,0,w,h);
 ctx.lineWidth=1;ctx.strokeStyle='#2b414d';
 for(const frac of [.25,.5,.75,1]){ctx.beginPath();ctx.arc(cx,cy,r*frac,0,Math.PI*2);ctx.stroke();}
 ctx.beginPath();ctx.moveTo(cx-r,cy);ctx.lineTo(cx+r,cy);ctx.moveTo(cx,cy-r);ctx.lineTo(cx,cy+r);ctx.stroke();
 const own=l.points.find(b=>b.id==='ownship'),ordered=[own,...l.points.filter(b=>b!==own)],font=w<400?11:13,boxes=[];
 ctx.font='600 '+font+'px system-ui';ctx.textBaseline='top';
 for(const p of [...ordered.slice(1),own]){const own=p.id==='ownship';ctx.fillStyle=own?'#fff':p.source==='dated-horizons'?'#72c7d8':'#d4b078';ctx.beginPath();if(own){ctx.moveTo(p.x,p.y-6);ctx.lineTo(p.x+6,p.y);ctx.lineTo(p.x,p.y+6);ctx.lineTo(p.x-6,p.y);ctx.closePath();}else if(p.referenceOnly){ctx.strokeStyle='#9fbfc9';ctx.strokeRect(p.x-3,p.y-3,6,6);continue;}else ctx.arc(p.x,p.y,3.2,0,Math.PI*2);ctx.fill();}
 for(const p of ordered){const tw=ctx.measureText(p.label).width,offsets=[[8,-16],[-tw-8,-16],[9,8],[-tw-8,8],[8,-33],[-tw-8,24]];for(const [dx,dy]of offsets){const x=Math.max(4,Math.min(w-tw-4,p.x+dx)),y=Math.max(18,Math.min(h-font-18,p.y+dy)),b=[x,y,x+tw,y+font];if(boxes.some(q=>q[0]<b[2]+3&&q[2]>b[0]-3&&q[1]<b[3]+3&&q[3]>b[1]-3))continue;boxes.push(b);ctx.fillStyle=p===own?'#fff':p.referenceOnly?'#9fbfc9':'#c7d4db';ctx.fillText(p.label,x,y);break;}}
 ctx.font='10px system-ui';ctx.fillStyle='#adbac0';ctx.fillText('RADIAL COMPRESSED · '+model.unitLabel.toUpperCase()+' · X/Z',8,4);ctx.fillText('Outer ring '+fmt(l.max)+' '+model.unitLabel,8,h-14);return true;
}
export function applyStationMapUI(w,model,doc=document){
 if(!model||w.atlasBridge?.active){hideSmallBodyMapUI(doc);hideCloseBodyMapUI(doc);hideNearbyStarMapUI(doc);return false;}
 const get=id=>doc.getElementById(id),title=get('map-title'),sub=get('map-subtitle'),detail=get('waypoint-label'),canvas=get('large-map');
 if(title)title.textContent=model.label;if(sub)sub.textContent='ASTRA GAME POSITION / COMPRESSED X-Z PROJECTION';if(detail)detail.textContent=stationMapDetail(model);
 syncSmallBodyMapUI(w,model,doc);syncCloseBodyMapUI(w,model,doc);syncNearbyStarMapUI(w,model,doc);
 if(canvas){if(!canvas.dataset.stationMapManaged){canvas.dataset.stationMapManaged='true';canvas.dataset.stationMapOriginalAria=canvas.getAttribute('aria-label')??'';}canvas.setAttribute('aria-label',model.label+' map. '+stationMapDetail(model));}
 return true;
}

export function clearStationMapUI(doc=document){hideSmallBodyMapUI(doc);hideCloseBodyMapUI(doc);hideNearbyStarMapUI(doc);const c=doc.getElementById('large-map');if(!c?.dataset.stationMapManaged)return;const a=c.dataset.stationMapOriginalAria;if(a)c.setAttribute('aria-label',a);else c.removeAttribute('aria-label');delete c.dataset.stationMapManaged;delete c.dataset.stationMapOriginalAria;}
