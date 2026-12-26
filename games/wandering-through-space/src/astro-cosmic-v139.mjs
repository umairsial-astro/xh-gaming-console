// Educational source observations only. No flight capability, heading, epoch propagation or route.
import {NEARBY_STARS,LY_M,PC_M,physicalSelection,displayDistance} from './astro-catalog-v105.mjs';
const galaxy=(id,name,ly,source,note)=>Object.freeze({id,name,kind:'galaxy',distanceLy:ly,color:'#c2b4e3',source,provenance:note+' NASA approximate Earth distance; uncertainty is not quoted by this source.'});
export const GALAXIES=Object.freeze([
 galaxy('lmc','Large Magellanic Cloud',160000,'https://science.nasa.gov/asset/hubble/double-bubble-of-gas-and-dust-in-the-large-magellanic-cloud/','Satellite galaxy of the Milky Way.'),
 galaxy('smc','Small Magellanic Cloud',200000,'https://science.nasa.gov/missions/hubble/hubble-captures-a-glittering-neighbor/','Dwarf galaxy neighboring the Milky Way.'),
 galaxy('m31','Andromeda Galaxy (M31)',2500000,'https://science.nasa.gov/svs/the-andromeda-galaxy/','Nearby major spiral galaxy.'),
]);
export const COSMIC_OBJECTS=Object.freeze([NEARBY_STARS[0],...GALAXIES]);
export const COSMIC_IDS=Object.freeze(COSMIC_OBJECTS.map(o=>o.id));
export const cosmicDistanceLy=o=>o?.distanceLy??(o?.distancePc?o.distancePc*PC_M/LY_M:null);
export const cosmicSelection=id=>{const o=COSMIC_OBJECTS.find(x=>x.id===id);return o?{id,object:o,layer:'cosmic',xyz:null,distanceM:cosmicDistanceLy(o)*LY_M,unit:'ly',frame:'Distance only, not spatial coordinates; galaxy values are rounded Earth distances.',epoch:'Source reference (not live)',referenceOnly:true}:null;};
export const atlasSelection=(id,layer,jd)=>layer==='cosmic'?cosmicSelection(id):physicalSelection(id,layer,jd);
export function compareAtlas(selected,mark,layer,jd){if(!mark||mark===selected)return null;const a=atlasSelection(selected,layer,jd),b=atlasSelection(mark,layer,jd);if(!a||!b)return null;
 if(layer==='cosmic')return {label:'Source distance ratio',value:(a.distanceM/b.distanceM).toPrecision(3)+'×',note:'Selected ÷ marked radial distance; not a separation or travel distance.'};
 if(!a.xyz||!b.xyz)return {label:'Comparison unavailable',value:'—',note:'Moon lacks an independent position in this catalog.'};
 if(layer==='sky'){const dot=a.xyz.reduce((s,x,i)=>s+x*b.xyz[i],0);return {label:'Sky angular separation',value:(Math.acos(Math.max(-1,Math.min(1,dot)))*180/Math.PI).toFixed(2)+'°',note:'Static catalog sightline directions, not travel heading.'};}
 return {label:'Reference separation',value:displayDistance(Math.hypot(...a.xyz.map((x,i)=>x-b.xyz[i]))),note:layer==='solar'?'Approximate ephemeris geometry at selected date; not route distance.':'Approximate archive Cartesian separation; not route distance.'};
}
export function capability(id){if(id==='mars')return {label:'Playable Mars / observation route',note:'Mars surface gameplay and optional staged Astra observation are implemented. Select on the bridge to start a separate observation.'};if(id==='moon')return {label:'Astra observation + local sortie',note:'Staged globe and source-verified 512 m Apollo 11 local sortie, including manual local flight and EVA. No whole-Moon surface gameplay.'};if(id==='jupiter'||id==='saturn')return {label:'Astra observation only',note:id==='jupiter'?'Optional staged observation of the 2015 Hubble OPAL atmospheric map, with uncovered poles masked. No landing.':'Optional staged observation of the fixed 2019 Hubble disk and rings photograph. No landing.'};return {label:'Reference only',note:'No playable expedition to this object. Reference selections never move the astronaut or vehicle.'};}
export function cosmicScaleX(ly,width){return 20+Math.log10(Math.max(1,ly))/7*Math.max(1,width-40);}
export function drawCosmicDistances(ctx,w,h,{selected,mark}={}){const left=20,top=72,bottom=h-59,gridW=Math.max(1,w-40),rowH=Math.max(1,(bottom-top)/COSMIC_OBJECTS.length);ctx.fillStyle='#0b1017';ctx.fillRect(0,0,w,h);ctx.font='10px system-ui';ctx.textAlign='center';for(let i=0;i<=7;i++){const x=cosmicScaleX(10**i,w);ctx.strokeStyle='#34434e';ctx.beginPath();ctx.moveTo(x,top-4);ctx.lineTo(x,bottom);ctx.stroke();if(i%2===0||w>=400){ctx.fillStyle='#a7b7c4';ctx.fillText(['1','10','100','1k','10k','100k','1m','10m'][i],x,bottom+14);}}
 const points=[];COSMIC_OBJECTS.forEach((o,i)=>{const ly=cosmicDistanceLy(o),x=cosmicScaleX(ly,w),y=top+(i+.62)*rowH;ctx.fillStyle=o.id===selected?'#e8d2a2':o.id===mark?'#93d4dc':'#826ea4';ctx.fillRect(left,y-2,Math.max(1,x-left),4);ctx.beginPath();ctx.arc(x,y,5,0,2*Math.PI);ctx.fill();ctx.textAlign='left';ctx.font='600 11px system-ui';ctx.fillStyle='#e3e7ef';ctx.fillText(o.name,left,y-9);points.push({o,pos:[x,y,0],vec:null});});
 return {points,legend:'LOG DISTANCE SCALE · LIGHT-YEARS',count:points.length};}
