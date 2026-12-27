import {isCarrierVisit} from './carrier-state-v124-dock.mjs';
import {setAstraSpeedScale,setAstraCruiseHold,toggleAstraPrecision} from './astra-pilot-state-v127.mjs';
import {pickAstraDisplay} from './astra-display-inspect-v155.mjs';

// The native bench sits opposite the pilot seat at (12, 2.3).
export function atNavDesk(w){
 const m=w.m,c=m.carrierVisit;
 return !!(c?.mode==='carrier'&&isCarrierVisit(m)&&!m.astraFlight?.active&&
  w._carrierView?.deck&&c.z>=.55&&c.z<=1.65&&Math.abs(c.x-12)<=1.32);
}
export function bindTerminal(w){
 const available=()=>!w.disposed&&!w.overlay&&!w.root?.hidden&&!document.hidden&&
  !!w._carrierView?.deck&&(w.activeAstra?.()||atNavDesk(w));
 async function open(){
  if(!available())return;
  const pilot=w.activeAstra?.()?{
   scale:value=>setAstraSpeedScale(w.m,value),
   precision:()=>toggleAstraPrecision(w.m),
   cruise:()=>{setAstraCruiseHold(w.m,true);w.updateHUD();},
   expedition:()=>document.getElementById('expedition-open')?.click()
  }:null;
  w.release();w.overlay='navigation';w.audio?.update(0,{paused:true});
  if(document.pointerLockElement)document.exitPointerLock?.();
  w.updateHUD();
  let close;
  const resume=()=>{
   if(close)w.handlers.signal.removeEventListener('abort',close);
   if(w.disposed||w.overlay!=='navigation')return;
   w.overlay=null;w.last=0;w.acc=0;w.release();w.updateHUD();
   w.stage.host.focus?.({preventScroll:true});
  };
  try{
   const {openNavigation}=await import('./navigation-v160.mjs');
   if(!w.disposed&&w.overlay==='navigation'){
    close=await openNavigation({mission:w.m,onClose:resume,pilot});
    if(typeof close==='function')w.handlers.signal.addEventListener('abort',close,{once:true});
   }
  }catch(err){console.error(err);resume();w.onNotice('Flight computer unavailable. Retry from the pilot seat.');}
 }
 w.openFlightDesk=open;
 if(w.stage?.host)w.listen(w.stage.host,'pointerdown',e=>{
  if(w._astraDisplayFocus==='MAIN'&&pickAstraDisplay(w,e,true)==='MAIN'){
   e.preventDefault();e.stopImmediatePropagation();open();
  }
 },{capture:true});
 w.listen(window,'keydown',e=>{
  if(e.code!=='KeyN'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target?.isContentEditable||e.target?.matches?.('select,input,textarea')||!available())return;
  e.preventDefault();e.stopImmediatePropagation();return open();
 });

}

// The local Mars save frame remains intact when the stellar map is closed.
// Advance a committed course in simulation time, including during a deck walk
// on the native bridge. The crew renderer owns the clock while inside decks.
import {BODIES,positionKm} from './cosmos-data-v160.mjs';
import {validFlight,step,release} from './navigation-flight-v160.mjs';
const none=new Set(),lookup=id=>BODIES.find(b=>b.id===id);
export function advanceCourse(w,input,dt){
 const f=w.m.astraNavigation;
 if(!(f?.route||f?.lock)||w.disposed||w.root?.hidden||globalThis.document?.hidden)return;
 const walking=w.overlay==='decks';
 if((w.overlay&&!walking)||!Number.isFinite(dt)||dt<=0||!validFlight(f,lookup))return;
 const inTransit=!!f.route;
 if(!walking&&inTransit&&w.activeAstra?.()&&(input.forward||input.right||input.jump||input.down||input.sprint)){
  release(f);w.onNotice('Stellar course cancelled by manual controls.');return;
 }
 const now=Date.now();
 step(f,dt,id=>positionKm(id,now),none);
 if(inTransit&&f.lock)w.onNotice('Flight computer · '+lookup(f.target).name+' · '+f.phase);
}
