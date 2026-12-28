import * as T from '../vendor/three/three.module.min.js';
import {verifiedBowCameraSignature} from './station-bow-finish-v204.mjs';
// Original fictional visual artwork. Existing source hull/dock/crew geometry and simulation are untouched.
export const WING_ART='Astra decorative matched wing shells',WING_LIGHT='Astra outboard decorative light';
const supported=new Set(['14a2b603/3adfe6bb','5a7df09d/4967a0b7']);
function skin(rings,facesPerRing,materialCount=2,choose=()=>0){
 const pos=rings.flat(2),g=new T.BufferGeometry(),ix=[];
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<facesPerRing;j++){
  const k=(j+1)%facesPerRing,a=i*facesPerRing+j,b=i*facesPerRing+k,c=(i+1)*facesPerRing+k,d=(i+1)*facesPerRing+j;
  const start=ix.length;ix.push(a,b,c,a,c,d);g.addGroup(start,6,choose(i,j)%materialCount);
 }
 for(let e of [0,rings.length-1])for(let j=1;j<facesPerRing-1;j++){const a=e*facesPerRing;g.addGroup(ix.length,3,0);if(e===0)ix.push(a,a+j+1,a+j);else ix.push(a,a+j,a+j+1);}
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
}
function mesh(g,m,name){const o=new T.Mesh(g,m);o.name=name;o.castShadow=o.receiveShadow=true;return o;}
function mergedByMaterial(g,materials,name,parent){
 // CPU raster currently reads the first mesh material only. Split each
 // material into its own mesh, keeping exact authored positions/normals.
 for(let k=0;k<materials.length;k++){const indices=[];for(const q of g.groups)if(q.materialIndex===k)indices.push(...g.index.array.subarray(q.start,q.start+q.count));if(!indices.length)continue;
  const out=new T.BufferGeometry();out.setAttribute('position',g.attributes.position.clone());out.setAttribute('normal',g.attributes.normal.clone());out.setIndex(indices);out.computeBoundingBox();out.computeBoundingSphere();parent.add(mesh(out,materials[k],name+' / '+materials[k].name));
 }
 g.dispose();
}
function addWing(root,sign,materials){
 const g=new T.Group();g.name='Matched decorative wing '+(sign<0?'port':'starboard');root.add(g);
 // Sections are stylized artwork positions in existing scene coordinates, not
 // pressure/flight/propulsion specifications. Inner edge intersects only the
 // established native outer rim. No procedural substitute hull.
 const sections=[[14.5,-17.5,-6.5,6.6,1.1],[18.5,-17.8,-2.8,6.6,1.7],[21.8,-17.5,4.9,6.6,2.0],[25.5,-17.8,5.5,6.66,2.35],[30.6,-20.1,4.1,6.72,2.6],[34.3,-24.1,.7,7.05,2.35],[39.4,-27.2,-5.6,7.5,1.6],[44.8,-29.0,-14.2,7.8,.9],[46.2,-28.3,-23.1,7.85,.28]];
 const ring=([z,a,b,y,h])=>{const x=b-a;return [[b,y,z*sign],[b-.09*x,y+h*.42,z*sign],[b-.32*x,y+h*.78,z*sign],[a+.17*x,y+h*.65,z*sign],[a,y+.10*h,z*sign],[a+.11*x,y-h*.40,z*sign],[a+.55*x,y-h*.47,z*sign],[b-.08*x,y-h*.27,z*sign]];};
 let rings=sections.map(ring);if(sign<0)rings=rings.map(r=>r.reverse());
 mergedByMaterial(skin(rings,8,4,(i,j)=>j===1||j===5?1:j===2||j===6?3:i===5?1:0),materials,'Swept metallic panel shell',g);
 // Decorative raised ribbon follows the top of each loft; contours and silver
 // accents share the original game source palette rather than fabricated maps.
 const ribbon=sections.slice(3,-1).map(([z,a,b,y,h])=>{const c=a+(b-a)*.58,w=.28;return [[c-w,y+h*.81,z*sign],[c+w,y+h*.81,z*sign],[c+w,y+h*.74,z*sign],[c-w,y+h*.74,z*sign]];});
 if(sign<0)ribbon.forEach(r=>r.reverse());mergedByMaterial(skin(ribbon,4,3),[materials[1]],'Raised silver panel strip',g);
 // A broad fictional dark cuff and layered silver/white decorative light
 // enclosure (not a functional engine or real hardware model).
 const centerZ=41.8*sign,centerY=7.42,sides=20,profile=[[-5.7,.9,.7],[-7.0,2.1,1.62],[-10.2,3.14,2.4],[-20.8,3.2,2.47],[-24.3,3.1,2.3],[-26.8,2.84,2.1],[-29.1,2.63,1.93],[-30.05,2.39,1.73]];
 const podRings=profile.map(([x,w,h])=>Array.from({length:sides},(_,j)=>{const a=2*Math.PI*j/sides;return [x,centerY+Math.sin(a)*h,centerZ+Math.cos(a)*w]}));
 mergedByMaterial(skin(podRings,sides,4,(i,j)=>i===0||i===4||i===6?1:i===5||j>=6&&j<=10||j>=15&&j<=17?3:0),materials,'Layered outer visual housing',g);
 const disc=new T.CircleGeometry(1.57,32);disc.rotateY(-Math.PI/2);disc.scale(1,1,1.37);const lamp=mesh(disc,materials[2],WING_LIGHT+' '+(sign<0?'port':'starboard'));lamp.position.set(-30.09,centerY,centerZ);g.add(lamp);
 // Paired sculpted narrow marker rings on the visible surface.
 for(const x of [-11.0,-24.3,-29.8]){const ring=new T.TorusGeometry(x<-28?2.05:2.43,.17,6,32);ring.rotateY(Math.PI/2);ring.scale(1,.93,1.31);const rim=mesh(ring,materials[1],'Silver scalloped visual cuff');rim.position.set(x,centerY,centerZ);g.add(rim);}
}
export function installStationWingArt(hull){
 if(!hull||hull.getObjectByName(WING_ART))return null;
 const src=hull.getObjectByName('XH_Supplied_Hull_White_Metal');if(!src||!supported.has(verifiedBowCameraSignature(src)))return null;
 const white=src.getObjectByName('Mesh')?.material,silver=src.getObjectByName('Mesh_1')?.material;let dark=null;hull.traverse(o=>{if(o.isMesh&&o.material?.name==='XH_Charcoal_Deck')dark=o.material;});
 if(!white?.isMeshStandardMaterial||!silver?.isMeshStandardMaterial||!dark?.isMeshStandardMaterial)return null;
 const graphite=silver.clone();graphite.name='XH original decorative graphite satin';graphite.color.copy(dark.color).lerp(silver.color,.28);graphite.roughness=.36;graphite.metalness=.76;graphite.userData={...silver.userData,stationExteriorMetal:true};const root=new T.Group();root.name=WING_ART;addWing(root,-1,[white,silver,dark,graphite]);addWing(root,1,[white,silver,dark,graphite]);hull.add(root);return root;
}
