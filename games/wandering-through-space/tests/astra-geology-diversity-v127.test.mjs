import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';
import {GEOLOGY_SITES as OLD,geologyBlocked as oldBlocked} from '../src/astra-geology-layout-v117.mjs';
import {GEOLOGY_SITES,GEOLOGY_CATALOG,geologySitesNear,geologyBlocked,geologyClearance,geologyCacheStats,configureGeologyField,sourcePebblesNear} from '../src/astra-geology-layout-v127.mjs';
import {decodeGeology,installAstraGeology} from '../src/astra-geology-diverse-v127.mjs';
import {terrainHeight as legacyHeight} from '../src/surface-physics-core-mars-v118.mjs';
import {expandedGaleHeight,REGION_PLAYABLE} from '../src/gale-wide-height-v126.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
test('Legacy positions and old collision footprints preserved or narrowed; only one rare source caprock remains',()=>{
 configureGeologyField(legacyHeight,608);assert.equal(GEOLOGY_SITES.length,OLD.length);assert.equal(GEOLOGY_SITES.filter(q=>q.id==='caprock_wall').length,1);assert(new Set(GEOLOGY_SITES.map(q=>q.id)).size>=8);
 for(const q of GEOLOGY_SITES){const old=OLD[q.key];assert.equal(q.x,old.x);assert.equal(q.z,old.z);if(old.solid&&q.id!==old.id){assert(q.rx<=old.rx+.001);assert(q.rz<=old.rz+.001);}
  if(old.solid)for(let i=-7;i<=7;i++)for(let j=-7;j<=7;j++){const x=q.x+i*.66,z=q.z+j*.66;if(!oldBlocked(x,z,.3))assert(!geologyBlocked(x,z,.3),'new collision outside old footprint '+q.key);}
 }
});
test('Actual-source field generation across 22.8km is deterministic, sparse, bounded, and uses measured gradient',()=>{
 configureGeologyField(expandedGaleHeight,REGION_PLAYABLE.extentM);const positions=[[800,900],[1000,-1200],[5730,4810],[-11000,10000],[9000,-10300]],data=positions.map(p=>geologySitesNear(...p,150)),first=JSON.stringify(data);assert(data.every(a=>a.length>0&&a.length<38));
 for(const a of data)for(const q of a){assert(Math.max(Math.abs(q.x),Math.abs(q.z))<11400);assert(Number.isFinite(expandedGaleHeight(q.x,q.z)));assert(q.illustrative);assert(q.source.startsWith('measured')||q.source.startsWith('illustrative'));}
 for(let x=-10800;x<11000;x+=300)for(let z=-10800;z<11000;z+=1000)geologySitesNear(x,z,100);
 assert(geologyCacheStats().cells<=512);assert.equal(JSON.stringify(positions.map(p=>geologySitesNear(...p,150))),first);
 assert(geologySitesNear(12000,0,40).length===0);
});
test('Actual source closed boulder/ejecta components preserve positive volume and individual collision footprints',async()=>{
 for(const [name,num] of [['fractured_massif',4],['ejecta_fan',65]])for(const lod of ['low','high']){const d=(await import('../assets/geology/'+name+'-'+lod+'-v127.mjs')).default,g=decodeGeology(d);assert.equal(d.components.length,num);assert(d.components.every(c=>c.closed&&c.volumeM3>0));assert.equal(g.index.count,d.triangles*3);}
 const e=GEOLOGY_SITES.find(q=>q.id==='ejecta_fan');assert(e.solidParts.length>3&&e.solidParts.length<65);
 const c=Math.cos(e.yaw),s=Math.sin(e.yaw);let blocked=0,clear=0;
 for(let x=-e.rx;x<=e.rx;x+=.12)for(let z=-e.rz;z<=e.rz;z+=.12){const wx=e.x+x*c+z*s,wz=e.z-x*s+z*c;if(geologyClearance(e,wx,wz,.1)<1)blocked++;else clear++;}
 assert(blocked>0&&clear>blocked,'ejecta should leave traversable gaps rather than a solid box');
 for(const p of e.solidParts){const x=e.x+p.x*c+p.z*s,z=e.z-p.x*s+p.z*c;assert(geologyBlocked(x,z,.12));}
});
test('Source pebble scatter has honest centimetre scale, deterministic nonblocking sites and bounded CPU load',()=>{
 configureGeologyField(expandedGaleHeight,11400);const a=sourcePebblesNear(0,0,expandedGaleHeight,{software:true}),b=sourcePebblesNear(0,0,expandedGaleHeight,{software:true});assert.deepEqual(a,b);assert(a.length>0&&a.length<=27);assert(a.every(q=>q.scale*.345<.14&&!geologyBlocked(q.x,q.z,.32)));
 assert(sourcePebblesNear(11399,11399,expandedGaleHeight).every(q=>Math.max(Math.abs(q.x),Math.abs(q.z))<=11399));
});
test('Runtime uses same actual terrain source and collision placement; rigid support and near-only loaded geometry, bounded mesh streaming',async()=>{
 configureGeologyField(expandedGaleHeight,11400);const scene=new T.Scene(),g=installAstraGeology(scene,expandedGaleHeight,'balanced',true);g.update(-43,19);await sleep(250);
 const local=g.root.children.find(m=>m.userData.geologySite?.key===7);assert(local&&local.userData.geologySite.id==='fractured_massif');assert(local.userData.supportAudit.talus.length===4);
 assert(scene.userData.astraPebbles?.count>0&&scene.userData.astraPebbles.count<=27);assert(scene.userData.astraPebbles.triangles===scene.userData.astraPebbles.count*44);
 const center=[5730,4810],q=geologySitesNear(...center,150).find(q=>q.solid);assert(q);g.update(q.x,q.z);await sleep(250);
 const rock=g.root.children.find(m=>m.userData.geologySite?.key===q.key);assert(rock);assert.equal(rock.position.x,q.x);assert.equal(rock.position.z,q.z);assert(rock.userData.supportAudit);
 for(const q2 of geologySitesNear(q.x,q.z,35).filter(q=>q.solid))assert(g.root.children.some(x=>x.userData.geologySite?.key===q2.key),'collidable near asset must be visible');
 assert(!g.root.children.some(m=>m.userData.geologySite?.key===7));
 assert(g.root.children.filter(m=>m.userData.geologySite).every(m=>Math.hypot(m.position.x-q.x,m.position.z-q.z)<77));
});
