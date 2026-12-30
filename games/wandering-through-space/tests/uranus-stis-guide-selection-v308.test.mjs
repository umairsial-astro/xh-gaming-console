import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {ModelGuide,OBJECTS} from '../src/field-guide-controls-v137.mjs';
import {createHash,webcrypto} from 'node:crypto';
import {BODIES} from '../src/cosmos-data-v160.mjs';
import {stisPixels,decodeStis} from '../src/uranus-stis-guide-v308.mjs';
class El {
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.attrs={};this.listeners={};this.style={};this.hidden=false;this.disabled=false;this.value='';this.className='';this.textContent='';this.classList={toggle:(name,yes)=>{const s=new Set(this.className.split(' '));yes?s.add(name):s.delete(name);this.className=[...s].join(' ')}};}
 get options(){return this.children;}get parentNode(){return this.parent;}get ownerDocument(){return document;}
 append(...cs){for(const c of cs){c.remove();c.parent=this;this.children.push(c);}}
 appendChild(c){this.append(c);return c;}
 remove(){if(this.parent){if(this.contains(document.activeElement))document.activeElement=document.body;this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null;}}
 replaceChildren(...cs){for(const c of [...this.children])c.remove();this.append(...cs);}
 insertBefore(c,ref){c.remove();const i=this.children.indexOf(ref);assert(i>=0);c.parent=this;this.children.splice(i,0,c);}
 insertAdjacentElement(_,c){c.remove();const i=this.parent.children.indexOf(this);c.parent=this.parent;this.parent.children.splice(i+1,0,c);}
 contains(x){return this===x||this.children.some(c=>c.contains(x));}
 setAttribute(k,v){this.attrs[k]=String(v);}removeAttribute(k){delete this.attrs[k];}
 getBoundingClientRect(){return this.tagName==='CANVAS'?{left:0,top:0,width:75,height:150}:{left:0,top:0,width:844,height:390};}getContext(){if(this.tagName!=='CANVAS'||this.width!==75||this.height!==150)return null;return {createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData:image=>{this.pixels=image.data.slice();}};}
 addEventListener(t,fn){(this.listeners[t]??=[]).push(fn);}removeEventListener(t,fn){this.listeners[t]=(this.listeners[t]||[]).filter(x=>x!==fn);}
 fire(type,e={}){(this.listeners[type]||[]).forEach(f=>f(e));}
 focus(){if(!this.disabled&&!this.hidden)document.activeElement=this;}
 querySelector(s){const match=c=>s.startsWith('.')?c.className.split(' ').includes(s.slice(1)):s.startsWith('#')?c.id===s.slice(1):s.startsWith('[data-guide-action=')?c.dataset.guideAction===s.match(/"(.*)"/)[1]:false;for(const n of this.children){if(match(n))return n;const r=n.querySelector(s);if(r)return r;}return null;}
}
const ids=new Map(),body=new El('body');globalThis.document={body,activeElement:body,createElement:t=>new El(t),getElementById:id=>ids.get(id)};
let r=0;globalThis.requestAnimationFrame=()=>++r;globalThis.cancelAnimationFrame=()=>{};globalThis.ResizeObserver=class{observe(){}disconnect(){}};globalThis.devicePixelRatio=1;
function create(id,tag,parent){const e=new El(tag);e.id=id;ids.set(id,e);parent.append(e);return e;}
const guide=create('guide','section',body),archive=create('archive','div',guide);archive.className='archive-body';const buttons=create('object-list','nav',archive),view=create('object-view','div',archive),host=create('model-host','div',view),tools=create('model-tools','div',view);tools.className='model-tools';const info=create('object-info','article',archive);for(const id of ['model-name','model-category','model-fact','model-description','model-note','model-source','model-parts'])create(id,'p',info);for(const id of ['model-left','model-right','model-reset'])create(id,'button',tools);const atmo=create('guide-atmosphere','button',guide);atmo.textContent='Atmosphere library';const slot=create('guide-atmosphere-slot','div',guide);
const wait=async pred=>{for(let i=0;i<400;i++){if(pred())return;await new Promise(r=>setTimeout(r,10));}throw Error('source load timed out')};

const src=readFileSync(new URL('../assets/planetary/uranus/stis-2002/uranus-stis-2002-halfdisk-v307.bin',import.meta.url));const ab=()=>src.buffer.slice(src.byteOffset,src.byteOffset+src.byteLength);const data=decodeStis(ab());globalThis.crypto??=webcrypto;
const before=JSON.stringify(BODIES);let mode='ok',requests=0,held=null;globalThis.fetch=async(url,{signal}={})=>{if(!String(url).includes('uranus-stis-2002-halfdisk'))throw Error('Unexpected fetch '+url);requests++;if(mode==='fail')return {ok:false};if(mode==='held')return await new Promise(resolve=>{held={signal,resolve};});return {ok:true,arrayBuffer:async()=>ab()};};
const hash=bytes=>createHash('sha256').update(bytes).digest('hex'),original=hash(stisPixels(data,'547.6')),methane=hash(stisPixels(data,'930'));
// Actual native constructor and rows. The ordinary Options open action constructs this exact ModelGuide.
const g=new ModelGuide(host,buttons,guide,'low',{query:'Uranus STIS',category:'Astronomy'});assert.equal(requests,0);assert(g.rows.get('uranus-webb'));assert.equal(OBJECTS.length,52);assert.equal(g.visible.length,1);assert.equal(g.visible[0].id,'uranus-stis-2002');
const row=g.rows.get('uranus-stis-2002');row.fire('click');await wait(()=>!!g.profileReplay);assert.equal(requests,1);assert.equal(row.attrs['aria-pressed'],'true');assert.equal(g.model,null);assert(ids.get('model-left').disabled&&ids.get('model-right').disabled);assert.match(host.attrs['aria-label'],/Uranus spectral half-disk/);
const panel=g.profileReplay.panel;const nodes=(e,tag)=>[...(e.tagName===tag?[e]:[]),...e.children.flatMap(c=>nodes(c,tag))];const canvas=nodes(panel,'CANVAS')[0],btn=nodes(panel,'BUTTON');const status=panel.children.find(e=>e.attrs.role==='status');assert.equal(hash(canvas.pixels),original);assert.match(status.textContent,/-89\.9589°/);assert.equal(btn[0].style.minHeight,'44px');assert.equal(btn[1].style.minHeight,'44px');assert.equal(panel.style.overflow,'auto');assert.equal(host.style.touchAction,'pan-y');assert.equal(nodes(panel,'A')[0].href,'https://doi.org/10.17909/T9KQ4N');assert.match(nodes(panel,'A')[0].textContent,/CC BY 4.0/);
btn[1].fire('click');assert.equal(hash(canvas.pixels),methane);assert.equal(requests,1);canvas.fire('click',{clientX:1,clientY:1});assert.match(status.textContent,/No retained observation/);g.reset();assert.equal(hash(canvas.pixels),original);assert.match(status.textContent,/-89\.9589°/);canvas.fire('keydown',{key:'ArrowUp',preventDefault(){}});assert.match(status.textContent,/Row 14/);
let staleRef=g.profileReplay;g.select('ship');assert(!g.profileReplay);assert.equal(canvas.width,0);assert.equal(panel.parent,null);assert.equal(host.style.touchAction,'');await wait(()=>!!g.model);
mode='fail';await g.select('uranus-stis-2002');assert.match(g.status.children[0].textContent,/No substitute/);assert.equal(g.profileReplay,null);mode='ok';g.status.children[1].fire('click');await wait(()=>!!g.profileReplay);assert.equal(requests,3);
mode='held';const pending=g.select('uranus-stis-2002');await wait(()=>!!held);const restored=g.select('ship');assert(held.signal.aborted);held.resolve({ok:true,arrayBuffer:async()=>ab()});await pending;await restored;assert(g.model&&!g.profileReplay);assert.equal(host.children.filter(e=>e.className==='uranus-stis-observation').length,0);
mode='ok';await g.select('uranus-stis-2002');const closePanel=g.profileReplay.panel,closeCanvas=nodes(closePanel,'CANVAS')[0];g.destroy();assert.equal(closePanel.parent,null);assert.equal(closeCanvas.width,0);assert.equal(host.children.length,0);assert.equal(JSON.stringify(BODIES),before);assert.equal(requests,5);console.log('PASS actual native guide selection, exact two-band canvas upload and masks, keyboard/click input, 44px controls and scroll contract, CC BY source, error/retry, late abort, close disposal, no celestial state mutation:',original,methane);
