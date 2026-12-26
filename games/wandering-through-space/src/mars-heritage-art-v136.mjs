import * as T from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three-loader/GLTFLoader.js';
import {groundFrameRevision} from './mars-ground-frame-v134.mjs';
import {clearScene} from './render-stage-v051.mjs';
import {HERITAGE_SITES,projectHeritage,exhibitClear,setExhibitActive} from './mars-heritage-state-v136.mjs';
const SRC='../assets/heritage/Curiosity-VTAD-browser.glb',LOAD=160,UNLOAD=260;
export async function loadCuriosityHeritage({fetchImpl=globalThis.fetch}={}){const response=await fetchImpl(new URL(SRC,import.meta.url).href);if(!response.ok)throw Error('NASA source exhibit unavailable');const gltf=await new GLTFLoader().parseAsync(await response.arrayBuffer(),'');const root=new T.Group();root.name='NASA VTAD Curiosity · historical display, not live spacecraft';root.add(gltf.scene);root.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(root),size=bb.getSize(new T.Vector3()),center=bb.getCenter(new T.Vector3());
 if(Math.abs(size.x-2.781807)>.02||Math.abs(size.y-2.215167)>.02||Math.abs(size.z-3.944692)>.02){clearScene(root);throw Error('Unexpected NASA source model shape');}
 // Original scale (metres), center up at physical wheel-contact datum.
 gltf.scene.position.sub(new T.Vector3(center.x,bb.min.y,center.z));let tris=0;root.traverse(o=>{if(o.isMesh){tris+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;o.castShadow=o.receiveShadow=true;}});
 if(tris!==51305){clearScene(root);throw Error('Unexpected NASA source model topology');}root.userData.heritage={source:'NASA VTAD',triangles:tris,dimensionsM:size.toArray(),historical:true};return root;}
export function fitHeritage(root,site,height){const x=site.x,z=site.z,dx=(height(x+1,z)-height(x-1,z))/2,dz=(height(x,z+1)-height(x,z-1))/2;root.position.set(x,height(x,z),z);root.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-dx,1,-dz).normalize());return root;}
export function releaseHeritage(world){const rec=world._heritageModel;if(!rec)return;rec.disposed=true;if(rec.root){rec.root.removeFromParent();clearScene(rec.root);}setExhibitActive(world.m,false);world._heritageModel=null;}
export function updateHeritage(world,height){const m=world.m,p=m.player.positionM,s=projectHeritage(HERITAGE_SITES[0]);if(!p||!world.scene)return;const d=Math.hypot(p[0]-s.x,p[2]-s.z);const eligible=!m.spaceTravel&&!m.surface?.interior&&(!m.surface?.flight?.piloting||m.surface.flight.altitudeM<100);
 const revision=groundFrameRevision();let rec=world._heritageModel;
 if(rec&&rec.revision!==revision){releaseHeritage(world);rec=null;}
 if(!eligible||d>UNLOAD){if(rec)releaseHeritage(world);return;}
 if(!rec&&d<LOAD){rec=world._heritageModel={root:null,pending:null,retryAt:0,disposed:false,revision};}
 if(!rec)return;
 if(!rec.root&&!rec.pending&&d<LOAD&&performance.now()>=rec.retryAt&&exhibitClear(m,s)){
  rec.pending=loadCuriosityHeritage().then(root=>{const current=projectHeritage(HERITAGE_SITES[0]),pNow=m.player.positionM,stillEligible=!m.spaceTravel&&!m.surface?.interior&&(!m.surface?.flight?.piloting||m.surface.flight.altitudeM<100);
   if(rec.disposed||world.disposed||world._heritageModel!==rec||rec.revision!==groundFrameRevision()||!stillEligible||!pNow||Math.hypot(pNow[0]-current.x,pNow[2]-current.z)>UNLOAD){clearScene(root);if(world._heritageModel===rec)releaseHeritage(world);return;}
   rec.root=fitHeritage(root,current,height);world.scene.add(root);root.visible=exhibitClear(m,current);setExhibitActive(m,root.visible);world.stage.host.dataset.heritageExhibit='NASA VTAD actual source / historical display';}).catch(()=>{if(rec.disposed||world.disposed||world._heritageModel!==rec)return;rec.retryAt=performance.now()+10000;world.stage.host.dataset.heritageExhibit='source unavailable / historical coordinates retained';}).finally(()=>{rec.pending=null;});
 }
 if(rec.root){rec.root.visible=exhibitClear(m,s);setExhibitActive(m,rec.root.visible);}
}
