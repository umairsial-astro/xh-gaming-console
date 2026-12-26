import {SurfaceWorld as Base} from './surface-world-moon-ui-v141.mjs';
import {moonSortieActive,MOON_SORTIE} from './moon-sortie-state-v139.mjs';
import {makeMoonCockpit,frameMoonCockpit,detachMoonCockpit,moonCockpitLook} from './moon-cockpit-view-v141.mjs';
const $=id=>document.getElementById(id),write=(id,v)=>{const e=$(id);if(e)e.textContent=v;};
export class SurfaceWorld extends Base{
 createMoonCockpit(){return makeMoonCockpit(this._moonView,{software:this.software,quality:this.settings.quality});}
 cameraFrame(t=0,input=this.input()){
  const s=this.m.planetExpedition?.moonSortie,enabled=moonSortieActive(this.m)&&s.phase!=='eva'&&this.settings.camera==='first-person';
  if(!enabled&&this._moonCockpit?.active)detachMoonCockpit(this._moonCockpit,this.camera);
  if(!moonSortieActive(this.m)&&this._moonCockpit){detachMoonCockpit(this._moonCockpit,this.camera,{dispose:true});this._moonCockpit=null;}
  const result=super.cameraFrame(t,input);
  if(enabled&&this._moonView?.ready){
   if(!this._moonCockpit){
    const rec=this.createMoonCockpit();this._moonCockpit=rec;
    rec.pending.then(ok=>{if(this.disposed||this._moonCockpit!==rec||!moonSortieActive(this.m))return;if(!ok&&this.settings.camera==='first-person'){this.onNotice('Original Moon Surveyor cockpit unavailable; external flight view remains enabled.');}if(!this.overlay)this.cameraFrame();this.updateHUD();});
   }
   if(this._moonCockpit.source)frameMoonCockpit(this._moonCockpit,this.camera,s,input,this.frameDt||.033,t||performance.now());
  }
  if(this.stage?.host){
   const ds=this.stage.host.dataset;if(moonSortieActive(this.m)){ds.moonCockpit=this._moonCockpit?.active?'native-pilot':enabled?this._moonCockpit?.cabin.userData.nativeCockpitError?'source-unavailable':'source-loading':'off';if(enabled)ds.moonCamera=this._moonCockpit?.active?'source-cockpit-fpp':'external-flight';}else delete ds.moonCockpit;
  }
  return result;
 }
 look(dx,dy){if(this._moonCockpit?.active&&!this.overlay){moonCockpitLook(this._moonCockpit,dx*this.settings.sensitivity,dy*this.settings.sensitivity*(this.settings.invertY?-1:1));return;}return super.look(dx,dy);}
 updateHUD(){
  super.updateHUD();if(!moonSortieActive(this.m))return;const s=this.m.planetExpedition.moonSortie;if(s.phase==='eva'||this.settings.camera!=='first-person'||!this._moonView?.ready)return;
  const active=this._moonCockpit?.active,failed=this._moonCockpit?.cabin.userData.nativeCockpitError,host=$('world-host'),label=s.phase==='parked'?'PARKED':'FLIGHT';
  write('flight-mode',active?label+' · SOURCE COCKPIT':failed?label+' · EXTERNAL FALLBACK':label+' · EXTERNAL / LOADING COCKPIT');
  if(active){
   host?.setAttribute('aria-label',s.phase==='parked'?'Source Surveyor cockpit parked on Moon. E deploys and exits stairs; W stows and lifts.':'Original Surveyor cockpit flight; W/S altitude, A/D turn, Space cruise, Space + Shift boost.');
   host?.setAttribute('aria-description','Seated original source cockpit and animated controls. Limited downward sightline from the fitted dashboard; select third-person for landing visibility. No cabin walking simulated.');
  }else{
   host?.setAttribute('aria-description',failed?'Original cockpit source unavailable; external flight fallback. EVA first-person remains available.':'Original cockpit source loading; external flight view remains available meanwhile.');
   const status=$('moon-source-status');if(status){status.hidden=false;status.textContent=failed?'Original cockpit unavailable. External view still works.':'Loading original Surveyor cockpit… External flight view remains usable.';}
  }
 }
 spaceCommand(){const s=this.m.planetExpedition?.moonSortie;if(this._moonCockpit&&!this.overlay&&moonSortieActive(this.m)&&s.phase==='flight'&&s.ship.altitudeM>=MOON_SORTIE.stagingHeightM-.01){detachMoonCockpit(this._moonCockpit,this.camera,{dispose:true});this._moonCockpit=null;}return super.spaceCommand();}
 destroy(){if(this._moonCockpit){detachMoonCockpit(this._moonCockpit,this.camera,{dispose:true});this._moonCockpit=null;}if(this.stage?.host)delete this.stage.host.dataset.moonCockpit;super.destroy();}
}
