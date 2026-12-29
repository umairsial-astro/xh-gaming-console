import test from 'node:test';
import assert from 'node:assert/strict';
import '../qa/node-gltf-shim.mjs';
import {fetchLocal} from '../qa/node-gltf-shim.mjs';
globalThis.fetch=fetchLocal;
import * as T from '../vendor/three/three.module.min.js';
import {loadAstraCarrierDeck,disposeAstraCarrierDeck} from '../src/astra-original-carrier-v116.mjs';
import {createAstraPilotVisual,showPilotSections,releaseAstraPilotVisual} from '../src/astra-pilot-art-v127.mjs';

// The apparent dark horizontal recess is existing opaque authored body art,
// not a hole through the ship. Audit the actual visible compact source only;
// hidden circular source holders, transparent glazing, distant wing pods,
// decorative streaks and both parked craft cannot satisfy this check.
for(const software of [true,false])test((software?'low':'high')+' actual garage upper recess backed by opaque original exterior; optical and rear openings retained',async()=>{
 const deck=await loadAstraCarrierDeck({software,replacementShell:true,sections:['shell','control','garage','transit','dock','crew']});
 const cam=new T.PerspectiveCamera(62,1.5,.00005,100),rec=createAstraPilotVisual({_carrierView:{deck},software,camera:cam});
 try{
  showPilotSections(rec,true);rec.root.updateMatrixWorld(true);
  const compact=rec.root.getObjectByName('Astra compact central lower visual enclosure'),upper=rec.root.getObjectByName('Astra continuous crew enclosure visual'),garage=rec.groups.find(g=>g.id==='garage').o,dock=rec.groups.find(g=>g.id==='dock').o;
  const meshes=[];for(const r of [compact,upper,garage,dock])r.traverseVisible(o=>{if(o.isMesh&&o.material?.visible&&!o.material.transparent&&!o.material.userData?.astraGlass)meshes.push(o);});
  assert(meshes.length>0);const ray=new T.Raycaster(),side=new T.Vector3(0,0,-1);
  let count=0,recess=0,innerBand=0;
  for(let i=0;i<41;i++)for(let j=0;j<21;j++){
   const x=-35.25+i*.25,y=3.15+j*.10;ray.set(new T.Vector3(x*.001,y*.001,.06),side);const h=ray.intersectObjects(meshes,false)[0];
   assert(h,'sky-through seam at '+[x,y]);count++;if(h.point.z<.008){recess++;if(h.object.name==='Central keel contrasting edge bands')innerBand++;}
  }
  assert.equal(count,861);assert.equal(recess,432);assert.equal(innerBand,426);
  // Near the garage window, original glass remains the first visible layer
  // at its existing optical height; the dark recessed band is above it.
  const withGlass=[];garage.traverseVisible(o=>{if(o.isMesh&&o.material?.visible)withGlass.push(o);});
  for(const x of [-33,-30,-28]){
   ray.set(new T.Vector3(x*.001,.00165,.025),side);const h=ray.intersectObjects(withGlass,false)[0];assert.equal(h.object.material.name,'glass');assert(h.object.material.transparent);assert(Math.abs(h.point.z-.011285)<.00001);
  }
  // Original surrounding art must never be used as a blank closure of the
  // independent rear docking/garage mouths. In the mouth's own depth range
  // only the existing shutter can occupy the aperture, not the body fairing.
  const art=[compact,upper],aft=new T.Vector3(1,0,0);let clear=0;
  for(const [yMax,z0,z1] of [[6.7,-5.7,5.7],[2.9,6.28,10.92]])for(let i=0;i<6;i++)for(let j=0;j<9;j++){
   const y=.16+(yMax-.16)*i/5,z=z0+(z1-z0)*j/8;ray.set(new T.Vector3(-.060,y*.001,z*.001),aft);const h=ray.intersectObjects(art,true)[0];
   assert(!h||h.point.x>-.03475,'art masks functional opening '+[y,z,h?.point.x]);clear++;
  }
  assert.equal(clear,108);console.log(software?'low':'high','861 opaque side samples, 432 deep recess (426 original graphite band), original glass and 108 independent mouth samples retained');
 }finally{releaseAstraPilotVisual(rec);disposeAstraCarrierDeck(deck);}
});
