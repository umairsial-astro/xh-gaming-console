import * as T from '../vendor/three/three.module.min.js';
// Purely illustrated vacuum light, attached to the original fictional hull's
// aft recessed visual panels. No hardware, propulsion, guidance or physical
// interpretation. Source native geometry/materials in crew/docked view remain
// shared and immutable. Dimensions here are measured source art coordinates.
const CENTERS=[-3.6,0,3.6],FACE_X=-40.100000,UP=new T.Vector3(0,1,0),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const ASTRA_VISUAL_BOUNDS=Object.freeze({hullMin:[-40.2551,-3.800,-28.12],hullMax:[36.0001,16.806,28.12],artMin:[-52.60,-3.800,-28.12],center:[-2.1275,6.503,0]});
function compactGeometry(geo,indices){const g=new T.BufferGeometry(),lookup=new Map(),source=[],out=[];for(const i of indices){if(!lookup.has(i)){lookup.set(i,source.length);source.push(i);}out.push(lookup.get(i));}
 for(const [key,a]of Object.entries(geo.attributes)){const ar=new a.array.constructor(source.length*a.itemSize);for(let j=0;j<source.length;j++)for(let k=0;k<a.itemSize;k++)ar[j*a.itemSize+k]=a.array[source[j]*a.itemSize+k];g.setAttribute(key,new T.BufferAttribute(ar,a.itemSize,a.normalized));}g.setIndex(out);g.computeBoundingBox();g.computeBoundingSphere();return g;}
function texture(blue=false){const W=128,H=64,p=new Uint8Array(W*H*4);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const u=x/(W-1),v=Math.abs((y/(H-1))*2-1),width=.09+.91*Math.pow(1-u,.72),soft=Math.max(0,1-(v/width)**2),tail=Math.pow(1-u,1.72)*Math.exp(-1.6*u),alpha=tail*soft**2,i=(y*W+x)*4;const blend=Math.min(1,u*.86+v*.14);p[i]=blue?230*(1-blend)+44*blend:255*(1-blend)+162*blend;p[i+1]=blue?248*(1-blend)+122*blend:222*(1-blend)+171*blend;p[i+2]=blue?255:177*(1-blend)+184*blend;p[i+3]=Math.round(alpha*255);}
 const t=new T.DataTexture(p,W,H,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;}
function contactGlowTexture(){const size=64,p=new Uint8Array(size*size*4);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const d=Math.hypot((x+.5)/size*2-1,(y+.5)/size*2-1),v=Math.max(0,1-d*d),i=(y*size+x)*4;p[i]=Math.round(95+160*v);p[i+1]=Math.round(155+100*v);p[i+2]=255;p[i+3]=Math.round(255*v*v);}const t=new T.DataTexture(p,size,size,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;}
function stripGeometry(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,-.5,0,-1,-.5,0,-1,.5,0,0,.5,0],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();return g;}
// Exact visual source surface only. Cast from the aft exterior in shell-local
// art coordinates. These are purely decorative emission anchors, not hardware.
export function stationAftVisualAnchor(shell,y,z){
 const hull=shell?.getObjectByName('XH_Supplied_Hull_White_Metal');if(!hull)return null;
 shell.updateWorldMatrix(true,true);const start=shell.localToWorld(new T.Vector3(-90,y,z)),direction=new T.Vector3(1,0,0).transformDirection(shell.matrixWorld),ray=new T.Raycaster(start,direction);
 const hit=ray.intersectObject(hull,true)[0];if(!hit||!hit.face)return null;
 const point=shell.worldToLocal(hit.point.clone()),normal=hit.face.normal.clone().transformDirection(hit.object.matrixWorld).transformDirection(new T.Matrix4().copy(shell.matrixWorld).invert());
 if(point.x>=-24||normal.x>-.25)return null; // never paint a remote inner wall
 return {point:point.clone().add(new T.Vector3(-.035,0,0)),sourcePoint:point,normal,source:hit.object.name};
}
export function installAstraSternVisual(shell,{software=false}={}){
 if(!shell)return null;if(shell.userData.astraSternVisual)return shell.userData.astraSternVisual;
 const plans=[],counts=[0,0,0],v=new T.Vector3();for(const mesh of shell.children){if(!mesh.isMesh||mesh.material?.name!=='panelDark')continue;const p=mesh.geometry.attributes.position,ix=mesh.geometry.index?.array;if(!ix)continue;mesh.updateMatrix();const chosen=[],remaining=[];for(let i=0;i<ix.length;i+=3){let side=-1,valid=true;for(let k=0;k<3;k++){v.fromBufferAttribute(p,ix[i+k]).applyMatrix4(mesh.matrix);const j=CENTERS.findIndex(z=>Math.abs(v.z-z)<1.36);if(v.x>=-39.98||v.y<=9||v.y>=11.25||j<0||k&&side!==j){valid=false;break;}side=j;}const dest=valid?chosen:remaining;dest.push(ix[i],ix[i+1],ix[i+2]);if(valid)counts[side]++;}
  if(chosen.length)plans.push({mesh,chosen,remaining});}
 // Exact exported native low/high louver counts. If the source changes no
 // guessed hotspot appears: its original exterior continues unchanged.
 const station=!!shell.getObjectByName('XH_Supplied_Hull_White_Metal');
 if(!station&&!counts.every(c=>c===176)&&!counts.every(c=>c===420))return null;
 const ownedGeometry=[],lit=[],originalMaterial=new Map();
 for(const {mesh,chosen,remaining}of plans){
  let material=originalMaterial.get(mesh.material);if(!material){material=mesh.material.clone();material.name='Astra source stern louver / illustrated light';originalMaterial.set(mesh.material,material);}
  const geom=compactGeometry(mesh.geometry,chosen);ownedGeometry.push(geom);const o=new T.Mesh(geom,material);o.name='Exact source aft louver face partition';o.position.copy(mesh.position);o.quaternion.copy(mesh.quaternion);o.scale.copy(mesh.scale);o.castShadow=mesh.castShadow;o.receiveShadow=mesh.receiveShadow;lit.push({o,material,original:mesh.material});shell.add(o);
  if(remaining.length){const g=mesh.geometry.clone();g.setIndex(new T.BufferAttribute(new mesh.geometry.index.array.constructor(remaining),1));g.computeBoundingBox();g.computeBoundingSphere();ownedGeometry.push(g);mesh.geometry=g;}else mesh.removeFromParent();
 }
 const group=new T.Group();group.name='Astra native stern mounted visual light streaks';shell.add(group);const map=texture(station),geometry=stripGeometry(),cards=[],anchors=[],contactGlows=[],glowMap=station?contactGlowTexture():null,glowGeometry=station?new T.PlaneGeometry(1,1):null;
 const addContactGlow=(a,size)=>{const m=new T.MeshBasicMaterial({map:glowMap,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,toneMapped:false,blending:software?T.NormalBlending:T.AdditiveBlending});const o=new T.Mesh(glowGeometry,m);o.rotation.y=-Math.PI/2;o.scale.setScalar(size);o.position.x=-.025;a.add(o);contactGlows.push({o,size});};
 for(let j=0;j<CENTERS.length;j++){const fit=station?stationAftVisualAnchor(shell,8,CENTERS[j]):null;if(station&&!fit)continue;const anchor=new T.Group();anchor.name='Native aft panel visual '+j;if(station){anchor.position.copy(fit.point);anchors.push(fit);}else anchor.position.set(FACE_X,10.05,CENTERS[j]);group.add(anchor);if(station)addContactGlow(anchor,2.2);const row=[];for(const [angle,width]of [[0,1.08],[Math.PI/2,1.84],[Math.PI/4,1.36]]){const material=new T.MeshBasicMaterial({name:'Fictional soft vacuum light',map,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,toneMapped:false,blending:software?T.NormalBlending:T.AdditiveBlending});const o=new T.Mesh(geometry,material);o.rotation.x=angle;o.scale.set(2,width,1);anchor.add(o);row.push({o,width});}cards.push(row);}
 const blueMap=texture(true),wingCards=[],wingMats=[];for(const mesh of shell.children){if(mesh.material?.name!=='AstraBlueCap')continue;const source=mesh.material,m=source.clone();mesh.material=m;wingMats.push({m,source,mesh});}
 if(station||wingMats.length)for(const z of [-20.6,20.6]){const fit=station?stationAftVisualAnchor(shell,5,z):null;if(station&&!fit)continue;const a=new T.Group();a.name='Integrated wing-end decorative light';if(station){a.position.copy(fit.point);anchors.push(fit);}else a.position.set(-37.58,10.06,z);group.add(a);if(station)addContactGlow(a,2.8);const row=[];for(const angle of [0,Math.PI*.5,Math.PI*.25,Math.PI*.75]){const m=new T.MeshBasicMaterial({map:blueMap,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,toneMapped:false,blending:software?T.NormalBlending:T.AdditiveBlending});const o=new T.Mesh(geometry,m);o.rotation.x=angle;a.add(o);row.push(o);}wingCards.push(row);}
 group.visible=false;const rec={group,geometry,map,blueMap,wingCards,wingMats,cards,lit,ownedGeometry,materials:[...originalMaterial.values()],counts,station,anchors,contactGlows,glowMap,glowGeometry,power:0};shell.userData.astraSternVisual=rec;return rec;
}
export function frameAstraSternVisual(rec,flight,input={},dt=.033,t=0){
 if(!rec)return 0;const thrust=flight?.active&&flight.energyPercent>0&&(input.jump||flight.boost||flight.cruiseHold===true),target=thrust?(flight.boost?1:.43):0,k=1-Math.exp(-clamp(Number(dt)||.033,.001,.1)*(target>rec.power?11:7));rec.power+=(target-rec.power)*k;
 const p=rec.power<.002?0:rec.power;for(const {material,original}of rec.lit){material.emissive?.copy(original.emissive).lerp(new T.Color(0xffdeb3),p);material.emissiveIntensity=p>0?1.75*p:original.emissiveIntensity;}
 rec.group.visible=p>.012;for(let j=0;j<rec.cards.length;j++){const len=(2.0+(rec.station?11:8)*p)*(.97+.03*Math.sin(t*.011+j*1.9));for(const {o,width}of rec.cards[j]){o.scale.set(len,width*(rec.station?1.35:1),1);o.material.opacity=p*(rec.station ? .66 : .37);}}
 for(const {m,source}of rec.wingMats){m.emissive.copy(source.emissive).lerp(new T.Color(0xcce8ff),p);m.emissiveIntensity=source.emissiveIntensity+2.1*p;}for(let i=0;i<rec.wingCards.length;i++)for(const o of rec.wingCards[i]){o.scale.set(2+(rec.station?15:13)*p,rec.station?2.65:1.90,1);o.material.opacity=p*(rec.station ? .78 : .48);}for(const {o,size}of rec.contactGlows){o.scale.setScalar(size*(.70+.30*p));o.material.opacity=p*.96;}return p;
}
export function resetAstraSternVisual(rec){if(!rec)return;rec.power=0;rec.group.visible=false;for(const {material,original}of rec.lit){material.emissive?.copy(original.emissive);material.emissiveIntensity=original.emissiveIntensity;}for(const row of rec.cards)for(const {o}of row)o.material.opacity=0;for(const row of rec.wingCards)for(const o of row)o.material.opacity=0;for(const {m,source}of rec.wingMats){m.emissive.copy(source.emissive);m.emissiveIntensity=source.emissiveIntensity;}for(const {o}of rec.contactGlows)o.material.opacity=0;}
export function releaseAstraSternVisual(rec){if(!rec)return;resetAstraSternVisual(rec);rec.group.removeFromParent();rec.group.traverse(o=>{if(o.isMesh)o.material.dispose();});rec.geometry.dispose();rec.map.dispose();rec.blueMap.dispose();rec.glowGeometry?.dispose();rec.glowMap?.dispose();for(const {m,source,mesh}of rec.wingMats){mesh.material=source;m.dispose();}for(const g of rec.ownedGeometry)g.dispose();for(const m of rec.materials)m.dispose();}
// Frame the true native source envelope and maximum decorative streak length,
// not a fixed distance that shrinks an aft-view craft. Existing camera orbit
// yaw/elevation and source root transforms remain authoritative.
export function frameAstraExteriorCamera(root,camera,az,el){
 root.updateWorldMatrix(true,true);const center=root.localToWorld(new T.Vector3(...ASTRA_VISUAL_BOUNDS.center)),dir=new T.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).normalize(),right=new T.Vector3().crossVectors(dir,UP).normalize(),vup=new T.Vector3().crossVectors(right,dir).normalize(),t=Math.tan(camera.fov*Math.PI/360),aspect=Math.max(.35,camera.aspect||1.5);let need=.068;
 for(const x of [ASTRA_VISUAL_BOUNDS.artMin[0],ASTRA_VISUAL_BOUNDS.hullMax[0]])for(const y of [ASTRA_VISUAL_BOUNDS.hullMin[1],ASTRA_VISUAL_BOUNDS.hullMax[1]])for(const z of [ASTRA_VISUAL_BOUNDS.hullMin[2],ASTRA_VISUAL_BOUNDS.hullMax[2]]){const d=root.localToWorld(new T.Vector3(x,y,z)).sub(center);need=Math.max(need,d.dot(dir)+Math.max(Math.abs(d.dot(right))/(t*aspect*.78),Math.abs(d.dot(vup))/(t*.78))+.004);}
 camera.position.copy(dir.multiplyScalar(need).add(center));camera.lookAt(center);return need;
}
