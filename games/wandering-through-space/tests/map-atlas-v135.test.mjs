import {strict as a} from 'node:assert';
import {test} from 'node:test';
import {installMapAtlasBridge} from '../src/map-atlas-bridge-v135.mjs';
import {ATLAS_IDS,readAtlasReference,writeAtlasReference,normalizeAtlasState,validAtlasDate} from '../src/astro-atlas-state-v109.mjs';
import {PLANETS,NEARBY_STARS,SUN,MOON} from '../src/astro-catalog-v105.mjs';
import {PLUTO_REFERENCE} from '../src/astro-source-reference-v176.mjs';
import {SMALL_BODY_REFERENCES} from '../src/small-body-atlas-v183.mjs';
class E {
 constructor(tag){this.tag=tag;this.children=[];this.parent=null;this.attrs={};this._text='';this.hidden=false;this.events={};}
 append(...ns){for(const n of ns){n.remove();this.children.push(n);n.parent=this;}}
 remove(){if(this.parent){const i=this.parent.children.indexOf(this);if(i>=0)this.parent.children.splice(i,1);this.parent=null;}}
 replaceChildren(...ns){for(const n of [...this.children])n.remove();this._text='';this.append(...ns);}
 get textContent(){return this._text+this.children.map(n=>n.textContent).join('');}
 set textContent(v){this.replaceChildren();this._text=String(v);}
 setAttribute(k,v){this.attrs[k]=String(v);}
 removeAttribute(k){delete this.attrs[k];}
 querySelector(selector){const m=n=>selector==='section.map-dialog'?n.tag==='section'&&n.className==='map-dialog':selector==='header'?n.tag==='header':selector.startsWith('#')?n.id===selector.slice(1):selector.startsWith('[')?Object.hasOwn(n.attrs,selector.slice(1,-1)):false;for(const n of this.children){if(m(n))return n;const item=n.querySelector(selector);if(item)return item;}return null;}
 contains(n){return n===this||this.children.some(x=>x.contains(n));}
 addEventListener(k,f){this.events[k]=f;}
 removeEventListener(k,f){if(this.events[k]===f)delete this.events[k];}
 focus(){this.focused=true;}
}
function fixture(){const doc={createElement:t=>new E(t),head:new E('head')},overlay=new E('div'),dialog=new E('section'),header=new E('header'),title=new E('h2'),subtitle=new E('small'),canvas=new E('canvas'),waypoint=new E('form');dialog.className='map-dialog';title.id='map-title';title.textContent='Preserved return location';subtitle.id='map-subtitle';subtitle.textContent='FICTIONAL LOCAL ANCHOR';header.append(title,subtitle);canvas.id='large-map';waypoint.id='waypoint-form';dialog.append(header,canvas,waypoint);overlay.append(dialog);const mission={markers:[{x:12,z:7}],spaceTravel:{anchor:{x:88,z:-52,heading:1.1}},phase:'space'};return {doc,overlay,dialog,header,title,subtitle,canvas,waypoint,mission};}
test('normalize atlas state is finite, catalog whitelist and independent layer marks',()=>{a.deepEqual(ATLAS_IDS.solar,[SUN.id,...PLANETS.map(x=>x.id),MOON.id,PLUTO_REFERENCE.id,...SMALL_BODY_REFERENCES.map(x=>x.id)]);for(const id of [PLUTO_REFERENCE.id,...SMALL_BODY_REFERENCES.map(x=>x.id)]){const x=normalizeAtlasState({selected:{solar:id},marks:{solar:id}});a.equal(x.selected.solar,id);a.equal(x.marks.solar,id);}a.deepEqual(ATLAS_IDS.neighbors,[SUN.id,...NEARBY_STARS.map(x=>x.id)]);a.ok(!validAtlasDate('2026-02-29'));a.ok(validAtlasDate('2000-02-29'));const st=normalizeAtlasState({layer:'invalid',date:'3000-01-01',selected:{solar:'unknown-world',neighbors:'barnard'},marks:{solar:'mars',neighbors:'neptune',sky:'ross128'}});a.equal(st.layer,'solar');a.equal(st.date,'2026-12-26');a.equal(st.selected.solar,'earth');a.equal(st.selected.neighbors,'barnard');a.equal(st.marks.solar,'mars');a.equal(st.marks.neighbors,null);a.equal(st.marks.sky,'ross128');});
test('local map bridge mounts lazily, retains exact local elements, markers, anchor, focus and saved atlas state',async()=>{
 const f=fixture(),before=JSON.stringify({mark:f.mission.markers,anchor:f.mission.spaceTravel.anchor});let imports=0,mounts=0,destroys=0,refresh=0,settings;
 const b=installMapAtlasBridge({...f,refreshLocal:()=>refresh++,context:()=>({localLabel:'Return anchor',description:'Return anchor 88 E / 52 N. Reference only.'}),importAtlas:async()=>{imports++;return {mountAstronomyAtlas(el,o){mounts++;settings=o;return {destroy(){destroys++;}};}};}});
 a.equal(imports,0);a.equal(f.dialog.querySelector('#large-map'),f.canvas);a.equal(f.dialog.querySelector('[data-astro-content]').hidden,true);a.equal(f.dialog.querySelector('[data-astro-tabs]').children[0].textContent,'Return anchor');a.equal(await b.open(),true);a.equal(imports,1);a.equal(mounts,1);a.equal(f.dialog.querySelector('[data-astro-local]').hidden,true);a.equal(f.title.textContent,'Celestial reference atlas');a.ok(b.ownsEvent({target:f.dialog.querySelector('[data-astro-content]'),composedPath:()=>[f.dialog.querySelector('[data-astro-content]')]}));
 settings.onState({date:'2020-01-01',layer:'neighbors',marks:{solar:'mars',neighbors:'barnard'},selected:{sky:'ross128'}});
 a.equal(f.mission.astronomyReference.marks.neighbors,'barnard');a.equal(JSON.stringify({mark:f.mission.markers,anchor:f.mission.spaceTravel.anchor}),before);
 a.equal(b.back(),true);a.equal(refresh,1);a.equal(destroys,1);a.equal(f.dialog.querySelector('[data-astro-local]').hidden,false);a.equal(f.title.textContent,'Preserved return location');a.equal(f.dialog.querySelector('[data-astro-tabs]').children[1].focused,true);a.equal(await b.open(),true);a.equal(settings.initialState.layer,'neighbors');a.equal(settings.initialState.date,'2020-01-01');a.equal(settings.initialState.marks.solar,'mars');a.equal(settings.initialState.selected.sky,'ross128');
 b.destroy();a.equal(destroys,2);a.deepEqual(f.dialog.children,[f.header,f.canvas,f.waypoint]);a.equal(f.doc.head.children.length,0);a.equal(JSON.stringify({mark:f.mission.markers,anchor:f.mission.spaceTravel.anchor}),before);
});
test('closing map during pending lazy import cancels stale mount; late callbacks cannot alter data',async()=>{
 const f=fixture();let resolve,mounts=0;const pending=new Promise(r=>resolve=r);const b=installMapAtlasBridge({...f,importAtlas:()=>pending});const opened=b.open();a.equal(b.active,true);b.close();resolve({mountAstronomyAtlas(){mounts++;return{destroy(){}};}});a.equal(await opened,false);a.equal(mounts,0);a.equal(b.active,false);a.equal(f.mission.astronomyReference,undefined);b.destroy();
});
test('failed import still allows back to original map, no mutation',async()=>{const f=fixture(),b=installMapAtlasBridge({...f,importAtlas:async()=>{throw Error('network unavailable');}});a.equal(await b.open(),false);a.equal(b.active,true);a.match(f.dialog.querySelector('[data-astro-context]').textContent,/could not load/);a.equal(b.back(),true);a.equal(f.title.textContent,'Preserved return location');a.equal(f.mission.astronomyReference,undefined);b.destroy();});
test('save payload serialization roundtrip only known atlas state, local state preserved',()=>{const f=fixture();writeAtlasReference(f.mission,{layer:'sky',date:'2010-01-01',selected:{sky:'epsilon-eri'},marks:{solar:'moon',neighbors:'proxima',sky:'ross128'}});const raw=JSON.parse(JSON.stringify(f.mission));a.deepEqual(readAtlasReference(raw),readAtlasReference(f.mission));a.deepEqual(raw.markers,f.mission.markers);a.deepEqual(raw.spaceTravel,f.mission.spaceTravel);});
test('actual existing v096 mission slot preserves atlas marks on save and reload',async()=>{const {makeMission,saveSlot,loadSlot}=await import('../src/state-v096.mjs');const mission=makeMission('2026-12-26T12:00:00Z');mission.phase='surface';mission.markers=[{x:12,z:-9}];mission.spaceTravel={anchor:{x:55,z:-70}};writeAtlasReference(mission,{layer:'neighbors',date:'2001-01-01',selected:{solar:'mars',neighbors:'barnard'},marks:{solar:'earth',neighbors:'barnard',sky:'ross128'}});const m=new Map(),storage={getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)};const out=saveSlot(storage,1,mission);a.equal(out.ok,true);const got=loadSlot(storage,1);a.equal(got.ok,true);a.deepEqual(readAtlasReference(got.mission),readAtlasReference(mission));a.deepEqual(got.mission.markers,mission.markers);a.deepEqual(got.mission.spaceTravel,mission.spaceTravel);});
test('all four direct views switch without losing controls, source map state, focus or scroll',async()=>{
 const f=fixture();let scope='local',allowed=true;let refresh=0,changes=[];
 const b=installMapAtlasBridge({...f,getScope:()=>scope,canScope:()=>allowed,chooseScope:id=>{scope=id;changes.push(id);return true;},refreshLocal:()=>refresh++,context:()=>({localLabel:allowed?'Local':'Floor plan',description:'Celestial reference only'}),importAtlas:async()=>({mountAstronomyAtlas(){return{destroy(){}}}})});
 const top=f.dialog.querySelector('[data-astro-top]'),nav=f.dialog.querySelector('[data-astro-tabs]'),local=f.dialog.querySelector('[data-astro-local]'),content=f.dialog.querySelector('[data-astro-content]');
 a.deepEqual(nav.children.map(x=>x.textContent),['Local','Regional','Continental','Broad','Celestial']);a.equal(top.children[0],f.header);a.equal(f.dialog.children[0],top);a.equal(local.children[0],f.canvas);a.equal(f.dialog.attrs['data-astro-layout'],'');
 nav.children[2].events.click();a.equal(scope,'continent');a.equal(nav.children[2].attrs['aria-pressed'],'true');a.equal(nav.children[0].attrs['aria-pressed'],'false');a.ok(nav.children[2].focused);
 local.scrollTop=700;a.equal(await b.open(),true);a.equal(local.hidden,true);a.equal(content.hidden,false);a.equal(nav.children[4].attrs['aria-pressed'],'true');a.equal(b.back(),true);a.equal(local.scrollTop,700);a.equal(nav.children[2].attrs['aria-pressed'],'true');
 nav.children[3].events.click();a.equal(scope,'broad');a.equal(nav.children[3].attrs['aria-pressed'],'true');nav.children[1].events.click();a.equal(scope,'region');a.equal(local.scrollTop,0);a.equal(nav.children[1].attrs['aria-pressed'],'true');
 allowed=false;b.refreshContext();a.equal(nav.children[0].textContent,'Floor plan');a.equal(nav.children[1].hidden,true);a.equal(nav.children[2].hidden,true);a.equal(b.selectLocal('continent'),false);a.deepEqual(changes,['continent','broad','region']);a.equal(nav.children[0].attrs['aria-pressed'],'true');
 b.destroy();a.deepEqual(f.dialog.children,[f.header,f.canvas,f.waypoint]);a.equal(f.dialog.attrs['data-astro-layout'],undefined);
});
test('Global Mars reference tab is explicit and stays separate from the celestial atlas and chart scope',async()=>{
 const f=fixture();let scope='local',surface=true,global=true;const changes=[];
 const b=installMapAtlasBridge({...f,getScope:()=>scope,canScope:()=>surface,canGlobal:()=>global,chooseScope:id=>{scope=id;changes.push(id);return true;},context:()=>({localLabel:'Local space',description:'Reference only'}),importAtlas:async()=>({mountAstronomyAtlas(){return{destroy(){}}}})});
 const nav=f.dialog.querySelector('[data-astro-tabs]'),before=JSON.stringify(f.mission);
 a.deepEqual(nav.children.map(x=>x.textContent),['Local','Regional','Continental','Broad','Global Mars','Celestial']);
 nav.children[4].events.click();a.equal(scope,'global');a.equal(nav.children[4].attrs['aria-pressed'],'true');a.equal(b.active,false);
 a.equal(await b.open(),true);a.equal(nav.children[5].attrs['aria-pressed'],'true');a.equal(b.back(),true);a.equal(nav.children[4].attrs['aria-pressed'],'true');
 surface=false;b.refreshContext();a.equal(nav.children[1].hidden,true);a.equal(nav.children[4].hidden,false);a.equal(b.selectLocal('local'),true);a.equal(scope,'local');a.equal(b.selectLocal('global'),true);a.equal(scope,'global');
 global=false;b.refreshContext();a.equal(nav.children[4].hidden,true);a.equal(b.selectLocal('global'),false);a.equal(nav.children[0].attrs['aria-pressed'],'true');a.equal(JSON.stringify(f.mission),before);b.destroy();
});
