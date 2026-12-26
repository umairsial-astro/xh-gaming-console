import * as T from '../vendor/three/three.module.min.js';
import {shortenCarrierCamera} from './carrier-art-v124-dock.mjs';
const S=.001, ray=new T.Raycaster(),cache=new WeakMap();
function obstacles(root){let list=cache.get(root);if(!list){list=[];root.traverse(o=>{if(o.isMesh&&o.geometry?.attributes.position&&!o.material?.transparent&&!o.material?.userData?.astraGlass)list.push(o);});cache.set(root,list);}return list;}
export function sourceHit(root,from,to){if(!root)return null;const d=to.clone().sub(from),len=d.length();if(len<1e-8)return null;root.updateWorldMatrix(true,true);ray.set(from,d.multiplyScalar(1/len));ray.near=.000001;ray.far=len;return ray.intersectObjects(obstacles(root),false)[0]||null;}
export function clearApproachCamera(root,camera,anchor=new T.Vector3(0,.0028,0)){
 if(!root||!camera)return false;const intended=camera.position.clone(),hit=sourceHit(root,anchor,intended);if(!hit)return false;
 const dir=intended.clone().sub(anchor).normalize(),distance=Math.max(.003,hit.distance-.0007);
 // Near walls use a clear orbit candidate rather than clipping inside the ship.
 let best=hit.distance>.0037?anchor.clone().addScaledVector(dir,distance):null;
 if(!best){const span=intended.distanceTo(anchor);for(const angle of [Math.PI/3,-Math.PI/3,Math.PI/2,-Math.PI/2,Math.PI]){let v=dir.clone().applyAxisAngle(new T.Vector3(0,1,0),angle);let p=anchor.clone().addScaledVector(v,span);if(!sourceHit(root,anchor,p)){best=p;break;}}}
 if(!best)return false;camera.position.copy(best);camera.lookAt(anchor);camera.updateMatrixWorld(true);return true;
}
export function seatedCabinCamera(view,camera,actor){const cabin=view?.cabin;if(!cabin||camera.parent!==cabin||!actor)return null;const anchor=actor.position.clone().add(new T.Vector3(0,.86,.46)),aw=cabin.localToWorld(anchor.clone()),candidates=[[.75,1.56,-3.95],[.67,1.55,-2.1],[-.68,1.55,-2.12],[.70,1.7,-2.5],[-.70,1.7,-2.5]];let best=null;
 for(const candidate of candidates){const p=new T.Vector3(...candidate),pw=cabin.localToWorld(p.clone()),clipped=shortenCarrierCamera([cabin],aw,pw,.14,[actor,camera]),clear=clipped.distanceTo(pw)<.03;if(!clear)continue;best=p;break;}
 if(!best)return null;camera.position.copy(best);camera.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(best,anchor,new T.Vector3(0,1,0)));camera.updateMatrixWorld(true);return best;
}
