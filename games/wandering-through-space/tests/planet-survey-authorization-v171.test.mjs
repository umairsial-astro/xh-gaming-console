import assert from 'node:assert/strict';import {test} from 'node:test';import {readFileSync} from 'node:fs';import vm from 'node:vm';import {basename} from 'node:path';
import {arrivedSurveyBody,surveyPanelState} from '../src/planet-survey-authorization-v171.mjs';
const arrived={lock:'earth',target:'earth',phase:'Station keeping',route:null,velocity:[0,0,0],speed:0,warp:1};
test('arrival-only authorization: route, preview, clearance hold, malformed locks, and truthful selected progress',()=>{
 assert(arrivedSurveyBody(arrived,'earth'));for(const id of ['mercury','jupiter',null])assert(!arrivedSurveyBody(arrived,id));
 for(const f of [{...arrived,lock:true},{...arrived,lock:'mars'},{...arrived,phase:'Clearance hold'},{...arrived,route:{t:4,duration:10}},{...arrived,phase:'Manual'},{...arrived,lock:null}]) assert(!arrivedSurveyBody(f,'earth'));
 assert.equal(surveyPanelState(arrived,'earth').progress,1);
 assert.equal(surveyPanelState(arrived,'mercury').progress,0);
 const route={...arrived,lock:null,phase:'Cruise',route:{t:4,duration:10}};
 assert.equal(surveyPanelState(route,'earth').progress,.4);assert.equal(surveyPanelState(route,'mars').progress,0);
 assert(!surveyPanelState(route,'earth').eligible);
});
class El{
 constructor(tag='div',root=null){this.tag=tag;this.root=root;this.children=[];this.attrs={};this.style={};this.textContent='';this.hidden=false;this.disabled=false;this.validity={badInput:false};this.value='';}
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
 addEventListener(){}getContext(){return{};}blur(){}showModal(){}close(){}remove(){}
}
const profiles={earth:await import('../src/planetary/earth.mjs'),mercury:await import('../src/planetary/mercury.mjs')};
const BODIES=[{id:'earth',name:'Earth',system:'Solar',description:'Earth'},{id:'mercury',name:'Mercury',system:'Solar',description:'Mercury'}];
test('actual navigation console source: dropdown change hides prior-body action synchronously, correct label, stale click blocked',async()=>{
 const made=[],doc={body:new El(),createElement(tag){const el=new El(tag);made.push(el);return el;},addEventListener(){}};
 const ctx=vm.createContext({document:doc,window:{addEventListener(){}},Option:class{constructor(text,value){Object.assign(this,{text,value});}},AbortController,performance,URL,console,requestAnimationFrame:()=>1,cancelAnimationFrame(){}});
 const source=readFileSync(new URL('../src/navigation-v160.mjs',import.meta.url),'utf8');
 const mod=new vm.SourceTextModule(source,{context:ctx,identifier:'navigation-v160.mjs',initializeImportMeta(meta){meta.url=new URL('../src/navigation-v160.mjs',import.meta.url).href;}});
 const actual=readFileSync(new URL('../src/planet-survey-authorization-v171.mjs',import.meta.url),'utf8');
 class Scene{add(){}}
 const cache=new Map;
 await mod.link(dep=>{
  if(cache.has(dep))return cache.get(dep);
  let m;if(dep.includes('planet-survey-authorization'))m=new vm.SourceTextModule(actual,{context:ctx,identifier:basename(dep)});
  else{let names=[];for(const [,list,path] of source.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g))if(path===dep)names.push(...list.split(',').map(s=>s.trim().split(/\s+as\s+/)[0]));
   const three=dep.includes('three.module');if(three)names=['Scene','PerspectiveCamera','DirectionalLight','HemisphereLight'];
   m=new vm.SyntheticModule(names,function(){for(const name of names)this.setExport(name,three?Scene:name==='BODIES'?BODIES:name==='PLANET_ASSET_IDS'?['earth','mercury']:name==='loadPlanetModule'?id=>Promise.resolve(profiles[id]):name==='validFlight'?()=>true:()=>{});},{context:ctx,identifier:dep});
  }cache.set(dep,m);return m;
 });await mod.evaluate();
 const f={...arrived},calls=[];mod.namespace.openNavigation({mission:{astraNavigation:f},worldOwned:true,onSurface:id=>calls.push(id)});
 const root=made[0].children[0].shadowRoot,surface=root.ids.surface,target=root.ids.target,progress=root.progress,hint=root.ids['surface-hint'];
 await Promise.resolve();await Promise.resolve();assert.match(root.ids.info.textContent,/Global reference: Supplied equirectangular/);assert.match(root.ids.info.textContent,/Registered local survey: Ruby Beach/);assert.match(root.ids.info.textContent,/not live weather|no live weather/);
 assert.equal(surface.hidden,false);assert.equal(surface.textContent,'Deploy Earth surface survey');assert.equal(progress.value,1);assert.match(hint.textContent,/confirmed at Earth/);
 target.value='mercury';target.onchange();assert.equal(surface.hidden,true);assert.equal(surface.disabled,true);assert.equal(progress.value,0);assert.match(hint.textContent,/Select Earth/);await Promise.resolve();await Promise.resolve();assert.match(root.ids.info.textContent,/Registered local survey: Nathair Facula/);assert.doesNotMatch(root.ids.info.textContent,/Ruby Beach/);surface.onclick();assert.deepEqual(calls,[]);
 target.value='earth';target.onchange();assert.equal(surface.hidden,false);
 f.phase='Clearance hold';surface.onclick();assert.deepEqual(calls,[]);assert.equal(surface.hidden,true);
 f.phase='Station keeping';target.onchange();surface.onclick();assert.deepEqual(calls,['earth']);
});
