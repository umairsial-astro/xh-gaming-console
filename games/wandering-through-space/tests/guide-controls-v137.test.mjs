import assert from 'node:assert/strict';
import {ModelGuide,OBJECTS} from '../src/field-guide-controls-v137.mjs';
import {attachAtmosphereGuide} from '../src/atmosphere-guide-bridge-v137.mjs';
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
 getBoundingClientRect(){return {width:844,height:390};}getContext(){return null;}
 addEventListener(t,fn){(this.listeners[t]??=[]).push(fn);}removeEventListener(t,fn){this.listeners[t]=(this.listeners[t]||[]).filter(x=>x!==fn);}
 fire(type,e={}){(this.listeners[type]||[]).forEach(f=>f(e));}
 focus(){if(!this.disabled&&!this.hidden)document.activeElement=this;}
 querySelector(s){const match=c=>s.startsWith('.')?c.className.split(' ').includes(s.slice(1)):s.startsWith('#')?c.id===s.slice(1):s.startsWith('[data-guide-action=')?c.dataset.guideAction===s.match(/"(.*)"/)[1]:false;for(const n of this.children){if(match(n))return n;const r=n.querySelector(s);if(r)return r;}return null;}
}
const ids=new Map(),body=new El('body');globalThis.document={body,activeElement:body,createElement:t=>new El(t),getElementById:id=>ids.get(id)};
let r=0;globalThis.requestAnimationFrame=()=>++r;globalThis.cancelAnimationFrame=()=>{};globalThis.ResizeObserver=class{observe(){}disconnect(){}};globalThis.devicePixelRatio=1;
function create(id,tag,parent){const e=new El(tag);e.id=id;ids.set(id,e);parent.append(e);return e;}
const guide=create('guide','section',body),archive=create('archive','div',guide);archive.className='archive-body';const buttons=create('object-list','nav',archive),view=create('object-view','div',archive),host=create('model-host','div',view),tools=create('model-tools','div',view);tools.className='model-tools';const info=create('object-info','article',archive);for(const id of ['model-name','model-category','model-fact','model-description','model-note','model-source','model-parts'])create(id,'p',info);const atmo=create('guide-atmosphere','button',guide);atmo.textContent='Atmosphere library';const slot=create('guide-atmosphere-slot','div',guide);
const wait=async pred=>{for(let i=0;i<400;i++){if(pred())return;await new Promise(r=>setTimeout(r,10));}throw Error('source load timed out')};
let g=new ModelGuide(host,buttons,guide,'low',{id:'ship',query:'Surveyor',category:'Vehicles & crew'});await wait(()=>!!g.model);assert.equal(g.id,'ship');assert(g.model.userData.setAccess);assert.equal(g.rows.size,OBJECTS.length);assert.equal(OBJECTS.length,46,'historical 37 models plus nine source-backed astronomy entries');assert(OBJECTS.some(o=>o.id==='phobos-willner-shape'&&o.name.includes('Phobos')),'actual Phobos source exhibit present');assert.equal(g.count.textContent,'1 of 46 models');assert.equal(g.rows.get('ship').attrs['aria-pressed'],'true');
const open=()=>g.extra.querySelector('[data-guide-action="access"]');let b=open();b.focus();b.fire('click');assert(g.opened);assert.notEqual(open(),b);assert.equal(document.activeElement,open());assert.equal(open().textContent,'Close hatch');
g.search.value='nO-SuCh-OBJect';g.applyFilters();assert(g.visible.length===0);assert.match(g.count.textContent,/No matching models.*Current preview remains Surveyor/);assert(g.model);g.search.value='Surveyor';g.applyFilters();
await g.select('hab','original');assert(g.model.userData.archiveSource?.sourceOnly);assert.match(ids.get('model-description').textContent,/original supplied/);assert.equal(g.snapshot().variant,'original');g.search.value='MDRS';g.category.value='Vehicles & crew';g.applyFilters();assert.equal(g.rows.get('hab').hidden,false);
let snapshot;const bridge=attachAtmosphereGuide({root:guide,button:atmo,slot,onOpen:()=>{snapshot=g.snapshot();g.destroy();g=null;},onClose:()=>{g=new ModelGuide(host,buttons,guide,'low',snapshot);}});bridge.open();assert(g===null&&archive.hidden&&!slot.hidden);assert.equal(slot.children[0].title,'ASTRA atmosphere asset preview');bridge.close();await wait(()=>!!g.model);assert(g.model.userData.archiveSource?.sourceOnly);assert.equal(g.id,'hab');assert.equal(g.variant,'original');assert.equal(g.search.value,'MDRS');assert.equal(g.category.value,'Vehicles & crew');assert(!archive.hidden&&slot.hidden);assert.equal(atmo.attrs['aria-expanded'],'false');
const compare=g.extra.querySelector('[data-guide-action="compare-scan"]');compare.focus();compare.fire('click');await wait(()=>g.model?.userData.habExteriorRepair);assert.equal(g.variant,'exterior');assert.equal(document.activeElement,g.extra.querySelector('[data-guide-action="compare-scan"]'));assert.equal(g.model.getObjectByName('scan').visible,false);g.destroy();bridge.destroy();assert.equal(host.children.length,0);assert.equal(buttons.parent,archive);console.log('PASS source 46-model guide, actual access hatch, keyboard focus after button rebuild, explicit filtered-out preview, actual original MDRS selection/query/category restored after atmosphere, async compare focus and teardown');
