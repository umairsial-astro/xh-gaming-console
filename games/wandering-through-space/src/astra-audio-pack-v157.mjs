import {AstraAudioPack as Base} from './astra-audio-pack-v143.mjs';
import {BREATH_ASSETS} from '../assets/audio/foley/manifest-breath-v157.mjs';
export {SILENT_CONTEXT,canPlay,permittedRoutes} from './astra-audio-pack-v143.mjs';
export class AstraAudioPack extends Base{
 async init(){await super.init();const replace=new Map(BREATH_ASSETS.map(x=>[x.id,x]));this.manifest={...this.manifest,assets:this.manifest.assets.map(x=>replace.get(x.id)||x)};return this;}
}
