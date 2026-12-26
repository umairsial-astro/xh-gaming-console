// Preflight the small, actively requested startup chain only. Fetch uses the
// same import-map URLs the native module loader will use, warming its HTTP
// cache before import() can permanently cache a failed nested module URL.
const STARTUP=['surface-world-mobile-controls-v149.mjs','surface-world-deck-audio-v145.mjs','surface-world-core-mars-v125.mjs','surface-world-machinery-mars-v125.mjs','render-stage-continuity-v124.mjs','software-raster-source-occlusion-v149.mjs','mars-mola16-mission-v144.mjs'];
export class StartupError extends Error{constructor(kind,message,cause){super(message,{cause});this.kind=kind;}}
export function startupModuleURLs(base=import.meta.url,doc=globalThis.document){
 const root=new URL('../',base),map=doc?.querySelector?.('script[type="importmap"]');let mappings={};try{mappings=JSON.parse(map?.textContent||'{}').imports||{};}catch{}
 return STARTUP.map(name=>{const key='./src/'+name;return new URL(mappings[key]||key,root);});
}
export function createSurfaceModuleLoader({fetchImpl=globalThis.fetch,importImpl=url=>import(url),urls=startupModuleURLs(),probe=urls[0]?.protocol==='https:'||urls[0]?.protocol==='http:'}={}){
 let loaded=null,nativeFailure=false;
 return async function load({stillCurrent=()=>true,signal}={}){
  if(loaded)return loaded;if(nativeFailure)throw new StartupError('native-module','The browser retained a failed game code import in this tab.');
  if(!stillCurrent()||signal?.aborted)throw new StartupError('cancelled','Startup cancelled.');
  if(probe){const abort=new AbortController(),cancel=()=>abort.abort();signal?.addEventListener('abort',cancel,{once:true});const timer=setTimeout(cancel,10000);
   try{
    await Promise.all(urls.map(async url=>{const res=await fetchImpl(url.href,{cache:'no-cache',credentials:'same-origin',signal:abort.signal});if(!res.ok)throw new Error('HTTP '+res.status);const type=res.headers?.get?.('content-type')||'';if(/text\/html/i.test(type))throw new Error('Unexpected web page instead of module');await res.arrayBuffer();}));
   }catch(e){if(!stillCurrent()||signal?.aborted)throw new StartupError('cancelled','Startup cancelled.',e);throw new StartupError('module-fetch','Game code is temporarily unavailable. Retry without losing your progress.',e);}
   finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel);abort.abort();}
  }
  if(!stillCurrent()||signal?.aborted)throw new StartupError('cancelled','Startup cancelled.');
  try{const [surface,sourceLifecycle]=await Promise.all([importImpl(urls[0].href),importImpl(urls.at(-1).href)]);if(typeof surface.SurfaceWorld!=='function'||typeof sourceLifecycle.prepareMola16Mission!=='function')throw new Error('Startup module exports unavailable');loaded={SurfaceWorld:surface.SurfaceWorld,sourceLifecycle};return loaded;}
  catch(e){nativeFailure=true;throw new StartupError('native-module','The game renderer could not initialize in this tab. A browser may retain a failed module until a fresh page load.',e);}
 };
}
export const loadSurfaceModules=createSurfaceModuleLoader();
