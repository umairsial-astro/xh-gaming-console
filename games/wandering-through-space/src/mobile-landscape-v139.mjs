// Landscape-only mobile gameplay. Native orientation is requested on the user's
// explicit gesture; never pretend a portrait canvas is landscape or rotate pointer
// coordinates. If fullscreen/orientation lock is denied, remain in the menu until
// physical landscape is actually available.
export function mobileViewport(win=window){
 const matches=q=>!!win.matchMedia?.(q)?.matches,nav=win.navigator||{};
 // Touch-capable desktop/laptop with primary mouse/trackpad is still desktop.
 // A short desktop browser window is never enough to make it a phone.
 if(matches('(pointer: fine)')&&matches('(hover: hover)'))return false;
 if(matches('(pointer: coarse)'))return true;
 const touches=Number(nav.maxTouchPoints)||0;
 if(!touches)return false;
 const mobileUA=nav.userAgentData?.mobile===true||/Android|iPhone|iPad|iPod|Mobile/i.test(nav.userAgent||'')||(nav.platform==='MacIntel'&&touches>1);
 return mobileUA||(matches('(hover: none)')&&Math.min(win.screen?.width||win.innerWidth,win.screen?.height||win.innerHeight)<=850);
}
export function landscapeViewport(win=window){const w=Number(win.innerWidth)||0,h=Number(win.innerHeight)||0,type=win.screen?.orientation?.type;/* A keyboard can shorten the viewport without rotating the phone. */if(typeof type==='string'&&type.startsWith('portrait'))return false;const legacy=win.orientation;if(!type&&typeof legacy==='number'&&Math.abs(legacy)%180===0)return false;return w>h&&h>0;}
export class LandscapeSession{
 constructor({win=window,doc=document,onPortrait=()=>{},onLandscape=()=>{}}={}){
  this.win=win;this.doc=doc;this.onPortrait=onPortrait;this.onLandscape=onLandscape;this.pending=null;this.active=false;this.wanted=false;this.ownedFullscreen=false;this.ownedLock=false;this.generation=0;this.requesting=false;this.gate=null;this.appWasInert=false;this.listeners=[];this.wasLandscape=false;
  this.sync=this.sync.bind(this);for(const [o,n]of [[win,'resize'],[win,'orientationchange'],[win.visualViewport,'resize'],[doc,'fullscreenchange'],[doc,'webkitfullscreenchange'],[win.screen?.orientation,'change']])if(o?.addEventListener){o.addEventListener(n,this.sync,{passive:true});this.listeners.push([o,n,this.sync]);}
  this.keys=e=>{if(!this.gate||this.gate.hidden)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation?.();this.leave();return;}if(e.key==='Tab'){const controls=[...this.gate.querySelectorAll('button:not([hidden]),a:not([hidden])')];if(!controls.length)return;const i=controls.indexOf(this.doc.activeElement);if((!e.shiftKey&&i===controls.length-1)||(e.shiftKey&&i<=0)||i<0){e.preventDefault();controls[e.shiftKey?controls.length-1:0].focus?.();}}};doc.addEventListener('keydown',this.keys,true);this.sync();
 }
 fullscreenElement(){return this.doc.fullscreenElement||this.doc.webkitFullscreenElement||null;}
 showGate(){
  if(!this.gate){const d=this.doc,el=d.createElement('section');el.id='mobile-landscape-gate';el.className='mobile-landscape-gate';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby','mobile-landscape-title');el.hidden=true;
   el.innerHTML='<div class="landscape-card"><svg class="landscape-symbol" viewBox="0 0 96 80" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><rect x="10" y="6" width="28" height="50" rx="4"/><path d="M15 13h18M15 49h18"/><rect x="43" y="47" width="50" height="28" rx="4"/><path d="M50 52v18M86 52v18M43 12c19-4 33 4 36 21M72 27l7 8 7-9" stroke-linecap="round" stroke-linejoin="round"/></svg><p class="eyebrow">MOBILE FLIGHT DISPLAY</p><h2 id="mobile-landscape-title">Rotate to landscape</h2><p>Turn your phone sideways for the full cockpit, controls and map. The mission will begin or resume when the game viewport is landscape.</p><p id="mobile-landscape-status" role="status" aria-live="polite">Waiting for landscape orientation.</p><div class="landscape-actions"><button id="landscape-retry" type="button">Try fullscreen again</button><button id="landscape-cancel" type="button">Back</button><a id="landscape-direct" target="_blank" rel="noopener noreferrer" hidden>Open game directly ↗</a></div><small>Portrait does not advance the mission or consume life support.</small></div>';
   d.body.append(el);this.gate=el;el.querySelector('#landscape-retry').addEventListener('click',()=>{this.requestNative();this.sync()});el.querySelector('#landscape-cancel').addEventListener('click',()=>this.leave());
   const direct=el.querySelector('#landscape-direct');let embedded=false;try{embedded=this.win.self!==this.win.top}catch{embedded=true}if(embedded){direct.hidden=false;direct.href=this.win.location.href;}
  }
  if(!this.gate.hidden)return;this.focusBeforeGate=this.doc.activeElement;const app=this.doc.getElementById('app');if(app){this.appWasInert=!!app.inert;app.inert=true;}this.gate.hidden=false;this.doc.documentElement.dataset.landscapeGate='true';this.gate.querySelector('#landscape-retry')?.focus?.({preventScroll:true});
 }
 hideGate(){if(!this.gate||this.gate.hidden)return;this.gate.hidden=true;delete this.doc.documentElement.dataset.landscapeGate;const app=this.doc.getElementById('app');if(app)app.inert=this.appWasInert;this.focusBeforeGate?.focus?.({preventScroll:true});this.focusBeforeGate=null;}
 status(msg){const o=this.gate?.querySelector('#mobile-landscape-status');if(o)o.textContent=msg;}
 start(run){
  if(typeof run!=='function'||this.doc.hidden)return false;if(!mobileViewport(this.win)){run();return true;}
  this.pending=run;this.wanted=true;this.active=false;this.generation++;if(!landscapeViewport(this.win))this.showGate();
  // This call starts in the actual click/tap stack, before any await.
  this.requestNative();this.sync();return true;
 }
 async requestNative(){
  if(!mobileViewport(this.win)||!this.wanted||this.requesting||this.doc.hidden)return;
  this.requesting=true;const gen=this.generation,target=this.doc.documentElement,orientation=this.win.screen?.orientation;let failed=false;const existed=!!this.fullscreenElement();
  try{
   if(!existed){
    const req=target.requestFullscreen||target.webkitRequestFullscreen;
    if(req&&this.doc.fullscreenEnabled!==false){
     try{await Promise.resolve(req.call(target));if(this.fullscreenElement()===target)this.ownedFullscreen=true;}catch{failed=true;}
    }
   }
   if(this.wanted&&!this.doc.hidden&&gen===this.generation&&typeof orientation?.lock==='function'){try{await orientation.lock('landscape');this.ownedLock=true;}catch{failed=true;}}
  }finally{this.requesting=false;if(!this.wanted){this.releaseNative();return;}if(gen!==this.generation){this.sync();return;}
   this.status(failed?'Fullscreen or rotation lock is unavailable here. Rotate your phone manually, or open the game directly.':'Waiting for the landscape game viewport.');this.sync();
  }
 }
 releaseNative(){
  if(this.ownedLock){this.ownedLock=false;try{this.win.screen?.orientation?.unlock?.()}catch{}}
  if(this.ownedFullscreen){this.ownedFullscreen=false;if(this.fullscreenElement()===this.doc.documentElement){const exit=this.doc.exitFullscreen||this.doc.webkitExitFullscreen;try{Promise.resolve(exit?.call(this.doc)).catch(()=>{})}catch{}}}
 }
 sync(){
  const mobile=mobileViewport(this.win),wide=landscapeViewport(this.win),root=this.doc.documentElement;
  if(mobile)root.dataset.mobileLandscape=wide?'true':'false';else delete root.dataset.mobileLandscape;
  if(mobile&&wide&&!this.wasLandscape)this.onLandscape();this.wasLandscape=mobile&&wide;
  if(!this.wanted||this.doc.hidden)return;
  if(!mobile||wide){if(this.pending){const run=this.pending;this.pending=null;this.active=true;this.hideGate();run();}return;}
  if(this.active){this.active=false;this.wanted=false;this.generation++;this.hideGate();this.onPortrait();this.releaseNative();return;}
  if(this.pending)this.showGate();
 }
 leave(){this.pending=null;this.active=false;this.wanted=false;this.generation++;this.hideGate();this.releaseNative();}
 destroy(){this.leave();for(const[o,n,fn]of this.listeners)o.removeEventListener?.(n,fn);this.doc.removeEventListener?.('keydown',this.keys,true);this.gate?.remove();this.gate=null;delete this.doc.documentElement.dataset.mobileLandscape;}
}
