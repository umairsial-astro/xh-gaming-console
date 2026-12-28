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
const b=BODIES.find(x=>x.id==='moon'),f=startFlight(b,positionKm('moon')),m={astraNavigation:f},state=JSON.stringify(m);
let calls=[],closed=0;const open=()=>openNavigation({mission:m,worldOwned:true,onClose(){closed++;},onSurface:(id,site)=>calls.push([id,site]),onOvdaObservation(){throw Error('unexpected observation');}});
let close=open(),apollo=shadow.getElementById('surface'),tycho=shadow.getElementById('tycho-survey'),hint=shadow.getElementById('surface-hint'),target=shadow.getElementById('target');
assert(!apollo.hidden&&!tycho.hidden&&!tycho.disabled);assert.match(apollo.textContent,/Apollo 11/);assert.match(tycho.textContent,/Tycho western flank/);assert.match(hint.textContent,/Separate measured local crops/);
target.value='mars';target.onchange();assert(tycho.hidden&&tycho.disabled);tycho.onclick();assert.equal(calls.length,0);assert.equal(closed,0);
target.value='moon';target.onchange();assert(!tycho.hidden);f.phase='Manual';tycho.onclick();assert.equal(calls.length,0);assert(tycho.hidden);f.phase='Station keeping';target.onchange();assert(!tycho.hidden);tycho.onclick();assert.deepEqual(calls,[['moon',{site:'tycho-west-flank'}]]);assert.equal(closed,1);assert.equal(JSON.stringify(m),state);
close=open();apollo=shadow.getElementById('surface');apollo.onclick();assert.deepEqual(calls[1],['moon',undefined]);assert.equal(closed,2);assert.equal(JSON.stringify(m),state);
close=open();target=shadow.getElementById('target');target.value='venus';target.onchange();assert(shadow.getElementById('tycho-survey').hidden);target.value='moon';target.onchange();assert(!shadow.getElementById('tycho-survey').hidden);close();assert.equal(JSON.stringify(m),state);
console.log('PASS actual NAV two explicit distinct lunar surfaces, source-labelled choices, previews/unauthorized return guard, exact callbacks, no course changes.');
