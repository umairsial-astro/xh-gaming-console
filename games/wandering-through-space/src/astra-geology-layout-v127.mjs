import {activeGroundFrame} from './mars-ground-frame-v134.mjs';
// Geometry from original Astra assets, placed as illustrative gameplay on the
// measured Gale topography. These are not mapped or observed individual rocks.
import oldCatalog from '../assets/geology/catalog.mjs';
import extraCatalog from '../assets/geology/diversity-catalog-v127.mjs';
export const GEOLOGY_CATALOG=Object.freeze({...oldCatalog,...extraCatalog});
// Former legacy caprock anchors retained, but at mostly flat sites use
// appropriate heterogeneous smaller source rock assemblies inside old bounds.
// One repaired stratified outcrop remains where measured grade is appreciable.
const sites=[
 ['mars_slab',28,-22,.43],['mars_ventifact',34,-28,1.8],['mars_shard',32,-23,-.7],['mars_slab',37,-24,1.1],
 ['mars_ventifact',-30,-28,.9],['mars_slab',-35,-31,.6],['mars_shard',-32,-29,2],
 ['fractured_massif',-43,19,.3,.79],['mars_slab',-39,23,.6],['mars_ventifact',-37,26,1.1],['mars_shard',-41,24,-.4],
 ['fractured_massif',52,29,-.8,.66],['mars_ventifact',47,28,.2],['mars_slab',49,33,.65],
 ['mars_ventifact',-30,31,-.1],['mars_slab',-26,36,1.1],['mars_shard',-28,30,2.4],
 ['desiccation',23,18,.2,.92],['desiccation',25.35,18.4,.56,.76],['oxide_decal',24,20.5,-.48,.87],
 ['fractured_massif',-108,-67,.9,.82],['mars_ventifact',-103,-64,1.3],['mars_slab',-101,-65,.2],
 ['ejecta_fan',115,-73,-.4,.54],['mars_ventifact',110,-69,-.2],['mars_slab',112,-66,1.8],
 ['fractured_massif',-152,80,.5,.76],['caprock_wall',148,108,1.6,.84],['ejecta_fan',22,175,.7,.53],
 ['fractured_massif',-242,-172,-1,.72],['mars_ventifact',287,-187,.32,1.24],['fractured_massif',-235,206,-.7,.79],
 ['ejecta_fan',150,301,-.4,.56],['mars_slab',348,78,1.2,1.15],['fractured_massif',-387,110,.1,.81]
];
const decorative=id=>['desiccation','oxide_decal','mars_shard'].includes(id);
function makeSite(key,id,x,z,yaw,scale=1,source='legacy-anchor'){
 const cat=GEOLOGY_CATALOG[id],b=cat.lods.high,parts=cat.solidParts?.map(p=>Object.freeze({x:p.x*scale,z:p.z*scale,rx:p.rx*scale,rz:p.rz*scale,height:p.height*scale})).filter(p=>p.height>.19);
 return Object.freeze({key,id,x,z,yaw,scale,rx:Math.max(-b.min[0],b.max[0])*scale,rz:Math.max(-b.min[2],b.max[2])*scale,height:b.max[1]*scale,solid:!decorative(id),solidParts:parts,source,illustrative:true});
}
export const GEOLOGY_SITES=Object.freeze(sites.map(([id,x,z,yaw,s],i)=>makeSite(i,id,x,z,yaw,s)));
const CELL=96,LEGACY=640,CACHE_MAX=512,cache=new Map();let sampleHeight=null,extent=608;
const hash=(x,z,k=0)=>{let n=Math.imul(x|0,0x9e3779b1)^Math.imul(z|0,0x85ebca77)^Math.imul(k|0,0xc2b2ae3d);n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return ((n^(n>>>16))>>>0)/4294967296;};
const outside=(x,z)=>Math.max(Math.abs(x),Math.abs(z))>LEGACY&&Math.max(Math.abs(x),Math.abs(z))<extent-22;
// The exact physical terrain sampler is passed by the active Mars core once
// the source grid is initialized. No dependency/circular import or remote fetch.
export function configureGeologyField(height,extentM){if(typeof height!=='function'||!Number.isFinite(extentM))throw Error('Terrain sampler required');if(sampleHeight!==height||extent!==extentM){sampleHeight=height;extent=extentM;cache.clear();}}
function slope(x,z){if(!sampleHeight)return 0;const a=sampleHeight(x-5,z),b=sampleHeight(x+5,z),c=sampleHeight(x,z-5),d=sampleHeight(x,z+5);return [a,b,c,d].every(Number.isFinite)?Math.hypot(b-a,d-c)/10:Infinity;}
function cell(ix,iz){
 const key=ix+':'+iz;if(cache.has(key)){const v=cache.get(key);cache.delete(key);cache.set(key,v);return v;}const list=[];
 if(sampleHeight&&extent>LEGACY){
  // Cell centers use measured gradient for plausible rock/morphology selection,
  // and a deterministic coarse density field for sparse natural variation.
  const x=(ix*CELL)+20+56*hash(ix,iz,1),z=(iz*CELL)+20+56*hash(ix,iz,2),sl=slope(x,z),zone=hash(Math.floor(ix/5),Math.floor(iz/5),13);
  const density=.24+.46*zone+Math.min(.2,sl*.65);
  if(outside(x,z)&&sl<.48&&hash(ix,iz,3)<density){
   const u=hash(ix,iz,4);let id;
   if(sl<.065)id=u<.15?'desiccation':u<.24?'oxide_decal':u<.54?'ejecta_fan':u<.84?'mars_ventifact':'mars_slab';
   else if(sl<.20)id=u<.41?'fractured_massif':u<.67?'mars_ventifact':u<.84?'mars_slab':'ejecta_fan';
   else id=u<.10?'caprock_wall':u<.58?'fractured_massif':u<.80?'mars_ventifact':'mars_slab';
   const scale=id==='caprock_wall'?.67+.23*hash(ix,iz,7):id==='fractured_massif'?.55+.43*hash(ix,iz,7):id==='ejecta_fan'?.56+.45*hash(ix,iz,7):.58+.64*hash(ix,iz,7);
   list.push(makeSite('w:'+key+':0',id,x,z,hash(ix,iz,6)*Math.PI*2,scale,'measured-slope illustrative cluster'));
   const n=1+Math.floor(3*hash(ix,iz,8));
   for(let j=1;j<=n;j++){const a=hash(ix,iz,10+j*5)*Math.PI*2,r=6+9*hash(ix,iz,11+j*5),xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r;if(!outside(xx,zz)||slope(xx,zz)>.40)continue;
    const k=hash(ix,iz,12+j*5),kind=k<.45?'mars_shard':k<.72?'mars_slab':k<.93?'mars_ventifact':'oxide_decal',ss=.5+.58*hash(ix,iz,13+j*5),q=makeSite('w:'+key+':'+j,kind,xx,zz,hash(ix,iz,14+j*5)*Math.PI*2,ss,'illustrative satellite fragment');
    if(list.every(v=>Math.hypot(xx-v.x,zz-v.z)>Math.max(v.rx,v.rz)+Math.max(q.rx,q.rz)+.6))list.push(q);
   }
  }
 }
 const result=Object.freeze(list);cache.set(key,result);if(cache.size>CACHE_MAX)cache.delete(cache.keys().next().value);return result;
}
export function geologySitesNear(x,z,radius=100){if(activeGroundFrame())return [];
 if(![x,z,radius].every(Number.isFinite)||radius<0)return [];
 // Static legacy anchors remain stable. Beyond that only adjacent cells read;
 // art and collision query the same hash/terrain-generated descriptors.
 const out=GEOLOGY_SITES.filter(q=>Math.hypot(x-q.x,z-q.z)<=radius);
 if(extent<=LEGACY||!sampleHeight)return out;
 const ix0=Math.floor((x-radius-18)/CELL),ix1=Math.floor((x+radius+18)/CELL),iz0=Math.floor((z-radius-18)/CELL),iz1=Math.floor((z+radius+18)/CELL);
 for(let iz=iz0;iz<=iz1;iz++)for(let ix=ix0;ix<=ix1;ix++)for(const q of cell(ix,iz))if(Math.hypot(x-q.x,z-q.z)<=radius)out.push(q);
 return out;
}
export function geologyCacheStats(){return {cells:cache.size,max:CACHE_MAX,extentM:extent,legacySites:GEOLOGY_SITES.length};}
export function geologyClearance(q,x,z,pad){const dx=x-q.x,dz=z-q.z,c=Math.cos(q.yaw),s=Math.sin(q.yaw),a=dx*c-dz*s,b=dx*s+dz*c;
 if(q.solidParts?.length)return Math.min(...q.solidParts.map(v=>Math.max(Math.abs(a-v.x)/(v.rx+pad),Math.abs(b-v.z)/(v.rz+pad))));
 return Math.max(Math.abs(a)/(q.rx+pad),Math.abs(b)/(q.rz+pad));
}
export function geologyBlocked(x,z,pad=.3,oldX=NaN,oldZ=NaN){
 return geologySitesNear(x,z,Math.max(0,pad)+9).some(q=>q.solid&&geologyClearance(q,x,z,pad)<1&&!(Number.isFinite(oldX)&&geologyClearance(q,oldX,oldZ,pad)<1&&geologyClearance(q,x,z,pad)>geologyClearance(q,oldX,oldZ,pad)));
}
// Actual source shard small-scale scatter positions (game art). No generic
// icosahedra, no collision for sub-15cm loose surface gravel.
export function sourcePebblesNear(x,z,terrainHeight,{software=false,avoid=()=>false}={}){
 const step=2.1,r=software?10.5:15,limit=software?27:76,ix0=Math.floor((x-r)/step),ix1=Math.floor((x+r)/step),iz0=Math.floor((z-r)/step),iz1=Math.floor((z+r)/step),out=[];
 for(let iz=iz0;iz<=iz1;iz++)for(let ix=ix0;ix<=ix1;ix++){const xx=(ix+.15+.7*hash(ix,iz,71))*step,zz=(iz+.15+.7*hash(ix,iz,72))*step,d=Math.hypot(xx-x,zz-z);if(d>r||d<.55||Math.max(Math.abs(xx),Math.abs(zz))>extent-1||!Number.isFinite(terrainHeight(xx,zz))||avoid(xx,zz)||geologyBlocked(xx,zz,.32))continue;
  const density=.12+.50*hash(Math.floor(ix/4),Math.floor(iz/4),77);if(hash(ix,iz,75)>density)continue;
  out.push({x:xx,z:zz,yaw:hash(ix,iz,78)*Math.PI*2,scale:.09+.29*hash(ix,iz,79)**1.7,d});
 }
 return out.sort((a,b)=>a.d-b.d).slice(0,limit);
}
