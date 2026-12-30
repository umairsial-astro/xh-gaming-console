import test from 'node:test';import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';import {createRequire} from 'node:module';import * as T from '../vendor/three/three.module.min.js';
import {loadGaleHiriseSurvey} from '../src/mars-gale-hirise-source-v297.mjs';
import {loadJezeroHiriseSurvey} from '../src/mars-jezero-hirise-source-v296.mjs';
import {loadEberswaldeCtxSurvey} from '../src/mars-eberswalde-ctx-source-v301.mjs';
import {surveyOpticalBacking,prepareSurveyOpticalMap,drawSurveyMap,surveyLayout} from '../src/planet-survey-map-raster-v172.mjs';
const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas');
const read=u=>readFile(new URL(u)).then(b=>new Response(b)),texture=async b=>new T.Texture(await loadImage(Buffer.from(b)));
function chart(W,H,id='large-map'){const c=createCanvas(W,H);return{id,width:W,height:H,ownerDocument:{createElement:()=>createCanvas(1,1)},getContext:k=>c.getContext(k),backing:c};}
const pixels=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
const at=(arr,W,x,y)=>Array.from(arr.slice(4*(y*W+x),4*(y*W+x)+4));
const data=name=>new URL('../assets/planetary/mars/'+name,import.meta.url);
test('actual integrity-checked MRO optical crop, mesh registration and original marker parity, all map modes read-only',async()=>{
 const registry=[['gale-hirise',loadGaleHiriseSurvey],['jezero-hirise',loadJezeroHiriseSurvey],['eberswalde-ctx',loadEberswaldeCtxSurvey]];
 for(const [name,path,key] of [
  ['olympus-ctx','mars-olympus-ctx-source-v286.mjs','loadOlympusCtxSurvey'],['melas-ctx','mars-melas-ctx-source-v289.mjs','loadMelasCtxSurvey'],
  ['hellas-ctx','mars-hellas-ctx-source-v290.mjs','loadHellasCtxSurvey'],['aeolis-ctx','mars-aeolis-ctx-source-v291.mjs','loadAeolisCtxSurvey'],
  ['gusev-ctx','mars-gusev-ctx-source-v292.mjs','loadGusevCtxSurvey'],['elysium-mons-ctx','mars-elysium-mons-ctx-source-v293.mjs','loadElysiumMonsCtxSurvey'],
  ['jezero-ctx','mars-jezero-ctx-source-v295.mjs','loadJezeroCtxSurvey'],['argyre-ctx','mars-argyre-ctx-source-v298.mjs','loadArgyreCtxSurvey'],
  ['utopia-ctx','mars-utopia-ctx-source-v299.mjs','loadUtopiaCtxSurvey']])registry.push([name,(await import('../src/'+path))[key]]);
 assert.equal(registry.length,12);
 for(const [name,loader] of registry){
  const meta=JSON.parse(await readFile(data(name+'/manifest.json'))),source=await loadImage(await readFile(data(name+'/ortho.png'))),baseUV=meta.opticalUVBounds||[.5/257,.5/257,256.5/257,256.5/257];
  for(const quality of ['low','high']){
   const {root,field}=await loader({software:quality==='low',quality,fetchImpl:read,textureLoader:texture}),v={id:'mars',active:true,measured:true,root,field,anchor:{x:0,z:0},position:{x:field.size.x*.17,z:-field.size.z*.17}};
   const b=surveyOpticalBacking(v);assert(b, name+' verified actual root');const f=field;
   const expected=[baseUV[0]*source.width,baseUV[1]*source.height,(baseUV[2]-baseUV[0])*source.width,(baseUV[3]-baseUV[1])*source.height];for(let i=0;i<4;i++)assert(Math.abs(b.crop[i]-expected[i])<.0002, name+' crop '+i+' '+b.crop[i]+' '+expected[i]);
   const c=chart(540,360),layer=prepareSurveyOpticalMap(v,c);assert(layer);assert.equal(prepareSurveyOpticalMap(v,c),layer);const l=surveyLayout(v,c.width,c.height),ref=createCanvas(540,360),q=ref.getContext('2d');q.fillStyle='#111315';q.fillRect(0,0,540,360);q.imageSmoothingEnabled=true;q.drawImage(source,...b.crop,l.x,l.z,l.w,l.h);assert.deepEqual(pixels(layer),pixels(ref),'exact own verified sampled optical pixels');
   const original=chart(540,360);drawSurveyMap(v,original);assert(drawSurveyMap(v,c,null,layer));let diff=0;const x=pixels(original),y=pixels(c);for(let i=0;i<x.length;i+=4)if(x[i]!==y[i]||x[i+1]!==y[i+1]||x[i+2]!==y[i+2])diff++;assert(diff>1000);const px=p=>[Math.round(l.x+(p.x-f.bounds.min.x)/f.size.x*l.w),Math.round(l.z+(p.z-f.bounds.min.z)/f.size.z*l.h)];for(const [p,color]of [[v.anchor,[170,178,186,255]],[v.position,[255,255,255,255]]]){assert.deepEqual(at(y,540,...px(p)),color);assert.deepEqual(at(x,540,...px(p)),color);}
   const miniA=chart(256,256,'mini-map'),miniB=chart(256,256,'mini-map');assert.equal(prepareSurveyOpticalMap(v,miniA),null);drawSurveyMap(v,miniA);drawSurveyMap(v,miniB,null,layer);assert.deepEqual(pixels(miniA),pixels(miniB));
   assert.equal(surveyOpticalBacking({...v,active:false}),null);assert.equal(surveyOpticalBacking({...v,root:null}),null);assert.equal(surveyOpticalBacking({...v,id:'earth'}),null);assert.equal(surveyOpticalBacking({...v,field:{...f,geographicSourceValidated:false}}),null);assert.equal(prepareSurveyOpticalMap(v,chart(1100,1100)),null);
   const map=root.children[0].material.map;map.flipY=true;assert.equal(surveyOpticalBacking(v),null);map.flipY=false;
   console.log(name,quality,'true optical crop',b.crop.map(x=>x.toFixed(3)), 'relative relief vs optical changed pixels',diff);
   if(process.env.WTS_OPTICAL_PREVIEW&&name==='gale-hirise'&&quality==='low'){await (await import('node:fs/promises')).writeFile(process.env.WTS_OPTICAL_PREVIEW,c.backing.toBuffer('image/png'));}
   root.children[0].geometry.dispose();root.children[0].material.map.dispose();root.children[0].material.dispose();
  }
 }
});
