import * as T from '../vendor/three/three.module.min.js';
// Visual-only reference geometry. The game already supplies a representative
// local solar direction; use the mean orbital scale, never a dated ephemeris.
const radiusKm=695700,meanDistanceKm=57909000,angularRadiusRad=Math.asin(radiusKm/meanDistanceKm);
export const MERCURY_SOLAR_REFERENCE=Object.freeze({radiusKm,meanDistanceKm,angularRadiusRad,
 label:'Black, effectively airless sky; Sun disk uses the representative mean-distance angular diameter (about 1.38°), not dated illumination.',
 sources:Object.freeze(['https://nssdc.gsfc.nasa.gov/planetary/factsheet/mercuryfact.html','https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html'])});
const SEGMENTS=48,disc=Array.from({length:SEGMENTS},(_,i)=>{const a=i/SEGMENTS*Math.PI*2;return [Math.cos(a),Math.sin(a)];});
const tangentRadius=Math.tan(angularRadiusRad),worldUp=new T.Vector3(0,1,0);
// Clip the small visual disk to the same representative flat local horizon.
// Its far depth remains available to actual measured terrain occlusion.
function setDiskCut(record,cut){
 if(record.cut===cut)return;record.cut=cut;
 const polygon=[];
 for(let i=0;i<disc.length;i++){
  const a=disc[i],b=disc[(i+1)%disc.length],inside=a[1]>=cut,there=b[1]>=cut;
  if(inside)polygon.push(a);
  if(inside!==there){const t=(cut-a[1])/(b[1]-a[1]);polygon.push([a[0]+(b[0]-a[0])*t,cut]);}
 }
 const position=record.mesh.geometry.attributes.position,values=position.array;
 // Native software reads the whole attribute, not drawRange. Zero the
 // unneeded tail (degenerate triangles) so both renderers agree.
 values.fill(0);let at=0;
 for(let i=1;i+1<polygon.length;i++)for(const p of [polygon[0],polygon[i],polygon[i+1]]){values[at++]=p[0];values[at++]=p[1];values[at++]=0;}
 position.needsUpdate=true;record.mesh.geometry.setDrawRange(0,at/3);
}
export function attachMercurySolarDisk(v){
 if(v?.id!=='mercury'||!v.scene?.userData?.sky||v.mercurySolarDisk)return false;
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(SEGMENTS*9),3).setUsage(T.DynamicDrawUsage));
 geometry.boundingSphere=new T.Sphere(new T.Vector3(),1);
 const material=new T.MeshBasicMaterial({color:0xffffff,side:T.FrontSide,depthTest:true,depthWrite:false,fog:false,toneMapped:false});
 const mesh=new T.Mesh(geometry,material);mesh.name='Mercury · representative angular solar disk';mesh.visible=false;mesh.renderOrder=-1400;mesh.userData.solarReference=MERCURY_SOLAR_REFERENCE;
 const record={mesh,cut:null,eye:new T.Vector3(),right:new T.Vector3(),up:new T.Vector3(),normal:new T.Vector3(),basis:new T.Matrix4()};
 v.mercurySolarDisk=record;v.scene.userData.sky.vacuum=true;v.scene.userData.mercurySolarReference=MERCURY_SOLAR_REFERENCE;v.scene.add(mesh);setDiskCut(record,-1);return true;
}
export function frameMercurySolarDisk(v,camera){
 const record=v?.mercurySolarDisk,d=v?.sunDirection;if(!record)return false;
 const {mesh,eye,right,up,normal,basis}=record;
 if(!camera||!d?.isVector3||!Number.isFinite(d.x+d.y+d.z)||!Number.isFinite(camera.far)||camera.far<=camera.near){mesh.visible=false;return false;}
 const horizontal=Math.hypot(d.x,d.z),cut=horizontal>1e-9?-d.y/(tangentRadius*horizontal):(d.y>0?-Infinity:Infinity);
 mesh.visible=cut<1;if(!mesh.visible)return false;
 setDiskCut(record,Math.max(-1,cut));
 // Billboard is oriented in world geometry, not a screen overlay; actual
 // camera projection fixes angular extent and normal depth tests hide terrain.
 camera.getWorldPosition(eye);const distance=camera.far*.9;
 mesh.position.copy(eye).addScaledVector(d,distance);mesh.scale.setScalar(distance*tangentRadius);
 right.crossVectors(d,worldUp);if(right.lengthSq()<1e-12)right.set(1,0,0);else right.normalize();
 normal.copy(d).negate();up.crossVectors(normal,right).normalize();mesh.quaternion.setFromRotationMatrix(basis.makeBasis(right,up,normal));
 mesh.updateMatrixWorld(true);return true;
}
