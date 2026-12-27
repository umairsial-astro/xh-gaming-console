import assert from 'node:assert/strict';
import {overviewPoint,surveyBodyOverview,mountSurveyBodyOverview,clearSurveyBodyOverview} from '../src/survey-body-overview-v190.mjs';
class Node{
 constructor(tag){this.tagName=tag;this.children=[];this.style={};this.attrs={};this.listeners={};this.textContent='';this.open=false;this.hidden=false;}
 append(...n){this.children.push(...n);for(const x of n)x.parent=this;}replaceChildren(...n){this.children=[];this.append(...n);}insertAdjacentElement(_,n){this.parent.append(n);}setAttribute(k,v){this.attrs[k]=v;}removeAttribute(k){if(k==='src')delete this._src;delete this.attrs[k];}addEventListener(k,f){this.listeners[k]=f;}removeEventListener(k){delete this.listeners[k];}remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);}
 set src(v){this._src=v;this.requests=(this.requests||0)+1;}get src(){return this._src;}
}
const root=new Node('div'),anchor=new Node('p');root.append(anchor);
const doc={getElementById:id=>id==='waypoint-label'?anchor:null,createElement:t=>new Node(t),createTextNode:t=>Object.assign(new Node('text'),{textContent:t})};
const locate=(lat,lon)=>(x,z)=>Number.isFinite(x+z)?{latitudeDeg:lat-z/100000,longitudeDeg:lon+x/100000}:null;
const w={m:{owner:'astra',anchor:[1,2,3],markers:[{x:4,z:5}]},planetSurface:{active:true,measured:true,id:'mars',field:{measuredSourceValidated:true,geoAt:locate(-4.600006603033128,137.40000945256153)},position:{x:20,z:30},anchor:{x:0,z:0}}};
const unchanged=JSON.stringify(w.m),model=surveyBodyOverview(w.planetSurface);
assert.equal(model.source.name,'Mars');assert(model.player.x>model.beacon.x&&model.player.y>model.beacon.y);
assert.deepEqual(overviewPoint({latitudeDeg:90,longitudeDeg:180}),{x:0,y:0,latitudeDeg:90,longitudeDeg:-180});assert.equal(overviewPoint({latitudeDeg:91,longitudeDeg:0}),null);
assert(mountSurveyBodyOverview(w,doc));let details=root.children[1],box=details.children[2],image=box.children[0],status=details.children[1];assert(!image.src);assert(box.hidden);details.open=true;details.listeners.toggle();assert.match(image.src,/Mars-MDIM21-high.webp$/);assert.equal(image.requests,1);image.naturalWidth=2048;image.naturalHeight=1024;image.onload();assert(!box.hidden);assert.equal(box.children[2].style.left,model.player.x+'%');assert.equal(box.children[2].style.top,model.player.y+'%');assert.match(details.children[3].textContent,/display precision, not accuracy/);
w.planetSurface.position.x=32;mountSurveyBodyOverview(w,doc);assert.equal(root.children[1],details);assert.equal(image.requests,1);assert.notEqual(box.children[2].style.left,model.player.x+'%');assert.equal(JSON.stringify(w.m),unchanged);
clearSurveyBodyOverview(w);assert.equal(root.children.length,1);assert(!image.src);image.onload();assert.equal(root.children.length,1);
w.planetSurface={active:true,measured:true,id:'moon',field:{geographicSourceValidated:true,geoAt:locate(.67408,23.47297)},anchor:{x:0,z:0},position:{x:0,z:0}};
assert(mountSurveyBodyOverview(w,doc));details=root.children[1];box=details.children[2];image=box.children[0];status=details.children[1];assert(!image.src);details.open=true;details.listeners.toggle();assert.match(image.src,/Moon-low.webp$/);image.naturalWidth=100;image.naturalHeight=100;image.onload();assert(box.hidden);assert.match(status.children[0].textContent,/No substitute map/);status.children[1].listeners.click();image.naturalWidth=1000;image.naturalHeight=500;image.onload();assert(!box.hidden);
for(const id of ['earth','mercury','pluto','venus']){w.planetSurface={...w.planetSurface,id};assert.equal(mountSurveyBodyOverview(w,doc),false);assert.equal(root.children.length,1);}
w.planetSurface={active:true,measured:false,id:'mars',field:{measuredSourceValidated:true,geoAt:locate(0,0)},anchor:{x:0,z:0},position:{x:0,z:0}};assert.equal(surveyBodyOverview(w.planetSurface),null);
assert.equal(JSON.stringify(w.m),unchanged);console.log('PASS registered-only Mars / Moon context, source-backed geographic projection, lazy load, failed aspect ratio and retry, exact local position updates, cleanup and no save or state mutation.');
