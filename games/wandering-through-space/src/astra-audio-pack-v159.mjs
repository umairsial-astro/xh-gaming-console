import {AstraAudioPack as Base} from './astra-audio-pack-v158.mjs';
export {SILENT_CONTEXT,canPlay,permittedRoutes} from './astra-audio-pack-v158.mjs';
// Same original short game warning UI pulse, no additional asset or music.
export class AstraAudioPack extends Base{
 async init(){await super.init();if(!this.manifest.assets.some(a=>a.id==='game-resource-warning')){
  const original=this.getAsset('game-atmosphere-boundary-warning');this.manifest={...this.manifest,assets:[...this.manifest.assets,{...original,id:'game-resource-warning',name:'Game vehicle reserve warning',representation_limitations:'Fictional existing game resource state, not a real spacecraft or vehicle hazard model.'}]};
 }return this;}
}
