import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {gameBodyCenter,gameCelestialSource,createGameNavigation} from '../src/game-celestial-reference-v177.mjs';
import {DATED_URANIAN_SNAPSHOT,DATED_OUTER_MOONS_SNAPSHOT,APPROX_SNAPSHOT} from '../src/game-celestial-reference-mode-v177.mjs';
import {rangeLabel} from '../src/course-watch-v161.mjs';
const require=createRequire(import.meta.url),{createCanvas}=require('@napi-rs/canvas');
import {openNavigation} from '../src/navigation-v160.mjs';
import {BODIES,positionKm} from '../src/cosmos-data-v160.mjs';
import {startFlight,engage} from '../src/navigation-flight-v160.mjs';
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
globalThis.document={createElement:t=>new El(t),body:new El('body'),addEventListener(){},hidden:false};globalThis.window={addEventListener(){}};globalThis.Option=class{constructor(text,value){this.text=text;this.value=value;}};let nextFrame;globalThis.requestAnimationFrame=fn=>{nextFrame=fn;return 1;};globalThis.cancelAnimationFrame=()=>{nextFrame=null;};


import {ASTRA_INSPECTION_VIEWS,canStationInspection,frameStationInspection} from '../src/astra-target-view-v190.mjs';
import * as T from '../vendor/three/three.module.min.js';
const epoch=Date.parse('2026-12-27T14:35:36.848Z'),body=id=>BODIES.find(x=>x.id===id);Date.now=()=>epoch;
const mission={celestialReference:{mode:DATED_URANIAN_SNAPSHOT,epochMs:epoch},astraFlight:{active:true,speedScale:3,precision:false,cameraYaw:.4,cameraElevation:.2,yaw:.12,pitch:.03,bank:.02,velocityGameMps:[1,2,3],lookYaw:.4,lookPitch:-.1}},f=createGameNavigation(mission,body('mars'),startFlight,epoch);mission.astraNavigation=f;
assert(engage(f,body('earth'),gameBodyCenter(f,'earth',epoch),{speed:300,warp:1}));
const clone=()=>JSON.stringify(mission),nav=JSON.stringify(f),noncamera=()=>JSON.stringify(Object.fromEntries(Object.entries(mission.astraFlight).filter(([k])=>k!=='cameraYaw'&&k!=='cameraElevation')));
const world={m:mission,settings:{camera:'first-person'},root:{hidden:false},_carrierView:{deck:{}},_astraPilotVisual:{root:new T.Group()},activeAstra:()=>true,overlay:'navigation',requireDeferredHoverSource:()=>true};
let closed=0,course=0,views=[];
const before=clone();assert(canStationInspection(world));assert.equal(frameStationInspection(world,'forward-quarter'),null);assert.equal(clone(),before);
const options={mission,pilot:{scale(){},precision(){},cruise(){},expedition(){}},worldOwned:true,onClose:()=>{closed++;world.overlay=null;},onCourse:()=>course++,inspectionViews:ASTRA_INSPECTION_VIEWS,openInspectionPanel:true,canInspectionView:()=>canStationInspection(world),onInspectionView:id=>{assert.equal(world.overlay,null);views.push(frameStationInspection(world,id));}};
let close=openNavigation(options);const panel=shadow.getElementById('astra-inspection-views'),select=shadow.getElementById('inspection-preset'),button=shadow.getElementById('inspection-view');assert(!panel.hidden&&panel.open&&!button.disabled);assert.deepEqual(select.children.map(o=>[o.value,o.text]),ASTRA_INSPECTION_VIEWS.map(v=>[v.id,v.label]));
select.value='not-real';select.onchange();assert(button.disabled);button.onclick();assert.equal(closed,0);assert.equal(clone(),before);assert.equal(views.length,0);
select.value='underside';select.onchange();assert(!button.disabled);const q0=noncamera();button.onclick();assert.equal(closed,1);assert.equal(views[0].id,'underside');assert.equal(world.settings.camera,'third-person');assert.equal(world._stationExteriorMode,'orbit');assert.equal(world._stationCameraRelative,true);assert.equal(world._stationExteriorTracking,false);assert.equal(JSON.stringify(f),nav);assert.equal(noncamera(),q0);assert.equal(course,0);
// No source ready, wrong ID, hidden world, ground/local chapter or stale overlay
// must not mutate camera, active route or other controls.
const committed=clone();for(const [setup,undo] of [
 [()=>world.requireDeferredHoverSource=()=>false,()=>world.requireDeferredHoverSource=()=>true],
 [()=>world.disposed=true,()=>world.disposed=false],[()=>world.overlay='navigation',()=>world.overlay=null],
 [()=>world.root.hidden=true,()=>world.root.hidden=false],[()=>world.m.astraGroundChapter={},()=>delete world.m.astraGroundChapter],
 [()=>world.planetSurface={active:true},()=>delete world.planetSurface],[()=>world.crewDeck={active:true},()=>delete world.crewDeck],
 [()=>world._carrierView.deck=null,()=>world._carrierView.deck={}]
]){setup();const snap=clone();assert.equal(frameStationInspection(world,'port'),null);assert.equal(clone(),snap);undo();}assert.equal(frameStationInspection(world,'not-real'),null);assert.equal(clone(),committed);
const original=ASTRA_INSPECTION_VIEWS.map(v=>v.id);assert.equal(new Set(original).size,6);for(const v of ASTRA_INSPECTION_VIEWS){world._stationInspectionFrame={distance:.4};assert(frameStationInspection(world,v.id));assert.deepEqual(world._stationInspectionFrame,{distance:null,snap:true});assert.equal(JSON.stringify(f),nav);assert.equal(noncamera(),q0);}
world.overlay='navigation';close=openNavigation({...options,pilot:null});assert(shadow.getElementById('astra-inspection-views').hidden);close();
world.overlay='navigation';close=openNavigation({...options,worldOwned:false});assert(shadow.getElementById('astra-inspection-views').hidden);close();
console.log('PASS real navigation dialog preset options, invalid selection, camera-only callback after closing, all six source angles, source/ground/overlay guards, original active route/heading/velocity/gaze unchanged and no controls in crew/non-world console.');
