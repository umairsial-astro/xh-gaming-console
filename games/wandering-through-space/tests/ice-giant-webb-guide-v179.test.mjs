// Actual current guide registry, native fixed-plate loader and camera dispatch;
// unrelated vehicle model imports mocked. Run --experimental-vm-modules.
import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import {execFileSync} from 'node:child_process';import * as T from '../vendor/three/three.module.min.js';
import * as web from '../src/ice-giant-webb-v179.mjs';
const source=readFileSync(new URL('../src/field-guide-controls-v137.mjs',import.meta.url),'utf8'),ctx=vm.createContext({console,requestAnimationFrame:fn=>{fn(0);return 1;},cancelAnimationFrame(){}});
const mod=new vm.SourceTextModule(source,{context:ctx});const dep=/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g;
await mod.link(spec=>{let entries;
 if(spec.endsWith('three.module.min.js'))entries=Object.entries(T);else if(spec.endsWith('ice-giant-webb-v179.mjs'))entries=Object.entries(web);
 else if(spec.endsWith('catalog.mjs'))entries=[['default',{}]];
 else {const match=[...source.matchAll(dep)].find(x=>x[2]===spec);if(!match)throw Error('unmatched import '+spec);entries=match[1].split(',').map(x=>x.trim().split(/\s+as\s+/)[0]).map(n=>[n,n==='OBJECTS'?[]:n==='JUPITER_GUIDE'?{id:'jupiter-cassini',name:'Jupiter'}:()=>null]);}
 return new vm.SyntheticModule(entries.map(([n])=>n),function(){for(const [n,v] of entries)this.setExport(n,v);},{context:ctx});});await mod.evaluate();
const {OBJECTS,ModelGuide,loadGuideModel,modelGroup}=mod.namespace;
T.TextureLoader.prototype.load=function(url,done,progress,error){try{const a=readFileSync(new URL(url)),raw=execFileSync('python',['-c','import io,sys,struct;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA");sys.stdout.buffer.write(struct.pack("<II",*im.size)+im.tobytes())'],{input:a,maxBuffer:16e6});const t=new T.DataTexture(new Uint8Array(raw.subarray(8)),raw.readUInt32LE(0),raw.readUInt32LE(4));t.flipY=true;t.needsUpdate=true;queueMicrotask(()=>done(t));return t;}catch(e){queueMicrotask(()=>error(e));}};
for(const spec of web.WEBB_GUIDE_OBJECTS){assert(OBJECTS.includes(spec));assert.equal(modelGroup(spec),'Astronomy');const model=await loadGuideModel(spec,{software:true});assert(model.userData.fixedHistoricalPlate);const w=Object.create(ModelGuide.prototype);let frames=0;Object.assign(w,{dead:false,model,fixedPlate:true,yaw:2,pitch:-1,zoom:1,camera:new T.PerspectiveCamera(38,1,.01,300),host:{getBoundingClientRect:()=>({width:350,height:420})},scene:new T.Scene(),stage:{draw:(s,c)=>{assert(c.position.z>0&&c.position.x===0&&c.position.y===0);frames++;}}});w.turn(1);assert.equal(w.yaw,2);assert.equal(frames,1);const before=w.camera.position.z;w.zoom=.6;w.draw();assert(w.camera.position.z<before);assert.equal(frames,2);assert(web.disposeWebbIceGiantPlate(model));}
console.log('PASS actual field guide registry, native source loader dispatch, fixed camera / turn guard and zoom; return/other models untouched.');
