import * as T from '../vendor/three/three.module.min.js';
// Existing independently licensed seat cap surfaces, animated only in the
// fictional active-pilot visual clone. No actual hardware design or control
// function inferred from the source; the original carrier walk mesh is shared
// and immutable. The fixed authored base remains in place.
const CAP='seat_Material_018',BASE='seat_Material_021',clamp=(n)=>Math.max(-1,Math.min(1,Number(n)||0));
function boxesFor(group,name){const box=[new T.Box3(),new T.Box3()],v=new T.Vector3();for(const o of group.children){if(!o.isMesh||o.material?.name!==name)continue;o.updateMatrix();const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrix);box[v.x<12.7?0:1].expandByPoint(v);}}return box;}
export function installAstraBridgeControls(control){
 if(!control)return null;if(control.userData.bridgeControlMotion)return control.userData.bridgeControlMotion;
 const caps=boxesFor(control,CAP),bases=boxesFor(control,BASE);if([...caps,...bases].some(b=>b.isEmpty()))return null;
 const plans=[],v=new T.Vector3();let sourceTriangles=0;
 for(const o of control.children){if(!o.isMesh||o.material?.name!==CAP)continue;const p=o.geometry.attributes.position,idx=o.geometry.index?.array;if(!idx||idx.length%3)return null;o.updateMatrix();const sides=[[],[]];
  for(let i=0;i<idx.length;i+=3){const side=[idx[i],idx[i+1],idx[i+2]].map(k=>v.fromBufferAttribute(p,k).applyMatrix4(o.matrix).x<12.7?0:1);
   if(!side.every(j=>j===side[0]))return null;sides[side[0]].push(idx[i],idx[i+1],idx[i+2]);}
  sourceTriangles+=idx.length/3;plans.push({o,sides});
 }
 if(!sourceTriangles)return null;
 const pivots=bases.map((b,i)=>{const pivot=new T.Group();pivot.name='Astra original source grip cap visual pivot '+i;pivot.position.copy(b.getCenter(new T.Vector3()));control.add(pivot);return{pivot,neutralCenter:caps[i].getCenter(new T.Vector3()),baseBounds:b,capBounds:caps[i],pitch:0,roll:0};});
 const owned=[];
 for(const {o,sides} of plans){const split=sides.every(s=>s.length);o.removeFromParent();for(let i=0;i<2;i++){if(!sides[i].length)continue;let mesh=o;
   if(split){const g=o.geometry.clone();g.setIndex(new T.BufferAttribute(new o.geometry.index.array.constructor(sides[i]),1));g.computeBoundingBox();g.computeBoundingSphere();owned.push(g);mesh=new T.Mesh(g,o.material);mesh.name=o.name;mesh.position.copy(o.position);mesh.quaternion.copy(o.quaternion);mesh.scale.copy(o.scale);mesh.castShadow=o.castShadow;mesh.receiveShadow=o.receiveShadow;mesh.visible=o.visible;}
   mesh.position.sub(pivots[i].pivot.position);pivots[i].pivot.add(mesh);
 }}
 const rec={pivots,owned,sourceTriangles};control.userData.bridgeControlMotion=rec;control.updateWorldMatrix(true,true);return rec;
}
export function poseAstraBridgeControls(control,input={},dt=.033,{updateMatrices=true}={}){const rec=installAstraBridgeControls(control);if(!rec)return null;const forward=clamp(input.forward),right=clamp(input.right),thrust=Number(!!(input.jump||input.sprint)),d=Math.max(.001,Math.min(.10,Number(dt)||.033)),k=1-Math.exp(-d*15);
 for(let i=0;i<2;i++){const p=rec.pivots[i],pitch=i===0?forward*.27:thrust*.29+forward*.055,roll=-right*(i===0?.24:.20);p.pitch+=(pitch-p.pitch)*k;p.roll+=(roll-p.roll)*k;p.pivot.rotation.set(p.pitch,0,p.roll,'YXZ');}
 if(updateMatrices)control.updateWorldMatrix(true,true);return rec;
}
export function astraBridgeAnimatedGripFrames(control){const rec=control?.userData.bridgeControlMotion;if(!rec)return null;return rec.pivots.map(({pivot,neutralCenter},i)=>{const q=pivot.quaternion.clone(),center=neutralCenter.clone().sub(pivot.position).applyQuaternion(q).add(pivot.position);return{center,q,up:new T.Vector3(0,1,0).applyQuaternion(q),outward:new T.Vector3(i===0?-1:1,0,0).applyQuaternion(q),forward:new T.Vector3(0,0,1).applyQuaternion(q)};});}
export function resetAstraBridgeControls(control){const rec=control?.userData.bridgeControlMotion;if(!rec)return;for(const p of rec.pivots){p.pitch=p.roll=0;p.pivot.rotation.set(0,0,0);}control.updateWorldMatrix(true,true);}
export function releaseAstraBridgeControls(control){const rec=control?.userData.bridgeControlMotion;if(!rec)return;for(const g of rec.owned)g.dispose();delete control.userData.bridgeControlMotion;}
