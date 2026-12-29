import {regional128Coverage} from './mars-regional-128-v286.mjs';
import {activeMola16Coverage} from './mars-mola16-v144.mjs';
// Source coverage/provenance only; never alters terrain, player position, settings,
// or actual map resolution. Coordinates are game-source reference directions.
import {galeLocalOffset,galeSourceAt} from './gale-measured-terrain-v118.mjs';
import {CONTINENTAL,continentalElevationAt} from "./mars-global-source-v129.mjs";
import {GALE_ATLAS} from './mars-orbit-detail-v123.mjs';
import {CTX_STREAM} from './mars-ctx-stream-v129.mjs';
const R=3396190,M_PER_DEG=Math.PI*R/180,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),wrap=(x,n)=>((x%n)+n)%n;
const validGeo=g=>g&&Number.isFinite(g.latitudeDeg+g.longitudeDeg)&&Math.abs(g.latitudeDeg)<=90;
export const MARS_SOURCE_TIER=Object.freeze({
 globalDEM:Object.freeze({id:'mola4',spacingM:M_PER_DEG/4,grid:[1440,720],bounds:[-180,-90,180,90]}),
 continentalDEM:Object.freeze({id:'mola32',spacingM:M_PER_DEG/32,grid:[704,704],bounds:[126.375,-15.59375,148.375,6.40625]}),
 regionalDEM:Object.freeze({id:'mola128',spacingM:M_PER_DEG/128,grid:[72,72],bounds:[137.1171875,-4.875,137.6796875,-4.3125]}),
 localDEM:Object.freeze({id:'gale-local',spacingM:2,grid:[128,128],extentM:256}),
 contextDEM:Object.freeze({id:'gale-context',spacingM:12,grid:[128,128],extentM:1536}),
 viking:Object.freeze({id:'mdim21',nativeM:232,high:[2048,1024],low:[512,256],tilePx:256,maxVerifiedLevel:7}),
 ctx:Object.freeze({id:CTX_STREAM.id,tilePx:512,maxVerifiedLevel:11,latLimit:88,spacingM:CTX_STREAM.nominalEquatorSpacingM}),
 galeCTX:Object.freeze({id:'Gale_CTX_BlockAdj_dd',bounds:[137.197265625,-4.833984375,137.63671875,-4.39453125],copy:[1280,1280],spacingM:M_PER_DEG*.439453125/1280})
});
const tier=(id,label,spacingM,detail='')=>({id,label,spacingM,detail});
export function elevationTierAtGeo(g){if(!validGeo(g))return null;const high=activeMola16Coverage(g.latitudeDeg,g.longitudeDeg),[x,z]=galeLocalOffset(g.latitudeDeg,g.longitudeDeg),d=Math.max(Math.abs(x),Math.abs(z)),local=galeSourceAt(x,z),a=MARS_SOURCE_TIER;
 if(local&&d<=608){if(local.innerWeight>=.999)return tier('gale-local','USGS Gale local DEM',2,'2m game sample; original source posted 1m; horizontal registration not metre-accurate.');if(local.innerWeight>0)return tier('gale-inner-seam','USGS Gale local/context blend',12,'2m and 12m sampled DEM transition.');return tier('gale-context','USGS Gale context DEM',12,'12m game sample from source DEM.');}
 if(local&&d<744)return tier('gale-context-seam','USGS context / MOLA128 blend',a.regionalDEM.spacingM,'12m context transitions to 463m source.');
 if(d<=11400)return tier('mola128','NASA Gale regional MOLA128',a.regionalDEM.spacingM);
 if(d<15400)return tier('mola128-32-seam','NASA MOLA128/MOLA32 source blend',a.continentalDEM.spacingM,'463m to 1.85km source transition.');
 if(continentalElevationAt(g.latitudeDeg,g.longitudeDeg)!==null){const [w,s,e,n]=a.continentalDEM.bounds,edge=Math.min(g.longitudeDeg-w,e-g.longitudeDeg,g.latitudeDeg-s,n-g.latitudeDeg);if(d<=CONTINENTAL.extentM||edge>=.9)return tier('mola32','NASA continental Gale MOLA32',a.continentalDEM.spacingM);return high.weight>0?tier('mola32-16-seam','NASA MOLA32/MOLA16 source transition',high.weight>=.999?3705:a.globalDEM.spacingM,'1.85km to 3.705km source; global MOLA4 also blended at loaded-region boundary.'):tier('mola32-4-seam','NASA MOLA32/MOLA4 edge blend',a.globalDEM.spacingM,'1.85km to 14.8km source transition.');}
 const region=regional128Coverage(g.latitudeDeg,g.longitudeDeg);if(region.weight>=.999)return tier('mola128-regional','NASA MOLA128 · '+region.label,region.postingM,'Historical NASA MOLA gridded source, interpolated to game geometry; no metre-scale measured claim.');if(region.weight>0)return tier('mola128-regional-seam','NASA MOLA128 regional / coarse global blend',high.weight>=.999?3705:a.globalDEM.spacingM,'Source feather at regional window edge.');
 if(high.weight>=.999)return tier('mola16','NASA global MOLA16 · loaded region',3705,'Exact source bins, interpolated game relief; not new measured local detail.');if(high.weight>0)return tier('mola16-4-seam','NASA MOLA16/MOLA4 loaded-region blend',a.globalDEM.spacingM,'3.705km to 14.8km transition.');
 return tier('mola4','NASA global MOLA4',a.globalDEM.spacingM,'Coarse global gridded elevation, interpolated into game ground.');
}
export function globalMapPixelM(width=2048){return validWidth(width)?360*M_PER_DEG/width:null;}
function validWidth(v){return Number.isFinite(v)&&v>0;}
const mapWidth=t=>t?.image?.width??t?.source?.data?.width;
export function opticalAtCurrentTile(landscape,x,z,g){
 if(!landscape?.tiles||!validGeo(g)||!Number.isFinite(x+z))return null;
 let tile=null;for(const t of landscape.tiles.values()){if(t.size>0&&x>=t.ix*t.size&&x<(t.ix+1)*t.size&&z>=t.iz*t.size&&z<(t.iz+1)*t.size){tile=t;break;}}
 if(!tile)return tier('not-loaded','No current terrain tile',null,'Reference coverage only.');
 const tex=tile.root?.material?.terrainCliffMap??tile.root?.material?.userData?.secondaryTerrainMap,w=mapWidth(tex);
 if(!tile.mapped&&tile.root?.geometry?.attributes?.galeStoryXZ&&tile.root.material?.userData.galeStoryOptics){const opt=tile.root.material.userData.galeStoryOptics,edge=Math.max(Math.abs(x),Math.abs(z)),inLocal=edge<116,inside=x>-772&&x<764&&z>-768&&z<768;if(inside)return tier('gale-story-registered','USGS registered Gale optical modulation + source-photo detail',inLocal?256/mapWidth(opt.local):2,'Historical grayscale optical residual against older macro brightness; no change to elevation sample size or ground object location.');}
 if(!tile.mapped)return tier('local-art','USGS-derived local ground brightness + representative source-photo material',null,'Not an exact photograph of each ground object.');
 if(!validWidth(w)||!tex?.userData?.orbitalBilinear)return tier('pending','Mapped optical image not confirmed loaded',null,'Terrain elevation remains separately sourced.');
 if(tex.userData.remoteCtxSource&&tile.streamKey)return tier('ctx-bundled-remote','Bundled CTX historical optical · '+tex.userData.remoteCtxSource.id,tex.userData.remoteCtxSource.postingM,'Historic uncontrolled CTX luminance with registered Viking assigned color; optical only, not DEM or mapped ground objects.');
 if(tex.userData.ctxSource===CTX_STREAM.id&&tile.streamKey)return tier('ctx-stream','Streamed CTX Beta optical',MARS_SOURCE_TIER.ctx.spacingM,'Optical only; uncontrolled grayscale image/game tint, not DEM or centimetre positioning.');
 if(tile.mapped==='global')return tier('viking-global','Bundled Viking MDIM2.1 global optical',globalMapPixelM(w),'Processed color; actual game image output, not 232m native source posting.');
 if(tile.mapped==='ctx')return tier('ctx-gale','Bundled Gale CTX optical',M_PER_DEG*.439453125/w,'Processed grayscale/game tint. Independent of elevation sample.');
 if(tile.mapped==='atlas'){
  const b=GALE_ATLAS,axis=(v,L,I,J,R)=>v<I?(I-L)/(.125*w):v>J?(R-J)/(.125*w):(J-I)/(.75*w);
  const vx=axis(g.longitudeDeg,b.west,b.innerWest,b.innerEast,b.east),vy=axis(g.latitudeDeg,b.south,b.innerSouth,b.innerNorth,b.north);
  return tier('viking-atlas','Bundled Viking regional optical atlas',Math.max(vx,vy)*M_PER_DEG,'Coarsest equatorial game-output axis at this location; native level 5/7 images resampled to atlas.');
 }
 return tier('unknown','Optical source not classified',null,'No fine-resolution claim.');
}
export function ctxCoverageStatus(g,enabled){if(!enabled)return 'Optional online CTX imagery off (local settings).';if(!validGeo(g)||Math.abs(g.latitudeDeg)>88)return 'Outside current online CTX latitude range; no polar detail claim.';return 'Opt-in CTX imagery eligible here (source/network coverage may fail); not a terrain elevation upgrade.';}
// Read-only geometric planning for the existing equirectangular source matrices.
// This does not fetch tiles, change active LOD, or imply all planned tiles exist.
export function equiMatrix(level,tilePx){if(!Number.isInteger(level)||level<0||level>20||!validWidth(tilePx))return null;const rows=2**level,columns=rows*2,deg=180/rows;return{rows,columns,tilePx,deg,spacingM:deg*M_PER_DEG/tilePx};}
function countRange(w,e,s,n,mat){const x0=Math.floor((w+180)/mat.deg),x1=Math.max(x0,Math.ceil((e+180)/mat.deg)-1),y0=clamp(Math.floor((90-n)/mat.deg),0,mat.rows-1),y1=clamp(Math.max(y0,Math.ceil((90-s)/mat.deg)-1),0,mat.rows-1);return{x0,x1,y0,y1,count:Math.min(mat.columns,x1-x0+1)*(y1-y0+1)};}
export function planReferenceTiles(bounds,{targetM=1000,tilePx=256,maxLevel=7,maxTiles=9,latitudeLimit=90}={}){
 if(!Array.isArray(bounds)||bounds.length!==4||!bounds.every(Number.isFinite)||!Number.isFinite(targetM)||targetM<=0||!Number.isInteger(maxLevel)||maxLevel<0||maxLevel>20||!Number.isInteger(maxTiles)||maxTiles<2||maxTiles>64||!validWidth(tilePx)||!(latitudeLimit>0&&latitudeLimit<=90))return null;
 let [w,s,e,n]=bounds;if(n<s)return null;s=clamp(s,-latitudeLimit,latitudeLimit);n=clamp(n,-latitudeLimit,latitudeLimit);if(n===s)return null;let span=e-w;if(span<0)span=wrap(span,360);if(span<=0||span>360)return null;w=wrap(w+180,360)-180;e=w+span;
 let level=0;while(level<maxLevel&&equiMatrix(level,tilePx).spacingM>targetM)level++;
 const requested=level;let mat=equiMatrix(level,tilePx),range=countRange(w,e,s,n,mat);while(range.count>maxTiles&&level>0){mat=equiMatrix(--level,tilePx);range=countRange(w,e,s,n,mat);}
 const tiles=[];for(let row=range.y0;row<=range.y1;row++){for(let col=range.x0;col<=Math.min(range.x1,range.x0+mat.columns-1);col++)tiles.push({row,column:wrap(col,mat.columns),level});}
 return {level,requestedLevel:requested,spacingM:mat.spacingM,tiles,budgetLimited:level<requested};
}
