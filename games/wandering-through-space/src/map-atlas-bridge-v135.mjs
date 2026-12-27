import {readAtlasReference,writeAtlasReference} from './astro-atlas-state-v109.mjs';
const defaultContext=()=>({localLabel:'Local',description:'Public astronomy reference only. Celestial selections do not modify the game mission.'});
const SCOPES=[['local','Local'],['region','Regional'],['continent','Continental'],['broad','Broad'],['global','Global Mars']];
export function focusableComposed(panel){const result=[];const scan=root=>{for(const el of Array.from(root.querySelectorAll?.('*')||[])){if(el.matches?.('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex="0"]')&&!el.disabled&&isShown(el))result.push(el);if(el.shadowRoot&&isShown(el))scan(el.shadowRoot);}};scan(panel);return result;}
export function deepestFocus(doc){let el=doc.activeElement;while(el?.shadowRoot?.activeElement)el=el.shadowRoot.activeElement;return el;}
const isShown=el=>!el.hidden&&!el.closest?.('[hidden]')&&(!el.getClientRects||el.getClientRects().length>0);
// Single real scroll area below stable title/navigation. Map modes are direct
// explicit choices, not a repeated cycle. The original map scale button stays
// intact as fallback when this bridge is unavailable.
export function installMapAtlasBridge({mission,overlay,context=defaultContext,refreshLocal=()=>{},getScope=()=> 'local',chooseScope=null,canScope=()=>false,canGlobal=null,importAtlas=()=>import('./astro-atlas-v109.mjs'),doc=globalThis.document}={}){
 const dialog=overlay?.querySelector?.('section.map-dialog');if(!dialog||!doc?.createElement)return null;
 const header=dialog.querySelector('header'),title=header?.querySelector?.('#map-title'),subtitle=header?.querySelector?.('#map-subtitle');if(!header||!title||!subtitle)return null;
 const direct=typeof chooseScope==='function',original=Array.from(dialog.children).filter(n=>n!==header);
 const make=(tag,attr,value)=>{const el=doc.createElement(tag);if(attr)el.setAttribute(attr,value??'');return el;};
 const top=make('div','data-astro-top'),nav=make('nav','data-astro-tabs');nav.setAttribute('aria-label','Map views');
 const buttons=new Map();
 function button(label,target,controls){const b=make('button');b.type='button';b.className='map-clear';b.textContent=label;b.setAttribute('data-map-scope',target);b.setAttribute('aria-controls',controls);b.setAttribute('aria-pressed','false');buttons.set(target,b);nav.append(b);return b;}
 const localButton=button('Local','local','local-map-panel');if(direct){button('Regional','region','local-map-panel');button('Continental','continent','local-map-panel');button('Broad','broad','local-map-panel');if(typeof canGlobal==='function')button('Global Mars','global','local-map-panel');}
 const openButton=button('Celestial','celestial','celestial-map-panel');top.append(header,nav);
 const local=make('div','data-astro-local');local.id='local-map-panel';local.setAttribute('role','region');local.setAttribute('aria-label','Game map content');local.tabIndex=0;for(const n of original)local.append(n);
 const content=make('div','data-astro-content');content.id='celestial-map-panel';content.hidden=true;content.setAttribute('role','region');content.setAttribute('aria-label','Celestial reference content');content.tabIndex=0;
 const status=make('div','data-astro-context');status.setAttribute('role','status');status.setAttribute('aria-live','polite');const mount=make('div','data-astro-mount');content.append(status,mount);
 dialog.append(top,local,content);dialog.setAttribute('data-astro-layout','');if(direct)dialog.setAttribute('data-astro-direct','');
 let active=false,disposed=false,generation=0,instance=null,priorTitle='',priorSubtitle='',savedLocalScroll=0;
 const ctx=()=>{try{return context()||defaultContext();}catch{return defaultContext();}};
 const scopeAllowed=()=>direct&&!!canScope();
 const globalAllowed=()=>direct&&typeof canGlobal==='function'&&!!canGlobal();
 const selectedScope=()=>globalAllowed()&&getScope()==='global'?'global':scopeAllowed()&&['local','region','continent','broad'].includes(getScope())?getScope():'local';
 function setButtons(){const scope=active?'celestial':selectedScope();for(const [id,b]of buttons){const hide=id==='global'?!globalAllowed():id!=='local'&&id!=='celestial'&&!scopeAllowed();b.hidden=hide;b.setAttribute('aria-pressed',String(id===scope));}}
 function refreshContext({reset=false}={}){const c=ctx();localButton.textContent=scopeAllowed()?'Local':c.localLabel||'Local';setButtons();if(reset){local.scrollTop=0;if(!active)content.scrollTop=0;}if(active&&!instance)status.textContent=(c.description||defaultContext().description)+' · Loading atlas…';return c;}
 function presentContext(c=ctx()){status.replaceChildren();status.textContent=c.description||defaultContext().description;}
 function close({focus=false,refresh=false,restoreScroll=true}={}){
  if(!active)return false;active=false;generation++;instance?.destroy?.();instance=null;mount.replaceChildren();status.replaceChildren();dialog.removeAttribute('data-astro-open');dialog.setAttribute('aria-label','Game map and celestial reference');local.hidden=false;content.hidden=true;title.textContent=priorTitle;subtitle.textContent=priorSubtitle;local.scrollTop=restoreScroll?savedLocalScroll:0;content.scrollTop=0;dialog.scrollTop=0;setButtons();
  if(refresh)refreshLocal();if(focus)openButton.focus({preventScroll:true});return true;
 }
 async function open(){
  if(disposed||active)return false;active=true;const token=++generation;priorTitle=title.textContent;priorSubtitle=subtitle.textContent;savedLocalScroll=local.scrollTop||0;title.textContent='Celestial reference atlas';subtitle.textContent='SOLAR SYSTEM / NEARBY STARS / EQUATORIAL SKY / COSMIC DISTANCES';dialog.setAttribute('aria-label','Celestial reference atlas and local map');dialog.setAttribute('data-astro-open','');local.hidden=true;content.hidden=false;content.scrollTop=0;dialog.scrollTop=0;
  const c=refreshContext();status.textContent=(c.description||defaultContext().description)+' · Loading atlas…';
  try{const mod=await importAtlas();if(disposed||!active||token!==generation)return false;const initialState=readAtlasReference(mission);await mod.prepareAtlasInitialState?.(initialState,{stillCurrent:()=>!disposed&&active&&token===generation});if(disposed||!active||token!==generation)return false;
   instance=mod.mountAstronomyAtlas(mount,{initialState,onState:value=>{if(!disposed&&active&&token===generation)writeAtlasReference(mission,value);}});presentContext();return true;
  }catch(err){if(disposed||!active||token!==generation)return false;status.textContent=(ctx().description||defaultContext().description)+' · Atlas could not load. Your local map and mission are unchanged.';
   const retry=make('button');retry.type='button';retry.className='map-clear';retry.textContent='Retry atlas';retry.addEventListener('click',()=>{close();open();},{once:true});status.append(retry);return false;}
 }
 function selectLocal(id){
  if(disposed||!SCOPES.some(([v])=>v===id))return false;
  if(id==='global'?!globalAllowed():id!=='local'&&!scopeAllowed())return false;
  const before=selectedScope(),wasActive=active;if(active)close({refresh:false,restoreScroll:false});
  if((scopeAllowed()||globalAllowed()&&['local','global'].includes(id))&&id!==before){if(chooseScope(id)===false){refreshLocal();refreshContext();return false;}}
  else if(wasActive)refreshLocal();
  refreshContext();local.scrollTop=0;buttons.get(id)?.focus?.({preventScroll:true});return true;
 }
 const onClick=new Map;for(const [id,b]of buttons){const fn=id==='celestial'?()=>open():()=>selectLocal(id);b.addEventListener('click',fn);onClick.set(b,fn);}
 // Keyboard navigation remains inside whichever real game modal is visible.
 // Escape is intentionally untouched: the existing world handler closes/backtracks.
 const trap=e=>{
  if(e.key!=='Tab')return;const inv=doc.getElementById?.('surface-inventory'),panel=!overlay.hidden?dialog:inv&&!inv.hidden?inv.querySelector?.('.world-dialog'):null;if(!panel)return;
  const focusables=focusableComposed(panel);if(!focusables.length)return;
  const i=focusables.indexOf(deepestFocus(doc));if(i<0||(!e.shiftKey&&i===focusables.length-1)||(e.shiftKey&&i===0)){e.preventDefault();focusables[e.shiftKey?focusables.length-1:0].focus({preventScroll:true});}
 };
 doc.addEventListener?.('keydown',trap,true);
 refreshContext();
 return {get active(){return active;},open,close,refreshContext,selectLocal,back(){return close({focus:true,refresh:true});},ownsEvent(e){const p=e.composedPath?.()||[e.target];return active&&(p.includes(mount)||p.includes(content)||p.includes(nav)||mount.contains?.(e.target)||content.contains?.(e.target)||nav.contains?.(e.target));},
  destroy(){if(disposed)return;close();disposed=true;generation++;for(const[b,fn]of onClick)b.removeEventListener('click',fn);doc.removeEventListener?.('keydown',trap,true);dialog.append(header,...Array.from(local.children));top.remove();local.remove();content.remove();dialog.removeAttribute('data-astro-layout');dialog.removeAttribute('data-astro-direct');}};
}
