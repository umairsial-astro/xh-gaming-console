import assert from 'node:assert/strict';import {test} from 'node:test';import {readFileSync} from 'node:fs';import vm from 'node:vm';import {basename} from 'node:path';
import {arrivedSurveyBody,surveyPanelState,selectedCoursePresentation,surveyCurrentStandOffKm} from '../src/planet-survey-authorization-v171.mjs';
import {engage,step} from '../src/navigation-flight-v160.mjs';
import {BODIES as GAME_BODIES} from '../src/cosmos-data-v160.mjs';
const arrived={position:[10,0,0],coveredKm:142000000,track:[[0,0,0],[10,0,0]],lock:'earth',target:'earth',phase:'Station keeping',route:null,velocity:[0,0,0],speed:0,warp:1};
test('arrival-only authorization: route, preview, clearance hold, malformed locks, and truthful selected progress',()=>{
 assert(arrivedSurveyBody(arrived,'earth'));for(const id of ['mercury','jupiter',null])assert(!arrivedSurveyBody(arrived,id));
 for(const f of [{...arrived,lock:true},{...arrived,lock:'mars'},{...arrived,phase:'Clearance hold'},{...arrived,route:{t:4,duration:10}},{...arrived,phase:'Manual'},{...arrived,lock:null}]) assert(!arrivedSurveyBody(f,'earth'));
 assert.equal(surveyPanelState(arrived,'earth').progress,1);
 assert.equal(surveyPanelState(arrived,'mercury').progress,0);
 const route={...arrived,lock:null,phase:'Cruise',route:{t:4,duration:10}};
 assert.equal(surveyPanelState(route,'earth').progress,.4);assert.equal(surveyPanelState(route,'mars').progress,0);
 assert(!surveyPanelState(route,'earth').eligible);
 const plan={position:[10,0,0],track:[[0,0,0],[10,0,0]],coveredKm:142000000,via:[5,0,0],remainingKm:20};const copy=JSON.stringify(plan);
 const preview=selectedCoursePresentation(plan,'earth','mercury');assert.deepEqual(preview.track,[[10,0,0]]);assert.equal(preview.coveredKm,0);assert.equal(preview.via,undefined);assert.equal(JSON.stringify(plan),copy);assert.equal(selectedCoursePresentation(plan,'earth','earth'),plan);
});
test('manual close-body arrival draft uses actual current range, without unlocking survey or moving the ship',()=>{
 const b=GAME_BODIES.find(x=>x.id==='mars'),centre=[-154537314,7808066,-191771000],f={...arrived,target:'mars',phase:'Manual station flight',lock:null,position:[centre[0],centre[1],centre[2]+4744.234],velocity:[0,0,.000001],route:null};
 const before=JSON.stringify(f),km=surveyCurrentStandOffKm(f,b,centre);assert.equal(km,1354.734);assert.equal(JSON.stringify(f),before);assert(!arrivedSurveyBody(f,'mars'));
 for(const state of [{...f,velocity:[0,0,.02]},{...f,route:{}},{...f,clearanceBody:'mars'},{...f,phase:'Clearance hold'},{...f,lock:'mars'},{...f,position:centre},{...f,position:[centre[0],centre[1],centre[2]+b.radiusKm*4]}])assert.equal(surveyCurrentStandOffKm(state,b,centre),null);
 assert.equal(surveyCurrentStandOffKm(f,b,[NaN,0,0]),null);assert.equal(surveyCurrentStandOffKm(f,{...b,id:'saturn'},centre),null);assert.equal(surveyCurrentStandOffKm(f,{...b,id:'europa'},centre,false),null);
 // Existing normal course is still the only confirmation; check actual
 // position change and actual surface gate, not a new simulated arrival.
 const start=f.position.slice();assert(engage(f,b,centre,{pace:'scale',speed:300,arrivalAltitudeKm:km}));assert(!arrivedSurveyBody(f,'mars'));
 const get=id=>id==='mars'?centre:[1e12,1e12,1e12];step(f,.1,get,new Set());
 assert(arrivedSurveyBody(f,'mars'));assert(Math.hypot(...f.position.map((x,i)=>x-start[i]))<.0011);
});
class El{
 constructor(tag='div',root=null){this.tag=tag;this.root=root;this.children=[];this.attrs={};this.style={};this.dataset={};this.textContent='';this.hidden=false;this.disabled=false;this.validity={badInput:false};this.value='';this.width=400;this.height=140;this.clientWidth=400;this.clientHeight=140;}
 setAttribute(k,v){this.attrs[k]=v;}
 appendChild(n){this.children.push(n);return n;}
 append(n){this.appendChild(n);}
 attachShadow(){const root=new El('root');root.root=root;root.ids={};root.progress=new El('progress',root);this.shadowRoot=root;return root;}
 getElementById(id){return this.ids[id];}
 set innerHTML(html){this._html=html;if(this.root===this){for(const [,id]of html.matchAll(/id="([^"]+)"/g))this.ids[id]=new El('div',this);}
 else for(const [,id]of html.matchAll(/id="([^"]+)"/g)){const child=new El('div',this.root);child.id=id;this.children.push(child);}}
 after(...els){for(const n of els){n.root=this.root;if(n.id)this.root.ids[n.id]=n;for(const c of n.children)if(c.id)this.root.ids[c.id]=c;}}
 querySelector(q){return q==='progress'?this.progress:null;}querySelectorAll(){return [];}
 add(o){this.children.push(o);if(!this.value)this.value=o.value;}
 replaceChildren(){this.children=[];this.value='';}
 addEventListener(){}getContext(){if(!this._ctx){this._ctx={canvas:this,paths:[],path:[],save(){},restore(){},translate(){},clearRect(){this.paths=[];},beginPath(){this.path=[];},moveTo(){this.path.push('M');},lineTo(){this.path.push('L');},arc(){},stroke(){this.paths.push({color:this.strokeStyle,path:[...this.path]});},fill(){},fillText(){},setLineDash(){}};}return this._ctx;}blur(){}showModal(){}close(){}remove(){}
}
const profiles={earth:await import('../src/planetary/earth.mjs'),mercury:await import('../src/planetary/mercury.mjs')};
const BODIES=[{id:'earth',name:'Earth',radiusKm:6,system:'Solar',description:'Earth'},{id:'mercury',name:'Mercury',radiusKm:2,system:'Solar',description:'Mercury'}];
test('actual navigation console source: dropdown change hides prior-body action synchronously, correct label, stale click blocked',async()=>{
 const made=[],doc={body:new El(),createElement(tag){const el=new El(tag);made.push(el);return el;},addEventListener(){}};
 let nextFrame;const ctx=vm.createContext({document:doc,window:{addEventListener(){}},Option:class{constructor(text,value){Object.assign(this,{text,value});}},AbortController,performance,URL,console,requestAnimationFrame:fn=>{nextFrame=fn;return 1;},cancelAnimationFrame(){}});
 const source=readFileSync(new URL('../src/navigation-v160.mjs',import.meta.url),'utf8');
 const mod=new vm.SourceTextModule(source,{context:ctx,identifier:'navigation-v160.mjs',initializeImportMeta(meta){meta.url=new URL('../src/navigation-v160.mjs',import.meta.url).href;}});
 const actual=readFileSync(new URL('../src/planet-survey-authorization-v171.mjs',import.meta.url),'utf8');
 class Scene{add(){}lookAt(){}rotateX(){}updateProjectionMatrix(){}}
 const cache=new Map;
 await mod.link(dep=>{
  if(cache.has(dep))return cache.get(dep);
  let m;if(dep.includes('planet-survey-authorization'))m=new vm.SourceTextModule(actual,{context:ctx,identifier:basename(dep)});
  else if(dep.includes('game-flight-measurements-v193'))m=new vm.SourceTextModule(readFileSync(new URL('../src/game-flight-measurements-v193.mjs',import.meta.url),'utf8'),{context:ctx,identifier:basename(dep)});
  else if(dep.includes('flight-plan-v166'))m=new vm.SourceTextModule(readFileSync(new URL('../src/flight-plan-v166.mjs',import.meta.url),'utf8'),{context:ctx,identifier:basename(dep)});
  else{let names=[];for(const [,list,path] of source.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g))if(path===dep)names.push(...list.split(',').map(s=>s.trim().split(/\s+as\s+/)[0]));
   const three=dep.includes('three.module');if(three)names=['Scene','PerspectiveCamera','DirectionalLight','HemisphereLight','Vector3'];
   m=new vm.SyntheticModule(names,function(){for(const name of names)this.setExport(name,three?Scene:name==='BODIES'?BODIES:name==='PLANET_ASSET_IDS'?['earth','mercury']:name==='loadPlanetModule'?id=>Promise.resolve(profiles[id]):name==='gameBodyCenter'?(_f,id)=>id==='earth'?[0,0,0]:[2e7,0,0]:name==='gameCelestialSource'?()=>({label:'Legacy approximate catalogue',bodySource:'approximate'}):name==='validFlight'?()=>true:name==='engage'?engage:name==='positionKm'?id=>id==='earth'?[0,0,0]:[2e7,0,0]:name==='contacts'?()=>BODIES.map(body=>({body,range:20,delta:[20,0,0]})):name==='heading'?()=>[0,0,-1]:name==='bearing'?()=>[0,0]:name==='rangeLabel'?x=>String(x):()=>{});},{context:ctx,identifier:dep});
  }cache.set(dep,m);return m;
 });await mod.evaluate();
 const f={...arrived},calls=[];mod.namespace.openNavigation({mission:{astraNavigation:f},worldOwned:true,onSurface:id=>calls.push(id)});
 const root=made[0].children[0].shadowRoot,surface=root.ids.surface,target=root.ids.target,progress=root.progress,hint=root.ids['surface-hint'];
 await Promise.resolve();await Promise.resolve();assert.match(root.ids.info.textContent,/Global reference: Supplied equirectangular/);assert.match(root.ids.info.textContent,/Registered local survey: Ruby Beach/);assert.match(root.ids.info.textContent,/not live weather|no live weather/);
 assert.equal(surface.hidden,false);assert.equal(surface.textContent,'Deploy Earth surface survey');assert.equal(progress.value,1);assert.match(hint.textContent,/confirmed at Earth/);
 const original=JSON.stringify(f);nextFrame(performance.now()+16);assert.match(root.ids.summary.textContent,/Flown  142000000/);assert(root.ids.course._ctx.paths.some(p=>p.color==='#77d6ff'&&p.path.includes('L')));
 target.value='mercury';target.onchange();assert.equal(surface.hidden,true);assert.equal(surface.disabled,true);assert.equal(progress.value,0);assert.match(hint.textContent,/Select Earth/);await Promise.resolve();await Promise.resolve();assert.match(root.ids.info.textContent,/Registered local survey: Nathair Facula/);assert.doesNotMatch(root.ids.info.textContent,/Ruby Beach/);nextFrame(performance.now()+16);assert.match(root.ids.summary.textContent,/Preview not engaged/);assert.doesNotMatch(root.ids.summary.textContent,/Flown|142000000/);assert(!root.ids.course._ctx.paths.some(p=>p.color==='#77d6ff'&&p.path.includes('L')));assert.match(root.ids.course.attrs['aria-label'],/previous course history excluded/);assert.equal(JSON.stringify(f),original);surface.onclick();assert.deepEqual(calls,[]);
 target.value='earth';target.onchange();nextFrame(performance.now()+16);assert.equal(surface.hidden,false);assert.match(root.ids.summary.textContent,/Flown  142000000/);assert(root.ids.course._ctx.paths.some(p=>p.color==='#77d6ff'&&p.path.includes('L')));
 f.phase='Clearance hold';surface.onclick();assert.deepEqual(calls,[]);assert.equal(surface.hidden,true);
 f.phase='Station keeping';target.onchange();surface.onclick();assert.deepEqual(calls,['earth']);
 // Same exact desk and pilot console controls must commit the chosen pace to
 // the actual existing game route, not only update the preview text.
 for(const pilot of [null,{scale(){},precision(){},cruise(){},expedition(){}}]){
  const state={...arrived,speed:80,warp:1e6,track:arrived.track.map(p=>p.slice())},activated=[],startIndex=made.length;
  const mission={astraNavigation:state,astraFlight:{speedScale:1,velocityGameMps:[0,0,0],cruiseHold:false}};
  mod.namespace.openNavigation({mission,pilot,worldOwned:true,onCourse:f=>activated.push(f)});
  const pane=made[startIndex].children[0].shadowRoot,ids=pane.ids;assert.equal(ids.pace.value,'scale');assert.equal(ids.warp.disabled,true);assert.equal(Number(ids.warp.value),1);assert.equal(Number(ids.speed.value),80);
  assert.match(ids['pace-hint'].textContent,/no automatic compression/);ids.target.value='mercury';ids.target.onchange();
  if(!pilot){ids.speed.value='0';ids.go.onclick();assert.match(ids.error.textContent,/Game-scale/);assert.equal(state.route,null);assert.equal(activated.length,0);ids.speed.value='150';ids.warp.value='999999999';}
  else{ids.pace.value='demo';ids.pace.onchange();assert.equal(ids.warp.disabled,false);ids.speed.value='150';ids.warp.value='10';assert.match(ids['pace-hint'].textContent,/deliberately fictional/);}
  ids.go.onclick();assert.equal(activated[0],state);assert.equal(state.target,'mercury');assert.equal(state.speed,150);assert.equal(state.warp,pilot?10:1);assert(state.route.duration>(pilot?10000:100000));
 }
 const manual={...arrived,position:[0,0,10],lock:null,phase:'Manual station flight',velocity:[0,0,0],route:null},created=made.length,confirmed=[];
 mod.namespace.openNavigation({mission:{astraNavigation:manual,astraFlight:{speedScale:1,velocityGameMps:[0,0,0]}},worldOwned:true,pilot:{scale(){},precision(){},cruise(){},expedition(){}},onSurface(){throw Error('no premature deploy')},onCourse:f=>confirmed.push(f)});
 const p=made[created].children[0].shadowRoot,ids=p.ids,stand=ids['current-stand-off'],manualBefore=JSON.stringify(manual);
 assert.equal(stand.hidden,false);assert.match(stand.textContent,/current altitude · 4 km/);assert.equal(ids.surface.hidden,true);
 stand.onclick();assert.equal(ids.altitude.value,'4');assert.equal(JSON.stringify(manual),manualBefore);assert.deepEqual(confirmed,[]);
 ids.target.value='mercury';ids.target.onchange();assert(stand.hidden);ids.altitude.value='7';stand.onclick();assert.equal(ids.altitude.value,'7');
 ids.target.value='earth';ids.target.onchange();stand.onclick();assert.equal(ids.altitude.value,'4');assert.match(ids['surface-hint'].textContent,/Engage autopilot/);
 ids.go.onclick();assert.equal(confirmed[0],manual);assert.equal(manual.arrivalAltitudeKm,4);assert.equal(manual.route.approach[2],10);assert(!arrivedSurveyBody(manual,'earth'));

});
