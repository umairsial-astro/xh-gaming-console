import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {mountAstronomyAtlas} from '../src/astro-atlas-v109.mjs';
import {mountCeresDawnMapDisclosure,loadCeresDawnMap,CERES_DAWN_MAP,ceresDawnAssetURL,ceresDawnManifestURL} from '../src/ceres-dawn-map-v275.mjs';
import {BODIES} from '../src/cosmos-data-v160.mjs';
import {smallBodyCenterKm} from '../src/small-body-atlas-v183.mjs';
const require=createRequire(import.meta.url),{createCanvas,loadImage}=require('@napi-rs/canvas');
const raw=await readFile(new URL(ceresDawnAssetURL())),manifest=JSON.parse(await readFile(new URL(ceresDawnManifestURL()),'utf8')),sha=x=>createHash('sha256').update(x).digest('hex');
assert.equal(raw.length,707336);assert.equal(sha(raw),'1b1ba036882b38cb6d8785d2aed66b693e2f041291e038c17f1ad3bdaa6a9831');assert.equal(sha(raw),manifest.sha256);assert.equal(CERES_DAWN_MAP.sha256,manifest.sha256);
const grayscale=execFileSync('python',['-c','import io,sys;from PIL import Image;im=Image.open(io.BytesIO(sys.stdin.buffer.read()));assert im.size==(3168,1686) and im.mode=="L";sys.stdout.buffer.write(im.tobytes())'],{input:raw,maxBuffer:9e6});
assert.equal(sha(grayscale),'630a5aca2e3f031337eafd1f6fad97b26befba2ae6e36198bdc1fc264a8332c0');assert.equal(sha(grayscale),manifest.decodedGrayscaleSha256);
assert.deepEqual(manifest.dimensions,[3168,1686]);assert.equal(manifest.centralMeridianDeg,0);assert.equal(manifest.referenceSphereRadiusM,470000);assert.equal(manifest.scaleBarValidAtLatitudeDeg,0);
assert.equal(CERES_DAWN_MAP.measuredTerrain,false);assert.equal(CERES_DAWN_MAP.live,false);
const nativeFetch=globalThis.fetch,makeResponse=()=>new Response(raw),asset=ceresDawnAssetURL(),requests=[];
const actualFetch=async(u,{signal}={})=>{requests.push(String(u));assert.equal(String(u),asset);if(signal?.aborted)throw Error('cancelled');return makeResponse();};
const lease=await loadCeresDawnMap({fetchImpl:actualFetch});assert.equal(requests.length,1);assert.equal(sha(Buffer.from(await (await nativeFetch(lease.url)).arrayBuffer())),sha(raw));lease.release();lease.release();await assert.rejects(()=>nativeFetch(lease.url));
await assert.rejects(()=>loadCeresDawnMap({fetchImpl:async()=>new Response(new Uint8Array(raw.length))}),/integrity/);
await assert.rejects(()=>loadCeresDawnMap({fetchImpl:async()=>new Response('',{status:404})}),/unavailable/);
const controller=new AbortController();controller.abort();const count0=requests.length;await assert.rejects(()=>loadCeresDawnMap({signal:controller.signal,fetchImpl:actualFetch}),/cancelled/);assert.equal(requests.length,count0);
// Native image decode and scaled visual sample checks. Keep full map source
// orientation, no invented pole pixels or cropped borders in the fit view.
const native=await loadImage(raw);assert.equal(native.width,3168);assert.equal(native.height,1686);
for(const W of [226,350,844,3168]){
 const H=Math.round(W*native.height/native.width),canvas=createCanvas(W,H),ctx=canvas.getContext('2d');ctx.drawImage(native,0,0,W,H);const a=ctx.getImageData(0,0,W,H).data;
 let dark=0,light=0,gray=0;for(let i=0;i<a.length;i+=4){assert.equal(a[i+3],255);if(a[i]<25)dark++;if(a[i]>230)light++;if(a[i]===a[i+1]&&a[i]===a[i+2])gray++;}
 assert(dark>W*H*.04&&light>W*H*.08&&gray>W*H*.99);console.log('Ceres full source native fit',W,H,'dark',dark,'light',light);
}
// Actual Atlas mount using the native DOM test harness and real image decoder.
class E{
 constructor(tag='div'){this.tag=tag;this.style={};this.attrs={};this.dataset={};this.children=[];this.events={};this.hidden=false;this.value='';this._text='';this.map={};this.disabled=false;this.scrollLeft=0;this.scrollTop=0;}
 append(...ns){for(const n of ns){if(typeof n==='string'){this.children.push(n);continue;}n.remove();n.parent=this;this.children.push(n);}}
 remove(){if(this.parent){this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null;}}
 replaceChildren(...ns){for(const n of this.children)if(typeof n!=='string')n.parent=null;this.children=[];this._text='';this.append(...ns);}
 get textContent(){return this._text+this.children.map(n=>typeof n==='string'?n:n.textContent).join('');}set textContent(v){this.replaceChildren();this._text=String(v);}
 setAttribute(k,v){this.attrs[k]=String(v);}removeAttribute(k){delete this.attrs[k];if(k==='src')this.src='';}
 addEventListener(k,f){this.events[k]=f;}removeEventListener(k,f){if(this.events[k]===f)delete this.events[k];}
 querySelector(sel){return this.map[sel]||null;}querySelectorAll(sel){return sel==='[data-layer]'?Object.values(this.layers||{}):[];}after(){}focus(){}getContext(){return null;}getBoundingClientRect(){return{width:540,height:360};}
 attachShadow(){return this.shadow=new E('shadow');}
 set innerHTML(t){this._innerHTML=t;if(this.tag==='.detail')this.media?.replaceChildren();if(this.tag==='shadow'){const sels=['canvas','.detail','.list','.search','.viewport','.date-wrap','.date-wrap input','.scale','.reset','.view-tools','.hint','.footer','.readout','.count','.plus','.minus','.compact-galactic-slot','.mark','.media'];for(const s of sels)this.map[s]=new E(s);this.map['.detail'].media=this.map['.media'];this.layers={};for(const l of ['solar','neighbors','sky','cosmic']){const e=new E('button');e.dataset.layer=l;this.layers[l]=e;}this.map['.compact-galactic-slot'].hidden=true;}}
 get innerHTML(){return this._innerHTML;}
 async decode(){const bytes=Buffer.from(await (await nativeFetch(this.src)).arrayBuffer());const im=await loadImage(bytes);this.naturalWidth=im.width;this.naturalHeight=im.height;}
}
globalThis.document={createElement:t=>new E(t),createElementNS:(_,t)=>new E(t)};globalThis.ResizeObserver=class{observe(){}disconnect(){}};globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};
let fail=false,late=null,delay=false;globalThis.fetch=async(u,opts)=>{if(String(u)!==asset)return nativeFetch(u,opts);requests.push(String(u));if(fail)return new Response('',{status:503});if(delay)return new Promise(r=>late=r);return makeResponse();};
const host=new E(),updates=[],selects=[],marks=[],bodyBefore=JSON.stringify(BODIES),epoch=Date.parse('2026-12-27T12:00:00Z'),before=smallBodyCenterKm('ceres',epoch);
const atlas=mountAstronomyAtlas(host,{initialState:{layer:'solar',date:'2026-12-27',selected:{solar:'ceres'},marks:{solar:'vesta'}},onState:v=>updates.push(v),onSelect:v=>selects.push(v),onMark:v=>marks.push(v)});
const shadow=host.children[0].shadow,media=shadow.map['.media'],state=JSON.stringify(atlas.getState()),mark=atlas.getMark(),initialUpdates=updates.length;
assert.equal(atlas.getSelection().object.id,'ceres');assert.equal(media.children.length,2);const oldModel=media.children[0];assert.match(oldModel.textContent,/educational Ceres model/);
const get=()=>{const area=media.children[1],button=area.children[1],[status,tools,viewport]=area.children[2].children;return{area,button,status,tools,viewport};};
let {area,button,status,tools,viewport}=get();assert.equal(button.attrs['aria-expanded'],'false');assert.match(area.textContent,/positive east.*Not a DTM/);
const beforeCount=requests.length;await button.events.click();assert.equal(requests.length,beforeCount+1);assert(!viewport.hidden);const image=viewport.children[0];assert.equal(image.naturalWidth,3168);assert.equal(image.naturalHeight,1686);assert.equal(image.style.maxHeight,'none');assert.equal(image.style.maxWidth,'none');assert.equal(image.style.width,'100%');assert.match(status.textContent,/NASA\/JPL-Caltech.*original published JPEG/);
assert.equal(tools.children.length,4);tools.children[1].events.click();assert.equal(image.style.width,'200%');assert.equal(tools.children[1].attrs['aria-pressed'],'true');tools.children[2].events.click();assert.equal(image.style.width,'400%');tools.children[3].events.click();assert.equal(image.style.width,'3168px');viewport.scrollLeft=150;viewport.scrollTop=90;tools.children[0].events.click();assert.equal(image.style.width,'100%');assert.equal(viewport.scrollLeft,0);assert.equal(viewport.scrollTop,0);
assert.equal(JSON.stringify(atlas.getState()),state);assert.equal(atlas.getMark(),mark);assert.equal(updates.length,initialUpdates);assert.equal(selects.length,0);assert.equal(marks.length,0);
const originalURL=image.src;await button.events.click();assert(viewport.hidden&&tools.hidden);assert.equal(viewport.children.length,0);await assert.rejects(()=>nativeFetch(originalURL));assert.equal(media.children[0],oldModel);
fail=true;await button.events.click();assert.match(status.textContent,/No substitute.*retry/);assert(viewport.hidden);await button.events.click();fail=false;await button.events.click();assert(!viewport.hidden);const retryURL=viewport.children[0].src;await button.events.click();await assert.rejects(()=>nativeFetch(retryURL));
// A late source cannot reattach when the actual chart switches layer/selection.
delay=true;const pending=button.events.click();await Promise.resolve();assert(late);atlas.select('mars');assert.equal(media.children.length,0);late(makeResponse());await pending;assert(!media.children.some(x=>x.attrs?.['aria-label']==='Historical Dawn map of Ceres'));delay=false;atlas.select('ceres');({button,viewport}=get());assert.equal(button.attrs['aria-expanded'],'false');await button.events.click();const last=viewport.children[0].src;atlas.destroy();assert.equal(media.children.length,0);assert.equal(host.children.length,0);await assert.rejects(()=>nativeFetch(last));
assert.equal(JSON.stringify(BODIES),bodyBefore);assert.deepEqual(smallBodyCenterKm('ceres',epoch),before);assert(!BODIES.some(o=>o.id==='ceres'));
// Explicit decode failure and stale decode completion in standalone view.
const ownHost=new E();let release=0,finishDecode;const stop=mountCeresDawnMapDisclosure(ownHost,{load:async()=>({url:'fixture://map',release(){release++;}}),makeImage:()=>{const p=new E('img');p.decode=()=>new Promise(r=>finishDecode=r);return p;}});
const toggle=ownHost.children[0].children[1];const opening=toggle.events.click();await Promise.resolve();assert(finishDecode);await toggle.events.click();assert.equal(release,1);finishDecode();await opening;assert.equal(release,1);stop();stop();assert.equal(ownHost.children.length,0);
const badHost=new E(),stopBad=mountCeresDawnMapDisclosure(badHost,{load:async()=>({url:'fixture://wrong',release(){release++;}}),makeImage:()=>{const p=new E('img');p.decode=async()=>{p.naturalWidth=3;p.naturalHeight=2;};return p;}});
await badHost.children[0].children[1].events.click();assert.match(badHost.children[0].children[2].children[0].textContent,/No substitute/);assert.equal(release,2);stopBad();assert.equal(release,2);
console.log('PASS exact original JPEG SHA/decoded pixels, actual Ceres Atlas lazy disclosure, original VTAD intact, fit/2x/4x/native, state unchanged, failure/retry, stale source/decode and URL release.');
