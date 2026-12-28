import {createRequire} from 'node:module';
const requireCanvas=createRequire(import.meta.url),{createCanvas}=requireCanvas('@napi-rs/canvas');
import assert from 'node:assert/strict';
import {openNavigation} from '../src/navigation-v160.mjs';
import {BODIES,positionKm} from '../src/cosmos-data-v160.mjs';
import {startFlight} from '../src/navigation-flight-v160.mjs';
let shadow=null;
class El{
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.style={};this.dataset={};this.hidden=false;this.disabled=false;this.value='';this.textContent='';this.validity={badInput:false};this.attrs=new Map();}
 setAttribute(k,v){this.attrs.set(k,String(v));}
 appendChild(e){this.children.push(e);return e;}append(e){return this.appendChild(e);}
 attachShadow(){shadow=new Shadow;return shadow;}
 showModal(){this.open=true;}close(){this.open=false;}remove(){this.removed=true;}
 getContext(k){if(k!=='2d')return null;this.width=this.id==='view'?720:400;this.height=this.id==='course'?140:300;return (this.canvas??=createCanvas(this.id==='view'?720:400,this.id==='course'?140:300)).getContext('2d');}
 replaceChildren(){this.children=[];this.value='';}
 add(e){this.children.push(e);if(!this.value)this.value=e.value;}
 blur(){} after(...nodes){for(const n of nodes){if(n.id)shadow.ids.set(n.id,n);if(n.tagName==='LABEL'&&n._html?.includes('id="altitude"')){const e=new El('input');e.id='altitude';shadow.ids.set(e.id,e);}}}
 set innerHTML(v){this._html=v;}get innerHTML(){return this._html;}
}
class Shadow extends El{
 constructor(){super();this.ids=new Map();this.progress=new El('progress');this.activeElement=null;}
 set innerHTML(s){for(const found of s.matchAll(/<(\w+)[^>]*\bid="([^"]+)"[^>]*>/g)){const e=new El(found[1]);e.id=found[2];e.hidden=found[0].includes(' hidden');this.ids.set(e.id,e);}}
 getElementById(id){return this.ids.get(id)||null;}querySelector(sel){return sel==='progress'?this.progress:null;}querySelectorAll(){return [];}
}
globalThis.document={createElement:t=>new El(t),body:new El('body'),addEventListener(){},hidden:false};globalThis.window={addEventListener(){}};globalThis.Option=class{constructor(text,value){this.text=text;this.value=value;}};globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};

const b=BODIES.find(x=>x.id==='enceladus'),reference={mode:'horizons-snapshot-v184-uranian',epochMs:Date.parse('2026-12-27T12:00Z')},f=startFlight(b,positionKm('enceladus'));f.celestialReference=reference;f.route=null;const m={astraNavigation:f},state=JSON.stringify(m);let calls=0,closed=0;const open=()=>openNavigation({mission:m,worldOwned:true,onClose(){closed++;},onSurface(){throw Error('unexpected landing');},onEnceladusObservation(){calls++;}});
let close=open(),action=shadow.getElementById('enceladus-observation'),landing=shadow.getElementById('surface'),hint=shadow.getElementById('surface-hint'),target=shadow.getElementById('target');assert(!action.hidden&&!action.disabled);assert(landing.hidden);assert.match(hint.textContent,/no walking or landing/);
target.value='earth';target.onchange();assert(action.hidden);action.onclick();assert.equal(calls,0);target.value='enceladus';target.onchange();assert(!action.hidden);
for(const [key,bad] of [['phase','Manual'],['phase','Clearance hold'],['lock','mars'],['route',{}],['celestialReference',null]]){const good=f[key];f[key]=bad;action.onclick();assert(action.hidden);assert.equal(calls,0);f[key]=good;target.onchange();assert(!action.hidden);}
action.onclick();assert.equal(closed,1);assert.equal(calls,1);assert.equal(JSON.stringify(m),state);console.log('PASS actual dated Enceladus NAV observation-only gate');
