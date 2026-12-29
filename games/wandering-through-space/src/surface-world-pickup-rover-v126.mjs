import * as T from '../vendor/three/three.module.min.js';
import {SurfaceWorld as Base} from './surface-world-rover-v125.mjs';
import {inventoryFeedback} from './inventory-ui-v138.mjs';
import {SITES,currentTarget,interact,terrainHeight} from './surface-physics-machinery-mars-v124.mjs';
import {PickupTransaction,IDLE_INPUT,seatGroundItem} from './pickup-transaction-v126.mjs';
import {isLocalSpace} from './local-space-state-v105.mjs';
import {applyAstronautFPP} from './astronaut-fpp-v117.mjs';
import {loadEquipment,EQUIPMENT_NAMES} from './astra-equipment-material-v117.mjs';
import {packEquipment,RACK_SITE,CRADLE_SITE} from './equipment-state-v110.mjs';
import {CABINS} from './interior-state-mars-v124.mjs';
import {clearScene} from './render-stage-v051.mjs';
const $=id=>document.getElementById(id);
const v3=()=>new T.Vector3;
const cloneMission=m=>structuredClone(m);
export class SurfaceWorld extends Base{
 syncObjects(){const r=super.syncObjects();if(this.crate?.visible&&!this._pickup&&this.crate.parent===this.scene)seatGroundItem(this.crate,terrainHeight);return r;}
 pickupBusy(){return !!(this._pickup||this._loadingPickup)}
 canPickup(){const m=this.m,s=m.surface,p=m.player;return !!(p.healthPercent&&p.stance==='stand'&&(s.interior||s.grounded)&&!s.rover?.driving&&!s.flight?.piloting&&!s.flight?.preparing&&!isLocalSpace(m)&&!m.carrierVisit&&this.player?.userData.userRig?.astraMotion);}
 startPickup(item,options){
  if(!this.canPickup()||this._pickup||!this.player?.parent){this.onNotice('Stand safely and wait for the source astronaut rig before picking up.');return false;}
  const actor=this.player;item.updateWorldMatrix(true,true);const local=actor.parent.worldToLocal(new T.Box3().setFromObject(item).getCenter(v3())),dx=local.x-actor.position.x,dz=local.z-actor.position.z;
  const distance=Math.hypot(dx,dz);if(distance>options.maxDistance){this.onNotice(options.reachFailure||'Move closer to the physical object before picking it up.');return false;}
  // The original rig reaches with its right arm. A moderate sideways stance
  // brings that shoulder forward without moving the player's feet or object.
  const yaw=Math.atan2(dx,dz)-Math.PI-(options.shelfPatch?Math.PI/6:options.shelfWater&&distance>.73?Math.PI/4:0);this.m.player.bodyYawRad=yaw;this.bodyYaw=yaw;actor.rotation.y=yaw+Math.PI;
  this.release();this.gesture='none';this.gestureUntil=0;this._pickup=new PickupTransaction(actor,item,options);this._pickupStage='reach';this.updateHUD();this.onNotice('Reaching for '+options.label+' · Hold still');return true;
 }
 use(){if(this.pickupBusy()){this.onNotice('Pickup in progress · hold still');return;}if(!this.overlay&&!isLocalSpace(this.m)&&currentTarget(this.m)==='recover'){
  if(!this.crate?.visible)return;
  if(!this.canPickup()){this.onNotice('Stand safely and wait for the astronaut model before picking up.');return;}
  return this.startPickup(this.crate,{label:'habitat kit',clip:'pickup',maxDistance:1.25,contactRadius:.028,groundHeight:terrainHeight,commit:()=>{if(this.m.surface.kitRecovered||currentTarget(this.m)!=='recover')return {ok:false,message:'Pickup cancelled; kit remains available'};const message=interact(this.m);return {ok:message==='Habitat kit recovered',message};}});
 }return super.use();}
 input(){return this.pickupBusy()?{...IDLE_INPUT}:super.input();}
 stepSimulation(input,dt){const busy=this.pickupBusy(),result=super.stepSimulation(busy?IDLE_INPUT:input,dt);if(this._pickup){if(!this.m.player.healthPercent)this.cancelPickup('Pickup cancelled');else this._pickup.advance(dt);}return result;}
 setStance(wanted){if(this.pickupBusy())return;return super.setStance(wanted);}
 nextGesture(){if(this.pickupBusy())return;return super.nextGesture();}
 spaceCommand(){if(this.pickupBusy())return;return super.spaceCommand();}
 travelCommand(){if(this.pickupBusy())return;return super.travelCommand();}
 toggle(wanted){if(this._loadingPickup){this._loadingPickup=null;inventoryFeedback(this,'Pending supply pickup cancelled · no stock transferred.',{global:true});}if(this._pickup&&wanted){this.cancelPickup('Pickup cancelled · object returned');}return super.toggle(wanted);}
 cancelPickup(message){const p=this._pickup;this._pickup=null;this._loadingPickup=null;if(p){p.cancel();if(p.temporary)clearScene(p.item);this.finishPickupPose();this.release();this.syncObjects();this.updateHUD();if(message)this.onNotice(message);}}
 finishPickupPose(){const st=this.player?.userData.userRig?.astraMotion;if(st){st.pendingAction=null;st.transition=null;st.current='idle';st.time=0;st.from=null;st.fade=1;}if(this.player)this.player.userData.motionClip='idle';}
 cameraFrame(t=0,input=this.input()){
  super.cameraFrame(t,input);const p=this._pickup;if(!p)return;
  if(this.tpScanner)this.tpScanner.visible=false;if(this.nativeScanner)this.nativeScanner.visible=false;if(this.hand)this.hand.visible=false;
  const result=p.pose();
  // A blocked third-person chase already places the camera at the physical eye and
  // hides the actor. While reaching/carrying, its attached source item would inherit
  // that invisibility. Use the existing native helmet/eye path in this effective FPP
  // view as well; leave the selected camera setting, actor motion and item anchor intact.
  if(this.settings.camera==='first-person'||!this.player.visible)applyAstronautFPP({root:this.player,camera:this.camera,enabled:true});
  this.stage.host.dataset.pickupPhase=p.phase;this.stage.host.dataset.pickupContact=Number.isFinite(p.minDistance)?p.minDistance.toFixed(3):'pending';
  if(p.phase==='carry'&&this._pickupStage!=='carry'){this._pickupStage='carry';this.onNotice('Object grasped · storing in backpack');this.updateHUD();}
  if(result){if(result.ok)this.audio?.pickupContact?.();this._pickup=null;if(p.temporary)clearScene(p.item);this.finishPickupPose();this.release();this.syncObjects();this.updateHUD();this.onNotice(result.message||'Pickup complete');}
 }
 updateHUD(){const b=$('world-interact');if(this._pickupHudDisabled){b.disabled=false;this._pickupHudDisabled=false;}super.updateHUD();if(!this._pickup){this.stage.host.dataset.pickupPhase='idle';return;}b.hidden=false;b.disabled=true;this._pickupHudDisabled=true;$('interaction-text').textContent=this._pickup.phase==='carry'?'STORING IN BACKPACK…':'REACHING FOR OBJECT…';$('equipped-label').textContent=this._pickup.phase==='carry'?'OBJECT IN HAND':'REACHING';$('equipped-card').setAttribute('aria-label',this._pickup.phase==='carry'?'Physical object in hand; storing in backpack':'Reaching for physical object');this.stage.host.dataset.pickupPhase=this._pickup.phase;}
 equipmentRows(snapshot){return super.equipmentRows(snapshot);}
 async packPhysical(id){
  if(this.pickupBusy())return;const target=currentTarget(this.m),m=this.m,c=m.surface.interior;if(!c||!this.canPickup()){inventoryFeedback(this,'Stand safely near the supply station');return;}
  // Dry-run the actual finite transfer on a detached copy, then commit ONLY at clip finish.
  const preview=packEquipment(cloneMission(m),id,target);if(!preview.ok){inventoryFeedback(this,preview.message);this.inventory();return;}
  const token={};this._loadingPickup=token;inventoryFeedback(this,'Preparing physical supply pickup · no stock transferred yet.');if(this.overlay==='inventory')this.inventory();let item,temp=false;
  try{const fixtures=this.hab?.userData.equipmentFixtures?.userData.items;
   if(c.kind==='hab'){const key=id==='tank'?(fixtures?.tankR.visible?'tankR':'tankL'):id;item=fixtures?.[key];if(!item?.visible)item=null;}
   if(!item&&c.kind==='hab'&&(id==='water'||id==='patches')&&target==='equipment-rack'){this._loadingPickup=null;const unavailable=id==='patches'&&this.hab?.userData.equipmentFixtures?.userData.patchSource==='unavailable';inventoryFeedback(this,unavailable?'Original repair pack source unavailable. No stock transferred. Reload the mission to retry.':'Wait for the original '+(id==='water'?'water pouch':'repair pack')+' to appear on the storage rack. No stock transferred.');if(this.overlay==='inventory')this.inventory();return;}
   if(!item){item=await loadEquipment(id,{T,quality:'low',software:this.software});temp=true;if(this.disposed||this._loadingPickup!==token){clearScene(item);return;}
    const station=c.kind==='hab'?(id==='tank'?CRADLE_SITE:RACK_SITE):CABINS.ship.racks?.find(s=>s.id===target);if(!station){clearScene(item);throw Error('Physical source station unavailable');}
    const dx=c.x-station.x,dz=c.z-station.z,n=Math.hypot(dx,dz)||1;
    // Place missing individually-modelled supplies on the facing service surface of their original station.
    item.position.set(station.x+dx/n*(station.w*.5+.08),id==='tank'?.15:1.0,station.z+dz/n*(station.d*.5+.08));this.player.parent.add(item);item.updateWorldMatrix(true,true);
   }
   if(this.disposed||this._loadingPickup!==token)return;
   this._loadingPickup=null;item.updateWorldMatrix(true,true);const local=this.player.parent.worldToLocal(new T.Box3().setFromObject(item).getCenter(v3()));
   const clip=local.y<.72?'pickup':'tool_use';
   const shelfWater=c.kind==='hab'&&target==='equipment-rack'&&id==='water'&&!temp&&item===fixtures?.water;
   const shelfPatch=c.kind==='hab'&&target==='equipment-rack'&&id==='patches'&&!temp&&item===fixtures?.patches;
   const reachFailure=shelfWater||shelfPatch?'Move closer to the open front of the rack, in line with the visible '+(shelfWater?'water pouch':'repair pack')+', then pack again.':null;
   this.toggle(null);if(!this.startPickup(item,{label:EQUIPMENT_NAMES[id],clip,maxDistance:shelfWater||shelfPatch ? .86 : 1.20,contactRadius:.028,adaptive:true,temporary:temp,shelfWater,shelfPatch,fixture:shelfWater||shelfPatch?item.parent:null,reachFailure,commit:()=>{if(currentTarget(m)!==target)return {ok:false,message:'Supply station changed; item returned'};return packEquipment(m,id,target);}})){if(temp){item.removeFromParent();clearScene(item);}}
  }catch(e){if(temp&&item){item.removeFromParent();clearScene(item);}if(this._loadingPickup!==token)return;this._loadingPickup=null;inventoryFeedback(this,'Could not reach the physical supply. Try again closer to the station.');if(this.overlay==='inventory')this.inventory();}
 }
 destroy(){this.cancelPickup();return super.destroy();}
}
