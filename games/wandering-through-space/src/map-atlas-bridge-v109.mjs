import {readAtlasReference,writeAtlasReference} from './astro-atlas-state-v109.mjs';
const CSS=`
#surface-map [data-astro-tabs]{display:flex;flex-wrap:wrap;gap:7px;padding:0 0 12px;background:#131619}
#surface-map [data-astro-tabs] button{min-height:44px;flex:1 1 125px;justify-content:center}
#surface-map [data-astro-tabs] button[aria-pressed="true"]{background:#e5e7e8;color:#101214;border-color:#fff}
#surface-map [data-astro-tabs] button:focus-visible,#surface-map [data-astro-context] button:focus-visible{outline:2px solid #eccd8a;outline-offset:2px}
#surface-map [data-astro-local][hidden],#surface-map [data-astro-content][hidden]{display:none!important}
#surface-map .map-dialog[data-astro-open]{width:min(1150px,100%);max-height:calc(100dvh - 32px);padding:12px;min-width:0;overscroll-behavior:contain}
#surface-map .map-dialog[data-astro-open] [data-astro-top]{position:sticky;top:-12px;z-index:4;background:#131619;padding-top:12px;box-shadow:0 10px 20px #0005}
#surface-map .map-dialog[data-astro-open] [data-astro-top]>header{padding:0 0 8px;margin:0 0 7px}
#surface-map .map-dialog[data-astro-open] [data-astro-top]>header h2{font-size:22px}
#surface-map [data-astro-content]{min-width:0;width:100%}
#surface-map [data-astro-context]{font-size:12px;line-height:1.45;color:#d1dbe1;background:#161b20;padding:9px 11px;border:1px solid #343d46;border-radius:8px;margin:0 0 9px;overflow-wrap:anywhere}
#surface-map [data-astro-context] button{min-height:38px;margin-top:8px}
#surface-map [data-astro-mount]{min-width:0;width:100%}
@media(max-width:730px){#surface-map:has(.map-dialog[data-astro-open]){padding:8px}#surface-map .map-dialog[data-astro-open]{max-height:calc(100dvh - 16px);padding:8px}#surface-map .map-dialog[data-astro-open] [data-astro-top]{top:-8px;padding-top:8px}#surface-map .map-dialog[data-astro-open] [data-astro-top]>header h2{font-size:19px}#surface-map [data-astro-tabs] button{min-height:42px}}
`;
const defaultContext=()=>({localLabel:'Local map',description:'Public astronomy reference only. The crash world has no identified celestial coordinates.'});
export function installMapAtlasBridge({mission,overlay,context=defaultContext,refreshLocal=()=>{},importAtlas=()=>import('./astro-atlas-v109.mjs'),doc=globalThis.document}={}){
 // Existing fake-DOM and browser startup paths can safely omit the enhanced map.
 const dialog=overlay?.querySelector?.('section.map-dialog');if(!dialog||!doc?.createElement)return null;
 const header=dialog.querySelector('header'),title=header?.querySelector?.('#map-title'),subtitle=header?.querySelector?.('#map-subtitle');if(!header||!title||!subtitle)return null;
 const original=Array.from(dialog.children).filter(n=>n!==header);
 const make=(tag,attr,value)=>{const el=doc.createElement(tag);if(attr)el.setAttribute(attr,value??'');return el;};
 const top=make('div','data-astro-top'),nav=make('nav','data-astro-tabs');nav.setAttribute('aria-label','Map views');
 const localButton=make('button'),openButton=make('button');for(const b of [localButton,openButton]){b.type='button';b.className='map-clear';}localButton.textContent='Local map';openButton.textContent='Celestial atlas';localButton.setAttribute('aria-pressed','true');openButton.setAttribute('aria-pressed','false');openButton.setAttribute('aria-controls','celestial-map-panel');localButton.setAttribute('aria-controls','local-map-panel');
 nav.append(localButton,openButton);top.append(header,nav);
 const local=make('div','data-astro-local');local.id='local-map-panel';for(const n of original)local.append(n);
 const content=make('div','data-astro-content');content.id='celestial-map-panel';content.hidden=true;
 const status=make('div','data-astro-context');status.setAttribute('role','status');status.setAttribute('aria-live','polite');const mount=make('div','data-astro-mount');content.append(status,mount);
 dialog.append(top,local,content);
 const style=make('style');style.textContent=CSS;doc.head?.append?.(style);
 let active=false,disposed=false,generation=0,instance=null,priorTitle='',priorSubtitle='';
 const setButtons=v=>{localButton.setAttribute('aria-pressed',String(!v));openButton.setAttribute('aria-pressed',String(v));};
 const ctx=()=>{try{return context()||defaultContext();}catch{return defaultContext();}};
 function refreshContext(){const c=ctx();localButton.textContent=c.localLabel||'Local map';if(active&&!instance)status.textContent=(c.description||defaultContext().description)+' · Loading atlas…';return c;}
 function presentContext(c=ctx()){status.replaceChildren();status.textContent=c.description||defaultContext().description;}
 function close({focus=false,refresh=false}={}){
  if(!active)return false;active=false;generation++;instance?.destroy?.();instance=null;mount.replaceChildren();status.replaceChildren();setButtons(false);dialog.removeAttribute('data-astro-open');dialog.setAttribute('aria-label','Local map');local.hidden=false;content.hidden=true;title.textContent=priorTitle;subtitle.textContent=priorSubtitle;dialog.scrollTop=0;
  if(refresh)refreshLocal();if(focus)openButton.focus({preventScroll:true});return true;
 }
 async function open(){
  if(disposed||active)return false;active=true;const token=++generation;priorTitle=title.textContent;priorSubtitle=subtitle.textContent;title.textContent='Celestial reference atlas';subtitle.textContent='SOLAR SYSTEM / NEARBY STARS / EQUATORIAL SKY';dialog.setAttribute('aria-label','Celestial reference atlas and local map');dialog.setAttribute('data-astro-open','');local.hidden=true;content.hidden=false;setButtons(true);dialog.scrollTop=0;
  const c=refreshContext();status.textContent=(c.description||defaultContext().description)+' · Loading atlas…';
  try{const mod=await importAtlas();if(disposed||!active||token!==generation)return false;const initialState=readAtlasReference(mission);await mod.prepareAtlasInitialState?.(initialState,{stillCurrent:()=>!disposed&&active&&token===generation});if(disposed||!active||token!==generation)return false;
   instance=mod.mountAstronomyAtlas(mount,{initialState,onState:value=>{if(!disposed&&active&&token===generation)writeAtlasReference(mission,value);}});presentContext();
   return true;
  }catch(err){if(disposed||!active||token!==generation)return false;status.textContent=(ctx().description||defaultContext().description)+' · Atlas could not load. Your local map and mission are unchanged.';
   const retry=make('button');retry.type='button';retry.className='map-clear';retry.textContent='Retry atlas';retry.addEventListener('click',()=>{close();open();},{once:true});status.append(retry);return false;
  }
 }
 const clickOpen=()=>{if(!active)open();},clickLocal=()=>{if(active)close({focus:true,refresh:true});};
 openButton.addEventListener('click',clickOpen);localButton.addEventListener('click',clickLocal);
 refreshContext();
 return {get active(){return active;},open,close,refreshContext,back(){return close({focus:true,refresh:true});},ownsEvent(e){const p=e.composedPath?.()||[e.target];return active&&(p.includes(mount)||p.includes(content)||p.includes(nav)||mount.contains?.(e.target)||content.contains?.(e.target)||nav.contains?.(e.target));},
  destroy(){if(disposed)return;close();disposed=true;generation++;openButton.removeEventListener('click',clickOpen);localButton.removeEventListener('click',clickLocal);dialog.append(header,...Array.from(local.children));top.remove();local.remove();content.remove();style.remove();}};
}
