import * as T from '../vendor/three/three.module.min.js';
import {SurfaceWorld as Base} from './surface-world-controls-v126.mjs';
import {loadNativeAstraHabitat} from './astra-hab-native-repair-v121.mjs';
import {prewarmNativeAstraHabitat} from './astra-hab-native-material-v117.mjs';
import {clearScene} from './render-stage-v051.mjs';
import {cameraHeadAngles} from './head-view-sync-v121.mjs';
import {isLocalSpace} from './local-space-state-v105.mjs';
export class SurfaceWorld extends Base{
 syncObjects(){const result=super.syncObjects();
  // An actual committed pickup (or a restored recovered-kit mission) is the
  // first point where preparing the original habitat is warranted. Never
  // build it early or fetch it for an ordinary fresh Astra/untouched story.
  if(!this.disposed&&this.m.surface?.kitRecovered&&!this.m.surface.habDeployed&&!this.hab&&!this._habSourcePrewarm){
   this._habSourcePrewarm=prewarmNativeAstraHabitat({quality:this.settings.quality,software:this.software}).catch(()=>{/* Actual deployment retains its original retry/error gate. */});
  }
  return result;
 }
 gaitInput(input,grounded){const g=super.gaitInput(input,grounded);if(!this.player?.parent||!this.camera?.parent||isLocalSpace(this.m)||this.m.surface.flight?.piloting||this.m.surface.flight?.preparing||this.m.surface.rover?.driving)return g;
  const first=this.settings.camera==='first-person',head=cameraHeadAngles(this.player,this.camera,{firstPerson:first});this.stage.host.dataset.headYaw=head.yaw.toFixed(3);this.stage.host.dataset.headPitch=head.pitch.toFixed(3);this.stage.host.dataset.headAim='rendered camera quaternion';return {...g,headYaw:head.yaw,headPitch:head.pitch};
 }
 loadHab(){if(!this.hab||this.hab.userData.loading||this.hab.userData.asset)return;this.hab.userData.loading=true;this.stage.host.dataset.habitat='loading';loadNativeAstraHabitat({T,quality:this.settings.quality,software:this.software}).then(model=>{if(this.disposed){clearScene(model);return;}this.hab.userData.loading=false;this.hab.userData.asset=model;this.hab.userData.interior.materialState='Astra source-derived repaired envelope / existing walkable wing';this.hab.add(model);this.loadEquipmentFixtures();this.loadMachinery(this.hab,'hab');this.stage.host.dataset.habitat=model.userData.astraHabitat.lod+' / repaired source exterior';this.stage.host.dataset.habRepair='source scan retained; coherent exterior rebuilt';this.cameraFrame();}).catch(e=>{if(this.disposed)return;this.hab.userData.loading=false;this.hab.userData.interior.materialState='asset unavailable';this.stage.host.dataset.habitat='asset unavailable';this.onNotice('Habitat asset failed to load · interact again to retry');});}
}
