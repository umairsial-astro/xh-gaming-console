import * as T from '../vendor/three/three.module.min.js';
import {RUBY,loadRubyGrid,rubyHeightAt,rubyCanWalk,rubyGeoAt} from '../assets/planetary/earth/ruby-beach/earth-ruby-height.mjs';
const label='Ruby Beach, Washington · USGS 3DEP / USDA NAIP 2017-08-26',EPS=.00018;
const near=(a,b)=>Math.abs(a-b)<=EPS;
/** Strictly verify the exact authored 4m lattice and triangle diagonal before supplying measured UI or physical ground. */
export function createRubySurveyField(root,grid){
 root.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(root),size=bounds.getSize(new T.Vector3());if(![bounds.min.x,bounds.max.x,bounds.min.z,bounds.max.z].every(Number.isFinite)||!near(bounds.min.x,-160)||!near(bounds.max.x,160)||!near(bounds.min.z,-160)||!near(bounds.max.z,160))throw Error('Ruby Beach source footprint mismatch');
 const meshes=[];root.traverse(o=>{if(o.isMesh&&o.geometry?.attributes.position)meshes.push(o);});if(meshes.length!==1)throw Error('Ruby Beach source mesh count mismatch');const mesh=meshes[0],geo=mesh.geometry,pos=geo.attributes.position,index=geo.index,num=index?.count??pos.count;if(num!==12800*3||!mesh.material?.map||!geo.attributes.uv)throw Error('Ruby Beach source geometry or orthophoto missing');
 const expected=new Set();for(let z=0;z<80;z++)for(let x=0;x<80;x++){const a=z*81+x,b=a+1,c=a+81,d=c+1;expected.add([a,c,b].sort((a,b)=>a-b).join(','));expected.add([b,c,d].sort((a,b)=>a-b).join(','));}const key=new Int32Array(pos.count),vec=new T.Vector3();for(let k=0;k<pos.count;k++){vec.fromBufferAttribute(pos,k).applyMatrix4(mesh.matrixWorld);const i=Math.round((vec.x+160)/4),j=Math.round((vec.z+160)/4);if(i<0||j<0||i>80||j>80||!near(vec.x,i*4-160)||!near(vec.z,j*4-160)||!near(vec.y,grid[j*81+i]))throw Error('Ruby Beach source geometry/height-grid mismatch');key[k]=j*81+i;}
 for(let k=0;k<num;k+=3){const ids=[0,1,2].map(t=>key[index?index.getX(k+t):k+t]).sort((a,b)=>a-b).join(',');if(!expected.delete(ids))throw Error('Ruby Beach source triangle topology mismatch');}if(expected.size)throw Error('Ruby Beach source triangle coverage incomplete');
 const sourceAt=(x,z)=>rubyHeightAt(grid,x,z),allowed=(x,z)=>rubyCanWalk(grid,x,z),heightAt=(x,z)=>allowed(x,z)?sourceAt(x,z):NaN,mapGrid=new Float32Array(grid.length);for(let j=0;j<81;j++)for(let i=0;i<81;i++)mapGrid[j*81+i]=heightAt(i*4-160,j*4-160);
 const start={x:RUBY.spawnX,z:RUBY.spawnZ,y:heightAt(RUBY.spawnX,RUBY.spawnZ)};if(!Number.isFinite(start.y)||!Number.isFinite(heightAt(start.x,start.z+2.3)))throw Error('Ruby Beach dry survey start unavailable');
 return{bounds,size,resolution:81,grid:mapGrid,heightAt,sourceHeightAt:sourceAt,geoAt:rubyGeoAt,start,measuredSourceValidated:true,sourceLabel:label,sourceSpacingM:1,displaySpacingM:4,opticalPostingM:1,siteName:'Ruby Beach, Washington',coordinatePrecision:5,environmentLabel:'Representative coastal weather · not live',sourceEpoch:'NAIP 2017-08-26; USGS LiDAR 2017–2019 archive',sourceNote:'Measured bare-earth topography; historic aerial colour only, no surveyed forest objects, current tide or weather.'};
}
export async function loadRubySurveyTerrain({loadModel,releaseModel,software=false,quality='balanced',fetchImpl=globalThis.fetch}={}){
 if(typeof loadModel!=='function'||typeof releaseModel!=='function')throw Error('Ruby Beach native model loader unavailable');
 const url=new URL('../assets/planetary/earth/ruby-beach/earth-ruby-beach.glb',import.meta.url).href;let root;
 try{
  const grid=await loadRubyGrid(fetchImpl);root=await loadModel(url);let field=createRubySurveyField(root,grid);
  root.traverse(o=>{if(o.isMesh&&o.material?.map&&o.material.map.flipY===false)o.material.map.userData.sourceTopUV=true;});
  if(!software&&quality==='high'){
   try{const {prepareRubyHighTerrain}=await import('./earth-ruby-high-terrain-v205.mjs');field=await prepareRubyHighTerrain({root,field,legacyGrid:grid,fetchImpl});}
   catch(e){field.highSourceFallback='Optional 2 m mesh unavailable; retaining verified 4 m source mesh.';}
  }
  field.sourceLabel+=' · 1 m measured elevation source / '+field.displaySpacingM+' m visible mesh · 1 m historical aerial colour'+(field.highSourceFallback?' · 2 m optional source unavailable':'');
  return {root,field,measured:true,sourceLabel:field.sourceLabel};
 }catch(e){if(root)releaseModel(root);throw e;}
}
