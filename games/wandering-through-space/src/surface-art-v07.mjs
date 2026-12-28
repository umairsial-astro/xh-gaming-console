import * as T from '../vendor/three/three.module.min.js';
import {ENV,rawTerrain,terrainHeight,SITES} from './surface-physics-v07.mjs';
import {initializeEnvironment} from './environment-v05.mjs';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export function hash(x,y){let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
const smooth=t=>t*t*(3-2*t);
export function noise(x,y,period=4096){const ix=Math.floor(x),iy=Math.floor(y),u=smooth(x-ix),v=smooth(y-iy),wrap=n=>((n%period)+period)%period;const a=hash(wrap(ix),wrap(iy)),b=hash(wrap(ix+1),wrap(iy)),c=hash(wrap(ix),wrap(iy+1)),d=hash(wrap(ix+1),wrap(iy+1));return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;}
export function mineral(x,z){return .47*noise(x*.08,z*.08)+.28*noise(x*.32+21,z*.32-21)+.16*noise(x*1.1+57,z*1.1-3)+.09*noise(x*3.5,z*3.5);}
export function ridgeHeight(angle,radial){
 // Fictional eroded sedimentary landform inspired by the photographed Martian
 // buttes, not the measured geometry of an actual planet.
 const s=Math.sin(angle),c=Math.cos(angle),t=clamp((radial-76)/17),outer=smooth(clamp((153-radial)/16));
 const mass=5+16*noise(s*2.4+24,c*2.4+24)+11*noise(s*5.7+31,c*5.7+31);
 const spire=6.5*Math.pow(noise(c*12+8,s*12+8),1.65)+4.0*noise(c*23+4,s*23+4);
 const center=104+9*noise(s*3+35,c*3+4),plateau=smooth(clamp((radial-80)/(center-80)))*smooth(clamp((151-radial)/(151-center)));
 const erosion=3.8*noise(radial*.18+c*19,radial*.18+s*19)+2.0*noise(radial*.47+c*27,radial*.47+s*27);
 const broad=(mass+spire)*plateau+erosion;
 const terrace=Math.floor(broad/2.1)*2.1+smooth((broad/2.1)%1)*2.1;
 return smooth(t)*outer*(.69*broad+.31*terrace);
}
export function materialPixels(size=256,kind='regolith'){
 const color=new Uint8Array(size*size*4),height=new Uint8Array(size*size*4);
 let val=new Float32Array(size*size),wrap=(n)=>((n%size)+size)%size;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size;
  let broad=.45*noise(u*4,v*4,4)+.27*noise(u*12+17,v*12+19,12)+.17*noise(u*32+5,v*32+2,32)+.11*noise(u*96,v*96,96);
  let fine=hash(x,y),ripple=noise(u*24+31,v*24-17,24);
  let h=kind==='fabric'?.44+.12*Math.sin(x*2.2)*Math.sin(y*2.2)+.08*broad:kind==='metal'?.52+.12*broad+.035*Math.sin(y*2.9):.30+.43*broad+.12*ripple+.15*fine;
  val[y*size+x]=h;
  let grain=kind==='regolith'?Math.pow(fine,18)*14:0,level=kind==='metal'?165+25*broad+12*fine:kind==='fabric'?176+35*broad+8*fine:82+85*broad+17*ripple+28*fine+grain;
  let base=kind==='regolith'?[1.12,.97,.83]:kind==='metal'?[.97,1.0,1.02]:[1.03,1.02,.98];const i=(y*size+x)*4;
  for(let j=0;j<3;j++)color[i+j]=clamp(Math.round(level*base[j]),0,255);color[i+3]=255;
 }
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=(y*size+x)*4,h=val[y*size+x];const dx=val[y*size+wrap(x+1)]-val[y*size+wrap(x-1)],dy=val[wrap(y+1)*size+x]-val[wrap(y-1)*size+x]; const n=new T.Vector3(-dx*2.1,-dy*2.1,1).normalize();height[i]=Math.round((n.x*.5+.5)*255);height[i+1]=Math.round((n.y*.5+.5)*255);height[i+2]=Math.round((n.z*.5+.5)*255);height[i+3]=255;}
 return {color,normal:height};
}
function dataTexture(bytes,size,colour){let tex=new T.DataTexture(bytes,size,size,T.RGBAFormat);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipMapLinearFilter;tex.generateMipmaps=true;tex.colorSpace=colour?T.SRGBColorSpace:T.NoColorSpace;tex.needsUpdate=true;tex.anisotropy=4;return tex;}
export function texturedMaterial(kind,base=0xffffff,sourcePixels=null){const size=256,p=sourcePixels?{color:sourcePixels.color.slice(),normal:sourcePixels.normal.slice()}:materialPixels(size,kind),m=new T.MeshStandardMaterial({color:base,map:dataTexture(p.color,size,true),normalMap:dataTexture(p.normal,size,false),normalScale:new T.Vector2(.64,.64),roughness:kind==='metal'?.45:.88,metalness:kind==='metal'?.55:0});m.userData.cpuPattern=kind==='regolith';return m;}

const TILE_COUNT=8,TILE_SIZE=ENV.extentM*2/TILE_COUNT;
export function createTerrainTile(ix,iz,segments=8){
 const left=-ENV.extentM+ix*TILE_SIZE,front=-ENV.extentM+iz*TILE_SIZE;
 const g=new T.PlaneGeometry(TILE_SIZE,TILE_SIZE,segments,segments);g.rotateX(-Math.PI/2);const pos=g.attributes.position,uv=g.attributes.uv,colors=[],color=new T.Color();
 for(let i=0;i<pos.count;i++){const x=pos.getX(i)+left+TILE_SIZE/2,z=pos.getZ(i)+front+TILE_SIZE/2;pos.setXYZ(i,x,terrainHeight(x,z),z);color.set(0xa49c93).lerp(new T.Color(0xe2d6c1),clamp(mineral(x,z)*1.3));colors.push(color.r,color.g,color.b);uv.setXY(i,x/1.7,z/1.7);}
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));const ns=[],nn=new T.Vector3();for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);nn.set((terrainHeight(x-.1,z)-terrainHeight(x+.1,z))/.2,1,(terrainHeight(x,z-.1)-terrainHeight(x,z+.1))/.2).normalize();ns.push(nn.x,nn.y,nn.z);}g.setAttribute('normal',new T.Float32BufferAttribute(ns,3));return g;
}
function photoMap(url,color){return new Promise((resolve,reject)=>{new T.TextureLoader().load(url,t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;resolve(t);},undefined,reject);});}
async function installGravelPhoto(scene,ground,mat,ridge,software){
 if(typeof Image==='undefined')return;scene.userData.surfaceTexture='loading';
 let a=null,n=null,rough=null,ridgePhoto=null,cliffNormal=null;
 try{
  a=await photoMap((await import('../assets/terrain/ground014-color-v061.mjs')).default,true);
  if(!software){[n,rough]=await Promise.all([photoMap((await import('../assets/terrain/ground014-normal-v061.mjs')).default,false),photoMap((await import('../assets/terrain/ground014-rough-v061.mjs')).default,false)]);}
  if(!ground.parent){a.dispose();n?.dispose();rough?.dispose();return;}
  // Ground 014 is a measured 1.7 m square photogrammetry sample, not unknown-planet imagery.
  const oldMaps=[mat.map,mat.normalMap];mat.map=a;mat.normalMap=n;mat.roughnessMap=rough;mat.roughness=.92;
  if(n)mat.normalScale.set(.83,.83);
  mat.color.set(0xf2e2ce);mat.needsUpdate=true;scene.userData.surfaceTexture='ambientCG Ground014 photogrammetry';
  ridgePhoto=await photoMap((await import('../assets/terrain/cliff-albedo-v063.mjs')).default,true);if(!software)cliffNormal=await photoMap((await import('../assets/terrain/cliff-normal-v063.mjs')).default,false);
  if(!ground.parent){ridgePhoto.dispose();cliffNormal?.dispose();return;}ridge.material.map=ridgePhoto;ridge.material.normalMap=cliffNormal;ridge.material.normalScale.set(.60,.60);ridge.material.color.set(0xe0cdb8);ridge.material.needsUpdate=true;scene.userData.cliffTexture='NASA PIA21044 photograph-derived analog';
  oldMaps.filter(Boolean).forEach(t=>t.dispose());
 }catch(e){if(!ground.parent){a?.dispose();n?.dispose();rough?.dispose();ridgePhoto?.dispose();cliffNormal?.dispose();}if(ground.parent&&mat.map!==a)scene.userData.surfaceTexture='procedural fallback';}
}
export function buildLandscape(scene,quality,software){
 const mat=texturedMaterial('regolith',0xece6dc);mat.vertexColors=true;mat.userData.receiverTerrain=true;
 // 19 metre tiles. Collision remains exactly on the original 64×64 triangular grid:
 // refinements are integer subdivisions whose vertices sample that same mesh.
 const ground=new T.Group();ground.name='Streaming metre-scale terrain tiles';const tiles=[];
 for(let iz=0;iz<TILE_COUNT;iz++)for(let ix=0;ix<TILE_COUNT;ix++){const mesh=new T.Mesh(createTerrainTile(ix,iz,8),mat);mesh.receiveShadow=true;ground.add(mesh);tiles.push({ix,iz,mesh,res:8});}
 scene.add(ground);let oldKey='';
 function updateLOD(x,z){
  const key=Math.floor(x/3)+':'+Math.floor(z/3);if(key===oldKey)return;oldKey=key;
  const nearRes=software?(quality==='high'?16:8):(quality==='high'?32:quality==='balanced'?24:16);
  for(const t of tiles){const cx=-ENV.extentM+(t.ix+.5)*TILE_SIZE,cz=-ENV.extentM+(t.iz+.5)*TILE_SIZE;
   const distance=Math.hypot(Math.max(0,Math.abs(x-cx)-TILE_SIZE/2),Math.max(0,Math.abs(z-cz)-TILE_SIZE/2));
   const desired=distance<11?nearRes:8;if(desired===t.res)continue;const old=t.mesh.geometry;t.mesh.geometry=createTerrainTile(t.ix,t.iz,desired);t.res=desired;old.dispose();
  }scene.userData.refinedTiles=tiles.filter(t=>t.res>8).length;
 }
 updateLOD(0,0);
 const color=new T.Color();
  // Continuous eroded radial terrain ring with an outer atmospheric silhouette.
 const steps=software?144:256,rings=software?12:24,positions=[],indices=[],col=[],uvs=[];
 for(let j=0;j<=rings;j++){let r=76+j/rings*77;for(let i=0;i<=steps;i++){let a=i/steps*Math.PI*2,x=Math.cos(a)*r,z=Math.sin(a)*r,h=ridgeHeight(a,r),strata=.43+.17*Math.sin(h*1.7+noise(x*.06,z*.06)*3)+.23*mineral(x,z);positions.push(x,h,z);color.set(0xa89889).lerp(new T.Color(0xe2d0bc),clamp(strata));col.push(color.r,color.g,color.b);uvs.push(i/steps*38,h/5.6+r*.012);}}
 for(let j=0;j<rings;j++)for(let i=0;i<steps;i++){let a=j*(steps+1)+i,b=a+steps+1;indices.push(a,a+1,b,a+1,b+1,b);}
 let rg=new T.BufferGeometry();rg.setAttribute('position',new T.Float32BufferAttribute(positions,3));rg.setAttribute('color',new T.Float32BufferAttribute(col,3));rg.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));rg.setIndex(indices);rg.computeVertexNormals();let rm=new T.MeshStandardMaterial({color:0xb4a293,vertexColors:true,roughness:.98,side:T.DoubleSide,map:mat.map,normalMap:mat.normalMap,normalScale:new T.Vector2(.35,.35)});rm.userData.cpuPattern=true;rm.userData.terrainBackground=true;let ridge=new T.Mesh(rg,rm);ridge.name='Procedural layered escarpment';scene.add(ridge);
 // Weathered stones are small, irregular, not identical boulders. All are cosmetic.
 const rockmat=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:1});
 const count=software?108:quality==='low'?210:quality==='high'?680:410;
 for(let i=0;i<count;i++){const near=i<Math.floor(count*.33),span=near?27:141,x=(hash(i,175)-.5)*span,z=(hash(i,183)-.5)*span;
  if(Math.hypot(x,z)<1.4||Object.values(SITES).some(o=>Math.hypot(x-o.x,z-o.z)<o.r+1.6))continue;
  const radius=.045+Math.pow(hash(i,191),2.6)*(near?.72:.98),geo=new T.IcosahedronGeometry(1,software?(near&&radius>.20?1:0):1),p=geo.attributes.position,cc=[];
  for(let v=0;v<p.count;v++){const xx=p.getX(v),yy=p.getY(v),zz=p.getZ(v),k=.73+.50*noise(xx*2+i*3.4,zz*2+yy*3);p.setXYZ(v,xx*k,yy*k,zz*k);color.set(0x55483f).lerp(new T.Color(0xb7a38d),clamp(.22+mineral(x+xx,z+zz)*1.1+.10*Math.sin(yy*24)));cc.push(color.r,color.g,color.b);}
  geo.setAttribute('color',new T.Float32BufferAttribute(cc,3));geo.computeVertexNormals();
  const stone=new T.Mesh(geo,rockmat);stone.scale.set(radius*(1+hash(i,4)*.6),radius*(.48+hash(i,5)*.32),radius);stone.rotation.set((hash(i,18)-.5)*.32,hash(i,15)*Math.PI*2,(hash(i,19)-.5)*.44);stone.position.set(x,terrainHeight(x,z)+radius*.20,z);stone.castShadow=stone.receiveShadow=true;scene.add(stone);
 }
 installGravelPhoto(scene,ground,mat,ridge,software);return {ground,ridge,updateLOD};
}
export function configureSurfaceLighting(scene,stage){initializeEnvironment(scene,stage);}
export function applyWeathering(root){
 // Original procedural detail only: no aerospace agency insignia or real vehicle claim.
 let shared=null;root.traverse(o=>{if(!o.isMesh||!o.material?.isMeshStandardMaterial)return;let m=o.material;if(m.metalness>=.42&&m.color.getHex()!==0x29251e){shared??=texturedMaterial('metal');m.map=shared.map;m.normalMap=shared.normalMap;m.normalScale=new T.Vector2(.24,.24);m.userData.cpuPattern=false;m.roughness=Math.max(m.roughness,.42);}});return root;
}
export function fitHand(aspect){const a=clamp(aspect,.40,2.6);return {x:Math.min(.42,.33*a),y:a<.85?-.25:a>1.9?-.28:-.43,z:-.78,scale:a<.85?.43:clamp(.43+a*.060,.45,.54)};}
