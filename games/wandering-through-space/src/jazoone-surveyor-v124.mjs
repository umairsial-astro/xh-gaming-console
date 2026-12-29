import {prepareSurveyorLandingFinish,requestSurveyorLandingWhenVisible} from './surveyor-landing-finish-v289.mjs';
import {decodeSourceArray,queueSourceImage} from './source-array-decode-v151.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {placeSurveyor,retireSurveyor} from './surveyor-v062.mjs';
import partitionData from '../assets/models/jazoone-ship-material-groups-v124.mjs';
import {roundedBox} from './crew-art-v051.mjs';
import {clearScene} from './render-stage-v051.mjs';
import {loadJazooneHullAccess,setJazooneAccess} from './jazoone-access-v103.mjs';
export {placeSurveyor,retireSurveyor};
const decode=decodeSourceArray;
const tex=(url,colour)=>queueSourceImage(()=>new Promise((resolve,reject)=>new T.TextureLoader().load(url,t=>{t.colorSpace=colour?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=4;resolve(t);},undefined,reject)));
export const SHIP_SCALE=1.15,SHIP_HULL_Y=.48;
const metalTemplate=new T.MeshStandardMaterial({color:0x7a7c7b,roughness:.60,metalness:.35}),darkTemplate=new T.MeshStandardMaterial({color:0x303537,roughness:.74,metalness:.2}),brightTemplate=new T.MeshStandardMaterial({color:0xbfc4c2,roughness:.56,metalness:.38}),amberTemplate=new T.MeshStandardMaterial({color:0xdeb775,emissive:0x8b621d,emissiveIntensity:.30,roughness:.4});
function box(r,x,y,z,w,h,d,m){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;r.add(o);return o;}
function brace(r,a,b,radius,m){const x=new T.Vector3(...a),y=new T.Vector3(...b),q=y.clone().sub(x),o=new T.Mesh(new T.CylinderGeometry(radius,radius,q.length(),9),m);o.position.copy(x).addScaledVector(q,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.normalize());o.castShadow=true;r.add(o);}
// Original author supplied metallic/roughness/normal textures, not a flat
// grey repaint. Chunk exact indexed faces below CPU raster PBR vertex cap.
const MAT_CLASSES=[['Exposed brushed metal',.78,.32],['Coated alloy',.43,.43],['Dielectric polymer / painted surfaces',.07,.61],['Dark glazed dielectric',.02,.19]];
function reflectionMap(){const W=96,H=48,p=new Uint8Array(W*H*4);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const u=x/W,v=y/H,sky=.08+.32*Math.pow(Math.max(0,Math.cos((v-.22)*Math.PI)),3),warm=.40*Math.exp(-Math.pow((v-.51)/.13,2)),strip=(u%(.25)>.07&&u%(.25)<.14&&v>.09&&v<.42)?.75:0,i=(y*W+x)*4;const f=Math.min(1,sky+strip);p[i]=Math.round(Math.min(1,f+.15*warm)*255);p[i+1]=Math.round(Math.min(1,f+.08*warm)*255);p[i+2]=Math.round(Math.min(1,f+.03)*255);p[i+3]=255;}const t=new T.DataTexture(p,W,H);t.mapping=T.EquirectangularReflectionMapping;t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;}
export function partitionJazooneMaterials(root,software=false){
 const hull=root?.userData?.hullMesh;if(!hull?.geometry||hull.userData.materialPartitions)return hull?.userData.materialPartitions||null;
 const data=partitionData[software?'low':'high'],source=hull.geometry,idx=source.index.array,cls=decode(data.classes,Uint8Array);if(source.index.count/3!==data.triangles)return null;
 const mat=hull.material,proxy=mat.clone();proxy.visible=false;proxy.name='Unrendered source hull ray and hatch alignment reference';hull.material=proxy;
 const resource=software?null:reflectionMap(),mats=MAT_CLASSES.map(([name,metal,rough],i)=>{const m=mat.clone();m.name=name;m.color.copy(mat.color);m.metalness=mat.metalnessMap?(software?[.90,.70,.24,.08][i]:1):metal;m.roughness=mat.roughnessMap?(software?[.78,.88,.98,.70][i]:1):rough;m.envMap=resource;m.envMapIntensity=i===0?.85:i===1?.53:.40;m.userData.sourceMaterialClass=i;return m;});
 const counts=[0,0,0,0],groups=[];
 for(let c=0;c<4;c++){let indices=[],verts=[],lookup=new Map();const flush=()=>{if(!indices.length)return;const g=new T.BufferGeometry();for(const [k,a]of Object.entries(source.attributes)){const out=new a.array.constructor(verts.length*a.itemSize);for(let j=0;j<verts.length;j++)for(let q=0;q<a.itemSize;q++)out[j*a.itemSize+q]=a.array[verts[j]*a.itemSize+q];g.setAttribute(k,new T.BufferAttribute(out,a.itemSize,a.normalized));}g.setIndex(indices);g.computeBoundingSphere();const mesh=new T.Mesh(g,mats[c]);mesh.name='JazOone original source / '+MAT_CLASSES[c][0];mesh.castShadow=mesh.receiveShadow=true;hull.add(mesh);groups.push(mesh);indices=[];verts=[];lookup=new Map();};for(let i=0;i<cls.length;i++){if(cls[i]!==c)continue;if(verts.length>6500)flush();for(let j=0;j<3;j++){const k=idx[i*3+j];if(!lookup.has(k)){lookup.set(k,verts.length);verts.push(k);}indices.push(lookup.get(k));}counts[c]++;}flush();}
 const result={counts,groups,sourceTriangles:cls.length,resource};hull.userData.materialPartitions=result;root.userData.materialPartitions=result;return result;
}
function crewAccess(root,hull=null){
 const group=new T.Group(),metal=metalTemplate.clone(),dark=darkTemplate.clone(),bright=brightTemplate.clone(),amber=amberTemplate.clone();group.name='Original connected crew access and landing presentation';root.add(group);
 const choose=(x,z)=>{if(!hull)return [x*.68,1.75,z];root.updateMatrixWorld(true);const previous=hull.material.side;hull.material.side=T.DoubleSide;let hit;for(const factor of [1,.8,.65,.5,.3,0]){const r=new T.Raycaster(new T.Vector3(x*factor,-.5,z),new T.Vector3(0,1,0));hit=r.intersectObject(hull)[0];if(hit)break;}hull.material.side=previous;return hit?[hit.point.x,hit.point.y+.16,hit.point.z]:[x*.4,1.9,z];};
 for(const sx of [-1,1])for(const z of [-3.45,2.70]){const anchor=choose(sx*(z<0?1.55:.68),z),x=sx*(z<0?2.08:1.18);box(group,x,.12,z,.76,.20,.87,dark);brace(group,[x,.23,z],anchor,.16,metal);brace(group,[x,.23,z+.14],[anchor[0],anchor[1]-.18,anchor[2]+.18],.065,bright);box(group,anchor[0],anchor[1]-.05,anchor[2],.42,.26,.47,dark);}
 // The original model's exact cut hatch/stair module now supplies
 // all exterior access; this group contains only surface-anchored pads.
 return group;
}
export async function loadJazooneShip(software=false){
 const mat=new T.MeshStandardMaterial({color:0xd4d6d5,roughness:.67,metalness:.27,side:T.DoubleSide});let materialState='JazOone source geometry';
 const loadTextures=(async()=>{if(typeof Image==='undefined')return;
  const jobs=[import('../assets/models/jazoone-ship-albedo-v103.mjs').then(m=>tex(m.default,true)),import('../assets/models/jazoone-ship-normal-v097.mjs').then(m=>tex(m.default,false)),import('../assets/models/jazoone-ship-rough-v097.mjs').then(m=>tex(m.default,false)),import('../assets/models/jazoone-ship-metal-v097.mjs').then(m=>tex(m.default,false)),import('../assets/models/jazoone-ship-emissive-v103.mjs').then(m=>tex(m.default,true))];
  const maps=await Promise.allSettled(jobs);if(maps[0].status!=='fulfilled'){for(const x of maps.slice(1))if(x.status==='fulfilled')x.value.dispose();return;}
  mat.map=maps[0].value;mat.color.set(0xffffff);materialState='JazOone source albedo';
  if(maps.slice(1).every(x=>x.status==='fulfilled')){[mat.normalMap,mat.roughnessMap,mat.metalnessMap,mat.emissiveMap]=maps.slice(1).map(x=>x.value);mat.roughness=mat.metalness=1;mat.emissive.set(0xffffff);mat.emissiveIntensity=software?0:.4;mat.userData.jazooneSourceEmission=software ? .4 : 0;mat.normalScale.set(.62,.62);}else for(const x of maps.slice(1))if(x.status==='fulfilled')x.value.dispose();
  mat.needsUpdate=true;
 })();
 const [root]=await Promise.all([loadJazooneHullAccess({software,sourceMaterial:mat}),loadTextures]);root.name='Surveyor / actual source hull with folding access';const supports=crewAccess(root,root.userData.hullMesh);supports.name='Surface-anchored retractable fictional landing pads';root.userData.gear=supports;prepareSurveyorLandingFinish(supports,software);partitionJazooneMaterials(root,software);root.userData.materialState=materialState+' / source PBR metal, coating and dielectric partitions / integrated hinged source skin';root.userData.setAccess=(d,p)=>setJazooneAccess(root,d,p);root.userData.setGear=v=>{supports.visible=v>.015;supports.scale.y=Math.max(.02,v);supports.position.y=(1-v)*1.5;if(v>.015)requestSurveyorLandingWhenVisible(supports);};return root;
}
export function makeSurveyor124(software=false){
 const root=new T.Group();root.name='Surveyor / current source loading';root.userData.materialState='Awaiting JazOone original source';root.userData.sourcePending=true;
 root.userData.materialsReady=typeof Image==='undefined'?Promise.resolve(false):loadJazooneShip(software).then(ship=>{if(root.userData.disposed){clearScene(ship);return false;}root.add(ship);root.name=ship.name;root.userData.materialState=ship.userData.materialState;root.userData.sourceTriangles=ship.userData.sourceTriangles;root.userData.setAccess=ship.userData.setAccess;root.userData.setGear=ship.userData.setGear;root.userData.hullMesh=ship.userData.hullMesh;root.userData.materialPartitions=ship.userData.materialPartitions;root.userData.sourcePending=false;return true;}).catch(e=>{root.userData.materialState='Current source unavailable';root.userData.sourceError=String(e?.message||e);return false;});
 return root;
}

export const makeSurveyor103=makeSurveyor124;
