// Browser startup gate: no geometry substitute, no simulation clock or input
// while required current source assets are pending. A failed load offers retry
// via returning to the original menu/mission; saves and state are not changed.
export function emptyModelAnchor(T,label){const o=new T.Group();o.name=label+' / loading current source';o.userData.sourcePending=true;return o;}
export function showSourceGate(world){const node=document.createElement('div');node.id='source-model-loading';node.setAttribute('role','status');node.setAttribute('aria-live','polite');node.style.cssText='position:absolute;inset:0;z-index:999;display:grid;place-items:center;background:#090c0e;color:#e9edef;padding:24px;text-align:center;font:500 14px/1.6 system-ui';const card=document.createElement('div');const heading=document.createElement('h2');heading.textContent='Preparing current models';const caption=document.createElement('p');caption.textContent='Loading Surveyor, astronaut, rover and instruments. No substitute models are displayed.';card.append(heading,caption);node.append(card);world.root.append(node);world.stage.host.dataset.sourceModels='loading';world._sourceGate=node;world.overlay='source-loading';return {node,card,heading,caption};}
export function sourceReady(world,gate){if(world.disposed)return false;gate.node.remove();world._sourceGate=null;world.overlay=null;world.stage.host.dataset.sourceModels='ready';return true;}
export function sourceFailed(world,gate,err){if(world.disposed)return false;world.stage.host.dataset.sourceModels='failed';gate.heading.textContent='Current model unavailable';gate.caption.textContent='The actual source model could not load. Retry in this tab or open the mission menu. Your mission is paused and state is retained.';if(typeof world.onRetry==='function'){const retry=document.createElement('button');retry.type='button';retry.className='action';retry.textContent='Retry current models';retry.addEventListener('click',()=>{if(!world.disposed)world.onRetry();});gate.card.append(retry);retry.focus({preventScroll:true});}const button=document.createElement('button');button.type='button';button.className='action';button.textContent='Mission menu';button.addEventListener('click',()=>{if(!world.disposed){gate.node.remove();world._sourceGate=null;world.overlay=null;world.onPause();}});gate.card.append(button);world.stage.host.dataset.sourceModelError=String(err?.message||err).slice(0,200);return false;}
export function dismissSourceGate(world){world._sourceGate?.remove();world._sourceGate=null;}

// Keep the already-visible source gate until the actual initial scene is ready.
// The virtual hook is optional (ordinary surface starts need no carrier load).
// It runs only after base source assets, including the docked Surveyor, resolve.
export async function startWithSourceModels(world,gate,required,start){
 try{
  await Promise.all(required);
  if(world.disposed)return false;
  await world.prepareInitialScene?.(gate);
  if(world.disposed)return false;
  return sourceReady(world,gate)&&start();
 }catch(err){return sourceFailed(world,gate,err);}
}
// Physical carrier initial scene. Reuse the normal deduplicated loadCarrier
// promise; no fabricated progress, duplicate fetch or early simulation.
export async function prepareInitialCarrierSource(world,gate){
 if(world.disposed)return false;
 gate.heading.textContent='Preparing Astra’s native bridge';
 gate.caption.textContent='Loading the original carrier interior, docked Surveyor and station models. The mission is paused until the current scene is ready.';
 const view=await world.loadCarrier();
 if(world.disposed)return false;
 const deck=view?.deck?.userData?.astra;
 if(!view?.scene||view.deck.parent!==view.scene||!Number.isFinite(deck?.triangles)||deck.triangles<=0||!deck.loaded?.has('control')||!deck.loaded?.has('transit')||!view.survey?.userData?.isActual)throw Error(world._carrierError||'Native Astra bridge source unavailable');
 return true;
}
