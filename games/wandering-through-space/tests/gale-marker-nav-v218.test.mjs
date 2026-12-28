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

const b=BODIES.find(x=>x.id==='mars'),f=startFlight(b,positionKm('mars'));f.route=null;const m={astraNavigation:f,astraFlight:{precision:false}},state=JSON.stringify(m);let enabled=false,available=true,closed=0,calls=0;const open=pilot=>openNavigation({mission:m,worldOwned:true,pilot,onClose(){closed++},galeMarkerAvailable:()=>available,galeMarkerEnabled:()=>enabled,onGaleMarkerToggle(){enabled=!enabled;calls++}});
let close=open(true),target=shadow.getElementById('target'),action=shadow.getElementById('gale-source-marker-toggle');
assert(!action.hidden&&!action.disabled);target.value='earth';target.onchange();assert(action.hidden);action.onclick();assert.equal(calls,0);target.value='mars';target.onchange();available=false;target.onchange();assert(action.hidden&&action.disabled);action.onclick();assert.equal(calls,0);available=true;target.onchange();action.onclick();assert.equal(calls,1);assert.equal(closed,1);assert(enabled);
close=open(true);action=shadow.getElementById('gale-source-marker-toggle');assert.match(action.textContent,/Hide Gale/);available=false;action.onclick();assert.equal(calls,2);assert.equal(closed,2);assert(!enabled);close=open(false);action=shadow.getElementById('gale-source-marker-toggle');assert(action.hidden);action.onclick();assert.equal(calls,2);close();assert.equal(JSON.stringify(m),state);console.log('PASS actual NAV optional marker only and state unchanged');
