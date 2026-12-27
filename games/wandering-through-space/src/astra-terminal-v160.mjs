import {isCarrierVisit} from './carrier-state-v124-dock.mjs';
import {deployPlanetSurface} from './planet-surface-v168.mjs';
import {setAstraSpeedScale,setAstraCruiseHold,toggleAstraPrecision} from './astra-pilot-state-v127.mjs';
import {pickAstraDisplay} from './astra-display-inspect-v155.mjs';

// The native bench sits opposite the pilot seat at (12, 2.3).
export function atNavDesk(w){
 const m=w.m,c=m.carrierVisit;
 return !!(!w.planetSurface?.active&&!w.crewDeck?.active&&c?.mode==='carrier'&&isCarrierVisit(m)&&!m.astraFlight?.active&&
  w._carrierView?.deck&&c.z>=.55&&c.z<=1.65&&Math.abs(c.x-12)<=1.32);
}
export function bindTerminal(w){
 const available=()=>!w.disposed&&!w.overlay&&!w.planetSurface?.active&&!w.root?.hidden&&!document.hidden&&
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
    close=await openNavigation({mission:w.m,onClose:resume,pilot,onSurface:id=>deployPlanetSurface(w,id)});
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
// The shared simulation loop advances a committed course during bridge and
// crew walking. Actual menus suspend the same clock in both locations.
import {BODIES,positionKm} from './cosmos-data-v160.mjs';
import {validFlight,step,release} from './navigation-flight-v160.mjs';
const none=new Set(),lookup=id=>BODIES.find(b=>b.id===id);
export function advanceCourse(w,input,dt){
 const f=w.m.astraNavigation;
 if(!f||w.disposed||w.root?.hidden||globalThis.document?.hidden)return;
 if(w.overlay||!Number.isFinite(dt)||dt<=0||!validFlight(f,lookup))return;
 const inTransit=!!f.route;
 if(inTransit&&w.activeAstra?.()&&(input.forward||input.right||input.jump||input.down||input.sprint)){
  release(f);f.velocity=[0,0,0];w.onNotice('Stellar course cancelled by manual controls.');return;
 }
 if(!f.route&&!f.lock&&w.activeAstra?.())return;
 if((f.route||f.lock)&&w.m.astraFlight){w.m.astraFlight.velocityGameMps=[0,0,0];w.m.astraFlight.cruiseHold=false;}
 const now=Date.now();
 step(f,dt,id=>positionKm(id,now),none);
 if(inTransit&&f.lock)w.onNotice('Flight computer · '+lookup(f.target).name+' · '+f.phase);
}
