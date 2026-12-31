// Preflight only the active startup roots and recent direct dependencies.
// Fetch uses the exact import-map URLs native import() will request. Do not
// prefetch the entire static graph, terrain, model assets or optional guides.
// These recently revised modules are statically reached from the active
// surface root on BOTH ordinary story and Astra starts. Probe their small
// code files (only), not their on-demand terrain/model/image data. The
// entry and lifecycle remain first/last for the two native imports.
const STARTUP=['surface-world-mobile-controls-v149.mjs','surface-world-deck-audio-v145.mjs','surface-world-core-mars-v125.mjs','surface-world-machinery-mars-v125.mjs','render-stage-continuity-v124.mjs','software-raster-source-occlusion-v149.mjs','surface-audio-astra-v159.mjs','astra-audio-pack-v159.mjs','vehicle-night-lights-v159.mjs',
 'surface-world-rover-v125.mjs','surface-world-hab-repair-v126.mjs','astra-hab-native-material-v117.mjs','survey-scanner-world-v306.mjs','survey-journal-export-v321.mjs','planet-surface-v168.mjs','mars-mola16-mission-v144.mjs'];
const ASTRA_START='new-astra-mission-v151.mjs';
export class StartupError extends Error{constructor(kind,message,cause){super(message,{cause});this.kind=kind;}}
function resolveStartupNames(names,base,doc){
 const root=new URL('../',base),map=doc?.querySelector?.('script[type="importmap"]');let mappings={};try{mappings=JSON.parse(map?.textContent||'{}').imports||{};}catch{}
 return names.map(name=>{const key='./src/'+name;return new URL(mappings[key]||key,root);});
}
export function startupModuleURLs(base=import.meta.url,doc=globalThis.document){return resolveStartupNames(STARTUP,base,doc);}
export function astraStartupURL(base=import.meta.url,doc=globalThis.document){return resolveStartupNames([ASTRA_START],base,doc)[0];}
const nativeMessage='The game renderer could not initialize in this tab. A browser may retain a failed module until a fresh page load.';
// Native import rejection is not necessarily a renderer or model failure.
// Retain a bounded, explicit console diagnostic instead of relying on
// developer tools to serialize Error.cause (which some clients omit).
function safeDiagnosticText(value,limit=240){
 return String(value??'').replace(/(?:https?|file):\/\/[^\s"'<>]+/gi,raw=>{try{const u=new URL(raw),leaf=u.pathname.split('/').filter(Boolean).at(-1)||'',rev=u.searchParams.get('rev');return leaf+(rev&&/^\d[\d.]{0,30}$/.test(rev)?'?rev='+rev:'');}catch{return '[module URL]';}}).replace(/\s+/g,' ').trim().slice(0,limit);
}
function nativeFailure(phase,url,cause){
 const e=new StartupError('native-module',nativeMessage,cause);e.diagnostic={phase,entry:safeDiagnosticText(url?.href||'',120),causeType:safeDiagnosticText(cause?.name||'Error',40),detail:safeDiagnosticText(cause?.message||cause)};
 return e;
}
export function startupDiagnostic(error){
 const d=error?.diagnostic;if(d)return [d.phase,d.entry,d.causeType,d.detail].filter(Boolean).join(' | ');
 const cause=error?.cause||error;
 return [error?.kind,safeDiagnosticText(cause?.name||'Error',40),safeDiagnosticText(cause?.message||cause)].filter(Boolean).join(' | ');
}
const cancelled=()=>new StartupError('cancelled','Startup cancelled.');
export function createSurfaceModuleLoader({fetchImpl=globalThis.fetch,importImpl=url=>import(url),urls=startupModuleURLs(),astraURL=astraStartupURL(urls[0]||import.meta.url),probe=urls[0]?.protocol==='https:'||urls[0]?.protocol==='http:'}={}){
 let loaded=null,basePending=null,baseFailure=null,astra=null,astraPending=null,astraFailure=null;
 const importChecked=async(url,phase)=>{try{return await importImpl(url.href);}catch(cause){throw nativeFailure(phase,url,cause);}};
 return async function load({stillCurrent=()=>true,signal,prepareAstra=false}={}){
  const check=()=>{if(!stillCurrent()||signal?.aborted)throw cancelled();};
  check();
  if(!loaded&&baseFailure)throw baseFailure;
  if(prepareAstra&&!astra&&astraFailure)throw astraFailure;
  // The separately imported New Game initializer is mandatory only for a
  // pending fresh Astra start. Probe it before any native import can cache
  // a transient fetch failure, including when the base world is already warm.
  const targets=[...(!loaded&&!basePending?urls:[]),...(prepareAstra&&!astra&&!astraPending?[astraURL]:[])];
  if(probe&&targets.length){const abort=new AbortController(),cancel=()=>abort.abort();signal?.addEventListener('abort',cancel,{once:true});const timer=setTimeout(cancel,10000);
   try{
    await Promise.all(targets.map(async url=>{let res;try{res=await fetchImpl(url.href,{cache:'no-cache',credentials:'same-origin',signal:abort.signal});}catch(e){throw new Error('Module fetch failed: '+safeDiagnosticText(url.href,120)+' · '+safeDiagnosticText(e?.message||e),{cause:e});}if(!res.ok)throw new Error('HTTP '+res.status+' '+url.pathname);
     const type=(res.headers?.get?.('content-type')||'').split(';')[0].trim().toLowerCase();
     if(type&&!/^(?:text|application)\/(?:x-)?(?:java|ecma)script(?:[0-9.]*|)$/.test(type)&&type!=='text/jscript'&&type!=='text/livescript')throw new Error('Unexpected module content type '+type+' '+url.pathname);
     try{await res.arrayBuffer();}catch(e){throw new Error('Module response interrupted: '+safeDiagnosticText(url.href,120)+' · '+safeDiagnosticText(e?.message||e),{cause:e});}}));
   }catch(e){if(!stillCurrent()||signal?.aborted)throw new StartupError('cancelled','Startup cancelled.',e);throw new StartupError('module-fetch','Game code is temporarily unavailable. Retry without losing your progress.',e);}
   finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel);abort.abort();}
  }
  check();
  // Native ESM imports cannot be cancelled once started. Reuse an in-flight
  // native promise when pause/rotation starts a fresh request; stale callers
  // still cannot attach a world. Failed native imports remain reload-only.
  if(!loaded){
   if(baseFailure)throw baseFailure;
   if(!basePending)basePending=(async()=>{try{
    const [surface,sourceLifecycle]=await Promise.all([importChecked(urls[0],'surface-runtime-import'),importChecked(urls.at(-1),'source-lifecycle-import')]);
    if(typeof surface?.SurfaceWorld!=='function')throw nativeFailure('surface-runtime-exports',urls[0],Error('SurfaceWorld export unavailable'));
    if(typeof sourceLifecycle?.prepareMola16Mission!=='function')throw nativeFailure('source-lifecycle-exports',urls.at(-1),Error('prepareMola16Mission export unavailable'));
    return loaded={SurfaceWorld:surface.SurfaceWorld,sourceLifecycle};
   }catch(e){baseFailure=e?.kind==='native-module'?e:nativeFailure('surface-startup',urls[0],e);throw baseFailure;}finally{basePending=null;}})();
   await basePending;
  }
  check();
  if(prepareAstra&&!astra){
   if(astraFailure)throw astraFailure;
   if(!astraPending)astraPending=(async()=>{try{
    const result=await importChecked(astraURL,'astra-initializer-import');if(typeof result?.initializeAstraStart!=='function')throw nativeFailure('astra-initializer-exports',astraURL,Error('initializeAstraStart export unavailable'));
    return astra=result.initializeAstraStart;
   }catch(e){astraFailure=e?.kind==='native-module'?e:nativeFailure('astra-startup',astraURL,e);throw astraFailure;}finally{astraPending=null;}})();
   await astraPending;
  }
  check();return prepareAstra?{...loaded,initializeAstraStart:astra}:loaded;
 };
}
export const loadSurfaceModules=createSurfaceModuleLoader();
