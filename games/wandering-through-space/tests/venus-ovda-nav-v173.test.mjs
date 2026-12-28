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
const body=BODIES.find(x=>x.id==='venus'),f=startFlight(body,positionKm('venus')),m={astraNavigation:f},state=JSON.stringify(m);let surface=0,ovda=0,closed=0;
const open=()=>openNavigation({mission:m,worldOwned:true,onClose:()=>closed++,onSurface:id=>{assert.equal(id,'venus');surface++;},onOvdaObservation:()=>ovda++});
let close=open(),s=shadow.getElementById('surface'),o=shadow.getElementById('ovda-observation'),hint=shadow.getElementById('surface-hint'),target=shadow.getElementById('target');assert(!s.hidden&&!o.hidden&&!o.disabled);assert.match(s.textContent,/illustrative surface survey/);assert.match(hint.textContent,/no walking/);
target.value='mars';target.onchange();assert(o.hidden&&o.disabled);o.onclick();assert.equal(ovda,0);assert.equal(closed,0);
target.value='venus';target.onchange();assert(!o.hidden);f.phase='Manual';o.onclick();assert.equal(ovda,0);assert(o.hidden);f.phase='Station keeping';target.onchange();assert(!o.hidden);o.onclick();assert.equal(ovda,1);assert.equal(surface,0);assert.equal(closed,1);assert.equal(JSON.stringify(m),state);
close=open();s=shadow.getElementById('surface');o=shadow.getElementById('ovda-observation');assert(!s.hidden&&!o.hidden);s.onclick();assert.equal(surface,1);assert.equal(ovda,1);assert.equal(closed,2);assert.equal(JSON.stringify(m),state);
close=open();target=shadow.getElementById('target');target.value='earth';target.onchange();assert(shadow.getElementById('ovda-observation').hidden);const ref=shadow.getElementById('saturn-reference'),photo=shadow.getElementById('saturn-portrait');assert(ref.hidden);assert(!photo.src);target.value='saturn';target.onchange();assert(!ref.hidden);assert(!photo.src);assert(shadow.getElementById('surface').hidden);ref.open=true;ref.ontoggle();assert.match(photo.src,/cassini-pia06193-portrait.webp$/);target.value='earth';target.onchange();assert(ref.hidden&&!ref.open);const wr=shadow.getElementById('webb-reference'),wp=shadow.getElementById('webb-portrait');assert(wr.hidden);target.value='uranus';target.onchange();assert(!wr.hidden);assert(!wp.src);assert(shadow.getElementById('surface').hidden);wr.open=true;wr.ontoggle();assert.match(wp.src,/uranus\/webb-weic2332a.jpg$/);assert.match(shadow.getElementById('webb-credit').textContent,/4 September 2023/);target.value='neptune';target.onchange();assert(!wr.hidden&&!wr.open);assert(!wp.dataset.loaded);assert(shadow.getElementById('surface').hidden);wr.open=true;wr.ontoggle();assert.match(wp.src,/neptune\/webb-weic2214a.webp$/);const od=shadow.getElementById('opal-neptune-reference'),oi=shadow.getElementById('opal-neptune-map');assert(!od.hidden);assert(!oi.src);od.open=true;od.ontoggle();assert.match(oi.src,/opal-neptune-2018c-observed.png$/);assert.match(shadow.getElementById('webb-credit').textContent,/12 July 2022/);target.value='earth';target.onchange();assert(wr.hidden&&!wr.open);assert(od.hidden&&!od.open);assert.equal(JSON.stringify(m),state);close();
console.log('PASS actual .55.5 navigation console two independent Venus choices, preview and lost-station guard, exact selected callback and unchanged course state.');

// Opening the actual console for an active explicitly accelerated course
// must not silently change the draft's recorded mode, speed or multiplier.
function verifyPace(speed,warp,active){
 const q=startFlight(body,positionKm('venus'));q.speed=speed;q.warp=warp;if(active){q.lock=null;q.phase='Cruise';q.route={start:q.position.slice(),approach:q.offset.slice(),t:1,duration:speed===0?17:200};}
 const mm={astraNavigation:q},before=JSON.stringify(mm),x=openNavigation({mission:mm,worldOwned:true,onClose(){}});
 const pace=shadow.getElementById('pace'),v=shadow.getElementById('speed'),w=shadow.getElementById('warp');
 const demo=active&&(speed===0||warp>1);assert.equal(pace.value,demo?'demo':'scale');assert.equal(String(v.value),demo&&speed===0?'':String(speed||300));assert.equal(Number(w.value),demo?warp:1);assert.equal(w.disabled,!demo);assert.equal(JSON.stringify(mm),before);x();
}
verifyPace(0,1,true);verifyPace(500,12,true);verifyPace(700,1,true);verifyPace(0,1,false);verifyPace(500,12,false);
console.log('PASS active course display restores explicit recorded pace; fresh and inactive courses stay safe 1×.');
