import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {ENV,terrainHeight} from '../src/surface-physics.mjs';
import {createTerrainTile,buildLandscape} from '../src/surface-art-v05.mjs';
import {solarAt,formatSolarHour,analyticShadow,skyColors} from '../src/environment-v05.mjs';
import {makeDetailedSurveyor,makeHandMeter,roundedBox,displayState} from '../src/crew-art-v05.mjs';
test('solar time and solar direction track local artificial day through dawn, noon and midnight',()=>{
 assert.equal(formatSolarHour(0),'10:30');const noon=solarAt(ENV.solarDaySeconds*1.5/24),night=solarAt(ENV.solarDaySeconds*13.5/24);
 assert.ok(noon.direction.y>.9&&noon.day>.99);assert.ok(night.direction.y<-.85&&night.day===0);assert.ok(Math.abs(noon.direction.length()-1)<1e-9);assert.equal(formatSolarHour(ENV.solarDaySeconds),'10:30');assert.notEqual(skyColors(0).zenith.getHex(),skyColors(1).zenith.getHex());
});
test('analytic contact shadow is behind sun direction and absent at night',()=>{
 const sun=new T.Vector3(1,1,0).normalize(),o=[{x:0,z:0,rx:2,rz:1,height:1,opacity:.8}];assert.ok(analyticShadow(o,-1,0,sun,1)<.6);assert.equal(analyticShadow(o,-1,0,sun,0),1);assert.ok(analyticShadow(o,15,10,sun,1)>.99);
});
test('terrain tiles sample identical collision height and shared seam normals at mixed LOD',()=>{
 const a=createTerrainTile(3,3,8),b=createTerrainTile(4,3,24);const pos=a.attributes.position,np=b.attributes.position;
 const compare=p=>{for(let i=0;i<p.count;i++)assert.ok(Math.abs(p.getY(i)-terrainHeight(p.getX(i),p.getZ(i)))<1e-5);};compare(pos);compare(np);
 for(let i=0;i<pos.count;i++){if(Math.abs(pos.getX(i))>1e-6)continue;let j=-1;for(let k=0;k<np.count;k++)if(Math.abs(np.getX(k))<1e-6&&Math.abs(np.getZ(k)-pos.getZ(i))<1e-6){j=k;break;}assert.ok(j>=0);assert.ok(Math.abs(a.attributes.normal.getY(i)-b.attributes.normal.getY(j))<1e-6);}
});
test('refinement updates near the player, stays bounded, and keeps procedural fallback without DOM',()=>{
 const s=new T.Scene(),a=buildLandscape(s,'balanced',true);assert.equal(a.ground.children.length,64);let before=s.userData.refinedTiles;assert.ok(before>0&&before<=16);a.updateLOD(57,-42);assert.ok(s.userData.refinedTiles>0&&s.userData.refinedTiles<=16);assert.equal(a.ground.children.length,64);
});
test('fictional civilian spacecraft loft remains approximately 11m long and is detailed and finite',()=>{
 const g=makeDetailedSurveyor(true),bounds=new T.Box3().setFromObject(g),size=bounds.getSize(new T.Vector3());assert.ok(size.x>10&&size.x<12.3);assert.ok(size.y>3.5&&size.y<5);let count=0;g.traverse(o=>{if(o.isMesh){count++;assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));}});assert.ok(count>100);assert.ok(g.getObjectByName('Weathered pressure-cabin exterior'));
});
test('rounded equipment geometry keeps exact envelope, meter remains handheld scale and live readings update',()=>{
 const geo=roundedBox(.27,.43,.12,.02,4);geo.computeBoundingBox();const b=geo.boundingBox.getSize(new T.Vector3());assert.ok(Math.abs(b.x-.27)<1e-6);assert.ok(Math.abs(b.y-.43)<1e-6);
 let draws=[];globalThis.document={createElement(){return {getContext(){return {fillRect(){},fillText(t){draws.push(t);},set font(v){},set fillStyle(v){}};}};}};
 const meter=makeHandMeter(true);displayState(meter,{temperatureK:238,pressurePa:780,oxygen:87});assert.ok(draws.includes('238 K'));assert.ok(draws.includes('780 Pa'));assert.ok(draws.includes('87%'));assert.ok(new T.Box3().setFromObject(meter).getSize(new T.Vector3()).y<.7);delete globalThis.document;
});
test('NASA material asset modules are local compressed WebP data (not a network runtime reference)',async()=>{
 const a=(await import('../assets/terrain/gravel-tile.mjs')).default,b=(await import('../assets/terrain/gravel-normal.mjs')).default;
 for(const url of [a,b]){assert.ok(url.startsWith('data:image/webp;base64,'));const data=Buffer.from(url.slice(23),'base64');assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');}assert.ok(a.length+b.length<300000);
});
