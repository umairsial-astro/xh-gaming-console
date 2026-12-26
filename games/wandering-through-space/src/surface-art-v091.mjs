import * as T from '../vendor/three/three.module.min.js';
import {REGION,terrainTone} from './regional-geology-v091.mjs';
import {ENV,terrainHeight,SITES} from './surface-physics-v091-core.mjs';
import {texturedMaterial,hash,noise} from './surface-art-v07.mjs';
export {fitHand,configureSurfaceLighting} from './surface-art-v07.mjs';
const C=REGION.tileM,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const low=new T.Color(0x998d78),high=new T.Color(0xdad0bd),cliff=new T.Color(0xbb9b79);
export function regionTile(ix,iz,segments=16){
 // Every full-resolution 38 m tile has sixteen 2.375 m cells, identical to
 // collision triangles everywhere in the region. Coarser LODs are visual only.
 const base=new T.PlaneGeometry(C,C,segments,segments);base.rotateX(-Math.PI/2);
 const p=base.attributes.position,uv=base.attributes.uv,index=base.index.array,colors=[],normals=[],n=new T.Vector3(),c=new T.Color();
 const steep=[],gentle=[];
 for(let i=0;i<p.count;i++){const x=p.getX(i)+(ix+.5)*C,z=p.getZ(i)+(iz+.5)*C,y=terrainHeight(x,z),dx=(terrainHeight(x-.3,z)-terrainHeight(x+.3,z))/.6,dz=(terrainHeight(x,z-.3)-terrainHeight(x,z+.3))/.6;
  p.setXYZ(i,x,y,z);uv.setXY(i,x/1.7,z/1.7);n.set(dx,1,dz).normalize();normals.push(n.x,n.y,n.z);c.copy(low).lerp(high,terrainTone(x,z));if(n.y<.8)c.lerp(cliff,.35);colors.push(c.r,c.g,c.b);}
 base.setAttribute('normal',new T.Float32BufferAttribute(normals,3));base.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 for(let i=0;i<index.length;i+=3){const a=index[i],b=index[i+1],c=index[i+2];((normals[a*3+1]+normals[b*3+1]+normals[c*3+1])/3<.79?steep:gentle).push(a,b,c);}
 const gravel=base.clone();gravel.setIndex(gentle);gravel.computeBoundingSphere();const rock=base.clone();rock.setIndex(steep);const ru=rock.attributes.uv;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=p.getY(i);ru.setXY(i,(x*.72+z*.45)/8,y/3.4+.014*(x-z));}rock.computeBoundingSphere();
 // Downward visual skirts cover distant coarse LOD seams; they are never
 // collision geometry. Full-res neighbours share exact edge vertices.
 const edges=[];for(let i=0;i<=segments;i++)edges.push(i);for(let i=1;i<=segments;i++)edges.push(i*(segments+1)+segments);for(let i=segments-1;i>=0;i--)edges.push(segments*(segments+1)+i);for(let i=segments-1;i>0;i--)edges.push(i*(segments+1));edges.push(0);
 const sk=[],su=[],sc=[],si=[];for(let j=0;j<edges.length;j++){let i=edges[j],x=p.getX(i),y=p.getY(i),z=p.getZ(i);sk.push(x,y,z,x,y-5,z);su.push(x/1.7,z/1.7,x/1.7,z/1.7);sc.push(colors[i*3],colors[i*3+1],colors[i*3+2],.31,.28,.24);if(j<edges.length-1){let a=j*2;si.push(a,a+1,a+2,a+1,a+3,a+2);}}
 const skirt=new T.BufferGeometry();skirt.setAttribute('position',new T.Float32BufferAttribute(sk,3));skirt.setAttribute('uv',new T.Float32BufferAttribute(su,2));skirt.setAttribute('color',new T.Float32BufferAttribute(sc,3));skirt.setIndex(si);skirt.computeVertexNormals();skirt.computeBoundingSphere();base.dispose();return {gravel,rock,skirt};
}
function photo(url,color){return new Promise((resolve,reject)=>new T.TextureLoader().load(url,t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;resolve(t);},undefined,reject));}
export function buildLandscape(scene,quality,software){
 const ground=new T.Group();ground.name='Explorable streamed regional heightfield';scene.add(ground);
 const gravel=texturedMaterial('regolith',0xece6dc),rock=texturedMaterial('regolith',0xbfa88f);gravel.vertexColors=true;rock.vertexColors=true;gravel.userData.receiverTerrain=true;rock.userData.receiverTerrain=true;const skirt=gravel.clone();skirt.side=T.DoubleSide;skirt.userData.receiverTerrain=true;
 const tiles=new Map();let key='';
 function dispose(t){ground.remove(t.root);for(const o of t.root.children)o.geometry?.dispose();}
 function make(ix,iz,res){const geo=regionTile(ix,iz,res),root=new T.Group();for(const [g,m] of [[geo.gravel,gravel],[geo.rock,rock],[geo.skirt,skirt]]){if(!g.index.count||(m===skirt&&res===16)){g.dispose();continue;}const o=new T.Mesh(g,m);o.receiveShadow=true;root.add(o);}ground.add(root);return {root,res};}
 function updateLOD(x,z){
  const tx=Math.floor(x/C),tz=Math.floor(z/C),k=tx+':'+tz;if(k===key)return;key=k;const radius=software?5:7,want=new Map(),lim=ENV.extentM/C;
  for(let iz=tz-radius;iz<=tz+radius;iz++)for(let ix=tx-radius;ix<=tx+radius;ix++){if(ix< -lim||ix>=lim||iz< -lim||iz>=lim)continue;const d=Math.max(Math.abs(ix-tx),Math.abs(iz-tz));want.set(ix+':'+iz,{ix,iz,res:d<=1?16:d<=2?8:4});}
  for(const [id,t] of tiles)if(!want.has(id)||want.get(id).res!==t.res){dispose(t);tiles.delete(id);}
  for(const [id,v] of want)if(!tiles.has(id))tiles.set(id,make(v.ix,v.iz,v.res));
  scene.userData.refinedTiles=[...tiles.values()].filter(t=>t.res===16).length;scene.userData.regionTiles=tiles.size;scene.userData.regionExtent=ENV.extentM*2;
 }
 updateLOD(0,0);
 if(typeof Image!=='undefined'){(async()=>{try{const g=await photo((await import('../assets/terrain/ground014-color-v061.mjs')).default,true),r=await photo((await import('../assets/terrain/cliff-albedo-v063.mjs')).default,true);if(!ground.parent){g.dispose();r.dispose();return;}for(const t of [gravel.map,rock.map])t?.dispose();gravel.map=g;skirt.map=g;rock.map=r;gravel.color.set(0xf2e2ce);rock.color.set(0xe0cdb8);gravel.needsUpdate=rock.needsUpdate=skirt.needsUpdate=true;scene.userData.surfaceTexture='ambientCG Ground014 photogrammetry';scene.userData.cliffTexture='NASA PIA21044 photograph-derived analog / steep geometry';}catch{scene.userData.surfaceTexture='procedural fallback';}})();}
 // Small pebbles near the landing basin stay aligned with the same heightfield.
 const stoneMat=new T.MeshStandardMaterial({color:0x978875,roughness:1});for(let i=0;i<(software?70:180);i++){const x=(hash(i,175)-.5)*100,z=(hash(i,183)-.5)*100;if(Math.hypot(x,z)<1.5||Object.values(SITES).some(o=>Math.hypot(x-o.x,z-o.z)<o.r+1.7))continue;const a=.055+hash(i,9)**3*.37,o=new T.Mesh(new T.IcosahedronGeometry(1,0),stoneMat);o.scale.set(a*1.2,a*.45,a);o.position.set(x,terrainHeight(x,z)+a*.19,z);o.rotation.y=hash(i,12)*Math.PI*2;scene.add(o);}
 return {ground,tiles,updateLOD};
}
