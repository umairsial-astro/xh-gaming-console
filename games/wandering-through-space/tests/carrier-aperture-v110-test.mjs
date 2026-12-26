import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {loadAstraOriginalCarrier,setAstraDoor,ASTRA_LAYOUT,moveAstraCapsule} from '../src/astra-original-carrier-v110.mjs';
for(const software of [true,false]){
 const r=await loadAstraOriginalCarrier({software});r.updateMatrixWorld(true);
 let ray=new T.Raycaster(new T.Vector3(6.4,1.2,0),new T.Vector3(1,0,0),0,1.8);assert(ray.intersectObject(r,true)[0],'Actual closed door has visible leaf');
 for(const d of ASTRA_LAYOUT.doors)setAstraDoor(r,d.id,1);r.updateMatrixWorld(true);
 let n=0;for(const y of [.2,.7,1.25,1.8,2.15])for(const z of [-.6,-.3,0,.3,.6]){ray=new T.Raycaster(new T.Vector3(6.4,y,z),new T.Vector3(1,0,0),0,1.8);assert.equal(ray.intersectObject(r,true).length,0,'Actual control-pass aperture must be unobstructed');n++;}
 for(const path of [ASTRA_LAYOUT.path,ASTRA_LAYOUT.garagePath])for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i];assert(!moveAstraCapsule(r,[a[0],a[2]],[b[0],b[2]]).blocked);}
 console.log(software?'CPU':'GPU',n,'actual horizontal opening ray checks + connected route PASS');
}
