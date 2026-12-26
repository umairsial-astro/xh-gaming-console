import * as T from '../vendor/three/three.module.min.js';
import {loadMarsTile,meshMarsTile} from './planet-site-source-v121.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// Local source-only scientific viewer: true relative metre geometry, source
// grayscale imagery, not a walking/landing or photoreal scene reconstruction.
export function makeSiteDetail({software=false,loadTile=loadMarsTile}={}){
 let tile=null,mesh=null,pending=null,body=null,failed=null,controller=null,generation=0,disposed=false;
 const scene=new T.Scene(),black=new T.Color(0x010203),sunDir=new T.Vector3(-.65,.55,.45).normalize();
 scene.background=black;scene.userData.sunDirection=sunDir;scene.userData.sky={zenith:black,horizon:black,ground:black,day:1,direction:sunDir.clone()};
 const sun=new T.DirectionalLight(0xfff1df,2.1);sun.position.copy(sunDir).multiplyScalar(500);scene.add(sun,new T.AmbientLight(0xb9c1d0,.15));
 function clear(){generation++;controller?.abort();controller=null;pending=null;if(mesh){scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();mesh=null;}tile?.dispose?.();tile=null;body=null;failed=null;}
 return {scene,get ready(){return !!tile;},get error(){return failed;},get tile(){return tile;},
  prepare(id){
   if(disposed||!['mars','moon'].includes(id))return Promise.resolve(null);
   if(body===id&&(pending||tile))return pending||Promise.resolve(tile);
   clear();body=id;const token=generation;controller=new AbortController();
   pending=loadTile(id==='moon'?'moon':'local',{signal:controller.signal}).then(value=>{
    if(disposed||token!==generation){value?.dispose?.();return null;}if(!value)throw Error('Local source tile unavailable');
    tile=value;mesh=meshMarsTile(value,{segments:software?64:112});mesh.name=value.meta.name+' · source data preview';scene.add(mesh);
    // No air/wind or blue sky on Moon. Mars palette illustrative only.
    const zenith=new T.Color(id==='mars'?0x695044:0x010203),horizon=new T.Color(id==='mars'?0x9f775c:0x010203),ground=new T.Color(id==='mars'?0x68503c:0x010203);
    scene.background=zenith;Object.assign(scene.userData.sky,{zenith,horizon,ground});return value;
   }).catch(e=>{if(!disposed&&token===generation)failed=e.message||'Local source tile unavailable';return null;}).finally(()=>{if(token===generation)pending=null;});
   return pending;
  },
  clear,dispose(){if(disposed)return;disposed=true;clear();scene.clear();},
  frame(camera,m,progress){
   if(!tile||!camera)return false;
   const n=tile.meta.extentM,fit=Math.max(1,1/Math.max(.25,camera.aspect||1)),p=clamp(progress,0,1),ease=p*p*(3-2*p),dist=n*(.95+.30*(1-ease))*fit;
   const yaw=m.planetExpedition.lookYaw*.3,climb=(.60+clamp(m.planetExpedition.lookPitch*.14,-.15,.15))*dist,offset=(.44-clamp(m.planetExpedition.lookPitch*.08,-.10,.10))*dist;
   camera.position.set(Math.sin(yaw)*offset-n*.08,climb,-Math.cos(yaw)*offset);
   camera.up.set(0,1,0);camera.lookAt(0,tile.heightAt(0,0)||0,0);camera.near=.2;camera.far=n*8;camera.fov=52;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);return true;
  }};
}
