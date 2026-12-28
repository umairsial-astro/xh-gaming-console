import {bridgePilotMount} from './astra-bridge-forward-v222.mjs';
import * as T from '../vendor/three/three.module.min.js';
// User-uploaded Spaceship_Cockpit__Seat.usdz, exact
// 0/CockpitSecondaryPanels.001_baseColor.jpg, source SHA256
// 43dce8024545d738e53c8c076986258a7d5ac0e80f415fdba250f1191da6cbc5.
// 512px compatibility derivative: actual original grayscale panel art,
// never a generated dashboard, no geometry, interaction or lighting change.
const name='seat_CockpitSecondaryPanels_001',url=new URL('../assets/carrier/cockpit-secondary-panels-source-v208.jpg',import.meta.url),pivot=[12.699972152709961,.8236923217773438,-1.6011273860931396];
function fingerprint(arrays){let h=2166136261;for(const a of arrays)for(const x of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))h=Math.imul(h^x,16777619)>>>0;return h;}
export function prepareCockpitPanelDetail(deck){
 const s=deck?.userData?.astra,control=s?.loaded.get('control');if(!s?.software||s.hallSourceDetail||s.lod!=='low'||!control||deck.userData.cockpitPanelDetail)return false;
 const o=(bridgePilotMount(control)||control).children.find(m=>m.isMesh&&m.material?.name===name),g=o?.geometry,a=g?.attributes;if(!o||!a?.position||!a.normal||!a.uv||a.position.count!==232||g.index?.count!==438||o.position.toArray().some((x,i)=>Math.abs(x-pivot[i])>1e-9)||fingerprint([a.position.array,a.normal.array,a.uv.array,g.index.array])!==0x1e31c818||o.material.map)return false;
 deck.userData.cockpitPanelDetail={mesh:o,material:o.material,status:'deferred',retryAt:0,pending:null,map:null,disposed:false};return true;
}
function load(){return new Promise((ok,fail)=>new T.TextureLoader().load(url.href,ok,undefined,fail));}
export function requestCockpitPanelDetail(deck,{clock=performance.now(),loadTexture=load}={}){
 const s=deck?.userData?.astra,r=deck?.userData?.cockpitPanelDetail;if(!r||s?.disposed||r.disposed)return Promise.resolve(false);if(r.map)return Promise.resolve(true);if(r.pending)return r.pending;if(clock<r.retryAt)return Promise.resolve(false);
 r.status='loading';let pending;pending=Promise.resolve().then(loadTexture).then(map=>{
  if(r.disposed||s.disposed||r.mesh.material!==r.material){map?.dispose();return false;}
  if(!map?.isTexture||map.image?.width!==512||map.image?.height!==512){map?.dispose();throw Error('Original compatibility panel texture dimensions mismatch');}
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;map.needsUpdate=true;r.material.map=map;r.material.color.set(0xffffff);r.material.needsUpdate=true;r.map=map;r.status='ready';return true;
 }).catch(()=>{if(!r.disposed&&!s.disposed){r.status='unavailable';r.retryAt=performance.now()+10000;}return false;}).finally(()=>{if(r.pending===pending)r.pending=null;});r.pending=pending;return pending;
}
// Presentation-only optional request after a completed game draw. Fresh
// spawn/source readiness and hidden/paused scenes never request this image.
export function requestCockpitPanelWhenVisible(world,deck,{near=false,clock=performance.now(),loadTexture=load}={}){
 const r=deck?.userData?.cockpitPanelDetail;
 if(!near||!world||world.disposed||world._inputLoading||world.overlay||globalThis.document?.hidden||!(world.stage?.lastDrawAt>0)||!r||r.map||r.pending||clock<r.retryAt)return false;
 requestCockpitPanelDetail(deck,{clock,loadTexture});return true;
}
export function releaseCockpitPanelDetail(deck){const r=deck?.userData?.cockpitPanelDetail;if(!r||r.disposed)return;r.disposed=true;if(r.map){if(r.material.map===r.map)r.material.map=null;r.map.dispose();r.map=null;}r.status='released';}
