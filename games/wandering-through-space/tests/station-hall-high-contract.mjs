import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import * as T from '../vendor/three/three.module.min.js';
const changed=await readFile(new URL('../src/station-design-v168.mjs',import.meta.url),'utf8');
const exported=async s=>(await import('data:text/javascript,'+encodeURIComponent(s.slice(s.indexOf('export function neutralStationMaterial'),s.indexOf('export async function installStationDesign'))))).neutralStationMaterial;
const fix=await exported(changed),old=source=>fix(source,{hallSourceDetail:false}),maps=Array.from({length:6},()=>new T.Texture()),src=new T.MeshStandardMaterial({color:0xabcdef,map:maps[0],normalMap:maps[1],roughnessMap:maps[2],metalnessMap:maps[3],aoMap:maps[4],emissiveMap:maps[5],roughness:.5,metalness:.27});src.name='hall__1___Default';
const b=old(src),a=fix(src,{hallSourceDetail:true});assert.equal(b.map,null);assert.equal(a.map,src.map);assert.equal(src.color.getHex(),0xabcdef);assert.equal(a.color.getHex(),0xffffff);for(const k of ['normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap','roughness','metalness','opacity','transparent','side','emissiveIntensity'])assert.equal(a[k],b[k],k);
for(const n of ['seat_ChairMain_002','Viewport','screen_001','Amber','XH_Black_Logo','XH_Pearl_White_Metal','hall__1___Default_old']){src.name=n;const a=fix(src,{hallSourceDetail:true}),b=old(src);for(const k of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap','aoMap','roughness','metalness','opacity','emissiveIntensity'])assert.equal(a[k],b[k],n+k);assert.deepEqual(a.color.toArray(),b.color.toArray());}
src.name='hall__1___Default';src.map=null;assert.equal(fix(src,{hallSourceDetail:true}).map,null);assert.deepEqual(fix(src,{hallSourceDetail:true}).color.toArray(),old(src).color.toArray());console.log('PASS exact patch preserves original shared hall map identity, source scalars/other PBR channels and all nonhall materials; absent map unchanged.');
const carrier=await readFile(new URL('../src/carrier-art-dock-clearance-v141.mjs',import.meta.url),'utf8'),loader=await readFile(new URL('../src/astra-original-carrier-v116.mjs',import.meta.url),'utf8');
const mockMake=async (software,quality)=>{
 let given=null;const invoke=new Function('makeStationOrbitScene','loadAstraOriginalCarrier','cloneSurveyor','T','interiorReflections','footShadow','requestCarrierHovercar',carrier.slice(carrier.indexOf('export async function makeCarrierView'),carrier.indexOf('function makeCabin')).replace('export async function','async function')+'\nreturn makeCarrierView;');
 const make=invoke(()=>({world:new T.Group(),scene:new T.Scene()}),async opts=>{given=opts;return new T.Group();},()=>{const g=new T.Group();g.userData={isActual:true,setAccess(){},setGear(){}};return g;},T,()=>null,()=>new T.Group(),async()=>true);
 const bg=()=>{}; // supplied scene needs sky metadata from actual helper
 const fixed=invoke(()=>{const scene=new T.Scene();scene.userData.sky={day:0};return {world:new T.Group(),scene};},async opts=>{given=opts;return new T.Group();},()=>{const g=new T.Group();g.userData={isActual:true,setAccess(){},setGear(){}};return g;},T,()=>null,()=>new T.Group(),async()=>true);
 await fixed({source:{userData:{materialsReady:Promise.resolve(),sourceTriangles:1}},software,quality});return given;
};
const getDeck=new Function('T','ASTRA_SECTIONS','files','layout','ensureAstraSection','disposeAstraCarrierDeck','installStationDesign',loader.slice(loader.indexOf('export async function loadAstraCarrierDeck'),loader.indexOf('export function astraZone')).replace('export async function','async function')+'\nreturn loadAstraCarrierDeck;')(T,[],{low:{materials:async()=>({default:{}})},high:{materials:async()=>({default:{}})}},{doors:[]},async()=>null,()=>{},async()=>{});
src.name='hall__1___Default';src.map=maps[0];
for(const software of [true,false])for(const quality of ['low','balanced','high']){
 const opts=await mockMake(software,quality),deck=await getDeck(opts),s=deck.userData.astra,wanted=!software||quality==='high';assert.equal(s.hallSourceDetail,wanted);assert.equal(s.lod,software||quality==='low'?'low':'high');const actual=fix(src,{hallSourceDetail:s.hallSourceDetail}),expected=wanted?fix(src,{hallSourceDetail:true}):old(src);assert.equal(actual.map,expected.map);assert.deepEqual(actual.color.toArray(),expected.color.toArray());console.log('PASS route',software?'CPU':'GPU',quality,s.lod,wanted?'native atlas':'baseline');
}
assert.equal(fix(src).map,old(src).map);assert(changed.includes('hallSourceDetail:state.hallSourceDetail===true'));
// Exact current menu lifecycle: pause/show destroys the prior world;
// settings commit saves selected quality; resume reconstructs world using
// current settings. Source-model geometry test remains separate.
const menu=await readFile(new URL('../src/menu-v142.mjs',import.meta.url),'utf8'),worldSource=await readFile(new URL('../src/surface-world-motion-carrier-mars-v125.mjs',import.meta.url),'utf8');
const slice=(start,end)=>menu.slice(menu.indexOf(start),menu.indexOf(end));
const code=slice('function show(id)','\nfunction ') // slice uses first global occurrence, so select explicit following function instead below
const getFunction=(name)=>{let start=menu.indexOf('function '+name+'(');assert(start>=0);let end=menu.indexOf('\nfunction ',start+1),alt=menu.indexOf('\nasync function ',start+1);if(alt>=0&&(end<0||alt<end))end=alt;return menu.slice(start,end);};
assert(menu.includes('world=new PreparedSurfaceWorld($(\'crash\'),loadingMission,settings,'));
assert(worldSource.includes('makeCarrierView({source:this.ship,software:this.software,quality:this.settings.quality})'));
const exercise=new Function('assert',`
let current='crash',panels=['crash','pause-menu','settings'],visualToken=0,startupAbort=null,startup=null,worldDestroyed=0,world={destroy(){worldDestroyed++}},mission={phase:'crash-site'},settings={quality:'balanced'},returnTo='pause-menu';
const controls={quality:{value:'high'},sound:{value:'true'},masterVolume:{value:'65'},camera:{value:'first-person'},sensitivity:{value:'1'},mobileControls:{value:'joystick'},invertY:{checked:false},reducedMotion:{checked:false},externalMic:{checked:false},onlineCTX:{checked:false}};
const elements=new Map(), $=id=>controls[id]||elements.get(id)||elements.set(id,{querySelector(){return null}}).get(id);const document={body:{dataset:{}}},window={scrollTo(){}},landscape={leave(){},start(f){f()}},ensureLegacyMenuGlobe=()=>{},refreshCount=()=>{},backdrop={removeAttribute(){}},storage={},normalizeSettings=x=>x,saveSettings=(_,value)=>({ok:true,value}),applySettings=()=>{},toast=()=>{};let resumed=[];
const crashCheckpoint=({resumeInMemory})=>{resumed.push([settings.quality,resumeInMemory]);world={destroy(){worldDestroyed++}};current='crash'};
${getFunction('show')}\n${getFunction('commitOptions')}\n${getFunction('resumeNow')}\n${getFunction('resume')}
show('pause-menu');assert.equal(worldDestroyed,1);show('settings');commitOptions();assert.equal(settings.quality,'high');resume();assert.deepEqual(resumed,[['high',true]]);show('pause-menu');show('settings');controls.quality.value='low';commitOptions();resume();assert.deepEqual(resumed,[['high',true],['low',true]]);assert.equal(worldDestroyed,2);return resumed;
`);
console.log('PASS exact pause/options/resume routing (mock DOM and world)',exercise(assert));
