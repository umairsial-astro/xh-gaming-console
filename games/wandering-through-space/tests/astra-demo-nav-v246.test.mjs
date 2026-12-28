import assert from 'node:assert/strict';
import {openNavigation} from '../src/navigation-v160.mjs';
import {BODIES} from '../src/cosmos-data-v160.mjs';
import {startFlight,engage,step,release} from '../src/navigation-flight-v160.mjs';
import {createGameNavigation,gameBodyCenter} from '../src/game-celestial-reference-v177.mjs';
let shadow=null;
class El{
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.style={};this.dataset={};this.hidden=false;this.disabled=false;this.value='';this.textContent='';this.validity={badInput:false};this.attrs=new Map();}
 setAttribute(k,v){this.attrs.set(k,String(v));}
 appendChild(e){this.children.push(e);return e;}append(e){return this.appendChild(e);}
 attachShadow(){shadow=new Shadow;return shadow;}
 showModal(){this.open=true;}close(){this.open=false;}remove(){this.removed=true;}
 getContext(k){if(k!=='2d')return null;this.width=this.id==='view'?720:400;this.height=this.id==='course'?140:300;const c=this.ctx??={canvas:this};for(const n of ['clearRect','fillRect','strokeRect','fillText','save','restore','translate','rotate','beginPath','moveTo','lineTo','arc','stroke','fill','setLineDash'])c[n]??=()=>{};return c;}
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
globalThis.document={createElement:t=>new El(t),body:new El('body'),addEventListener(){},hidden:false};globalThis.window={addEventListener(){}};globalThis.Option=class{constructor(text,value){this.text=text;this.value=value;}};let nextFrame;globalThis.requestAnimationFrame=fn=>{nextFrame=fn;return 1;};globalThis.cancelAnimationFrame=()=>{};

const epoch=Date.parse('2026-12-28T21:46:35.223Z'),body=id=>BODIES.find(b=>b.id===id),mission={celestialReference:{mode:'horizons-snapshot-v184-uranian',epochMs:epoch}},f=mission.astraNavigation=createGameNavigation(mission,body('mars'),startFlight,epoch),center=id=>gameBodyCenter(f,id,epoch);
const close=openNavigation({mission,worldOwned:true,onClose(){}});shadow.getElementById('calculator').open=true;
for(const [config,compressed] of [[{pace:'demo',speed:0,warp:1},true],[{pace:'demo',speed:10000,warp:100},true],[{pace:'scale',speed:300},false]]){
 const target=shadow.getElementById('target');target.value='europa';target.onchange();
 assert(engage(f,body('europa'),center('europa'),config));for(let i=0;i<20;i++)step(f,.1,center,new Set());assert(f.route);const before=JSON.stringify(mission); nextFrame(performance.now()+20); 
 const state=shadow.getElementById('state').textContent,measure=shadow.getElementById('measurements').textContent;
 assert.equal(state.includes('fictional compressed demo'),compressed);assert.equal(measure.includes('Current fictional compressed demo rate'),compressed);assert(state.includes(Math.hypot(...f.velocity).toLocaleString('en-US',{maximumFractionDigits:6})+' game km/s'));assert.equal(JSON.stringify(mission),before);console.log(state);
 release(f);
}
close();
