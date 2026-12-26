import * as T from '../vendor/three/three.module.min.js';
import {radialFromGeo} from './mars-geodesic-flight-v133.mjs';
export const SKY_CATALOGUE=Object.freeze({count:2865,mobileCount:1141,credit:'HYG v4.1 / David Nash, Astronexus · CC BY-SA 4.0 · J2000 catalog positions, fictional orientation epoch',source:'https://github.com/astronexus/HYG-Database/tree/3bf37f4b2d5460e1278286320d1d62fab9b493c1/hyg',license:'https://creativecommons.org/licenses/by-sa/4.0/'});
const R=Math.PI/180,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),wrap=(x,n)=>((x%n)+n)%n;
const vec=(ra,dec)=>new T.Vector3(Math.cos(dec)*Math.cos(ra),Math.cos(dec)*Math.sin(ra),Math.sin(dec));
export const STELLAR_ROTATION=Object.freeze({mars:Object.freeze({poleRaDeg:317.68143,poleDecDeg:52.8865,periodSeconds:24.6229*3600,epochLonDeg:137.40000945,epochHour:10.5}),moon:Object.freeze({poleRaDeg:269.9949,poleDecDeg:66.5392,periodSeconds:655.720*3600,epochLonDeg:23.4729395957,epochHour:16.3})});
// Nominal Mars pole from NASA/JPL NAIF IAU_MARS documentation; sidereal periods
// NASA NSSDC planetary factsheets. Approximate fictional epoch orientation,
// ignoring polar precession/nutation/libration and stellar proper motion.
function planetAxes(body){const spec=STELLAR_ROTATION[body]||STELLAR_ROTATION.mars,pole=vec(spec.poleRaDeg*R,spec.poleDecDeg*R),x=new T.Vector3().crossVectors(new T.Vector3(0,0,1),pole).normalize(),y=new T.Vector3().crossVectors(pole,x).normalize(),orbitalPole=vec(270*R,(90-23.4393)*R),vernal=new T.Vector3().crossVectors(pole,orbitalPole).normalize();
 const solar=vernal.clone().applyAxisAngle(orbitalPole,body==='moon'?0:16.6*R),solarAngle=Math.atan2(solar.dot(y),solar.dot(x)),phase=solarAngle+(spec.epochHour-12)*15*R-spec.epochLonDeg*R;return{spec,pole,x,y,phase};}
const axes={mars:planetAxes('mars'),moon:planetAxes('moon')};
export function catalogueOrientation(body,seconds,context){const a=axes[body]||axes.mars,lat=clamp(Number(context?.latitudeDeg)||0,-90,90)*R,lon=(Number(context?.longitudeDeg)||0)*R,t=a.phase+wrap(Number(seconds)||0,a.spec.periodSeconds)/a.spec.periodSeconds*Math.PI*2+lon;
 const equator=a.x.clone().multiplyScalar(Math.cos(t)).addScaledVector(a.y,Math.sin(t)),E=a.x.clone().multiplyScalar(-Math.sin(t)).addScaledVector(a.y,Math.cos(t)),U=equator.clone().multiplyScalar(Math.cos(lat)).addScaledVector(a.pole,Math.sin(lat)),S=equator.clone().multiplyScalar(Math.sin(lat)).addScaledVector(a.pole,-Math.cos(lat));
 let e=E,u=U,s=S;
 if(body==='mars'&&context?.basis){const b=context.basis,gE=radialFromGeo(0,context.longitudeDeg+.001).sub(radialFromGeo(0,context.longitudeDeg-.001));gE.addScaledVector(b.radial,-gE.dot(b.radial)).normalize();const gS=new T.Vector3().crossVectors(gE,b.radial).normalize(),to=v=>E.clone().multiplyScalar(v.dot(gE)).addScaledVector(U,v.dot(b.radial)).addScaledVector(S,v.dot(gS)).normalize();e=to(b.east);u=to(b.radial);s=to(b.south);}
 const matrix=new T.Matrix4().set(e.x,e.y,e.z,0,u.x,u.y,u.z,0,s.x,s.y,s.z,0,0,0,0,1);return new T.Quaternion().setFromRotationMatrix(matrix).normalize();}
export function starICRS(row){return vec(row[3]*15*R,row[4]*R);}
export function starStyle(mag,bv){const color=new T.Color(),x=Number.isFinite(bv)?bv:.60; // Display-only B−V palette, not calibrated photometry.
 if(x<.4)color.set(0xadcfff).lerp(new T.Color(0xffffff),clamp((x+.35)/.75,0,1));else color.set(0xffffff).lerp(new T.Color(0xffb785),clamp((x-.4)/1.8,0,1));
 const flux=10**(-.4*(mag+1.44)),perceived=clamp(Math.pow(flux,.23),.095,1),radius=clamp(.00055+perceived*.00075,.00055,.0013);return{color:color.multiplyScalar(.36+.64*perceived),radius};}
export function buildCatalogueMesh(rows,{mobile=false}={}){const p=[],c=[],directions=[];for(const row of rows){if(!Array.isArray(row)||!Number.isFinite(row[3]+row[4]+row[5])||row[5]>(mobile?4.7:5.5))continue;const v=starICRS(row),{color,radius}=starStyle(row[5],row[6]),r=radius*(mobile?1.35:1),a=new T.Vector3().crossVectors(v,new T.Vector3(0,0,1));if(a.lengthSq()<.01)a.set(1,0,0);a.normalize();const b=new T.Vector3().crossVectors(v,a).normalize();directions.push(v);for(const [x,y] of [[.88,-.50],[-.88,-.50],[0,1]]){const q=v.clone().addScaledVector(a,r*x).addScaledVector(b,r*y);p.push(...q.toArray());c.push(color.r,color.g,color.b);}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeBoundingSphere();const index=new T.BufferAttribute(Uint16Array.from({length:directions.length*3},(_,i)=>i),1).setUsage(T.DynamicDrawUsage);g.setIndex(index);const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,fog:false,toneMapped:false}));mesh.name='HYG v4.1 measured catalogue sky';mesh.frustumCulled=false;mesh.renderOrder=-10;mesh.userData.catalogue=SKY_CATALOGUE;return{mesh,directions,lastQ:null,lastUpper:null,selection:new Uint16Array(directions.length*3),scratchDirection:new T.Vector3()};}
let dataPromise=null;
export function loadSkyCatalogue(fetchImpl=globalThis.fetch){if(dataPromise)return dataPromise;dataPromise=Promise.resolve().then(async()=>{const r=await fetchImpl(new URL('../assets/sky-catalog/hyg-v41-bright-5p5.json',import.meta.url).href);if(!r.ok)throw Error('HYG catalogue unavailable');const rows=await r.json();if(!Array.isArray(rows)||rows.length!==SKY_CATALOGUE.count||rows.some(x=>x.length!==7||!Number.isFinite(x[3]+x[4]+x[5])||x[3]<0||x[3]>=24||Math.abs(x[4])>90||x[5]>5.5))throw Error('Invalid HYG catalogue');return rows;}).catch(e=>{dataPromise=null;throw e;});return dataPromise;}
export function releaseCatalogueSky(scene){const r=scene?.userData?.catalogueSky;if(!r)return;r.disposed=true;if(r.asset){r.asset.mesh.removeFromParent();r.asset.mesh.geometry.dispose();r.asset.mesh.material.dispose();}delete scene.userData.catalogueSky;delete scene.userData.nightSkySource;}
export function updateCatalogueSky(scene,camera,{body='mars',seconds=0,context,visibility=0,upperOnly=true,mobile=true,sceneRadius=null,orientation=null,fetchImpl=globalThis.fetch}={}){
 if(!scene||!camera)return;let r=scene.userData.catalogueSky;const visible=clamp(Number(visibility)||0,0,1);if(!r&&visible>.015){r={disposed:false,asset:null,error:null,pending:null,retryAt:0};scene.userData.catalogueSky=r;}
 if(!r)return;
 const args={body,seconds,context,visibility:visible,upperOnly,mobile,sceneRadius,orientation};
 r.args=args;r.camera=camera;
 if(!r.asset&&visible>.015&&!r.pending&&performance.now()>=r.retryAt){scene.userData.nightSkySource='HYG catalogue loading';r.pending=loadSkyCatalogue(fetchImpl).then(rows=>{if(r.disposed||scene.userData.catalogueSky!==r||!scene.children.length)return;r.asset=buildCatalogueMesh(rows,{mobile});scene.add(r.asset.mesh);scene.userData.nightSkySource=SKY_CATALOGUE.credit;apply(r);}).catch(e=>{if(!r.disposed){r.error=e.message;r.retryAt=performance.now()+15000;scene.userData.nightSkySource='HYG catalogue unavailable; no fabricated stars displayed';}}).finally(()=>{r.pending=null;});}
 if(r.asset)apply(r);return r;
}
function apply(r){const {mesh,directions}=r.asset,{body,seconds,context,visibility,upperOnly,sceneRadius,orientation}=r.args,camera=r.camera,q=orientation??catalogueOrientation(body,seconds,context);const pos=camera.getWorldPosition?camera.getWorldPosition(new T.Vector3()):camera.position;mesh.position.copy(pos);const far=Math.max(10,Number(camera.far)||6000),scale=camera.getWorldScale?camera.getWorldScale(new T.Vector3()).x:1;mesh.scale.setScalar(Number.isFinite(sceneRadius)?sceneRadius:far*.92*Math.abs(scale||1));mesh.quaternion.copy(q);mesh.material.opacity=visibility;mesh.visible=visibility>.015;
 const a=r.asset,orientationChanged=upperOnly&&(!a.lastQ||1-Math.abs(q.dot(a.lastQ))>1e-8);
 // Full-sphere membership is independent of time/camera orientation. Keep
 // existing brightness/LOD policy, horizon threshold and source coordinates.
 if(!a.lastQ||orientationChanged||a.lastUpper!==upperOnly){
  const indices=a.selection,v=a.scratchDirection,index=mesh.geometry.index;let count=0;
  for(let i=0;i<directions.length;i++){if(upperOnly&&v.copy(directions[i]).applyQuaternion(q).y<.002)continue;indices[count++]=i*3;indices[count++]=i*3+1;indices[count++]=i*3+2;}
  let first=0;while(first<count&&first<index.count&&indices[first]===index.array[first])first++;
  if(first<count){index.array.set(indices.subarray(first,count),first);index.clearUpdateRanges();index.addUpdateRange(0,count);index.needsUpdate=true;}
  index.count=count;mesh.geometry.setDrawRange(0,count);
  if(a.lastQ)a.lastQ.copy(q);else a.lastQ=q.clone();a.lastUpper=upperOnly;
 }mesh.updateMatrixWorld(true);}

// J2000 equatorial north maps to +Y, RA 0 to +X, RA 6h to -Z.
export const inertialCatalogueOrientation=()=>new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2);
// Reuse previously computed physical frame while moving only camera origin.
export function recenterCatalogueSky(scene,camera){const r=scene?.userData?.catalogueSky;if(!r)return;r.camera=camera;if(r.asset)apply(r);return r;}
