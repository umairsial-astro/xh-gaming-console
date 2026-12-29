import {prepareWingCladding} from './station-wing-cladding-v259.mjs';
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
 // Owner-requested slight horizontal sweep only. Section Y and
 // thickness retain the previous visually level wing datum; the planform
 // bends smoothly aft, with large outer decorative housings unchanged.
 const sections=[[9.4,-17.5,-6.5,6.6,1.1],[14.5,-18.0,-2.7,6.9,1.85],[18.5,-18.3,-2.1,7.15,2.0],[25.5,-19.0,-2.8,7.2,1.85],[32.5,-20.5,-4.3,7.25,1.7],[39.4,-22.3,-6.4,7.3,1.5],[44.8,-23.8,-8.5,7.35,1.0],[46.2,-23.4,-9.6,7.35,.42]];
 const ring=([z,a,b,y,h])=>{const x=b-a;return [[b,y,z*sign],[b-.09*x,y+h*.42,z*sign],[b-.32*x,y+h*.78,z*sign],[a+.17*x,y+h*.65,z*sign],[a,y+.10*h,z*sign],[a+.11*x,y-h*.40,z*sign],[a+.55*x,y-h*.47,z*sign],[b-.08*x,y-h*.27,z*sign]];};
 let rings=sections.map(ring);if(sign<0)rings=rings.map(r=>r.reverse());
 mergedByMaterial(skin(rings,8,4,(i,j)=>j===1||j===5?1:j===2||j===6?3:i===5?1:0),materials,'Swept metallic panel shell',g);
 // Decorative raised ribbon follows the top of each loft; contours and silver
 // accents share the original game source palette rather than fabricated maps.
 const ribbon=sections.slice(4,-1).map(([z,a,b,y,h])=>{const c=a+(b-a)*.58,w=.28;return [[c-w,y+h*.81,z*sign],[c+w,y+h*.81,z*sign],[c+w,y+h*.74,z*sign],[c-w,y+h*.74,z*sign]];});
 if(sign<0)ribbon.forEach(r=>r.reverse());mergedByMaterial(skin(ribbon,4,3),[materials[1]],'Raised silver panel strip',g);
 // A broad fictional dark cuff and layered silver/white decorative light
 // enclosure (not a functional engine or real hardware model).
 const centerZ=42.2*sign,centerY=7.43,sides=24,profile=[[-2.8,1.2,.95],[-4.4,2.9,2.2],[-8.0,4.22,3.18],[-19.4,4.53,3.35],[-25.2,4.48,3.24],[-29.2,4.10,2.95],[-33.0,3.73,2.70],[-34.35,3.42,2.5]];
 const podRings=profile.map(([x,w,h])=>Array.from({length:sides},(_,j)=>{const a=2*Math.PI*j/sides;return [x,centerY+Math.sin(a)*h,centerZ+Math.cos(a)*w]}));
 mergedByMaterial(skin(podRings,sides,4,(i,j)=>i===0||i===4||i===6?1:i===5||j>=6&&j<=10||j>=15&&j<=17?3:0),materials,'Layered outer visual housing',g);
 const disc=new T.CircleGeometry(2.27,40);disc.rotateY(-Math.PI/2);disc.scale(1,1,1.37);const lamp=mesh(disc,materials[2],WING_LIGHT+' '+(sign<0?'port':'starboard'));lamp.position.set(-34.39,centerY,centerZ);g.add(lamp);
 // Paired sculpted narrow marker rings on the visible surface.
 for(const x of [-9.0,-24.9,-34.1]){const ring=new T.TorusGeometry(x<-30?2.87:3.41,.22,7,40);ring.rotateY(Math.PI/2);ring.scale(1,.93,1.28);const rim=mesh(ring,materials[1],'Silver scalloped visual cuff');rim.position.set(x,centerY,centerZ);g.add(rim);}
}
export function installStationWingArt(hull){
 if(!hull||hull.getObjectByName(WING_ART))return null;
 const src=hull.getObjectByName('XH_Supplied_Hull_White_Metal');if(!src||!supported.has(verifiedBowCameraSignature(src)))return null;
 const white=src.getObjectByName('Mesh')?.material,silver=src.getObjectByName('Mesh_1')?.material;let dark=null;hull.traverse(o=>{if(o.isMesh&&o.material?.name==='XH_Charcoal_Deck')dark=o.material;});
 if(!white?.isMeshStandardMaterial||!silver?.isMeshStandardMaterial||!dark?.isMeshStandardMaterial)return null;
 const graphite=silver.clone();graphite.name='XH original decorative graphite satin';graphite.color.copy(dark.color).lerp(silver.color,.28);graphite.roughness=.36;graphite.metalness=.76;graphite.userData={...silver.userData,stationExteriorMetal:true};const root=new T.Group();root.name=WING_ART;addWing(root,-1,[white,silver,dark,graphite]);addWing(root,1,[white,silver,dark,graphite]);prepareWingCladding(root);hull.add(root);return root;
}
