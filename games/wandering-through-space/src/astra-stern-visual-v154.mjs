import {COMPACT_BODY} from './station-compact-body-v222.mjs';
import {verifiedSideCameraSignature} from './station-side-hide-v220.mjs';
import {verifiedDishCameraSignature} from './station-dish-hide-v219.mjs';
import {WING_ART,WING_LIGHT} from './station-wing-art-v218.mjs';
import {verifiedBowCameraSignature} from './station-bow-finish-v204.mjs';
import {verifiedHullArtCameraSignature} from './station-hull-art-v202.mjs';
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
// Source-attached fictional light trails: long, translucent tapered sheets
// with soft directional filaments. No detached rings, transverse loops or
// physical interpretation. A continuous sheath carries traveling highlights
// aft, in the same bounded artwork envelope as the original stern lights.
function directionalTexture(pulse=false){
 const W=192,H=96,p=new Uint8Array(W*H*4);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const u=(x+.5)/W,v=(y+.5)/H*2-1,
   center=(Math.sin(u*16)+.55*Math.sin(u*37+1))*u*.065,
   width=(.86+.08*Math.sin(u*17+1))*Math.pow(1-u,.66)+.025,
   r=(v-center)/width,body=Math.exp(-r*r*4.4)*Math.max(0,1-r*r),
   core=Math.exp(-r*r*23)*Math.max(0,1-r*r),
   fine=Math.pow(.5+.5*Math.sin(r*37+u*18+Math.sin(u*31)*.8),3),
   filament=.66+.34*fine,tail=Math.pow(1-u,1.13),
   entry=pulse?Math.sin(Math.PI*u)**.83:Math.min(1,u*66+.40),
   alpha=tail*entry*(body*.6*filament+core*.4),
   heat=Math.min(1,core*(.62+.55*(1-u))+.14*(1-u)),
   i=(y*W+x)*4;
  p[i]=Math.round(60+195*heat);p[i+1]=Math.round(135+120*heat);p[i+2]=255;p[i+3]=Math.round(255*alpha);
 }
 const t=new T.DataTexture(p,W,H,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
}
function addEjectWaveRow(anchor,assets,software,{diameter,reach}){
 const row={anchor,diameter,reach,body:[],waves:[]};
 const sheet=(map,angle,name)=>{const o=new T.Mesh(assets.geometry,new T.MeshBasicMaterial({name:'Fictional aft stream / visual only',map,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,toneMapped:false,blending:software?T.NormalBlending:T.AdditiveBlending}));o.name=name;o.rotation.x=angle;o.visible=false;anchor.add(o);return o;};
 for(const angle of [0,Math.PI/3,2*Math.PI/3])row.body.push(sheet(assets.sheath,angle,'Aft continuous tapered stream'));
 for(let i=0;i<3;i++)row.waves.push({ribs:[sheet(assets.pulse,i*Math.PI/3,'Aft moving tapered filament '+i),sheet(assets.pulse,i*Math.PI/3+Math.PI/2,'Aft moving tapered filament '+i)]});
 return row;
}
function frameEjectWaves(rec,target,dt){
 const d=clamp(Number(dt)||.033,.001,.1);
 rec.wavePower+=(target-rec.wavePower)*(1-Math.exp(-d*(target>rec.wavePower?9:8)));
 const power=rec.wavePower<.002?0:rec.wavePower,boost=clamp((power-.43)/.57);
 if(power>.015)rec.wavePhase=(rec.wavePhase+d*(1.25+2.5*boost))%1;
 let visible=0;
 for(let j=0;j<rec.ejectRows.length;j++){
  const {diameter,reach,body,waves}=rec.ejectRows[j],length=reach*(.50*clamp(power/.43)+.50*boost),
   flutter=.97+.03*Math.sin(2*Math.PI*rec.wavePhase+j*1.4),width=diameter*(.74+.22*boost),
   opacity=power*(.78+.18*boost);
  for(const o of body){o.visible=opacity>.018&&rec.group.visible;o.position.x=0;o.scale.set(length*flutter,width,1);o.material.opacity=o.visible?opacity:0;if(o.visible)visible++;}
  for(let i=0;i<waves.length;i++){
   const {ribs}=waves[i],phase=(rec.wavePhase+i/waves.length+(j%2)*.11)%1,
    strength=(i===2?boost:1)*Math.sin(Math.PI*phase)**.65,
    head=phase*length*.63,pulseLen=length*(.28+.08*boost),
    alpha=power*strength*(.26+.51*boost),show=alpha>.018&&rec.group.visible;
   for(const rib of ribs){rib.visible=show;rib.position.x=-head;rib.scale.set(pulseLen,width*(1-.64*phase)*.75,1);rib.material.opacity=show?alpha:0;}
   if(show)visible++;
  }
 }
 rec.ejectVisible=visible;return power;
}
function resetEjectWaves(rec){
 rec.wavePower=0;rec.wavePhase=0;rec.ejectVisible=0;
 for(const {body,waves} of rec.ejectRows)for(const o of [...body,...waves.flatMap(w=>w.ribs)]){o.visible=false;o.material.opacity=0;}
}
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
 const station=!!shell.getObjectByName('XH_Supplied_Hull_White_Metal'),compact=!!shell.getObjectByName(COMPACT_BODY);
 if(!station&&!counts.every(c=>c===176)&&!counts.every(c=>c===420))return null;
 const ownedGeometry=[],lit=[],originalMaterial=new Map();
 for(const {mesh,chosen,remaining}of plans){
  let material=originalMaterial.get(mesh.material);if(!material){material=mesh.material.clone();material.name='Astra source stern louver / illustrated light';originalMaterial.set(mesh.material,material);}
  const geom=compactGeometry(mesh.geometry,chosen);ownedGeometry.push(geom);const o=new T.Mesh(geom,material);o.name='Exact source aft louver face partition';o.position.copy(mesh.position);o.quaternion.copy(mesh.quaternion);o.scale.copy(mesh.scale);o.castShadow=mesh.castShadow;o.receiveShadow=mesh.receiveShadow;lit.push({o,material,original:mesh.material});shell.add(o);
  if(remaining.length){const g=mesh.geometry.clone();g.setIndex(new T.BufferAttribute(new mesh.geometry.index.array.constructor(remaining),1));g.computeBoundingBox();g.computeBoundingSphere();ownedGeometry.push(g);mesh.geometry=g;}else mesh.removeFromParent();
 }
 const group=new T.Group();group.name='Astra native stern mounted visual light streaks';shell.add(group);const map=texture(station),geometry=stripGeometry(),cards=[],anchors=[],contactGlows=[],glowMap=station?contactGlowTexture():null,glowGeometry=station?new T.PlaneGeometry(1,1):null;
 const waveAssets=station?{geometry:stripGeometry(),sheath:directionalTexture(false),pulse:directionalTexture(true)}:null,ejectRows=[];
 const addContactGlow=(a,size)=>{const m=new T.MeshBasicMaterial({map:glowMap,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,toneMapped:false,blending:software?T.NormalBlending:T.AdditiveBlending});const o=new T.Mesh(glowGeometry,m);o.rotation.y=-Math.PI/2;o.scale.setScalar(size);o.position.x=-.025;a.add(o);contactGlows.push({o,size});};
 for(let j=0;j<(compact?0:CENTERS.length);j++){const fit=station?stationAftVisualAnchor(shell,8,CENTERS[j]):null;if(station&&!fit)continue;const anchor=new T.Group();anchor.name='Native aft panel visual '+j;if(station){anchor.position.copy(fit.point);anchors.push(fit);}else anchor.position.set(FACE_X,10.05,CENTERS[j]);group.add(anchor);if(station)addContactGlow(anchor,2.2);const row=[];for(const [angle,width]of [[0,1.08],[Math.PI/2,1.84],[Math.PI/4,1.36]]){const material=new T.MeshBasicMaterial({name:'Fictional soft vacuum light',map,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,toneMapped:false,blending:software?T.NormalBlending:T.AdditiveBlending});const o=new T.Mesh(geometry,material);o.rotation.x=angle;o.scale.set(2,width,1);anchor.add(o);row.push({o,width});}cards.push(row);if(waveAssets)ejectRows.push(addEjectWaveRow(anchor,waveAssets,software,{diameter:station?2.65:1.8,reach:station?12:9}));}
 const blueMap=texture(true),wingCards=[],wingMats=[];for(const mesh of shell.children){if(mesh.material?.name!=='AstraBlueCap')continue;const source=mesh.material,m=source.clone();mesh.material=m;wingMats.push({m,source,mesh});}
 const outboard=shell.getObjectByName(WING_ART);if(station||wingMats.length)for(const z of [-20.6,20.6]){const lamp=outboard?.getObjectByName(WING_LIGHT+' '+(z<0?'port':'starboard'));const artPoint=lamp?shell.worldToLocal(lamp.getWorldPosition(new T.Vector3())):null;const fit=station?(artPoint?{point:artPoint.clone().add(new T.Vector3(-.035,0,0)),sourcePoint:artPoint,normal:new T.Vector3(-1,0,0),source:lamp.name}:stationAftVisualAnchor(shell,5,z)):null;if(station&&!fit)continue;const a=new T.Group();a.name='Integrated wing-end decorative light';if(station){a.position.copy(fit.point);anchors.push(fit);}else a.position.set(-37.58,10.06,z);group.add(a);if(station)addContactGlow(a,outboard?8.2:2.8);const row=[];for(const angle of [0,Math.PI*.5,Math.PI*.25,Math.PI*.75]){const m=new T.MeshBasicMaterial({map:blueMap,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,toneMapped:false,blending:software?T.NormalBlending:T.AdditiveBlending});const o=new T.Mesh(geometry,m);o.rotation.x=angle;a.add(o);row.push(o);}wingCards.push(row);if(waveAssets)ejectRows.push(addEjectWaveRow(a,waveAssets,software,{diameter:outboard?7.2:station?2.9:1.9,reach:outboard?26:station?15:12}));}
 group.visible=false;const rec={group,geometry,map,blueMap,wingCards,wingMats,cards,lit,ownedGeometry,materials:[...originalMaterial.values()],counts,station,outboardArt:!!outboard,anchors,contactGlows,glowMap,glowGeometry,waveAssets,ejectRows,wavePower:0,wavePhase:0,ejectVisible:0,power:0};shell.userData.astraSternVisual=rec;return rec;
}
export function frameAstraSternVisual(rec,flight,input={},dt=.033,t=0){
 if(!rec)return 0;if(flight?.visualBlocked===true){resetAstraSternVisual(rec);return 0;}const thrust=flight?.active&&flight.energyPercent>0&&(input.jump||flight.boost||flight.cruiseHold===true||flight.visualMotion===true),target=thrust?(flight.boost?1:.43):0,k=1-Math.exp(-clamp(Number(dt)||.033,.001,.1)*(target>rec.power?11:7));rec.power+=(target-rec.power)*k;
 const p=rec.power<.002?0:rec.power;for(const {material,original}of rec.lit){material.emissive?.copy(original.emissive).lerp(new T.Color(0xffdeb3),p);material.emissiveIntensity=p>0?1.75*p:original.emissiveIntensity;}
 rec.group.visible=p>.012;for(let j=0;j<rec.cards.length;j++){const len=(2.0+(rec.station?11:8)*p)*(.97+.03*Math.sin(t*.011+j*1.9));for(const {o,width}of rec.cards[j]){o.scale.set(len,width*(rec.station?1.35:1),1);o.material.opacity=p*(rec.station ? .66 : .37);}}
 for(const {m,source}of rec.wingMats){m.emissive.copy(source.emissive).lerp(new T.Color(0xcce8ff),p);m.emissiveIntensity=source.emissiveIntensity+2.1*p;}for(let i=0;i<rec.wingCards.length;i++)for(const o of rec.wingCards[i]){o.scale.set(2+(rec.outboardArt?23:rec.station?15:13)*p,rec.outboardArt?7.3:rec.station?2.65:1.90,1);o.material.opacity=p*(rec.station ? .78 : .48);}for(const {o,size}of rec.contactGlows){o.scale.setScalar(size*(.70+.30*p));o.material.opacity=p*.96;}frameEjectWaves(rec,flight?.visualMotion===false?0:target,dt);return p;
}
export function resetAstraSternVisual(rec){if(!rec)return;rec.power=0;rec.group.visible=false;resetEjectWaves(rec);for(const {material,original}of rec.lit){material.emissive?.copy(original.emissive);material.emissiveIntensity=original.emissiveIntensity;}for(const row of rec.cards)for(const {o}of row)o.material.opacity=0;for(const row of rec.wingCards)for(const o of row)o.material.opacity=0;for(const {m,source}of rec.wingMats){m.emissive.copy(source.emissive);m.emissiveIntensity=source.emissiveIntensity;}for(const {o}of rec.contactGlows)o.material.opacity=0;}
export function releaseAstraSternVisual(rec){if(!rec)return;resetAstraSternVisual(rec);rec.group.removeFromParent();rec.group.traverse(o=>{if(o.isMesh)o.material.dispose();});rec.geometry.dispose();rec.map.dispose();rec.blueMap.dispose();rec.glowGeometry?.dispose();rec.glowMap?.dispose();rec.waveAssets?.geometry.dispose();rec.waveAssets?.sheath.dispose();rec.waveAssets?.pulse.dispose();for(const {m,source,mesh}of rec.wingMats){mesh.material=source;m.dispose();}for(const g of rec.ownedGeometry)g.dispose();for(const m of rec.materials)m.dispose();}
// Support hull of exact published v168 low/high station exteriors plus full
// cosmetic streak reserve. Built from actual 262,708 source vertices; 308
// convex support points. No game scale, heliocentric pose or camera orbit change.
const STATION_SUPPORT=[[-24.0899,8.38215,-30.85967],[-21.36414,17.15029,-22.42949],[28.36997,4.56256,-24.7245],[-11.56027,11.77846,26.26218],[-9.98908,9.99205,30.83616],[7.70713,8.14858,23.39234],[7.32643,8.88795,22.86993],[19.51082,8.71612,-16.5966],[-17.41372,17.08383,-5.08703],[-28.09785,8.89177,-29.96418],[24.46791,5.82762,-25.10303],[29.55418,5.65843,-5.36487],[0.41412,10.09273,27.16774],[-0.15571,10.99587,25.70166],[-37.16656,8.08475,-28.515],[-6.59273,9.90253,30.78994],[-6.62141,8.94818,31.22159],[-7.42769,11.72697,28.4115],[-7.00591,11.08842,29.69459],[-9.73285,8.73486,31.58559],[-10.6005,11.08537,29.09692],[5.76581,9.70871,23.47242],[-37.60907,8.38787,-28.19247],[32.48369,4.52416,-6.85002],[32.26394,4.51852,-8.02315],[-37.50521,10.20593,-26.96825],[5.04757,9.67748,24.06609],[32.2437,4.52601,-8.0504],[-28.25048,8.295,-30.32951],[-17.68235,8.18379,-31.76351],[-26.54714,10.6304,22.48208],[-23.50926,-5.13173,-4.6239],[-21.14561,17.14301,-20.52728],[25.5045,5.44819,-25.03926],[27.26726,4.95922,-24.67315],[3.64408,8.81577,25.95597],[-2.29039,7.06281,-31.23893],[20.63381,8.72127,-10.95202],[-26.38368,10.41123,23.21531],[-19.87698,15.96201,-26.13011],[-9.84883,5.29645,31.19732],[-9.64627,7.25185,31.7878],[0.64894,8.17044,28.17647],[-6.25636,7.82745,31.36017],[3.68406,7.49007,26.31968],[0.77432,7.04335,28.11524],[-36.92957,7.78029,-28.67902],[-6.62269,6.06736,31.28591],[-28.60941,6.48839,-30.4327],[32.49981,4.51413,-6.84935],[-6.5533,7.56535,31.45925],[11.31218,12.45,7.55],[11.79589,12.23002,8.01188],[11.90461,12.29755,7.55],[11.31218,12.45,-7.55],[11.90461,12.29755,-7.55],[-17.2,15.5,8.05],[-1.0,15.5,8.05],[-1.0,15.5,-8.05],[-21.37377,17.15029,-22.38094],[28.26311,4.48401,-24.8088],[21.83374,2.77936,-26.4072],[-37.02386,5.37083,-28.63974],[-36.72738,7.23229,-28.85159],[28.48026,4.45942,-24.55794],[-2.35215,6.85793,-31.30678],[-2.25702,6.84734,-31.29402],[-2.31587,6.90415,-31.28952],[-6.44451,8.51577,31.26126],[0.53396,8.93566,27.83846],[-17.68191,8.02306,-31.76351],[32.49482,4.4126,-6.98684],[32.28876,4.41259,-8.04242],[-21.34764,17.12739,-22.93082],[-21.27762,17.06086,-23.47845],[-21.11348,16.9075,-24.16189],[-20.87525,16.68518,-24.78993],[21.43,2.74537,-26.52452],[-36.82759,5.68102,-28.77904],[32.49969,4.42024,-6.87543],[-23.50182,-5.13173,-4.64729],[-36.73518,7.25,-28.84605],[-23.5948,2.22632,-31.01488],[-20.57866,16.40945,-25.3367],[15.10642,2.14532,-26.20739],[19.47571,2.50397,-26.51506],[21.5613,2.70466,-26.4577],[-10.13579,4.41361,30.39486],[-9.8714,5.09865,31.062],[-9.67607,6.20466,31.61488],[-9.6436,7.31224,31.7878],[7.66659,7.66328,23.57512],[7.43741,5.97431,22.97411],[7.56575,6.32665,23.3026],[-19.58662,1.94262,-30.58824],[-23.19521,1.94004,-30.7711],[-23.63445,2.3434,-31.0378],[-28.1359,1.94264,-30.27577],[-24.32162,2.16315,-30.96198],[-32.7607,1.94193,-28.71673],[27.25679,3.92312,-24.56836],[27.34692,3.8172,-23.04191],[27.6422,3.9208,-23.2401],[28.68129,4.2781,-23.4693],[21.89059,2.67762,-26.2108],[21.03572,2.64674,-26.52296],[30.86554,3.80571,-7.97758],[-9.73348,6.08339,31.56619],[-10.2958,4.11989,29.94276],[3.30508,5.07123,25.28423],[3.46559,5.68704,25.85076],[-0.12946,3.82353,25.63449],[0.21385,4.28835,26.60714],[0.49199,5.049,27.39699],[0.6778,6.0312,27.92688],[0.54394,6.74254,28.18955],[7.68037,6.92912,23.55343],[-25.5,1.77634,22.09554],[-36.62767,6.47047,-28.92237],[19.59251,1.3595,-16.92312],[20.79828,1.35949,-11.08976],[32.28876,4.27277,-8.04243],[-28.00722,2.16191,-30.4978],[-27.97019,8.33319,-30.3446],[-24.33887,6.34196,-31.01745],[-24.3052,1.94271,-30.75824],[-2.18143,2.777,-31.33181],[-2.3857,2.8422,-31.42644],[-6.38829,7.17365,31.42028],[-6.6362,4.88446,30.719],[-6.92934,3.81599,29.72258],[-7.42738,3.15977,28.48091],[-9.81394,5.55614,31.33689],[-28.02975,2.3434,-30.55293],[-28.0309,6.34196,-30.55266],[-31.19903,1.75846,20.80071],[-25.17024,1.75791,22.05606],[-28.76924,2.22785,-30.33598],[28.26134,4.31353,-24.81339],[19.85921,2.35139,-25.77934],[21.97687,2.6039,-25.75469],[19.60971,2.41697,-26.26922],[3.66183,6.34778,26.12124],[-0.22633,3.90046,25.98187],[0.10427,4.45277,26.91851],[0.36153,5.28495,27.6486],[0.51994,6.31603,28.10092],[0.89049,7.28771,28.05585],[0.58998,7.34023,28.22512],[7.65932,6.47224,23.32383],[7.56058,6.74068,23.5557],[7.61034,6.53592,23.42933],[7.67505,7.34412,23.6124],[32.49482,4.27277,-6.98683],[32.3893,4.25743,-6.67172],[27.06947,3.91786,-24.79669],[31.27878,3.85243,-6.24642],[-25.5,1.8399,-30.3791],[-25.5,1.83896,22.33297],[-6.35329,5.79726,31.09254],[-6.51116,5.9768,31.23988],[-6.7658,4.94748,30.77913],[-25.5,2.19282,-30.82751],[-25.5,2.3434,-30.87131],[-25.5,6.34196,-30.87128],[-24.32275,2.25727,-31.005],[-23.9879,1.83972,-30.56876],[-24.31606,2.05414,-30.8902],[-31.60668,1.83953,-28.95201],[-30.56734,2.05392,-29.64334],[-30.49018,1.94198,-29.54771],[-35.41466,1.84944,-27.30768],[-34.70554,1.94337,-27.86857],[-35.17722,1.84097,19.55596],[-29.26631,1.83906,21.69665],[-28.19724,1.94031,22.16851],[-23.79174,1.83986,22.49397],[21.7125,2.47537,-24.99212],[22.20249,2.5686,-24.98817],[28.44239,4.47104,-24.66286],[28.37518,4.47345,-24.74941],[17.08895,2.2217,-26.17406],[21.45185,2.5132,-25.77957],[21.19325,2.57026,-26.27572],[23.12132,2.44657,-20.3364],[31.34772,3.86026,-6.50487],[26.84512,2.45744,-4.26123],[26.39307,2.36004,-4.07417],[31.13598,3.8831,-7.95215],[32.49981,4.26542,-6.87537],[32.47035,4.26528,-6.76948],[26.45144,2.37223,-3.24599],[25.92622,2.48168,-8.91453],[-10.21461,4.25719,30.17434],[-10.38003,4.00202,29.70192],[-10.06362,4.58795,30.6028],[-9.72785,5.80389,31.46925],[-9.62533,6.88616,31.75884],[-9.6768,6.4764,31.69359],[-9.62506,7.73435,31.75926],[-9.67714,8.14848,31.69425],[-9.67001,7.75308,31.74551],[0.04791,4.01489,26.13683],[0.36256,4.63488,27.02925],[0.59755,5.51685,27.69762],[0.72984,6.5747,28.07664],[0.88652,7.00724,28.04332],[3.41492,5.37604,25.59486],[3.58014,6.11854,26.06224],[3.59252,6.64464,26.25821],[3.66082,6.97792,26.29042],[-9.79367,5.43951,31.28222],[-9.99417,4.7788,30.79797],[-0.05341,4.1383,26.47175],[0.2441,4.83947,27.31522],[0.45454,5.78265,27.9133],[0.60325,7.04012,28.20835],[7.56979,6.15204,23.09989],[7.59832,7.05291,23.62946],[-36.87711,7.57198,-28.74529],[-36.6424,6.85619,-28.91191],[-36.68418,6.08641,-28.88225],[32.47041,4.42973,-6.77047],[32.26636,4.26547,-8.07506],[28.44129,4.31573,-24.66692],[28.37374,4.31873,-24.75381],[28.68969,4.2865,-23.50787],[-2.29041,2.85043,-31.41312],[-1.68332,2.70274,-31.02173],[-31.8388,1.83937,20.92917],[-25.5,2.16275,-30.81357],[-28.09848,1.8402,-30.05318],[-27.99214,2.05366,-30.42752],[-28.01492,2.25614,-30.54052],[-27.99086,8.03357,-30.39802],[-24.3387,2.3434,-31.01746],[-18.95273,1.8405,-30.31187],[-6.53841,7.78753,31.42239],[-6.39878,7.84981,31.39062],[-6.55916,6.44383,31.36368],[-6.41338,6.49793,31.34929],[-6.44909,5.18514,30.82156],[-6.52411,5.47543,31.03606],[-6.65706,5.53975,31.08672],[-6.73358,4.50648,30.44353],[-6.90351,4.41608,30.38957],[-6.84319,4.15777,30.13345],[-7.13307,3.52587,29.31344],[-7.37184,3.39517,29.06475],[-7.27747,3.32085,28.90495],[21.40616,1.47226,-11.3398],[20.40889,1.47354,-16.19109],[21.19473,1.47359,-12.39062],[20.30083,1.47342,-16.69643],[-23.39678,2.05429,-30.90892],[-37.21782,1.85303,-26.28158],[-26.60958,1.83837,22.2284],[-31.2,1.75858,20.8009],[26.92792,2.46801,-3.46582],[3.16375,4.87389,25.04525],[3.59253,7.97986,26.25821],[7.71774,6.85765,23.48891],[7.73936,7.35724,23.55008],[28.47909,4.31967,-24.56209],[-28.74404,2.05456,-30.23816],[-6.5311,7.11479,31.44306],[-7.0325,4.04515,30.02438],[-7.17444,3.72143,29.62318],[-49.23218,1.84095,-6.25],[0.88995,7.25,28.05416],[0.59397,7.25,28.22008],[7.72459,7.25,23.55092],[7.65025,7.25,23.61791],[-44.39164,1.84036,11.4],[-7.22172,3.4,29.06266],[-2.29888,3.4,-31.39853],[-31.2,1.94196,-29.28793],[26.21571,2.34423,-3.15],[27.05236,2.53118,-3.15],[26.44279,2.37912,-3.15],[27.20657,2.61363,-3.15],[26.99283,2.50908,-3.15],[26.68253,2.4351,-3.15],[27.18921,2.60202,-3.15],[-7.38994,3.2,28.58681],[-2.28749,3.2,-31.4027],[16.25,2.18938,-26.18817],[26.94145,2.47657,-3.4],[-7.29688,3.3,28.85007],[-31.2,1.8393,21.11975],[7.67946,7.0,23.56351],[7.63339,7.0,23.59696],[0.61417,7.0,28.197],[-6.5092,7.0,31.42561],[7.69014,7.0,23.55288],[-63.018,6.5,-5.1],[-63.018,6.5,-2.1],[-63.018,9.5,-5.1],[-63.018,9.5,-2.1],[-62.665,6.5,1.5],[-62.665,9.5,1.5],[-61.897,6.5,5.1],[-61.897,9.5,5.1],[-55.354,3.5,-22.1],[-55.354,3.5,-19.1],[-55.354,6.5,-22.1],[-45.479,3.5,22.1],[-45.479,6.5,22.1]];
const stationCameraSource=new WeakMap(),stationCenter=[-8.982151,6.009278,.012143];
const hullFingerprints=new Set(['14a2b603/3adfe6bb','5a7df09d/4967a0b7']);
function cameraGeometryFingerprint(g){let h=2166136261>>>0;for(const a of [g.attributes.position?.array,g.attributes.normal?.array,g.index?.array]){if(!a)return null;for(const c of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))h=Math.imul(h^c,16777619)>>>0;}return h.toString(16).padStart(8,'0');}
function cameraStationSource(root){
 const cached=stationCameraSource.get(root);if(cached){for(let p=cached.original;p;p=p.parent)if(p===root)return cached.invalid?null:cached;stationCameraSource.delete(root);}
 const original=root.getObjectByName('XH_Supplied_Hull_White_Metal');let count=0;
 if(original)original.traverse(o=>{if(o.isMesh)count+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;});
 const m=original?.getObjectByName('Mesh'),n=original?.getObjectByName('Mesh_1'),dish=verifiedSideCameraSignature(original)||verifiedDishCameraSignature(original);
 if(!((count===22982||count===106072||count===dish?.count)&&m?.isMesh&&n?.isMesh&&hullFingerprints.has(dish?.signature||verifiedBowCameraSignature(original)||verifiedHullArtCameraSignature(original)||cameraGeometryFingerprint(m.geometry)+'/'+cameraGeometryFingerprint(n.geometry)))){if(original)stationCameraSource.set(root,{original,invalid:true});return null;}
 const record={source:original.parent,original};stationCameraSource.set(root,record);return record;
}
function frameStationSourceCamera(root,camera,az,el,{source,original},inspection=null){
 const center=source.localToWorld(new T.Vector3(...stationCenter)),dir=new T.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).normalize(),right=new T.Vector3().crossVectors(dir,UP).normalize(),vup=new T.Vector3().crossVectors(right,dir).normalize(),t=Math.tan(camera.fov*Math.PI/360),aspect=Math.max(.35,camera.aspect||1.5),scale=source.getWorldScale(new T.Vector3()).x;
 const d=new T.Vector3(),margin=.88;let need=50*scale;
 const expand=p=>{d.copy(p).sub(center);need=Math.max(need,d.dot(dir)+Math.max(Math.abs(d.dot(right))/(t*aspect*margin),Math.abs(d.dot(vup))/(t*margin))+2.2*scale);};
 const p=new T.Vector3();if(!source.getObjectByName(COMPACT_BODY))for(const point of STATION_SUPPORT){p.fromArray(point).applyMatrix4(source.matrixWorld);expand(p);}
 // Shared source dock/garage craft, shutters, station housing and other visible physical
 // additions remain safely in view; current source shell and bounded VFX use
 // the audited convex support above rather than empty AABB corners.
 const fitInspection=!!(inspection&&source.getObjectByName(COMPACT_BODY));
 let effects=null;
 function visit(o,includeEffects=false){if(!o.visible||o===original)return;
  if(!includeEffects&&o.name==='Astra native stern mounted visual light streaks'){effects=o;return;}
  if(o.isMesh&&o.geometry){const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox;if(b&&!b.isEmpty())for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){p.set(x,y,z).applyMatrix4(o.matrixWorld);expand(p);}}
  for(const c of o.children)visit(c,includeEffects);
 }
 visit(root);
 // Explicit manual inspection uses only the actual visible decorative
 // mesh envelope, never a per-vertex scan. Legacy full reserve remains
 // for target/chase/ground and every other existing caller.
 if(fitInspection&&effects)visit(effects,true);
 const visibleNeed=need,wing=source.getObjectByName(WING_ART);if(wing)for(const name of [WING_LIGHT+' port',WING_LIGHT+' starboard']){const lamp=wing.getObjectByName(name);if(lamp)for(const x of [-26,0])for(const y of [-4.3,4.3])for(const z of [-4.3,4.3]){p.set(x,y,z).applyMatrix4(lamp.matrixWorld);expand(p);}}
 if(fitInspection){
  const old=inspection.distance,valid=Number.isFinite(old)&&old>0&&old<2000*scale;
  const dt=clamp(Number(inspection.dt)||0,0,.05);
  // Start and resume from the existing radius. Retain a safe larger
  // radius while contracting gently; expand only as actual visible art
  // requires. Orbit orientation/aim and gameplay are never altered.
  // Retain a small source-display buffer beyond the instantaneous
  // envelope so the first visible card does not force a sudden zoom-out.
  // Never exceed the original full reserve merely to add this buffer.
  const target=Math.min(need,visibleNeed+6*scale);
  // An explicit named angle is a discrete camera selection. Start it at
  // the same audited visible envelope target rather than showing needless
  // unused light reserve before slowly contracting. Free drag/resume and
  // every legacy camera caller retain their existing framing behaviour.
  const snap=inspection.snap===true;if(snap)delete inspection.snap;
  const start=snap?target:valid?old:need;
  // A resumed free orbit keeps its exact framing until the next
  // explicit drag (world input clears the hold) or a visible effect.
  // Always expand if the actual viewport/art requires a safe fit.
  const firstResume=inspection.resume===true&&!inspection.resumedFrame;
  if(firstResume)inspection.resumedFrame=true;
  if(effects?.visible&&!firstResume)inspection.resume=false;
  const step=valid&&!inspection.resume?1-Math.exp(-dt/(target>start?.10:.48)):0;
  need=Math.max(visibleNeed,start+(target-start)*step);
  inspection.distance=need;
 }
 camera.position.copy(dir.multiplyScalar(need).add(center));camera.lookAt(center);return need;
}
// Frame the true native source envelope and maximum decorative streak length,
// not a fixed distance that shrinks an aft-view craft. Existing camera orbit
// yaw/elevation and source root transforms remain authoritative.
export function frameAstraExteriorCamera(root,camera,az,el,quality='balanced',inspection=null){
 root.updateWorldMatrix(true,true);const source=quality==='low'&&!root.getObjectByName(WING_ART)?null:cameraStationSource(root);if(source)return frameStationSourceCamera(root,camera,az,el,source,inspection);const center=root.localToWorld(new T.Vector3(...ASTRA_VISUAL_BOUNDS.center)),dir=new T.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).normalize(),right=new T.Vector3().crossVectors(dir,UP).normalize(),vup=new T.Vector3().crossVectors(right,dir).normalize(),t=Math.tan(camera.fov*Math.PI/360),aspect=Math.max(.35,camera.aspect||1.5);let need=.068;
 for(const x of [ASTRA_VISUAL_BOUNDS.artMin[0],ASTRA_VISUAL_BOUNDS.hullMax[0]])for(const y of [ASTRA_VISUAL_BOUNDS.hullMin[1],ASTRA_VISUAL_BOUNDS.hullMax[1]])for(const z of [ASTRA_VISUAL_BOUNDS.hullMin[2],ASTRA_VISUAL_BOUNDS.hullMax[2]]){const d=root.localToWorld(new T.Vector3(x,y,z)).sub(center);need=Math.max(need,d.dot(dir)+Math.max(Math.abs(d.dot(right))/(t*aspect*.78),Math.abs(d.dot(vup))/(t*.78))+.004);}
 camera.position.copy(dir.multiplyScalar(need).add(center));camera.lookAt(center);return need;
}
