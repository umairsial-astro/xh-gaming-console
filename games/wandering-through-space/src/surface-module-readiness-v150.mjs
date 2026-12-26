// Preflight only the active startup roots and recent direct dependencies.
// Fetch uses the exact import-map URLs native import() will request. Do not
// prefetch the entire static graph, terrain, model assets or optional guides.
const STARTUP=['surface-world-mobile-controls-v149.mjs','surface-world-deck-audio-v145.mjs','surface-world-core-mars-v125.mjs','surface-world-machinery-mars-v125.mjs','render-stage-continuity-v124.mjs','software-raster-source-occlusion-v149.mjs','surface-audio-astra-v159.mjs','astra-audio-pack-v159.mjs','vehicle-night-lights-v159.mjs','mars-mola16-mission-v144.mjs'];
const ASTRA_START='new-astra-mission-v151.mjs';
export class StartupError extends Error{constructor(kind,message,cause){super(message,{cause});this.kind=kind;}}
function resolveStartupNames(names,base,doc){
 const root=new URL('../',base),map=doc?.querySelector?.('script[type="importmap"]');let mappings={};try{mappings=JSON.parse(map?.textContent||'{}').imports||{};}catch{}
 return names.map(name=>{const key='./src/'+name;return new URL(mappings[key]||key,root);});
}
export function startupModuleURLs(base=import.meta.url,doc=globalThis.document){return resolveStartupNames(STARTUP,base,doc);}
export function astraStartupURL(base=import.meta.url,doc=globalThis.document){return resolveStartupNames([ASTRA_START],base,doc)[0];}
const nativeMessage='The game renderer could not initialize in this tab. A browser may retain a failed module until a fresh page load.';
const cancelled=()=>new StartupError('cancelled','Startup cancelled.');
export function createSurfaceModuleLoader({fetchImpl=globalThis.fetch,importImpl=url=>import(url),urls=startupModuleURLs(),astraURL=astraStartupURL(urls[0]||import.meta.url),probe=urls[0]?.protocol==='https:'||urls[0]?.protocol==='http:'}={}){
 let loaded=null,basePending=null,baseFailure=false,astra=null,astraPending=null,astraFailure=false;
 return async function load({stillCurrent=()=>true,signal,prepareAstra=false}={}){
  const check=()=>{if(!stillCurrent()||signal?.aborted)throw cancelled();};
  check();
  if(!loaded&&baseFailure||prepareAstra&&!astra&&astraFailure)throw new StartupError('native-module','The browser retained a failed game code import in this tab.');
  // The separately imported New Game initializer is mandatory only for a
  // pending fresh Astra start. Probe it before any native import can cache
  // a transient fetch failure, including when the base world is already warm.
  const targets=[...(!loaded&&!basePending?urls:[]),...(prepareAstra&&!astra&&!astraPending?[astraURL]:[])];
  if(probe&&targets.length){const abort=new AbortController(),cancel=()=>abort.abort();signal?.addEventListener('abort',cancel,{once:true});const timer=setTimeout(cancel,10000);
   try{
    await Promise.all(targets.map(async url=>{const res=await fetchImpl(url.href,{cache:'no-cache',credentials:'same-origin',signal:abort.signal});if(!res.ok)throw new Error('HTTP '+res.status+' '+url.pathname);
     const type=(res.headers?.get?.('content-type')||'').split(';')[0].trim().toLowerCase();
     if(type&&!/^(?:text|application)\/(?:x-)?(?:java|ecma)script(?:[0-9.]*|)$/.test(type)&&type!=='text/jscript'&&type!=='text/livescript')throw new Error('Unexpected module content type '+type+' '+url.pathname);
     await res.arrayBuffer();}));
   }catch(e){if(!stillCurrent()||signal?.aborted)throw new StartupError('cancelled','Startup cancelled.',e);throw new StartupError('module-fetch','Game code is temporarily unavailable. Retry without losing your progress.',e);}
   finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel);abort.abort();}
  }
  check();
  // Native ESM imports cannot be cancelled once started. Reuse an in-flight
  // native promise when pause/rotation starts a fresh request; stale callers
  // still cannot attach a world. Failed native imports remain reload-only.
  if(!loaded){
   if(baseFailure)throw new StartupError('native-module','The browser retained a failed game code import in this tab.');
   if(!basePending)basePending=(async()=>{try{
    const [surface,sourceLifecycle]=await Promise.all([importImpl(urls[0].href),importImpl(urls.at(-1).href)]);
    if(typeof surface.SurfaceWorld!=='function'||typeof sourceLifecycle.prepareMola16Mission!=='function')throw new Error('Startup module exports unavailable');
    return loaded={SurfaceWorld:surface.SurfaceWorld,sourceLifecycle};
   }catch(e){baseFailure=true;throw new StartupError('native-module',nativeMessage,e);}finally{basePending=null;}})();
   await basePending;
  }
  check();
  if(prepareAstra&&!astra){
   if(astraFailure)throw new StartupError('native-module','The browser retained a failed new-mission initializer in this tab.');
   if(!astraPending)astraPending=(async()=>{try{
    const result=await importImpl(astraURL.href);if(typeof result.initializeAstraStart!=='function')throw new Error('New mission initializer export unavailable');
    return astra=result.initializeAstraStart;
   }catch(e){astraFailure=true;throw new StartupError('native-module',nativeMessage,e);}finally{astraPending=null;}})();
   await astraPending;
  }
  check();return prepareAstra?{...loaded,initializeAstraStart:astra}:loaded;
 };
}
export const loadSurfaceModules=createSurfaceModuleLoader();
