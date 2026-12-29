import {stationTrackingSummary} from '../src/astra-target-view-v190.mjs';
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

const epoch=Date.parse('2026-12-27T14:35:36.848Z'),body=id=>BODIES.find(x=>x.id===id),names=['ariel','umbriel','titania','oberon','miranda'];
Date.now=()=>epoch;
const mission={celestialReference:{mode:DATED_URANIAN_SNAPSHOT,epochMs:epoch},astraFlight:{speedScale:3,precision:false}},f=createGameNavigation(mission,body('mars'),startFlight,epoch);mission.astraNavigation=f;
assert(engage(f,body('earth'),gameBodyCenter(f,'earth',epoch),{speed:300,warp:1}));let closed=0,engaged=0,viewed=[];

const w={m:mission,settings:{camera:'first-person'},_stationExteriorTracking:true,_stationExteriorMode:'target',_stationViewTarget:'ganymede',stage:{host:{dataset:{stationViewContact:'ganymede',stationTargetTracking:'automatic · ganymede'}}}};
const prior=JSON.stringify(mission),open=()=>openNavigation({mission,pilot:{scale(){},precision(){},cruise(){},expedition(){}},worldOwned:true,onClose:()=>closed++,onCourse:()=>engaged++,canTargetView:()=>true,onTargetView:id=>viewed.push(id),nearbyCameraTarget:()=>({id:'mars',rangeKm:12000}),onNearbyView(){},cameraTrackingStatus:()=>stationTrackingSummary(w)});
let close=open(),status=shadow.getElementById('camera-tracking');assert(!status.hidden);assert.match(status.textContent,/Cockpit view.*independent seated gaze.*Exterior preset: camera-only target Ganymede.*Game target Earth unchanged/);assert.equal(JSON.stringify(mission),prior);close();
w.settings.camera='third-person';close=open();status=shadow.getElementById('camera-tracking');assert(!status.hidden);assert.match(status.textContent,/Camera tracks Ganymede/);assert.equal(JSON.stringify(mission),prior);close();
w.settings.camera='first-person';w._stationExteriorTracking=false;w._stationExteriorMode='chase';close=open();status=shadow.getElementById('camera-tracking');assert(!status.hidden);assert.match(status.textContent,/Cockpit view.*Exterior preset: manual ship-following view/);assert.equal(JSON.stringify(mission),prior);close();
w.settings.camera='third-person';close=open();status=shadow.getElementById('camera-tracking');assert(!status.hidden);assert.match(status.textContent,/Manual ship-following view · steering turns the sky/);assert.equal(JSON.stringify(mission),prior);close();assert.equal(engaged,0);assert.deepEqual(viewed,[]);console.log('PASS native actual NAV shadow DOM FPP/TPP and manual labels, no route mutation');
