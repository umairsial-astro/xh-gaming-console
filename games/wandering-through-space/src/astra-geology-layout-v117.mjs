// Fictional field geology. IDs describe appearance analogues, not Earth/Mars locations.
import catalog from '../assets/geology/catalog.mjs';
export const GEOLOGY_CATALOG=catalog;
// metre coordinates clear of landing basin, habitat, rover and approach corridors.
// Independent authored outcrops, not mountains scaled up from small rocks.
const sites=[
 ['mars_slab',28,-22,.43],['mars_ventifact',34,-28,1.8],['mars_shard',32,-23,-.7],['mars_slab',37,-24,1.1],
 ['mars_ventifact',-30,-28,.9],['mars_slab',-35,-31,.6],['mars_shard',-32,-29,2],
 ['caprock_wall',-43,19,.3],['mars_slab',-39,23,.6],['mars_ventifact',-37,26,1.1],['mars_shard',-41,24,-.4],
 ['caprock_wall',52,29,-.8],['mars_ventifact',47,28,.2],['mars_slab',49,33,.65],
 ['mars_ventifact',-30,31,-.1],['mars_slab',-26,36,1.1],['mars_shard',-28,30,2.4],
 ['desiccation',23,18,.2],['desiccation',25.35,18.4,.2],['desiccation',24,20.5,.2],
 ['caprock_wall',-108,-67,.9],['mars_ventifact',-103,-64,1.3],['mars_slab',-101,-65,.2],
 ['caprock_wall',115,-73,-.4],['mars_ventifact',110,-69,-.2],['mars_slab',112,-66,1.8],
 ['caprock_wall',-152,80,.5],['caprock_wall',148,108,1.6],['caprock_wall',22,175,.7],
 ['caprock_wall',-242,-172,-1],['caprock_wall',287,-187,.32],['caprock_wall',-235,206,-.7],
 ['caprock_wall',150,301,-.4],['caprock_wall',348,78,1.2],['caprock_wall',-387,110,.1]
];
export const GEOLOGY_SITES=Object.freeze(sites.map(([id,x,z,yaw],i)=>{
 const b=catalog[id].lods.high;return Object.freeze({key:i,id,x,z,yaw,rx:Math.max(-b.min[0],b.max[0]),rz:Math.max(-b.min[2],b.max[2]),height:b.max[1],solid:id!=='desiccation'&&id!=='mars_shard'});
}));
function clearance(q,x,z,pad){const dx=x-q.x,dz=z-q.z,c=Math.cos(q.yaw),s=Math.sin(q.yaw),a=dx*c-dz*s,b=dx*s+dz*c;return Math.max(Math.abs(a)/(q.rx+pad),Math.abs(b)/(q.rz+pad));}
export function geologyBlocked(x,z,pad=.3,oldX=NaN,oldZ=NaN){
 return GEOLOGY_SITES.some(q=>q.solid&&clearance(q,x,z,pad)<1&&!(Number.isFinite(oldX)&&clearance(q,oldX,oldZ,pad)<1&&clearance(q,x,z,pad)>clearance(q,oldX,oldZ,pad)));
}
