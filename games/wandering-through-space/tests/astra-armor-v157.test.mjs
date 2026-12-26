import {fetchLocal} from '../qa/node-gltf-shim.mjs'; globalThis.fetch=fetchLocal;
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {loadAstraCarrierDeck,setAstraDoor,canWalkAstra} from '../src/astra-original-carrier-v116.mjs';
import {installAstraSternVisual,frameAstraSternVisual,frameAstraExteriorCamera,ASTRA_VISUAL_BOUNDS,releaseAstraSternVisual} from '../src/astra-stern-visual-v154.mjs';
import {ASTRA_COLLISION} from '../src/astra-freelight-collision-v143.mjs';
const markup=[];
for(const software of [true,false]){
 const root=await loadAstraCarrierDeck({software,sections:['shell','garage','Garage_Hatch','dock','crew','transit','control','Hatch_1','Hatch_2','Hatch_3'],dockedCraft:null});
 const shell=root.userData.astra.loaded.get('shell'),ext=shell.children.filter(o=>/^Astra(Armor|Titanium|Graphite|Shadow|Caution|WhiteLamp|BlueCap|NavLamp)/.test(o.material?.name||""));
 assert(ext.length>=8);root.updateMatrixWorld(true);const box=new T.Box3();for(const o of ext)box.union(new T.Box3().setFromObject(o));
 assert(box.min.z<-22&&box.max.z>22);assert(box.min.y>=-.005);assert(box.max.y<13.5);
 const ray=new T.Raycaster();let count=0;
 const clear=(a,b)=>{const p=new T.Vector3(...a),v=new T.Vector3(...b).sub(p);ray.set(p,v.clone().normalize());ray.near=.003;ray.far=v.length()-.003;const h=ray.intersectObjects(ext,false);assert.equal(h.length,0,JSON.stringify({a,b,hit:h[0]?.point?.toArray(),name:h[0]?.object?.name}));count++;};
 // Entire actual source openings clear, including native Surveyor launch mouth,
 // garage hovercar mouth and physical bridge bow glazing.
 for(const z of [-5,-3,0,3,5])for(const y of [.1,.5,1.2,2.9,4.4,6.5]) clear([-48,y,z],[-33,y,z]);
 for(const z of [6.45,7.3,8.6,9.9,10.75])for(const y of [.1,.8,1.4,2.95]) clear([-48,y,z],[-33,y,z]);
 for(const z of [-2.65,-1.5,0,1.5,2.65])for(const y of [.55,1.35,1.8,2.25])clear([15.62,y,z],[38,y,z]);
 // Native corridor window sight-lines still clear across exterior armor.
 for(const [x,z]of [[-14,3],[-10,3],[-5,1.6],[0,1.6],[5,1.6],[9,3],[14,3]])for(const sign of [-1,1]) clear([x,1.9,sign*(z-.20)],[x,1.9,sign*(z+.40)]);
 // Existing original door route remains usable and new geometry never enters
 // actual walkable deck interiors, except at exterior window frames (not aisle).
 for(const id of ['Hatch_1','Hatch_2','Hatch_3','Garage_Hatch'])setAstraDoor(root,id,1);
 for(let x=-34.5;x<15.5;x+=.25){assert(canWalkAstra(root,x,0));clear([x,.03,0],[x,1.9,0]);}
 for(let z=5.5;z<8.9;z+=.15)assert(canWalkAstra(root,-29.3,z),String(z));
 for(const z of [box.min.z,box.max.z])assert(Math.abs(z)<=ASTRA_COLLISION.sourceMax[2]+.01);
 // Measured caps: blue face must physically mount at aft of each wing end.
 for(const z of [-20.6,20.6]){const o=new T.Vector3(-42,10.06,z);ray.set(o,new T.Vector3(1,0,0));ray.near=0;ray.far=9;const hits=ray.intersectObjects(ext,false);assert(hits.length);assert(Math.abs(hits[0].point.x+37.57)<.025);}
 const rec=installAstraSternVisual(shell,{software});assert(rec&&rec.wingCards.length===2&&rec.wingMats.length);
 const flight={active:true,energyPercent:64,boost:true};for(let i=0;i<25;i++)frameAstraSternVisual(rec,flight,{jump:true},.04,i*40);assert(rec.power>.95);assert(rec.wingCards.every(c=>c.every(o=>o.material.opacity>.4&&o.scale.x>13)));
 assert(rec.wingMats.every(({m,source})=>m.emissiveIntensity>source.emissiveIntensity));
 root.scale.setScalar(.001);root.updateMatrixWorld(true);let max=0;
 for(const aspect of [.65,1.5,2.16])for(let a=-Math.PI;a<=Math.PI;a+=.19)for(let e=-1.4;e<1.5;e+=.27){const c=new T.PerspectiveCamera(62,aspect,.00005,1000);frameAstraExteriorCamera(root,c,a,e);c.updateMatrixWorld(true);for(const x of [ASTRA_VISUAL_BOUNDS.artMin[0],ASTRA_VISUAL_BOUNDS.hullMax[0]])for(const y of [ASTRA_VISUAL_BOUNDS.hullMin[1],ASTRA_VISUAL_BOUNDS.hullMax[1]])for(const z of [ASTRA_VISUAL_BOUNDS.hullMin[2],ASTRA_VISUAL_BOUNDS.hullMax[2]]){const p=root.localToWorld(new T.Vector3(x,y,z)).project(c);max=Math.max(max,Math.abs(p.x),Math.abs(p.y));assert(Math.abs(p.x)<.8&&Math.abs(p.y)<.8);}}
 releaseAstraSternVisual(rec);markup.push({software,triangles:ext.reduce((n,o)=>n+o.geometry.index.count/3,0),extent:[box.min.toArray(),box.max.toArray()],openingRays:count,maxClip:max});
}
console.log('PASS source armor fit, doors, source-wing lights and orbit coverage',JSON.stringify(markup));
